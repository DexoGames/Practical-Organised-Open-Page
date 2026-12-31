import { Fragment, useRef, type CSSProperties, type FocusEvent } from "react";
import type { SectionId } from "../../data/sections";
import { colourVars, type CardModel } from "../../lib/cards";
import { cx } from "../../lib/cx";
import { ColourChips } from "../ColourChips/ColourChips";
import { ProjectInfo, ProjectLinks } from "../ProjectInfo/ProjectInfo";
import { ProjectMedia } from "../ProjectMedia/ProjectMedia";
import { SectionBand, sectionColours } from "../SectionBand/SectionBand";
import styles from "./ProjectStack.module.css";
import { useGrowingNames } from "./useGrowingNames";

/**
 * How each row's sheets are cut, so no two rows look alike. `split` moves the
 * cut between the two names (vw), `top` and `bottom` lean it, and the rest
 * tilt the edges above and below. All but `split` are shares of a name's height.
 */
const CUTS = [
  { split: 0.8, top: 0.24, bottom: -0.12, left: 0, right: 0, underLeft: 0.13, underSplit: 0.08 },
  { split: -1.4, top: -0.2, bottom: 0.1, left: 0.08, right: 0, underLeft: 0.09, underSplit: 0.15 },
  { split: 2, top: 0.08, bottom: -0.34, left: 0.01, right: 0.08, underLeft: 0.14, underSplit: 0.09 },
  { split: 3.6, top: 0.1, bottom: -0.03, left: 0, right: 0, underLeft: 0.09, underSplit: 0.13 },
  { split: -2.6, top: -0.2, bottom: 0.13, left: 0.02, right: 0.09, underLeft: 0.14, underSplit: 0.1 },
  { split: 1.3, top: 0.05, bottom: -0.27, left: 0.08, right: 0.01, underLeft: 0.1, underSplit: 0.14 },
  { split: -4.2, top: 0.12, bottom: -0.2, left: 0.01, right: 0.07, underLeft: 0.12, underSplit: 0.11 },
];
/** From this row on (counting from 0), info starts at the top of the picture. */
const TALL_PILE = 2;
const FIRST_CUT: Partial<Record<SectionId, number>> = { projects: 0, games: 3 };

const cutVars = (cut: (typeof CUTS)[number]) =>
  Object.fromEntries(Object.entries(cut).map(([name, value]) => [`--${name}`, value]));

interface ProjectStackProps {
  id: SectionId;
  cards: CardModel[];
}

/**
 * Projects as sheets that pile up under the top bar, leaving their names
 * showing. Names pair up two to a row, so six projects only take three rows.
 */
export function ProjectStack({ id, cards }: ProjectStackProps) {
  const stack = useRef<HTMLDivElement>(null);
  useGrowingNames(stack);

  /** Scrolls to where a sheet has just arrived, with nothing on top of it yet. */
  function goTo(index: number, behavior?: ScrollBehavior) {
    const sheets = [...stack.current!.querySelectorAll("article")];
    // Stuck sheets report where they are stuck, so add up the heights instead.
    const above = sheets.slice(0, index).reduce((sum, sheet) => sum + sheet.offsetHeight, 0);
    // On short screens they don't stick at all, and stop under the top bar.
    const { position, top } = getComputedStyle(sheets[index]);
    const stuckAt = parseFloat(position === "sticky" ? top : getComputedStyle(document.documentElement).scrollPaddingTop);
    window.scrollTo({
      // rounded up, or a part pixel short leaves the sheet not quite parked
      top: Math.ceil(stack.current!.getBoundingClientRect().top + window.scrollY + above - stuckAt),
      behavior,
    });
  }

  /** Tabbing into a sheet that is under another one brings it back out. */
  function uncover(event: FocusEvent<HTMLElement>, index: number) {
    const { target } = event;
    const next = stack.current!.querySelectorAll("article")[index + 1];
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
        {cards.map((card, i) => {
          const row = Math.floor(i / 2);
          const colours = { ...colourVars(card), ...cutVars(CUTS[(FIRST_CUT[id] ?? 0) + row]), "--row": row } as CSSProperties;
          return (
            <Fragment key={card.id}>
              <article
                className={cx(styles.sheet, row === 0 && styles.first, i % 2 === 1 && styles.second, row >= TALL_PILE && styles.low)}
                style={colours}
                onFocus={(event) => uncover(event, i)}
              >
                <h3 className={styles.title}>
                  <button type="button" data-blast="text" onClick={() => goTo(i)}><span>{card.title}</span></button>
                </h3>
                <ProjectMedia card={card} className={cx(styles.media, card.demo === "versus" && styles.snug, "wonk")} />
                <ProjectInfo card={card} className={styles.info} />
              </article>
              {/* On upright screens the next sheet pushes these up in front of it */}
              <ProjectLinks card={card} className={cx(styles.riding, i % 2 === 0 && i + 1 < cards.length && styles.paired)} style={colours} />
            </Fragment>
          );
        })}
      </div>
    </section>
  );
}
