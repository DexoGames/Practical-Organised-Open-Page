import type { Game } from "../types/content";

const allGames: Game[] = [
  {
    id: "game0",
    title: "Pub Team Manager",
    genre: "Football Management",
    platform: "pc",
    description:
      "Manage a club at the very bottom of the English football pyramid, with all the challenges that go along with it. Build your tactics around a squad with its own personalities and morale.",
    year: "2026",
    image: "/images/games/pubteam-cover.webp",
    screenshot: {
      alt: "Pub Team Manager’s tactics screen with a 4-3-3 formation, player morale, bench and tactical stats.",
      background: "#241917",
    },
    colours: { background: "#3a2420", ink: "#f4e6dc", accent: "#d9b25a", accentInk: "#221503" },
    demo: "pub-team",
    tags: ["Unity", "C#", "Simulation Algorithms"],
    featured: true,
    featuredOrder: 4,
    inDevelopment: true,
    links: {},
  },
  {
    id: "game1",
    title: "Pile Up 2",
    genre: "Physics-Based Puzzle",
    platform: "mobile",
    description:
      "Use a wide variety of shapes to stack your way to the finish line.",
    year: "2023",
    image: "/images/games/pileup-cover.webp",
    colours: { background: "#8ecbdd", ink: "#0c2733", accent: "#ef4f23", accentInk: "#1d0500" },
    tags: ["Unity", "Online Leaderboards"],
    featured: true,
    featuredOrder: 9,
    inDevelopment: false,
    links: {
      play: "https://apps.apple.com/app/pile-up-2/id6473653290",
    },
  },
  {
    id: "game2",
    title: "Beanstalk!",
    genre: "Endless Arcade",
    platform: "mobile",
    description:
      "Climb up a 4-sided beanstalk, switching the sides and avoiding the birds.",
    image: "/images/games/beanstalk-cover.webp",
    year: "2022",
    colours: { background: "#22c21a", ink: "#04210a", accent: "#07330e", accentInk: "#eaffe6" },
    tags: ["Unity", "Online Multiplayer", "Pixel Art"],
    featured: false,
    inDevelopment: false,
    links: {
      play: "https://apps.apple.com/app/beanstalk/id1603662985",
    },
  },
  {
    id: "game3",
    title: "Gridlock+",
    hidden: true,
    genre: "Strategy",
    platform: "mobile",
    description:
      "Play Gridlock (dots and boxes on steroids) online or against AI. Draw your own lines to enclose areas, or try one of the other strategy games in the collection.",
    year: "2024",
    image: "/images/games/gridlock-cover.jpg",
    imageFocus: "bottom",
    colours: { background: "#191719", ink: "#ece6db", accent: "#ff4f7f", accentInk: "#2a0410" },
    tags: ["Unity", "C#", "Netcode for GameObjects", "Minimax"],
    featured: false,
    featuredOrder: 5,
    inDevelopment: false,
    links: {
      play: "https://apps.apple.com/app/gridlock/id6651863189",
    },
  },
  {
    id: "game4",
    title: "Foriom",
    genre: "Puzzle",
    platform: "pc",
    description: "Make a graph formula to dodge obstacles and get to the end.",
    year: "2025",
    image: "/images/games/foriom-cover.jpg",
    colours: { background: "#0d3138", ink: "#e6f6f7", accent: "#e8365d", accentInk: "#1c0208" },
    demo: "foriom",
    tags: ["Unity", "Game Jam"],
    featured: false,
    inDevelopment: false,
    links: {
      play: "https://dexo-games.itch.io/foriom",
    },
  },
];

export const GAMES_DATA = allGames.filter((game) => !game.hidden);
