import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { count } from "../account/dexo-count.js";
import { GAMES_DATA } from "../data/games";
import { PHOTOS_DATA } from "../data/photos";
import { PROFILE_DATA } from "../data/profile";
import { PROJECTS_DATA } from "../data/projects";
import { SKILLS_DATA } from "../data/skills";
import { SOCIALS_DATA } from "../data/socials";
import { colourVars, gameToCard, projectToCard } from "../lib/cards";
import { cx } from "../lib/cx";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { Button } from "../components/Button/Button";
import { Footer } from "../components/Footer/Footer";
import { Navbar } from "../components/Navbar/Navbar";
import { ProjectInfo } from "../components/ProjectInfo/ProjectInfo";
import { ProjectMedia } from "../components/ProjectMedia/ProjectMedia";
import styles from "./CvPage.module.css";

const CARDS = [...PROJECTS_DATA.map(projectToCard), ...GAMES_DATA.map(gameToCard)];

const EMAIL = "dexter.h.smith@outlook.com";

const MARKS = [
  { module: "Artificial Intelligence", mark: 90 },
  { module: "Data Management", mark: 88 },
  { module: "Mathematics", mark: 85 },
  { module: "Algorithmics", mark: 73 },
];

const PHOTOS = ["Dat Bass", "Le Tower", "Felix", "Zoooom", "The Spooked Sheep", "Amster-Damn"];

/** Where each skill was used, to light up when you press it. */
const SHOWN_BY: Record<string, string[]> = {
  "C#": ["game0", "chess-2", "game1", "game2", "shot-in-the-dark", "game4"],
  Unity: ["game0", "chess-2", "game1", "game2", "shot-in-the-dark", "game4"],
  Python: ["uni", "cisco", "project2"],
  Haskell: ["uni"],
  TypeScript: ["project4", "dynastey", "project2", "lyrik"],
  React: ["project4", "dynastey", "project2", "lyrik"],
  Godot: ["damaskus"],
  GDScript: ["damaskus"],
  Git: ["damaskus"],
  "Multiplayer networking": ["project4", "chess-2", "game2"],
  "Game development": ["game0", "damaskus", "chess-2", "game1", "game2", "shot-in-the-dark", "game4"],
  "Level design": ["damaskus"],
  "Functional programming": ["uni"],
  "Data pipelines": ["lyrik"],
  Agile: ["uni"],
};

// An organisation chart: each person's place in it, and who they report to.
const STAFF: [x: number, y: number, boss: number][] = [
  [160, 22, -1], [62, 82, 0], [160, 82, 0], [258, 82, 0],
  [24, 142, 1], [62, 142, 1], [100, 142, 1], [160, 142, 2], [220, 142, 3], [296, 142, 3],
];

function Marks() {
  return (
    <dl className={styles.marks}>
      {MARKS.map(({ module, mark }) => (
        <div key={module} data-blast="piece" style={{ "--mark": mark / 100 } as CSSProperties}>
          <dt>{module}</dt>
          <dd>{mark}%</dd>
        </div>
      ))}
    </dl>
  );
}

function OrganisationChart() {
  return (
    <svg className={styles.staff} data-blast="piece" viewBox="0 0 320 164" role="img" aria-label="Scattered employees sorting themselves into an organisation chart">
      {STAFF.map(([x, y, boss], i) => boss >= 0 && (
        <path key={i} d={`M${STAFF[boss][0]} ${STAFF[boss][1]}V${(y + STAFF[boss][1]) / 2}H${x}V${y}`} />
      ))}
      {STAFF.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === 0 ? 14 : 10} style={{ "--x": `${((i * 97) % 280) + 20 - x}px`, "--y": `${((i * 53) % 130) + 16 - y}px` } as CSSProperties} />
      ))}
    </svg>
  );
}

interface Proof {
  colours: { background: string; ink: string };
  title: string;
  content: ReactNode;
}

const experience = (title: string) => PROFILE_DATA.experienceDetails.find((entry) => entry.title === title)!.text;

