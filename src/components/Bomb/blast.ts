/**
 * Blows the page apart. Everything on screen is swapped for copies that behave
 * like solid objects: the wave front reaches near things first and throws small
 * things further, then they fall, tumble, pile up along the bottom of the
 * window, and are swept back to where they belong.
 */

/** Pixels per second. The visible ring is drawn at the same speed. */
export const WAVE_SPEED = 2600;

const GRAVITY = 2600;
const FORCE = 2700;
const BOUNCE = 0.22;
const FRICTION = 0.5;
const STEP = 1 / 120;
const MOST_PIECES = 170;
const LETTERS_FROM = 34; // text this big breaks into letters, smaller text into words
const LONGEST_FALL = 3.2;
const LIE_STILL = 0.45;
const RETURN_TIME = 0.75;
const COLUMN = 8; // how finely the heap's outline is stored

/** Thrown in one piece. Buttons that are only words are marked "text" and break up instead. */
const WHOLE = '[data-blast="piece"], a, button:not([data-blast="text"]), img, input, textarea';
/** What a copy can't pick up from its class names once it leaves its parent. */
const INHERITED = [
  "display", "padding", "border", "background", "box-shadow", "color", "clip-path",
  "font-family", "font-size", "font-weight", "line-height", "letter-spacing", "text-transform", "text-align",
];

interface Point { x: number; y: number }

interface Piece {
  copy: HTMLElement;
  /** Where the real thing is now. Bits of the bomb have no home. */
  home?: () => DOMRect;
  x: number;
  y: number;
  angle: number;
  halfWidth: number;
  halfHeight: number;
  /** Points around the edge that can touch things. */
  edge: Point[];
  velocityX: number;
  velocityY: number;
  spin: number;
  /** One over the mass, and over the resistance to spinning. */
  lightness: number;
  spinLightness: number;
  drag: number;
  hitAt: number;
  launched: boolean;
  still: number;
  asleep: boolean;
}

const between = (low: number, high: number) => low + Math.random() * (high - low);
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** False for anything off screen or behind something else, like a covered sheet. */
function onScreen(element: Element, rect: DOMRect) {
  const left = Math.max(0, rect.left), right = Math.min(innerWidth, rect.right);
  const top = Math.max(0, rect.top), bottom = Math.min(innerHeight, rect.bottom);
  if (right - left < 2 || bottom - top < 2) return false;
  const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
  return hit !== null && (element.contains(hit) || hit.contains(element));
}

function makePiece(copy: HTMLElement, rect: DOMRect, origin: Point, home?: () => DOMRect): Piece {
  const halfWidth = rect.width / 2, halfHeight = rect.height / 2;
  const x = rect.left + halfWidth, y = rect.top + halfHeight;
  const mass = Math.max(200, rect.width * rect.height);

  const edge: Point[] = [];
  const across = clamp(Math.ceil(rect.width / 60), 1, 8), down = clamp(Math.ceil(rect.height / 60), 1, 8);
  for (let i = 0; i <= across; i++) {
    const px = -halfWidth + (rect.width * i) / across;
    edge.push({ x: px, y: -halfHeight }, { x: px, y: halfHeight });
  }
  for (let i = 1; i < down; i++) {
    const py = -halfHeight + (rect.height * i) / down;
    edge.push({ x: -halfWidth, y: py }, { x: halfWidth, y: py });
  }

  Object.assign(copy.style, {
    position: "absolute", left: "0", top: "0", margin: "0", boxSizing: "border-box",
    width: `${rect.width}px`, height: `${rect.height}px`, willChange: "transform",
    translate: "none", transition: "none", transform: `translate(${rect.left}px, ${rect.top}px)`,
  });

  return {
    copy, home, x, y, angle: 0, halfWidth, halfHeight, edge,
    velocityX: 0, velocityY: 0, spin: 0,
    lightness: 1 / mass,
    spinLightness: 12 / (mass * (rect.width ** 2 + rect.height ** 2)),
    drag: clamp(40 / Math.sqrt(mass), 0.06, 1.1),
    hitAt: Math.hypot(x - origin.x, y - origin.y) / WAVE_SPEED,
    launched: false, still: 0, asleep: false,
  };
}

function keepLook(copy: HTMLElement, element: HTMLElement) {
  const style = getComputedStyle(element);
  for (const property of INHERITED) copy.style.setProperty(property, style.getPropertyValue(property));
}

function copyWhole(element: HTMLElement) {
  const copy = element.cloneNode(true) as HTMLElement;
  keepLook(copy, element);
  // Demos bring all their own styles, and have far too many parts to go through
  if (!element.querySelector("[data-demo]")) {
    const parts = element.querySelectorAll<HTMLElement>("*:not(svg *)");
    copy.querySelectorAll<HTMLElement>("*:not(svg *)").forEach((part, i) => keepLook(part, parts[i]));
  }
  for (const part of [copy, ...copy.querySelectorAll("[id]")]) part.removeAttribute("id");
  return copy;
}

