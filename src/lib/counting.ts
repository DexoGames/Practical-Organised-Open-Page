import { count, startCounting } from "../account/dexo-count.js";

/** Counts the visit, the demos people try and the links they follow, for the dashboard. */
export function countPortfolio() {
  startCounting("dexo");

  const tried = new Set<string>();
  const tryDemo = ({ target }: Event) => {
    const demo = target instanceof Element && target.closest<HTMLElement>("[data-count-demo]")?.dataset.countDemo;
    if (!demo || tried.has(demo)) return;
    tried.add(demo);
    count("try", demo.replace(/-/g, ""), "demo");
  };
  // Letting go, not pressing: a thumb that's only scrolling past never gets that far.
  addEventListener("pointerup", tryDemo, true);
  addEventListener("keydown", tryDemo, true);

  const follow = ({ target, button }: MouseEvent) => {
    const link = button < 2 && target instanceof Element && target.closest("a");
    if (!link) return;
    if (link.protocol === "mailto:") return count("open", "email", "link");
    if (!link.protocol.startsWith("http") || link.host === location.host) return;
    // apexle.dexo.games is "apexle", and apps.apple.com is "apple"
    const parts = link.hostname.split(".");
    count("open", link.hostname.endsWith(".dexo.games") ? parts[0] : parts[parts.length - 2], "link");
  };
  addEventListener("click", follow, true);
  addEventListener("auxclick", follow, true);
}
