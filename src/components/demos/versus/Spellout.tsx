import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cx } from "../../../lib/cx";
import { chooseLetter } from "../../../vendor/spellout/ai";
import { loadDictionary, type Dictionary } from "../../../vendor/spellout/dictionary";
import { Badge, PAUL, PLAYERS, PlayAgain, YOU } from "./Players";
import styles from "./Spellout.module.css";

const KEYS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

interface State {
  fragment: string;
  turn: number;
  /** A letter no word has next, which loses the game. */
  dead: string;
  winner: number | null;
}

const START: State = { fragment: "", turn: YOU, dead: "", winner: null };

function play(dictionary: Dictionary, state: State, letter: string): State {
  const fragment = state.fragment + letter;
  const [lo, hi] = dictionary.range(fragment);
  if (hi === lo) return { ...state, dead: letter, winner: 1 - state.turn };
  const finished = hi - lo === 1 && dictionary.words[lo] === fragment;
  return { ...state, fragment, turn: 1 - state.turn, winner: finished ? state.turn : null };
}

/** Take turns adding a letter. Finish a word that can't grow and you win. */
export function Spellout() {
  const [dictionary, setDictionary] = useState<Dictionary | null>(null);
  const [failed, setFailed] = useState(false);
  const [state, setState] = useState(START);
  const board = useRef<HTMLDivElement>(null);
  const { fragment, turn, dead, winner } = state;
  const over = winner !== null;
  const yourTurn = dictionary !== null && !over && turn === YOU;

  // Ready to type into as soon as it's picked
  useEffect(() => board.current?.focus({ preventScroll: true }), []);

  useEffect(() => {
    let here = true;
    loadDictionary().then((words) => here && setDictionary(words), () => here && setFailed(true));
    return () => { here = false; };
  }, []);

  useEffect(() => {
    if (!dictionary || over || turn !== PAUL) return;
    const thinking = window.setTimeout(() => setState(play(dictionary, state, chooseLetter(dictionary, fragment))), 750);
    return () => window.clearTimeout(thinking);
  }, [dictionary, state, over, turn, fragment]);

  const press = (letter: string) => {
    if (yourTurn) setState(play(dictionary, state, letter));
  };

  const restart = () => {
    setState(START);
    board.current?.focus({ preventScroll: true });
  };

  let status = "Add a letter. Finish a word that can’t grow and you win.";
  if (failed) status = "The word list didn’t load.";
  else if (over) status = winner === YOU ? "You win!" : "Paul wins!";
  else if (fragment && dictionary) {
    const [lo, hi] = dictionary.range(fragment);
    status = `${(hi - lo).toLocaleString()} word${hi - lo === 1 ? "" : "s"} still possible`;
  }

  return (
    <div
      ref={board}
      className={styles.board}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.ctrlKey || event.metaKey || event.altKey || !/^[a-z]$/i.test(event.key)) return;
        press(event.key.toLowerCase());
      }}
    >
      <div className={styles.players}>
        {[YOU, PAUL].map((player) => <Badge key={player} player={player} active={!over && turn === player} won={winner === player} />)}
      </div>

      <div
        className={cx(styles.fragment, dead && styles.bust)}
        style={{ "--count": Math.max(5, fragment.length + 1) } as CSSProperties}
        role="img"
        aria-label={fragment ? `Letters so far: ${fragment.toUpperCase().split("").join(" ")}` : "No letters yet"}
      >
        {[...fragment].map((letter, i) => (
          <span
            key={i}
            className={cx(styles.tile, over && !dead && styles.won)}
            style={{ borderBottomColor: PLAYERS[i % 2].colour, animationDelay: over && !dead ? `${i * 70}ms` : undefined }}
          >
            {letter}
          </span>
        ))}
        {dead && <span className={cx(styles.tile, styles.dead)}>{dead}</span>}
        {!over && <span className={cx(styles.tile, styles.cursor)} />}
        {dead && <span className={styles.stamp}>Not a word!</span>}
      </div>

      <div className={styles.status}>
        <p role="status">{status}</p>
        {over && <PlayAgain onClick={restart} />}
      </div>

      <div className={styles.keyboard}>
        {KEYS.map((row) => (
          <div key={row}>
            {[...row].map((letter) => (
              // aria-disabled keeps the focus here while Paul thinks, so you can type
              <button key={letter} type="button" aria-disabled={!yourTurn} onClick={() => press(letter)}>{letter}</button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
