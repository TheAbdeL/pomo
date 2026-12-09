/* Connects the rules in timer.js to the page.
   The loop is always the same: event -> change `state` or `data` -> save() -> render(). */
{
  const $ = (selector) => document.querySelector(selector);
  const STORAGE_KEY = "tomato-timer";
  const MODE_NAMES = { focus: "Focus", short: "Short break", long: "Long break" };

  /* ---------- 1. Data, saved in the browser ---------- */
  let data = { settings: { ...DEFAULT_SETTINGS }, tasks: [], currentTask: null, log: {}, timer: null };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved) data = { ...data, ...saved, settings: { ...DEFAULT_SETTINGS, ...saved.settings } };
  } catch { /* storage blocked or damaged: start fresh */ }

  let state = data.timer || Timer.create("focus", data.settings);

  function save() {
    data.timer = state;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* the app still works, unsaved */ }
  }

  /* ---------- 2. Drawing the tomato ---------- */
  const CENTER = 280, RADIUS = 258, DEGREES_PER_MINUTE = 6; // 60 minutes = one full turn

  /* The dial is a ring seen from the front. A mark at `angle` sits at
     sin(angle) across and looks cos(angle) as wide, like a label on a jar. */
  function drawDial(minutesLeft) {
    let marks = "";
    for (let m = Math.ceil(minutesLeft - 14.5); m <= minutesLeft + 14.5; m++) {
      const angle = (m - minutesLeft) * DEGREES_PER_MINUTE * Math.PI / 180;
      const x = CENTER + RADIUS * Math.sin(angle);
      const squash = Math.cos(angle);
      const y = 200 + 14 * squash * squash;
      const minute = ((m % 60) + 60) % 60;
      const big = minute % 5 === 0;
      marks += `<line x1="${x}" x2="${x}" y1="${y + 74 - (big ? 22 : 13)}" y2="${y + 74}" stroke-opacity="${squash}"/>`;
      if (big) marks += `<text transform="translate(${x} ${y + 42}) scale(${squash} 1)">${minute}</text>`;
    }
    $("#dial").innerHTML = marks;
  }

  /* Each character gets a fixed place so the numbers don't wobble. */
  const DIGIT_X = [164, 223, 280, 337, 396];
  function drawDigits(text) {
    $("#digits").innerHTML = [...text].map((c, i) => `<text x="${DIGIT_X[i]}" y="${c === ":" ? 400 : 408}">${c}</text>`).join("");
  }

  function renderTime() {
    const left = Timer.remaining(state, Date.now());
    const text = Timer.format(left);
    drawDial(left / MINUTE);
    drawDigits(text);
    document.title = state.running ? `${text} ${MODE_NAMES[state.mode]}` : "Tomato Timer";
    const winder = $("#winder");
    winder.setAttribute("aria-valuenow", Math.ceil(left / MINUTE));
    winder.setAttribute("aria-valuetext", `${text} left`);
  }

  /* ---------- 3. Drawing everything else ---------- */
  const miniTomato = (extra = "") => `<svg class="mini ${extra}" viewBox="0 0 34 32"><path class="fruit" d="M17 8C22 4 32 7 32 17C32 26 25 30 17 30C9 30 2 26 2 17C2 7 12 4 17 8Z"/><path class="leaf" d="M17 9L9 6L15 5L17 1L19 5L25 6Z"/></svg>`;
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

  function statusText() {
    const task = data.tasks.find((t) => t.id === data.currentTask);
    const { every } = data.settings;
    if (state.mode === "focus") {
      const where = `Session ${Math.min(state.round + 1, every)} of ${every} before a long break.`;
      return task ? `${task.name}. ${where}` : where;
    }
    return state.mode === "short" ? "Stand up, look far away, drink some water." : "Take a real rest. You finished a full round.";
  }

  function renderTasks() {
    const list = $("#tasks");
    list.replaceChildren(...data.tasks.map((task) => {
      const li = document.createElement("li");
      li.className = `${task.done ? "done" : ""} ${task.id === data.currentTask ? "current" : ""}`;
      li.dataset.id = task.id;
      li.innerHTML = `<input type="checkbox"><button class="name"></button><span class="count"></span><button class="remove">×</button>`;
      const [check, name, count, remove] = li.children;
      // textContent, never innerHTML, for anything the user typed: it can't turn into code.
      name.textContent = task.name;
      name.setAttribute("aria-pressed", task.id === data.currentTask);
      check.checked = task.done;
      check.setAttribute("aria-label", `Done: ${task.name}`);
      remove.setAttribute("aria-label", `Delete ${task.name}`);
      if (task.count) {
        count.innerHTML = miniTomato() + task.count;
        count.setAttribute("aria-label", plural(task.count, "session"));
      }
      return li;
    }));
    $("#tasks-empty").hidden = data.tasks.length > 0;
  }

  function renderHistory() {
    const today = data.log[Timer.dayKey(new Date())] || [];
    const minutes = today.reduce((sum, m) => sum + m, 0);
    const time = minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
    $("#today-text").textContent = today.length
      ? `${plural(today.length, "session")}, ${time} of focus.`
      : "No finished sessions yet. Each one puts a tomato here.";
    const places = Math.max(data.settings.every, today.length);
    $("#harvest").innerHTML = Array.from({ length: places }, (_, i) => miniTomato(i < today.length ? "" : "empty")).join("");

    const days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return { date, count: (data.log[Timer.dayKey(date)] || []).length };
    });
    const most = Math.max(4, ...days.map((d) => d.count));
    $("#week").innerHTML = days.map(({ date, count }, i) => `
      <li class="${i === 6 ? "today" : ""}">
      <span class="track"><span>${count || ""}</span><span class="fill" style="height:${count / most * 84}px"></span></span>
      <span>${date.toLocaleDateString("en", { weekday: "short" })}</span></li>`).join("");
  }

  function render() {
    document.body.dataset.mode = state.mode;
    document.querySelectorAll(".modes button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === state.mode));
    $("#toggle").textContent = state.running ? "Pause" : state.left < state.total ? "Resume" : "Start";
    $("#status").textContent = statusText();
    renderTime();
    renderTasks();
    renderHistory();
  }

  /* Every change goes through here, so nothing is ever drawn but not saved. */
  function update(newState = state) {
    state = newState;
    save();
    render();
  }

  /* ---------- 4. Sound, made in code: no audio file needed ---------- */
  let audio;
  function unlockAudio() { // browsers only allow sound after a click or key press
    try { audio ||= new AudioContext(); audio.resume(); } catch { /* no sound on this device */ }
  }
  function ringBell() {
    if (!audio || !data.settings.sound) return;
    for (let i = 0; i < 22; i++) { // a wind-up timer is a hammer hitting a bell very fast
      const at = audio.currentTime + i * 0.055;
      const tone = audio.createOscillator(), volume = audio.createGain();
      tone.type = "triangle";
      tone.frequency.value = i % 2 ? 2150 : 1900;
      volume.gain.setValueAtTime(0.22, at);
      volume.gain.exponentialRampToValueAtTime(0.001, at + 0.16);
      tone.connect(volume).connect(audio.destination);
      tone.start(at);
      tone.stop(at + 0.17);
    }
  }

  /* ---------- 5. The heartbeat ---------- */
  function finish() {
    const finished = state;
    if (finished.mode === "focus") {
      const day = Timer.dayKey(new Date(finished.endAt));
      (data.log[day] ||= []).push(Math.round(finished.total / MINUTE));
      const task = data.tasks.find((t) => t.id === data.currentTask);
      if (task) task.count++;
    }
    let next = Timer.next(finished, data.settings, true);
    if (data.settings.auto) next = Timer.start(next, Date.now());
    update(next);
    ringBell();
    $("#timer").classList.add("ringing");
    setTimeout(() => $("#timer").classList.remove("ringing"), 900);
  }

  let shownDay = Timer.dayKey(new Date());
  function tick() {
    if (state.running) Timer.remaining(state, Date.now()) === 0 ? finish() : renderTime();
    const day = Timer.dayKey(new Date());
    if (day !== shownDay) { shownDay = day; renderHistory(); } // midnight passed
  }

  /* Browsers slow down setInterval in hidden tabs, up to once a minute.
     A Web Worker is a separate thread that is not slowed, so the bell rings on time. */
  try {
    const code = "setInterval(() => postMessage(0), 250)";
    new Worker(URL.createObjectURL(new Blob([code], { type: "text/javascript" }))).onmessage = tick;
  } catch { /* the line below is enough on its own */ }
  setInterval(tick, 1000);

  /* ---------- 6. Buttons ---------- */
  const now = () => Date.now();
  const toggle = () => update(state.running ? Timer.pause(state, now()) : Timer.start(state, now()));
  $("#toggle").onclick = toggle;
  $("#reset").onclick = () => update(Timer.create(state.mode, data.settings, state.round));
  $("#skip").onclick = () => update(Timer.next(state, data.settings, false));
  document.querySelectorAll(".modes button").forEach((b) => {
    b.onclick = () => { if (b.dataset.mode !== state.mode) update(Timer.create(b.dataset.mode, data.settings, state.round)); };
  });
  addEventListener("pointerdown", unlockAudio);
  addEventListener("keydown", (event) => {
    unlockAudio();
    const busy = event.target.closest("input, button, dialog");
    if (event.code === "Space" && !busy) { event.preventDefault(); if (!event.repeat) toggle(); }
  });

  /* ---------- 7. Winding the dial ---------- */
  const winder = $("#winder");
  let drag = null;
  winder.onpointerdown = (event) => {
    winder.setPointerCapture(event.pointerId); // keep receiving moves outside the strip
    drag = { x: event.clientX, left: Timer.remaining(state, now()), moved: false };
  };
  winder.onpointermove = (event) => {
    if (!drag || (!drag.moved && Math.abs(event.clientX - drag.x) < 4)) return;
    drag.moved = true;
    const radius = $("#timer").clientWidth * RADIUS / 560;
    const degrees = (drag.x - event.clientX) / radius * 180 / Math.PI; // left = more time
    state = Timer.setRemaining(state, drag.left + degrees / DEGREES_PER_MINUTE * MINUTE, now());
    renderTime();
  };
  winder.onpointerup = winder.onpointercancel = () => {
    if (drag?.moved) snapTo(Math.round(Timer.remaining(state, now()) / MINUTE));
    drag = null;
  };
  winder.onkeydown = (event) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[event.key];
    if (!step) return;
    event.preventDefault();
    snapTo(Math.ceil(Timer.remaining(state, now()) / MINUTE) + step);
  };
  function snapTo(minutes) {
    let next = Timer.setRemaining(state, minutes * MINUTE, now());
    if (!next.running && state.left === state.total) next.total = next.left; // not started yet: simply a new length
    update(next);
  }

  /* ---------- 8. Tasks ---------- */
  $("#task-form").onsubmit = (event) => {
    event.preventDefault(); // a form normally reloads the page
    const name = $("#task-input").value.trim();
    if (!name) return;
    const task = { id: String(Date.now()), name, done: false, count: 0 };
    data.tasks.push(task);
    data.currentTask ??= task.id;
    $("#task-input").value = "";
    update();
  };

  let undoDelete = null, undoTimeout;
  /* One listener on the list instead of three per task ("event delegation"). */
  $("#tasks").onclick = (event) => {
    const id = event.target.closest("li")?.dataset.id;
    const index = data.tasks.findIndex((t) => t.id === id);
    if (index < 0) return;
    const task = data.tasks[index];
    if (event.target.matches("input")) {
      task.done = event.target.checked;
      if (task.done && data.currentTask === id) data.currentTask = data.tasks.find((t) => !t.done)?.id ?? null;
    } else if (event.target.matches(".remove")) {
      const wasCurrent = data.currentTask === id;
      data.tasks.splice(index, 1);
      if (wasCurrent) data.currentTask = data.tasks.find((t) => !t.done)?.id ?? null;
      undoDelete = () => { data.tasks.splice(index, 0, task); if (wasCurrent) data.currentTask = id; };
      $("#undo span").textContent = `Deleted "${task.name}".`;
      $("#undo").hidden = false;
      clearTimeout(undoTimeout);
      undoTimeout = setTimeout(() => { $("#undo").hidden = true; }, 8000);
    } else if (event.target.matches(".name") && !task.done) {
      data.currentTask = data.currentTask === id ? null : id;
    } else return;
    update();
  };
  $("#undo button").onclick = () => { undoDelete?.(); undoDelete = null; $("#undo").hidden = true; update(); };

  /* ---------- 9. Settings ---------- */
  const dialog = $("#settings"), fields = $("#settings-form").elements;
  $("#open-settings").onclick = () => {
    for (const [key, value] of Object.entries(data.settings)) {
      if (typeof value === "boolean") fields[key].checked = value; else fields[key].value = value;
    }
    dialog.showModal();
  };
  $("#close-settings").onclick = () => dialog.close();
  $("#settings-form").onsubmit = () => {
    for (const key of Object.keys(DEFAULT_SETTINGS)) {
      data.settings[key] = typeof DEFAULT_SETTINGS[key] === "boolean" ? fields[key].checked : Number(fields[key].value);
    }
    // A session already under way keeps its length; a fresh one takes the new setting.
    const untouched = !state.running && state.left === state.total;
    update(untouched ? Timer.create(state.mode, data.settings, state.round) : state);
  };

  render();
}
