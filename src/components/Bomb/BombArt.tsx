import { coil, type Strand } from "./coil";
import styles from "./Bomb.module.css";

interface BombArtProps {
  seconds: number;
  fuseRemaining: number;
  defused: boolean;
}

const WIRE = coil([117, 105], [160, 116], [121, 163], 6.5);
// What's left of it once it snaps: one end on the bomb, one on the block
const BOMB_END = coil([117, 104], [134, 102], [139, 121], 2.5);
const BLOCK_END = coil([126, 170], [148, 174], [143, 154], 2);

function Wire({ wire }: { wire: typeof WIRE }) {
  const draw = (colour: string) => ({ line, outline }: Strand) => (
    <g key={line}>
      <path d={outline} stroke="#20140e" strokeWidth="4.8" />
      <path d={line} stroke={colour} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
  return (
    <g fill="none" strokeLinejoin="round">
      {wire.back.map(draw("#8f2a12"))}
      {wire.front.map(draw("#d8431f"))}
    </g>
  );
}

function FrayedEnd({ x, y, turn }: { x: number; y: number; turn: number }) {
  const strands = "M0 0l-4 8M0 0v9M0 0l4 8";
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`} fill="none" strokeLinecap="round">
      <path d={strands} stroke="#20140e" strokeWidth="4.5" />
      <path d={strands} stroke="#ffd48a" strokeWidth="2" />
    </g>
  );
}

export function BombArt({ seconds, fuseRemaining, defused }: BombArtProps) {
  // Trim a quadratic curve so the ember stays attached to the cut end of the cord.
  const t = defused ? 0.15 : fuseRemaining;
  const controlX = 71 + 4 * t;
  const controlY = 42 - 38 * t;
  const tipX = 71 + 8 * t + 35 * t * t;
  const tipY = 42 - 76 * t + 57 * t * t;
  const cord = `M71 42 Q${controlX} ${controlY} ${tipX} ${tipY}`;

  // The flickering parts are pictures of their own, so the browser can move them
  // without drawing the bomb again. They go behind the shell, as the cord does.
  return (
    <div className={styles.bombArt} aria-hidden="true">
      <svg viewBox="0 0 144 150" focusable="false">
        {defused ? (
          <>
            <g className={styles.bombEnd}><Wire wire={BOMB_END} /><FrayedEnd x={139.5} y={121} turn={-10} /></g>
            <g className={styles.blockEnd}><Wire wire={BLOCK_END} /><FrayedEnd x={143} y={153} turn={182} /></g>
          </>
        ) : <Wire wire={WIRE} />}
        <g fill="none" strokeLinecap="round">
          <path d={cord} stroke="#9a734c" strokeWidth="5.5" />
          <path d={cord} stroke="#ebc885" strokeWidth="4" strokeDasharray="1 5" />
        </g>
      </svg>
      {!defused && (
        <div className={styles.spark} style={{ left: `${tipX / 1.44}%`, top: `${tipY / 1.5}%` }}>
          <svg viewBox="-20 -20 40 40" focusable="false">
            <radialGradient id="fuse-glow">
              <stop stopColor="#fff7b6" /><stop offset=".25" stopColor="#ffc24d" />
              <stop offset="1" stopColor="#ff7830" stopOpacity="0" />
            </radialGradient>
            <circle r="10" fill="url(#fuse-glow)" />
          </svg>
          <svg className={styles.cinders} viewBox="-20 -20 40 40" focusable="false" fill="none" strokeWidth="2.4" strokeLinecap="round">
            <path stroke="#ff8240" d="M-8 -9l-4 -5 M8 8l3 4" />
            <path stroke="#ffdb63" d="M4 -12l2 -6 M12 -4l6 -2" />
          </svg>
          <svg className={styles.ember} viewBox="-20 -20 40 40" focusable="false">
            <path fill="#ffa843"
              d="M0 -11l2.5 7 7 -4 -4.5 7 6 2 -7.5 1L4 9 0 4l-6 4 2.5 -7 -6 -2 7 -2z" />
            <circle r="2.6" fill="#fff6b4" />
          </svg>
        </div>
      )}
      <svg viewBox="0 0 144 150" focusable="false">
        <clipPath id="bomb-shell"><circle cx="68" cy="99" r="47" /></clipPath>
        <path d="M57.5 56l1.5 -11q.5 -3 3.5 -2.7l15 1.4q3 .3 3.2 3.2l.8 10z" fill="#817d70" />
        <path d="M55 56.5q-.3 -6.5 4 -6.2l23.5 2q4 .4 3.3 6.5z" fill="#525550" />
        <g clipPath="url(#bomb-shell)">
          <circle cx="68" cy="99" r="47" fill="#111318" />
          <circle cx="63" cy="93" r="46" fill="#1c1e23" />
          <circle cx="57" cy="86" r="40" fill="#292b32" />
          <circle cx="51" cy="78" r="28" fill="#363941" />
        </g>
        <g transform="rotate(-5 68 99)">
          <rect x="31" y="80.5" width="74" height="31.5" rx="7" fill="#50544e" />
          <rect x="40" y="84.5" width="56" height="23.5" rx="4" fill="#20221e" />
          <g fill="#b8b7a4"><circle cx="35.5" cy="96" r="2" /><circle cx="100.5" cy="96" r="2" /></g>
          <text className={styles.digits} x="68" y="103.5" textAnchor="middle">{String(seconds).padStart(2, "0")}</text>
        </g>
        <path transform="translate(114 104) rotate(8)" d="M-5 -7 5 -6 5 6 -5 7z" fill="#6b6f67" stroke="#20140e" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
