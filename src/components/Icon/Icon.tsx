import type { CSSProperties } from "react";
import { cx } from "../../lib/cx";
import { ICONS, type IconName } from "./icons";
import styles from "./Icon.module.css";

interface IconProps {
  name: IconName;
  className?: string;
  style?: CSSProperties;
}

/** An icon as tall as the text beside it, in the same colour. */
export function Icon({ name, className, style }: IconProps) {
  const { width, path } = ICONS[name];
  return (
    <i className={cx(styles.icon, className)} style={style} aria-hidden="true">
      <svg viewBox={`0 0 ${width} 512`} focusable="false">
        <path d={path} />
      </svg>
    </i>
  );
}
