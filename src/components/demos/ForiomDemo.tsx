import { useEffect, useRef, useState } from "react";
import { DemoBox } from "./DemoBox";
import styles from "./ForiomDemo.module.css";

type Operator = "x" | "/" | "+" | "-";
interface Term { operator: Operator; value: number }

const OPERATORS: { name: string; operator: Operator; start: number }[] = [
  { name: "Add", operator: "+", start: 1 },
  { name: "Multiply", operator: "x", start: 2 },
  { name: "Divide", operator: "/", start: 2 },
  { name: "Subtract", operator: "-", start: 1 },
];
const MAX_TERMS = 3;

const apply = (terms: Term[], height: number) =>
  terms.reduce((sum, { operator, value }) => {
    if (operator === "x") return sum * value;
    if (operator === "/") return sum / value;
    return operator === "+" ? sum + value : sum - value;
  }, height);

// Each level is the gap a formula makes. height = wobble x 3, then x 2 + 1, then / 2 - 2.
const LEVELS: Term[][] = [
  [{ operator: "x", value: 3 }],
  [{ operator: "x", value: 2 }, { operator: "+", value: 1 }],
  [{ operator: "/", value: 2 }, { operator: "-", value: 2 }],
];

// The world is 60 across and 6 up or down from the middle line.
const END = 60, REACH = 6;
const WIDTH = 600, HEIGHT = 300;
const GAP = 2.1; // how far the walls stand off the right path
const BALL = 0.55;
const x = (across: number) => (across / END) * WIDTH;
const y = (height: number) => HEIGHT / 2 - (height / REACH) * (HEIGHT / 2);
const wobble = (across: number) => Math.sin((across / 20) * Math.PI);
const heightAt = (terms: Term[], across: number) => apply(terms, wobble(across));
const steps = Array.from({ length: END * 2 + 1 }, (_, i) => i / 2);
const curve = (terms: Term[], shift: number) =>
  steps.map((across) => `${x(across)} ${y(heightAt(terms, across) + shift)}`).join("L");

const crashed = (terms: Term[], level: Term[], across: number) =>
  Math.abs(heightAt(terms, across) - heightAt(level, across)) > GAP - BALL;

/** Build a formula, press move, and see whether its curve gets through. */
export default function ForiomDemo() {
  const [levelIndex, setLevelIndex] = useState(0);
  const [terms, setTerms] = useState<Term[]>([]);
  const [run, setRun] = useState<{ at: number; state: "moving" | "crashed" | "through" } | null>(null);
  const frame = useRef(0);
  const level = LEVELS[levelIndex];

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function change(next: Term[]) {
    cancelAnimationFrame(frame.current);
    setRun(null);
    setTerms(next);
  }

  function adjust(index: number, by: number) {
    change(terms
      .map((term, i) => (i === index ? { ...term, value: Math.min(9, term.value + by) } : term))
      .filter(({ value }) => value > 0));
  }

  function move() {
    cancelAnimationFrame(frame.current);
    const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let checked = 0;
    const tick = (now: number) => {
      const at = instant ? END : Math.min(END, ((now - start) / 1000) * 26);
      for (; checked < at; checked += 0.25) {
        if (crashed(terms, level, checked)) return setRun({ at: checked, state: "crashed" });
      }
      setRun({ at, state: at === END ? "through" : "moving" });
      if (at < END) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }

  function next() {
    setLevelIndex((levelIndex + 1) % LEVELS.length);
    change([]);
  }

  const at = run?.at ?? 0;
  // A trail that thins out behind the ball
  const trail = Array.from({ length: 14 }, (_, i) => at - i * 0.55).filter((across) => across >= 0);

  return (
    <DemoBox className={styles.demo}>
      <div className={styles.blocks}>
        {OPERATORS.map(({ name, operator, start }) => (
          <button key={name} type="button" disabled={terms.length === MAX_TERMS} onClick={() => change([...terms, { operator, value: start }])}>{name}</button>
        ))}
      </div>

      <div className={styles.formula}>
        <span>height =</span>
        <span className={styles.wobble}>wobble</span>
        {terms.map(({ operator, value }, i) => (
          <span key={i} className={styles.term}>
            {operator}
            <span className={styles.number}>
              <button type="button" aria-label="Less" onClick={() => adjust(i, -1)}>−</button>
              <b>{value}</b>
              <button type="button" aria-label="More" onClick={() => adjust(i, 1)}>+</button>
            </span>
          </span>
        ))}
        {run?.state === "through"
          ? <button type="button" className={styles.next} onClick={next}>next</button>
          : <button type="button" className={styles.move} onClick={move}>move</button>}
      </div>

      <svg className={styles.graph} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" role="img" aria-label={`A winding gap between two walls. ${run?.state === "crashed" ? "The ball hit a wall." : run?.state === "through" ? "The ball got through." : ""}`}>
        <g className={styles.grid}>
          {[10, 20, 30, 40, 50].map((across) => <path key={across} d={`M${x(across)} 0V${HEIGHT}`} />)}
          {[-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].map((height) => <path key={height} d={`M0 ${y(height)}H${WIDTH}`} />)}
          <path className={styles.axis} d={`M0 ${y(0)}H${WIDTH}`} />
        </g>
        <path className={styles.wall} d={`M0 0L${curve(level, GAP)}L${WIDTH} 0Z`} />
        <path className={styles.wall} d={`M0 ${HEIGHT}L${curve(level, -GAP)}L${WIDTH} ${HEIGHT}Z`} />
      </svg>

      {/* Drawn separately, so the ball stays round whatever shape the graph is */}
      <div className={styles.world}>
        {[10, 20, 30, 40, 50].map((across) => <small key={across} style={{ left: `${(across / END) * 100}%` }}>{across}</small>)}
        {trail.map((across, i) => (
          <i
            key={i}
            className={i === 0 ? styles.ball : styles.trail}
            data-crashed={run?.state === "crashed" || undefined}
            style={{
              left: `${(across / END) * 100}%`,
              top: `${(y(heightAt(terms, across)) / HEIGHT) * 100}%`,
              scale: i === 0 ? undefined : String(1 - i / 14),
            }}
          />
        )).reverse()}
      </div>
    </DemoBox>
  );
}
