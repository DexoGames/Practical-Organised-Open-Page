import { useEffect, useState, type CSSProperties } from "react";
import { cx } from "../../../lib/cx";
import { PAUL, PLAYERS, PlayAgain, YOU } from "./Players";
import styles from "./Undercut.module.css";

const MOST = 10; // the highest number, and the points that win
const NUMBERS = Array.from({ length: MOST }, (_, i) => i + 1);

interface State {
  scores: number[];
  /** The numbers played last turn, 0 before the first. */
  numbers: number[];
  /** Who won that turn, null for a tie. */
  taker: number | null;
  stage: "pick" | "reveal" | "result";
}

const START: State = { scores: [0, 0], numbers: [0, 0], taker: null, stage: "pick" };

/** After the first turn a number can only move by one. */
const choices = (last: number) => (last ? [last - 1, last, last + 1].filter((n) => n >= 1 && n <= MOST) : NUMBERS);

/** The lowest number wins, unless the other is exactly one higher. */
function winnerOf([you, paul]: number[]) {
  if (you === paul) return null;
  const higher = you > paul ? YOU : PAUL;
  return Math.abs(you - paul) === 1 ? higher : 1 - higher;
}

/** Paul stays low, as Versus's hard player does, and sometimes aims just above you. */
function paulsPick([yours, his]: number[]) {
  const options = choices(his);
  const low = options.filter((n) => n <= 6);
  const above = options.reduce((best, n) => (Math.abs(n - yours - 1) < Math.abs(best - yours - 1) ? n : best));
  if (yours && Math.random() < 0.4) return above;
  const from = low.length ? low : [options[0]];
  return from[Math.floor(Math.random() * from.length)];
}

const across = (number: number) => `${((number - 1) / (MOST - 1)) * 100}%`;

/** Both pick a number in secret, and the winner scores theirs. First to ten. */
export function Undercut() {
  const [{ scores, numbers, taker, stage }, setState] = useState(START);
  const champion = scores.findIndex((score) => score >= MOST);
  const over = champion !== -1;

  useEffect(() => {
    if (stage === "pick" || over) return;
    const next = window.setTimeout(() => setState((state) => {
      if (state.stage === "result") return { ...state, stage: "pick" };
      const taker = winnerOf(state.numbers);
      return { ...state, stage: "result", taker, scores: state.scores.map((score, i) => (i === taker ? score + state.numbers[i] : score)) };
    }), stage === "reveal" ? 650 : 1000);
    return () => window.clearTimeout(next);
  }, [stage, over]);

  const pick = (number: number) => {
    if (stage === "pick") setState((state) => ({ ...state, stage: "reveal", taker: null, numbers: [number, paulsPick(state.numbers)] }));
  };

  let status = "";
  if (!numbers[YOU]) status = "Lowest number wins, unless the other is exactly one higher.";
  else if (over) status = champion === YOU ? "You win!" : "Paul wins!";
  else if (stage === "result" || (stage === "pick" && numbers[YOU])) status = taker === null ? "Tie" : `${PLAYERS[taker].name} +${numbers[taker]}`;

  const options = choices(numbers[YOU]);

  return (
    <div className={styles.board}>
      <div className={styles.scores}>
        {PLAYERS.map(({ name, colour }, i) => (
          <div key={name} style={{ "--player": colour } as CSSProperties}>
            <span>{name}</span>
            <i><i style={{ transform: `scaleX(${Math.min(1, scores[i] / MOST)})` }} /></i>
            <b>{scores[i]}</b>
          </div>
        ))}
      </div>

      <div className={cx(styles.line, stage === "pick" && styles.resting)}>
        {NUMBERS.map((number) => (
          <span key={number} className={cx(styles.tick, numbers.includes(number) && styles.used)} style={{ left: across(number) }}>{number}</span>
        ))}
        {numbers[YOU] > 0 && PLAYERS.map(({ name, colour }, i) => (
          <b
            key={name}
            className={cx(styles.token, stage !== "reveal" && taker === i && styles.taker)}
            style={{ "--player": colour, left: across(numbers[i]), "--lift": i === PAUL && numbers[YOU] === numbers[PAUL] ? 1 : 0 } as CSSProperties}
          >
            {numbers[i]}
          </b>
        ))}
        {stage !== "reveal" && taker !== null && <i className={cx("fas fa-crown", styles.crown)} style={{ left: across(numbers[taker]) }} aria-hidden="true" />}
      </div>

      <p className={cx(styles.status, numbers[YOU] > 0 && styles.result)} style={{ "--player": taker === null ? "#e8b923" : PLAYERS[taker].colour } as CSSProperties} role="status">
        {status}
      </p>

      <div className={styles.pad}>
        {over ? <PlayAgain onClick={() => setState(START)} /> : numbers[YOU] === 0 ? (
          <div className={styles.numbers}>
            {options.map((number) => <button key={number} type="button" onClick={() => pick(number)}>{number}</button>)}
          </div>
        ) : (
          <div className={styles.moves}>
            {options.map((number) => {
              const by = number - numbers[YOU];
              return (
                <button key={by} type="button" aria-disabled={stage !== "pick"} data-by={by} onClick={() => pick(number)}>
                  <i className={cx("fas", by < 0 ? "fa-caret-down" : by > 0 ? "fa-caret-up" : "fa-minus")} aria-hidden="true" />
                  {number}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
