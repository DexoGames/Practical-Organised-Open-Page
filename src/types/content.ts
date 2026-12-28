// Shared content types. The data files in src/data/* are the single source of
// truth for site content — edit those to update the site.

import type { IconName } from "../components/Icon/icons";

export interface ProjectLinks {
  /** Game: store / play link. Project: primary play link. */
  play?: string;
  /** Project: live demo link. */
  demo?: string;
  /** Project: GitHub repository link. */
  github?: string;
  /** Game: trailer, for games that are no longer in a store. */
  trailer?: string;
}

export interface Badge {
  text: string;
  /** Defaults to a star. */
  icon?: IconName;
}

export type Platform = "mobile" | "pc";

export type ImageFocus =
  | "center"
  | "left" | "right"
  | "top" | "bottom"
  | "top left" | "top right"
  | "bottom left" | "bottom right";

export interface ProjectScreenshot {
  alt: string;
  background: string;
}

/** A project's own colours, used for its sheet, buttons and colour chip. */
export interface ProjectColours {
  background: string;
  ink: string;
  accent: string;
  /** Text on the accent colour. */
  accentInk: string;
}

/** Projects with a small playable version. The rest show their cover art. */
export type DemoId =
  | "sr-code" | "marsupial" | "lyrik" | "apexle" | "versus" | "pub-team" | "foriom" | "shot-in-the-dark" | "chess-2";

export interface Game {
  id: string;
  hidden?: boolean;
  title: string;
  genre?: string;
  platform: Platform;
  description: string;
  year?: string;
  image: string;
  screenshot?: ProjectScreenshot;
  /** Controls object-position when the cover image is cropped. Defaults to "center". */
  imageFocus?: ImageFocus;
  colours: ProjectColours;
  demo?: DemoId;
  tags: string[];
  featured?: boolean;
  featuredOrder?: number;
  inDevelopment?: boolean;
  badge?: Badge;
  links: ProjectLinks;
}

export interface Project {
  id: string;
  title: string;
  /** Type label shown under the title. Defaults to "Project". */
  subtext?: string;
  description: string;
  image: string;
  screenshot?: ProjectScreenshot;
  /** Controls object-position when the cover image is cropped. Defaults to "center". */
  imageFocus?: ImageFocus;
  colours: ProjectColours;
  demo?: DemoId;
  tags: string[];
  featured?: boolean;
  featuredOrder?: number;
  inDevelopment?: boolean;
  badge?: Badge;
  links: ProjectLinks;
}

export interface Photo {
  id: string;
  title: string;
  image: string;
  alt: string;
  /** ISO date string (YYYY-MM-DD) of when the photo was taken, used for sorting and display. */
  dateTaken: string;
}

/** A photo on the home page. Its size is needed before it loads. */
export interface FeaturedPhoto extends Photo {
  width: number;
  height: number;
}

export interface PhotosData {
  featured: FeaturedPhoto[];
  gallery: Photo[];
}

export interface Profile {
  name: string;
  role: string;
  photo: string;
  heroBio: string;
  /** The short version of the CV, shown on the first screen. */
  facts: { title: string; text: string; href: string; background: string; ink: string }[];
  experienceDetails: { title: string; text: string }[];
  email: string;
  footerYear: number;
}

export interface SkillCategory {
  title: string;
  background: string;
  ink: string;
  skills: string[];
}

export type SkillsData = SkillCategory[];

export interface Social {
  id: string;
  name: string;
  url: string;
  icon?: IconName;
  /** Used instead of an icon. */
  image?: string;
}
