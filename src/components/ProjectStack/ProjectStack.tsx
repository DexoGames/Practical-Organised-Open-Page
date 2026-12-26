import { useRef, type CSSProperties, type FocusEvent } from "react";
import type { SectionId } from "../../data/sections";
import { colourVars, type CardModel } from "../../lib/cards";
import { cx } from "../../lib/cx";
import { ColourChips } from "../ColourChips/ColourChips";
import { ProjectInfo } from "../ProjectInfo/ProjectInfo";
import { ProjectMedia } from "../ProjectMedia/ProjectMedia";
import { SectionBand, sectionColours } from "../SectionBand/SectionBand";
import styles from "./ProjectStack.module.css";

interface ProjectStackProps {
  id: SectionId;
  cards: CardModel[];
}

/**
 * Projects as sheets that pile up under the top bar, leaving their names
 * showing. Names pair up two to a row, so seven projects only take four rows.
 */
export function ProjectStack({ id, cards }: ProjectStackProps) {
  const stack = useRef<HTMLDivElement>(null);

  /** Scrolls to where a sheet has just arrived, with nothing on top of it yet. */
  function goTo(index: number, behavior?: ScrollBehavior) {
    const sheets = [...stack.current!.children] as HTMLElement[];
    // Stuck sheets report where they are stuck, so add up the heights instead.
    const above = sheets.slice(0, index).reduce((sum, sheet) => sum + sheet.offsetHeight, 0);
    // On short screens they don't stick at all, and stop under the top bar.
    const { position, top } = getComputedStyle(sheets[index]);
    const stuckAt = parseFloat(position === "sticky" ? top : getComputedStyle(document.documentElement).scrollPaddingTop);
    window.scrollTo({
      top: stack.current!.getBoundingClientRect().top + window.scrollY + above - stuckAt,
      behavior,
    });
  }

  /** Tabbing into a sheet that is under another one brings it back out. */
  function uncover(event: FocusEvent<HTMLElement>, index: number) {
    const { target, currentTarget } = event;
    const next = currentTarget.nextElementSibling;
    if (!next || !target.matches(":focus-visible") || target.closest("h3")) return;
    if (next.getBoundingClientRect().top < target.getBoundingClientRect().bottom) goTo(index, "instant");
  }

  return (
    <section id={id} className="joint" style={sectionColours(id)}>
      <SectionBand id={id}>
        <ColourChips cards={cards} onSelect={goTo} />
      </SectionBand>

      <div
        ref={stack}
        className={styles.stack}
        style={{ "--rows": Math.ceil(cards.length / 2) } as CSSProperties}
      >
        {cards.map((card, i) => (
          <article
            key={card.id}
            className={cx(styles.sheet, i % 2 === 1 && styles.second)}
            style={{ ...colourVars(card), "--row": Math.floor(i / 2) } as CSSProperties}
            onFocus={(event) => uncover(event, i)}
          >
            <h3 className={styles.title}>
              <button type="button" data-blast="text" onClick={() => goTo(i)}>{card.title}</button>
            </h3>
            <ProjectMedia card={card} className={cx(styles.media, "wonk")} />
            <ProjectInfo card={card} className={styles.info} />
          </article>
        ))}
      </div>
    </section>
  );
}
