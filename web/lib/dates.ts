// ============================================================================
// DATE UTILITIES — the single source of date truth for the whole app.
// ============================================================================
// The old code mixed UTC (toISOString) and rolling windows everywhere:
//   * a log at 00:30 local (UTC+3) landed on YESTERDAY's row (store.ts:173)
//   * "this week" meant "the last 7 rows that happen to exist" (store.ts:504)
//   * streak keys were UTC while the Python twin used local dates
// Everything here is LOCAL-time, pure, and unit-testable. No Date.now() calls
// inside pure functions — callers pass `now` explicitly.
// ============================================================================

/** Local-time YYYY-MM-DD key for a Date (never UTC). */
export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Today's local date key. The ONLY place Date.now()/new Date() is used. */
export function todayKey(now: Date = new Date()): string {
  return dateKey(now);
}

/** Parse a YYYY-MM-DD key into a local-time Date at midnight. */
export function fromKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

/** Add N days to a date key, returning a new key. */
export function addDaysKey(key: string, days: number): string {
  const d = fromKey(key);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}

/** Whole-day difference b - a in days (both YYYY-MM-DD, local). */
export function daysBetween(a: string, b: string): number {
  const ms = fromKey(b).getTime() - fromKey(a).getTime();
  return Math.round(ms / 86_400_000);
}

/**
 * The calendar week containing `key`, as [mondayKey .. sundayKey].
 * Weeks are Monday-based (ISO 8601). This replaces `daily.slice(-7)` and
 * `Date.now() - days*86400000` window math — see defect D4/D5/D7.
 */
export function calendarWeek(key: string): { start: string; end: string } {
  const d = fromKey(key);
  const dow = d.getDay(); // 0=Sun..6=Sat
  const backToMonday = dow === 0 ? 6 : dow - 1;
  const start = addDaysKey(key, -backToMonday);
  return { start, end: addDaysKey(start, 6) };
}

/**
 * Consecutive-day streak of keys that satisfy `counts`, ending today or
 * yesterday (today not counting yet never breaks the chain). Pure: the caller
 * supplies the set of qualifying keys and `now`.
 */
export function streakFrom(qualifying: Set<string>, now: Date = new Date()): number {
  let key = todayKey(now);
  if (!qualifying.has(key)) key = addDaysKey(key, -1); // today in progress
  let streak = 0;
  while (qualifying.has(key)) {
    streak += 1;
    key = addDaysKey(key, -1);
  }
  return streak;
}

/** Inclusive list of date keys from `start` to `end`. */
export function keyRange(start: string, end: string): string[] {
  const out: string[] = [];
  let k = start;
  while (k <= end) {
    out.push(k);
    k = addDaysKey(k, 1);
  }
  return out;
}

/** Start of the N-day window ending today (inclusive), as a key. */
export function windowStart(days: number, now: Date = new Date()): string {
  return addDaysKey(todayKey(now), -(days - 1));
}
