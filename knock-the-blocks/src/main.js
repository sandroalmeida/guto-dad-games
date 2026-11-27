import "./style.css";
import { CARS, RAMPS, WALLS, DRIVERS, wallBlocks } from "./course.js";
import { Run, STEP } from "./physics.js";
import { Stage } from "./scene.js";
import { Soundtrack } from "./audio.js";

const $ = (id) => document.getElementById(id),
  sound = new Soundtrack(),
  canvas = $("stage");
const paths = {
  sliders:
    '<path d="M3 6h5m5 0h8M3 18h10m5 0h3"/><circle cx="10.5" cy="6" r="2.5"/><circle cx="15.5" cy="18" r="2.5"/>',
  car: '<path d="m3 14 1-4 4-1 2-4h6l3 5 2 1v5h-2m-11 0h6M3 14v2h1"/><circle cx="6" cy="16" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  group:
    '<circle cx="9" cy="7" r="3"/><path d="M2 20v-3a7 7 0 0 1 14 0v3m-1-16a3 3 0 0 1 1 6m2 3c3 1 4 4 4 7"/>',
  music:
    '<path d="M9 18V5l11-2v12M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="15" rx="3" ry="2"/>',
  sound:
    '<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
};
const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
  paths[k] +
  "</svg>";
document
  .querySelectorAll("[data-icon]")
  .forEach((o) => (o.innerHTML = icon(o.dataset.icon)));
let stage,
  phase = "setup",
  wall = 0,
  ramp = 1,
  choices = [0, 1],
  editor = 0,
  first = 0,
  turn = 0,
  scores = [0, 0],
  run,
  time = 0,
  acc = 0,
  previous = performance.now(),
  count = -1,
  shownScore = -1,
  clips = [],
  shot = 0,
  replayTime = 0,
  slideAt = 0,
  paused = false,
  dirty = true;
const keys = { left: false, right: false, gas: false },
  active = () => (first + turn) % 2,
  car = () => CARS[choices[active()]],
  driver = () => DRIVERS[active()];
function clearKeys() {
  keys.left = keys.right = keys.gas = false;
}
function audioButtons() {
  for (const [id, flag] of [
    ["music", sound.music],
    ["sound", sound.effects],
  ]) {
    const name = id === "music" ? "Music" : "Sound";
    $(id).innerHTML =
      icon(id) + "<span>" + name + (flag ? "" : " off") + "</span>";
    $(id).setAttribute("aria-label", name + (flag ? " on" : " off"));
    $(id).setAttribute("aria-pressed", flag);
  }
}
$("music").onclick = () => {
  sound.music = !sound.music;
  sound.unlock();
  sound.volume();
  audioButtons();
};
$("sound").onclick = () => {
  sound.effects = !sound.effects;
  sound.unlock();
  sound.volume();
  audioButtons();
  sound.play("select");
};
audioButtons();
const avatar = (i) =>
  '<span class="avatar ' +
  (i ? "n" : "") +
  '">' +
  DRIVERS[i].initial +
  "</span>";
function diagram(type) {
  let shapes = "";
  if (type === "wall") {
    const arr = wallBlocks(wall),
      h = Math.max(...arr.map((b) => b.row)) + 1,
      s = Math.min(
        8,
        37 / h,
        48 / (Math.max(...arr.map((b) => Math.abs(b.z))) * 2 + 1),
      );
    for (const b of arr) {
      const x = 24 + b.z * s - s * 0.5,
        y = 36 - (b.row + 1) * s * 0.81;
      shapes +=
        '<rect x="' +
        x +
        '" y="' +
        y +
        '" width="' +
        (s - 0.65) +
        '" height="' +
        (s * 0.81 - 0.6) +
        '" rx=".8" fill="' +
        ["#ce653d", "#318980", "#dbab40", "#50839a"][(b.row + b.column) % 4] +
        '"/>';
    }
  } else {
    const top = ["M4 31 39 12", "M4 31 Q28 29 39 10", "M4 31 Q34 31 39 5"][
      ramp
    ];
    shapes =
      '<path d="' +
      top +
      ' V32H4Z" fill="#207e73"/><path d="' +
      top +
      '" fill="none" stroke="#e9aa41" stroke-width="2.5"/><path d="M4 34h39" stroke="#809285"/>';
  }
  return '<svg aria-hidden="true" viewBox="0 0 48 40">' + shapes + "</svg>";
}
function selectors() {
  for (const [type, item, hint] of [
    ["wall", WALLS[wall], wallBlocks(wall).length + " wooden blocks"],
    ["ramp", RAMPS[ramp], RAMPS[ramp].detail],
  ]) {
    $(type).innerHTML =
      '<div class="mini">' +
      diagram(type) +
      '</div><div aria-live="polite"><strong>' +
      item.name +
      "</strong><small>" +
      hint +
      '</small></div><div class="arrows"><button aria-label="Previous ' +
      type +
      '" data-dir="-1">‹</button><button aria-label="Next ' +
      type +
      '" data-dir="1">›</button></div>';
  }
}
for (const id of ["wall", "ramp"])
  $(id).onclick = (e) => {
    const button = e.target.closest("[data-dir]");
    if (!button) return;
    sound.unlock();
    sound.play("select");
    const dir = +button.dataset.dir;
    if (id === "wall") wall = (wall + dir + WALLS.length) % WALLS.length;
    else ramp = (ramp + dir + RAMPS.length) % RAMPS.length;
    selectors();
    $(id)
      .querySelector('[data-dir="' + dir + '"]')
      .focus({ preventScroll: true });
    preview();
  };
