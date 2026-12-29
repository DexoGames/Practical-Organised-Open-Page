import type { Project } from "../types/content";

export const PROJECTS_DATA: Project[] = [
  {
    id: "project4",
    title: "Versus",
    subtext: "Browser Strategy Games",
    description:
      "Claim territory in Gridlock, build words in Spellout or outguess everyone in Undercut. Play against the computer, on one screen or online with friends, then look back over your Gridlock games move by move.",
    image: "/images/projects/versus-cover.webp",
    screenshot: {
      alt: "A three-player game of Gridlock on Versus, with teal, purple and pink lines each claiming areas of a dotted grid.",
      background: "#241e1c",
    },
    colours: { background: "#161211", ink: "#f4e8d6", accent: "#ff6038", accentInk: "#1d0a04" },
    demo: "versus",
    tags: ["Website", "UI/UX Design"],
    featured: true,
    featuredOrder: 4,
    inDevelopment: true,
    links: {
      play: "https://vs.dexo.games",
      github: "https://github.com/DexoGames/Versus",
    },
  },
  {
    id: "sr-code",
    title: "SR Code",
    subtext: "Visual code generator and reader",
    description:
      "I built a browser-based alternative to QR codes with six visual styles, including fingerprints and constellations. It can encode text or files, read codes back and adjust error correction for different uses.",
    image: "/images/projects/sr-code-cover.webp",
    screenshot: {
      alt: "SR Code generator with six visual styles and a large fingerprint-shaped code.",
      background: "#f0ede6",
    },
    colours: { background: "#f0ede6", ink: "#14130f", accent: "#ff5a36", accentInk: "#2a0f06" },
    demo: "sr-code",
    tags: ["Web App", "Data Encoding", "Error Correction"],
    featured: true,
    featuredOrder: 2,
    links: { demo: "https://sr.dexo.games" },
  },
  {
    id: "dynastey",
    title: "Dynastey",
    subtext: "Royal Drama Sim",
    description:
      "A royal family tree that grows, schemes and murders itself while you watch. Bet on who takes the crown, or send a raven with a letter, true or not, and see what they do with it.",
    image: "/images/projects/dynastey-cover.webp",
    imageFocus: "left",
    screenshot: {
      alt: "Dynastey’s family tree of illustrated nobles, with Duchess Astrid and Duke Ulf at war, beside a map of the realm split between rival houses.",
      background: "#151e47",
    },
    colours: { background: "#3a59a8", ink: "#fff", accent: "#f4c531", accentInk: "#2a1e02" },
    tags: ["Simulation", "Web Game"],
    featured: true,
    featuredOrder: 5,
    inDevelopment: false,
    links: {
      play: "https://dynastey.dexo.games",
    },
  },
  {
    id: "marsupial",
    title: "Marsupial Studio",
    subtext: "Film simulation for RAW photos",
    description:
      "Most film filters just tint a finished photo. Marsupial Studio takes the RAW file and simulates shooting it on real film: exposing each colour layer, then developing and printing it. A companion app on my Sony camera previews the look as I shoot.",
    image: "/images/projects/marsupial-cover.webp",
    screenshot: {
      alt: "A tree-lined park path split in two: the flat RAW on the left, and the same frame through Marsupial’s Amber film on the right, with richer greens and warmer light.",
      background: "#14170f",
    },
    colours: { background: "#1e2c17", ink: "#eef0e2", accent: "#e6ab42", accentInk: "#1d1402" },
    demo: "marsupial",
    tags: ["Swift", "Core Image", "Colour Science", "Mac App"],
    featured: false,
    inDevelopment: true,
    links: {},
  },
  {
    id: "project2",
    title: "Apexle",
    subtext: "Daily F1 Game",
    description:
      "Guess the Formula 1 corner using real telemetry, including speed, throttle and braking. Play the daily puzzle or try practice mode.",
    image: "/images/projects/apexle-cover.webp",
    screenshot: {
      alt: "Apexle puzzle showing Formula 1 speed, throttle and brake telemetry beside the corner map.",
      background: "#c9211b",
    },
    colours: { background: "#a61a15", ink: "#fff", accent: "#15151e", accentInk: "#fff" },
    demo: "apexle",
    tags: ["Data Visualisation", "FastF1", "Web Game"],
    featured: false,
    inDevelopment: false,
    links: {
      play: "https://apexle.dexo.games",
      github: "https://github.com/DexoGames/Apexle",
    },
  },
  {
    id: "slate",
    title: "Slate",
    subtext: "Film Studio Sim",
    description:
      "Run a film studio and keep the bank and the artists happy at the same time. Everyone on a film wants something. Say no, meet halfway, promise it or put it in the contract.",
    image: "/images/projects/slate-cover.webp",
    imageFocus: "left",
    screenshot: {
      alt: "Planning a film in Slate: a director and two stars with their fees and contracts, the script’s scenes, the film’s poster and its budget.",
      background: "#161211",
    },
    colours: { background: "#ffb84d", ink: "#1f1405", accent: "#dc4453", accentInk: "#fff3e4" },
    tags: ["Strategy", "Game Design", "Web Game"],
    featured: false,
    links: { play: "https://slate.dexo.games" },
  },
  {
    id: "lyrik",
    title: "Lyrik",
    subtext: "Music guessing game",
    description:
      "Guess a song from three words of its lyrics, or take more for fewer points, in daily, endless or practice mode. I built a catalogue pipeline that fetches and processes lyrics at build time. The game runs in the browser and keeps scores and streaks locally.",
    image: "/images/projects/lyrik-cover.webp",
    screenshot: {
      alt: "Lyrik practice round with three words of a song on pink blocks and buttons to reveal the words before and after.",
      background: "#161211",
    },
    colours: { background: "#f7618f", ink: "#161211", accent: "#161211", accentInk: "#f4e8d6" },
    demo: "lyrik",
    tags: ["React", "TypeScript", "Data Processing"],
    featured: false,
    links: { play: "https://lyrik.dexo.games" },
  },
];
