import { useEffect, useRef, useState } from "react";
import { cx } from "../../lib/cx";
import { blast } from "./blast";
import { explode } from "./explosion";
import styles from "./Bomb.module.css";

const between = (low: number, high: number) => low + Math.random() * (high - low);

/** Jagged cracks running out from the bomb, some of them splitting on the way. */
function cracks(x: number, y: number) {
  const reach = Math.min(1150, Math.hypot(window.innerWidth, window.innerHeight) * 0.72);
  const run = (fromX: number, fromY: number, heading: number, length: number, splits: boolean): string[] => {
    let path = `M${fromX} ${fromY}`;
    const branches: string[] = [];
    for (let gone = 0; gone < length; ) {
      const step = between(45, 130);
      const turn = heading + between(-0.36, 0.36);
      gone += step;
      fromX += Math.cos(turn) * step;
      fromY += Math.sin(turn) * step;
      path += `L${fromX.toFixed(1)} ${fromY.toFixed(1)}`;
      if (splits && Math.random() < 0.3) branches.push(...run(fromX, fromY, heading + between(0.5, 1) * (Math.random() < 0.5 ? -1 : 1), (length - gone) * 0.5, false));
    }
    return [path, ...branches];
  };
  return Array.from({ length: 7 }, (_, i) => run(x, y, Math.PI * (0.95 + i * 0.105) + between(-0.12, 0.12), reach * between(0.45, 1), true)).flat();
}

export function BombBurst({ onDone }: { onDone: () => void }) {
  const origin = useRef<HTMLDivElement>(null);
  const debris = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLDivElement>(null);
  const sparks = useRef<HTMLCanvasElement>(null);
  const [damage, setDamage] = useState<string[]>([]);
  const [mending, setMending] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const flash = window.setTimeout(onDone, 900);
      return () => window.clearTimeout(flash);
    }
    const { left: x, top: y } = origin.current!.getBoundingClientRect();
    const page = document.getElementById("pageWrapper")!;
    const stopSparks = explode(sparks.current!, { x, y });
    const restore = blast(page, debris.current!, glass.current!, { x, y }, () => setMending(true), onDone);
    setDamage(cracks(x, y));
    return () => {
      stopSparks();
      restore();
    };
  }, [onDone]);

  // The wreckage stays under the top bar the whole time, like the page it came from
  return (
    <>
      <div className={cx(styles.wreck, mending && styles.mending)} aria-hidden="true">
        <svg className={styles.cracks}>
          {damage.map((path, i) => <path key={i} d={path} pathLength={1} />)}
        </svg>
        <div className={styles.scorch} />
        <div ref={debris} />
      </div>
      <div className={cx(styles.blast, mending && styles.mending)} aria-hidden="true" data-burst>
        <div ref={glass} />
        <canvas ref={sparks} className={styles.sparks} />
        <div ref={origin} className={styles.origin}><i className={styles.fireball} /></div>
      </div>
    </>
  );
}