function bars(name, n) {
  return (
    '<span class="spec">' +
    name +
    '<span class="bars" aria-label="' +
    n +
    ' of 5">' +
    Array.from(
      { length: 5 },
      (_, i) => '<i class="' + (i < n ? "on" : "") + '"></i>',
    ).join("") +
    "</span></span>"
  );
}
function garage() {
  $("drivers").innerHTML = DRIVERS.map(
    (d, i) =>
      '<button data-editor="' +
      i +
      '" class="' +
      (editor === i ? "active" : "") +
      '" aria-pressed="' +
      (editor === i) +
      '">' +
      avatar(i) +
      d.name +
      "</button>",
  ).join("");
  $("garageHint").textContent = "Choose " + DRIVERS[editor].name + "’s ride.";
  const tints = ["#f2ded1", "#d7e9de", "#f3e6c4", "#dbe8ed"];
  $("cars").innerHTML = CARS.map((c, i) => {
    const chosen = choices[editor] === i,
      owners = DRIVERS.filter((_, k) => choices[k] === i);
    return (
      '<button class="carcard ' +
      (chosen ? "chosen " : "") +
      (editor ? "nanda" : "") +
      '" aria-label="Choose ' +
      c.name +
      " for " +
      DRIVERS[editor].name +
      '" aria-pressed="' +
      chosen +
      '" data-car="' +
      i +
      '"><div class="carart" style="--tint:' +
      tints[i] +
      '">' +
      (stage ? '<img alt="" src="' + stage.thumbs[i] + '">' : "") +
      '<div class="carlabel">' +
      owners
        .map(
          (d) =>
            '<span class="tag ' +
            (d.initial === "N" ? "n" : "") +
            '">' +
            d.name +
            "</span>",
        )
        .join("") +
      '</div></div><div class="carinfo"><strong>' +
      c.name +
      '</strong><div class="specs">' +
      bars("Speed", c.speedRank) +
      bars("Weight", c.weightRank) +
      "</div></div></button>"
    );
  }).join("");
}
$("drivers").onclick = (e) => {
  const b = e.target.closest("[data-editor]");
  if (b) {
    editor = +b.dataset.editor;
    sound.unlock();
    sound.play("select");
    garage();
    $("drivers").children[editor].focus({ preventScroll: true });
    preview();
  }
};
$("cars").onclick = (e) => {
  const b = e.target.closest("[data-car]");
  if (b) {
    choices[editor] = +b.dataset.car;
    sound.unlock();
    sound.play("select");
    garage();
    $("cars").children[choices[editor]].focus({ preventScroll: true });
    preview();
  }
};
function preview() {
  if (stage) {
    stage.setup(wall, ramp, choices[editor]);
    stage.resetCar();
    dirty = true;
  }
}
let drag = null;
$("preview").onpointerdown = (e) => {
  if (e.target.closest("button")) return;
  drag = e.clientX;
  $("preview").setPointerCapture(e.pointerId);
};
$("preview").onpointermove = (e) => {
  if (drag !== null && stage) {
    stage.orbit = Math.max(
      -1.2,
      Math.min(1.2, stage.orbit + (e.clientX - drag) * 0.007),
    );
    drag = e.clientX;
    dirty = true;
  }
};
$("preview").onpointerup = $("preview").onpointercancel = () => (drag = null);
$("orbit").onclick = () => {
  if (stage) {
    stage.orbit = stage.orbit > 0.7 ? -0.45 : stage.orbit + 0.45;
    dirty = true;
  }
};
function setPhase(next) {
  phase = next;
  time = 0;
  acc = 0;
  sound.mode = next;
  sound.quiet();
  $("overlay").innerHTML = "";
  $("actions").innerHTML = "";
  $("hud").innerHTML = "";
  $("touch").hidden = true;
}
function startMatch(rematch = false) {
  if (!stage) return;
  sound.unlock();
  sound.play("select");
  if (rematch) first = 1 - first;
  else first = 0;
  turn = 0;
  scores = [0, 0];
  $("workshop").hidden = true;
  $("arena").hidden = false;
  $("playSlot").append(canvas);
  window.scrollTo(0, 0);
  intro();
}
function skip(label, action) {
  const b = document.createElement("button");
  b.className = "skip";
  b.textContent = label;
  b.onclick = action;
  $("actions").append(b);
}
function intro() {
  setPhase("intro");
  clearKeys();
  stage.setup(wall, ramp, choices[active()]);
  stage.resetCar();
  run = new Run(car(), RAMPS[ramp], wall, (k, v) => sound.play(k, v));
  stage.intro(active(), 0);
  $("overlay").innerHTML =
    '<div class="introtext"><span>DRIVER ' +
    (turn + 1) +
    " OF 2</span><strong>" +
    driver().name +
    "</strong><span>" +
    driver().age +
    " years old · " +
    car().name +
    "</span></div>";
  skip("Skip intro →", countdown);
}
function hud() {
  $("hud").innerHTML =
    '<div class="hudbar"><div class="plate">' +
    avatar(active()) +
    "<div><strong>" +
    driver().name +
    "</strong><br><small>" +
    car().name +
    '</small></div></div><div class="plate"><div><small>SPEED</small><div class="meter"><i id="speed"></i></div></div><div class="score"><span id="points">0</span><small> / ' +
    run.blocks.length +
    "</small></div></div></div>";
  const pause = document.createElement("button");
  pause.className = "pause-btn";
  pause.setAttribute("aria-label", "Pause game");
  pause.title = "Pause game (P)";
  pause.innerHTML = '<span aria-hidden="true">Ⅱ</span>';
  pause.onclick = () => modal();
  $("hud").querySelector(".hudbar > :last-child").append(pause);
  shownScore = -1;
}
function countdown() {
  setPhase("count");
  stage.toy.door.rotation.y = 0;
  stage.toy.occupant.visible = true;
  for (const d of stage.drivers) d.root.visible = false;
  stage.toy.shell.position.y = -run.centerHeight();
  stage.live(run);
  $("overlay").innerHTML = '<div class="centertext" id="counter">3</div>';
  hud();
  $("actions").innerHTML =
    '<div class="keyhint">Hold <kbd>Space</kbd> for GO! &nbsp; <kbd>←</kbd> <kbd>→</kbd> Steer</div>';
  count = 3;
  sound.play("count");
}
function beginRun() {
  setPhase("drive");
  hud();
  $("overlay").innerHTML = '<div class="centertext" id="go">GO!</div>';
  $("actions").innerHTML =
    '<div class="keyhint"><kbd>Space</kbd> Throttle &nbsp; <kbd>←</kbd> <kbd>→</kbd> Steer / twist &nbsp; <kbd>P</kbd> Pause</div>';
  $("touch").hidden = !matchMedia("(pointer:coarse)").matches;
  sound.play("go");
  slideAt = 0;
}
function replay() {
  scores[active()] = run.score;
  setPhase("replay");
  clearKeys();
  const end = run.frames.at(-1).t,
    firstFrame = run.frames[0].t;
  const event =
    run.firstHit ??
    run.wallPass?.t ??
    run.fallTime ??
    Math.min(end, run.takeoff + 1);
  clips = [
    {
      start: Math.max(firstFrame, run.takeoff - 0.55),
      end: Math.min(end, event + 0.48),
      rate: 0.88,
      label: "Side view",
    },
    {
      start: Math.max(firstFrame, event - 0.36),
      end: Math.min(end, event + 0.6),
      rate: 0.33,
      label:
        run.firstHit === null ? "Slow-motion flight" : "Slow-motion impact",
    },
    {
      start: Math.min(end, event + 0.45),
      end,
      rate: 1,
      label: run.firstHit === null ? "Course view" : "Scatter view",
    },
  ];
  shot = 0;
  replayTime = clips[0].start;
  hud();
  $("points").textContent = run.score;
  $("hud").insertAdjacentHTML(
    "beforeend",
    '<div class="replaytag" id="replayLabel"></div>',
  );
  skip("Skip replay →", afterReplay);
  replayLabel();
}
function replayLabel() {
  $("replayLabel").textContent =
    "↻  REPLAY  ·  " + clips[shot].label.toUpperCase();
}
function afterReplay() {
  if (turn === 1) {
    results();
    return;
  }
  setPhase("handoff");
  const next = DRIVERS[1 - active()];
  $("overlay").innerHTML =
    '<div class="scrim"><div class="result"><div class="kicker">First run complete</div><h2>' +
    driver().name +
    " knocked down " +
    run.score +
    "!</h2><p>" +
    run.score +
    " of " +
    run.blocks.length +
    " blocks with the " +
    car().name.toLowerCase() +
    ".</p><p>" +
    run.outcome() +
    '</p><img alt="" src="' +
    stage.thumbs[choices[1 - active()]] +
    '"><p>Pass the keyboard to ' +
    next.name +
    '.</p><button class="primary" id="nextDriver">' +
    next.name +
    ", ready? →</button></div></div>";
  $("nextDriver").onclick = () => {
    turn = 1;
    intro();
  };
  $("nextDriver").focus({ preventScroll: true });
}
function results() {
  setPhase("results");
  sound.play("win");
  const winner =
    scores[0] === scores[1]
      ? "It’s a tie!"
      : DRIVERS[scores[0] > scores[1] ? 0 : 1].name + " wins!";
  $("overlay").innerHTML =
    '<div class="scrim"><div class="result"><span class="checkered"></span><h2>' +
    winner +
    "</h2><p>" +
    WALLS[wall].name +
    " · " +
    RAMPS[ramp].name +
    "</p>" +
    DRIVERS.map(
      (d, i) =>
        '<div class="resultrow">' +
        avatar(i) +
        '<img class="resultcar" alt="" src="' +
        stage.thumbs[choices[i]] +
        '"><div>' +
        d.name +
        "<small>" +
        CARS[choices[i]].name +
        "</small></div><strong>" +
        scores[i] +
        " / " +
        run.blocks.length +
        "</strong></div>",
    ).join("") +
    '<button class="primary" id="rematch">Rematch ↻</button><button class="secondary" id="change">Change course</button></div></div>';
  const celebration = document.createElement("div");
  celebration.className = "confetti";
  celebration.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 32; i++) {
    const paper = document.createElement("i");
    paper.style.left = ((i * 37) % 100) + "%";
    paper.style.background = ["#f6bc4f", "#ec6943", "#309387", "#f7edce"][
      i % 4
    ];
    paper.style.animationDelay = (i % 9) * 0.11 + "s";
    paper.style.animationDuration = 1.9 + (i % 6) * 0.21 + "s";
    celebration.append(paper);
  }
  $("overlay").append(celebration);
  $("rematch").onclick = () => startMatch(true);
  $("change").onclick = workshop;
  $("rematch").focus({ preventScroll: true });
}
function workshop() {
  setPhase("setup");
  clearKeys();
  $("arena").hidden = true;
  $("workshop").hidden = false;
  $("previewSlot").append(canvas);
  garage();
  preview();
  $("start").focus({ preventScroll: true });
}
function modal(help = false) {
  if ($("dialog").open) return;
  paused = true;
  clearKeys();
  sound.quiet();
  $("dialogBody").innerHTML = help
    ? '<div class="kicker">Driving school</div><h2>How to play</h2><p>Guto and Nanda each get one jump on the same course. Knock down the most blocks to win.</p><p>Hold <kbd>Space</kbd> to accelerate. Release to coast. The ramp launches your toy automatically.</p><p>Use <kbd>←</kbd> and <kbd>→</kbd> to steer on the table and twist in the air. Try hitting a support or turning broadside.</p><p>Touching a block is only the start. It scores once when it tips, drops or slides half a block width.</p><button class="primary" id="dismiss">Got it</button>'
    : '<div class="kicker">Pit stop</div><h2>Game paused</h2><p>Your turn will pick up right here.</p><button class="primary" id="dismiss">Resume</button> <button class="secondary" id="quit">End match</button>';
  $("dialog").showModal();
  $("dismiss").onclick = () => $("dialog").close();
  if ($("quit"))
    $("quit").onclick = () => {
      $("dialog").close();
      workshop();
    };
}
$("dialog").onclose = () => {
  paused = false;
  previous = performance.now();
};
$("help").onclick = () => modal(true);
$("start").onclick = () => startMatch(false);
const keyMap = { Space: "gas", ArrowLeft: "left", ArrowRight: "right" };
window.addEventListener("keydown", (e) => {
  if ($("dialog").open || phase === "setup") return;
  if (["count", "drive"].includes(phase) && keyMap[e.code]) {
    e.preventDefault();
    keys[keyMap[e.code]] = true;
  }
  if (e.repeat) return;
  if (
    ["intro", "count", "drive", "replay"].includes(phase) &&
    (e.code === "KeyP" || e.code === "Escape")
  ) {
    e.preventDefault();
    modal();
  }
});
window.addEventListener("keyup", (e) => {
  if (keyMap[e.code]) keys[keyMap[e.code]] = false;
});
for (const b of $("touch").children) {
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    keys[b.dataset.drive] = true;
  };
  b.onpointerup =
    b.onlostpointercapture =
    b.onpointercancel =
      () => (keys[b.dataset.drive] = false);
}
function loseFocus() {
  clearKeys();
  if (["intro", "count", "drive", "replay"].includes(phase)) modal();
}
window.addEventListener("blur", loseFocus);
document.addEventListener("visibilitychange", () => {
  sound.focus(!document.hidden);
  if (document.hidden) loseFocus();
  previous = performance.now();
});
window.addEventListener("resize", () => {
  dirty = true;
});
function frame(now) {
  const dt = Math.min(0.16, Math.max(0, (now - previous) / 1000));
  previous = now;
  if (!paused && !document.hidden && stage) {
    time += dt;
    if (phase === "setup") {
      if (dirty) {
        stage.preview();
        dirty = false;
      }
    } else if (phase === "intro") {
      stage.intro(active(), time);
      if (time >= 4.15) countdown();
    } else if (phase === "count") {
      const n = Math.max(0, 3 - Math.floor(time));
      if (n !== count && n) {
        count = n;
        $("counter").textContent = n;
        sound.play("count");
      }
      if (!n) beginRun();
      else if (dirty) {
        stage.live(run);
        dirty = false;
      }
    } else if (phase === "drive") {
      acc += dt * 0.85;
      while (acc >= STEP && !run.done) {
        run.tick(keys);
        acc -= STEP;
      }
      stage.live(run);
      $("speed").style.width =
        Math.min(100, (100 * run.speed) / car().speed) + "%";
      if (run.score !== shownScore) {
        shownScore = run.score;
        $("points").textContent = run.score;
      }
      if (time > 0.6 && $("go")) $("go").remove();
      if (!run.launched) {
        sound.drive(run.speed, keys.gas, choices[active()]);
        if (
          (keys.left || keys.right) &&
          run.speed > 8 &&
          time - slideAt > 0.18
        ) {
          sound.play("slide");
          slideAt = time;
        }
      } else sound.quiet();
      if (run.done) replay();
    } else if (phase === "replay") {
      const clip = clips[shot],
        prev = replayTime;
      replayTime = Math.min(clip.end, replayTime + dt * clip.rate);
      stage.replay(run, replayTime, shot);
      for (const e of run.sounds)
        if (e.t > prev && e.t <= replayTime)
          sound.play(e.kind, e.strength * 0.72);
      if (replayTime >= clip.end) {
        if (++shot === clips.length) afterReplay();
        else {
          replayTime = clips[shot].start;
          replayLabel();
        }
      }
    }
  }
  requestAnimationFrame(frame);
}
$("previewSlot").append(canvas);
selectors();
try {
  stage = new Stage(canvas);
  preview();
} catch (error) {
  console.error(error);
  $("start").disabled = true;
  $("preview").insertAdjacentHTML(
    "beforeend",
    '<p class="hint-error">The 3D workshop needs WebGL 2. Enable browser graphics acceleration, then reload to play.</p>',
  );
}
garage();
requestAnimationFrame(frame);
