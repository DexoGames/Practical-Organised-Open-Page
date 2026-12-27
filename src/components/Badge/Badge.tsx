import { cx } from "../../lib/cx";
import type { Badge as BadgeData } from "../../types/content";
import { Icon } from "../Icon/Icon";
import type { IconName } from "../Icon/icons";
import styles from "./Badge.module.css";

interface BadgeProps {
  /** Custom badge (text + icon). Takes priority over inDevelopment. */
  badge?: BadgeData;
  /** Shows the default "In Development" badge when no custom badge is set. */
  inDevelopment?: boolean;
}

/** The orange dev/award pill. Renders nothing when there's nothing to show. */
export function Badge({ badge, inDevelopment }: BadgeProps) {
  let icon: IconName;
  let text: string;
  let isAward = false;

  if (badge) {
    icon = badge.icon || "star";
    text = badge.text;
    isAward = true;
  } else if (inDevelopment) {
    icon = "code";
    text = "In Development";
  } else {
    return null;
  }

  return (
    <span
      className={cx(
        styles.devBadge,
        "wonk",
        isAward && styles.award,
      )}
      data-blast="piece"
    >
      <Icon name={icon} /> {text}
    </span>
  );
}
