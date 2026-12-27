// ============================================================================
// UNIT TESTS — the availability engine (Stage 3 foundation, brief §7).
// ============================================================================
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  toMinutes, toHHMM, dayFreeWindows, weekAvailability, type Commitment, type DayEvent,
} from "../lib/planning/availability";

test("time conversion round-trips", () => {
  assert.equal(toMinutes("06:00"), 360);
  assert.equal(toMinutes("23:30"), 1410);
  assert.equal(toHHMM(360), "06:00");
  assert.equal(toHHMM(1410), "23:30");
  assert.throws(() => toMinutes("25:00"));
  assert.throws(() => toMinutes("garbage"));
});

const CLASS_9_12: Commitment = { weekday: 1, start_time: "09:00", end_time: "12:00", kind: "class", title: "SCO 206" };

test("a free day yields the full day window", () => {
  const free = dayFreeWindows(1, "2026-12-28", [], []);
  assert.equal(free.length, 1);
  assert.equal(free[0].start, "06:00");
  assert.equal(free[0].end, "23:00");
  assert.equal(free[0].minutes, 1020);
});

test("a class commitment splits the day and drops the busy window", () => {
  const free = dayFreeWindows(1, "2026-12-28", [CLASS_9_12], []);
  assert.deepEqual(free.map((w) => `${w.start}-${w.end}`), ["06:00-09:00", "12:00-23:00"]);
  // 180 min morning + 660 min evening
  assert.equal(free.reduce((s, w) => s + w.minutes, 0), 840);
});

test("an all-day event kills the whole day (brief: exams/appointments)", () => {
  const ev: DayEvent = { d: "2026-12-28", start_time: null, end_time: null, title: "Exam" };
  const free = dayFreeWindows(1, "2026-12-28", [], [ev]);
  assert.deepEqual(free, []);
});

test("overlapping commitments merge instead of double-counting", () => {
  const a: Commitment = { weekday: 1, start_time: "09:00", end_time: "11:00", kind: "class" };
  const b: Commitment = { weekday: 1, start_time: "10:00", end_time: "12:30", kind: "class" };
  const free = dayFreeWindows(1, "2026-12-28", [a, b], []);
  assert.deepEqual(free.map((w) => `${w.start}-${w.end}`), ["06:00-09:00", "12:30-23:00"]);
});

test("fragments below the minimum block are dropped (unusable slivers)", () => {
  const a: Commitment = { weekday: 1, start_time: "09:00", end_time: "09:20", kind: "commitment" };
  const b: Commitment = { weekday: 1, start_time: "09:50", end_time: "10:10", kind: "commitment" };
  const free = dayFreeWindows(1, "2026-12-28", [a, b], []);
  // 06:00-09:00 (180m) kept; 09:20-09:50 (30m) kept (== min); 10:10-23:00 kept
  assert.deepEqual(free.map((w) => `${w.start}-${w.end}`), ["06:00-09:00", "09:20-09:50", "10:10-23:00"]);
  const c: Commitment = { weekday: 1, start_time: "12:00", end_time: "12:15", kind: "commitment" };
  const free2 = dayFreeWindows(1, "2026-12-28", [a, c], [], { minBlock: 60 });
  // with a 60-min minimum, the 09:20-09:50-style slivers vanish
  assert.ok(free2.every((w) => w.minutes >= 60));
});

test("events only affect their own date; commitments repeat weekly", () => {
  const ev: DayEvent = { d: "2026-12-29", start_time: "14:00", end_time: "16:00", title: "Dentist" };
  const mon = dayFreeWindows(1, "2026-12-28", [CLASS_9_12], [ev]);
  const tue = dayFreeWindows(2, "2026-12-29", [], [ev]);
  assert.ok(mon.every((w) => w.end <= "09:00" || w.start >= "12:00"));
  assert.deepEqual(tue.map((w) => `${w.start}-${w.end}`), ["06:00-14:00", "16:00-23:00"]);
});

test("weekAvailability returns 7 Monday-aligned days with correct weekday numbers", () => {
  // 2026-12-28 is a Monday.
  const week = weekAvailability("2026-12-28", [CLASS_9_12], []);
  assert.equal(week.length, 7);
  assert.equal(week[0].d, "2026-12-28");
  assert.equal(week[0].weekday, 1); // Monday
  assert.equal(week[6].d, "2027-01-03");
  assert.equal(week[6].weekday, 0); // Sunday
  // Monday lost 180 minutes to class; other days are full (1020).
  assert.equal(week[0].freeMinutes, 840);
  assert.equal(week[1].freeMinutes, 1020);
  // The class commitment lands ONLY on Mondays (weekday 1).
  assert.equal(week[2].freeMinutes, 1020);
});

test("rest commitments subtract from plannable time", () => {
  const sleep: Commitment = { weekday: 1, start_time: "06:00", end_time: "08:00", kind: "rest", title: "Morning routine" };
  const week = weekAvailability("2026-12-28", [sleep], []);
  assert.equal(week[0].freeMinutes, 1020 - 120);
});
