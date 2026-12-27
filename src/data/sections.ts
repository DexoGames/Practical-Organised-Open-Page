import type { IconName } from "../components/Icon/icons";

export interface Section {
  id: string;
  label: string;
  /** The section’s own title, when it says more than the top bar has room for. */
  heading?: string;
  /** Used by the top bar on small screens. */
  icon: IconName;
  background: string;
  ink: string;
}

/** The page's sections in order. The top bar and each section's heading share these colours. */
export const SECTIONS = [
  { id: "featured", label: "Featured work", icon: "star", background: "var(--black)", ink: "var(--bone)" },
  { id: "about", label: "Experience", icon: "user", background: "var(--cream)", ink: "var(--ink)" },
  { id: "projects", label: "Projects", icon: "folder-open", background: "var(--red)", ink: "#fff" },
  { id: "games", label: "Indie Games", icon: "gamepad", background: "var(--olive)", ink: "var(--olive-ink)" },
  { id: "photos", label: "Dexo Photos", icon: "camera", background: "var(--teal)", ink: "#fff" },
  { id: "contact", label: "Contact", heading: "Contact Me!", icon: "envelope", background: "var(--orange)", ink: "var(--orange-ink)" },
] as const satisfies readonly Section[];

export type SectionId = (typeof SECTIONS)[number]["id"];

export function sectionById(id: SectionId): Section {
  return SECTIONS.find((section) => section.id === id)!;
}
