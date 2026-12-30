import { useEffect, useRef, type CSSProperties } from "react";
import { useSearchParams } from "react-router-dom";
import { Columns } from "../components/dashboard/Columns";
import { Dailies, Demos, DynasteyJourney, DynasteyMeddling, Links, Modes, SlateEnds, SlateJourney, VersusGames, VersusWins } from "../components/dashboard/GamePanels";
import { Bars, Figures, Key, Panel, Shares, type Bar } from "../components/dashboard/Panel";
import { CLOUDFLARE_USAGE, COUNTRY, DAILIES, DEVICES, LIMITS, SITES, SUPABASE_USAGE, mark } from "../components/dashboard/sites";
import { buckets, daysShown, many, niceDay, percent, plusDays, rough, sum, time, useStats, type Day, type Stats } from "../components/dashboard/stats";
import styles from "./DashboardPage.module.css";

const RANGES: [days: number, name: string][] = [[7, "7 days"], [28, "28 days"], [90, "90 days"], [365, "1 year"]];

/** Where the numbers for every dexo.games site are. Only Dexter's account gets any. */
export function DashboardPage() {
  const [query, setQuery] = useSearchParams();
  const range = RANGES.find(([n]) => String(n) === query.get("days"))?.[0] ?? 28;
  const site = SITES.find((s) => s.id === query.get("site")) ?? null;
  const { access, stats, failed } = useStats(range);
  const choose = (name: string, value: string | null) => setQuery((q) => { if (value) q.set(name, value); else q.delete(name); return q; }, { replace: true, preventScrollReset: true });

  useEffect(() => {
    const before = document.title;
    document.title = "Dashboard | Dexo Games";
    return () => { document.title = before; };
  }, []);

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <a className={styles.brand} href="/">Dexo.<span>Dashboard</span></a>
        {stats && (
          <div className={styles.ranges} role="group" aria-label="How far back">
            {RANGES.map(([n, name]) => <button key={n} type="button" aria-pressed={n === range} onClick={() => choose("days", String(n))}>{name}</button>)}
          </div>
        )}
        <Account />
      </header>

      {stats ? (
        <div className={styles.body}>
          <Sites stats={stats} range={range} picked={site?.id ?? null} onPick={(id) => choose("site", id)} />
          <main className={styles.main}>
            {failed && <p className={styles.stale} role="status">Couldn't refresh. These numbers may be a little old.</p>}
            <Numbers key={site?.id ?? "all"} stats={stats} range={range} id={site?.id ?? null} />
          </main>
        </div>
      ) : (
        <main className={styles.gate} aria-live="polite">
          {failed ? <h1>Couldn't load the numbers</h1>
            : access === "signed-out" ? <><h1>Sign in to see the dashboard</h1><button type="button" className="wonk" onClick={() => void import("../account/dexo-account.js").then((m) => m.openPanel())}>Sign in</button></>
            : access === "wrong-account" ? <h1>This account can't open the dashboard</h1>
            : <p>Loading...</p>}
        </main>
      )}
    </div>
  );
}

function Account() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let off = () => {}, gone = false;
    void import("../account/dexo-account.js").then((m) => { if (!gone && box.current) off = m.mountAccount(box.current); }).catch(() => {});
    return () => { gone = true; off(); };
  }, []);
  return <div ref={box} className={styles.account} />;
}

/** The days shown for one site, or all of them, and the same number of days before that. */
function period(stats: Stats, range: number, id: string | null) {
  const days = daysShown(stats, range), first = days[0];
  const mine = stats.days.filter((d) => d.site === id), byDay = new Map(mine.map((d) => [d.day, d]));
  const add = (all: (Day | undefined)[]) => ({
    people: sum(all, (d) => d?.people ?? 0), players: sum(all, (d) => d?.players ?? 0),
    signed: sum(all, (d) => d?.signed ?? 0), seconds: sum(all, (d) => d?.seconds ?? 0),
  });
  // Today isn't over, and days before counting began weren't quiet ones, so neither belongs in an average.
  const counted = days.filter((d) => stats.began && d >= stats.began && d < stats.today);
  const average = counted.length ? add(counted.map((d) => byDay.get(d))).people / counted.length : byDay.get(stats.today)?.people ?? 0;
  const before = Array.from({ length: range - 1 }, (_, i) => plusDays(first, i - range + 1));
  const old = stats.began && before.length && before[0] >= stats.began ? add(before.map((d) => byDay.get(d))).people / before.length : null;
  return { days, byDay, average, old, all: add(days.map((d) => byDay.get(d))) };
}