function copyText(text: string, height: number, style: CSSStyleDeclaration) {
  const copy = document.createElement("span");
  copy.textContent = text;
  Object.assign(copy.style, {
    fontFamily: style.fontFamily, fontSize: style.fontSize, fontWeight: style.fontWeight,
    letterSpacing: style.letterSpacing, textTransform: style.textTransform,
    color: style.color, lineHeight: `${height}px`, whiteSpace: "pre",
  });
  return copy;
}

/** Splits some text into the runs that will fly together: letters, or a few words on one line. */
function* textRuns(node: Text, letters: boolean): Generator<Range> {
  const words = [...node.data.matchAll(letters ? /\S/gu : /\S+/g)];
  let run: Range | null = null, top = 0, left = 0;
  for (const { index, 0: word } of words) {
    const range = document.createRange();
    range.setStart(node, index);
    range.setEnd(node, index + word.length);
    const rect = range.getBoundingClientRect();
    if (run && !letters && Math.abs(rect.top - top) < 2 && left-- > 0) {
      run.setEnd(node, index + word.length);
      continue;
    }
    if (run) yield run;
    run = range;
    top = rect.top;
    left = Math.floor(between(0, 3));
  }
  if (run) yield run;
}

/** Copies everything in view, and lists the originals to hide meanwhile. */
function breakUp(page: HTMLElement, origin: Point) {
  const pieces: Piece[] = [];
  const originals = new Set<HTMLElement>();
  const skipped = '[data-blast="hinge"], [inert], .sr-only';

  for (const element of page.querySelectorAll<HTMLElement>(WHOLE)) {
    if (element.closest(skipped) || element.parentElement!.closest(WHOLE)) continue;
    const rect = element.getBoundingClientRect();
    if (!onScreen(element, rect)) continue;
    pieces.push(makePiece(copyWhole(element), rect, origin, () => element.getBoundingClientRect()));
    originals.add(element);
  }

  const texts = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  while (texts.nextNode() && pieces.length < MOST_PIECES) {
    const node = texts.currentNode as Text;
    const parent = node.parentElement!;
    if (!node.data.trim() || parent.closest(WHOLE) || parent.closest(skipped)) continue;
    const box = parent.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) continue;
    const style = getComputedStyle(parent);
    for (const run of textRuns(node, parseFloat(style.fontSize) >= LETTERS_FROM)) {
      const rect = run.getBoundingClientRect();
      if (!onScreen(parent, rect)) continue;
      pieces.push(makePiece(copyText(run.toString(), rect.height, style), rect, origin, () => run.getBoundingClientRect()));
      originals.add(parent);
    }
  }
  return { pieces, originals };
}

function bombShards(origin: Point): Piece[] {
  return Array.from({ length: 11 }, (_, i) => {
    const size = between(14, 34);
    const shard = document.createElement("span");
    const corner = () => `${between(0, 30)}%`;
    shard.style.background = i % 3 ? "#262a26" : "#3d433c";
    shard.style.clipPath = `polygon(${corner()} 0, 100% ${corner()}, ${between(60, 100)}% 100%, 0 ${between(55, 100)}%)`;
    const from = new DOMRect(origin.x + between(-34, 34) - size / 2, origin.y + between(-40, 24) - size / 2, size, size * between(0.5, 0.9));
    return makePiece(shard, from, origin);
  });
}

function launch(piece: Piece, origin: Point) {
  const x = piece.x - origin.x, y = piece.y - origin.y;
  const distance = Math.hypot(x, y) || 1;
  const fading = 1 / (1 + (distance / (Math.hypot(innerWidth, innerHeight) * 0.45)) ** 1.5);
  // Heavy things barely shift where scraps of text go flying
  const speed = FORCE * fading * clamp((9000 * piece.lightness) ** 0.3, 0.2, 1.2) * between(0.8, 1.15);
  // Nothing sits under the bomb, so the blast always lifts a little
  const pushX = (x / distance) * speed * between(0.3, 0.95), pushY = (y / distance - 0.4) * speed;
  piece.velocityX += pushX;
  piece.velocityY += pushY;
  // Hit off centre, so it tumbles
  const armX = between(-0.4, 0.4) * piece.halfWidth, armY = between(-0.4, 0.4) * piece.halfHeight;
  const twist = (armX * pushY - armY * pushX) * (piece.spinLightness / piece.lightness);
  piece.spin += clamp(twist, -13, 13);
  piece.launched = true;
}

