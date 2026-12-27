import { useRef } from "react";
import { useNear } from "../../hooks/useNear";
import type { CardModel } from "../../lib/cards";
import { cx } from "../../lib/cx";
import { placeholderOnError, smallCoverFor } from "../../lib/image";
import { Demo } from "../demos/Demo";
import styles from "./ProjectMedia.module.css";

interface ProjectMediaProps {
  card: CardModel;
  priority?: boolean;
  className?: string;
}

/** A project's cover art, or its playable demo once it is nearly on screen. */
export function ProjectMedia({ card, priority = false, className }: ProjectMediaProps) {
  const box = useRef<HTMLDivElement>(null);
  const near = useNear(box, "100% 100%");

  const cover = (
    <img
      className={styles.cover}
      loading={priority ? "eager" : "lazy"}
      srcSet={`${smallCoverFor(card.image)} 1200w, ${card.image} 1600w`}
      sizes="(max-width: 820px) 100vw, 61vw"
      src={card.image}
      alt={card.screenshot?.alt ?? ""}
      style={{ objectPosition: card.imageFocus }}
      onError={placeholderOnError(card.title)}
    />
  );

  return (
    <div
      ref={box}
      className={cx(styles.media, className)}
      style={{ backgroundColor: card.screenshot?.background }}
      data-blast="piece"
    >
      {card.demo && near ? <Demo id={card.demo} fallback={cover} /> : cover}
    </div>
  );
}
