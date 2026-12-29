import { useMemo, useState } from "react";
import { cx } from "../../lib/cx";
import corners from "./apexle-corners.json";
import { DemoBox } from "./DemoBox";
import styles from "./ApexleDemo.module.css";

/** Every corner on offer. Only three of them have telemetry here. */
const OPTIONS = [
  ...corners.map(({ name, circuit }) => ({ name, circuit })),
  { name: "Luffield", circuit: "Silverstone" },
  { name: "Stowe", circuit: "Silverstone" },
  { name: "Pouhon", circuit: "Spa-Francorchamps" },
  { name: "Parabolica", circuit: "Monza" },
].sort((a, b) => a.circuit.localeCompare(b.circuit));
const GUESSES = 6;

// The same drawing sizes as the real chart
const W = 720, H = 226;
const SPEED_TOP = 8, SPEED_BOTTOM = 157, INPUT_TOP = 171, INPUT_BOTTOM = 224;
const MAP_W = 260, MAP_H = 250, MAP_PAD = 22;

type Corner = (typeof corners)[number];

/** Turns distance, speed, throttle and brake readings into chart shapes. */
function chartShapes({ trace }: Corner) {
  const end = trace[trace.length - 1][0];
  const speeds = trace.map(([, speed]) => speed);
  const min = Math.min(...speeds), max = Math.max(...speeds);
  const low = min - (max - min) * 0.12 - 2;
  const high = max + (max - min) * 0.08 + 2;
  const x = (distance: number) => (distance / end) * W;

  const brakes: [number, number][] = [];
  trace.forEach(([distance, , , brake], i) => {
    if (!brake) return;
    const to = trace[Math.min(i + 1, trace.length - 1)][0];
    const previous = brakes[brakes.length - 1];
    if (previous && previous[1] === distance) previous[1] = to;
    else brakes.push([distance, to]);
  });

  return {
    speed: trace.map(([d, s]) => `${x(d)},${SPEED_BOTTOM - ((s - low) / (high - low)) * (SPEED_BOTTOM - SPEED_TOP)}`).join(" "),
    throttle: `${x(0)},${INPUT_BOTTOM} ${trace.map(([d, , t]) => `${x(d)},${INPUT_BOTTOM - (t / 100) * (INPUT_BOTTOM - INPUT_TOP)}`).join(" ")} ${x(end)},${INPUT_BOTTOM}`,
    brakes: brakes.map(([from, to]) => ({ x: x(from), width: x(to) - x(from) })),
    apex: x(trace[speeds.indexOf(min)][0]),
  };
}

/** Fits the racing line into the map, with the apex at its origin. */
function mapShapes({ shape }: Corner) {
  const xs = shape.map(([x]) => x), ys = shape.map(([, y]) => y);
  const minX = Math.min(...xs), maxY = Math.max(...ys);
  const spanX = Math.max(...xs) - minX, spanY = maxY - Math.min(...ys);
  const scale = Math.min((MAP_W - 2 * MAP_PAD) / spanX, (MAP_H - 2 * MAP_PAD) / spanY);
  const x = (value: number) => (MAP_W - spanX * scale) / 2 + (value - minX) * scale;
  const y = (value: number) => (MAP_H - spanY * scale) / 2 + (maxY - value) * scale;
  const turn = shape.slice(2).reduce((sum, [cx_, cy], i) => {
    const [ax, ay] = shape[i], [bx, by] = shape[i + 1];
    return sum + (bx - ax) * (cy - by) - (by - ay) * (cx_ - bx);
  }, 0);
  return { line: shape.map(([a, b]) => `${x(a)},${y(b)}`).join(" "), apex: { x: x(0), y: y(0) }, right: turn < 0 };
}

