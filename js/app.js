/* The screens: the board, a routine, its player, and a breathing exercise.
 * Addresses: #/  #/neck  #/neck/play  #/breathe/box */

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
/* Once per day, up to five days a week, a popup on the board offers the next day to
 * claim. The days are kept in this browser, and the card starts over every Monday. */
const WEEK_KEY = "sit-n-stretch-claims", WEEK_DAYS = 5;

const dateKey = (date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].join("-");
const mondayOf = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7));

let thisWeek = null;   // kept here too, in case the browser won't store it

/* done = days claimed this week, open = today can still be claimed */
function readWeek(today = new Date()) {
  const week = dateKey(mondayOf(today));
  let saved = thisWeek;
  try { saved = JSON.parse(localStorage.getItem(WEEK_KEY)) || thisWeek; } catch { /* unreadable or blocked */ }
  const days = saved && saved.week === week && Array.isArray(saved.days) ? saved.days : [];
  return { week, days, done: days.length, open: days.length < WEEK_DAYS && !days.includes(dateKey(today)) };
}

/* Claims today and returns how many days are done this week. */
function claimDay(today = new Date()) {
  const { week, days, open } = readWeek(today);
  if (open) {
    days.push(dateKey(today));
    thisWeek = { week, days };
    try { localStorage.setItem(WEEK_KEY, JSON.stringify(thisWeek)); } catch { /* storage is full or blocked */ }
  }
  return days.length;
}

const TICK = `<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const stamps = (done) => `
    <ol class="stamps">
      ${Array.from({ length: WEEK_DAYS }, (_, i) => `
        <li class="${i < done ? "done" : ""}">
          <span class="stamp" aria-hidden="true">${i < done ? TICK : ""}</span>
          Day ${i + 1}<span class="hidden">${i < done ? ", done" : ", not yet"}</span>
        </li>`).join("")}
    </ol>`;

function weekCard() {
  const { done, open } = readWeek(), left = WEEK_DAYS - done;
  const message = left ? `${left} more ${left === 1 ? "day" : "days"} to fill this week's card.` : "You filled this week's card. Nicely done!";
  return `
    <div><h2>Daily Login</h2><p>${message} Starts over on Monday.</p></div>
    ${open ? `<button class="button" data-claim>Claim Day ${done + 1}</button>` : ""}
    ${stamps(done)}`;
}

const CHEERS = [
  "Great start. Showing up is the hardest part.",
  "Two days in. Your neck is already thanking you.",
  "Three days! You're over halfway to a full card.",
  "Four days! Just one more to fill the card.",
  "That's a full card! Five days of looking after yourself.",
];

/* The popup on the board: claim today, then see it stamped. */
function showClaim() {
  const { done, open } = readWeek();
  if (!open || app.querySelector(".login")) return;
  const popup = document.createElement("dialog");
  popup.className = "login";
  popup.setAttribute("aria-labelledby", "login-day");
  popup.innerHTML = `
    <span class="tape"></span>
    <p class="kind">Daily Login</p>
    <h2 id="login-day">Day ${done + 1}</h2>
    <div class="seal" aria-hidden="true">${TICK}</div>
    <p class="cheer" aria-live="polite">You made time for yourself today.</p>
    ${stamps(done)}
    <button class="button">Claim</button>`;
  const button = popup.querySelector(".button");
  let claimed = false;
  button.addEventListener("click", () => {
    if (claimed) { popup.close(); return; }
    claimed = true;
    const now = claimDay();
    popup.classList.add("claimed");
    popup.querySelector(".cheer").textContent = CHEERS[now - 1];
    popup.querySelector(".stamps").outerHTML = stamps(now);
    popup.querySelector(`.stamps li:nth-child(${now})`).classList.add("new");
    popup.insertAdjacentHTML("beforeend", confetti(now === WEEK_DAYS ? 44 : 22));
    button.textContent = "Let's stretch";
    sound.chime(now === WEEK_DAYS ? [523, 659, 784, 1047, 1319] : [523, 659, 784, 1047]);
    app.querySelector(".week").innerHTML = weekCard();
  });
  popup.addEventListener("close", () => {
    popup.remove();
    const title = app.querySelector("h1");
    if (title) title.focus({ preventScroll: true });
  });
  app.append(popup);
  popup.showModal();
}

