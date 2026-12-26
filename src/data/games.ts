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
    featuredOrder: 3,
    inDevelopment: true,
    links: {},
  },
  {
    id: "damaskus",
    title: "Damaskus",
    genre: "Puzzle",
    platform: "pc",
    description:
      "My team and I made this mask-swapping puzzle game for Global Game Jam 2026. It won the Southampton Players’ Choice Award.",
    year: "2026",
    image: "/images/projects/damaskus-cover.webp",
    imageFocus: "bottom",
    colours: { background: "#f2bd62", ink: "#2a1605", accent: "#0f6f8c", accentInk: "#fff" },
    tags: ["Godot", "Puzzle Design", "Game Jam", "Git"],
    featured: true,
    featuredOrder: 1,
    inDevelopment: false,
    badge: {
      text: "Game Jam Winner",
      icon: "fa-trophy",
    },
    links: {
      play: "https://damaskus.indigo.spot",
      github: "https://github.com/Lem0naise/damaskus",
    },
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
    featuredOrder: 6,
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
    inDevelopment: false,
    links: {
      play: "https://apps.apple.com/app/gridlock/id6651863189",
    },
  },
  {
    id: "shot-in-the-dark",
    title: "Shot In The Dark",
    genre: "Invisible Maze",
    platform: "mobile",
    description:
      "Find your way through an invisible maze by dropping bombs and other items to show the way.",
    year: "2023",
    image: "/images/games/shot-in-the-dark-cover.webp",
    colours: { background: "#2b2842", ink: "#efedf8", accent: "#d81f3c", accentInk: "#fff" },
    tags: ["Unity", "C#"],
    featured: false,
    inDevelopment: false,
    links: {
      trailer: "https://www.youtube.com/watch?v=tobRQJbMaCo",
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
