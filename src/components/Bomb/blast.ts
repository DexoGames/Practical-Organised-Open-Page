/**
 * Blows the page apart. Everything on screen is swapped for copies that behave
 * like solid objects: the wave front reaches near things first and throws small
 * things further, then they fall, tumble, pile up along the bottom of the
 * window. A moment later they pull themselves together and hop back home, with
 * a few going to the wrong place first.
 */

import styles from "./Bomb.module.css";

/** Pixels per second. The visible ring is drawn at the same speed. */
export const WAVE_SPEED = 2600;

const GRAVITY = 2800;
const FORCE = 4100;
const BOUNCE = 0.22;
const FRICTION = 0.5;
const STEP = 1 / 120;
const MOST_PIECES = 210;
const MOST_SHARDS = 54;
const LETTERS_FROM = 34; // text this big breaks into letters, smaller text into words
const LONGEST_FALL = 3.4;
const LIE_STILL = 0.7;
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
  /** The real thing this is all or part of. */
  element?: HTMLElement;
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
  /** Bigger than 1 when it is flying at the glass. */
  scale: number;
  /** Where on the glass it will hit, for the few that do. */
  splat?: Point;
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

/** The points around a box that can touch things. */
function boxEdge(rect: DOMRect) {
  const halfWidth = rect.width / 2, halfHeight = rect.height / 2;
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
  return edge;
}

function makePiece(copy: HTMLElement, rect: DOMRect, origin: Point, home?: () => DOMRect, edge = boxEdge(rect)): Piece {
  const halfWidth = rect.width / 2, halfHeight = rect.height / 2;
  const x = rect.left + halfWidth, y = rect.top + halfHeight;
  const mass = Math.max(200, rect.width * rect.height);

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
    launched: false, still: 0, asleep: false, scale: 1,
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

/** Copies come with blank canvases. */
function copyCanvases(copy: HTMLElement, element: HTMLElement) {
  const drawn = element.querySelectorAll("canvas");
  copy.querySelectorAll("canvas").forEach((canvas, i) => {
    if (drawn[i].width) canvas.getContext("2d")?.drawImage(drawn[i], 0, 0);
  });
}

/** Breaks something big into jagged bits, each showing its own part of it. */
function shatter(element: HTMLElement, rect: DOMRect, origin: Point): Piece[] {
  const whole = copyWhole(element);
  const across = clamp(Math.round(rect.width / 175), 1, 4), down = clamp(Math.round(rect.height / 165), 1, 4);
  if (across * down === 1) {
    copyCanvases(whole, element);
    return [makePiece(whole, rect, origin, () => element.getBoundingClientRect())];
  }
  const corner = (column: number, row: number): Point => ({
    x: ((column + (column % across ? between(-0.33, 0.33) : 0)) * rect.width) / across,
    y: ((row + (row % down ? between(-0.33, 0.33) : 0)) * rect.height) / down,
  });
  const corners = Array.from({ length: down + 1 }, (_, row) => Array.from({ length: across + 1 }, (_, column) => corner(column, row)));

  const bits: Point[][] = [];
  for (let row = 0; row < down; row++) {
    for (let column = 0; column < across; column++) {
      const [a, b, c, d] = [corners[row][column], corners[row][column + 1], corners[row + 1][column + 1], corners[row + 1][column]];
      if (Math.random() < 0.45) bits.push([a, b, c], [a, c, d]);
      else bits.push([a, b, c, d]);
    }
  }

  return bits.map((points) => {
    const left = Math.min(...points.map(({ x }) => x)), top = Math.min(...points.map(({ y }) => y));
    const width = Math.max(...points.map(({ x }) => x)) - left, height = Math.max(...points.map(({ y }) => y)) - top;
    const bit = document.createElement("div");
    const picture = whole.cloneNode(true) as HTMLElement;
    copyCanvases(picture, element);
    Object.assign(picture.style, {
      position: "absolute", left: `${-left}px`, top: `${-top}px`, margin: "0", boxSizing: "border-box",
      width: `${rect.width}px`, height: `${rect.height}px`, maxWidth: "none", translate: "none", transition: "none",
    });
    bit.style.overflow = "hidden";
    bit.style.clipPath = `polygon(${points.map(({ x, y }) => `${x - left}px ${y - top}px`).join(",")})`;
    bit.append(picture);
    const edge = points.flatMap((point, i) => {
      const next = points[(i + 1) % points.length];
      return [point, { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 }];
    }).map(({ x, y }) => ({ x: x - left - width / 2, y: y - top - height / 2 }));
    return makePiece(bit, new DOMRect(rect.left + left, rect.top + top, width, height), origin, () => {
      const now = element.getBoundingClientRect();
      return new DOMRect(now.left + left, now.top + top, now.width && width, height);
    }, edge);
  });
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
  let shards = 0;
  const skipped = '[data-blast="hinge"], [inert], .sr-only';

  for (const element of page.querySelectorAll<HTMLElement>(WHOLE)) {
    if (element.closest(skipped) || element.parentElement!.closest(WHOLE)) continue;
    const rect = element.getBoundingClientRect();
    if (!onScreen(element, rect)) continue;
    if (rect.width * rect.height > 26000 && shards < MOST_SHARDS) {
      // Leave out the parts that are under something else, like the next sheet
      const bits = shatter(element, rect, origin).filter(({ home }) => {
        const bit = home!();
        const inView = bit.right > 2 && bit.bottom > 2 && bit.left < innerWidth - 2 && bit.top < innerHeight - 2;
        return !inView || onScreen(element, bit);
      });
      if (!bits.length) continue;
      for (const bit of bits) bit.element = element;
      shards += bits.length;
      pieces.push(...bits);
    } else {
      const copy = copyWhole(element);
      copyCanvases(copy, element);
      pieces.push({ ...makePiece(copy, rect, origin, () => element.getBoundingClientRect()), element });
    }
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
      pieces.push({ ...makePiece(copyText(run.toString(), rect.height, style), rect, origin, () => run.getBoundingClientRect()), element: parent });
      originals.add(parent);
    }
  }
  return { pieces, originals };
}