const PROOF: Record<string, Proof> = {
  uni: {
    colours: { background: "var(--red)", ink: "#fff" },
    title: "University of Southampton",
    content: <><Marks /><p>{experience("University coursework")}</p></>,
  },
  cisco: {
    colours: { background: "var(--teal)", ink: "#fff" },
    title: "Cisco",
    content: <><OrganisationChart /><p>{experience("Cisco work experience")}</p></>,
  },
  drums: {
    colours: { background: "var(--orange)", ink: "var(--orange-ink)" },
    title: "Drums",
    content: <><img className={styles.drums} src={PROFILE_DATA.photo} alt="Dexter playing the drums" /><p>Grade 8. I taught students aged 11 to 16, planning lessons around how each of them was getting on.</p></>,
  },
  photos: {
    colours: { background: "var(--teal)", ink: "#fff" },
    title: "Dexo Photos",
    content: (
      <>
        <div className={styles.photos}>
          {PHOTOS_DATA.featured.filter(({ title }) => PHOTOS.includes(title)).map(({ id, image, alt }) => (
            <img key={id} src={encodeURI(image)} alt={alt} />
          ))}
        </div>
        <Button href="https://photos.dexo.games/">View all photos</Button>
      </>
    ),
  },
};

const cardFor = (id: string) => CARDS.find((card) => card.id === id);

function coloursOf(id: string) {
  const { background, ink } = cardFor(id)?.colours ?? PROOF[id].colours;
  // SR Code's box is nearly the colour of the page, so its lines are outlined
  const edge = id === "sr-code" ? "var(--ink)" : background;
  return { "--project-bg": background, "--project-ink": ink, "--edge": edge } as CSSProperties;
}

// The prerender has nothing to measure, and says so for layout effects.
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** What backs up a claim: a project you can play with, or something to look at. */
function Stage({ id }: { id: string }) {
  const card = cardFor(id);
  if (card) {
    return (
      <div className={styles.stage} style={{ ...colourVars(card), "--button": "var(--project-accent)", "--button-ink": "var(--project-accent-ink)" } as CSSProperties}>
        <h2>{card.title}</h2>
        <ProjectMedia card={card} className={cx(styles.media, "wonk")} />
        <ProjectInfo card={card} />
      </div>
    );
  }
  const { title, content } = PROOF[id];
  return (
    <div className={styles.stage} style={coloursOf(id)}>
      <h2>{title}</h2>
      {content}
    </div>
  );
}

