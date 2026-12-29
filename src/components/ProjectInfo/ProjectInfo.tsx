import type { CSSProperties, ReactNode } from "react";
import type { CardModel } from "../../lib/cards";
import { cx } from "../../lib/cx";
import { Badge } from "../Badge/Badge";
import { Button } from "../Button/Button";
import { TagList } from "../TagList/TagList";
import styles from "./ProjectInfo.module.css";

interface ProjectInfoProps {
  card: CardModel;
  /** The project's heading, when it isn't already shown elsewhere. */
  heading?: ReactNode;
  className?: string;
}

/** Everything about a project except its picture. */
export function ProjectInfo({ card, heading, className }: ProjectInfoProps) {
  return (
    <div className={cx(styles.info, className)}>
      <Badge badge={card.badge} inDevelopment={card.inDevelopment} />
      {heading}
      <p className={styles.meta}>
        {card.meta.map((fact) => <span key={fact}>{fact}</span>)}
      </p>
      <p className={styles.desc}>{card.description}</p>
      <TagList tags={card.tags} />
      <ProjectLinks card={card} />
    </div>
  );
}

export function ProjectLinks({ card, className, style }: { card: CardModel; className?: string; style?: CSSProperties }) {
  if (card.links.length === 0) return null;
  return (
    <div className={cx(styles.links, className)} style={style} data-links>
      {card.links.map((link) => (
        <Button key={link.label} href={link.href} variant={link.variant}>
          {link.label}
        </Button>
      ))}
    </div>
  );
}
