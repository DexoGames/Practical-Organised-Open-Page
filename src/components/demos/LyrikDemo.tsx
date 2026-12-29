import { useEffect, useRef, useState } from "react";
import { cx } from "../../lib/cx";
import { DemoBox } from "./DemoBox";
import styles from "./LyrikDemo.module.css";

/** Beatles songs, from the biggest hits to a deep cut. Ids are the real game's. */
const PICKS = [
  { id: "the-beatles/here-comes-the-sun", title: "Here Comes the Sun" },
  { id: "the-beatles/eleanor-rigby", title: "Eleanor Rigby" },
  { id: "the-beatles/norwegian-wood-this-bird-has-flown", title: "Norwegian Wood" },
  { id: "the-beatles/rocky-raccoon", title: "Rocky Raccoon" },
  { id: "the-beatles/hey-bulldog", title: "Hey Bulldog" },
];
/** The real game's songs. Lyrics are under copyright, so none are kept in this repo. */
const SONGS_URL = "https://lyrik.dexo.games/data/songs.json";
const SEED_LENGTH = 3;
/** Points for each number of words showing, and what a wrong guess leaves of them. */
const WORD_POINTS: Record<number, number> = { 3: 100, 4: 75, 5: 55, 6: 40, 7: 30 };
const MAX_WORDS = 7;
const GUESS_MULTIPLIER = [1, 0.7, 0.45];
const GUESSES = GUESS_MULTIPLIER.length;
/** Longer words than this don't fit on a phone. */
const LONGEST_WORD = 11;

interface Song { title: string; words: string[] }

/** Gets the songs' words first, so the cover stays up until there is a game to play. */
export async function loadLyrikDemo() {
  const response = await fetch(SONGS_URL);
  if (!response.ok) throw new Error(`Lyrik's songs: ${response.status}`);
  const { songs } = await response.json() as { songs: { id: string; w: string }[] };
  const picked = PICKS.map(({ id, title }): Song => {
    const song = songs.find((each) => each.id === id);
    if (!song) throw new Error(`Lyrik has no ${id}`);
    return { title, words: song.w.split(" ") };
  });
  return { default: () => <LyrikDemo songs={picked} /> };
}

/** Somewhere to open a song, with room to reveal words on both sides and without any of the title. */
function pickStart({ title, words }: Song) {
  const room = MAX_WORDS - SEED_LENGTH;
  const name = title.toLowerCase().split(" ").filter((word) => word !== "the");
  const starts = words.map((_, i) => i).filter((i) => {
    const seed = words.slice(i, i + SEED_LENGTH);
    return i >= room && i + MAX_WORDS <= words.length
      && new Set(seed).size > 1
      && !seed.some((word) => name.includes(word))
      && words.slice(i - room, i + MAX_WORDS).every((word) => word.length <= LONGEST_WORD);
  });
  return starts[Math.floor(Math.random() * starts.length)];
}

const points = (words: number, misses: number) => Math.round(WORD_POINTS[words] * (GUESS_MULTIPLIER[misses] ?? 0));

function Chevron({ back = false }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d={back ? "M15 4l-8 8 8 8" : "M9 4l8 8-8 8"} />
    </svg>
  );
}

/** A practice round: name the song from three words, or pay to see one more. */
function LyrikDemo({ songs }: { songs: Song[] }) {
  const [round, setRound] = useState(0);
  const song = songs[round];
  const { words } = song;
  const [seed, setSeed] = useState(() => pickStart(song));
  const [start, setStart] = useState(seed);
  const [end, setEnd] = useState(seed + SEED_LENGTH);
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
  const matches = songs.filter(({ title }) => title.toLowerCase().includes(guess.trim().toLowerCase()));

  function choose(title: string) {
    setGuess("");
    setListing(false);
    if (title === song.title) setWon(true);
    else setWrong((titles) => [...titles, title]);
  }

  function next() {
    const following = (round + 1) % songs.length;
    const opening = pickStart(songs[following]);
    setRound(following);
    setSeed(opening);
    setStart(opening);
    setEnd(opening + SEED_LENGTH);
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
                const free = start + i >= seed && start + i < seed + SEED_LENGTH;
                return <span key={`${round}-${start + i}`} className={cx(free && styles.seed)}>{word}</span>;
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
