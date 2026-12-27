// Daily time accounting. Pure: no browser and no clock.
import { DAILY_LIMIT_MINUTES, DAY_RESET_HOUR, LIMIT_WARNING_MINUTES } from "./config.ts";

export const USAGE_KEY = "usage";
export const WEEKS_SHOWN = 8;
const LIMIT_MS = DAILY_LIMIT_MINUTES * 60_000;

export interface Usage {
  /** Milliseconds used per day. A day starts at DAY_RESET_HOUR, local time. */
  days: Record<string, number>;
  /** Time already counted, so that several tabs count once. */
  coveredUntil: number;
  warnedDay: string;
}

const pad = (n: number) => String(n).padStart(2, "0");
const format = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const dayStart = (now: number): Date => {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getHours() < DAY_RESET_HOUR ? 1 : 0), DAY_RESET_HOUR);
};
export const dayKey = (now: number): string => format(dayStart(now));
export const nextReset = (now: number): number => {
  const d = dayStart(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, DAY_RESET_HOUR).getTime();
};

/** Accepts whatever was stored and keeps only what makes sense. */
export const readUsage = (stored: unknown): Usage => {
  const s = (stored && typeof stored === "object" ? stored : {}) as Partial<Usage>;
  const days = Object.entries(s.days && typeof s.days === "object" ? s.days : {})
    .filter(([day, ms]) => /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(ms) && ms > 0);
  return {
    days: Object.fromEntries(days),
    coveredUntil: Number.isFinite(s.coveredUntil) ? s.coveredUntil! : 0,
    warnedDay: typeof s.warnedDay === "string" ? s.warnedDay : "",
  };
};

export const usedToday = (usage: Usage, now: number): number => usage.days[dayKey(now)] ?? 0;
export const remaining = (usage: Usage, now: number): number => Math.max(0, LIMIT_MS - usedToday(usage, now));
export const isBlocked = (usage: Usage, now: number): boolean => remaining(usage, now) === 0;

/** Adds the `elapsed` milliseconds of activity that end at `now`. */
export const addTime = (usage: Usage, elapsed: number, now: number): Usage => {
  if (!(elapsed > 0) || !Number.isFinite(elapsed)) return usage;
  // A mark in the future means the system clock went back: ignore it instead of not counting.
  const covered = usage.coveredUntil > now + 1000 ? 0 : usage.coveredUntil;
  let from = Math.max(now - elapsed, covered);
  const days = { ...usage.days };
  while (from < now) {
    const to = Math.min(now, nextReset(from));
    days[dayKey(from)] = (days[dayKey(from)] ?? 0) + to - from;
    from = to;
  }
  const oldest = weekStarts(now)[WEEKS_SHOWN - 1]!;
  for (const day of Object.keys(days)) if (day < oldest) delete days[day];
  return { ...usage, days, coveredUntil: Math.max(covered, now) };
};

export const shouldWarn = (usage: Usage, now: number): boolean =>
  usage.warnedDay !== dayKey(now) && !isBlocked(usage, now) && remaining(usage, now) <= LIMIT_WARNING_MINUTES * 60_000;
export const markWarned = (usage: Usage, now: number): Usage => ({ ...usage, warnedDay: dayKey(now) });

/** First day (Monday) of the current week and the previous ones. */
const weekStarts = (now: number): string[] => {
  const d = dayStart(now), monday = d.getDate() - ((d.getDay() + 6) % 7);
  return Array.from({ length: WEEKS_SHOWN }, (_, i) => format(new Date(d.getFullYear(), d.getMonth(), monday - 7 * i, 12)));
};

/** Total per week, current week first. */
export const weeklyTotals = (usage: Usage, now: number): { start: string; ms: number }[] => {
  const starts = weekStarts(now);
  return starts.map((start, i) => ({
    start,
    ms: Object.entries(usage.days).reduce((sum, [day, ms]) => (day >= start && (i === 0 || day < starts[i - 1]!) ? sum + ms : sum), 0),
  }));
};

export const formatDuration = (ms: number): string => {
  const minutes = Math.floor(ms / 60_000), h = Math.floor(minutes / 60);
  return h ? `${h} h ${minutes % 60} min` : `${minutes} min`;
};