/** Pushes a piece off a surface at one point, with bounce and friction. */
function touch(piece: Piece, armX: number, armY: number, normalX: number, normalY: number, depth: number) {
  const speedX = piece.velocityX - piece.spin * armY, speedY = piece.velocityY + piece.spin * armX;
  const into = speedX * normalX + speedY * normalY;

  const lift = Math.min(depth * 0.25, 3);
  piece.x += normalX * lift;
  piece.y += normalY * lift;
  if (into >= 0) return;

  const push = (nx: number, ny: number, amount: number) => {
    piece.velocityX += nx * amount * piece.lightness;
    piece.velocityY += ny * amount * piece.lightness;
    piece.spin += (armX * ny - armY * nx) * amount * piece.spinLightness;
  };
  const resistance = (nx: number, ny: number) => piece.lightness + (armX * ny - armY * nx) ** 2 * piece.spinLightness;

  const bounce = into < -140 ? BOUNCE : 0;
  const pressure = (-(1 + bounce) * into) / resistance(normalX, normalY);
  push(normalX, normalY, pressure);

  const slideX = -normalY, slideY = normalX;
  const sliding = speedX * slideX + speedY * slideY;
  push(slideX, slideY, clamp(-sliding / resistance(slideX, slideY), -FRICTION * pressure, FRICTION * pressure));
}

/** The outline of everything that has come to rest, one height per column. */
class Heap {
  private tops = new Float32Array(Math.ceil(innerWidth / COLUMN) + 1).fill(innerHeight);

  at(x: number) {
    return this.tops[clamp(Math.floor(x / COLUMN), 0, this.tops.length - 1)];
  }

  /** Which way the heap faces here, so things slide off its sides. */
  facing(x: number): Point {
    const slope = clamp((this.at(x + COLUMN * 3) - this.at(x - COLUMN * 3)) / (COLUMN * 6), -2, 2);
    const length = Math.hypot(slope, 1);
    return { x: slope / length, y: -1 / length };
  }

  add(piece: Piece) {
    // Big flat things lie at the back, and the rest lands in front of them
    if (Math.min(piece.halfWidth, piece.halfHeight) > 75) return;
    const cos = Math.cos(piece.angle), sin = Math.sin(piece.angle);
    // Things in a heap overlap, so only the middle of each one holds others up
    const width = piece.halfWidth * 0.7, height = piece.halfHeight * 0.3;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => ({
      x: piece.x + sx * width * cos - sy * height * sin,
      y: piece.y + sx * width * sin + sy * height * cos,
    }));
    corners.forEach((from, i) => {
      const to = corners[(i + 1) % 4];
      const steps = Math.ceil(Math.abs(to.x - from.x) / COLUMN) + 1;
      for (let step = 0; step <= steps; step++) {
        const column = Math.floor((from.x + ((to.x - from.x) * step) / steps) / COLUMN);
        const y = from.y + ((to.y - from.y) * step) / steps;
        if (column < 0 || column >= this.tops.length) continue;
        // A heap can't be a spike: it may only stand so far above the ground beside it
        const beside = Math.max(this.at((column - 7) * COLUMN), this.at((column + 7) * COLUMN));
        this.tops[column] = Math.min(this.tops[column], Math.max(y, beside - 60));
      }
    });
  }
}

function advance(piece: Piece, heap: Heap) {
  piece.velocityY += GRAVITY * STEP;
  const slow = Math.exp(-piece.drag * STEP);
  piece.velocityX *= slow;
  piece.velocityY *= slow;
  piece.spin *= Math.exp(-(piece.drag + 0.25) * STEP);
  piece.x += piece.velocityX * STEP;
  piece.y += piece.velocityY * STEP;
  piece.angle += piece.spin * STEP;

  const cos = Math.cos(piece.angle), sin = Math.sin(piece.angle);
  let touching = false;
  for (let round = 0; round < 2; round++) {
    for (const point of piece.edge) {
      const armX = point.x * cos - point.y * sin, armY = point.x * sin + point.y * cos;
      const x = piece.x + armX, y = piece.y + armY;
      const ground = heap.at(x);
      if (y > ground) {
        touching = true;
        const face = heap.facing(x);
        touch(piece, armX, armY, face.x, face.y, y - ground);
      }
      if (x < 0) touch(piece, armX, armY, 1, 0, -x);
      else if (x > innerWidth) touch(piece, armX, armY, -1, 0, x - innerWidth);
    }
  }

  const moving = Math.hypot(piece.velocityX, piece.velocityY) + Math.abs(piece.spin) * Math.max(piece.halfWidth, piece.halfHeight);
  piece.still = touching && moving < 60 ? piece.still + STEP : 0;
  if (piece.still > 0.12) {
    piece.asleep = true;
    heap.add(piece);
  }
}

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/** The top bar loses its right-hand screw, swings, and is pushed back up. */
function hingeFor(bar: HTMLElement | null) {
  const droop = bar ? Math.min(0.2, Math.asin(Math.min(1, 150 / bar.offsetWidth))) : 0;
  let angle = 0, speed = 0;
  return {
    drop(seconds: number) {
      speed += (-70 * (angle - droop) - 3.4 * speed) * seconds;
      angle += speed * seconds;
    },
    lift(seconds: number) {
      speed += (-150 * angle - 24 * speed) * seconds;
      angle += speed * seconds;
    },
    draw() {
      if (bar) bar.style.transform = `rotate(${angle}rad)`;
    },
    fix() {
      if (bar) bar.style.transform = bar.style.transformOrigin = "";
    },
    loosen() {
      if (bar) bar.style.transformOrigin = "0 50%";
    },
  };
}

