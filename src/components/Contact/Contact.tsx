import { PROFILE_DATA } from "../../data/profile";
import { cx } from "../../lib/cx";
import { Icon } from "../Icon/Icon";
import { SectionBand, sectionColours } from "../SectionBand/SectionBand";
import { SocialLinks } from "../SocialLinks/SocialLinks";
import styles from "./Contact.module.css";

export function Contact() {
  return (
    <section id="contact" className="joint" style={sectionColours("contact")}>
      <SectionBand id="contact" />
      <div className={styles.inner}>
        <a className={cx(styles.emailBtn, "wonk")} href={`mailto:${PROFILE_DATA.email}`}>
          <Icon name="envelope" />
          {PROFILE_DATA.email}
        </a>
        <SocialLinks />
      </div>
    </section>
  );
}
