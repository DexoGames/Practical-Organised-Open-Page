import type { CSSProperties } from "react";
import type { Badge, DemoId, Game, ImageFocus, Project, ProjectColours, ProjectScreenshot } from "../types/content";

export interface CardLink {
  label: string;
  href: string;
  variant: "primary" | "secondary";
}

/** Normalised shape rendered by the featured slider and the project sheets. */
export interface CardModel {
  id: string;
  title: string;
  image: string;
  screenshot?: ProjectScreenshot;
  /** Short facts under the title: genre, year and type. */
  meta: string[];
  colours: ProjectColours;
  demo?: DemoId;
  description: string;
  tags: string[];
  inDevelopment: boolean;
  badge?: Badge;
  links: CardLink[];
  imageFocus?: ImageFocus;
}

export function gameToCard(game: Game): CardModel {
  const links: CardLink[] = [];
  if (game.links.play)
    links.push({ label: "Play Now", href: game.links.play, variant: "primary" });
  if (game.links.trailer)
    links.push({ label: "Watch trailer", href: game.links.trailer, variant: "primary" });
  if (game.links.github)
    links.push({ label: "GitHub", href: game.links.github, variant: "secondary" });

  return {
    id: game.id,
    title: game.title,
    image: game.image,
    screenshot: game.screenshot,
    meta: [game.genre, game.year, game.platform === "mobile" ? "Mobile Game" : "PC Game"].filter((fact) => fact !== undefined),
    colours: game.colours,
    demo: game.demo,
    description: game.description,
    tags: game.tags,
    inDevelopment: !!game.inDevelopment,
    badge: game.badge,
    links,
    imageFocus: game.imageFocus,
  };
}

export function projectToCard(project: Project): CardModel {
  const links: CardLink[] = [];
  if (project.links.play)
    links.push({ label: "Play Now", href: project.links.play, variant: "primary" });
  if (project.links.demo)
    links.push({ label: "Open app", href: project.links.demo, variant: "primary" });
  if (project.links.github)
    links.push({ label: "GitHub", href: project.links.github, variant: "secondary" });

  return {
    id: project.id,
    title: project.title,
    image: project.image,
    screenshot: project.screenshot,
    meta: [project.subtext ?? "Project"],
    colours: project.colours,
    demo: project.demo,
    description: project.description,
    tags: project.tags,
    inDevelopment: !!project.inDevelopment,
    badge: project.badge,
    links,
    imageFocus: project.imageFocus,
  };
}

/** A project's colours as custom properties, for its sheet and colour chip. */
export function colourVars({ colours }: CardModel): CSSProperties {
  return {
    "--project-bg": colours.background,
    "--project-ink": colours.ink,
    "--project-accent": colours.accent,
    "--project-accent-ink": colours.accentInk,
  } as CSSProperties;
}
