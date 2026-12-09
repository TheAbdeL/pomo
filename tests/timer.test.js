// Run with: node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const { Timer, DEFAULT_SETTINGS: S, MINUTE } = require("../js/timer.js");

test("a new focus session is 25 minutes and stopped", () => {
  const s = Timer.create("focus", S);
  assert.equal(Timer.format(Timer.remaining(s, 0)), "25:00");
  assert.equal(s.running, false);
});

test("time follows the clock, and pause keeps it", () => {
  let s = Timer.start(Timer.create("focus", S), 1000);
  assert.equal(Timer.format(Timer.remaining(s, 1000 + 61000)), "23:59");
  s = Timer.pause(s, 1000 + 61000);
  assert.equal(Timer.format(Timer.remaining(s, 9e9)), "23:59");
  s = Timer.start(s, 9e9);
  assert.equal(Timer.format(Timer.remaining(s, 9e9 + 1000)), "23:58");
});

test("time never goes below zero, even after the computer slept", () => {
  const s = Timer.start(Timer.create("short", S), 0);
  assert.equal(Timer.remaining(s, 100 * MINUTE), 0);
});

test("the fourth focus session leads to a long break, then a new round", () => {
  let s = Timer.create("focus", S);
  const modes = [];
  for (let i = 0; i < 9; i++) { modes.push(s.mode); s = Timer.next(s, S, true); }
  assert.deepEqual(modes, ["focus", "short", "focus", "short", "focus", "short", "focus", "long", "focus"]);
  assert.equal(Timer.next(Timer.create("long", S, 4), S, true).round, 0);
});

test("a skipped focus session does not count", () => {
  const s = Timer.next(Timer.create("focus", S, 3), S, false);
  assert.equal(s.mode, "short");
  assert.equal(s.round, 3);
});

test("the dial stays between 1 and 60 minutes", () => {
  const s = Timer.create("focus", S);
  assert.equal(Timer.setRemaining(s, -5, 0).left, MINUTE);
  assert.equal(Timer.setRemaining(s, 99 * MINUTE, 0).left, 60 * MINUTE);
});

test("turning the dial mid-session keeps the time already worked", () => {
  const s = Timer.start(Timer.create("focus", S), 0);
  const turned = Timer.setRemaining(s, 10 * MINUTE, 5 * MINUTE);
  assert.equal(turned.total, 15 * MINUTE);
});

test("dayKey uses the local date", () => {
  assert.equal(Timer.dayKey(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
});
