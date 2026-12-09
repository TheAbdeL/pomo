/* The rules of the Pomodoro technique, and nothing else.
   No buttons, no HTML: every function takes a state and returns a NEW state.
   That is why tests/timer.test.js can check them without a browser. */

const MINUTE = 60 * 1000; // JavaScript measures time in milliseconds

const DEFAULT_SETTINGS = { focus: 25, short: 5, long: 15, every: 4, auto: false, sound: true };

const Timer = {
  /* A fresh, stopped session.
     left  = milliseconds remaining while stopped
     endAt = the clock time when it will ring while running
     total = full length of this session
     round = focus sessions finished since the last long break */
  create(mode, settings, round = 0) {
    const length = settings[mode] * MINUTE;
    return { mode, round, running: false, left: length, total: length, endAt: 0 };
  },

  /* We never count "minus one second". We compare the clock with endAt,
     so the time stays right even if the browser slows the page down. */
  remaining(state, now) {
    return state.running ? Math.max(0, state.endAt - now) : state.left;
  },

  start(state, now) {
    return state.running ? state : { ...state, running: true, endAt: now + state.left };
  },

  pause(state, now) {
    return state.running ? { ...state, running: false, left: Timer.remaining(state, now) } : state;
  },

  /* Turning the dial: 1 to 60 minutes. */
  setRemaining(state, ms, now) {
    const left = Math.min(60 * MINUTE, Math.max(MINUTE, ms));
    const total = state.total - Timer.remaining(state, now) + left;
    return { ...state, left, total, endAt: now + left };
  },

  /* What comes next. Only a finished focus session adds to the round;
     a skipped one does not. */
  next(state, settings, finished) {
    if (state.mode === "focus") {
      const round = state.round + (finished ? 1 : 0);
      const mode = finished && round >= settings.every ? "long" : "short";
      return Timer.create(mode, settings, round);
    }
    return Timer.create("focus", settings, state.mode === "long" ? 0 : state.round);
  },

  /* 61000 -> "01:01". Round up, so a new 25 minute session shows 25:00, not 24:59. */
  format(ms) {
    const seconds = Math.ceil(ms / 1000);
    const pad = (n) => String(n).padStart(2, "0");
    return pad(Math.floor(seconds / 60)) + ":" + pad(seconds % 60);
  },

  /* Local date as "2026-12-09", used as the key for each day's history. */
  dayKey(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  },
};

/* Lets Node.js load this file for the tests. Browsers skip it. */
if (typeof module !== "undefined") module.exports = { Timer, DEFAULT_SETTINGS, MINUTE };
