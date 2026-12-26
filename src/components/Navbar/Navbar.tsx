import { useRef, useState } from "react";
import { SECTIONS } from "../../data/sections";
import { useNavBrandTyper } from "../../hooks/useNavBrandTyper";
import { cx } from "../../lib/cx";
import { useSlidingTabs } from "./useSlidingTabs";
import styles from "./Navbar.module.css";

const BRAND_SUFFIXES = ["Games", "Software", "Photos", "Smith"];
const BRAND_HOLD_TIMES = [8000, 3000, 3000, 3000];

interface NavbarProps {
  variant?: "home" | "photos" | "cv";
}

/**
 * The top bar. Sections wait uncoloured on the right. As each one is reached,
 * its tab slides out from under the black cover and docks on the left.
 *
 * Every tab is a full-width coloured sheet, and later tabs lie on top of
 * earlier ones, so nothing ever changes size: a tab only looks narrower
 * because the next one, or the cover, is lying on it. See useSlidingTabs.
 */
export function Navbar({ variant = "home" }: NavbarProps) {
  const home = variant === "home";
  const nav = useRef<HTMLElement>(null);
  const typedSuffix = useNavBrandTyper(BRAND_SUFFIXES, BRAND_HOLD_TIMES, home);
  const [current, setCurrent] = useState(-1);
  const [focused, setFocused] = useState(-1);

  useSlidingTabs(nav, setCurrent, home);

  return (
    <nav ref={nav} className={styles.navbar} aria-label="Main navigation" data-blast="hinge">
      <a className={styles.brand} href="/#hero" aria-label="Dexo Games home">
        <span data-brand>Dexo.</span>
        <span className={styles.brandSuffix}>{home ? typedSuffix : variant === "cv" ? "Smith" : "Photos"}</span>
      </a>

      <div className={styles.tabs}>
        {SECTIONS.map(({ id, label, icon, background, ink }, i) => (
          <a
            key={id}
            className={styles.tab}
            href={`/#${id}`}
            style={{ background, color: ink }}
            aria-current={current === i ? "location" : undefined}
            data-tab
            onFocus={(event) => setFocused(event.currentTarget.matches(":focus-visible") ? i : -1)}
            onBlur={() => setFocused(-1)}
          >
            <span className={cx(styles.mark, focused === i && styles.focused)}>
              <i className={`fas ${icon}`} aria-hidden="true"></i>
              <span>{label}</span>
            </span>
          </a>
        ))}

        {/* The same labels again on black, for sections still to come. The
            links above are the real ones for keyboards and screen readers. */}
        <div className={styles.cover} aria-hidden="true" data-cover>
          <div className={styles.waiting}>
            {SECTIONS.map(({ id, label, icon }, i) => (
              <a key={id} href={`/#${id}`} tabIndex={-1} data-waiting>
                <span className={cx(styles.mark, focused === i && styles.focused)}>
                  <i className={`fas ${icon}`}></i>
                  <span>{label}</span>
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}
