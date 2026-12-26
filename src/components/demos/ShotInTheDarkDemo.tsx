import { useEffect, useRef, useState, type PointerEvent } from "react";
import { DemoBox } from "./DemoBox";
import styles from "./ShotInTheDarkDemo.module.css";

type Wall = [left: number, top: number, right: number, bottom: number];
interface Point { x: number; y: number }
interface Spark extends Point { speedX: number; speedY: number; trail: Point[]; landed: boolean; bounces: number }
interface Bomb extends Point { speed: number; state: "falling" | "down" }
/** What a spark leaves where it touches a wall. */
interface Mark extends Point { length: number; upright: boolean }

/**
 * All positions are shares of the screen's width and height. The first maze is based on one in the trailer.
 * Every wall has to be somewhere a bomb from the top, or its sparks, can reach.
 */
const MAZES: Wall[][] = [
  [[0, 0.33, 0.7, 0.42], [0.28, 0.56, 0.8, 0.6], [0, 0.73, 0.39, 0.77], [0.61, 0.73, 1, 0.77]],
  [[0, 0.31, 0.4, 0.36], [0.57, 0.42, 1, 0.48], [0.73, 0.42, 0.78, 0.72], [0.25, 0.66, 0.78, 0.72], [0.25, 0.53, 0.29, 0.72]],
  [[0.2, 0.31, 0.53, 0.37], [0, 0.5, 0.38, 0.55], [0.65, 0.57, 1, 0.62], [0.3, 0.75, 0.7, 0.8]],
];
const mirror = (walls: Wall[]): Wall[] => walls.map(([left, top, right, bottom]) => [1 - right, top, 1 - left, bottom]);

/** Every maze, then all of them the other way round. */
const mazeFor = (round: number) => {
  const maze = MAZES[round % MAZES.length];
  return Math.floor(round / MAZES.length) % 2 ? mirror(maze) : maze;
};

const START = { x: 0.5, y: 0.17 };
/** Bombs always fall from here, above every wall. */
const DROP = 0.24;
const BOMBS = 8;
const GRAVITY = 2.1; // screen heights a second, every second
const RED = "#dc1f33";
const between = (low: number, high: number) => low + Math.random() * (high - low);