function Sites({ stats, range, picked, onPick }: { stats: Stats; range: number; picked: string | null; onPick: (id: string | null) => void }) {
  const on = (id: string | null) => stats.now.find((n) => n.site === id)?.people ?? 0;
  const row = (id: string | null, name: string, background?: string) => (
    <li key={name}>
      <button type="button" aria-pressed={picked === id} onClick={() => onPick(id)}>
        <i style={{ background }} />
        <span>{name}</span>
        {on(id) > 0 && <em aria-label={`${on(id)} on now`}>{on(id)}</em>}
        <b aria-label="visitors a day">{rough(period(stats, range, id).average)}</b>
      </button>
    </li>
  );
  return (
    <nav className={styles.sites} aria-label="Sites">
      <p><span>On now</span> <span>Visitors a day</span></p>
      <ul>
        {row(null, "All sites", "var(--orange)")}
        {SITES.map((s) => row(s.id, s.name, mark(s)))}
      </ul>
    </nav>
  );
}

function Numbers({ stats, range, id }: { stats: Stats; range: number; id: string | null }) {
  const site = SITES.find((s) => s.id === id);
  const { days, byDay, average, old, all } = period(stats, range, id);
  const today = byDay.get(stats.today);
  const now = stats.now.find((n) => n.site === id);
  const plays = stats.plays.filter((p) => p.site === id);
  const games = !site || site.game;
  const change = old ? Math.round((average / old - 1) * 100) : null;
  const split = (kind: string, name: (x: string | null) => string) => splitBars(stats, id, kind, name);
  const devices = new Map(splitTotals(stats, id, "device"));
  const colours = { "--band": site?.background ?? "var(--orange)", "--band-ink": site?.ink ?? "var(--orange-ink)" } as CSSProperties;

  return (
    <>
      <section className={styles.band} style={colours}>
        <h1>{site ? <a href={site.url} target="_blank" rel="noopener noreferrer">{site.name}</a> : "All sites"}</h1>
        <dl>
          <Figure name="on now" value={String(now?.people ?? 0)} note={now?.signed ? `${now.signed} signed in` : undefined} />
          <Figure name="today" value={String(today?.people ?? 0)} />
          <Figure name="visitors a day" value={rough(average)} note={change === null ? undefined : change === 0 ? "same as before" : `${change > 0 ? "▲" : "▼"} ${Math.abs(change)}%`} title={old === null ? undefined : `${rough(old)} a day in the ${range} days before`} />
          {games && <Figure name="played a game" value={percent(all.players, all.people)} />}
          {id === "dexo" && <Figure name="read the CV" value={percent(sum(plays.filter((p) => p.what === "open" && p.game === "cv"), (p) => p.people), all.people)} />}
          <Figure name="signed in" value={percent(all.signed, all.people)} />
          <Figure name="a visit" value={all.people ? time(all.seconds / all.people) : "-"} />
        </dl>
      </section>

      <div className={styles.panels}>
        <Panel title="Visitors" wide aside={games && <Key items={[["Played", "var(--played)"], ["Only looked", "var(--looked)"]]} />}>
          {stats.began ? <Visitors days={days} byDay={byDay} games={Boolean(games)} /> : <p className={styles.empty}>Nobody has been counted yet</p>}
        </Panel>

        {(!id || DAILIES[id]) && <Dailies stats={stats} days={days} site={id} />}
        <div className={styles.column}>
          {id === "dexo" && <Demos plays={plays} />}
          {id && DAILIES[id] && <Modes plays={plays} />}
          {id === "versus" && <VersusGames plays={plays} />}
          {id === "slate" && <SlateJourney plays={plays} />}
          {id === "dynastey" && <DynasteyJourney plays={plays} />}
          <Panel title="Where they came from"><Bars bars={split("source", (x) => x ?? "Straight there")} /></Panel>
          <Panel title="Devices"><Shares shares={DEVICES.map(([kind, name, colour]) => [name, devices.get(kind) ?? 0, colour])} /></Panel>
          {!id && <Accounts stats={stats} days={days} />}
          {id === "dynastey" && <Saves stats={stats} id={id} />}
        </div>
        <div className={styles.column}>
          {id === "dexo" && <Links plays={plays} />}
          {id === "versus" && <VersusWins plays={plays} />}
          {id === "slate" && <SlateEnds plays={plays} />}
          {id === "dynastey" && <DynasteyMeddling plays={plays} />}
          <Panel title="Countries"><Bars bars={split("country", COUNTRY)} /></Panel>
          <Hours stats={stats} id={id} />
          {id !== "dynastey" && <Saves stats={stats} id={id} />}
        </div>
        {!id && <Plans stats={stats} />}
      </div>
      <p className={styles.me}>Your own visits and account are left out.</p>
    </>
  );
}

