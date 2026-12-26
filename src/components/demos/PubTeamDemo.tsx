import { useState, type CSSProperties } from "react";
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
  /** 0 (furious) to 4 (delighted), before you start moving them about. */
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

const MOOD_COLOURS = ["#d8401f", "#f07b1f", "#f2b631", "#b9d94b", "#6fd36b"];

function Face({ mood }: { mood: number }) {
  const curve = (mood - 2) * 2.2;
  return (
    <svg className={styles.face} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill={MOOD_COLOURS[mood]} />
      <g fill="none" stroke="#1c1412" strokeWidth="2.2" strokeLinecap="round">
        <path d="M8.4 8.6v1.2M15.6 8.6v1.2" />
        <path d={`M7.4 ${16 - curve / 2}Q12 ${16 + curve} 16.6 ${16 - curve / 2}`} />
      </g>
    </svg>
  );
}

/** How well a player knows a position: 2 their own, 1 one they can cover, 0 neither. */
const fit = (player: Player, position: string): number =>
  player.plays[0] === position ? 2 : player.plays.includes(position) ? 1 : 0;

const percent = (value: number) => Math.round(Math.min(100, Math.max(6, value)));

/** The tactics screen: change the shape, move people around and see who minds. */
export default function PubTeamDemo() {
  const [formation, setFormation] = useState("4-3-3");
  const [mentality, setMentality] = useState(2);
  const [squad, setSquad] = useState(SQUAD);
  const [picked, setPicked] = useState<Player | null>(null);

  const spots = FORMATIONS[formation];
  const fits = squad.map((player, i) => fit(player, spots[i][0]));
  const familiarity = fits.reduce((sum, value) => sum + value, 0) / (squad.length * 2);
  const push = mentality - 2;
  const wide = formation === "4-3-3" ? 1 : 0;
  const crowded = formation === "3-5-2" ? 1 : 0;
  const stats = [
    { name: "Complexity", value: 38 + crowded * 22 + wide * 6 + Math.abs(push) * 7 },
    { name: "Pressure", value: 50 + push * 15 },
    { name: "Familiarity", value: familiarity * 100 },
    { name: "Intensity", value: 60 + push * 13 },
    { name: "Security", value: 40 - push * 14 + (1 - wide) * 12 },
    { name: "Stability", value: 48 - push * 8 + (familiarity - 0.8) * 60 },
    { name: "Control", value: 58 + crowded * 20 - Math.abs(push) * 9 },
    { name: "Creativity", value: 46 + push * 9 + wide * 12 },
    { name: "Threat", value: 52 + push * 16 + wide * 5 },
  ];

  function press(player: Player) {
    if (!picked) return setPicked(player);
    setSquad((players) => players.map((other) => (other === picked ? player : other === player ? picked : other)));
    setPicked(null);
  }

  return (
    <DemoBox className={styles.demo}>
      <div className={styles.screen}>
        <div className={styles.tactics}>
          <div className={styles.pitch}>
            {SQUAD.map((player) => {
              const i = squad.indexOf(player);
              const [position, x, y] = spots[i];
              const mood = Math.max(0, player.mood - (2 - fits[i]));
              return (
                <button
                  key={player.name}
                  type="button"
                  className={cx(styles.player, picked === player && styles.picked)}
                  style={{ "--x": x, "--y": y } as CSSProperties}
                  aria-pressed={picked === player}
                  aria-label={`${player.name}, ${position}${fits[i] === 0 ? ", out of position" : ""}`}
                  onClick={() => press(player)}
                >
                  <i className={styles.grade}>{player.grade}</i>
                  <Face mood={mood} />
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
          {stats.map(({ name, value }) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd aria-label={`${percent(value)}%`}><i className={cx(name === "Familiarity" && value < 60 && styles.low)} style={{ transform: `scaleX(${percent(value) / 100})` }} /></dd>
            </div>
          ))}
        </dl>
      </div>
    </DemoBox>
  );
}
