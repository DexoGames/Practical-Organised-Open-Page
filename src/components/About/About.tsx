import { useState } from "react";
import { PROFILE_DATA } from "../../data/profile";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { cx } from "../../lib/cx";
import { Icon } from "../Icon/Icon";
import { SectionBand, sectionColours } from "../SectionBand/SectionBand";
import { Skills } from "../Skills/Skills";
import styles from "./About.module.css";

/** Experience is all laid out on big screens, and folds up to one entry at a time on phones. */
export function About() {
  const folds = useMediaQuery("(max-width: 700px)");
  const [open, setOpen] = useState(0);

  return (
    <section id="about" className="joint" style={sectionColours("about")}>
      <SectionBand id="about" />

      <div className={styles.experience}>
        {PROFILE_DATA.experienceDetails.map(({ title, text }, i) => (
          <div key={title} className={cx(styles.entry, open === i && styles.open)}>
            <h3 className={styles.title}>
              <button
                type="button"
                data-blast="text"
                disabled={!folds}
                aria-expanded={folds ? open === i : undefined}
                aria-controls={`experience-${i}`}
                onClick={() => setOpen(open === i ? -1 : i)}
              >
                {title}
                <Icon name="plus" />
              </button>
            </h3>
            <div id={`experience-${i}`} className={styles.fold}>
              <p>{text}</p>
            </div>
          </div>
        ))}
      </div>

      <Skills />
    </section>
  );
}
