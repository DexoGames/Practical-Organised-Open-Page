import { useEffect, useRef, type ReactNode } from "react";
import { cx } from "../../lib/cx";
import styles from "./demo.module.css";

export function DemoBox({ className, children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);

  // Lets styles switch off anything that loops while it's off screen. Pausing
  // instead would keep the browser as busy as playing.
  useEffect(() => {
    const seen = new IntersectionObserver(([entry]) => box.current?.toggleAttribute("data-away", !entry.isIntersecting));
    seen.observe(box.current!);
    return () => seen.disconnect();
  }, []);

  return <div ref={box} className={cx(styles.demo, className)} data-demo>{children}</div>;
}
