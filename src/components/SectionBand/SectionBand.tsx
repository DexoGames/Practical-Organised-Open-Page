import type { ReactNode } from "react";
import { sectionById, type SectionId } from "../../data/sections";
import styles from "./SectionBand.module.css";

interface SectionBandProps {
  id: SectionId;
  /** Sits on the right, opposite the heading. */
  children?: ReactNode;
}

/** A section's coloured heading strip. It meets the matching tab in the top bar. */
export function SectionBand({ id, children }: SectionBandProps) {
  return (
    <header className={styles.band}>
      <h2 className={styles.label}>{sectionById(id).label}</h2>
      {children}
    </header>
  );
}

/** The colours a section's own background and heading share. */
export function sectionColours(id: SectionId) {
  const { background, ink } = sectionById(id);
  return { background, color: ink };
}
