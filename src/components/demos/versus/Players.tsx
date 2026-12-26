import type { CSSProperties } from "react";
import { cx } from "../../../lib/cx";
import styles from "./Players.module.css";

export const YOU = 0;
export const PAUL = 1;
export const PLAYERS = [
  { name: "You", colour: "#ff4f81" },
  { name: "Paul", colour: "#35d0be" },
];

interface BadgeProps {
  player: number;
  score?: number;
  active: boolean;
  won: boolean;
}

export function Badge({ player, score, active, won }: BadgeProps) {
  return (
    <div className={cx(styles.badge, active && styles.active, won && styles.won)} style={{ "--player": PLAYERS[player].colour } as CSSProperties}>
      <span>{PLAYERS[player].name}</span>
      {score !== undefined && <b>{score}</b>}
    </div>
  );
}

export function PlayAgain({ onClick }: { onClick: () => void }) {
  return <button type="button" className={cx(styles.badge, styles.again)} onClick={onClick}>Play again</button>;
}
