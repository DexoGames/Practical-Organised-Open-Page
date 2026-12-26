import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cx } from "../../lib/cx";
import { blast, WAVE_SPEED } from "./blast";
import styles from "./Bomb.module.css";

// The prop lives in the lower right. Fan the plume into the visible part of the page.
function particleFlight(angle: number, reach: number, size: number, delay: number): CSSProperties {
  const radians = angle * Math.PI / 180;
  return {
    "--travel-x": `${Math.cos(radians) * reach}vmin`,
    "--travel-y": `${Math.sin(radians) * reach}vmin`,
    "--size": `${size}vmin`,
    "--delay": `${delay}ms`,
    "--tilt": `${angle}deg`,
  } as CSSProperties;
}

/** How far the ring travels, and for how long, so it passes things as they are thrown. */
function wave(): CSSProperties {
  const reach = Math.hypot(window.innerWidth, window.innerHeight);
  return { "--reach": `${reach * 2}px`, "--wave-time": `${reach / WAVE_SPEED}s` } as CSSProperties;
}

export function BombBurst({ onDone }: { onDone: () => void }) {
  const origin = useRef<HTMLDivElement>(null);
  const debris = useRef<HTMLDivElement>(null);
  const [swept, setSwept] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const flash = window.setTimeout(onDone, 900);
      return () => window.clearTimeout(flash);
    }
    const { left, top } = origin.current!.getBoundingClientRect();
    const page = document.getElementById("pageWrapper")!;
    return blast(page, debris.current!, { x: left, y: top }, () => setSwept(true), onDone);
  }, [onDone]);

  return (
    <div className={styles.blast} aria-hidden="true">
      <div className={cx(styles.scorch, swept && styles.swept)} />
      <div ref={debris} />
      <div ref={origin} className={styles.origin}>
        <i className={styles.shockwave} style={wave()} />
        {Array.from({ length: 12 }, (_, i) => (
          <i key={i} className={styles.puff}
            style={particleFlight(174 + i * 11, 12 + (i * 7) % 18, 12 + (i * 3) % 8, 35 + (i % 3) * 30)} />
        ))}
        {Array.from({ length: 26 }, (_, i) => (
          <i key={i} className={styles.emberTrail}
            style={particleFlight(169 + i * 4.5, 28 + (i * 17) % 48, 0.65 + (i % 3) * 0.24, (i % 4) * 24)} />
        ))}
        <i className={styles.fireball} />
      </div>
    </div>
  );
}