function bombShards(origin: Point): Piece[] {
  return Array.from({ length: 16 }, (_, i) => {
    const size = between(14, 34);
    const shard = document.createElement("span");
    const corner = () => `${between(0, 30)}%`;
    shard.style.background = i % 3 ? "#292b32" : "#50544e";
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
  const speed = FORCE * fading * clamp((9000 * piece.lightness) ** 0.24, 0.42, 1.2) * between(0.75, 1.2);
  // Nothing sits under the bomb, so the blast always lifts a little
  const pushX = (x / distance) * speed * between(0.3, 0.95), pushY = (y / distance - 0.5) * speed;
  piece.velocityX += pushX;
  piece.velocityY += pushY;
  // Hit off centre, so it tumbles
  const armX = between(-0.4, 0.4) * piece.halfWidth, armY = between(-0.4, 0.4) * piece.halfHeight;
  const twist = (armX * pushY - armY * pushX) * (piece.spinLightness / piece.lightness);
  piece.spin += clamp(twist, -17, 17);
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

const HIT = 0.26, STUCK = 0.95, SLID = 2.1;

/** Hits the inside of the screen, sticks there, and squeaks slowly down it. */
function flyAtGlass(piece: Piece, from: Point, age: number, print: () => void) {
  const { x, y } = piece.splat!;
  const full = clamp(210 / (piece.halfHeight * 2), 1.5, 4.5);
  if (age < HIT) {
    const t = age / HIT;
    piece.x = from.x + (x - from.x) * t;
    piece.y = from.y + (y - from.y) * t;
    piece.scale = 1 + (full - 1) * t ** 1.6;
    piece.angle = piece.spin * t;
    return;
  }
  print();
  const slide = clamp((age - STUCK) / (SLID - STUCK), 0, 1);
  piece.x = x;
  // In fits and starts
  piece.y = y + 190 * slide ** 2 + Math.sin(slide * 22) * 5 * slide;
  piece.scale = full * (1 + 0.16 * Math.exp(-(age - HIT) * 9) * Math.cos((age - HIT) * 40));
  if (age < SLID) return;
  piece.splat = undefined;
  piece.launched = true;
  piece.velocityY = 260;
  piece.spin = between(-3, 3);
}

/** A star of cracks where a letter hit. */
function glassPrint({ x, y }: Point) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", styles.splat);
  svg.setAttribute("viewBox", "-150 -150 300 300");
  svg.style.transform = `translate(${x}px, ${y}px)`;
  const spokes = Array.from({ length: 13 }, (_, i) => {
    const angle = (i / 13) * Math.PI * 2 + between(-0.16, 0.16);
    const at = (out: number, bend: number) => `${(Math.cos(angle + bend) * out).toFixed(1)} ${(Math.sin(angle + bend) * out).toFixed(1)}`;
    return { ring: at(between(48, 62), 0), line: `M${at(16, 0)}L${at(60, between(-0.1, 0.1))}L${at(between(86, 146), between(-0.14, 0.14))}` };
  });
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute("d", `${spokes.map(({ line }) => line).join("")}M${spokes.map(({ ring }) => ring).join("L")}Z`);
  svg.append(path);
  return svg;
}

const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

interface Pose { x: number; y: number; angle: number; width: number; height: number }
interface Leg { until: number; pose: (t: number, age: number) => Pose }

const WAKE = 0.32, LAND = 0.45;

/**
 * One piece's way home, as a string of moves. `place` gives where a piece
 * belongs right now, so it all still lines up if the page scrolls meanwhile.
 */
function wayHome(piece: Piece, delay: number, turnsUp: "home" | "wrong" | "late", place: () => Point, wrongPlace: () => Point): Leg[] {
  const small = Math.max(piece.halfWidth, piece.halfHeight) < 75;
  const lying = { x: piece.x, y: piece.y, angle: Math.atan2(Math.sin(piece.angle), Math.cos(piece.angle)) };
  const legs: Leg[] = [];
  const add = (time: number, pose: Leg["pose"]) => legs.push({ until: (legs.at(-1)?.until ?? 0) + time, pose });
  const upright = (at: Point): Pose => ({ ...at, angle: 0, width: 1, height: 1 });

  const hop = (from: () => Point, to: () => Point, time: number, height: number, fromAngle: number, turns: number) =>
    add(time, (t) => {
      const start = from(), end = to();
      return {
        x: lerp(start.x, end.x, t),
        y: lerp(start.y, end.y, t) - height * 4 * t * (1 - t),
        angle: lerp(fromAngle, turns * Math.PI * 2, smooth(t)),
        width: 1 - (small ? 0.14 : 0) * Math.sin(t * Math.PI),
        height: 1 + (small ? 0.2 : 0) * Math.sin(t * Math.PI),
      };
    });
  const land = (at: () => Point, time: number) =>
    add(time, (_, age) => {
      const shake = Math.exp(-9 * age) * Math.cos(26 * age);
      return small
        ? { ...upright(at()), y: at().y + piece.halfHeight * 0.34 * shake, width: 1 + 0.34 * shake, height: 1 - 0.34 * shake }
        : { ...upright(at()), angle: 0.09 * Math.exp(-7 * age) * Math.sin(30 * age) };
    });

  // Lies there, shivers awake and crouches
  add(delay, () => ({ ...lying, width: 1, height: 1 }));
  add(WAKE, (t, age) => ({
    ...lying, angle: lying.angle + Math.sin(age * 62) * 0.13 * t,
    width: 1 + (small ? 0.22 * t ** 4 : 0), height: 1 - (small ? 0.3 * t ** 4 : 0),
  }));

  const far = Math.hypot(place().x - lying.x, place().y - lying.y);
  const time = clamp(0.5 + far / 3200, 0.55, 0.85), height = between(50, 150) + far * 0.12;
  const turns = small && Math.random() < 0.55 ? (Math.random() < 0.5 ? -1 : 1) : 0;

  if (turnsUp === "wrong") {
    hop(() => lying, wrongPlace, time, height, lying.angle, turns);
    land(wrongPlace, LAND);
    add(0.25, () => upright(wrongPlace()));
    // Looks left, looks right, realises
    add(0.5, (t, age) => ({ ...upright(wrongPlace()), x: wrongPlace().x + Math.sin(age * 25) * 6, angle: Math.sin(age * 25) * 0.16 * (1 - t) }));
    hop(wrongPlace, place, 0.6, 130, 0, 0);
  } else if (turnsUp === "late") {
    // Oversleeps, scurries along the floor, sizes up the jump and goes for it
    const floor = innerHeight - piece.halfHeight;
    const under = () => ({ x: place().x, y: floor });
    const partWay = (part: number) => () => ({ x: lerp(lying.x, under().x, part), y: floor });
    hop(() => lying, partWay(0.3), 0.26, 60, lying.angle, 0);
    hop(partWay(0.3), partWay(0.65), 0.24, 60, 0, 0);
    hop(partWay(0.65), under, 0.24, 60, 0, 0);
    land(under, 0.4);
    add(0.42, (t) => ({ ...upright(under()), y: floor + piece.halfHeight * 0.45 * smooth(t), width: 1 + 0.4 * smooth(t), height: 1 - 0.45 * smooth(t) }));
    hop(under, place, 0.8, 190, 0, 2);
  } else {
    hop(() => lying, place, time, height, lying.angle, turns);
  }
  land(place, LAND);
  return legs;
}

/** The top bar loses its right-hand screw, swings, and takes two goes to put back up. */
function hingeFor(bar: HTMLElement | null) {
  const droop = bar ? Math.min(0.3, Math.asin(Math.min(1, 230 / bar.offsetWidth))) : 0;
  let angle = 0, speed = 0;
  const swing = (towards: number, pull: number, drag: number, seconds: number) => {
    speed += (-pull * (angle - towards) - drag * speed) * seconds;
    angle += speed * seconds;
  };
  return {
    drop: (seconds: number) => swing(droop, 70, 2.6, seconds),
    lift(since: number, seconds: number) {
      if (since < 1.1) swing(droop * 0.12, 26, 7, seconds);
      else if (since < 2) swing(droop, 120, 4, seconds); // it slips
      else swing(0, 190, 13, seconds);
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
export function blast(page: HTMLElement, debris: HTMLElement, glass: HTMLElement, origin: Point, onMending: () => void, onDone: () => void) {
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

  // Only single letters from big headings, which can take being blown up
  const letters = scenery.filter(({ copy, halfHeight }) => copy.textContent!.length === 1 && halfHeight > 16);
  const flyers = [...letters].sort(() => Math.random() - 0.5).slice(0, innerWidth < 700 ? 1 : 2);
  const printed = new Set<Piece>();
  const launchedFrom = new Map(flyers.map((piece) => [piece, { x: piece.x, y: piece.y }]));
  flyers.forEach((piece, i) => {
    piece.splat = { x: innerWidth * (i ? between(0.56, 0.68) : between(0.24, 0.4)), y: innerHeight * between(0.24, 0.42) };
    piece.spin = between(-0.5, 0.5);
    // On the inside of the screen, so over the top bar until it drops
    glass.append(piece.copy);
  });

  // The top bar is left out: it swings by itself, and a transform around it
  // would let the wreckage out from under it until the shaking stopped.
  const jolts = [...page.children].filter((part) => part !== bar).map((part) => part.animate(
    [0, -30, 24, -19, 14, -10, 6, -3, 0].map((x, i) => ({ transform: `translate(${x}px, ${(i % 2 ? 0.8 : -0.6) * x}px) rotate(${x * 0.022}deg)` })),
    { duration: 820, easing: "ease-out" },
  ));

  let frame = 0, before = performance.now(), time = 0, behind = 0;
  let mending: { start: number; ways: Leg[][] } | null = null;

  function draw(piece: Piece, width = piece.scale, height = piece.scale) {
    piece.copy.style.transform =
      `translate(${piece.x - piece.halfWidth}px, ${piece.y - piece.halfHeight}px) rotate(${piece.angle}rad) scale(${width}, ${height})`;
  }

  function fall(seconds: number) {
    behind += seconds;
    for (; behind >= STEP; behind -= STEP) {
      time += STEP;
      for (const piece of pieces) {
        if (piece.asleep || time < piece.hitAt) continue;
        if (piece.splat) {
          const spot = piece.splat;
          flyAtGlass(piece, launchedFrom.get(piece)!, time - piece.hitAt, () => {
            if (printed.has(piece)) return;
            printed.add(piece);
            glass.prepend(glassPrint(spot));
          });
          continue;
        }
        if (!piece.launched) launch(piece, origin);
        if (piece.scale > 1) {
          piece.scale = Math.max(1, piece.scale - 14 * STEP);
          if (piece.scale === 1) debris.append(piece.copy);
        }
        advance(piece, heap);
      }
      if (time > 0.12) hinge.drop(STEP);
    }
    pieces.forEach((piece) => draw(piece));
  }

  function startMending() {
    const centre = (piece: Piece) => () => {
      const rect = piece.home!();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    };
    // Roughly in reading order, so the page builds itself from the top
    const rank = new Map([...scenery]
      .map((piece) => ({ piece, at: centre(piece)() }))
      .sort((a, b) => a.at.y / innerHeight - b.at.y / innerHeight + (a.at.x - b.at.x) / innerWidth / 3)
      .map(({ piece }, i) => [piece, i / scenery.length]));

    // A few small ones of about the same size mix up their places. Not capitals:
    // "Dexter Smith" with those swapped is not a good look.
    const small = scenery.filter((piece) => Math.max(piece.halfWidth, piece.halfHeight) < 75 && !/^\p{Lu}$/u.test(piece.copy.textContent!)).sort((a, b) => a.halfWidth - b.halfWidth);
    const late = letters.length ? letters.reduce((last, piece) => (rank.get(piece)! > rank.get(last)! ? piece : last)) : null;
    const swaps = new Map<Piece, Piece>();
    for (let i = 0; i < 5 && small.length > 12; i++) {
      const [one, other] = small.splice(Math.floor(between(0, small.length - 4)), 4).filter((piece) => piece !== late);
      swaps.set(one, other).set(other, one);
    }

    const ways = pieces.map((piece): Leg[] => {
      if (!piece.home) {
        // Bits of the bomb sink through the floor
        const { x, y, angle } = piece;
        const wait = between(0, 0.8);
        return [{ until: wait, pose: () => ({ x, y, angle, width: 1, height: 1 }) }, { until: wait + 0.9, pose: (t) => ({ x, y: y + 110 * t * t, angle, width: 1, height: 1 }) }];
      }
      const other = swaps.get(piece);
      const place = centre(piece);
      if (piece === late) return wayHome(piece, 3, "late", place, place);
      if (other) return wayHome(piece, 0.3 + Math.min(rank.get(piece)!, rank.get(other)!) * 1.5, "wrong", place, centre(other));
      return wayHome(piece, rank.get(piece)! * 2.3 + between(0, 0.25), "home", place, place);
    });
    mending = { start: time, ways };
    onMending();
  }

  function mend(seconds: number) {
    time += seconds;
    const since = time - mending!.start;
    hinge.lift(since, seconds);
    let done = true;
    const waiting = new Set<HTMLElement>();
    pieces.forEach((piece, i) => {
      const way = mending!.ways[i];
      const at = way.findIndex(({ until }) => since < until);
      if (at !== -1) {
        done = false;
        if (piece.element) waiting.add(piece.element);
      }
      const leg = way[at] ?? way[way.length - 1];
      const began = way[way.indexOf(leg) - 1]?.until ?? 0;
      const age = Math.min(since, leg.until) - began;
      const pose = leg.pose(age / (leg.until - began || 1), age);
      piece.x = pose.x;
      piece.y = pose.y;
      piece.angle = pose.angle;
      draw(piece, pose.width, pose.height);
    });
    // Whatever has all its pieces back takes over from them, so nothing changes at the end
    for (const element of originals) if (!waiting.has(element)) element.style.visibility = "visible";
    for (const { copy, element } of pieces) if (element && !waiting.has(element)) copy.style.visibility = "hidden";
    return done;
  }

  function restore() {
    cancelAnimationFrame(frame);
    for (const jolt of jolts) jolt.cancel();
    hinge.fix();
    for (const [element, value] of visibility) element.style.visibility = value;
    debris.replaceChildren();
    glass.replaceChildren();
  }

  let settledAt = Infinity;
  function tick(now: number) {
    const seconds = clamp((now - before) / 1000, 0, 1 / 30);
    before = now;
    if (!mending) {
      fall(seconds);
      if (settledAt === Infinity && (time > LONGEST_FALL || pieces.every(({ asleep }) => asleep))) settledAt = time;
      if (time > settledAt + LIE_STILL) startMending();
    } else if (mend(seconds)) {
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
