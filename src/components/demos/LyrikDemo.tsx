import { useEffect, useRef, useState } from "react";
import { cx } from "../../lib/cx";
import { DemoBox } from "./DemoBox";
import styles from "./LyrikDemo.module.css";

// Made-up songs, so no real lyrics are needed here.
const SONGS = [
  { title: "Paper Boats", words: "seven paper boats went under the old bridge", seed: 2 },
  { title: "Last Bus Home", words: "missed the last bus so we walked home", seed: 2 },
  { title: "Kitchen Radio", words: "slow dancing beside the kitchen radio all night", seed: 1 },
  { title: "Lighthouse", words: "keep the lamp burning till my ship comes", seed: 1 },
];
const SEED_LENGTH = 3;
const MAX_WORDS = 6;
const REVEAL_COST = 25;
const GUESSES = 3;

function Chevron({ back = false }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d={back ? "M15 4l-8 8 8 8" : "M9 4l8 8-8 8"} />
    </svg>
  );
}

/** A practice round: name the song from three words, or pay to see one more. */
export default function LyrikDemo() {
  const [round, setRound] = useState(0);
  const song = SONGS[round];
  const words = song.words.split(" ");
  const [start, setStart] = useState(song.seed);
  const [end, setEnd] = useState(song.seed + SEED_LENGTH);
  const [guess, setGuess] = useState("");
  const [wrong, setWrong] = useState<string[]>([]);
  const [listing, setListing] = useState(false);
  const [won, setWon] = useState(false);

  const field = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!wrong.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    field.current?.animate(
      [0, -9, 8, -6, 4, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      { duration: 360, easing: "ease-in-out" },
    );
  }, [wrong]);

  const shown = end - start;
  const worth = Math.max(0, 100 - (shown - SEED_LENGTH) * REVEAL_COST);
  const over = won || wrong.length === GUESSES;
  const matches = SONGS.filter(({ title }) => title.toLowerCase().includes(guess.trim().toLowerCase()));

  function choose(title: string) {
    setGuess("");
    setListing(false);
    if (title === song.title) setWon(true);
    else setWrong((titles) => [...titles, title]);
  }

  function next() {
    const following = (round + 1) % SONGS.length;
    setRound(following);
    setStart(SONGS[following].seed);
    setEnd(SONGS[following].seed + SEED_LENGTH);
    setWrong([]);
    setWon(false);
  }

  const revealButton = (side: "before" | "after") => {
    const atEdge = side === "before" ? start === 0 : end === words.length;
    return (
      <button
        type="button"
        className={cx(styles.reveal, styles[side])}
        disabled={over || atEdge || shown === MAX_WORDS}
        onClick={() => (side === "before" ? setStart(start - 1) : setEnd(end + 1))}
        aria-label={`Reveal one word ${side}, costs ${REVEAL_COST} points`}
      >
        <Chevron back={side === "before"} />
        <span>{side}</span>
        <small>{atEdge ? `song ${side === "before" ? "start" : "end"}` : `−${REVEAL_COST}`}</small>
      </button>
    );
  };

  return (
    <DemoBox className={styles.demo}>
      <div className={styles.page}>
        <div className={styles.top}>
          <b>Practice</b>
          <span role="status">
            {won ? <em>+{worth}</em> : over ? "Out of guesses" : `Worth ${worth}`}
          </span>
        </div>

        <div className={styles.stage}>
          {revealButton("before")}
          <div className={styles.tape}>
            <span className={styles.edge}>…</span>
            <p className={styles.words}>
              {words.slice(start, end).map((word, i) => {
                const seed = start + i >= song.seed && start + i < song.seed + SEED_LENGTH;
                return <span key={`${round}-${start + i}`} className={seed ? styles.seed : styles.extra}>{word}</span>;
              })}
            </p>
            <span className={styles.edge}>…</span>
          </div>
          {revealButton("after")}
        </div>

        {over ? (
          <button type="button" className={cx(styles.field, styles.answer, won && styles.won)} onClick={next}>
            <span>{song.title}</span>
            <span className={styles.left}>Next <Chevron /></span>
          </button>
        ) : (
          <form
            ref={field}
            className={styles.field}
            onSubmit={(event) => {
              event.preventDefault();
              if (guess.trim() && matches[0] && !wrong.includes(matches[0].title)) choose(matches[0].title);
            }}
          >
            <input
              value={guess}
              placeholder="Name the song…"
              aria-label="Name the song"
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => { setGuess(event.target.value); setListing(true); }}
              onFocus={() => setListing(true)}
              onBlur={() => setListing(false)}
            />
            <span className={styles.left}>{GUESSES - wrong.length} <small>left</small></span>
            {listing && matches.length > 0 && (
              // Pressing an option must not blur the field first, which would close the list
              <ul className={styles.list} onPointerDown={(event) => event.preventDefault()}>
                {matches.map(({ title }) => (
                  <li key={title}>
                    <button type="button" tabIndex={-1} disabled={wrong.includes(title)} onClick={() => choose(title)}>{title}</button>
                  </li>
                ))}
              </ul>
            )}
          </form>
        )}
      </div>
    </DemoBox>
  );
}
