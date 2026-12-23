/* Draws the Trainer in 3D with plain WebGL: no libraries, no image files.
 *
 *   const trainer = new Trainer();
 *   trainer.draw(canvas2d, { id, side, amount, time, turn })
 *   trainer.look = { build: "trainer2", outfit: "green" }   // see BUILDS and OUTFITS
 *
 * A pose from poses.js becomes a skeleton (solve), the skeleton becomes a
 * smooth mesh (Mesh), and one shared WebGL canvas renders it. The result is
 * copied to whichever 2D canvas asked for it, so thumbnails and the player
 * share a single Trainer.
 */

const LOOK = {
  skin: [0.97, 0.96, 0.945], hair: [0.31, 0.265, 0.25],
  pants: [0.36, 0.335, 0.335], shorts: [0.2, 0.2, 0.215], grey: [0.49, 0.5, 0.52],
  lips: [0.78, 0.5, 0.47], cushion: [0.56, 0.45, 0.41], wood: [0.8, 0.68, 0.55],
};

/* The clothes you can pick. `glow` recolors the warm spot when it would get lost against the top. */
const OUTFITS = {
  blue: { name: "Blue", top: [0.2, 0.6, 0.8] },
  red: { name: "Red", top: [0.85, 0.29, 0.31], glow: [1, 0.78, 0.25] },
  green: { name: "Green", top: [0.47, 0.72, 0.38] },
  yellow: { name: "Yellow", top: [0.91, 0.8, 0.27] },
  purple: { name: "Purple", top: [0.51, 0.36, 0.76] },
  pink: { name: "Pink", top: [0.91, 0.59, 0.84], glow: [1, 0.78, 0.25] },
};
// Where the air goes in and out, measured from the middle of the head
const MOUTH = [0, -0.066, 0.1], NOSTRILS = [[0.011, -0.03, 0.106], [-0.011, -0.03, 0.106]];
const GLOW = [0.93, 0.47, 0.38];

