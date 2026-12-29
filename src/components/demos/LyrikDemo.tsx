import { useEffect, useRef, useState } from "react";
import { cx } from "../../lib/cx";
import { DemoBox } from "./DemoBox";
import styles from "./LyrikDemo.module.css";

// Beatles songs, from the biggest hits to a deep cut. Real lyrics are under
// copyright, so the words are clues about each song instead.
const SONGS = [
  { title: "Here Comes the Sun", words: "winter finally packs up and George feels warm again", seed: 5 },
  { title: "Eleanor Rigby", words: "sad strings play for a lonely churchgoer nobody visits", seed: 4 },
  { title: "Norwegian Wood", words: "while a sitar plays John spends the night in her tub", seed: 1 },
  { title: "Rocky Raccoon", words: "a cowboy loses his girl then loses the shootout too", seed: 1 },
  { title: "Hey Bulldog", words: "a piano riff barks and two Beatles howl back", seed: 1 },
];
const SEED_LENGTH = 3;
/** Points for each number of words showing, and what a wrong guess leaves of them. */
const WORD_POINTS: Record<number, number> = { 3: 100, 4: 75, 5: 55, 6: 40, 7: 30 };
const MAX_WORDS = 7;
const GUESS_MULTIPLIER = [1, 0.7, 0.45];
const GUESSES = GUESS_MULTIPLIER.length;

const points = (words: number, misses: number) => Math.round(WORD_POINTS[words] * (GUESS_MULTIPLIER[misses] ?? 0));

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
  const worth = points(shown, wrong.length);
  const cost = shown < MAX_WORDS ? worth - points(shown + 1, wrong.length) : 0;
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
        className={cx(styles.reveal, styles[side], atEdge && styles.end)}
        disabled={over || atEdge || shown === MAX_WORDS}
        onClick={() => (side === "before" ? setStart(start - 1) : setEnd(end + 1))}
        aria-label={`Reveal one word ${side}, costs ${cost} points`}
      >
        <Chevron back={side === "before"} />
        <span>{side === "before" ? "Before" : "After"}</span>
        <small>{atEdge ? `song ${side === "before" ? "start" : "end"}` : cost ? `−${cost}` : `${MAX_WORDS} max`}</small>
      </button>
    );
  };

  const edge = (stop: boolean) => (stop ? <span className={styles.stop} /> : <span className={styles.edge}>…</span>);

  return (
    <DemoBox className={styles.demo}>
      <div className={styles.page}>
        <div className={styles.top}>
          <span>Practice</span>
          <span role="status">
            {won ? <em>+{worth}</em> : over ? "Out of guesses" : `worth ${worth}`}
          </span>
        </div>

        <div className={styles.stage}>
          {revealButton("before")}
          <div className={styles.tape}>
            {edge(start === 0)}
            <p className={cx(styles.words, shown > 5 && styles.many)}>
              {words.slice(start, end).map((word, i) => {
                const seed = start + i >= song.seed && start + i < song.seed + SEED_LENGTH;
                return <span key={`${round}-${start + i}`} className={cx(seed && styles.seed)}>{word}</span>;
              })}
            </p>
            {edge(end === words.length)}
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
            <span className={cx(styles.left, wrong.length === GUESSES - 1 && styles.low)}>{GUESSES - wrong.length} <small>left</small></span>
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
