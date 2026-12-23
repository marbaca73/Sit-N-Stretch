/* The three screens: the board, a routine, and the player.
 * Addresses: #/  #/neck  #/neck/play */

const app = document.getElementById("app");
const trainer = new Trainer();
let leave = () => {};   // stops whatever the current screen has running

const titleOf = (id) => STRETCHES[id].name;
const findRoutine = (id) => ROUTINES.find((routine) => routine.id === id);

/* Matches a canvas's pixels to its size on screen. */
function fitCanvas(canvas) {
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(canvas.clientWidth * scale), h = Math.round(canvas.clientHeight * scale);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
}

/* Draws still pictures of the Trainer into every <canvas data-pose="...">. */
function drawPictures() {
  app.querySelectorAll("canvas[data-pose]").forEach((canvas) => {
    fitCanvas(canvas);
    trainer.still(canvas, canvas.dataset.pose);
  });
}

/* ---------- daily login ---------- */
/* Opening the app checks you in once per day, up to five days a week. The days
 * are kept in this browser, and the card starts over every Monday. */
const WEEK_KEY = "sit-n-stretch-week", WEEK_DAYS = 5;

const dateKey = (date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].join("-");
const mondayOf = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7));

/* Checks in for today and returns how many days are done this week. */
function checkIn(today = new Date()) {
  const week = dateKey(mondayOf(today)), day = dateKey(today);
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(WEEK_KEY)); } catch { /* unreadable: start the week again */ }
  const days = saved && saved.week === week && Array.isArray(saved.days) ? saved.days : [];
  if (!days.includes(day) && days.length < WEEK_DAYS) {
    days.push(day);
    try { localStorage.setItem(WEEK_KEY, JSON.stringify({ week, days })); } catch { /* storage is full or blocked */ }
  }
  return days.length;
}

function weekCard() {
  const done = checkIn(), left = WEEK_DAYS - done;
  const message = left ? `${left} more ${left === 1 ? "day" : "days"} to fill this week's card.` : "You filled this week's card. Nicely done!";
  return `
    <div><h2>Daily Login</h2><p>${message} Starts over on Monday.</p></div>
    <ol>
      ${Array.from({ length: WEEK_DAYS }, (_, i) => `
        <li class="${i < done ? "done" : ""}">
          <span class="stamp" aria-hidden="true">${i < done ? `<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>` : ""}</span>
          Day ${i + 1}<span class="hidden">${i < done ? ", done" : ", not yet"}</span>
        </li>`).join("")}
    </ol>`;
}

/* Checks in again if the app was left open overnight. */
function refreshWeek() {
  if (document.hidden) return;
  const card = app.querySelector(".week");
  if (card) card.innerHTML = weekCard();
  else checkIn();
}

/* ---------- choosing a Trainer ---------- */
/* The choice lives in trainer.look, in memory only: it follows you through every
 * routine, and goes back to the default when the page is refreshed or closed. */
const cssColor = (rgb) => `rgb(${rgb.map((v) => Math.round(v * 255)).join(" ")})`;

function trainerPicker() {
  const { build, outfit } = trainer.look;
  return `
    <form class="picker">
      <fieldset class="builds">
        <legend class="hidden">Trainer</legend>
        ${Object.entries(BUILDS).map(([id, { name }]) => `
          <label><input type="radio" name="build" value="${id}" ${id === build ? "checked" : ""}><span>${name}</span></label>`).join("")}
      </fieldset>
      <fieldset class="outfits">
        <legend class="hidden">Outfit color</legend>
        ${Object.entries(OUTFITS).map(([id, { name, top }]) => `
          <label title="${name}"><input type="radio" name="outfit" value="${id}" aria-label="${name}" ${id === outfit ? "checked" : ""}><span style="--swatch:${cssColor(top)}"></span></label>`).join("")}
      </fieldset>
    </form>`;
}

/* Keeps the "Feel it" dot the same color as the warm spot on the Trainer. */
function showGlowColor() {
  app.style.setProperty("--glow", cssColor(OUTFITS[trainer.look.outfit].glow || GLOW));
}

