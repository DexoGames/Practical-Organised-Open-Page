import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { cx } from "../../lib/cx";
import { DemoBox } from "./DemoBox";
import styles from "./PubTeamDemo.module.css";

/** Positions from the front line to the keeper, with where each sits on the pitch in percent. */
const FORMATIONS: Record<string, [position: string, x: number, y: number][]> = {
  "4-3-3": [["ST", 50, 8], ["LW", 13, 25], ["RW", 87, 25], ["CM", 27, 43], ["DM", 50, 50], ["CM", 73, 43], ["LB", 13, 68], ["CB", 37, 72], ["CB", 63, 72], ["RB", 87, 68], ["GK", 50, 92]],
  "4-4-2": [["ST", 37, 9], ["ST", 63, 9], ["LM", 13, 36], ["CM", 37, 42], ["CM", 63, 42], ["RM", 87, 36], ["LB", 13, 67], ["CB", 37, 71], ["CB", 63, 71], ["RB", 87, 67], ["GK", 50, 92]],
  "3-5-2": [["ST", 37, 9], ["ST", 63, 9], ["LM", 13, 34], ["CM", 32, 46], ["AM", 50, 30], ["CM", 68, 46], ["RM", 87, 34], ["CB", 25, 71], ["CB", 50, 73], ["CB", 75, 71], ["GK", 50, 92]],
};
const MENTALITIES = ["Defensive", "Cautious", "Balanced", "Positive", "Attacking"];

interface Player {
  name: string;
  /** Best position first, then others they can cover. */
  plays: string[];
  grade: string;
  /** 0 (angry) to 4 (happy), before you start moving them about. */
  mood: number;
}

const SQUAD: Player[] = [
  { name: "Wood", plays: ["ST", "AM"], grade: "D", mood: 2 },
  { name: "Maguire", plays: ["LW", "LM"], grade: "B", mood: 4 },
  { name: "Barrie", plays: ["RW", "RM"], grade: "D", mood: 4 },
  { name: "Flowers", plays: ["CM", "AM"], grade: "C", mood: 2 },
  { name: "Harrison", plays: ["DM", "CM"], grade: "E", mood: 4 },
  { name: "Kite", plays: ["CM", "RM"], grade: "D", mood: 2 },
  { name: "Saka", plays: ["LB", "LM"], grade: "C", mood: 3 },
  { name: "Perry", plays: ["CB", "DM"], grade: "C", mood: 4 },
  { name: "Burr", plays: ["CB", "RB"], grade: "C", mood: 2 },
  { name: "Marsh", plays: ["RB", "RM"], grade: "C", mood: 3 },
  { name: "Acaster", plays: ["GK"], grade: "D", mood: 3 },
];

/** The game's own faces and the colours it tints them, worst mood first. */
const MOODS = [
  { face: "angry", colour: "#cc1a00" },
  { face: "upset", colour: "#ff8000" },
  { face: "neutral", colour: "#ffeb04" },
  { face: "content", colour: "#80e680" },
  { face: "happy", colour: "#0db31a" },
];

/** How well a player knows a position: 2 their own, 1 one they can cover, 0 neither. */
const fit = (player: Player, position: string): number =>
  player.plays[0] === position ? 2 : player.plays.includes(position) ? 1 : 0;

const swapped = (squad: Player[], a: Player, b: Player) =>
  squad.map((player) => (player === a ? b : player === b ? a : player));

const percent = (value: number) => Math.round(Math.min(100, Math.max(6, value)));

