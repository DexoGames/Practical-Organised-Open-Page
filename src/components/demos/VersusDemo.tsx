import { useEffect, useState, type CSSProperties } from "react";
import { cx } from "../../lib/cx";
import { chooseMove } from "../../vendor/gridlock/ai";
import { applySimMove, buildSim, createInitialState, movesForPlayer, regionValues } from "../../vendor/gridlock/sim";
import type { GridlockState, Point } from "../../vendor/gridlock/types";
import { DemoBox } from "./DemoBox";
import styles from "./VersusDemo.module.css";

const DOTS = 6;
const CELL = 72;
const PAD = 26;
const SIZE = PAD * 2 + CELL * (DOTS - 1);
const PLAYERS = [
  { name: "You", colour: "#ff4f81" },
  { name: "Paul 1", colour: "#35d0be" },
  { name: "Paul 2", colour: "#b06bff" },
];
const YOU = 0;

// The first few turns of a real game, so there is something to fight over.
const OPENING = [
  [5, 1], [1, 5], [1, 4], [1, 0], [1, 1], [4, 1], [4, 0], [0, 4], [0, 5], [0, 1], [0, 2], [5, 0],
  [4, 1], [1, 4], [2, 4], [1, 2], [1, 3], [3, 1], [3, 0], [2, 5], [1, 5], [0, 3], [0, 2],
];

function play(state: GridlockState, move: Point): GridlockState {
  const sim = buildSim(state);
  const player = sim.currentPlayer;
  const { areaVertices } = applySimMove(sim, move);
  return {
    config: state.config,
    chains: sim.chains,
    regions: areaVertices
      ? [...state.regions, { id: state.regions.length, player, vertices: areaVertices }]
      : state.regions,
    scores: sim.scores,
    currentPlayer: sim.currentPlayer,
    turnCount: sim.turnCount,
    over: sim.over,
    winners: sim.winners,
    winReason: sim.winReason,
  };
}

const opened = OPENING.reduce((state, [x, y]) => play(state, { x, y }), createInitialState(DOTS, PLAYERS.length));

// y is flipped so (0,0) sits bottom left, as in the real game.
const place = ({ x, y }: Point) => ({ x: PAD + x * CELL, y: PAD + (DOTS - 1 - y) * CELL });
const path = (points: Point[]) =>
  points.length < 2 ? "" : points.map((point) => `${place(point).x},${place(point).y}`).join(" ");

/** A three-player game of Gridlock against two computers, with its real rules. */
export default function VersusDemo() {
  const [state, setState] = useState(opened);
  const { currentPlayer, over } = state;
  const legal = over || currentPlayer !== YOU ? [] : movesForPlayer(buildSim(state), YOU);
  const heads = state.chains.map((chain) => chain[chain.length - 1]);
  const latest = state.regions[state.regions.length - 1];
  const latestValue = regionValues(state)[state.regions.length - 1];
  const popping = state !== opened && latest && latestValue > 0;

  useEffect(() => {
    if (over || currentPlayer === YOU) return;
    const thinking = window.setTimeout(() => setState(play(state, chooseMove(state))), 520);
    return () => window.clearTimeout(thinking);
  }, [state, over, currentPlayer]);

  const badge = (player: number) => (
    <div
      className={cx(
        styles.badge,
        !over && currentPlayer === player && styles.active,
        over && state.winners.includes(player) && styles.won,
      )}
      style={{ "--player": PLAYERS[player].colour } as CSSProperties}
    >
      <span>{PLAYERS[player].name}</span>
      <b>{state.scores[player]}</b>
    </div>
  );

  return (
    <DemoBox className={styles.demo}>
      <div className={styles.table}>
        <div className={styles.side}>
          {badge(1)}
          {badge(2)}
        </div>

        <svg className={styles.board} viewBox={`0 0 ${SIZE} ${SIZE}`} role="group" aria-label="Gridlock board">
          {[...state.regions].reverse().map((region) => (
            <polygon
              key={region.id}
              className={cx(styles.region, popping && region === latest && styles.fresh)}
              points={path(region.vertices)}
              fill={PLAYERS[region.player].colour}
              fillRule="evenodd"
            />
          ))}
          {Array.from({ length: DOTS }, (_, i) => (
            <path key={i} className={styles.lattice} d={`M${PAD + i * CELL} ${PAD}V${SIZE - PAD}M${PAD} ${PAD + i * CELL}H${SIZE - PAD}`} />
          ))}
          {state.chains.map((chain, player) => (
            <polyline key={player} className={styles.chain} points={path(chain)} stroke={PLAYERS[player].colour} />
          ))}
          {state.chains.map((chain, player) => (
            <polyline
              key={player}
              className={styles.recent}
              points={path(chain.slice(currentPlayer === player && state.turnCount === 1 ? -2 : -3))}
              stroke={PLAYERS[player].colour}
            />
          ))}
          {Array.from({ length: DOTS * DOTS }, (_, i) => {
            const { x, y } = place({ x: i % DOTS, y: Math.floor(i / DOTS) });
            return <rect key={i} className={styles.dot} x={x - 4} y={y - 4} width={8} height={8} />;
          })}
          {heads.map((head, player) => {
            const { x, y } = place(head);
            return (
              <g key={player}>
                <rect className={styles.ring} x={x - 11} y={y - 11} width={22} height={22} />
                <rect className={styles.head} x={x - 7} y={y - 7} width={14} height={14} fill={PLAYERS[player].colour} />
              </g>
            );
          })}
          {legal.map((move) => {
            const from = place(heads[YOU]);
            const to = place(move);
            const go = () => setState(play(state, move));
            return (
              <g
                key={`${move.x}-${move.y}`}
                className={styles.target}
                stroke={PLAYERS[YOU].colour}
                role="button"
                tabIndex={0}
                aria-label={`Move to column ${move.x + 1}, row ${DOTS - move.y}`}
                onClick={go}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  event.preventDefault();
                  go();
                }}
              >
                <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
                <rect x={to.x - 13} y={to.y - 13} width={26} height={26} />
                {/* a bigger, invisible area to press */}
                <rect className={styles.press} x={to.x - CELL / 2} y={to.y - CELL / 2} width={CELL} height={CELL} />
              </g>
            );
          })}
          {popping && (
            <text
              key={latest.id}
              className={styles.pop}
              x={latest.vertices.reduce((sum, v) => sum + place(v).x, 0) / latest.vertices.length}
              y={latest.vertices.reduce((sum, v) => sum + place(v).y, 0) / latest.vertices.length}
              fill={PLAYERS[latest.player].colour}
            >
              +{latestValue}
            </text>
          )}
        </svg>

        <div className={styles.side}>
          {over ? (
            <button type="button" className={styles.again} onClick={() => setState(opened)}>Play again</button>
          ) : <span />}
          {badge(YOU)}
        </div>
      </div>
    </DemoBox>
  );
}
