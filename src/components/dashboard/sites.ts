import { GAMES_DATA } from "../../data/games";
import { PROJECTS_DATA } from "../../data/projects";

/** What the dashboard calls everything the visit counts mention. */
export interface Site {
  /** Its name in the counts: what it passes to startCounting. */
  id: string;
  name: string;
  url: string;
  background: string;
  ink: string;
  /** For small shapes on the dark page, where the background would be hard to see. */
  mark?: string;
  game?: boolean;
}

export const SITES: Site[] = [
  { id: "dexo", name: "Portfolio", url: "https://dexo.games/", background: "var(--cream)", ink: "var(--ink)" },
  { id: "photos", name: "Dexo Photos", url: "https://photos.dexo.games/", background: "var(--teal)", ink: "#fff", mark: "#4f9a8d" },
  { id: "versus", name: "Versus", url: "https://vs.dexo.games/", background: "#ff6038", ink: "#1d0a04", game: true },
  { id: "dynastey", name: "Dynastey", url: "https://dynastey.dexo.games/", background: "#3a59a8", ink: "#fff", mark: "#6b88d6", game: true },
  { id: "apexle", name: "Apexle", url: "https://apexle.dexo.games/", background: "#a61a15", ink: "#fff", mark: "#d4443c", game: true },
  { id: "lyrik", name: "Lyrik", url: "https://lyrik.dexo.games/", background: "#f7618f", ink: "#161211", game: true },
  { id: "slate", name: "Slate", url: "https://slate.dexo.games/", background: "#ffb84d", ink: "#1f1405", game: true },
  { id: "sr", name: "SR Code", url: "https://sr.dexo.games/", background: "#f0ede6", ink: "#14130f" },
  { id: "fml", name: "Learn FML", url: "https://fml.dexo.games/", background: "var(--olive)", ink: "var(--olive-ink)" },
  { id: "protosites", name: "Protosites", url: "https://protosites.dexo.games/", background: "#b79f86", ink: "#20140e" },
  { id: "fretbook", name: "Fretbook", url: "https://fretbook.dexo.games/", background: "var(--red)", ink: "#fff", mark: "#b8553c" },
];

export const mark = (s: Site) => s.mark ?? s.background;

export interface Daily {
  game: string;
  name: string;
  /** How a game can go, in order, coloured from the best to the worst. */
  results: [result: string, label: string, colour: string][];
}

/** Greens for the ways of doing well, brightest for the best. */
const good = (best: number) => `color-mix(in oklab, #8fe6c8 ${Math.round(best * 100)}%, #23705c)`;
const guesses = (n: number): Daily["results"] => [
  ...Array.from({ length: n }, (_, i): Daily["results"][number] => [`won${i + 1}`, String(i + 1), good(1 - i / (n - 1))]),
  ["lost", "✕", "var(--bad)"],
];
const songs = Array.from({ length: 6 }, (_, i): Daily["results"][number] => [String(i), String(i), i ? good((i - 1) / 4) : "var(--bad)"]);

export const DAILIES: Record<string, { counts: string; puzzles: Daily[] }> = {
  apexle: {
    counts: "Guesses needed",
    puzzles: [
      { game: "rookie", name: "Rookie", results: guesses(6) },
      { game: "pro", name: "Pro", results: guesses(6) },
    ],
  },
  lyrik: {
    counts: "Songs named, out of 5",
    puzzles: [
      { game: "thebeatles", name: "The Beatles", results: songs },
      { game: "musicals", name: "Musicals", results: songs },
      { game: "abba", name: "ABBA", results: songs },
      { game: "indierevival", name: "Indie Revival", results: songs },
    ],
  },
};

export const VERSUS_GAMES: [string, string][] = [["gridlock", "Gridlock"], ["spellout", "Spellout"], ["undercut", "Undercut"]];
export const LEVELS = ["Easy", "Medium", "Hard", "Extreme"];

/** The portfolio's demos, by their name in the counts. */
export const DEMOS: [id: string, name: string][] = [...PROJECTS_DATA, ...GAMES_DATA].flatMap(({ demo, title }) => (demo ? [[demo.replace(/-/g, ""), title] as [string, string]] : []));

/** Where the portfolio's links go. */
export const LINKS: Record<string, string> = {
  ...Object.fromEntries(SITES.map((s) => [new URL(s.url).hostname.split(".")[0], s.name])),
  linkedin: "LinkedIn", github: "GitHub", instagram: "Instagram", itch: "itch.io", apple: "App Store", google: "Google Play", indigo: "Damaskus", youtube: "YouTube", linktr: "Linktree", email: "Email",
};

export const COUNTRY = (code: string | null) => {
  if (!code) return "Unknown";
  try { return new Intl.DisplayNames("en-GB", { type: "region" }).of(code) ?? code; } catch { return code; }
};
export const DEVICES: [id: string, name: string, colour: string][] = [["phone", "Phone", "var(--one)"], ["computer", "Computer", "var(--two)"], ["tablet", "Tablet", "var(--three)"]];

/** What the free plans allow, checked on 30 December 2026. https://supabase.com/pricing */
export const LIMITS = {
  database: 500 * 1024 * 1024,
  /** Dynastey's own share of the database, from the realms migration. */
  realms: 200 * 1024 * 1024,
  month: 50_000,
};
export const SUPABASE_USAGE = "https://supabase.com/dashboard/org/_/usage";
export const CLOUDFLARE_USAGE = "https://dash.cloudflare.com/?to=/:account/workers-and-pages";
