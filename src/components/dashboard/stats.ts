import { useCallback, useEffect, useState } from "react";

/** What the database's visit_stats sends back. `people` are people on a day, so somebody who returns tomorrow counts twice. */
export interface Stats {
  today: string;
  /** The first day anything was counted. */
  began: string | null;
  now: { site: string | null; people: number; signed: number }[];
  /** Twice as many days as asked for, to compare with. Here and in `now`, `site` is null for everything together. */
  days: Day[];
  plays: Play[];
  dailies: { day: string; site: string; game: string; people: number; finished: number }[];
  splits: { site: string; kind: "device" | "country" | "source" | "hour"; name: string | null; people: number }[];
  accounts: {
    total: number;
    active: number;
    days: { day: string; n: number }[];
    sites: { app: string; total: number; active: number }[];
  };
  peak: { day: string; people: number } | null;
  database: number;
  realms: number;
  month: number;
}
export interface Day { day: string; site: string | null; people: number; players: number; signed: number; seconds: number }
export interface Play { site: string; game: string; mode: string; what: string; result: string; n: number; people: number }

const DAY = 86400000;
export const plusDays = (day: string, n: number) => new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10);
export const between = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
export const niceDay = (day: string, weekday = false) =>
  new Date(day).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC", ...(weekday && { weekday: "short" }) });

/** The days on show: never from before anything was counted, but always a week or more. */
export function daysShown(stats: Stats, range: number): string[] {
  const age = stats.began ? between(stats.began, stats.today) + 1 : 0;
  const n = Math.min(range, Math.max(7, age));
  return Array.from({ length: n }, (_, i) => plusDays(stats.today, i - n + 1));
}

export const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "-");
export const sum = <T,>(all: T[], of: (x: T) => number) => all.reduce((total, x) => total + of(x), 0);
/** An average, with a decimal only while it's small. */
export const rough = (n: number) => (n < 10 ? String(Math.round(n * 10) / 10) : Math.round(n).toLocaleString("en-GB"));
export const many = (n: number, one: string, more = one + "s") => `${n.toLocaleString("en-GB")} ${n === 1 ? one : more}`;
export function time(seconds: number) {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.round(seconds / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m`;
}

export type Access = "checking" | "signed-out" | "wrong-account" | "in";
const REFRESH = 60_000;

/** Who's asking, and the numbers if it's Dexter. The database decides that, not this page. */
export function useStats(range: number) {
  const [access, setAccess] = useState<Access>("checking");
  const [who, setWho] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let off = () => {}, gone = false;
    import("../../account/dexo-account.js")
      .then((m) => {
        if (gone) return;
        off = m.onUser((user) => {
          setWho(user?.id ?? null);
          if (!user) { setAccess("signed-out"); setStats(null); }
        });
      })
      .catch(() => setFailed(true));
    return () => { gone = true; off(); };
  }, []);

  const load = useCallback(async (still: () => boolean) => {
    try {
      const { rpc } = await import("../../account/dexo-account.js");
      const got = await rpc<Stats>("visit_stats", { days: range });
      if (!still()) return;
      setStats(got); setAccess("in"); setFailed(false);
    } catch (e) {
      if (!still()) return;
      if ((e as { code?: string }).code === "42501") { setAccess("wrong-account"); setStats(null); }
      else setFailed(true);
    }
  }, [range]);

  useEffect(() => {
    if (!who) return;
    let on = true;
    const again = () => { if (!document.hidden) void load(() => on); };
    again();
    const timer = setInterval(again, REFRESH);
    document.addEventListener("visibilitychange", again);
    return () => { on = false; clearInterval(timer); document.removeEventListener("visibilitychange", again); };
  }, [who, load]);

  return { access, stats, failed };
}

/** One column's worth of days: a day each, or a week each once there are too many to see. */
export function buckets(days: string[]): { key: string; name: string; label?: string; days: string[] }[] {
  const size = days.length > 100 ? 7 : 1, out = [];
  for (let end = days.length; end > 0; end -= size) {
    const some = days.slice(Math.max(0, end - size), end);
    out.unshift({ key: some[0], name: some.length > 1 ? `${niceDay(some[0])} to ${niceDay(some[some.length - 1])}` : niceDay(some[0], true), days: some });
  }
  // About five labels, counted back from today.
  const every = Math.max(1, Math.ceil(out.length / 5.5));
  return out.map((b, i) => ({ ...b, label: out.length < 8 || (out.length - 1 - i) % every === 0 ? niceDay(b.key) : undefined }));
}
