import { Columns } from "./Columns";
import { Bars, Figures, Key, Panel, Shares } from "./Panel";
import { DAILIES, DEMOS, LEVELS, LINKS, SITES, VERSUS_GAMES, mark } from "./sites";
import { buckets, percent, rough, sum, type Play, type Stats } from "./stats";
import styles from "./GamePanels.module.css";

const total = (plays: Play[], what: string, mode?: (m: string) => boolean) =>
  sum(plays.filter((p) => p.what === what && (!mode || mode(p.mode))), (p) => p.n);

/** Every daily puzzle, with how many people played it each day. On a game's own page, how it went too. */
export function Dailies({ stats, days, site }: { stats: Stats; days: string[]; site: string | null }) {
  const columns = buckets(days);
  const games = SITES.filter((s) => DAILIES[s.id] && (!site || s.id === site)).map((s) => ({
    ...s,
    counts: DAILIES[s.id].counts,
    puzzles: DAILIES[s.id].puzzles.map((p) => {
      const byDay = new Map(stats.dailies.filter((d) => d.site === s.id && d.game === p.game).map((d) => [d.day, d]));
      const averages = columns.map((c) => {
        const some = c.days.map((d) => byDay.get(d));
        return { people: sum(some, (d) => d?.people ?? 0) / some.length, finished: sum(some, (d) => d?.finished ?? 0) / some.length };
      });
      const all = [...byDay.values()], finishes = stats.plays.filter((x) => x.site === s.id && x.game === p.game && x.mode === "daily" && x.what === "finish");
      return {
        ...p, averages, people: sum(all, (d) => d.people), finished: sum(all, (d) => d.finished), today: byDay.get(stats.today)?.people ?? 0,
        went: p.results.map(([r]) => sum(finishes.filter((x) => x.result === r), (x) => x.people)),
      };
    }),
  }));
  // All to the same scale, so taller always means more people.
  const top = Math.max(1, ...games.flatMap((g) => g.puzzles.flatMap((p) => p.averages.map((a) => a.people))));
  // The same days as everywhere else: today isn't over, and before counting began doesn't count.
  const counted = Math.max(1, days.filter((d) => stats.began && d >= stats.began).length);

  return (
    <Panel title="Daily puzzles" wide aside={<Key items={[["Finished", "var(--played)"], ["Didn't finish", "var(--looked)"]]} />}>
      {games.map((g) => (
        <div key={g.id} className={styles.game}>
          {!site && <h3><i style={{ background: mark(g) }} />{g.name}</h3>}
          <div className={styles.puzzles}>
            {g.puzzles.map((p) => (
              <article key={p.game}>
                <h4>{p.name}</h4>
                <p><b>{p.today}</b> today</p>
                <Columns
                  title={`${p.name}: ${rough(p.people / counted)} people a day, ${percent(p.finished, p.people)} finished`}
                  height={site ? 84 : 60}
                  top={top}
                  columns={columns.map((c, i) => {
                    const { people, finished } = p.averages[i];
                    return { key: c.key, parts: [finished, people - finished], tip: [c.name, `${rough(people)} played${c.days.length > 1 ? " a day" : ""}`, `${rough(finished)} finished`] };
                  })}
                />
                <Figures items={[[rough(p.people / counted), "a day"], [percent(p.finished, p.people), "finished"]]} />
                {site && (
                  <div className={styles.went}>
                    <h5>{g.counts}</h5>
                    <Columns
                      title={p.results.map(([, label], i) => `${label}: ${p.went[i]}`).join(", ")}
                      height={64}
                      top={Math.max(1, ...p.went)}
                      columns={p.results.map(([r, label, colour], i) => ({ key: r, label, colour, parts: [p.went[i]], tip: [percent(p.went[i], sum(p.went, (n) => n)), `${p.went[i]} ${p.went[i] === 1 ? "person" : "people"}`] }))}
                    />
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      ))}
    </Panel>
  );
}

const people = (n: number) => `${n.toLocaleString("en-GB")} ${n === 1 ? "person" : "people"}`;

/** The portfolio's demos, and how many people had a go of each. */
export function Demos({ plays }: { plays: Play[] }) {
  const bars = DEMOS.map(([id, name]) => ({ name, n: sum(plays.filter((p) => p.what === "try" && p.game === id), (p) => p.people) })).sort((a, b) => b.n - a.n);
  return <Panel title="Demos tried"><Bars bars={bars.map(({ name, n }) => ({ name, parts: [n], value: people(n) }))} /></Panel>;
}

/** Where people went from the portfolio. */
export function Links({ plays }: { plays: Play[] }) {
  const bars = plays.filter((p) => p.what === "open" && p.mode === "link").sort((a, b) => b.people - a.people);
  return <Panel title="Links followed"><Bars bars={bars.map((p) => {
    const name = LINKS[p.game] ?? p.game, site = SITES.find((s) => s.name === name);
    return { name, parts: [p.people], value: people(p.people), colours: [site ? mark(site) : "var(--looked)"] };
  })} /></Panel>;
}

const MODES: [id: string, name: string, colour: string][] = [["daily", "Daily", "var(--one)"], ["practice", "Practice", "var(--two)"], ["run", "Endless", "var(--three)"]];

/** Dailies against the other ways to play. */
export function Modes({ plays }: { plays: Play[] }) {
  return <Panel title="Games started"><Shares shares={MODES.map(([id, name, colour]) => [name, total(plays, "start", (m) => m === id), colour])} /></Panel>;
}

const WAYS: [name: string, colour: string, is: (mode: string) => boolean][] = [
  ["Against the CPU", "var(--one)", (m) => m.startsWith("cpu")],
  ["Online", "var(--two)", (m) => m === "online"],
  ["Local", "var(--three)", (m) => m === "shared"],
];

const versusGames = (plays: Play[]) => VERSUS_GAMES.map(([id, name]) => ({ name, plays: plays.filter((p) => p.game === id) }));

export function VersusGames({ plays }: { plays: Play[] }) {
  return (
    <Panel title="Games started" aside={<Key items={WAYS.map(([name, colour]) => [name, colour])} />}>
      <Bars
        colours={WAYS.map(([, colour]) => colour)}
        bars={versusGames(plays).map((g) => ({ name: g.name, parts: WAYS.map(([, , is]) => total(g.plays, "start", is)), value: total(g.plays, "start").toLocaleString("en-GB") }))}
      />
      <Figures items={WAYS.map(([name, , is]) => [percent(total(plays, "start", is), total(plays, "start")), name])} />
    </Panel>
  );
}

export function VersusWins({ plays }: { plays: Play[] }) {
  return (
    <Panel title="Games won against the CPU">
      <table className={styles.table}>
        <thead><tr><td />{LEVELS.map((l) => <th key={l} scope="col">{l}</th>)}</tr></thead>
        <tbody>
          {versusGames(plays).map((g) => (
            <tr key={g.name}>
              <th scope="row">{g.name}</th>
              {LEVELS.map((l, i) => {
                const over = g.plays.filter((p) => p.what === "finish" && p.mode === `cpu${i + 1}`), n = sum(over, (p) => p.n);
                const won = sum(over.filter((p) => p.result === "win"), (p) => p.n);
                return (
                  <td key={l}>
                    {percent(won, n)}
                    {n > 0 && <><span className={styles.won} aria-hidden="true"><i style={{ width: `${(won / n) * 100}%` }} /></span><small>of {n.toLocaleString("en-GB")}</small></>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

/** How far people get in a long game, from starting it to the end. */
function Journey({ title, plays, steps, end }: { title: string; plays: Play[]; steps: [result: string, name: string][]; end: [name: string, n: number] }) {
  const started = total(plays, "start");
  const got = [["Started", started] as const, ...steps.map(([r, name]) => [name, sum(plays.filter((p) => p.what === "reach" && p.result === r), (p) => p.n)] as const), end];
  const most = Math.max(...got.map(([, n]) => n), 1);
  return (
    <Panel title={title}>
      <Bars of={most} bars={got.map(([name, n], i) => ({ name, parts: [n], value: n.toLocaleString("en-GB"), colours: i === got.length - 1 ? ["var(--good)"] : undefined }))} />
    </Panel>
  );
}

const ENDS: [reason: string, name: string, colour: string][] = [["done", "Finished", "var(--good)"], ["bank", "The bank pulled out", "var(--bad)"], ["artists", "Nobody will work with them", "var(--three)"]];

const ended = (plays: Play[], r: string) => sum(plays.filter((p) => p.what === "finish" && p.result === r), (p) => p.n);

export function SlateJourney({ plays }: { plays: Play[] }) {
  return [5, 10].map((years) => {
    const some = plays.filter((p) => p.mode === `years${years}`);
    return <Journey key={years} title={`How far ${years}-year games get`} plays={some} steps={Array.from({ length: years - 1 }, (_, i) => [String(i + 2), `Year ${i + 2}`])} end={["Finished", ended(some, "done")]} />;
  });
}

export function SlateEnds({ plays }: { plays: Play[] }) {
  return (
    <>
      <Panel title="How they end">
        <Bars bars={ENDS.map(([r, name, colour]) => ({ name, parts: [ended(plays, r)], value: ended(plays, r).toLocaleString("en-GB"), colours: [colour] }))} />
      </Panel>
      <Panel title="Studios">
        <Figures items={[
          [total(plays, "start", (m) => m === "years5").toLocaleString("en-GB"), "5-year games"],
          [total(plays, "start", (m) => m === "years10").toLocaleString("en-GB"), "10-year games"],
          [total(plays, "start", (m) => m === "endless").toLocaleString("en-GB"), "endless games"],
          [total(plays, "continue").toLocaleString("en-GB"), "times carried on"],
        ]} />
      </Panel>
    </>
  );
}

const BETS: [string, string][] = [["next", "Who's next"], ["war", "Wars"], ["reign", "Reigns"]];
const RAVENS: [string, string][] = [["murder", "A murder"], ["blood", "Blood"], ["forgery", "A forgery"], ["purse", "A purse of gold"]];

export function DynasteyJourney({ plays }: { plays: Play[] }) {
  return <Journey title="How far realms get" plays={plays} steps={[50, 100, 150, 200].map((y) => [String(y), `${y} years`])} end={["250 years", total(plays, "finish")]} />;
}

export function DynasteyMeddling({ plays }: { plays: Play[] }) {
  const of = (what: string, r: string) => sum(plays.filter((p) => p.what === what && p.result === r), (p) => p.n);
  const bars = (what: string, all: [string, string][]) => all.map(([r, name]) => ({ name, parts: [of(what, r)], value: of(what, r).toLocaleString("en-GB") }));
  return (
    <>
      <Panel title="Bets placed"><Bars bars={bars("bet", BETS)} /></Panel>
      <Panel title="Ravens sent"><Bars bars={bars("raven", RAVENS)} /></Panel>
    </>
  );
}
