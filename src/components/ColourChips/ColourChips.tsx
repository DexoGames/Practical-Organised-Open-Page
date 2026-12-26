import { colourVars, type CardModel } from "../../lib/cards";
import { cx } from "../../lib/cx";
import styles from "./ColourChips.module.css";

interface ColourChipsProps {
  cards: CardModel[];
  /** Highlights one chip, for the carousel. */
  current?: number;
  onSelect: (index: number) => void;
}

/** One chip per project in its own colours. Pressing one goes to that project. */
export function ColourChips({ cards, current, onSelect }: ColourChipsProps) {
  return (
    <div className={styles.chips}>
      {cards.map((card, i) => (
        <button
          key={card.id}
          type="button"
          className={cx(styles.chip, "wonk", current === i && styles.current)}
          style={colourVars(card)}
          title={card.title}
          aria-label={card.title}
          aria-current={current === i || undefined}
          onClick={() => onSelect(i)}
        />
      ))}
    </div>
  );
}