/* Little scraps of paper in the note colors, thrown out from the middle. */
function confetti(count) {
  const colors = [...ROUTINES.map((routine) => routine.color), "#d9c68f", "#7d6257"];
  return `<div class="confetti" aria-hidden="true">${Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * 2 * Math.PI, far = 130 + Math.random() * 130;
    return `<i style="--x:${Math.round(Math.cos(angle) * far)}px;--y:${Math.round(Math.sin(angle) * far - 40)}px;--turn:${Math.round(Math.random() * 720 - 360)}deg;background:${colors[i % colors.length]}"></i>`;
  }).join("")}</div>`;
}

/* Offers the next day if the app was left open overnight. */
function refreshWeek() {
  const card = app.querySelector(".week");
  if (document.hidden || !card || app.querySelector(".login")) return;
  card.innerHTML = weekCard();
  showClaim();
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
      <section class="meditation" aria-labelledby="meditation">
        <h2 id="meditation">Meditation</h2>
        <p>Breathing exercises to calm your nervous system and ease stress. Pick whichever fits the moment.</p>
        <div class="breaths">
          ${BREATHING.map((exercise, i) => `
            <a class="note" href="#/breathe/${exercise.id}" style="--note:${exercise.color};--tilt:${tilts[(i + 1) % tilts.length] * 0.7}deg">
              <span class="tape ${i % 2 ? "" : "pink"}"></span>
              <div><h3>${exercise.name}</h3><p>${exercise.blurb}</p><p class="good-for"><b>Good for:</b> ${exercise.targets}</p></div>
              <div class="picture"><canvas data-pose="${exercise.id}"></canvas></div>
            </a>`).join("")}
        </div>
      </section>
      <p class="care">Use a sturdy chair that won't roll. Move slowly, and stop if anything hurts. If you have an injury or ongoing pain, check with a doctor first.</p>
    </div>`;
  drawPictures();
  app.querySelector(".week").addEventListener("click", (event) => { if (event.target.closest("[data-claim]")) showClaim(); });
  showClaim();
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
    if (i >= parts.length) {
      showFinished({ color: routine.color, title: "All stretched out", pose: "overhead-reach", text: "That was a full five minutes. Take a sip of water, and come back in an hour or two." });
      return;
    }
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

/* ---------- breathing exercise ---------- */
const GET_SET_SECONDS = 3;
const clockTime = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/* Dots of air on top of the Trainer, drifting into or out of the nose or mouth. */
function drawAir(canvas, { phase, into, done }, time) {
  if (!phase.air || !trainer.onHead) return;
  const out = phase.what === "out", ctx = canvas.getContext("2d");
  const streams = phase.air === "mouth" ? [[MOUTH, [0, -0.015, 0.2]]]
    : [[NOSTRILS[0], [0.075, -0.07, 0.13]], [NOSTRILS[1], [-0.075, -0.07, 0.13]]].filter((_, i) => phase.air === "nose" || i === (phase.air === "left" ? 0 : 1));
  const fade = Math.min(1, into / 0.3, (phase.seconds * (1 - done)) / 0.3), dots = 7;
  ctx.fillStyle = "#3f7592";
  for (const [from, drift] of streams) for (let i = 0; i < dots; i++) {
    const travelled = (time * 0.55 + i / dots) % 1, away = out ? travelled : 1 - travelled;
    const spread = Math.sin(i * 2.4) * 0.016 * away;
    const [x, y] = trainer.onHead([from[0] + drift[0] * away, from[1] + drift[1] * away + spread, from[2] + drift[2] * away]);
    ctx.globalAlpha = Math.max(0, fade) * Math.sin(Math.PI * Math.min(1, travelled * 0.9 + 0.08)) * 0.85;
    ctx.beginPath();
    ctx.arc(x, y, canvas.width * (0.004 + 0.005 * away), 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function showBreathing(exercise) {
  document.title = `${exercise.name} | Sit N Stretch`;
  const { pattern, length } = exercise;
  // The line climbs as you breathe in, stays level as you hold, and falls as you breathe out.
  let x = 0;
  const line = ["0,100", ...pattern.map(({ what, seconds }) => `${(x += (100 * seconds) / length)},${what === "in" || what === "hold" ? 0 : 100}`)].join(" ");
  app.innerHTML = `
    <div class="player breathing" style="--note:${exercise.color}">
      <div class="player-bar">
        <a class="back" href="#/">All exercises</a>
        <div class="progress" aria-hidden="true"><span style="--share:1"><i></i></span></div>
        <button class="text-button" data-do="sound"></button>
      </div>
      <div class="stage">
        <canvas role="img" aria-label="The Trainer demonstrating ${exercise.name}"></canvas>
        ${trainer.ready ? "" : `<p class="problem">The Trainer needs WebGL, which is turned off in this browser. You can still follow the timer and the written steps.</p>`}
        <div class="guide">
          <p class="cue"></p>
          <div class="wave" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${line}" /></svg><i></i></div>
          <ol style="grid-template-columns:${pattern.map(({ seconds }) => `${seconds}fr`).join(" ")}">
            ${pattern.map(({ label, seconds }) => `<li>${label} <b>${seconds}</b></li>`).join("")}
          </ol>
        </div>
      </div>
      <div class="sheet-wrap">
        <span class="tape"></span>
        <section class="sheet">
          <div class="now">
            <h1 tabindex="-1">${exercise.name}</h1>
            <div class="dial" role="timer">
              <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" /><circle class="run" cx="50" cy="50" r="45" pathLength="100" /></svg>
              <div><b></b><small></small></div>
            </div>
          </div>
          <p class="does"><b>What it does:</b> ${exercise.does}</p>
          <p class="does"><b>Targets:</b> ${exercise.targets}.</p>
          <ol class="steps">${exercise.steps.map((step) => `<li>${step}</li>`).join("")}</ol>
          <footer>
            <fieldset class="lengths">
              <legend class="hidden">Session length</legend>
              ${exercise.rounds.map((rounds, i) => `
                <label><input type="radio" name="rounds" value="${rounds}" ${i ? "" : "checked"}><span>${Math.round((rounds * length) / 60)} min</span></label>`).join("")}
            </fieldset>
            <div class="controls two">
              <button class="button" data-do="start"></button>
              <button class="button quiet" data-do="restart">Start over</button>
            </div>
            <p class="next"></p>
            <p class="gentle">${exercise.note ? `${exercise.note} ` : ""}Stop and breathe normally if you feel dizzy or short of air.</p>
          </footer>
        </section>
      </div>
    </div>`;

  const $ = (selector) => app.querySelector(selector);
  const canvas = $(".stage canvas"), dot = $(".wave i"), cue = $(".cue"), labels = [...app.querySelectorAll(".guide li")];
  const count = $(".dial b"), small = $(".dial small"), ring = $(".dial .run");
  let state = "ready";      // ready (showing the demonstration), running or paused
  let clock = 0, demo = 0, last = performance.now(), frame = 0, heard = "";
  let rounds = exercise.rounds[0];

  const write = (element, text) => { if (element.textContent !== text) element.textContent = text; };

  function render() {
    const waiting = state === "ready", settling = !waiting && clock < 0;
    const breath = breathAt(exercise, waiting ? demo : Math.max(0, clock)), { phase, into, done } = breath;
    const total = rounds * length;

    write(count, waiting ? clockTime(total) : String(Math.ceil(settling ? -clock : phase.seconds - into)));
    write(small, waiting ? "minutes" : state === "paused" ? "paused" : settling ? "get ready" : { in: "in", hold: "hold", out: "out", rest: "rest" }[phase.what]);
    ring.style.strokeDashoffset = waiting || settling ? 100 : 100 * done;
    write(cue, settling ? "Sit tall and get comfortable" : phase.label);
    labels.forEach((label, i) => label.classList.toggle("on", !settling && i === breath.i));
    write($(".next"), waiting ? `${rounds} rounds. Watch the Trainer, then press Start.`
      : `Round ${breath.round + 1} of ${rounds}, ${clockTime(Math.ceil(total - Math.max(0, clock)))} left`);
    write($('[data-do="start"]'), waiting ? "Start" : state === "paused" ? "Resume" : "Pause");
    $('[data-do="restart"]').disabled = waiting;
    $(".progress i").style.transform = `scaleX(${waiting ? 0 : Math.max(0, clock) / total})`;

    const along = pattern.slice(0, breath.i).reduce((sum, { seconds }) => sum + seconds, into) / length;
    // The guide line is straight, so the dot follows the plain share of the phase.
    const height = { in: done, hold: 1, out: 1 - done, rest: 0 }[phase.what];
    dot.style.left = `${100 * along}%`;
    dot.style.top = `${100 * (1 - height)}%`;

    fitCanvas(canvas);
    const p = Math.acos(1 - 2 * breath.full) / (2 * Math.PI);   // the breathing poses run on wave(p)
    trainer.draw(canvas, { id: exercise.id, time: p, turn: breath.turn, glow: 0.25 + 0.6 * breath.full });
    if (!settling) drawAir(canvas, breath, waiting ? demo : clock);
  }

  function tick(now) {
    const step = Math.min(1, (now - last) / 1000);
    last = now;
    if (state === "ready") demo += step;
    if (state === "running") {
      clock += step;
      if (clock >= rounds * length) {
        sound.chime([523, 659, 784]);
        showFinished({ color: exercise.color, title: "Nice and calm", pose: exercise.id, text: "Notice how you feel now. Come back whenever you need a quiet minute." });
        return;
      }
      if (clock >= 0) {
        const { round, i, phase } = breathAt(exercise, clock), key = `${round}/${i}`;
        if (key !== heard) sound.chime([{ in: 523, hold: 659, out: 392, rest: 330 }[phase.what]]);   // so you can close your eyes
        heard = key;
      }
    }
    if (!app.contains(canvas)) return;
    render();
    frame = requestAnimationFrame(tick);
  }

  const reset = () => { state = "ready"; clock = 0; demo = 0; heard = ""; };
  const begin = () => { state = "running"; clock = -GET_SET_SECONDS; heard = ""; };
  const actions = {
    start: () => { if (state === "ready") begin(); else state = state === "running" ? "paused" : "running"; },
    restart: begin,
    sound: () => {
      sound.on = !sound.on;
      localStorage.setItem("sound", sound.on ? "on" : "off");
      showSound();
    },
  };
  const showSound = () => { $('[data-do="sound"]').textContent = sound.on ? "Sound on" : "Sound off"; };
  showSound();

  const onKey = (event) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === " " && !event.target.closest("button, a, input")) { event.preventDefault(); actions.start(); }
    if (event.key === "Escape") location.hash = "#/";
  };
  const onHide = () => { if (document.hidden && state === "running") state = "paused"; };
  $(".player").addEventListener("click", (event) => {
    const button = event.target.closest("[data-do]");
    if (!button) return;
    if (event.detail) button.blur();
    actions[button.dataset.do]();
  });
  $(".lengths").addEventListener("change", (event) => { rounds = Number(event.target.value); reset(); });
  document.addEventListener("keydown", onKey);
  document.addEventListener("visibilitychange", onHide);
  leave = () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("visibilitychange", onHide);
    leave = () => {};
  };

  render();
  frame = requestAnimationFrame(tick);
}

/* ---------- finished ---------- */
function showFinished({ color, title, text, pose }) {
  leave();
  app.innerHTML = `
    <div class="finished" style="--note:${color}">
      <div class="card">
        <span class="tape"></span>
        <h1 tabindex="-1">${title}</h1>
        <canvas data-pose="${pose}"></canvas>
        <p>${text}</p>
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
  const routine = findRoutine(id), exercise = id === "breathe" && BREATHING.find((item) => item.id === play);
  if (exercise) showBreathing(exercise);
  else if (!routine) showBoard();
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
showGlowColor();
route();
