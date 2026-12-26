import { useCallback, useEffect, useRef, useState } from "react";
import { cx } from "../../lib/cx";
import { BombArt } from "./BombArt";
import { BombBurst } from "./BombBurst";
import styles from "./Bomb.module.css";

const START_TIME = 60;
const SHAKES_FROM = 5;
const SWELL_TIME = 700;
type Phase = "armed" | "defused" | "swelling" | "bursting" | "spent";

function countdownEnd() {
  const now = Date.now();
  const freshEnd = now + START_TIME * 1000;
  try {
    const savedEnd = Number(localStorage.getItem("bombTimestamp"))
      + Number(localStorage.getItem("bombTimeLeft")) * 1000;
    if (savedEnd > now && savedEnd <= freshEnd) return savedEnd;

    localStorage.setItem("bombTimeLeft", String(START_TIME));
    localStorage.setItem("bombTimestamp", String(now));
  } catch {
    // The countdown also works when browser storage is unavailable.
  }
  return freshEnd;
}

function clearCountdown() {
  try {
    localStorage.removeItem("bombTimeLeft");
    localStorage.removeItem("bombTimestamp");
  } catch {
    // Storage is optional.
  }
}

export function Bomb() {
  const [seconds, setSeconds] = useState(START_TIME);
  const [phase, setPhase] = useState<Phase>("armed");
  const bomb = useRef<HTMLDivElement>(null);
  const critical = phase === "armed" && seconds <= 10;
  const shake = critical ? Math.max(0, SHAKES_FROM + 1 - seconds) : 0;
  const finish = useCallback(() => setPhase("spent"), []);

  useEffect(() => {
    if (phase === "spent" || phase === "bursting" || phase === "swelling") return;
    if (phase === "defused") {
      const rearm = window.setTimeout(() => setPhase("armed"), 1000);
      return () => window.clearTimeout(rearm);
    }

    const end = countdownEnd();
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setSeconds(remaining);
      if (remaining === 0) {
        clearCountdown();
        setPhase(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "bursting" : "swelling");
      }
    };
    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [phase]);

  // The page trembles harder with every second that passes
  useEffect(() => {
    if (!shake) return;
    const wrapper = document.getElementById("pageWrapper")!;
    wrapper.classList.add("shake");
    wrapper.style.setProperty("--shake", `${shake * 1.3}px`);
    return () => {
      wrapper.classList.remove("shake");
      wrapper.style.removeProperty("--shake");
    };
  }, [shake]);

  // It swells up and drags the whole page towards it, then goes off
  useEffect(() => {
    if (phase !== "swelling") return;
    const page = document.getElementById("pageWrapper")!;
    const { left, top, width, height } = bomb.current!.getBoundingClientRect();
    const pull = page.animate(
      [
        { transform: "none", easing: "cubic-bezier(0.5, 0, 0.9, 0.4)" },
        { transform: "scale(0.955) skewX(1.2deg)" },
      ],
      { duration: SWELL_TIME, fill: "forwards" },
    );
    page.style.transformOrigin = `${left + width / 2}px ${top + height / 2 + window.scrollY}px`;
    const burst = window.setTimeout(() => setPhase("bursting"), SWELL_TIME);
    return () => {
      window.clearTimeout(burst);
      pull.cancel();
      page.style.transformOrigin = "";
    };
  }, [phase]);

  function defuse() {
    if (phase !== "armed") return;
    clearCountdown();
    setSeconds(START_TIME);
    setPhase("defused");
  }

  if (phase === "spent") return null;
  if (phase === "bursting") return <BombBurst onDone={finish} />;

  const defused = phase === "defused";
  return (
    <div ref={bomb} data-bomb className={cx(styles.root, critical && styles.critical, phase === "swelling" && styles.swelling, defused && styles.defused)}>
      <BombArt seconds={seconds} fuseRemaining={seconds / START_TIME} defused={defused} />
      <span className="sr-only" role="timer">{seconds} seconds left</span>
      <button type="button" className={styles.defuseBtn} onClick={defuse} aria-disabled={defused}>
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {defused ? <path d="m4 12 5 5L20 6" /> : (
            <>
              <circle cx="5" cy="7" r="3" /><circle cx="5" cy="17" r="3" />
              <path d="m7.5 8.5 13 10m-13 -3 13 -10" />
            </>
          )}
        </svg>
        <span aria-live="polite">{defused ? "Defused!" : "Defuse"}</span>
      </button>
    </div>
  );
}