/** Starts the blast. Returns a function that stops it and puts everything back. */
export function blast(page: HTMLElement, debris: HTMLElement, origin: Point, onSwept: () => void, onDone: () => void) {
  const { pieces: scenery, originals } = breakUp(page, origin);
  const pieces = [...scenery, ...bombShards(origin)];
  const heap = new Heap();
  const bar = page.querySelector<HTMLElement>('[data-blast="hinge"]');
  const hinge = hingeFor(bar);
  hinge.loosen();

  // Biggest at the back
  debris.append(...[...pieces].sort((a, b) => a.lightness - b.lightness).map(({ copy }) => copy));
  const visibility = new Map([...originals].map((element) => [element, element.style.visibility]));
  for (const element of originals) element.style.visibility = "hidden";

  const jolt = page.animate(
    [0, -13, 10, -7, 5, -3, 1, 0].map((x, i) => ({ transform: `translate(${x}px, ${(i % 2 ? 0.7 : -0.5) * x}px)` })),
    { duration: 520, easing: "ease-out" },
  );

  let frame = 0, before = performance.now(), time = 0, behind = 0;
  let sweep: { start: number; poses: { x: number; y: number; angle: number; delay: number }[] } | null = null;

  function draw(piece: Piece) {
    piece.copy.style.transform =
      `translate(${piece.x - piece.halfWidth}px, ${piece.y - piece.halfHeight}px) rotate(${piece.angle}rad)`;
  }

  function fall(seconds: number) {
    behind += seconds;
    for (; behind >= STEP; behind -= STEP) {
      time += STEP;
      for (const piece of pieces) {
        if (piece.asleep || time < piece.hitAt) continue;
        if (!piece.launched) launch(piece, origin);
        advance(piece, heap);
      }
      if (time > 0.12) hinge.drop(STEP);
    }
    pieces.forEach(draw);
  }

  function startSweep() {
    sweep = {
      start: time,
      poses: pieces.map(({ x, y, angle }) => ({
        x, y,
        // unwind the short way
        angle: Math.atan2(Math.sin(angle), Math.cos(angle)),
        delay: between(0, 0.22) + (0.3 * x) / innerWidth,
      })),
    };
    onSwept();
  }

  /** Follows the real positions, so scrolling meanwhile doesn't matter. */
  function sweepBack(seconds: number) {
    time += seconds;
    hinge.lift(seconds);
    let done = true;
    pieces.forEach((piece, i) => {
      const from = sweep!.poses[i];
      const progress = clamp((time - sweep!.start - from.delay) / RETURN_TIME, 0, 1);
      if (progress < 1) done = false;
      const rect = piece.home?.();
      if (!rect?.width) {
        piece.copy.style.opacity = String(1 - progress);
        return;
      }
      const t = ease(progress);
      piece.x = from.x + (rect.left + rect.width / 2 - from.x) * t;
      piece.y = from.y + (rect.top + rect.height / 2 - from.y) * t;
      piece.angle = from.angle * (1 - t);
      draw(piece);
    });
    return done;
  }

  function restore() {
    cancelAnimationFrame(frame);
    jolt.cancel();
    hinge.fix();
    for (const [element, value] of visibility) element.style.visibility = value;
    debris.replaceChildren();
  }

  let settledAt = Infinity;
  function tick(now: number) {
    const seconds = Math.min(1 / 30, (now - before) / 1000);
    before = now;
    if (!sweep) {
      fall(seconds);
      if (settledAt === Infinity && (time > LONGEST_FALL || pieces.every(({ asleep }) => asleep))) settledAt = time;
      if (time > settledAt + LIE_STILL) startSweep();
    } else if (sweepBack(seconds)) {
      restore();
      onDone();
      return;
    }
    hinge.draw();
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  return restore;
}
