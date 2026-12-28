import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { cx } from "../../lib/cx";
import { DemoBox } from "./DemoBox";
import { RULES, movesFrom, movesLike, parse, play, type Move, type Piece } from "./chess-2/rules";
import styles from "./Chess2Demo.module.css";

const PICTURES = import.meta.glob<string>("./chess-2/*.svg", { eager: true, import: "default" });
const pictureOf = (side: Piece["side"], kind: string) => PICTURES[`./chess-2/${side === "neutral" ? kind : `${side}-${kind}`}.svg`];

/** A bit of everything. The final sets aren't decided, so change this to change what's on the board. */
const START = parse("1i1k1s1h/c2j2l1/1z2)3/2*3g1/4X1^1/2U2V2/1O2W3/E1YK3A");
const ARCHER = START.find(({ kind }) => kind === "archer")!.id;

const RANKS = [0, 1, 2, 3, 4, 5, 6, 7];
const DARK_SQUARES = RANKS.flatMap((y) => [1, 3, 5, 7].map((x) => `M${x - (y % 2)} ${y}h1v1h-1Z`)).join("");

const nameOf = (kind: string) => kind[0].toUpperCase() + kind.slice(1);
const squareName = (square: number) => "abcdefgh"[square & 7] + ((square >> 3) + 1);
const placed = (x: number, y: number) => ({ "--x": x, "--y": 7 - y }) as CSSProperties;
const at = (square: number) => placed(square & 7, square >> 3);

/** What would happen if you went to a square, drawn as the game draws it. */
function Mark({ shape }: { shape: "chosen" | "move" | "take" | "shot" | "swap" }) {
  const corner = { take: "M200 0H124.7A103 103 0 0 1 200 75.3Z", shot: "M142 17H169Q183 17 183 31V58", swap: "M115.6 11.4A90 90 0 0 1 183.5 66.3M186.3 41.5 183.4 66.3 159.2 60.2" };
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      {shape === "chosen" ? <path d="M7.5 7.5H192.5V192.5H7.5Z" />
        : shape === "move" ? <circle cx="100" cy="100" r="31" />
          : (shape === "swap" ? [0, 180] : [0, 90, 180, 270]).map((turn) => <path key={turn} d={corner[shape]} transform={`rotate(${turn} 100 100)`} />)}
    </svg>
  );
}

