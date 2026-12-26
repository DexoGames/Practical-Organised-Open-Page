import { applySimMove, buildSim, movesForPlayer, undoSimMove, type Sim } from "./sim";
import type { GridlockState, Point } from "./types";

// Gentler and quicker than the real thing, which looks up to 14 moves ahead.
const DEPTH = 4;
const JITTER = 1.2;

/** My area minus everyone else's, with a small bonus for fewer, larger regions. */
function evaluate(sim: Sim, player: number): number {
  if (sim.over) return sim.winners.includes(player) ? 1000 / sim.winners.length : -1000;
  const mine = sim.scores[player];
  const others = sim.scores.reduce((sum, score) => sum + score, -mine);
  const regions = sim.regionCounts[player];
  return mine - others + (regions > 0 ? mine / regions / 3 : 0);
}

/** Alpha-beta, with every other player treated as playing against this one. */
function search(sim: Sim, player: number, depth: number, alpha: number, beta: number): number {
  if (sim.over || depth === 0) return evaluate(sim, player);
  const maximising = sim.currentPlayer === player;
  let best = maximising ? -Infinity : Infinity;
  for (const move of movesForPlayer(sim, sim.currentPlayer)) {
    const undo = applySimMove(sim, move);
    const value = search(sim, player, depth - 1, alpha, beta);
    undoSimMove(sim, undo);
    if (maximising) {
      best = Math.max(best, value);
      alpha = Math.max(alpha, value);
    } else {
      best = Math.min(best, value);
      beta = Math.min(beta, value);
    }
    if (beta <= alpha) break;
  }
  return best;
}

export function chooseMove(state: GridlockState): Point {
  const sim = buildSim(state);
  const player = sim.currentPlayer;
  const scored = movesForPlayer(sim, player).map((move) => {
    const undo = applySimMove(sim, move);
    const value = search(sim, player, DEPTH, -Infinity, Infinity) + (Math.random() - 0.5) * JITTER;
    undoSimMove(sim, undo);
    return { move, value };
  });
  return scored.reduce((best, next) => (next.value > best.value ? next : best)).move;
}
