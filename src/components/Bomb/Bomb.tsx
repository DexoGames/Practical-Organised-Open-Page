import { useCallback, useEffect, useRef, useState } from "react";
import { cx } from "../../lib/cx";
import { BombArt } from "./BombArt";
import { BombBurst } from "./BombBurst";
import styles from "./Bomb.module.css";

const START_TIME = 60;
const SHAKES_FROM = 5;
const SWELL_TIME = 700;
const DEFUSED_TIME = 1800;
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
      const rearm = window.setTimeout(() => setPhase("armed"), DEFUSED_TIME);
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
  const label = defused ? "Defused!" : "Defuse";
  return (
    <div ref={bomb} data-bomb className={cx(styles.root, critical && styles.critical, phase === "swelling" && styles.swelling, defused && styles.defused)}>
      <BombArt seconds={seconds} fuseRemaining={seconds / START_TIME} defused={defused} />
      <span className="sr-only" role="timer">{seconds} seconds left</span>
      <button type="button" className={styles.defuseBtn} onClick={defuse} aria-disabled={defused}>
        <svg viewBox="4 134 136 66" aria-hidden="true" focusable="false">
          <path className={styles.blockShade} d="M12 152 139 149 136 193 15 190z" />
          <g className={styles.block}>
            <path className={styles.blockFace} d="M7 147 135 143 132 188 10 185z" />
            <text className={styles.label} x="71" y="174" textAnchor="middle" transform="rotate(-1 71 174)">{label}</text>
          </g>
          {defused && (
            <g transform="translate(143 136)">
              <g className={styles.snap}>
                <path d="M0 -15l4 10 10 -5 -5 9 9 6 -11 1 -1 10 -6 -8 -9 5 3 -10 -10 -4 10 -3 -3 -9 7 5z" fill="#ffc24d" />
                <circle r="4" fill="#fff6b4" />
              </g>
            </g>
          )}
        </svg>
        <span className="sr-only" aria-live="polite">{label}</span>
      </button>
    </div>
  );
}
