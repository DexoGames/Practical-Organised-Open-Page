type Point = [x: number, y: number];

/** Half a turn of the coil. The outline runs on a little so the joins have no gaps. */
export interface Strand {
  line: string;
  outline: string;
}

const RADIUS = 5.5;
const LEAN = 3.8;
const STEPS = 8; // points in each half turn

const path = (points: Point[]) => "M" + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");
const beyond = ([x, y]: Point, next: Point = [x, y]): Point => [x + (next[0] - x) * 0.6, y + (next[1] - y) * 0.6];

/** A curly wire seen from the side, following the curve from a to c that is pulled towards b. */
export function coil(a: Point, b: Point, c: Point, turns: number) {
  const count = turns * 2 * STEPS;
  const points = Array.from({ length: count + 1 }, (_, i): Point => {
    const t = i / count;
    const u = 1 - t;
    const angle = (i / STEPS) * Math.PI;
    const size = Math.min(1, (t * count) / 8, (u * count) / 14); // the ends are straighter
    const x = u * u * a[0] + 2 * u * t * b[0] + t * t * c[0];
    const y = u * u * a[1] + 2 * u * t * b[1] + t * t * c[1];
    const dx = u * (b[0] - a[0]) + t * (c[0] - b[0]);
    const dy = u * (b[1] - a[1]) + t * (c[1] - b[1]);
    const length = Math.hypot(dx, dy);
    const out = (size * RADIUS * Math.cos(angle)) / length;
    const along = (size * LEAN * Math.sin(angle)) / length;
    return [x - dy * out + dx * along, y + dx * out + dy * along];
  });

  const strands = Array.from({ length: turns * 2 }, (_, half): Strand => {
    const from = half * STEPS;
    const to = from + STEPS;
    const strand = points.slice(from, to + 1);
    return {
      line: path(strand),
      outline: path([beyond(points[from], points[from - 1]), ...strand, beyond(points[to], points[to + 1])]),
    };
  });
  return {
    front: strands.filter((_, i) => i % 2 === 0),
    back: strands.filter((_, i) => i % 2 === 1),
  };
}
