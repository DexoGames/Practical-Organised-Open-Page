import type { ReactNode } from "react";
import { cx } from "../../lib/cx";
import styles from "./demo.module.css";

export function DemoBox({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx(styles.demo, className)} data-demo>{children}</div>;
}
