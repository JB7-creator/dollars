// ============================================================================
// UNIT TESTS — lib/dates (the calendar math every KPI depends on).
// Run: npm test   (node --import tsx --test tests/*.test.ts)
// These guard the fixes for defects D4/D5/D7: local-day keys, calendar weeks,
// streaks that skip today-in-progress, and window boundaries.
// ============================================================================
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  dateKey, fromKey, addDaysKey, daysBetween, calendarWeek, streakFrom, keyRange, windowStart,
} from "../lib/dates";

test("dateKey uses LOCAL time, not UTC (defect D5)", () => {
  // 2026-01-01 00:30 in Nairobi (UTC+3) is still 2025-12-31 in UTC.
  // A local-day key must say 2026-01-01.
  const d = new Date(2026, 0, 1, 0, 30, 0);
  assert.equal(dateKey(d), "2026-01-01");
});

test("dateKey round-trips through fromKey", () => {
  for (const key of ["2026-01-01", "2026-12-26", "2025-02-28"]) {
    assert.equal(dateKey(fromKey(key)), key);
  }
});

test("addDaysKey crosses month and year boundaries", () => {
  assert.equal(addDaysKey("2026-01-31", 1), "2026-02-01");
  assert.equal(addDaysKey("2026-12-31", 1), "2027-01-01");
  assert.equal(addDaysKey("2026-03-01", -1), "2026-02-28");
  assert.equal(addDaysKey("2024-03-01", -1), "2024-02-29"); // leap year
});

test("daysBetween is signed and exact", () => {
  assert.equal(daysBetween("2026-12-01", "2026-12-26"), 25);
  assert.equal(daysBetween("2026-12-26", "2026-12-01"), -25);
  assert.equal(daysBetween("2026-12-26", "2026-12-26"), 0);
});

test("calendarWeek is Monday-based and always returns 7 days (defect D4/D7)", () => {
  // 2026-12-26 is a Saturday.
  const { start, end } = calendarWeek("2026-12-26");
  assert.equal(start, "2026-12-21"); // Monday
  assert.equal(end, "2026-12-27");   // Sunday
  assert.equal(keyRange(start, end).length, 7);

  // Sunday belongs to the week that started the previous Monday.
  const sunday = calendarWeek("2026-12-27");
  assert.equal(sunday.start, "2026-12-21");

  // Monday starts a fresh week.
  const monday = calendarWeek("2026-12-28");
  assert.equal(monday.start, "2026-12-28");
  assert.equal(monday.end, "2027-01-03");
});

test("calendarWeek does not skip gaps like the old slice(-7) did", () => {
  // The old code took the last 7 RECORDED rows; a user logging 1 day/week got a
  // 7-calendar-week "week". Calendar weeks are fixed regardless of logging.
  const { start, end } = calendarWeek("2026-12-22"); // a Tuesday
  assert.deepEqual(keyRange(start, end), [
    "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24",
    "2026-12-25", "2026-12-26", "2026-12-27",
  ]);
});

test("streakFrom counts consecutive qualifying days ending today or yesterday", () => {
  const now = new Date(2026, 11, 26, 15, 0, 0); // Sat 2026-12-26 local
  const q = new Set(["2026-12-25", "2026-12-24", "2026-12-23"]);
  assert.equal(streakFrom(q, now), 3); // today not logged yet → chain from yesterday

  // Today qualifying extends the streak.
  q.add("2026-12-26");
  assert.equal(streakFrom(q, now), 4);

  // A gap breaks the chain — the old UTC code could bridge timezones wrongly.
  q.add("2026-12-21");
  assert.equal(streakFrom(q, now), 4);

  // Empty set → zero.
  assert.equal(streakFrom(new Set(), now), 0);
});

test("windowStart produces an inclusive N-day window", () => {
  const now = new Date(2026, 11, 26, 15, 0, 0);
  assert.equal(windowStart(7, now), "2026-12-20");
  assert.equal(windowStart(1, now), "2026-12-26");
  assert.equal(windowStart(30, now), "2026-11-27");
});