/* ---------- small vector and rotation helpers ---------- */
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.sqrt(dot(a, a));
const unit = (a) => mul(a, 1 / (len(a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

/* Rotations are three axis vectors: [x axis, y axis, z axis]. */
const turnBy = (R, v) => add(add(mul(R[0], v[0]), mul(R[1], v[1])), mul(R[2], v[2]));
const compose = (A, B) => B.map((axis) => turnBy(A, axis));
function rotation([bend, side, twist]) {
  const r = Math.PI / 180;
  const cx = Math.cos(bend * r), sx = Math.sin(bend * r);
  const cz = Math.cos(-side * r), sz = Math.sin(-side * r);
  const cy = Math.cos(twist * r), sy = Math.sin(twist * r);
  const X = [[1, 0, 0], [0, cx, sx], [0, -sx, cx]];
  const Z = [[cz, sz, 0], [-sz, cz, 0], [0, 0, 1]];
  const Y = [[cy, 0, -sy], [0, 1, 0], [sy, 0, cy]];
  return compose(Y, compose(Z, X));
}

/* ---------- pose -> skeleton ---------- */
const UPPER_ARM = 0.275, FOREARM = 0.245, PALM = 0.06;
const THIGH = 0.425, SHIN = 0.43;
const SPINE = 0.46, SPINE_STEPS = 14;
const HIP_HEIGHT = 0.545;

/* Finds the middle joint of a two-bone limb. */
function bendJoint(start, end, a, b, pole) {
  const line = sub(end, start);
  const d = Math.min(len(line), (a + b) * 0.998);
  const dir = unit(line);
  const along = (a * a - b * b + d * d) / (2 * d);
  const out = unit(sub(pole, mul(dir, dot(pole, dir))));
  const joint = add(start, add(mul(dir, along), mul(out, Math.sqrt(Math.max(0, a * a - along * along)))));
  return [joint, add(start, mul(dir, d))];
}

function solve(from, to, w, breath, shoulders = 0.168) {
  const A = { ...NEUTRAL, ...from }, B = { ...NEUTRAL, ...to };
  const num = (k) => mix(A[k], B[k], w), vec = (k) => lerp3(A[k], B[k], w);

  const hips = [0, HIP_HEIGHT, num("slide")];
  const hipRot = rotation(vec("hip")), curve = vec("curve"), neck = vec("neck");
  curve[0] -= breath * 0.8;

  const spine = [{ p: add(hips, [0, 0, -0.01]), R: hipRot }];
  for (let i = 1; i <= SPINE_STEPS; i++) {
    const R = compose(hipRot, rotation(mul(curve, i / SPINE_STEPS)));
    spine.push({ p: add(spine[i - 1].p, mul(R[1], SPINE / SPINE_STEPS)), R });
  }
  const chest = spine[SPINE_STEPS];

  const neckMid = compose(chest.R, rotation(mul(neck, 0.5)));
  const headRot = compose(chest.R, rotation(neck));
  const skull = add(add(chest.p, mul(neckMid[1], 0.07)), mul(chest.R[2], num("tuck") + 0.008));
  const head = { p: add(skull, turnBy(headRot, [0, 0.095, 0.018])), R: headRot };

  const place = (space, v) =>
    space === "c" ? add(chest.p, turnBy(chest.R, v)) : space === "h" ? add(head.p, turnBy(head.R, v)) : v;
  const aim = (space, v) => (space === "c" ? turnBy(chest.R, v) : space === "h" ? turnBy(head.R, v) : v);

  const arm = (key, sign) => {
    const shoulder = place("c", [sign * shoulders, -0.05 + num("shrug") + breath * 0.004, num("round")]);
    const reach = (hand) => {
      const dir = unit(aim(hand.s, hand.dir));
      const wristGoal = sub(place(hand.s, hand.at), mul(dir, PALM));
      let elbow, wrist;
      if (hand.el) {
        elbow = add(shoulder, mul(unit(sub(place(hand.s, hand.el), shoulder)), UPPER_ARM));
        wrist = wristGoal;
      } else {
        [elbow, wrist] = bendJoint(shoulder, wristGoal, UPPER_ARM, FOREARM, aim(hand.s, hand.pole));
      }
      return { elbow, wrist, dir, palm: unit(aim(hand.s, hand.palm)), curl: hand.curl || 0 };
    };
    const a = reach(A[key]), b = reach(B[key]);
    // Swing the elbow and wrist out a little mid-move so arms travel around the body.
    const swing = [sign * 0.12 * 4 * w * (1 - w) * Math.min(1, len(sub(a.wrist, b.wrist)) * 2.5), 0, 0];
    let elbow = add(lerp3(a.elbow, b.elbow, w), swing);
    elbow = add(shoulder, mul(unit(sub(elbow, shoulder)), UPPER_ARM));
    const wristGoal = add(lerp3(a.wrist, b.wrist, w), swing);
    const wrist = add(elbow, mul(unit(sub(wristGoal, elbow)), FOREARM));
    return { shoulder, elbow, wrist, dir: unit(lerp3(a.dir, b.dir, w)), palm: lerp3(a.palm, b.palm, w), curl: mix(a.curl, b.curl, w), sign };
  };

  const leg = (key, sign) => {
    const hip = add(hips, turnBy(hipRot, [sign * 0.09, 0, 0.01]));
    const goal = lerp3(A[key].at, B[key].at, w);
    const [knee, ankle] = bendJoint(hip, goal, THIGH, SHIN, lerp3(A[key].pole, B[key].pole, w));
    return { hip, knee, ankle, dir: unit(lerp3(A[key].dir, B[key].dir, w)) };
  };

  return { belly: num("belly"), purse: num("purse"), spine, chest, neckMid, skull, head, place, arms: [arm("L", 1), arm("R", -1)], legs: [leg("footL", 1), leg("footR", -1)] };
}

/* ---------- skeleton -> mesh ---------- */
class Mesh {
  constructor() { this.pos = []; this.col = []; this.idx = []; }

  /* A sheet of points: `rings` rows that each close into a loop of `n` points.
   * `color` is one color, or color(row, angle) for a pattern. */
  loft(rings, n, color, point) {
    const base = this.pos.length / 3;
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < n; j++) {
        const angle = (j / n) * 2 * Math.PI;
        this.pos.push(...point(i, angle));
        this.col.push(...(typeof color === "function" ? color(i, angle) : color));
        if (i) {
          const a = base + (i - 1) * n + j, b = base + (i - 1) * n + ((j + 1) % n);
          this.idx.push(a, b, a + n, b, b + n, a + n);
        }
      }
    }
  }

  /* A rounded tube along `path`. radius(t) gives one radius, or [wide, thick] with `wide` as the wide axis.
   * `dome` is how far the far end bulges: 1 = round, near 0 = flat, like a hem. */
  tube(path, radius, color, wide, n = 14, dome = 1) {
    const rings = [];
    const size = (t) => { const r = radius(t); return Array.isArray(r) ? r : [r, r]; };
    let side = wide || (Math.abs(unit(sub(path[1], path[0]))[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0]);
    const last = path.length - 1;
    path.forEach((p, i) => {
      const T = unit(sub(path[Math.min(last, i + 1)], path[Math.max(0, i - 1)]));
      side = unit(sub(side, mul(T, dot(side, T))));
      const [a, b] = size(i / last), V = cross(T, side), U = side;
      const cap = (sign) => [90, 75, 55, 35, 15].forEach((deg, k, all) => {
        const r = ((sign < 0 ? deg : all[4 - k]) * Math.PI) / 180, m = Math.min(a, b);
        rings.push([add(p, mul(T, sign * m * (sign > 0 ? dome : 1) * Math.sin(r))), U, V, a * Math.cos(r), b * Math.cos(r)]);
      });
      if (i === 0) cap(-1);
      rings.push([p, U, V, a, b]);
      if (i === last) cap(1);
    });
    this.loft(rings.length, n, color, (i, a) => {
      const [p, U, V, ru, rv] = rings[i];
      return add(p, add(mul(U, Math.cos(a) * ru), mul(V, Math.sin(a) * rv)));
    });
  }

  /* A sphere pushed into shape by shape(x, y, z) -> point. */
  ball(color, shape, rows = 26, n = 32) {
    this.loft(rows, n, color, (i, a) => {
      const v = (i / (rows - 1)) * Math.PI;
      return shape(Math.sin(v) * Math.cos(a), Math.cos(v), Math.sin(v) * Math.sin(a));
    });
  }

  /* A soft-edged box. */
  box(color, centre, half, round = 0.22) {
    const f = (v) => Math.sign(v) * Math.pow(Math.abs(v), round);
    this.ball(color, (x, y, z) => {
      const r = Math.hypot(x, z) || 1e-6;
      return add(centre, [f(x / r) * f(r) * half[0], f(y) * half[1], f(z / r) * f(r) * half[2]]);
    }, 24, 40);
  }

  finish() {
    const normal = new Float32Array(this.pos.length), P = this.pos;
    for (let i = 0; i < this.idx.length; i += 3) {
      const [a, b, c] = [this.idx[i] * 3, this.idx[i + 1] * 3, this.idx[i + 2] * 3];
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
      const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const k of [a, b, c]) { normal[k] += nx; normal[k + 1] += ny; normal[k + 2] += nz; }
    }
    return { pos: new Float32Array(P), normal, col: new Float32Array(this.col), idx: new Uint16Array(this.idx) };
  }
}

/* A limb path with a rounded corner at the middle joint. */
function limbPath(a, joint, b, bendSize, steps = 7) {
  const near = add(joint, mul(unit(sub(a, joint)), bendSize)), far = add(joint, mul(unit(sub(b, joint)), bendSize));
  const path = [];
  for (let i = 0; i < steps; i++) path.push(lerp3(a, near, i / steps));
  for (let i = 0; i <= steps; i++) { const t = i / steps; path.push(lerp3(lerp3(near, joint, t), lerp3(joint, far, t), t)); }
  for (let i = 1; i <= steps; i++) path.push(lerp3(far, b, i / steps));
  return path;
}

/* Smoothly reads a value from [position, value, value...] stops. */
function profile(stops, t) {
  let i = 1;
  while (i < stops.length - 1 && t > stops[i][0]) i++;
  const a = stops[i - 1], b = stops[i], span = b[0] - a[0], k = Math.min(1, Math.max(0, (t - a[0]) / span));
  const before = stops[i - 2] || a, after = stops[i + 1] || b;
  return a.slice(1).map((v, j) => {
    const w = b[j + 1];
    const m0 = (span * (w - before[j + 1])) / (b[0] - before[0]), m1 = (span * (after[j + 1] - v)) / (after[0] - a[0]);
    return ((2 * k - 3) * k * k + 1) * v + ((k - 2) * k + 1) * k * m0 + (3 - 2 * k) * k * k * w + (k - 1) * k * k * m1;
  });
}

const ARM = [[0, 0.046], [0.12, 0.047], [0.32, 0.041], [0.5, 0.034], [0.64, 0.036], [1, 0.0235]];
const LEG = [[0, 0.086], [0.25, 0.08], [0.46, 0.056], [0.54, 0.052], [0.68, 0.054], [0.92, 0.032], [1, 0.032]];
const PANTS = [[0, 0.094], [0.3, 0.086], [0.6, 0.064], [0.68, 0.061], [1, 0.063]];
const TORSO = [
  [-0.2, 0.1, 0.075, 0], [-0.1, 0.158, 0.112, -0.005], [0.02, 0.168, 0.12, -0.01], [0.18, 0.146, 0.104, 0],
  [0.36, 0.122, 0.09, 0.004], [0.56, 0.135, 0.102, 0.012], [0.74, 0.152, 0.11, 0.014], [0.88, 0.152, 0.092, 0.006],
  [0.96, 0.118, 0.07, 0], [1.02, 0.07, 0.055, 0], [1.05, 0.05, 0.047, 0],
];

const TORSO_2 = [
  [-0.2, 0.098, 0.075, 0], [-0.1, 0.15, 0.109, -0.005], [0.02, 0.158, 0.115, -0.008], [0.18, 0.146, 0.104, 0],
  [0.36, 0.137, 0.097, 0.004], [0.56, 0.152, 0.106, 0.011], [0.74, 0.172, 0.114, 0.013], [0.88, 0.17, 0.096, 0.006],
  [0.96, 0.13, 0.074, 0], [1.02, 0.078, 0.06, 0], [1.05, 0.056, 0.052, 0],
];

/* The two Trainers share every pose; only these measurements and their clothes differ.
 * shoulders = half their width; arm, leg, neck = thickness; jaw = how much the face narrows */
const BUILDS = {
  trainer1: { name: "Trainer 1", torso: TORSO, shoulders: 0.168, arm: 1, leg: 1, neck: 0.05, jaw: 0.3 },
  trainer2: { name: "Trainer 2", torso: TORSO_2, shoulders: 0.182, arm: 1.2, leg: 1.07, neck: 0.058, jaw: 0.2 },
};

function buildBody(sk, look) {
  const m = new Mesh();
  const second = look.build === "trainer2", build = BUILDS[look.build], accent = OUTFITS[look.outfit].top;
  // Blue is a grey shirt with blue sides; the other shirts are colored with grey sides.
  const shirt = second && look.outfit === "blue" ? LOOK.grey : accent;
  const panel = shirt === accent ? LOOK.grey : accent;
  const pants = second ? LOOK.shorts : LOOK.pants;

  const torso = (from, to, grow, color, rings = 26, n = 28) => m.loft(rings, n, color, (i, a) => {
    const t = mix(from, to, i / (rings - 1));
    const at = Math.min(SPINE_STEPS, Math.max(0, t * SPINE_STEPS));
    const k = Math.min(SPINE_STEPS - 1, Math.floor(at)), f = at - k;
    const s0 = sk.spine[k], s1 = sk.spine[k + 1];
    const R = s0.R.map((axis, j) => lerp3(axis, s1.R[j], f));
    const centre = add(lerp3(s0.p, s1.p, f), mul(R[1], (t - at / SPINE_STEPS) * SPINE));
    const [rx, rz, dz] = profile(build.torso, t);
    // A breath in: the belly swells forward, and the ribs follow a little
    const swell = sk.belly * (0.05 * Math.exp(-((t - 0.32) ** 2) / 0.03) + 0.01 * Math.exp(-((t - 0.72) ** 2) / 0.02)) * Math.max(0, Math.sin(a));
    return add(centre, add(mul(R[0], Math.cos(a) * (rx + grow)), mul(R[2], Math.sin(a) * (rz + grow) + dz + swell)));
  });
  torso(-0.2, 0.2, 0.002, pants);
  if (second) {
    const sides = (row, a) => {
      const edge = mix(0.9, 0.74, ease(row / 22)) + 0.4 * ease((row - 23) / 6);   // widest at the armpit, gone by the collar
      return lerp3(shirt, panel, ease((Math.abs(Math.cos(a)) - edge) / 0.07 + 0.5));
    };
    torso(0.15, 1.05, 0.006, sides, 34, 72);
    torso(0.12, 0.155, 0.009, accent, 4);   // waistband stripe
  } else {
    torso(0.1, 1.05, 0.006, shirt, 34);
  }

  // Neck
  const neckBase = sk.place("c", [0, -0.03, 0]);
  m.tube([neckBase, sk.chest.p, lerp3(sk.chest.p, sk.skull, 0.55), sk.skull, add(sk.skull, mul(sk.head.R[1], 0.03))],
    (t) => build.neck - 0.007 * ease(t * 2), LOOK.skin, null, 20);

  // Head: a blank face with just a hint of a nose, so you can see where it points
  const headPoint = (x, y, z, grow) => {
    const jaw = y < 0 ? 1 - build.jaw * y * y : 1;
    const nose = z > 0 ? 0.0125 * Math.exp(-((x * x) / 0.022 + (y + 0.12) ** 2 / 0.04)) + 0.009 * Math.exp(-((x * x) / 0.08 + (y + 0.8) ** 2 / 0.03)) : 0;
    const eyes = 0.0045 * Math.exp(-((Math.abs(x) - 0.33) ** 2 / 0.03 + (y - 0.06) ** 2 / 0.012)) * (z > 0 ? 1 : 0);
    return add(sk.head.p, turnBy(sk.head.R, [x * 0.081 * jaw * grow, y * 0.117 * grow, z * 0.096 * (y < 0 ? 1 - 0.12 * y * y : 1) * grow + nose - eyes]));
  };
  m.ball(LOOK.skin, (x, y, z) => headPoint(x, y, z, 1), 44, 48);
  m.ball(LOOK.hair, (x, y, z) => {
    const nape = second ? -0.2 : -0.35;
    const inHair = 0.95 * y - 0.72 * z + 0.02 - (y < nape ? (nape - y) * 1.6 : 0);
    // Short hair is squarer on top, with locks brushed up off the forehead.
    const locks = 0.05 * Math.abs(Math.cos(x * 7 + z * 2.5 * Math.sign(x))) * ease(y * 2);
    const quiff = 0.13 * Math.exp(-((y - 0.68) ** 2 / 0.05 + (z - 0.6) ** 2 / 0.12));
    const full = second ? 1.07 + 0.09 * Math.exp(-((y - 0.62) ** 2) / 0.09) + locks + quiff : 1.085;
    return headPoint(x, y, z > 0.9 ? 0.9 : z, mix(0.9, full, ease((inHair + 0.03) / 0.09)));
  }, 60, 64);
  if (!second) m.ball(LOOK.hair, (x, y, z) => add(sk.head.p, turnBy(sk.head.R, [x * 0.043, 0.072 + y * 0.041, -0.112 + z * 0.038])), 14, 18);
  if (sk.purse > 0.02) {   // lips, only while they are pursed
    m.loft(12, 16, LOOK.lips, (i, a) => {
      const around = (i / 11) * 2 * Math.PI, r = 0.0095 + 0.0055 * Math.cos(around);
      const front = mix(0.076, 0.094, sk.purse) + 0.006 * Math.sin(around);
      return add(sk.head.p, turnBy(sk.head.R, [Math.cos(a) * r, MOUTH[1] + Math.sin(a) * r, front]));
    });
  }
  for (const s of [1, -1]) {
    m.ball(LOOK.skin, (x, y, z) => add(sk.head.p, turnBy(sk.head.R, [s * 0.083 + x * 0.009, -0.012 + y * 0.024, 0.004 + z * 0.015])), 10, 12);
  }

  for (const arm of sk.arms) {
    // Shoulder strap of the top, then the arm
    m.tube([sk.place("c", [arm.sign * 0.06, -0.045, 0]), lerp3(sk.place("c", [arm.sign * 0.06, -0.045, 0]), arm.shoulder, 0.5), add(arm.shoulder, mul(unit(sub(sk.chest.p, arm.shoulder)), 0.028))], (t) => mix(0.055, 0.052, t) * mix(1, build.arm, 0.5), shirt);
    const path = limbPath(arm.shoulder, arm.elbow, arm.wrist, 0.05);
    const thick = (t) => profile(ARM, t)[0] * mix(build.arm, 1.08, t);
    m.tube(path, second ? thick : (t) => profile(ARM, t)[0], LOOK.skin);
    if (second) m.tube(path.slice(0, 6), (t) => thick((t * 5) / (path.length - 1)) + 0.006, shirt, null, 14, 0.05);
    buildHand(m, arm);
  }

  for (const leg of sk.legs) {
    const path = limbPath(leg.hip, leg.knee, leg.ankle, 0.085, 9);
    m.tube(path, (t) => profile(LEG, t)[0] * build.leg, LOOK.skin, null, 18);
    if (second) {
      const cut = 11;   // shorts stop just above the knee
      m.tube(path.slice(0, cut), (t) => profile(LEG, (t * (cut - 1)) / (path.length - 1))[0] * build.leg + 0.008, pants, null, 18, 0.05);
    } else {
      m.tube(path.slice(0, Math.round(path.length * 0.83)), (t) => profile(PANTS, t)[0], pants, null, 20);
    }
    buildFoot(m, leg);
  }
  return m.finish();
}

function buildHand(m, { wrist, dir, palm, curl, sign }) {
  palm = unit(sub(palm, mul(dir, dot(palm, dir))));
  const across = cross(dir, palm);
  const at = (d, x, p) => add(wrist, add(mul(dir, d), add(mul(across, x), mul(palm, p))));
  m.tube([at(-0.008, 0, 0), at(0.025, 0, 0), at(0.055, 0, 0), at(0.078, 0, 0)], (t) => [mix(0.024, 0.037, ease(t * 1.6)), mix(0.02, 0.0135, t)], LOOK.skin, across);
  const bend = curl * 1.5;
  [-0.027, -0.009, 0.009, 0.027].forEach((x, i) => {
    const size = [0.92, 1.04, 1, 0.82][sign > 0 ? 3 - i : i] * 0.034;
    const a = at(0.08, x, 0), step = (k) => add(mul(dir, Math.cos(k) * size), mul(palm, Math.sin(k) * size));
    const b = add(a, step(bend * 0.6)), c = add(b, step(bend * 1.4));
    m.tube([a, b, c], (t) => mix(0.0105, 0.0078, t), LOOK.skin, null, 8);
  });
  // cross(dir, palm) points toward the thumb on the right hand and away from it on the left
  const thumb = -sign;
  m.tube([at(0.02, thumb * 0.022, 0.004), at(0.05, thumb * 0.046, 0.012), at(0.078, thumb * 0.052, 0.018)], (t) => mix(0.0135, 0.0095, t), LOOK.skin, null, 8);
}

function buildFoot(m, { knee, ankle, dir }) {
  const shin = unit(sub(ankle, knee));
  const sole = unit(sub(shin, mul(dir, dot(shin, dir))));
  const across = cross(dir, sole);
  const at = (d, s) => add(ankle, add(mul(dir, d), mul(sole, s)));
  m.tube([at(-0.032, 0.036), at(0.0, 0.03), at(0.05, 0.034), at(0.1, 0.045), at(0.15, 0.052)],
    (t) => profile([[0, 0.03, 0.034], [0.3, 0.034, 0.038], [0.7, 0.044, 0.026], [1, 0.036, 0.014]], t), LOOK.skin, across, 18);
}

function buildChair() {
  const m = new Mesh();
  m.box(LOOK.cushion, [0, 0.425, 0.05], [0.235, 0.036, 0.23], 0.25);
  // Curved backrest
  m.tube([-1, -0.6, -0.2, 0.2, 0.6, 1].map((x) => [x * 0.19, 0.82, -0.255 + 0.045 * x * x]), () => [0.075, 0.02], LOOK.cushion, [0, 1, 0], 22);
  for (const s of [1, -1]) {
    m.tube([[s * 0.16, 0.4, -0.13], [s * 0.165, 0.6, -0.2], [s * 0.165, 0.82, -0.245]], () => 0.0135, LOOK.wood);
    m.tube([[s * 0.17, 0.4, 0.2], [s * 0.215, 0.015, 0.25]], (t) => mix(0.018, 0.012, t), LOOK.wood);
    m.tube([[s * 0.17, 0.4, -0.12], [s * 0.215, 0.015, -0.21]], (t) => mix(0.018, 0.012, t), LOOK.wood);
  }
  return m.finish();
}

/* Soft shadow on the floor: dark in the middle, clear at the rim. */
function buildShadow() {
  const pos = [], col = [], normal = [], idx = [], n = 40;
  for (let ring = 0; ring <= 4; ring++) for (let j = 0; j < n; j++) {
    const a = (j / n) * 2 * Math.PI, r = ring / 4;
    pos.push(Math.cos(a) * r * 0.5, 0, 0.14 + Math.sin(a) * r * 0.6);
    normal.push(0, 1, 0); col.push(-0.26 * (1 - ease(r)) , 0, 0);
    if (ring) { const b = (ring - 1) * n + j, c = (ring - 1) * n + ((j + 1) % n); idx.push(b, c, b + n, c, c + n, b + n); }
  }
  return { pos: new Float32Array(pos), normal: new Float32Array(normal), col: new Float32Array(col), idx: new Uint16Array(idx) };
}

/* ---------- drawing ---------- */
const VERTEX = `
attribute vec3 pos, normal, col;
uniform mat4 view, proj; uniform float mirror;
varying vec3 n, c, e, w;
void main() {
  vec3 flip = vec3(mirror, 1.0, 1.0);
  w = pos;
  vec4 v = view * vec4(pos * flip, 1.0);
  n = (view * vec4(normal * flip, 0.0)).xyz; c = col; e = v.xyz;
  gl_Position = proj * v;
}`;
const FRAGMENT = `
precision mediump float;
varying vec3 n, c, e, w;
uniform vec4 glow[2]; uniform float glowAmount; uniform vec3 glowColor;
void main() {
  if (c.g + c.b < 0.001) { gl_FragColor = vec4(vec3(0.16, 0.11, 0.1) * max(-c.r, 0.0), max(-c.r, 0.0)); return; }
  vec3 N = normalize(n), V = normalize(-e);
  if (dot(N, V) < 0.0) N = -N;
  float key = max(0.0, dot(N, normalize(vec3(-0.5, 0.75, 0.55))) * 0.75 + 0.25);
  float sky = N.y * 0.5 + 0.5;
  vec3 light = vec3(0.56, 0.545, 0.555) + key * vec3(0.46, 0.45, 0.43) + sky * vec3(0.09, 0.09, 0.1);
  float edge = pow(1.0 - max(0.0, dot(N, V)), 2.6);
  float heat = 0.0;
  for (int i = 0; i < 2; i++) heat = max(heat, 1.0 - smoothstep(0.25, 1.0, distance(w, glow[i].xyz) / max(glow[i].w, 0.001)));
  vec3 base = mix(c, glowColor, heat * glowAmount * 0.75);
  gl_FragColor = vec4(base * min(light, vec3(1.04)) * (1.0 - edge * 0.38), 1.0);
}`;

const MAX_STILLS = 60;   // enough for every screen in one look

class Trainer {
  constructor() {
    this.look = { build: "trainer1", outfit: "blue" };   // who is on screen, and what they wear
    this.stills = new Map();                           // finished pictures, see still()
    this.canvas = document.createElement("canvas");
    const gl = (this.gl = this.canvas.getContext("webgl", { alpha: true, antialias: true, preserveDrawingBuffer: true }));
    this.ready = !!gl;
    if (!gl) return;
    this.canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.ready = false; });
    this.canvas.addEventListener("webglcontextrestored", () => { this.setup(); this.ready = true; });
    this.setup();
  }

  setup() {
    const gl = this.gl, program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program); gl.useProgram(program);
    this.uniform = {};
    for (const name of ["view", "proj", "mirror", "glow", "glowAmount", "glowColor"]) this.uniform[name] = gl.getUniformLocation(program, name);
    this.attribute = ["pos", "normal", "col"].map((name) => [name, gl.getAttribLocation(program, name)]);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.shadow = this.upload(buildShadow());
    this.chair = this.upload(buildChair());
    this.body = this.upload(buildBody(solve({}, {}, 0, 0), this.look));
  }

  upload(data, slot) {
    const gl = this.gl;
    slot = slot || { pos: gl.createBuffer(), normal: gl.createBuffer(), col: gl.createBuffer(), idx: gl.createBuffer() };
    for (const key of ["pos", "normal", "col"]) { gl.bindBuffer(gl.ARRAY_BUFFER, slot[key]); gl.bufferData(gl.ARRAY_BUFFER, data[key], gl.DYNAMIC_DRAW); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, slot.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.idx, gl.DYNAMIC_DRAW);
    slot.count = data.idx.length;
    return slot;
  }

  paint(slot) {
    const gl = this.gl;
    for (const [name, location] of this.attribute) {
      gl.bindBuffer(gl.ARRAY_BUFFER, slot[name]);
      gl.enableVertexAttribArray(location); gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 0, 0);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, slot.idx);
    gl.drawElements(gl.TRIANGLES, slot.count, gl.UNSIGNED_SHORT, 0);
  }

  static camera(id, side) {
    const cam = (POSES[id] || {}).cam || BODY_CAM;
    return side ? [-cam[0], cam[1], cam[2], cam[3]] : cam;
  }

  /* Draws a picture that doesn't move. Each one is modelled once per look and size,
   * then kept in memory, so going back to a screen only has to copy it. */
  still(target, id) {
    const { width, height } = target;
    if (!width || !height) return;
    const key = [this.look.build, this.look.outfit, id, width, height].join();
    let picture = this.stills.get(key);
    if (picture) {
      this.stills.delete(key);   // put back below as the most recently used
    } else {
      const period = (POSES[id] || {}).period || 0;
      picture = document.createElement("canvas");
      picture.width = width; picture.height = height;
      if (!this.draw(picture, { id, amount: id === "rest" ? 0 : 1, time: period * 0.4 })) return;
    }
    this.stills.set(key, picture);
    if (this.stills.size > MAX_STILLS) this.stills.delete(this.stills.keys().next().value);
    const ctx = target.getContext("2d");
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(picture, 0, 0);
  }

  /* id      stretch to show        side    0 = as written, 1 = mirrored
   * amount  0 = sitting normally, 1 = fully in the stretch
   * time    seconds, drives moving stretches and breathing
   * turn    true once a stretch should change direction (breathing: see poses.js)
   * cam     optional camera, otherwise the stretch's own */
  draw(target, { id, side = 0, amount = 1, time = 0, turn = false, cam, glow = amount }) {
    if (!this.ready) return false;
    const gl = this.gl, { width, height } = target;
    if (!width || !height) return false;
    // Only ever grow the shared canvas; smaller pictures use a corner of it.
    if (this.canvas.width < width) this.canvas.width = width;
    if (this.canvas.height < height) this.canvas.height = height;

    const stretch = POSES[id] || {};
    const pose = stretch.move ? stretch.move((time / stretch.period) % 1, turn) : stretch.pose || {};
    const sk = solve({}, pose, amount, Math.sin(time * 1.5), BUILDS[this.look.build].shoulders);
    this.upload(buildBody(sk, this.look), this.body);

    const [yaw, pitch, distance, lookY] = cam || Trainer.camera(id, side);
    const cy = Math.cos((yaw * Math.PI) / 180), sy = Math.sin((yaw * Math.PI) / 180);
    const cp = Math.cos((pitch * Math.PI) / 180), sp = Math.sin((pitch * Math.PI) / 180);
    const back = [sy * cp, sp, cy * cp], right = [cy, 0, -sy], up = cross(back, right);
    const eye = add([0, lookY, 0.12], mul(back, distance));
    const f = 1 / Math.tan((15.5 * Math.PI) / 180), aspect = width / height, near = 0.1, far = 10;
    const fit = Math.min(1, aspect);

    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(this.uniform.view, false, [
      right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0,
      -dot(right, eye), -dot(up, eye), -dot(back, eye), 1]);
    gl.uniformMatrix4fv(this.uniform.proj, false, [
      (f * fit) / aspect, 0, 0, 0, 0, f * fit, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
    gl.uniform1f(this.uniform.mirror, side ? -1 : 1);

    const spots = (stretch.glow || []).flatMap(([space, x, y, z, r]) => [...sk.place(space, [x, y, z]), r]);
    while (spots.length < 8) spots.push(...(spots.length ? spots.slice(0, 4) : [0, -9, 0, 0.01]));
    gl.uniform4fv(this.uniform.glow, spots);

    gl.uniform3fv(this.uniform.glowColor, OUTFITS[this.look.outfit].glow || GLOW);
    gl.uniform1f(this.uniform.glowAmount, 0);
    gl.depthMask(false); this.paint(this.shadow); gl.depthMask(true);
    this.paint(this.chair);
    gl.uniform1f(this.uniform.glowAmount, glow);
    this.paint(this.body);

    const ctx = target.getContext("2d");
    ctx.clearRect(0, 0, width, height);
    // Where a point on the head lands in this picture, for drawing air on top of it
    this.onHead = (point) => {
      const v = sub(sk.place("h", point), eye), depth = -dot(v, back);
      return [width * (0.5 + (dot(v, right) * f * fit) / aspect / depth / 2), height * (0.5 - (dot(v, up) * f * fit) / depth / 2)];
    };
    ctx.drawImage(this.canvas, 0, this.canvas.height - height, width, height, 0, 0, width, height);
    return true;
  }
}