/** The tactics screen: change the shape, move people around and see who minds. */
export default function PubTeamDemo() {
  const [formation, setFormation] = useState("4-3-3");
  const [mentality, setMentality] = useState(2);
  const [lineup, setLineup] = useState(SQUAD);
  const [picked, setPicked] = useState<Player | null>(null);
  /** Who is being dragged, where to, and whose position they are over. */
  const [drag, setDrag] = useState<{ player: Player; x: number; y: number; over: Player } | null>(null);
  const grab = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);

  const spots = FORMATIONS[formation];
  // While someone is held over a position, everything shows how it would be with them in it
  const squad = drag ? swapped(lineup, drag.player, drag.over) : lineup;
  const fits = squad.map((player, i) => fit(player, spots[i][0]));
  const familiarity = fits.reduce((sum, value) => sum + value, 0) / (squad.length * 2);
  const push = mentality - 2;
  const wide = formation === "4-3-3" ? 1 : 0;
  const crowded = formation === "3-5-2" ? 1 : 0;
  const stats: { name: string; value: number; kind: "shape" | "know" | "attack" | "defend" }[] = [
    { name: "Complexity", value: 38 + crowded * 22 + wide * 6 + Math.abs(push) * 7, kind: "shape" },
    { name: "Familiarity", value: familiarity * 100, kind: "know" },
    { name: "Creativity", value: 46 + push * 9 + wide * 12, kind: "shape" },
    { name: "Pressure", value: 50 + push * 15, kind: "attack" },
    { name: "Intensity", value: 60 + push * 13, kind: "attack" },
    { name: "Threat", value: 52 + push * 16 + wide * 5, kind: "attack" },
    { name: "Security", value: 40 - push * 14 + (1 - wide) * 12, kind: "defend" },
    { name: "Stability", value: 48 - push * 8 + (familiarity - 0.8) * 60, kind: "defend" },
    { name: "Control", value: 58 + crowded * 20 - Math.abs(push) * 9, kind: "defend" },
  ];

  function press(player: Player) {
    if (!picked) return setPicked(player);
    setLineup(swapped(lineup, picked, player));
    setPicked(null);
  }

  function hold(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    const card = event.currentTarget.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    grab.current = { x: event.clientX - card.left, y: event.clientY - card.top, moved: false };
    justDragged.current = false;
  }

  function move(event: PointerEvent<HTMLButtonElement>, player: Player) {
    if (!grab.current) return;
    const card = event.currentTarget;
    const pitch = card.parentElement!.getBoundingClientRect();
    const roomX = pitch.width - card.offsetWidth, roomY = pitch.height - card.offsetHeight;
    const left = event.clientX - grab.current.x - pitch.left, top = event.clientY - grab.current.y - pitch.top;
    const [, homeX, homeY] = spots[lineup.indexOf(player)];
    if (!grab.current.moved && Math.hypot(left - (homeX * roomX) / 100, top - (homeY * roomY) / 100) < 6) return;
    grab.current.moved = true;
    setPicked(null);

    // Over a position once most of the card covers it
    const over = spots.findIndex(([, x, y]) =>
      Math.abs((x * roomX) / 100 - left) < card.offsetWidth * 0.6 && Math.abs((y * roomY) / 100 - top) < card.offsetHeight * 0.6);
    const within = (value: number, room: number) => Math.min(100, Math.max(0, (value / room) * 100));
    setDrag({ player, x: within(left, roomX), y: within(top, roomY), over: lineup[over] ?? player });
  }

  function letGo(keep: boolean) {
    justDragged.current = !!grab.current?.moved;
    grab.current = null;
    if (drag && keep) setLineup(squad);
    setDrag(null);
  }

  return (
    <DemoBox className={styles.demo}>
      <div className={styles.screen}>
        <div className={styles.tactics}>
          <div className={styles.pitch}>
            <svg className={styles.markings} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path d="M2 2H98V98H2ZM2 50H98M24 2V17H76V2M38 2V7H62V2M24 98V83H76V98M38 98V93H62V98" />
              <ellipse cx="50" cy="50" rx="13" ry="13" />
            </svg>
            {SQUAD.map((player) => {
              const i = squad.indexOf(player);
              const [position, x, y] = spots[i];
              const mood = Math.max(0, player.mood - (2 - fits[i]));
              return (
                <button
                  key={player.name}
                  type="button"
                  className={cx(styles.player, picked === player && styles.picked, drag?.player === player && styles.held)}
                  style={{ "--x": drag?.player === player ? drag.x : x, "--y": drag?.player === player ? drag.y : y } as CSSProperties}
                  aria-pressed={picked === player}
                  aria-label={`${player.name}, ${position}${fits[i] === 0 ? ", out of position" : ""}`}
                  onPointerDown={hold}
                  onPointerMove={(event) => move(event, player)}
                  onPointerUp={() => letGo(true)}
                  onPointerCancel={() => letGo(false)}
                  // Letting go of a drag counts as a click too
                  onClick={() => { if (!justDragged.current) press(player); justDragged.current = false; }}
                >
                  <img className={styles.grade} src={`/images/pubteam/rating-${player.grade.toLowerCase()}.webp`} alt="" draggable={false} />
                  <i className={styles.face} style={{ "--face": `url(/images/pubteam/morale-${MOODS[mood].face}.webp)`, background: MOODS[mood].colour } as CSSProperties} />
                  <b className={styles[`fit${fits[i]}`]}>{position}</b>
                  <span>{player.name}</span>
                </button>
              );
            })}
          </div>
          <div className={styles.formation}>
            <select value={formation} aria-label="Formation" onChange={(event) => setFormation(event.target.value)}>
              {Object.keys(FORMATIONS).map((name) => <option key={name}>{name}</option>)}
            </select>
          </div>
          <label className={styles.mentality} style={{ "--at": `${mentality * 25}%` } as CSSProperties}>
            {MENTALITIES[mentality]}
            <input type="range" min={0} max={4} value={mentality} aria-label="Mentality" aria-valuetext={MENTALITIES[mentality]} onChange={(event) => setMentality(Number(event.target.value))} />
          </label>
        </div>

        <dl className={styles.stats}>
          {stats.map(({ name, value, kind }) => (
            <div key={name} className={styles[kind]}>
              <dt>{name}</dt>
              <dd aria-label={`${percent(value)}%`}><i style={{ transform: `scaleX(${percent(value) / 100})` }} /></dd>
            </div>
          ))}
        </dl>
      </div>
    </DemoBox>
  );
}
