import type { CSSProperties, ReactNode } from "react";
import { cx } from "../../lib/cx";
import styles from "./Panel.module.css";

export function Panel({ title, wide, aside, children }: { title: string; wide?: boolean; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className={cx(styles.panel, wide && styles.wide)}>
      <header><h2>{title}</h2>{aside}</header>
      {children}
    </section>
  );
}

export interface Bar {
  name: string;
  /** One length, or several joined up. */
  parts: number[];
  value: string;
  /** Instead of the colours the others have. */
  colours?: string[];
}

/** Named bars, longest first unless the order means something. */
export function Bars({ bars, of, colours = ["var(--played)"] }: { bars: Bar[]; of?: number; colours?: string[] }) {
  const most = of ?? Math.max(...bars.map((b) => b.parts.reduce((x, y) => x + y, 0)), 1);
  if (!bars.length) return <p className={styles.none}>Nothing yet</p>;
  return (
    <ul className={styles.bars}>
      {bars.map((b) => (
        <li key={b.name}>
          <span>{b.name}</span>
          <b>{b.value}</b>
          <span className={styles.bar} aria-hidden="true">
            {b.parts.map((n, i) => n > 0 && <i key={i} style={{ width: `${(n / most) * 100}%`, background: (b.colours ?? colours)[i] } as CSSProperties} />)}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** One bar shared out between a few things. */
export function Shares({ shares }: { shares: [name: string, n: number, colour: string][] }) {
  const some = shares.filter(([, n]) => n > 0), whole = some.reduce((all, [, n]) => all + n, 0);
  if (!whole) return <p className={styles.none}>Nothing yet</p>;
  return (
    <>
      <span className={styles.shares} aria-hidden="true">{some.map(([name, n, colour]) => <i key={name} style={{ flexGrow: n, background: colour }} />)}</span>
      <dl className={styles.figures}>
        {some.map(([name, n, colour]) => <div key={name}><dt><i style={{ background: colour }} />{name}</dt><dd>{Math.round((n / whole) * 100)}%</dd></div>)}
      </dl>
    </>
  );
}

export function Key({ items }: { items: [name: string, colour: string][] }) {
  return (
    <ul className={styles.key}>
      {items.map(([name, colour]) => <li key={name}><i style={{ background: colour }} />{name}</li>)}
    </ul>
  );
}

/** Big numbers in a row, each with what it counts. */
export function Figures({ items }: { items: [value: string, name: string][] }) {
  return (
    <dl className={styles.figures}>
      {items.map(([value, name]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}
