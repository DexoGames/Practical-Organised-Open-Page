import { SKILLS_DATA } from "../../data/skills";
import styles from "./Skills.module.css";

/** One coloured strip per kind of skill. */
export function Skills() {
  return (
    <div className={styles.skills}>
      {SKILLS_DATA.map(({ title, skills, background, ink }) => (
        <section key={title} className={styles.strip} style={{ background, color: ink }}>
          <h3 className={styles.title}>{title}</h3>
          <ul className={styles.list}>
            {skills.map((skill) => <li key={skill}>{skill}</li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}
