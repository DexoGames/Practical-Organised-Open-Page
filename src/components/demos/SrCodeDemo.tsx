import { useMemo, useState } from "react";
import { cx } from "../../lib/cx";
import { makeCode } from "../../vendor/sr-code";
import { DemoBox } from "./DemoBox";
import styles from "./SrCodeDemo.module.css";

const STYLES = [
  { name: "Weave", art: <path d="M2 16Q2 9 9 9T23 2M2 30Q2 23 9 23T23 16T30 9" /> },
  { name: "Pebble", art: <><ellipse cx="10" cy="18" rx="7.5" ry="9" fill="currentColor" /><path d="M22 9l1 -1m4 6 1 -1m-7 6 1 -1m4 6 1 -1" strokeWidth="5" /></> },
  { name: "Coral", art: <path d="M3 14Q4 4 13 5Q21 3 27 10Q34 19 26 25Q22 31 14 28Q4 28 3 14ZM6 9l7 5m6-9-2 6m10-1-5 5m7 7-9-4m-5 10 1-7m-11-1 5-2" /> },
  { name: "Knot", art: <path d="M7 22C-2 19 3 7 10 7C17 7 28 18 24 26C20 33 8 28 8 20C8 12 19 3 25 7C32 10 29 20 22 21C17 22 12 20 10 18" /> },
  { name: "Fingerprint", art: <path d="M3 23C0 8 12 0 21 4C30 8 32 22 25 29M5 27C1 12 11 5 18 7C27 9 29 22 22 27M9 28C5 20 8 11 14 11C22 9 26 21 20 24M13 26C9 22 10 15 15 15C19 14 23 20 18 21" /> },
  { name: "Constellation", art: <><path d="M3 21l8-14 10 12 8-9M11 7l4 20 6-8" /><g fill="currentColor"><circle cx="3" cy="21" r="2" /><circle cx="11" cy="7" r="3" /><circle cx="21" cy="19" r="2.5" /><circle cx="29" cy="10" r="2" /><circle cx="15" cy="27" r="2" /></g></> },
];

/** The SR Code generator, running its real encoder. */
export default function SrCodeDemo() {
  const [message, setMessage] = useState("https://dexo.games");
  const [style, setStyle] = useState(4);
  const code = useMemo(() => makeCode(message || " ", style), [message, style]);

  return (
    <DemoBox className={styles.demo}>
      <div className={styles.page}>
        <div className={styles.controls}>
          <label className={styles.message}>
            <span className={styles.label}>
              Message
              {code && <span>{code.bytes} / {code.capacity} bytes</span>}
            </span>
            <textarea value={message} maxLength={60} spellCheck={false} onChange={(event) => setMessage(event.target.value)} />
          </label>
          <span className={cx(styles.label, styles.language)}>Visual language</span>
          <div className={styles.styles}>
            {STYLES.map(({ name, art }, i) => (
              <button key={name} type="button" aria-pressed={style === i} onClick={() => setStyle(i)}>
                <svg viewBox="-1 -1 34 34" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{art}</svg>
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.result}>
          <span className={styles.label}>{STYLES[style].name} / {code?.size}</span>
          {/* our own encoder's SVG, which holds only shapes */}
          <div className={styles.code} role="img" aria-label={`${STYLES[style].name} code`} dangerouslySetInnerHTML={{ __html: code?.svg ?? "" }} />
        </div>
      </div>
    </DemoBox>
  );
}
