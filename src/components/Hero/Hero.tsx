import { PROFILE_DATA } from "../../data/profile";
import { SOCIALS_DATA } from "../../data/socials";
import { cx } from "../../lib/cx";
import { Button } from "../Button/Button";
import styles from "./Hero.module.css";

/** The first screen: a poster with the name as big as it goes, and the CV in four cards. */
export function Hero() {
  const [firstName, lastName] = PROFILE_DATA.name.split(" ");

  return (
    <header className={styles.hero} id="hero">
      <div className={styles.poster}>
        <div className={styles.intro}>
          <h1 className={styles.name}>
            <span className={styles.firstName}>{firstName}</span> <span>{lastName}</span>
          </h1>
          <p className={styles.role}>{PROFILE_DATA.role}</p>
          <p className={styles.bio}>{PROFILE_DATA.heroBio}</p>
          <div className={styles.actions}>
            <Button href="#featured" external={false}>View work</Button>
            <Button href="/cv/" variant="secondary" external={false}>CV</Button>
            {SOCIALS_DATA.filter(({ id }) => id === "linkedin" || id === "github").map(({ id, name, url }) => (
              <Button key={id} href={url} variant="secondary">{name}</Button>
            ))}
          </div>
        </div>
        <div className={styles.frame} data-blast="piece">
          <img className={cx(styles.photo, "wonk")} src={PROFILE_DATA.photo} alt="" width={903} height={643} />
        </div>
      </div>

      <div className={styles.facts}>
        {PROFILE_DATA.facts.map(({ title, text, href, background, ink }) => (
          <a
            key={title}
            className={cx(styles.fact, "wonk")}
            href={href}
            {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            style={{ background, color: ink }}
            data-blast="piece"
          >
            <h2>{title}</h2>
            <p>{text}</p>
          </a>
        ))}
      </div>
    </header>
  );
}