/** The CV, where every claim opens the thing itself beside it. */
export function CvPage() {
  const inline = useMediaQuery("(max-width: 900px)");
  const [picked, setPicked] = useState<string | null>("uni");
  const [skill, setSkill] = useState<string | null>(null);
  const page = useRef<HTMLElement>(null);
  const wire = useRef<HTMLSpanElement>(null);
  const pressedAt = useRef<number | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    count("open", "cv", "page");
    const before = document.title;
    document.title = `${PROFILE_DATA.name} | CV`;
    return () => { document.title = before; };
  }, []);

  // On phones the proof opens in the text, so keep what was pressed under the thumb.
  useBeforePaint(() => {
    const claim = page.current!.querySelector("[aria-pressed=true][data-claim]");
    if (pressedAt.current !== null && claim) window.scrollBy({ top: claim.getBoundingClientRect().top - pressedAt.current, behavior: "instant" });
    pressedAt.current = null;
  }, [picked]);

  // A line from the claim to its proof
  useBeforePaint(() => {
    if (inline) return;
    const draw = () => {
      const claim = page.current!.querySelector("[aria-pressed=true][data-claim]");
      if (!claim || !wire.current) return;
      const from = [...claim.getClientRects()].pop()!;
      const around = page.current!.getBoundingClientRect();
      wire.current.style.transform = `translate(${from.right - around.left}px, ${from.bottom - around.top}px)`;
    };
    draw();
    document.fonts.ready.then(draw);
    const resized = new ResizeObserver(draw);
    resized.observe(page.current!);
    return () => resized.disconnect();
  }, [picked, inline]);

  const claim = (id: string, text = cardFor(id)!.title) => (
    <button
      key={id}
      type="button"
      className={cx(styles.claim, skill !== null && SHOWN_BY[skill].includes(id) && styles.lit)}
      style={coloursOf(id)}
      aria-pressed={picked === id}
      data-claim={id}
      onClick={(event) => {
        if (inline) pressedAt.current = event.currentTarget.getBoundingClientRect().top;
        setPicked(inline && picked === id ? null : id);
      }}
    >
      {text}
    </button>
  );

  // One claim to a line, so the wire from the picked one never meets another underline
  const sections: { title: string; lines: { proof: string[]; text: ReactNode }[] }[] = [
    {
      title: "Education",
      lines: [
        { proof: ["uni"], text: <>{claim("uni", "University of Southampton")}, MEng Software Engineering, expected 2028. A First in both years so far (75% and 74%).</> },
        { proof: [], text: <>Sir John Lawes School, 2022 to 2024. A*AAB at A level in Graphic Design, Maths, Further Maths and Physics.</> },
      ],
    },
    {
      title: "Experience",
      lines: [
        { proof: ["cisco"], text: <>{claim("cisco", "Cisco")}, work experience, May 2023. Wrote a Python program to organise employee data.</> },
        { proof: ["drums"], text: <>{claim("drums", "Drum teacher")}, self-employed, September 2023 to July 2024.</> },
      ],
    },
    {
      title: "Projects",
      lines: [
        { proof: ["project4"], text: <>{claim("project4")}, strategy games for the browser in TypeScript and React.</> },
        { proof: ["sr-code"], text: <>{claim("sr-code")}, an alternative to QR codes, with its own reader and error correction.</> },
        { proof: ["dynastey"], text: <>{claim("dynastey")}, a royal drama sim in TypeScript and React.</> },
        { proof: ["marsupial"], text: <>{claim("marsupial")}, a Mac app in Swift that simulates shooting on real film.</> },
        { proof: ["project2"], text: <>{claim("project2")}, a daily F1 game in TypeScript and React.</> },
        { proof: ["lyrik"], text: <>{claim("lyrik")}, a music guessing game in TypeScript and React.</> },
      ],
    },
    {
      title: "Indie games",
      lines: [
        { proof: ["game0"], text: <>{claim("game0")}, a football management game in Unity and C#, in development.</> },
        { proof: ["damaskus"], text: <>{claim("damaskus")}, a puzzle game made in Godot with a team of four. Players’ Choice Award, Global Game Jam 2026.</> },
        { proof: ["chess-2"], text: <>{claim("chess-2")}, chess with new pieces and online play in Unity, 2023.</> },
        { proof: ["game1"], text: <>{claim("game1")}, a physics puzzle game in Unity, 2023.</> },
        { proof: ["game2"], text: <>{claim("game2")}, an endless arcade game in Unity, 2022.</> },
        { proof: ["shot-in-the-dark"], text: <>{claim("shot-in-the-dark")}, an invisible maze game in Unity, 2023.</> },
        { proof: ["beat-repeat"], text: <>{claim("beat-repeat")}, a game jam rhythm game in Unity, 2023.</> },
        { proof: ["game4"], text: <>{claim("game4")}, a game jam puzzle about graphs in Unity, 2025.</> },
      ],
    },
    {
      title: "Also",
      lines: [
        { proof: ["photos"], text: <>Vice President of the university Jazz Band and Librarian of the Concert Band. I also {claim("photos", "take photos")}.</> },
      ],
    },
  ];

  return (
    <>
      <Navbar variant="cv" />
      <main ref={page} className={styles.page}>
        <article className={styles.words}>
          <h1>{PROFILE_DATA.name}</h1>
          <p className={styles.role}>{PROFILE_DATA.role}</p>
          <p className={styles.contact}>
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            {SOCIALS_DATA.filter(({ id }) => id === "linkedin" || id === "github").map(({ id, name, url }) => (
              <a key={id} href={url} target="_blank" rel="noopener noreferrer">{name}</a>
            ))}
          </p>

          {sections.map(({ title, lines }) => (
            <section key={title}>
              <h2>{title}</h2>
              {lines.map(({ proof, text }, i) => (
                <Fragment key={i}>
                  <p>{text}</p>
                  {inline && picked !== null && proof.includes(picked) && <Stage key={picked} id={picked} />}
                </Fragment>
              ))}
            </section>
          ))}

          <section>
            <h2>Skills</h2>
            {SKILLS_DATA.map(({ title, skills }) => (
              <ul key={title} className={styles.skills} aria-label={title}>
                {skills.map((name) => (
                  <li key={name}>
                    {SHOWN_BY[name]
                      ? <button type="button" aria-pressed={skill === name} onClick={() => setSkill(skill === name ? null : name)}>{name}</button>
                      : name}
                  </li>
                ))}
              </ul>
            ))}
          </section>
        </article>

        {!inline && picked !== null && (
          <>
            <span ref={wire} className={styles.wire} style={coloursOf(picked)} aria-hidden="true" />
            <aside className={styles.side} aria-live="polite"><Stage key={picked} id={picked} /></aside>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
