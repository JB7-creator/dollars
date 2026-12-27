// ============================================================================
// AVAILABILITY ENGINE — deterministic, unit-tested (brief §7).
// ============================================================================
// The planner's foundation: given recurring weekly commitments (class
// timetable, work, rest) and one-off calendar events, compute the FREE windows
// of a week. LLMs never do this math — they narrate around its output.
// All times are local "HH:MM"; days are Monday-based date keys from lib/dates.
// ============================================================================

export type Commitment = {
  weekday: number;      // 0=Sunday..6=Saturday (matches availability table)
  start_time: string;   // "HH:MM"
  end_time: string;     // "HH:MM"
  kind: string;         // class | work | commitment | rest | exam
  title?: string;
};

export type DayEvent = {
  d: string;            // YYYY-MM-DD
  start_time: string | null; // null = all-day (blocks the whole day window)
  end_time: string | null;
  title?: string;
};

export type FreeWindow = { start: string; end: string; minutes: number };

/** Default plannable day window: 06:00–23:00 local. */
export const DAY_WINDOW = { start: "06:00", end: "23:00" };
export const MIN_BLOCK_MINUTES = 30;

export function toMinutes(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) throw new Error(`invalid time "${hhmm}"`);
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 24 || min > 59) throw new Error(`invalid time "${hhmm}"`);
  return h * 60 + min;
}

export function toHHMM(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Merge overlapping/adjacent minute intervals. */
function merge(intervals: Array<[number, number]>): Array<[number, number]> {
  if (!intervals.length) return [];
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const out: Array<[number, number]> = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const last = out[out.length - 1];
    if (sorted[i][0] <= last[1]) last[1] = Math.max(last[1], sorted[i][1]);
    else out.push(sorted[i]);
  }
  return out;
}

/**
 * Free windows for ONE day: the day window minus recurring commitments for
 * that weekday minus that date's events. All-day events kill the whole day.
 */
export function dayFreeWindows(
  weekday: number,
  dateKey: string,
  commitments: Commitment[],
  events: DayEvent[],
  opts?: { dayStart?: string; dayEnd?: string; minBlock?: number },
): FreeWindow[] {
  const dayStart = toMinutes(opts?.dayStart ?? DAY_WINDOW.start);
  const dayEnd = toMinutes(opts?.dayEnd ?? DAY_WINDOW.end);
  const minBlock = opts?.minBlock ?? MIN_BLOCK_MINUTES;

  const busy: Array<[number, number]> = [];
  for (const c of commitments) {
    if (c.weekday !== weekday) continue;
    const s = toMinutes(c.start_time);
    const e = toMinutes(c.end_time);
    if (e > s) busy.push([Math.max(s, dayStart), Math.min(e, dayEnd)]);
  }
  for (const ev of events) {
    if (ev.d !== dateKey) continue;
    if (ev.start_time === null || ev.end_time === null) {
      busy.push([dayStart, dayEnd]); // all-day
      continue;
    }
    const s = toMinutes(ev.start_time);
    const e = toMinutes(ev.end_time);
    if (e > s) busy.push([Math.max(s, dayStart), Math.min(e, dayEnd)]);
  }

  const merged = merge(busy);
  const free: FreeWindow[] = [];
  let cursor = dayStart;
  for (const [s, e] of merged) {
    if (s - cursor >= minBlock) {
      free.push({ start: toHHMM(cursor), end: toHHMM(s), minutes: s - cursor });
    }
    cursor = Math.max(cursor, e);
  }
  if (dayEnd - cursor >= minBlock) {
    free.push({ start: toHHMM(cursor), end: toHHMM(dayEnd), minutes: dayEnd - cursor });
  }
  return free;
}

/**
 * The whole week (Monday..Sunday containing `weekStartKey`): one entry per
 * day with its free windows and the total plannable minutes.
 */
export function weekAvailability(
  weekStartKey: string,
  commitments: Commitment[],
  events: DayEvent[],
  opts?: { dayStart?: string; dayEnd?: string; minBlock?: number },
): Array<{ d: string; weekday: number; windows: FreeWindow[]; freeMinutes: number }> {
  // lib/dates calendarWeek is Monday-based; day keys run Mon..Sun.
  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(Number(weekStartKey.slice(0, 4)), Number(weekStartKey.slice(5, 7)) - 1, Number(weekStartKey.slice(8, 10)));
    d.setDate(d.getDate() + i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    days.push(`${y}-${m}-${day}`);
  }
  return days.map((d) => {
    const date = new Date(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
    const weekday = date.getDay(); // 0=Sun..6=Sat
    const windows = dayFreeWindows(weekday, d, commitments, events, opts);
    return { d, weekday, windows, freeMinutes: windows.reduce((s, w) => s + w.minutes, 0) };
  });
}
