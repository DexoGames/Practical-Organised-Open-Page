import { useEffect, type RefObject } from "react";
import { SECTIONS } from "../../data/sections";

/** How quickly the bar catches up with the page. Higher is snappier. */
const STIFFNESS = 13;
/** A section counts as reached this far below the bar. */
const REACH = 90;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Drives the top bar from a single number, `position`: how many sections have
 * docked, including fractions while one is on the move. Everything on screen is
 * worked out from it, so scrolling up is scrolling down played backwards, and
 * changing direction halfway just turns the number around.
 */
export function useSlidingTabs(
  nav: RefObject<HTMLElement>,
  onCurrentChange: (index: number) => void,
  enabled: boolean,
) {
  useEffect(() => {
    const bar = nav.current!;
    const tabs = [...bar.querySelectorAll<HTMLElement>("[data-tab]")];
    const waiting = [...bar.querySelectorAll<HTMLElement>("[data-waiting]")];
    const cover = bar.querySelector<HTMLElement>("[data-cover]")!;
    const row = cover.firstElementChild as HTMLElement;
    const brand = bar.querySelector<HTMLElement>("[data-brand]")!;
    const last = tabs.length;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let home: number[] = []; // left edge of each tab while it waits
    let dock: number[] = []; // …and once it has docked
    let position = 0;
    let velocity = 0;
    let target = 0;
    let frame = 0;
    let before = 0;

    function measure() {
      const css = getComputedStyle(bar);
      const inset = parseFloat(css.getPropertyValue("--tab-inset"));
      const iconsOnly = css.getPropertyValue("--icons-only").trim() === "1";
      const brandLink = brand.parentElement!;
      const brandEnd = iconsOnly
        ? brandLink.offsetLeft + brand.offsetWidth
        : brandLink.offsetLeft + brandLink.offsetWidth;

      home = waiting.map((link) => link.offsetLeft + (link.firstElementChild as HTMLElement).offsetLeft - inset);
      // Past the last tab the cover has slid right off the end.
      home.push(bar.clientWidth + inset);

      let edge = brandEnd;
      dock = tabs.map((tab) => {
        const left = edge;
        const mark = tab.firstElementChild as HTMLElement;
        const width = iconsOnly ? (mark.firstElementChild as HTMLElement).offsetWidth : mark.offsetWidth;
        edge += inset + width + parseFloat(css.getPropertyValue("--tab-gap"));
        return left;
      });
    }

    function draw() {
      const moving = Math.min(last - 1, Math.floor(position));
      const progress = position - moving;
      const coverLeft = home[moving] + (home[moving + 1] - home[moving]) * progress;

      tabs.forEach((tab, i) => {
        const docked = clamp(position - i, 0, 1);
        const left = home[i] + (dock[i] - home[i]) * docked;
        tab.style.transform = `translate3d(${left}px, 0, 0)`;
        // Parked exactly under the cover's edge, where it would show as a hairline
        tab.style.opacity = docked > 0 ? "1" : "0";
        // The label on the cover keeps step with the tab beneath it, so the
        // cover's edge splits one word cleanly into two colours.
        waiting[i].style.transform = `translate3d(${left - home[i]}px, 0, 0)`;
      });
      cover.style.transform = `translate3d(${coverLeft}px, 0, 0)`;
      row.style.transform = `translate3d(${-coverLeft}px, 0, 0)`;
    }

    function step(now: number) {
      const seconds = Math.min(0.05, (now - before) / 1000);
      before = now;
      // A critically damped spring: it slows into place and never overshoots.
      const gap = position - target;
      const drift = velocity + STIFFNESS * gap;
      const decay = Math.exp(-STIFFNESS * seconds);
      position = clamp(target + (gap + drift * seconds) * decay, 0, last);
      velocity = (velocity - STIFFNESS * drift * seconds) * decay;

      const settled = Math.abs(position - target) < 0.001 && Math.abs(velocity) < 0.01;
      if (settled) {
        position = target;
        velocity = 0;
      }
      draw();
      frame = settled ? 0 : requestAnimationFrame(step);
    }

    function follow() {
      if (!enabled) return;
      const { scrollHeight } = document.documentElement;
      const remaining = scrollHeight - window.scrollY - window.innerHeight;
      // The last section may be too short to ever reach the bar, so the line it
      // has to cross drops down the screen over the last stretch of the page.
      const line = bar.offsetHeight + REACH + Math.max(0, window.innerHeight * 0.5 - remaining);
      const reached = SECTIONS.filter(({ id }) => {
        const section = document.getElementById(id);
        return section !== null && section.getBoundingClientRect().top <= line;
      }).length;
      if (reached === target) return;

      target = reached;
      onCurrentChange(reached - 1);
      if (reducedMotion.matches) {
        position = target;
        velocity = 0;
        draw();
      } else if (!frame) {
        before = performance.now();
        frame = requestAnimationFrame(step);
      }
    }

    function layout() {
      measure();
      draw();
      follow();
    }

    layout();
    // Arriving partway down the page: start docked rather than playing catch-up.
    position = target;
    draw();
    bar.dataset.ready = "";

    const resize = new ResizeObserver(layout);
    resize.observe(bar);
    resize.observe(row);
    document.fonts.ready.then(layout);
    window.addEventListener("scroll", follow, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", follow);
    };
  }, [nav, onCurrentChange, enabled]);
}
