import { useEffect, type RefObject } from "react";

/** How far from the top a name starts to shrink, as a share of the screen's height. */
const REACH = 0.42;
/** Space the riding buttons keep under them, as in their CSS. */
const RIDING_GAP = 20;
/** A name's size as its sheet arrives, next to its size on the pile. */
const GROWN = { wide: 1.9, narrow: 2.15 };

/**
 * Each sheet arrives with a big name across its whole width. On its way to the
 * top the name shrinks, and slides across if it goes on the right, until it is
 * one of the tabs on the pile. It all follows the scroll, so it plays backwards
 * on the way back up. It also says when a sheet's buttons start riding.
 */
export function useGrowingNames(stack: RefObject<HTMLElement>) {
  useEffect(() => {
    const sheets = [...stack.current!.querySelectorAll("article")].map((sheet) => {
      const button = sheet.querySelector<HTMLElement>("h3 button")!;
      const label = button.firstElementChild as HTMLElement;
      const [, media, info] = [...sheet.children] as HTMLElement[];
      // Upright screens lay out the info's own children instead, so move those.
      const contents = [media, info, ...info.children] as HTMLElement[];
      const links = info.querySelector<HTMLElement>("[data-links]");
      return {
        sheet, button, label, media, info, contents, links,
        riding: links && (sheet.nextElementSibling as HTMLElement),
        start: 0, stuck: 0, linksEnd: Infinity,
        dock: 0, scale: 1, across: 0, room: 0, size: -1,
      };
    });
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reach = 1;
    let frame = 0;

    function measure() {
      const gutter = sheets[0].button.offsetLeft + sheets[0].label.offsetLeft;
      const width = stack.current!.clientWidth;
      const grown = width > 820 ? GROWN.wide : GROWN.narrow;
      let above = 0;
      reach = window.innerHeight * REACH;
      for (const item of sheets) {
        const { position, top } = getComputedStyle(item.sheet);
        const piles = position === "sticky" && !reducedMotion.matches;
        const upright = getComputedStyle(item.info).display === "contents";
        item.start = above;
        item.stuck = parseFloat(top);
        item.linksEnd = item.links && upright && position === "sticky"
          ? item.links.offsetTop + item.links.offsetHeight + RIDING_GAP
          : -Infinity;
        item.contents = upright ? [item.media, ...item.info.children] as HTMLElement[] : [item.media, item.info];
        for (const part of [item.info, ...item.info.children] as HTMLElement[]) part.style.transform = "";
        const left = item.button.offsetLeft + item.label.offsetLeft;
        // A long name grows less, so it still fits on the line.
        item.scale = piles ? Math.max(1, Math.min(grown, (width - gutter * 2) / item.label.offsetWidth)) : 1;
        item.across = gutter - left;
        item.room = item.label.offsetHeight * (item.scale - 1);
        item.dock = piles ? above - parseFloat(top) : Infinity;
        item.button.style.transformOrigin = `${item.label.offsetLeft}px 50%`;
        item.size = -1;
        above += item.sheet.offsetHeight;
      }
    }

    function draw() {
      frame = 0;
      const { top } = stack.current!.getBoundingClientRect();
      sheets.forEach((item, i) => {
        // The next sheet has reached the buttons, so its copy of them takes over.
        const next = sheets[i + 1];
        if (next) item.riding?.toggleAttribute("data-riding", top + next.start <= item.stuck + item.linksEnd);

        const left = Math.min(1, Math.max(0, (top + item.dock) / reach));
        const size = item.dock === Infinity ? 0 : left * left * (3 - 2 * left);
        if (size === item.size) return;
        item.size = size;
        const { scale, across, room } = item;
        item.sheet.style.setProperty("--open", String(size));
        item.button.style.transform = size
          ? `translate(${across * size}px, ${(room / 2) * size}px) scale(${1 + (scale - 1) * size})`
          : "";
        for (const part of item.contents) part.style.transform = size ? `translateY(${room * size}px)` : "";
      });
    }

    const follow = () => { frame ||= requestAnimationFrame(draw); };
    const layout = () => { measure(); follow(); };

    layout();
    const resize = new ResizeObserver(layout);
    resize.observe(stack.current!);
    document.fonts.ready.then(layout);
    window.addEventListener("scroll", follow, { passive: true });
    window.addEventListener("resize", layout);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", follow);
      window.removeEventListener("resize", layout);
    };
  }, [stack]);
}