/* ---------- board ---------- */
function showBoard() {
  document.title = "Sit N Stretch";
  const tilts = [-1.6, 1.1, -0.7, 1.4, -1.2, 0.9];
  app.innerHTML = `
    <div class="board">
      <header class="intro">
        <div class="title-card">
          <span class="tape"></span>
          <h1 tabindex="-1">Sit N Stretch</h1>
          <p>Desk yoga for people who sit all day. Pick a note, stay in your chair, and stretch for five minutes.</p>
        </div>
        <div class="polaroid">
          <span class="tape pink"></span>
          <canvas data-pose="rest" style="aspect-ratio:1/1.05"></canvas>
          <p>Your Trainer</p>
          ${trainerPicker()}
        </div>
      </header>
      <div class="desk">
      <section class="week" aria-label="Daily login">${weekCard()}</section>
      <nav class="notes" aria-label="Routines">
        ${ROUTINES.map((routine, i) => `
          <a class="note" href="#/${routine.id}" style="--note:${routine.color};--tilt:${tilts[i % tilts.length]}deg">
            <span class="tape ${i % 2 ? "pink" : ""}"></span>
            <div><h2>${routine.name}</h2><p>${routine.blurb}</p></div>
            <div class="picture"><canvas data-pose="${routine.cover}"></canvas><span class="length">5 min</span></div>
          </a>`).join("")}
      </nav>
      </div>
      <p class="care">Use a sturdy chair that won't roll. Move slowly, and stop if anything hurts. If you have an injury or ongoing pain, check with a doctor first.</p>
    </div>`;
  drawPictures();
  app.querySelector(".picker").addEventListener("change", (event) => {
    trainer.look = { ...trainer.look, [event.target.name]: event.target.value };
    showGlowColor();
    drawPictures();
  });
}

/* ---------- routine ---------- */
function showRoutine(routine) {
  document.title = `${routine.name} | Sit N Stretch`;
  app.innerHTML = `
    <div class="routine" style="--note:${routine.color}">
      <header class="cover">
        <span class="tape"></span>
        <a class="back" href="#/">All routines</a>
        <h1 tabindex="-1">${routine.name}</h1>
        <p>${routine.blurb}</p>
        <p class="total">5 minutes, ${routine.plan.length} stretches</p>
        <a class="button" href="#/${routine.id}/play">Start routine</a>
      </header>
      <ol class="stretches">
        ${routine.plan.map(([id, seconds]) => `
          <li class="polaroid" data-stretch="${id}" tabindex="0" aria-describedby="preview">
            <canvas data-pose="${id}" style="aspect-ratio:1"></canvas>
            <h2>${titleOf(id)}</h2>
            <p>${seconds} seconds${STRETCHES[id].sides ? " each side" : ""}</p>
          </li>`).join("")}
      </ol>
      <aside class="preview" id="preview" role="tooltip" hidden>
        <canvas></canvas>
        <h2></h2>
        <p class="about"></p>
        <p class="feel"></p>
      </aside>
    </div>`;
  drawPictures();
  setUpPreviews();
}

/* ---------- preview ---------- */
/* What the Trainer is doing `time` seconds into a preview: into the stretch, hold,
 * out again, then the other side. Stretches that keep moving just keep going. */
function previewPose(id, time) {
  const period = (POSES[id] || {}).period || 0, sides = STRETCHES[id].sides;
  if (period && !sides) return { id, time, amount: ease(time / 1.4) };
  const into = 1.6, hold = Math.max(2.6, period), out = 1.4, rest = 0.4;
  const length = into + hold + out + rest, round = Math.floor(time / length), t = time - round * length;
  const side = sides ? round % 2 : 0, view = Trainer.camera(id, side);
  return {
    id, side, time: t,
    amount: ease(t / into) * (1 - ease((t - into - hold) / out)),
    cam: sides && round ? lerpCamera(Trainer.camera(id, 1 - side), view, ease(t / into)) : view,
  };
}

/* Shows a moving preview beside whichever stretch you point at (or Tab to). */
function setUpPreviews() {
  const preview = app.querySelector(".preview"), canvas = preview.querySelector("canvas");
  let card = null, wait = 0, frame = 0;

  function place() {
    const at = card.getBoundingClientRect(), gap = 14, edge = 12;
    const w = preview.offsetWidth, h = preview.offsetHeight;
    const right = at.right + gap, left = at.left - gap - w;
    const x = right + w + edge <= document.documentElement.clientWidth ? right : Math.max(edge, left);
    const y = Math.min(at.top, window.innerHeight - h - edge);
    preview.style.left = `${x}px`;
    preview.style.top = `${Math.max(edge, y)}px`;
  }

  function hide() {
    clearTimeout(wait);
    cancelAnimationFrame(frame);
    preview.hidden = true;
    card = null;
  }

  function show(next) {
    if (next === card) return;
    hide();
    card = next;
    const id = card.dataset.stretch, stretch = STRETCHES[id];
    preview.querySelector("h2").textContent = stretch.name;
    preview.querySelector(".about").textContent = stretch.about;
    preview.querySelector(".feel").textContent = `Feel it: ${stretch.feel}`;
    // A short wait, so sweeping the mouse across the page doesn't start every preview.
    wait = setTimeout(() => {
      preview.hidden = false;
      place();
      fitCanvas(canvas);
      const start = performance.now();
      const play = (now) => {
        trainer.draw(canvas, previewPose(id, Math.max(0, now - start) / 1000));
        frame = requestAnimationFrame(play);
      };
      play(start);
    }, 140);
  }

  app.querySelectorAll("[data-stretch]").forEach((item) => {
    item.addEventListener("mouseenter", () => show(item));
    item.addEventListener("mouseleave", hide);
    item.addEventListener("focus", () => show(item));
    item.addEventListener("blur", hide);
  });
  const onKey = (event) => { if (event.key === "Escape") hide(); };
  const onScroll = () => { if (!preview.hidden) place(); };
  document.addEventListener("keydown", onKey);
  window.addEventListener("scroll", onScroll, { passive: true });
  leave = () => {
    hide();
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("scroll", onScroll);
    leave = () => {};
  };
}

