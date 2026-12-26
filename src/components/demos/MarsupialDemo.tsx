import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { DemoBox } from "./DemoBox";
import styles from "./MarsupialDemo.module.css";

const clamp = (value: number) => Math.min(100, Math.max(0, value));

/** One photo before and after, with a line between them to drag. */
export default function MarsupialDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [split, setSplit] = useState(50);

  function follow(event: PointerEvent) {
    const { left, width } = box.current!.getBoundingClientRect();
    setSplit(clamp(((event.clientX - left) / width) * 100));
  }

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowLeft: -4, ArrowDown: -4, ArrowRight: 4, ArrowUp: 4, Home: -100, End: 100 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    setSplit((value) => clamp(value + step));
  }

  return (
    <DemoBox>
      <div
        ref={box}
        className={styles.photo}
        style={{ "--split": `${split}%` } as CSSProperties}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          follow(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) follow(event);
        }}
      >
        <img src="/images/projects/marsupial-before.webp" alt="A tree-lined park path, straight from the camera" draggable={false} />
        <img className={styles.after} src="/images/projects/marsupial-after.webp" alt="The same photo on Marsupial’s Amber film, with richer greens and deeper shadows" draggable={false} />
        <span className={styles.before}>RAW</span>
        <span className={styles.film}>Amber</span>
        <div
          className={styles.line}
          role="slider"
          tabIndex={0}
          aria-label="Compare the RAW photo with the film version"
          aria-valuenow={Math.round(split)}
          aria-valuemin={0}
          aria-valuemax={100}
          onKeyDown={onKeyDown}
        >
          <svg viewBox="0 0 44 44" aria-hidden="true">
            <path d="M17 14l-8 8 8 8M27 14l8 8-8 8" fill="none" stroke="currentColor" strokeWidth="3.4" />
          </svg>
        </div>
      </div>
    </DemoBox>
  );
}
