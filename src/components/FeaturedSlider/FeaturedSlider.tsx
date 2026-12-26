import { useEffect, useRef, useState, type TouchEvent } from "react";
import { GAMES_DATA } from "../../data/games";
import { PROJECTS_DATA } from "../../data/projects";
import { gameToCard, projectToCard, type CardModel } from "../../lib/cards";
import { cx } from "../../lib/cx";
import { ColourChips } from "../ColourChips/ColourChips";
import { ProjectInfo } from "../ProjectInfo/ProjectInfo";
import { ProjectMedia } from "../ProjectMedia/ProjectMedia";
import { SectionBand, sectionColours } from "../SectionBand/SectionBand";
import styles from "./FeaturedSlider.module.css";

/** Ordered featured cards, drawn from games and projects flagged as featured. */
function buildFeaturedCards(): CardModel[] {
  const games = GAMES_DATA.filter((g) => g.featured).map((g) => ({
    order: g.featuredOrder ?? 999,
    card: gameToCard(g),
  }));
  const projects = PROJECTS_DATA.filter((p) => p.featured).map((p) => ({
    order: p.featuredOrder ?? 999,
    card: projectToCard(p),
  }));
  return [...games, ...projects]
    .sort((a, b) => a.order - b.order)
    .map((e) => e.card);
}

const cards = buildFeaturedCards();
const count = cards.length;
const slideDuration = 6000;
const swipeDistance = 50;
const pad = (number: number) => String(number).padStart(2, "0");

/** How many slides away a slide is, going whichever way round is shorter. */
function offsetFrom(index: number, position: number) {
  const half = Math.floor(count / 2);
  return ((position - index + half + count) % count) - half;
}

export function FeaturedSlider() {
  const [{ index, previous }, setSlide] = useState({ index: 0, previous: 0 });
  const [autoplay, setAutoplay] = useState(true);
  const [hovering, setHovering] = useState(false);
  const [readingSlide, setReadingSlide] = useState(false);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const rotating = autoplay && !hovering && !readingSlide;

  const show = (next: number) =>
    setSlide((slide) => ({ index: (next + count) % count, previous: slide.index }));

  /** Once someone picks a slide themselves, it stops moving on by itself. */
  function choose(next: number) {
    setAutoplay(false);
    show(next);
  }

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAutoplay(false);
    }
  }, []);

  useEffect(() => {
    if (!rotating) return;
    let timer = 0;
    const wait = () => {
      timer = window.setTimeout(() => {
        // Not while the bomb has this slide in pieces
        if (document.querySelector("[data-burst]")) wait();
        else show(index + 1);
      }, slideDuration);
    };
    wait();
    return () => window.clearTimeout(timer);
  }, [index, rotating]);

  function startSwipe(event: TouchEvent) {
    const onDemo = (event.target as Element).closest("[data-demo]");
    swipeStart.current = onDemo ? null : { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }

  function endSwipe(event: TouchEvent) {
    if (!swipeStart.current) return;
    const x = event.changedTouches[0].clientX - swipeStart.current.x;
    const y = event.changedTouches[0].clientY - swipeStart.current.y;
    if (Math.abs(x) > swipeDistance && Math.abs(x) > Math.abs(y) * 1.5) choose(index - Math.sign(x));
  }

  return (
    <section
      id="featured"
      className="joint"
      style={sectionColours("featured")}
      aria-label="Featured work"
      aria-roledescription="carousel"
    >
      <SectionBand id="featured">
        <ColourChips cards={cards} current={index} onSelect={choose} />
      </SectionBand>

      <div
        id="featured-slides"
        className={styles.viewport}
        aria-live={rotating ? "off" : "polite"}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        onFocus={() => setReadingSlide(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setReadingSlide(false);
          }
        }}
        onPointerDown={(event) => {
          // Someone playing with a demo doesn't want it to slide away.
          if ((event.target as Element).closest("[data-demo]")) setAutoplay(false);
        }}
        onTouchStart={startSwipe}
        onTouchEnd={endSwipe}
      >
        {cards.map((card, position) => {
          const offset = offsetFrom(index, position);
          // Slides swap ends out of sight, so the last leads on to the first.
          const swappingEnds = Math.abs(offset - offsetFrom(previous, position)) > count / 2;
          return (
            <div
              key={card.id}
              className={cx(styles.slide, (Math.abs(offset) > 1 || swappingEnds) && styles.away, swappingEnds && styles.jump)}
              style={{ transform: `translate3d(${offset * 100}%, 0, 0)` }}
              aria-hidden={offset !== 0}
              {...(offset !== 0 ? { inert: "" } : {})}
            >
              <ProjectMedia card={card} className={styles.media} priority={position === 0} />
              <ProjectInfo
                card={card}
                className={styles.info}
                heading={<h3 className={styles.title}>{card.title}</h3>}
              />
            </div>
          );
        })}
      </div>

      <div className={styles.controls}>
        <div className={styles.btns}>
          <button type="button" className="wonk" aria-controls="featured-slides" aria-label="Previous featured project" onClick={() => choose(index - 1)}>
            <i className="fas fa-arrow-left" aria-hidden="true"></i>
          </button>
          <button type="button" className="wonk" aria-controls="featured-slides" aria-label="Next featured project" onClick={() => choose(index + 1)}>
            <i className="fas fa-arrow-right" aria-hidden="true"></i>
          </button>
        </div>
        <span className={styles.counter} aria-label={`Slide ${index + 1} of ${count}`}>
          {pad(index + 1)} <span className={styles.slash}>/</span> {pad(count)}
        </span>
      </div>
    </section>
  );
}
