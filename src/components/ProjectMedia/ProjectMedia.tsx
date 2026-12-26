import { useEffect, useRef, useState } from "react";
import type { CardModel } from "../../lib/cards";
import { cx } from "../../lib/cx";
import { placeholderOnError } from "../../lib/image";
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
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (!card.demo) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setNear(true),
      { rootMargin: "100% 100%" },
    );
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, [card.demo]);

  const cover = (
    <img
      className={styles.cover}
      src={card.image}
      alt={card.screenshot?.alt ?? ""}
      loading={priority ? "eager" : "lazy"}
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