/** The daily puzzle on real telemetry: which corner is this? */
export default function ApexleDemo() {
  const [round, setRound] = useState(0);
  const [pro, setPro] = useState(false); // no corner map to help
  const [guess, setGuess] = useState("");
  const [listing, setListing] = useState(false);
  const [guessed, setGuessed] = useState<string[]>([]);
  const corner = corners[round];
  const chart = useMemo(() => chartShapes(corner), [corner]);
  const map = useMemo(() => mapShapes(corner), [corner]);

  const solved = guessed.includes(corner.name);
  const over = solved || guessed.length === GUESSES;
  const matches = OPTIONS.filter(({ name, circuit }) =>
    `${circuit} ${name}`.toLowerCase().includes(guess.trim().toLowerCase()));

  function choose(name: string) {
    setGuessed((names) => [...names, name]);
    setGuess("");
    setListing(false);
  }

  function next() {
    setRound((round + 1) % corners.length);
    setGuessed([]);
  }

  // Beside the apex, or under it where there's no room
  const label = map.apex.x < MAP_W - 64
    ? { x: map.apex.x + 16, y: map.apex.y + 7 }
    : { x: Math.min(map.apex.x, MAP_W - 22), y: map.apex.y + 32, textAnchor: "middle" as const };

  return (
    <DemoBox className={cx(styles.demo, pro && styles.pro)}>
      <div className={styles.page}>
        <div className={styles.hero}>
          <div className={styles.top}>
            <h4 className={styles.title}>Guess the <span>corner</span></h4>
            <div className={styles.levels} role="group" aria-label="Difficulty">
              <button type="button" aria-pressed={!pro} onClick={() => setPro(false)}>Rookie</button>
              <button type="button" aria-pressed={pro} onClick={() => setPro(true)}>Pro</button>
            </div>
          </div>

          <div className={styles.frame}>
            <div className={styles.puzzle}>
              <div className={styles.telemetry}>
                <div className={styles.legend}>
                  <span><i className={styles.swSpeed} /> Speed</span>
                  <span><i className={styles.swThrottle} /> Throttle</span>
                  <span><i className={styles.swBrake} /> Brake</span>
                  <b>{map.right ? "Right ▶" : "◀ Left"}</b>
                </div>
                <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Speed, throttle and brake through the mystery corner">
                  {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                    const y = SPEED_TOP + t * (SPEED_BOTTOM - SPEED_TOP);
                    return <line key={t} x1={0} x2={W} y1={y} y2={y} className={styles.grid} />;
                  })}
                  {chart.brakes.map(({ x, width }) => (
                    <rect key={x} x={x} y={INPUT_TOP} width={width} height={INPUT_BOTTOM - INPUT_TOP} className={styles.brake} />
                  ))}
                  <polygon points={chart.throttle} className={styles.throttle} />
                  <line x1={0} x2={W} y1={INPUT_BOTTOM} y2={INPUT_BOTTOM} className={styles.baseline} />
                  <line x1={chart.apex} x2={chart.apex} y1={SPEED_TOP} y2={INPUT_BOTTOM} className={styles.apexLine} />
                  <polyline points={chart.speed} className={styles.speed} />
                </svg>
              </div>
              {!pro && <div className={styles.map}>
                <span className={styles.caption}>Corner map</span>
                <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} role="img" aria-label="The mystery corner from above">
                  <polyline points={map.line} className={styles.track} />
                  <circle cx={map.apex.x} cy={map.apex.y} r={8} className={styles.apex} />
                  <text {...label} className={styles.apexLabel}>Apex</text>
                </svg>
              </div>}
            </div>
          </div>

          {over ? (
            <button type="button" className={cx(styles.input, styles.answer, solved && styles.solved)} onClick={next}>
              <span><b>{corner.circuit}</b> {corner.name}</span>
              <span>Next ▶</span>
            </button>
          ) : (
            <form
              className={styles.wrap}
              onSubmit={(event) => {
                event.preventDefault();
                if (guess.trim() && matches[0] && !guessed.includes(matches[0].name)) choose(matches[0].name);
              }}
            >
              <input
                className={styles.input}
                value={guess}
                placeholder="Guess a corner or circuit…"
                aria-label="Guess a corner or circuit"
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => { setGuess(event.target.value); setListing(true); }}
                onFocus={() => setListing(true)}
                onBlur={() => setListing(false)}
              />
              {listing && matches.length > 0 && (
                // Pressing an option must not blur the field first, which would close the list
                <ul className={styles.list} onPointerDown={(event) => event.preventDefault()}>
                  {matches.map(({ name, circuit }) => (
                    <li key={name}>
                      <button type="button" tabIndex={-1} disabled={guessed.includes(name)} onClick={() => choose(name)}>
                        <b>{circuit}</b> {name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </form>
          )}

        </div>

        <div className={styles.guesses}>
          <div>
            <h5>Your guesses</h5>
            <b role="status">Lap {Math.min(guessed.length + (over ? 0 : 1), GUESSES)}<small>/{GUESSES}</small></b>
          </div>
          <ol className={styles.row}>
            {Array.from({ length: GUESSES }, (_, i) => (
              <li key={i} className={cx(guessed[i] && (guessed[i] === corner.name ? styles.right : styles.wrong))} title={guessed[i]}>{guessed[i]}</li>
            ))}
          </ol>
        </div>
      </div>
    </DemoBox>
  );
}
