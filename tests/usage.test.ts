import assert from "node:assert/strict";
import { test } from "node:test";
import { addTime, dayKey, formatDuration, isBlocked, markWarned, nextReset, readUsage, remaining, shouldWarn, usedToday, weeklyTotals } from "../src/usage.ts";
const MIN = 60_000, HOUR = 60 * MIN;
const at = (h: number, m = 0, s = 0, day = 15) => new Date(2027, 2, day, h, m, s).getTime();
const empty = readUsage(undefined);

test("LIM-01 CA4: several tabs at once count once", () => {
  let u = empty;
  for (let t = 15; t <= 600; t += 15) {
    u = addTime(u, 15_000, at(10, 0, t));
    u = addTime(u, 15_000, at(10, 0, t) + 4000);
  }
  // Ten minutes, plus the four seconds the second tab outlives the first.
  assert.equal(usedToday(u, at(11)), 10 * MIN + 4000);
});

test("LIM-01 CA7: a gap between reports is not counted", () => {
  const u = addTime(addTime(empty, 15_000, at(10)), 15_000, at(12));
  assert.equal(usedToday(u, at(12)), 30_000);
});

test("counting goes on after the system clock goes back", () => {
  const u = addTime(addTime(empty, 15_000, at(12)), 15_000, at(10));
  assert.equal(usedToday(u, at(12)), 30_000);
});

test("LIM-01 CA6: stored data survives a round trip and broken data does not throw", () => {
  const u = addTime(empty, MIN, at(10));
  assert.deepEqual(readUsage(JSON.parse(JSON.stringify(u))), u);
  for (const bad of [null, 3, "x", { days: 5 }, { days: { x: 1, "2027-03-15": "a" }, coveredUntil: "z" }]) assert.deepEqual(readUsage(bad), empty);
  for (const bad of [NaN, -5, Infinity]) assert.equal(addTime(empty, bad, at(10)), empty);
});

test("LIM-02: warns with 10 minutes left, once per day", () => {
  assert.equal(shouldWarn(addTime(empty, 110 * MIN - 1, at(12)), at(12)), false);
  const u = addTime(empty, 110 * MIN, at(12));
  assert.equal(shouldWarn(u, at(12)), true);
  assert.equal(shouldWarn(markWarned(u, at(12)), at(12, 1)), false);
});

test("LIM-03 CA1: blocks at exactly 120 minutes", () => {
  assert.equal(isBlocked(addTime(empty, 2 * HOUR - 1, at(12)), at(12)), false);
  const u = addTime(empty, 2 * HOUR, at(12));
  assert.equal(isBlocked(u, at(12)), true);
  assert.equal(remaining(u, at(12)), 0);
  assert.equal(shouldWarn(u, at(12)), false);
});

test("LIM-04: the day changes at 4:00", () => {
  assert.equal(dayKey(at(3, 59, 59)), "2027-03-14");
  assert.equal(dayKey(at(4)), "2027-03-15");
  assert.equal(nextReset(at(3, 59)), at(4));
  assert.equal(nextReset(at(4)), at(4, 0, 0, 16));
  const u = addTime(empty, 2 * HOUR, at(3));
  assert.equal(isBlocked(u, at(3, 59, 59)), true);
  assert.equal(isBlocked(u, at(4)), false);
});

test("LIM-04 CA1: use across 4:00 is split between both days", () => {
  const u = addTime(empty, 30 * MIN, at(4, 10));
  assert.deepEqual(u.days, { "2027-03-14": 20 * MIN, "2027-03-15": 10 * MIN });
});

test("LIM-05 CA1: weekly totals start on Monday, cover 8 weeks and drop older days", () => {
  // 2027-03-15 is a Monday.
  const old = readUsage({ days: { "2027-03-14": HOUR, "2027-03-08": HOUR, "2027-01-25": HOUR, "2027-01-24": HOUR } });
  const u = addTime(old, MIN, at(10));
  const weeks = weeklyTotals(u, at(10));
  assert.equal(weeks.length, 8);
  assert.deepEqual(weeks[0], { start: "2027-03-15", ms: MIN });
  assert.deepEqual(weeks[1], { start: "2027-03-08", ms: 2 * HOUR });
  assert.deepEqual(weeks[7], { start: "2027-01-25", ms: HOUR });
  assert.equal(u.days["2027-01-24"], undefined);
});

test("durations are readable", () => {
  assert.equal(formatDuration(59 * MIN + 59_000), "59 min");
  assert.equal(formatDuration(125 * MIN), "2 h 5 min");
});
