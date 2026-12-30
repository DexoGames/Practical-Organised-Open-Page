import { useState, type PointerEvent } from "react";
import { cx } from "../../lib/cx";
import styles from "./Columns.module.css";

export interface Column {
  key: string;
  /** Bottom to top. The first is the one that matters. */
  parts: number[];
  tip: string[];
  /** Instead of the usual colour. */
  colour?: string;
  /** Under the column, if there's one to show. */
  label?: string;
}

interface ColumnsProps {
  columns: Column[];
  /** Says what it shows, for screen readers. */
  title: string;
  height: number;
  /** Lines across, with numbers. */
  scale?: boolean;
  /** Share a scale with other charts beside it. */
  top?: number;
}

/** A round number at or above n, which halves to a whole one where it can. */
export function niceTop(n: number) {
  if (n <= 2) return 2;
  const size = 10 ** Math.floor(Math.log10(n));
  return (size < 10 ? [1, 2, 4, 6, 8, 10] : [1, 2, 3, 4, 5, 6, 8, 10]).map((x) => x * size).find((x) => x >= n)!;
}

/** Columns in a row, with the numbers for whichever is under the pointer. */
export function Columns({ columns, title, height, scale, top }: ColumnsProps) {
  const [at, setAt] = useState<number | null>(null);
  const most = top ?? niceTop(Math.max(...columns.map((c) => c.parts.reduce((a, b) => a + b, 0)), 0));
  const point = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setAt(Math.max(0, Math.min(columns.length - 1, Math.floor(((e.clientX - box.left) / box.width) * columns.length))));
  };
  const tip = at === null ? null : columns[at];
  const x = at === null ? 0 : (at + 0.5) / columns.length;
  const labelled = columns.some((c) => c.label !== undefined);

  return (
    <div className={cx(styles.chart, scale && styles.scaled)}>
      <div className={styles.plot} style={{ height }} role="img" aria-label={title} onPointerMove={point} onPointerDown={point} onPointerLeave={() => setAt(null)}>
        {scale && [1, 0.5].map((f) => (
          <span key={f} className={styles.line} style={{ bottom: `${f * 100}%` }}><i>{(most * f).toLocaleString("en-GB")}</i></span>
        ))}
        {columns.map((c, i) => (
          <span key={c.key} className={cx(styles.column, at === i && styles.on)}>
            {c.parts.map((n, p) => n > 0 && <i key={p} style={{ height: `${(n / most) * 100}%`, background: p ? undefined : c.colour }} data-part={p} />)}
          </span>
        ))}
        {tip && (
          <span className={styles.tip} style={{ left: `${x * 100}%`, transform: `translate(${-x * 100}%, -100%)` }}>
            {tip.tip.map((line, i) => (i ? <span key={i}>{line}</span> : <b key={i}>{line}</b>))}
          </span>
        )}
      </div>
      {labelled && (
        <div className={cx(styles.labels, columns.length > 7 && styles.edges)} aria-hidden="true">
          {columns.map((c) => <span key={c.key}>{c.label && <i>{c.label}</i>}</span>)}
        </div>
      )}
    </div>
  );
}
