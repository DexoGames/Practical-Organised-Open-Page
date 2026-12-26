import { useEffect, useRef, useState, type ReactNode } from "react";
import { DemoBox } from "./DemoBox";
import styles from "./ForiomDemo.module.css";

type Operator = "x" | "/" | "+" | "-";
interface Step { operator: Operator; value: number }

// Each stretch of the ride follows one of these, starting from a wobble.
const FORMULAS: Step[][] = [
  [{ operator: "x", value: 2 }],
  [{ operator: "x", value: 2 }, { operator: "+", value: 1 }],
  [{ operator: "x", value: 3 }],
  [{ operator: "/", value: 2 }, { operator: "-", value: 2 }],
  [{ operator: "x", value: 4 }, { operator: "/", value: 3 }],
];

const STRETCH = 60; // how far each formula lasts
const CHANGE = 14; // how much of that is spent turning into the next one
const SPEED = 11; // units a second
const VIEW = 52; // units across the screen
const BALL_AT = 0.42; // where the ball sits across it
const TRAIL = 7;

const apply = (steps: Step[], start: number) =>
  steps.reduce((height, { operator, value }) => {
    if (operator === "x") return height * value;
    if (operator === "/") return height / value;
    return operator === "+" ? height + value : height - value;
  }, start);

const wobble = (across: number) => Math.sin((across / 12) * Math.PI);
const stretchAt = (across: number) => Math.floor(across / STRETCH);
const formulaIn = (stretch: number) => FORMULAS[((stretch % FORMULAS.length) + FORMULAS.length) % FORMULAS.length];

function heightAt(across: number) {
  const stretch = stretchAt(across);
  const from = apply(formulaIn(stretch), wobble(across));
  const into = Math.max(0, (across - stretch * STRETCH - (STRETCH - CHANGE)) / CHANGE);
  if (!into) return from;
  const ease = into * into * (3 - 2 * into);
  return from + (apply(formulaIn(stretch + 1), wobble(across)) - from) * ease;
}

/** How far the walls stand off the path. It opens and closes a little as you go. */
const gapAt = (across: number) => 1.75 + 0.45 * Math.sin(across * 0.21);

function draw(canvas: HTMLCanvasElement, across: number) {
  const context = canvas.getContext("2d");
  const { clientWidth: width, clientHeight: height } = canvas;
  if (!context || !width) return;
  const scale = Math.min(2, window.devicePixelRatio);
  if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
  }
  context.setTransform(scale, 0, 0, scale, 0, 0);

  const unit = width / VIEW;
  const rise = (height * 0.41) / 6;
  const middle = height * 0.575;
  const left = across - VIEW * BALL_AT;
  const x = (at: number) => (at - left) * unit;
  const y = (up: number) => middle - up * rise;

  context.fillStyle = "#0b2c36";
  context.fillRect(0, 0, width, height);

  // The graph paper
  context.lineWidth = 1;
  context.strokeStyle = "rgba(127, 178, 176, 0.42)";
  context.beginPath();
  for (let up = -8; up <= 8; up++) {
    context.moveTo(0, y(up));
    context.lineTo(width, y(up));
  }
  const tens = Array.from({ length: Math.ceil(VIEW / 10) + 1 }, (_, i) => (Math.floor(left / 10) + i) * 10);
  for (const ten of tens) {
    context.moveTo(x(ten), 0);
    context.lineTo(x(ten), height);
  }
  context.stroke();
  context.strokeStyle = "#e6f6f7";
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(0, middle);
  context.lineTo(width, middle);
  context.stroke();
  context.fillStyle = "#9cc4c3";
  context.font = `${Math.max(10, Math.min(15, width * 0.019))}px Arial, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "top";
  for (const ten of tens) if (ten > 0) context.fillText(String(ten), x(ten), middle + 6);

  // The walls, with a lit edge
  for (const side of [1, -1]) {
    const edge = new Path2D();
    for (let px = -4; px <= width + 4; px += 4) {
      const at = left + px / unit;
      edge.lineTo(px, y(heightAt(at) + side * gapAt(at)));
    }
    const wall = new Path2D(edge);
    wall.lineTo(width + 4, side === 1 ? -4 : height + 4);
    wall.lineTo(-4, side === 1 ? -4 : height + 4);
    wall.closePath();
    context.fillStyle = "#020607";
    context.fill(wall);
    context.strokeStyle = "rgba(120, 214, 214, 0.35)";
    context.lineWidth = 7;
    context.stroke(edge);
    context.strokeStyle = "#7fd0cf";
    context.lineWidth = 2;
    context.stroke(edge);
  }

  // The trail, thinning out behind the ball
  const size = Math.max(5.5, Math.min(11, unit * 0.72));
  const spine = Array.from({ length: 36 }, (_, i) => {
    const at = across - (i / 35) * TRAIL;
    return { x: x(at), y: y(heightAt(at)) };
  });
  const sides = spine.map((point, i) => {
    const ahead = spine[Math.max(0, i - 1)];
    const behind = spine[Math.min(35, i + 1)];
    const length = Math.hypot(ahead.x - behind.x, ahead.y - behind.y) || 1;
    const half = size * 0.92 * (1 - i / 35);
    return { point, across: ((ahead.y - behind.y) / length) * half, up: (-(ahead.x - behind.x) / length) * half };
  });
  const tail = context.createLinearGradient(spine[35].x, 0, spine[0].x, 0);
  tail.addColorStop(0, "#7a0a22");
  tail.addColorStop(1, "#f0123f");
  context.fillStyle = tail;
  context.shadowColor = "#ff2450";
  context.shadowBlur = 18 * scale;
  context.beginPath();
  for (const side of sides) context.lineTo(side.point.x + side.across, side.point.y + side.up);
  for (const side of sides.reverse()) context.lineTo(side.point.x - side.across, side.point.y - side.up);
  context.fill();

  context.shadowColor = "#fff";
  context.shadowBlur = 10 * scale;
  context.fillStyle = "#fff";
  context.beginPath();
  context.arc(spine[0].x, spine[0].y, size, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;
}

/** Boxes inside boxes, as the game shows a formula. */
function Formula({ steps }: { steps: Step[] }) {
  return steps.reduce<ReactNode>(
    (inside, { operator, value }, i) => (
      <span key={i} className={styles.box}>
        {operator === "x" ? <><b>{value}</b>x{inside}</> : <>{inside}{operator}<b>{value}</b></>}
      </span>
    ),
    <span className={styles.box}>wobble</span>,
  );
}

/** A ride through the game: the formula changes and the ball follows its curve. */
export default function ForiomDemo() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [stretch, setStretch] = useState(0);

  useEffect(() => {
    const board = canvas.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let across = 22;
    let last = 0;
    let frame = 0;

    const tick = (now: number) => {
      across += Math.min(0.05, (now - last) / 1000) * SPEED;
      last = now;
      // The formula swaps halfway through the change
      setStretch(stretchAt(across + CHANGE / 2));
      draw(board, across);
      frame = requestAnimationFrame(tick);
    };

    const resized = new ResizeObserver(() => draw(board, across));
    resized.observe(board);
    // Only runs while it's on screen
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (!entry.isIntersecting || still) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    });
    seen.observe(board);
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      seen.disconnect();
    };
  }, []);

  return (
    <DemoBox className={styles.demo}>
      <canvas ref={canvas} className={styles.graph} role="img" aria-label="A ball following the curve of a formula through a winding gap between two walls" />
      <div className={styles.formula} aria-hidden="true">
        height =
        <span key={stretch} className={styles.steps}><Formula steps={formulaIn(stretch)} /></span>
      </div>
    </DemoBox>
  );
}