/** The game itself. Everything is kept in pixels and drawn on one canvas. */
function play(canvas: HTMLCanvasElement, grip: HTMLElement, onWin: () => void) {
  const context = canvas.getContext("2d")!;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let width = 0, height = 0;
  let maze: Wall[] = [];
  let bombs: Bomb[] = [], sparks: Spark[] = [], marks: Mark[] = [];
  let line: Point[] = [], lost: Point[] = [], lostTo = RED;
  let lostFor = 0, wonFor = 0, won = false;
  let frame = 0, last = 0, visible = false;

  const checkSize = () => Math.min(width / 38, height / 50);
  /** Low down, but always leaving room for the words under it. */
  const finish = () => Math.min(0.89 * height, height - checkSize() * 2 - 30);
  const start = () => ({ x: START.x * width, y: START.y * height });
  const wallAt = ({ x, y }: Point, room = 0) => maze.find(([left, top, right, bottom]) =>
    x > left * width - room && x < right * width + room && y > top * height - room && y < bottom * height + room);

  function placeGrip() {
    const { x, y } = start();
    grip.style.transform = `translate(${x}px, ${y}px)`;
  }

  function explode({ x, y }: Point) {
    for (let i = 0; i < 38; i++) {
      const angle = -Math.PI / 2 + between(-1.45, 1.45), speed = between(0.25, 1) * Math.min(640, (width + height) * 0.5);
      sparks.push({ x, y: y - 3, speedX: Math.cos(angle) * speed, speedY: Math.sin(angle) * speed, trail: [], landed: false, bounces: 0 });
    }
  }

  function moveSpark(spark: Spark, seconds: number) {
    spark.speedY += GRAVITY * height * seconds;
    const next = { x: spark.x + spark.speedX * seconds, y: spark.y + spark.speedY * seconds };
    const wall = wallAt(next);
    if (!wall) {
      spark.x = next.x;
      spark.y = next.y;
      spark.trail.push(next);
      if (spark.y > height + 20 || spark.x < -20 || spark.x > width + 20) spark.landed = true;
      return;
    }
    const [left, top, right, bottom] = wall;
    const upright = spark.y > top * height && spark.y < bottom * height;
    const across = upright ? (spark.speedX > 0 ? left : right) * width : next.x;
    const down = upright ? next.y : (spark.speedY > 0 ? top : bottom) * height;
    marks.push({ x: across, y: down, length: between(3, 11), upright });
    spark.trail.push({ x: across, y: down });
    if (upright) spark.speedX *= -0.25;
    else {
      spark.speedY *= -0.2;
      spark.speedX *= 0.65;
    }
    if (++spark.bounces > 2 || Math.random() < 0.35) spark.landed = true;
  }

  function moveBomb(bomb: Bomb, seconds: number) {
    bomb.speed += GRAVITY * height * seconds;
    const wall = wallAt({ x: bomb.x, y: bomb.y + bomb.speed * seconds });
    if (!wall) {
      bomb.y += bomb.speed * seconds;
      return;
    }
    bomb.y = Math.max(bomb.y, wall[1] * height);
    bomb.state = "down";
    explode(bomb);
  }

  function step(seconds: number) {
    // In small steps, so nothing jumps through a wall
    for (let left = seconds; left > 0; left -= 1 / 240) {
      for (const bomb of bombs) if (bomb.state === "falling") moveBomb(bomb, Math.min(left, 1 / 240));
      for (const spark of sparks) if (!spark.landed) moveSpark(spark, Math.min(left, 1 / 240));
    }
    bombs = bombs.filter(({ y }) => y < height + 20);
    for (const spark of sparks) {
      const keep = spark.landed ? spark.trail.length - Math.ceil(seconds * 330) : 130;
      if (spark.trail.length > keep) spark.trail.splice(0, spark.trail.length - Math.max(0, keep));
    }
    sparks = sparks.filter(({ trail, landed }) => !landed || trail.length);
    lostFor = Math.max(0, lostFor - seconds / 0.55);
    if (won) wonFor = Math.min(1, wonFor + seconds / 0.35);
  }

  function strokeLine(points: Point[]) {
    context.beginPath();
    for (const { x, y } of points) context.lineTo(x, y);
    context.stroke();
  }

  function draw() {
    const thick = Math.max(3, Math.min(5, width * 0.011));
    context.clearRect(0, 0, width, height);
    context.lineCap = context.lineJoin = "round";

    // The square you draw from
    const { x, y } = start();
    const box = Math.max(34, Math.min(50, width * 0.115));
    context.fillStyle = line.length ? "#0d0f10" : "#373c3f";
    context.beginPath();
    context.roundRect(x - box / 2, y - box / 2, box, box, 3);
    context.fill();
    context.fillStyle = line.length ? "#373c3f" : "#1b1f21";
    context.beginPath();
    context.arc(x, y, box * 0.33, 0, Math.PI * 2);
    context.fill();

    // The finish
    const checks = Math.round(width / checkSize()), check = width / checks;
    for (let i = 0; i < checks; i++) {
      for (let row = 0; row < 2; row++) {
        context.fillStyle = (i + row) % 2 ? "#0b0c0d" : won ? "#35e052" : "#fff";
        context.fillRect(i * check, finish() + row * check, check + 0.5, check + 0.5);
      }
    }

    // What the bombs have shown
    context.strokeStyle = RED;
    context.lineWidth = thick * 0.95;
    context.globalAlpha = 1 - wonFor;
    for (const mark of marks) {
      const half = mark.length / 2;
      strokeLine(mark.upright
        ? [{ x: mark.x, y: mark.y - half }, { x: mark.x, y: mark.y + half }]
        : [{ x: mark.x - half, y: mark.y }, { x: mark.x + half, y: mark.y }]);
    }
    context.globalAlpha = 1;
    for (const { trail } of sparks) if (trail.length > 1) strokeLine(trail);
    context.fillStyle = "#a9afb2";
    for (const bomb of bombs) {
      context.beginPath();
      context.arc(bomb.x, bomb.y, thick * 2.1, bomb.state === "down" ? Math.PI : 0, Math.PI * 2);
      context.fill();
    }

    context.globalAlpha = wonFor;
    context.fillStyle = "#fff";
    for (const [left, top, right, bottom] of maze) context.fillRect(left * width, top * height, (right - left) * width, (bottom - top) * height);
    context.globalAlpha = 1;

    context.lineWidth = thick;
    if (line.length > 1) {
      const colour = context.createLinearGradient(0, y, 0, finish());
      colour.addColorStop(0, "#fff");
      colour.addColorStop(0.45, "#7dfbe0");
      context.strokeStyle = colour;
      strokeLine(line);
    }
    if (lostFor > 0) {
      context.globalAlpha = lostFor;
      context.strokeStyle = lostTo;
      strokeLine(lost);
      context.globalAlpha = 1;
    }
  }

  const busy = () => sparks.length > 0 || lostFor > 0 || (won && wonFor < 1) || bombs.some(({ state }) => state === "falling");

  function tick(now: number) {
    const seconds = Math.min(1 / 30, Math.max(0, now - last) / 1000);
    last = now;
    step(seconds);
    draw();
    frame = visible && busy() ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    if (still) {
      // Everything lands at once
      while (busy()) step(1 / 60);
      return draw();
    }
    if (frame || !visible) return draw();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function drop(x: number) {
    bombs.push({ x, y: DROP * height, speed: 0, state: "falling" });
    wake();
  }

  /** The line fades and the next one starts from the square again. */
  function loseLine(colour: string) {
    if (won || !line.length) return;
    lost = line;
    line = [];
    lostTo = colour;
    lostFor = 1;
    wake();
  }

  /** Carries the line on to a point, unless something is in the way. */
  function drawTo(x: number, y: number): "on" | "lost" | "won" {
    if (!line.length) line = [start()];
    const from = line[line.length - 1];
    const to = { x: Math.min(width - 2, Math.max(2, x)), y: Math.max(2, y) };
    const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 2);
    for (let i = 1; i <= steps; i++) {
      const point = { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps };
      line.push(point);
      if (wallAt(point, 1)) {
        loseLine(RED);
        return "lost";
      }
      if (point.y > finish()) {
        line.push({ x: point.x, y: height + 10 });
        won = true;
        wake();
        onWin();
        return "won";
      }
    }
    wake();
    return "on";
  }

  function newMaze(round: number) {
    maze = mazeFor(round);
    bombs = []; sparks = []; marks = []; line = []; lost = [];
    lostFor = wonFor = 0;
    won = false;
    wake();
  }

  const resized = new ResizeObserver(() => {
    const scale = Math.min(2, window.devicePixelRatio);
    const before = { width, height };
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    if (before.width) {
      for (const point of [...bombs, ...marks, ...line]) {
        point.x *= width / before.width;
        point.y *= height / before.height;
      }
      sparks = [];
    }
    placeGrip();
    draw();
  });
  resized.observe(canvas);

  // The first bomb drops by itself, to show what they do
  let shown = false;
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) return;
    if (!shown) drop(width * 0.36);
    shown = true;
    wake();
  }, { threshold: 0.5 });
  seen.observe(canvas);

  return {
    drop, drawTo, newMaze,
    letGo: () => loseLine("#7dfbe0"),
    stop() {
      cancelAnimationFrame(frame);
      resized.disconnect();
      seen.disconnect();
    },
  };
}