function Figure({ name, value, note, title }: { name: string; value: string; note?: string; title?: string }) {
  return <div title={title}><dt>{name}</dt><dd>{value}</dd>{note && <dd className={styles.note}>{note}</dd>}</div>;
}

function Visitors({ days, byDay, games }: { days: string[]; byDay: Map<string, Day>; games: boolean }) {
  const columns = buckets(days).map((b) => {
    const some = b.days.map((d) => byDay.get(d)), of = (f: (d: Day) => number) => sum(some, (d) => (d ? f(d) : 0)) / some.length;
    const people = of((d) => d.people), players = of((d) => d.players), each = some.length > 1 ? " a day" : "";
    return {
      key: b.key, label: b.label, parts: games ? [players, people - players] : [people],
      tip: [b.name, `${rough(people)} ${people === 1 ? "visitor" : "visitors"}${each}`, ...(games ? [`${rough(players)} played`] : []), `${rough(of((d) => d.signed))} signed in`],
    };
  });
  return (
    <>
      <Columns columns={columns} title="Visitors each day" height={210} scale />
      <div className="sr-only">
        <table>
          <caption>Visitors</caption>
          <tbody>{columns.map((c) => <tr key={c.key}>{c.tip.map((t, i) => (i ? <td key={i}>{t}</td> : <th key={i} scope="row">{t}</th>))}</tr>)}</tbody>
        </table>
      </div>
    </>
  );
}

/** How many people arrived by each source, country, device or hour. The most first. */
function splitTotals(stats: Stats, id: string | null, kind: string) {
  const totals = new Map<string | null, number>();
  for (const s of stats.splits) if (s.kind === kind && (!id || s.site === id)) totals.set(s.name, (totals.get(s.name) ?? 0) + s.people);
  return [...totals].sort((a, b) => b[1] - a[1]);
}

function splitBars(stats: Stats, id: string | null, kind: string, name: (x: string | null) => string): Bar[] {
  const all = splitTotals(stats, id, kind), whole = sum(all, ([, n]) => n), rest = sum(all.slice(6), ([, n]) => n);
  return [...all.slice(0, 6).map(([x, n]) => ({ name: name(x), n })), ...(rest ? [{ name: "Others", n: rest }] : [])]
    .map(({ name, n }) => ({ name, parts: [n], value: percent(n, whole) }));
}

