import { useState, type CSSProperties } from "react";
import { DemoBox } from "./DemoBox";
import { Gridlock } from "./versus/Gridlock";
import { Spellout } from "./versus/Spellout";
import { Undercut } from "./versus/Undercut";
import styles from "./VersusDemo.module.css";

const GAMES = [
  { name: "Gridlock", Game: Gridlock, accent: "#df414f" },
  { name: "Spellout", Game: Spellout, accent: "#55a3dc" },
  { name: "Undercut", Game: Undercut, accent: "#5dab66" },
];

/** All three Versus games, one against one with the computer. */
export default function VersusDemo() {
  const [playing, setPlaying] = useState(0);
  const { Game } = GAMES[playing];

  return (
    <DemoBox className={styles.demo}>
      <div className={styles.games} role="group" aria-label="Game">
        {GAMES.map(({ name, accent }, i) => (
          <button
            key={name}
            type="button"
            aria-pressed={i === playing}
            style={{ "--accent": accent } as CSSProperties}
            onClick={() => setPlaying(i)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className={styles.game} style={{ "--accent": GAMES[playing].accent } as CSSProperties}>
        <Game />
      </div>
    </DemoBox>
  );
}
