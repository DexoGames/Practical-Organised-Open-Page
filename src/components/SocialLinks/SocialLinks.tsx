import { SOCIALS_DATA } from "../../data/socials";
import { Icon } from "../Icon/Icon";
import styles from "./SocialLinks.module.css";

/** Row of square social icon links (contact). */
export function SocialLinks() {
  return (
    <div className={styles.socialLinks}>
      {SOCIALS_DATA.map((social) => (
        <a
          key={social.id}
          className="wonk"
          href={social.url}
          target="_blank"
          rel="noopener noreferrer"
          title={social.name}
        >
          {social.icon && <Icon name={social.icon} />}
          {social.image && (
            <img src={social.image} alt={social.name} className={styles.customIcon} />
          )}
        </a>
      ))}
    </div>
  );
}
