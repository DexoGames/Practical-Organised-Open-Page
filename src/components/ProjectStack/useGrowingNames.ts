import { useEffect, type RefObject } from "react";

/** How far from the top a name starts to shrink, as a share of the screen's height. */
const REACH = 0.55;
/** Space the riding buttons keep under them, as in their CSS. */
const RIDING_GAP = 20;
/** A name's size as its sheet arrives, next to its size on the pile. */
const GROWN = { wide: 1.55, narrow: 1.7 };
/** Eases in and out, so a name neither starts nor stops shrinking with a jolt. */
const EASING = "cubic-bezier(0.33, 0, 0.67, 1)";

/** Not in TypeScript's own types yet, nor in every browser. */
declare const ScrollTimeline: { new (options: { source: Element }): AnimationTimeline } | undefined;

/**
 * Each sheet arrives with a big name, which shrinks on its way to the top until
 * it is one of the tabs on the pile. It follows the scroll, so it plays
 * backwards on the way back up. The browser ties the two together itself where
 * it can, which keeps them in step however fast the page moves.
 * It also says when a sheet's buttons start riding.
 */
export function useGrowingNames(stack: RefObject<HTMLElement>) {
  useEffect(() => {
    const sheets = [...stack.current!.querySelectorAll("article")].map((sheet) => {
      const [title, media, info] = [...sheet.children] as HTMLElement[];
      const links = info.querySelector<HTMLElement>("[data-links]");
      return {
        sheet, media, info, links,
        label: title.querySelector("span")!,
        riding: links && (sheet.nextElementSibling as HTMLElement),
        start: 0, stuck: 0, linksEnd: -Infinity,
      };
    });
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timeline = typeof ScrollTimeline === "undefined"
      ? null
      : new ScrollTimeline({ source: document.documentElement });
    let moves: { animation: Animation; from: number }[] = [];
    let reach = 1;
    let frame = 0;
    let stopped = false;

    /** Plays from the big size to the small one as the page scrolls on from `from`. */
    function follow(element: HTMLElement, big: string, small: string, from: number) {
      const animation = element.animate({ transform: [big, small] }, {
        easing: EASING,
        fill: "backwards",
        ...(timeline
          ? { timeline, rangeStart: `${from}px`, rangeEnd: `${from + reach}px` }
          : { duration: 1000 }),
      } as KeyframeAnimationOptions);
      if (!timeline) animation.pause();
      moves.push({ animation, from });
    }

    function measure() {
      for (const { animation } of moves) animation.cancel();
      moves = [];
      reach = window.innerHeight * REACH;

      const box = stack.current!.getBoundingClientRect();
      const lefts = sheets.map(({ label }) => label.getBoundingClientRect().left - box.left);
      const gutter = lefts[0];
      const grown = box.width > 820 ? GROWN.wide : GROWN.narrow;
      let above = 0;
      sheets.forEach((item, i) => {
        const { sheet, label, media, info, links } = item;
        const { position, top } = getComputedStyle(sheet);
        const piles = position === "sticky";
        const upright = getComputedStyle(info).display === "contents";
        item.start = above;
        item.stuck = parseFloat(top);
        item.linksEnd = links && upright && piles
          ? links.offsetTop + links.offsetHeight + RIDING_GAP
          : -Infinity;
        above += sheet.offsetHeight;
        if (!piles || reducedMotion.matches) return;

        // A long name grows less, so it still fits on the line.
        const scale = Math.max(1, Math.min(grown, (box.width - lefts[i] - gutter) / label.offsetWidth));
        const room = label.offsetHeight * (scale - 1);
        const from = box.top + window.scrollY + item.start - item.stuck - reach;
        follow(label, `translateY(${room / 2}px) scale(${scale})`, "translateY(0px) scale(1)", from);
        // Upright screens lay out the info's own children instead, so move those.
        for (const part of upright ? [media, ...info.children] : [media, info]) {
          follow(part as HTMLElement, `translateY(${room}px)`, "translateY(0px)", from);
        }
      });
    }

    function draw() {
      frame = 0;
      const { top } = stack.current!.getBoundingClientRect();
      sheets.forEach(({ riding, stuck, linksEnd }, i) => {
        // The next sheet has reached the buttons, so its copy of them takes over.
        const next = sheets[i + 1];
        if (next) riding?.toggleAttribute("data-riding", top + next.start <= stuck + linksEnd);
      });
      if (timeline) return;
      for (const { animation, from } of moves) {
        animation.currentTime = 1000 * Math.min(1, Math.max(0, (window.scrollY - from) / reach));
      }
    }

    const update = () => { frame ||= requestAnimationFrame(draw); };
    const layout = () => { measure(); update(); };

    layout();
    // Watches the whole page, as anything above the stack changing height moves it.
    const resize = new ResizeObserver(layout);
    resize.observe(document.body);
    resize.observe(stack.current!);
    document.fonts.ready.then(() => { if (!stopped) layout(); });
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", layout);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      for (const { animation } of moves) animation.cancel();
      resize.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", layout);
    };
  }, [stack]);
}