function Hours({ stats, id }: { stats: Stats; id: string | null }) {
  const hours = new Map(splitTotals(stats, id, "hour").map(([h, n]) => [Number(h), n])), whole = sum([...hours.values()], (n) => n);
  const clock = (h: number) => `${String(h).padStart(2, "0")}:00`;
  return (
    <Panel title="Time of day">
      <Columns
        title="When people arrive, by hour in the UK"
        height={120}
        columns={Array.from({ length: 24 }, (_, h) => ({ key: String(h), label: h % 6 === 0 ? clock(h) : undefined, parts: [hours.get(h) ?? 0], tip: [clock(h), percent(hours.get(h) ?? 0, whole)] }))}
      />
    </Panel>
  );
}

function Accounts({ stats, days }: { stats: Stats; days: string[] }) {
  const { total, active, days: joined } = stats.accounts, byDay = new Map(joined.map((d) => [d.day, d.n]));
  return (
    <Panel title="Accounts">
      <div className={styles.accounts}>
        <Figures items={[[total.toLocaleString("en-GB"), "in total"], [active.toLocaleString("en-GB"), "active in 2 weeks"], [sum(joined, (d) => d.n).toLocaleString("en-GB"), "new"]]} />
        <Columns title="New accounts" height={90} columns={buckets(days).map((b) => { const n = sum(b.days, (d) => byDay.get(d) ?? 0); return { key: b.key, label: b.label, parts: [n], tip: [b.name, many(n, "new account")] }; })} />
      </div>
    </Panel>
  );
}

function Saves({ stats, id }: { stats: Stats; id: string | null }) {
  const sites = stats.accounts.sites.filter((s) => !id || s.app === id);
  if (id && !sites.length) return null;
  return (
    <Panel title="Accounts with saves" aside={!id && <Key items={[["Active in 2 weeks", "var(--bone)"], ["Quiet", "color-mix(in srgb, var(--bone) 35%, transparent)"]]} />}>
      {id
        ? <Figures items={[[String(sites[0].total), "in total"], [String(sites[0].active), "active in 2 weeks"]]} />
        : <Bars bars={sites.map((s) => {
            const about = SITES.find((x) => x.id === s.app), colour = about ? mark(about) : "var(--played)";
            return { name: about?.name ?? s.app, parts: [s.active, s.total - s.active], value: `${s.active} of ${s.total}`, colours: [colour, `color-mix(in srgb, ${colour} 35%, transparent)`] };
          })} />}
    </Panel>
  );
}

const megabytes = (n: number) => `${(n / 1024 ** 2).toFixed(n < 1e7 ? 1 : 0)} MB`;

/** How close the free plans are to running out. Quiet until something is. */
function Plans({ stats }: { stats: Stats }) {
  const rows: [name: string, n: number, limit: number, say: (n: number) => string][] = [
    ["Database", stats.database, LIMITS.database, megabytes],
    ["Dynastey's share of it", stats.realms, LIMITS.realms, megabytes],
    ["Accounts used this month", stats.month, LIMITS.month, (n) => n.toLocaleString("en-GB")],
  ];
  return (
    <Panel title="Free plan limits" wide aside={<span className={styles.links}><a href={SUPABASE_USAGE} target="_blank" rel="noopener noreferrer">Supabase traffic</a><a href={CLOUDFLARE_USAGE} target="_blank" rel="noopener noreferrer">Versus online rooms</a></span>}>
      <ul className={styles.plans}>
        {rows.map(([name, n, limit, say]) => {
          const full = n / limit, level = full >= 0.9 ? "full" : full >= 0.7 ? "close" : undefined;
          return (
            <li key={name} data-level={level}>
              <span>{name}</span>
              <b>{say(n)} of {say(limit)}</b>
              <span className={styles.meter} aria-hidden="true"><i style={{ width: `${Math.min(100, full * 100)}%` }} /></span>
              {level && <strong>{level === "full" ? "Nearly full: time to upgrade" : "Getting close"}</strong>}
            </li>
          );
        })}
        {stats.peak && <li><span>Most people on at once</span><b>{stats.peak.people}, on {niceDay(stats.peak.day)}</b></li>}
      </ul>
    </Panel>
  );
}