/** A test board: move any piece, on either side, and see what each of them does. */
export default function Chess2Demo() {
  const [pieces, setPieces] = useState(START);
  const [pickedId, setPicked] = useState(ARCHER);
  /** Where a piece is being held, in squares. */
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [shot, setShot] = useState<{ from: number; to: number; count: number } | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const grab = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);

  const picked = pieces[pickedId];
  const moves = movesFrom(picked, pieces, START);

  function go(mover: Piece, move: Move) {
    setPieces(play(pieces, mover, move));
    if (move.how === "shot") setShot({ from: mover.square, to: move.to, count: (shot?.count ?? 0) + 1 });
  }

  function press(piece: Piece) {
    const move = moves.find(({ to }) => to === piece.square);
    if (move) go(picked, move);
    else setPicked(piece.id);
  }

  function reset() {
    setPieces(START);
    setPicked(ARCHER);
    setShot(null);
  }

  /** Where the pointer is on the board, in squares from the bottom left. */
  function pointAt(event: PointerEvent) {
    const { left, bottom, width } = board.current!.getBoundingClientRect();
    return { x: ((event.clientX - left) / width) * 8, y: ((bottom - event.clientY) / width) * 8 };
  }

  function hold(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    grab.current = { x: event.clientX, y: event.clientY, moved: false };
    justDragged.current = false;
  }

  function move(event: PointerEvent<HTMLButtonElement>, piece: Piece) {
    if (!grab.current) return;
    if (!grab.current.moved && Math.hypot(event.clientX - grab.current.x, event.clientY - grab.current.y) < 6) return;
    grab.current.moved = true;
    setPicked(piece.id);
    const { x, y } = pointAt(event);
    // Held a little above a finger, so it can be seen
    setDrag({ x: x - 0.5, y: y - 0.5 + (event.pointerType === "touch" ? 0.6 : 0) });
  }

  function letGo(event: PointerEvent<HTMLButtonElement>, piece: Piece, keep: boolean) {
    justDragged.current = !!grab.current?.moved;
    grab.current = null;
    setDrag(null);
    if (!keep || !justDragged.current) return;
    const { x, y } = pointAt(event);
    if (x < 0 || x >= 8 || y < 0 || y >= 8) return;
    const to = Math.floor(y) * 8 + Math.floor(x);
    const legal = movesFrom(piece, pieces, START).find((one) => one.to === to);
    if (legal) go(piece, legal);
  }

  return (
    <DemoBox className={styles.demo}>
      <div className={styles.screen}>
        <div className={styles.frame}>
          <div ref={board} className={styles.board}>
            <svg className={styles.squares} viewBox="0 0 8 8" aria-hidden="true">
              <linearGradient id="chess-2-shade" x2="0" y2="1">
                <stop offset="0.45" stopOpacity="0" />
                <stop offset="1" stopOpacity="0.12" />
              </linearGradient>
              <path fill="var(--dark)" d={DARK_SQUARES} />
              {RANKS.map((y) => <rect key={y} y={y} width="8" height="1" fill="url(#chess-2-shade)" />)}
            </svg>
            {[..."abcdefgh"].map((file, i) => <span key={file} className={styles.file} style={placed(i, 0)} aria-hidden="true">{file}</span>)}
            {[..."12345678"].map((rank, i) => <span key={rank} className={styles.rank} style={placed(0, i)} aria-hidden="true">{rank}</span>)}

            <i className={cx(styles.mark, styles.chosen)} style={at(picked.square)}><Mark shape="chosen" /></i>
            {moves.map(({ to, how, takes }) => {
              const key = `${pickedId} ${picked.square} ${to}`;
              const light = ((to & 7) + (to >> 3)) % 2 === 1;
              const className = cx(styles.mark, light && styles.onLight);
              // The Brigand lands on one square and takes from another
              if (takes && takes.square !== to) return [
                <button key={key} type="button" className={className} style={at(to)} aria-label={`Move to ${squareName(to)}, taking ${nameOf(takes.kind)}`} onClick={() => go(picked, { to, how, takes })}><Mark shape="move" /></button>,
                <i key={`${key} takes`} className={cx(styles.mark, !light && styles.onLight)} style={at(takes.square)}><Mark shape="take" /></i>,
              ];
              if (takes || how === "swap") return <i key={key} className={className} style={at(to)}><Mark shape={how === "step" ? "take" : how} /></i>;
              return <button key={key} type="button" className={className} style={at(to)} aria-label={`Move to ${squareName(to)}`} onClick={() => go(picked, { to, how })}><Mark shape="move" /></button>;
            })}

            {pieces.map((piece) => {
              const held = drag !== null && piece.id === pickedId;
              const like = movesLike(piece, pieces);
              const side = piece.side === "neutral" ? "" : `${nameOf(piece.side)} `;
              return (
                <button
                  key={piece.id}
                  type="button"
                  className={cx(styles.piece, styles[piece.side], piece.taken && styles.taken, held && styles.held, like && styles.strong)}
                  style={held ? placed(drag.x, drag.y) : at(piece.square)}
                  aria-pressed={piece.id === pickedId}
                  aria-label={`${side}${nameOf(piece.kind)}, ${squareName(piece.square)}`}
                  tabIndex={piece.taken ? -1 : undefined}
                  onPointerDown={hold}
                  onPointerMove={(event) => move(event, piece)}
                  onPointerUp={(event) => letGo(event, piece, true)}
                  onPointerCancel={(event) => letGo(event, piece, false)}
                  // Letting go of a drag counts as a click too
                  onClick={() => { if (!justDragged.current) press(piece); justDragged.current = false; }}
                >
                  <img
                    key={piece.kind}
                    className={cx(piece.kind !== START[piece.id].kind && styles.changed)}
                    src={pictureOf(piece.side, piece.tired ? "weary" : piece.kind)}
                    alt=""
                    draggable={false}
                  />
                  {like && <i className={styles.medal}><img src={pictureOf(piece.side, like)} alt="" draggable={false} /></i>}
                  {!!piece.tired && <i className={styles.rest}>{Array.from({ length: piece.tired }, (_, i) => <b key={i} />)}</i>}
                </button>
              );
            })}

            {shot && <i key={shot.count} className={styles.shot} style={{ ...at(shot.from), "--dx": (shot.to & 7) - (shot.from & 7), "--dy": (shot.from >> 3) - (shot.to >> 3) } as CSSProperties} />}
          </div>
        </div>

        <div className={styles.info}>
          <img className={styles.portrait} src={pictureOf(picked.side, picked.tired ? "weary" : picked.kind)} alt="" draggable={false} />
          <div className={styles.words} aria-live="polite">
            <h4>{nameOf(picked.kind)}</h4>
            <p>{RULES[picked.kind]}</p>
          </div>
          <button type="button" className={styles.reset} disabled={pieces === START} aria-label="Reset the board" onClick={reset}>
            <svg viewBox="0 0 200 200" aria-hidden="true"><path d="M52 84H122C146 84 160 100 160 122 160 144 146 158 122 158H84M84 50 50 84 84 118" /></svg>
            <span>Reset</span>
          </button>
        </div>
      </div>
    </DemoBox>
  );
}