/** The maze can't be seen: bombs show where its walls are, then you draw a way past them. */
export default function ShotInTheDarkDemo() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const grip = useRef<HTMLDivElement>(null);
  const game = useRef<ReturnType<typeof play> | null>(null);
  const drawing = useRef(false);
  const [round, setRound] = useState(0);
  const [streak, setStreak] = useState(0);
  const [dropped, setDropped] = useState(0);
  const [won, setWon] = useState(false);

  useEffect(() => {
    game.current = play(canvas.current!, grip.current!, () => {
      setWon(true);
      setStreak((wins) => wins + 1);
    });
    return () => game.current!.stop();
  }, []);

  useEffect(() => game.current!.newMaze(round), [round]);

  function draw(event: PointerEvent) {
    if (!drawing.current) return;
    const { left, top } = canvas.current!.getBoundingClientRect();
    if (game.current!.drawTo(event.clientX - left, event.clientY - top) !== "on") drawing.current = false;
  }

  const hint = won ? "" : dropped === 0 ? "Tap to drop a bomb" : streak === 0 ? "Draw from the square to the finish" : "";

  return (
    <DemoBox className={styles.demo}>
      <canvas
        ref={canvas}
        className={styles.field}
        role="img"
        aria-label="An invisible maze. Tap to drop a bomb from the top, and its sparks mark the walls they hit."
        onClick={(event) => {
          if (won || dropped === BOMBS) return;
          game.current!.drop(event.clientX - event.currentTarget.getBoundingClientRect().left);
          setDropped(dropped + 1);
        }}
      />
      <div
        ref={grip}
        className={styles.grip}
        hidden={won}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          drawing.current = true;
        }}
        onPointerMove={draw}
        // However the drag ends: lifted, or taken over by the browser
        onLostPointerCapture={() => {
          drawing.current = false;
          game.current!.letGo();
        }}
      />
      <div className={styles.energy} role="meter" aria-label="Bombs left" aria-valuemin={0} aria-valuemax={BOMBS} aria-valuenow={BOMBS - dropped}>
        <i style={{ transform: `scaleX(${1 - dropped / BOMBS})` }} />
      </div>
      <button
        type="button"
        className={styles.next}
        onClick={() => {
          setRound(round + 1);
          setDropped(0);
          setWon(false);
        }}
      >
        {won ? "Next" : "Skip"}
      </button>
      <span className={styles.streak}>Streak: {streak}</span>
      <span className={styles.hint} aria-live="polite">{hint}</span>
    </DemoBox>
  );
}