/* ---------- sound ---------- */
const sound = {
  on: localStorage.getItem("sound") !== "off",
  context: null,
  chime(notes) {
    if (!this.on) return;
    this.context = this.context || new (window.AudioContext || window.webkitAudioContext)();
    this.context.resume();
    notes.forEach((frequency, i) => {
      const start = this.context.currentTime + i * 0.16;
      const tone = this.context.createOscillator(), volume = this.context.createGain();
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(0.0001, start);
      volume.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
      tone.connect(volume).connect(this.context.destination);
      tone.start(start); tone.stop(start + 1);
    });
  },
};

/* ---------- player ---------- */
function showPlayer(routine) {
  document.title = `${routine.name} | Sit N Stretch`;
  const parts = buildParts(routine);
  app.innerHTML = `
    <div class="player" style="--note:${routine.color}">
      <div class="player-bar">
        <a class="back" href="#/${routine.id}">End routine</a>
        <div class="progress" aria-hidden="true">${parts.map((part) => `<span style="--share:${part.seconds}"><i></i></span>`).join("")}</div>
        <button class="text-button" data-do="sound"></button>
      </div>
      <div class="stage">
        <canvas role="img"></canvas>
        ${trainer.ready ? "" : `<p class="problem">The Trainer needs WebGL, which is turned off in this browser. You can still follow the timer and the written steps.</p>`}
      </div>
      <div class="sheet-wrap">
        <span class="tape"></span>
        <section class="sheet">
          <div class="now">
            <div aria-live="polite"><h1 tabindex="-1"></h1><p class="side"></p></div>
            <div class="dial" role="timer">
              <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" /><circle class="run" cx="50" cy="50" r="45" pathLength="100" /></svg>
              <div><b></b><small></small></div>
            </div>
          </div>
          <ol class="steps"></ol>
          <p class="feel"></p>
          <footer>
            <div class="controls">
              <button class="button quiet" data-do="previous">Previous</button>
              <button class="button" data-do="pause">Pause</button>
              <button class="button quiet" data-do="next">Next</button>
            </div>
            <p class="next"></p>
          </footer>
        </section>
      </div>
    </div>`;

  const $ = (selector) => app.querySelector(selector);
  const canvas = $(".stage canvas"), bars = [...app.querySelectorAll(".progress i")];
  const count = $(".dial b"), phase = $(".dial small"), ring = $(".dial .run"), pauseButton = $('[data-do="pause"]');
  let index = 0, clock = 0, paused = false, last = performance.now(), frame = 0;
  let before = null;        // the pose the Trainer is easing out of
  let shown = null;         // what is on screen right now

  function open(i) {
    before = shown;
    index = i; clock = 0;
    const part = parts[i], stretch = STRETCHES[part.id], following = parts[i + 1];
    $(".now h1").textContent = stretch.name;
    $(".side").textContent = part.label;
    $(".steps").innerHTML = stretch.steps.map((step) => `<li>${step}</li>`).join("");
    $(".feel").textContent = `Feel it: ${stretch.feel}`;
    $(".next").textContent = following
      ? `Next: ${titleOf(following.id)}${following.label ? `, ${following.label.toLowerCase()}` : ""}`
      : "Last one";
    $('[data-do="next"]').textContent = following ? "Next" : "Finish";
    canvas.setAttribute("aria-label", `The Trainer demonstrating ${stretch.name}${part.label ? `, ${part.label.toLowerCase()}` : ""}`);
    $(".sheet").scrollTop = 0;
  }

  function setPaused(value) {
    paused = value;
    pauseButton.textContent = paused ? "Resume" : "Pause";
  }

  function go(i) {
    if (i >= parts.length) { showFinished(routine); return; }
    open(Math.max(0, i));
  }

  function render() {
    const part = parts[index], hold = clock - READY_SECONDS;
    const getReady = hold < 0;
    const left = Math.ceil(getReady ? -hold : part.seconds - hold);
    count.textContent = left;
    phase.textContent = paused ? "paused" : getReady ? "get ready" : "seconds";
    ring.style.strokeDashoffset = getReady ? 100 : (100 * hold) / part.seconds;
    bars.forEach((bar, i) => {
      const done = i < index ? 1 : i > index ? 0 : Math.max(0, hold) / part.seconds;
      bar.style.transform = `scaleX(${done})`;
    });

    // First ease out of the last stretch, then into this one, turning the view on the way.
    const start = before ? 1.4 : 0.4;
    const cam = lerpCamera(before ? before.cam : BODY_CAM, Trainer.camera(part.id, part.side), ease((clock - 0.3) / 2.6));
    shown = before && clock < 1.4
      ? { ...before, amount: before.amount * (1 - ease(clock / 1.3)), time: before.time, cam }
      : { id: part.id, side: part.side, amount: ease((clock - start) / 2.2), time: Math.max(0, clock - start), turn: hold > part.seconds / 2, cam };
    shown.glow = shown.amount;
    fitCanvas(canvas);
    trainer.draw(canvas, shown);
  }

  function tick(now) {
    const step = Math.min(1, (now - last) / 1000);
    last = now;
    if (!paused) {
      const part = parts[index], was = clock;
      clock += step;
      if (was < READY_SECONDS && clock >= READY_SECONDS) sound.chime([523, 784]);
      if (clock >= READY_SECONDS + part.seconds) {
        sound.chime(index + 1 < parts.length ? [659] : [523, 659, 784]);
        go(index + 1);
      }
    }
    if (!app.contains(canvas)) return;
    render();
    frame = requestAnimationFrame(tick);
  }

  const actions = {
    previous: () => go(clock > READY_SECONDS + 3 ? index : index - 1),   // restart first, then step back
    next: () => go(index + 1),
    pause: () => setPaused(!paused),
    sound: () => {
      sound.on = !sound.on;
      localStorage.setItem("sound", sound.on ? "on" : "off");
      showSound();
    },
  };
  const showSound = () => { $('[data-do="sound"]').textContent = sound.on ? "Sound on" : "Sound off"; };
  showSound();

  const onClick = (event) => {
    const button = event.target.closest("[data-do]");
    if (!button) return;
    if (event.detail) button.blur();   // after a mouse click, Space should still pause
    actions[button.dataset.do]();
  };
  const onKey = (event) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === " " && !event.target.closest("button, a")) { event.preventDefault(); actions.pause(); }
    if (event.key === "ArrowRight") actions.next();
    if (event.key === "ArrowLeft") actions.previous();
    if (event.key === "Escape") location.hash = `#/${routine.id}`;
  };
  const onHide = () => { if (document.hidden) setPaused(true); };   // wait if you switch tabs

  const player = $(".player");
  player.addEventListener("click", onClick);
  document.addEventListener("keydown", onKey);
  document.addEventListener("visibilitychange", onHide);
  leave = () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("visibilitychange", onHide);
    leave = () => {};
  };

  open(0);
  render();
  frame = requestAnimationFrame(tick);
}

