import { useState, type CSSProperties } from "react";
import { DemoBox } from "./DemoBox";
import { Gridlock } from "./versus/Gridlock";
import { Spellout } from "./versus/Spellout";
import { Undercut } from "./versus/Undercut";
import styles from "./VersusDemo.module.css";

const GAMES = [
  { name: "Gridlock", Game: Gridlock, accent: "#ff5a36", ink: "#2a0f06" },
  { name: "Spellout", Game: Spellout, accent: "#3aabff", ink: "#061625" },
  { name: "Undercut", Game: Undercut, accent: "#3f9c62", ink: "#ecf7f0" },
];

/** All three Versus games, one against one with the computer. */
export default function VersusDemo() {
  const [playing, setPlaying] = useState(0);
  const { Game } = GAMES[playing];

  return (
    <DemoBox className={styles.demo}>
      <div className={styles.games} role="group" aria-label="Game">
        {GAMES.map(({ name, accent, ink }, i) => (
          <button
            key={name}
            type="button"
            aria-pressed={i === playing}
            style={{ "--accent": accent, "--accent-ink": ink } as CSSProperties}
            onClick={() => setPlaying(i)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className={styles.game} style={{ "--accent": GAMES[playing].accent, "--accent-ink": GAMES[playing].ink } as CSSProperties}>
        <Game />
      </div>
    </DemoBox>
  );
}