const lerpCamera = (a, b, t) => a.map((value, i) => mix(value, b[i], t));

/* ---------- finished ---------- */
function showFinished(routine) {
  leave();
  app.innerHTML = `
    <div class="finished" style="--note:${routine.color}">
      <div class="card">
        <span class="tape"></span>
        <h1 tabindex="-1">All stretched out</h1>
        <canvas data-pose="overhead-reach"></canvas>
        <p>That was a full five minutes. Take a sip of water, and come back in an hour or two.</p>
        <div class="choices">
          <a class="button" href="#/">Back to the board</a>
          <button class="button quiet">Do it again</button>
        </div>
      </div>
    </div>`;
  app.querySelector("button").addEventListener("click", route);
  drawPictures();
  app.querySelector("h1").focus();
}

/* ---------- navigation ---------- */
function route() {
  leave();
  const [, id, play] = location.hash.split("/");
  const routine = findRoutine(id);
  if (!routine) showBoard();
  else if (play) showPlayer(routine);
  else showRoutine(routine);
  window.scrollTo(0, 0);
  app.querySelector("h1").focus({ preventScroll: true });
}

let resizing;
window.addEventListener("resize", () => { clearTimeout(resizing); resizing = setTimeout(drawPictures, 120); });
document.fonts.ready.then(drawPictures);   // the fonts can change the size of the pictures
window.addEventListener("hashchange", route);
window.addEventListener("focus", refreshWeek);
document.addEventListener("visibilitychange", refreshWeek);
checkIn();
showGlowColor();
route();
