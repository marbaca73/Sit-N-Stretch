/* How the Trainer moves for each stretch.
 *
 * Units are metres and degrees. The Trainer faces +z, up is +y, and the
 * Trainer's own left is +x. Two-sided stretches are written once, for the LEFT
 * label; the right side is mirrored automatically.
 *
 * Body:   hip / curve / neck = [forward bend, bend to left, turn to left]
 *         shrug (shoulders up), round (shoulders forward), slide (sit forward),
 *         tuck (head forward, or back when negative),
 *         belly (0 = breathed out, 1 = full breath), purse (1 = lips pursed)
 * Hands:  L / R = { s: space, at: palm position, dir: where fingers point,
 *         palm: where the palm faces, pole: which way the elbow points,
 *         el: exact elbow position (optional), curl: finger bend }
 *         spaces: w = room, c = chest (from the base of the neck), h = head centre
 * Feet:   footL / footR = { at: ankle, dir: toes, pole: which way the knee points }
 * glow:   [space, x, y, z, radius], the warm spot that shows where to feel it
 * cam:    [angle around, height angle, distance, look-at height]
 */

const flip = (h) => {
  const f = (v) => v && [-v[0], v[1], v[2]];
  return { ...h, at: f(h.at), dir: f(h.dir), palm: f(h.palm), pole: f(h.pole), el: f(h.el) };
};
const both = (h) => ({ L: h, R: flip(h) });
const wave = (p) => 0.5 - 0.5 * Math.cos(p * 2 * Math.PI);               // 0 > 1 > 0
const pulse = (p) => Math.min(1, Math.max(0, 1.6 * wave(p) - 0.15));     // same, with a hold at the top
const mix = (a, b, t) => a + (b - a) * t;

const LAP = { s: "w", at: [0.125, 0.638, 0.27], dir: [-0.15, -0.12, 1], palm: [0, -1, 0], pole: [0.6, -0.3, -0.6], curl: 0.15 };
const SEAT = { s: "w", at: [0.245, 0.475, 0.06], dir: [0, -1, 0.1], palm: [-1, 0, 0], pole: [0.5, 0, -0.8], curl: 0.5 };
const BEHIND_HEAD = { s: "h", at: [0.045, -0.02, -0.115], dir: [-0.85, 0.5, 0], palm: [0, 0, 1], pole: [1, 0, 0.5], curl: 0.15 };
const CLASPED_BACK = { s: "c", at: [0.028, -0.46, -0.3], dir: [-0.15, -1, -0.35], palm: [-1, 0, 0], pole: [0.5, 0, -1], curl: 0.8 };
const STEP = { at: [0.1, 0.085, 0.42], dir: [0.12, -0.12, 1], pole: [0, 1, 0.6] };

const NEUTRAL = {
  hip: [0, 0, 0], curve: [0, 0, 0], neck: [0, 0, 0],
  shrug: 0, round: 0, slide: 0, tuck: 0, belly: 0, purse: 0,
  ...both(LAP), footL: STEP, footR: flip(STEP),
};

const NECK_CAM = [18, 6, 2.05, 0.98];
const BODY_CAM = [28, 9, 3.0, 0.7];

const POSES = {
  "chin-tuck": {
    cam: [72, 4, 2.05, 0.98], period: 6, glow: [["c", 0, 0.06, -0.05, 0.075]],
    move: (p) => { const k = pulse(p); return { tuck: mix(0.03, -0.028, k), neck: [mix(-4, 7, k), 0, 0] }; },
  },
  "side-tilt": {
    cam: NECK_CAM, glow: [["c", -0.07, 0.03, 0, 0.09]],
    pose: { neck: [0, 34, 0], R: flip(SEAT) },
  },
  "ear-to-shoulder": {
    cam: NECK_CAM, glow: [["c", -0.07, 0.03, 0, 0.09]],
    pose: { neck: [0, 38, 0], L: { s: "h", at: [-0.07, 0.085, 0.01], dir: [-0.6, -0.8, 0], palm: [0.8, -0.6, 0], pole: [1, 0.5, 0], curl: 0.2 } },
  },
  "neck-rolls": {
    cam: [12, 4, 2.05, 0.98], period: 9, glow: [["c", 0, 0.05, -0.045, 0.085]],
    move: (p) => { const a = Math.sin(p * 2 * Math.PI) * 1.35; return { neck: [36 * Math.cos(a), 32 * Math.sin(a), 0] }; },
  },
  "scalene": {
    cam: NECK_CAM, glow: [["c", -0.05, 0.05, 0.045, 0.075]],
    pose: {
      neck: [-16, 28, 8],
      R: { s: "c", at: [-0.1, -0.055, 0.095], dir: [0.5, 0.8, 0], palm: [0, 0, -1], pole: [-0.7, -1, 0.1], curl: 0.1 },
      L: { s: "c", at: [-0.085, -0.075, 0.125], dir: [-1, 0.45, 0], palm: [0, 0, -1], pole: [0.7, -1, 0.2], curl: 0.1 },
    },
  },
  "neck-flexion": {
    cam: [58, 6, 2.1, 0.96], glow: [["c", 0, 0.05, -0.05, 0.085]],
    pose: { neck: [42, 0, 0], curve: [10, 0, 0], ...both({ ...BEHIND_HEAD, pole: [0.8, -0.3, 1] }) },
  },
  "neck-turn": {
    cam: [8, 6, 2.05, 0.98], glow: [["c", -0.055, 0.05, 0.02, 0.08]],
    pose: { neck: [0, 0, 62] },
  },
  "nose-to-armpit": {
    cam: [24, 8, 2.1, 0.96], glow: [["c", -0.06, 0.02, -0.04, 0.09]],
    pose: { neck: [34, 8, 40], L: { s: "h", at: [0.062, 0.045, -0.085], dir: [-0.55, 0.45, -0.55], palm: [-0.6, -0.2, 0.75], pole: [1, 0.6, 0.2], curl: 0.2 } },
  },
  "seated-diver": {
    cam: [52, 9, 3.0, 0.78], glow: [["c", 0, -0.05, -0.08, 0.16]],
    pose: {
      hip: [6, 0, 0], curve: [34, 0, 0], neck: [40, 0, 0], round: 0.04,
      L: { s: "w", at: [0.012, 0.93, 0.75], dir: [-0.12, -0.05, 1], palm: [0, -1, 0], pole: [1, -0.4, 0] },
      R: { s: "w", at: [-0.012, 0.9, 0.73], dir: [0.12, -0.05, 1], palm: [0, -1, 0], pole: [-1, -0.4, 0] },
    },
  },

  "chest-opener": {
    cam: [58, 8, 2.6, 0.8], glow: [["c", 0.055, -0.055, 0.09, 0.115], ["c", -0.055, -0.055, 0.09, 0.115]],
    pose: { slide: 0.09, curve: [-14, 0, 0], neck: [-8, 0, 0], round: -0.025, ...both(CLASPED_BACK) },
  },
  "cactus-arms": {
    cam: [24, 8, 2.6, 0.84], period: 7, glow: [["c", 0.055, -0.055, 0.09, 0.115], ["c", -0.055, -0.055, 0.09, 0.115]],
    move: (p) => {
      const z = mix(0.05, -0.1, pulse(p));
      return { curve: [mix(0, -8, pulse(p)), 0, 0], round: z / 5, ...both({ s: "c", el: [0.44, -0.06, z], at: [0.45, 0.27, z], dir: [0, 1, 0], palm: [0, 0, 1], pole: [1, -1, 0] }) };
    },
  },
  "elbows-wide": {
    cam: [28, 8, 2.4, 0.88], glow: [["c", 0.055, -0.055, 0.09, 0.115], ["c", -0.055, -0.055, 0.09, 0.115]],
    pose: { curve: [-10, 0, 0], neck: [-8, 0, 0], round: -0.02, ...both({ ...BEHIND_HEAD, pole: [1, 0.1, -0.5] }) },
  },
  "one-arm-chest": {
    cam: [4, 8, 3.1, 0.8], glow: [["c", 0.125, -0.05, 0.06, 0.11]],
    pose: { curve: [-3, 0, -22], neck: [0, 0, -28], L: { s: "c", at: [0.68, -0.04, -0.16], dir: [1, 0, -0.35], palm: [0.3, 0, 1], pole: [0, -1, -0.4] } },
  },
  "side-bend": {
    cam: [10, 7, 2.75, 0.84], glow: [["c", -0.13, -0.2, 0, 0.14]],
    pose: {
      curve: [0, 32, 0], neck: [0, 8, 0],
      L: { ...SEAT, pole: [1, 0, -0.4] },
      R: { s: "c", at: [0.06, 0.45, 0.02], dir: [0.75, 0.6, 0], palm: [0.6, -0.8, 0], pole: [-1, 0.4, 0], curl: 0.05 },
    },
  },

  "shoulder-rolls": {
    cam: [40, 6, 2.2, 0.92], period: 4.5, glow: [["c", 0.12, -0.02, 0, 0.085], ["c", -0.12, -0.02, 0, 0.085]],
    move: (p) => { const a = p * 2 * Math.PI; return { shrug: 0.028 - 0.034 * Math.cos(a), round: 0.036 * Math.sin(a) }; },
  },
  "cross-body": {
    cam: [16, 7, 2.3, 0.88], glow: [["c", 0.17, -0.06, -0.02, 0.09]],
    pose: {
      round: 0.015,
      L: { s: "c", el: [-0.06, -0.09, 0.17], at: [-0.36, -0.08, 0.2], dir: [-1, 0.05, 0], palm: [0, 0, -1], pole: [0, -1, 0] },
      R: { s: "c", el: [-0.18, -0.24, 0.23], at: [-0.01, -0.02, 0.245], dir: [0.35, 0.9, -0.1], palm: [0.1, 0, -1], pole: [0, -1, 0], curl: 0.35 },
    },
  },
  "triceps": {
    cam: [-24, 7, 2.4, 0.95], glow: [["c", 0.17, 0.12, 0.01, 0.1]],
    pose: {
      L: { s: "c", el: [0.145, 0.24, 0], at: [0.07, -0.04, -0.13], dir: [-0.1, -1, 0], palm: [0, 0, 1], pole: [0, 1, 0] },
      R: { s: "c", el: [-0.2, 0.225, 0.02], at: [0.09, 0.275, 0.01], dir: [1, -0.1, 0], palm: [0, -1, 0], pole: [-0.6, 1, 0], curl: 0.45 },
    },
  },
  "eagle-arms": {
    cam: [24, 7, 2.3, 0.92], glow: [["c", 0.17, -0.05, -0.02, 0.1], ["c", -0.17, -0.05, -0.02, 0.1]],
    pose: {
      round: 0.03,
      L: { s: "c", el: [-0.035, -0.07, 0.25], at: [0.03, 0.22, 0.24], dir: [0, 1, 0], palm: [-1, 0, 0], pole: [0, -1, 0] },
      R: { s: "c", el: [0.035, -0.12, 0.235], at: [0, 0.18, 0.26], dir: [0, 1, 0], palm: [1, 0, 0], pole: [0, -1, 0] },
    },
  },
  "overhead-reach": {
    cam: [24, 6, 2.9, 0.9], glow: [["c", 0.13, -0.05, 0, 0.1], ["c", -0.13, -0.05, 0, 0.1]],
    pose: { shrug: 0.03, curve: [-3, 0, 0], ...both({ s: "c", at: [0.02, 0.53, 0.02], dir: [-1, 0.15, 0], palm: [0, 1, 0], pole: [1, 0, 0.1], curl: 0.1 }) },
  },
  "blade-squeeze": {
    cam: [122, 12, 2.5, 0.86], period: 6, glow: [["c", 0, -0.08, -0.09, 0.13]],
    move: (p) => {
      const k = pulse(p);
      return { round: mix(0.02, -0.035, k), curve: [mix(3, -5, k), 0, 0], ...both({ s: "c", at: [0.24, -0.29, mix(0.3, 0.13, k)], dir: [0, 0.05, 1], palm: [-1, 0, 0], pole: [0.25, -0.2, -1], curl: 0.6 }) };
    },
  },

  "cat-cow": {
    cam: [76, 6, 2.6, 0.78], period: 7, glow: [["c", 0, -0.16, -0.07, 0.23]],
    move: (p) => { const k = wave(p); return { hip: [mix(8, -8, k), 0, 0], curve: [mix(-26, 46, k), 0, 0], neck: [mix(-18, 26, k), 0, 0], round: mix(-0.02, 0.03, k), ...both({ ...LAP, at: [0.12, 0.632, 0.33] }) }; },
  },
  "twist": {
    cam: [20, 9, 2.7, 0.8], glow: [["c", -0.1, -0.27, 0.05, 0.12], ["c", 0.1, -0.27, 0.05, 0.12]],
    pose: {
      hip: [0, 0, 8], curve: [0, 0, 42], neck: [0, 0, 24],
      R: { s: "w", at: [0.175, 0.625, 0.27], dir: [0.45, -0.75, 0.5], palm: [-0.5, -0.8, 0], pole: [-0.6, -0.3, 0.4], curl: 0.3 },
      L: { s: "w", at: [0.17, 0.895, -0.235], dir: [-0.35, -0.35, -0.8], palm: [0, -1, 0], pole: [1, -0.2, -0.3], curl: 0.6 },
    },
  },

  "hamstring": {
    cam: [54, 10, 3.1, 0.62], glow: [["w", 0.1, 0.42, 0.36, 0.14]],
    pose: {
      slide: 0.09, hip: [32, 0, 0], neck: [-12, 0, 0],
      footL: { at: [0.11, 0.07, 0.8], dir: [0.05, 1, 0.3], pole: [0, 1, 0.5] },
      L: { s: "w", at: [-0.06, 0.645, 0.4], dir: [-0.7, -0.1, 0.8], palm: [0, -1, 0], pole: [1, 0, -0.4], curl: 0.2 },
      R: { s: "w", at: [-0.12, 0.638, 0.33], dir: [0.4, -0.1, 0.9], palm: [0, -1, 0], pole: [-1, 0, -0.4], curl: 0.2 },
    },
  },
  "figure-four": {
    cam: [20, 16, 2.95, 0.66], glow: [["w", 0.18, 0.6, 0.1, 0.17]],
    pose: {
      hip: [20, 0, 0], neck: [-6, 0, 0],
      footL: { at: [-0.13, 0.645, 0.37], dir: [-0.75, 0.25, 0.55], pole: [1, 0.05, 0.2] },
      L: { s: "w", at: [0.27, 0.69, 0.32], dir: [0.3, -0.3, 0.8], palm: [0, -1, 0], pole: [1, 0.2, -0.5], curl: 0.3 },
      R: { s: "w", at: [-0.09, 0.7, 0.36], dir: [0.6, -0.1, 0.7], palm: [0, -1, 0], pole: [-1, 0, -0.3], curl: 0.35 },
    },
  },
  "knee-hug": {
    cam: [48, 9, 2.95, 0.66], glow: [["w", 0.1, 0.52, 0.04, 0.14]],
    pose: {
      footL: { at: [0.09, 0.5, 0.4], dir: [0, -0.45, 0.9], pole: [0, 1, 0.2] },
      L: { s: "w", at: [0.125, 0.79, 0.345], dir: [-0.85, -0.2, 0.25], palm: [-0.2, 0, -1], pole: [1, -0.4, 0], curl: 0.4 },
      R: { s: "w", at: [0.055, 0.75, 0.36], dir: [0.85, -0.2, 0.25], palm: [0.2, 0, -1], pole: [-1, -0.5, 0], curl: 0.4 },
    },
  },
  "ankle-circles": {
    cam: [40, 10, 2.95, 0.62], period: 3.6, glow: [["w", 0.1, 0.34, 0.68, 0.1]],
    move: (p, turn) => {
      const a = p * 2 * Math.PI * (turn ? -1 : 1);
      return { hip: [-5, 0, 0], footL: { at: [0.1, 0.33, 0.68], dir: [0.55 * Math.cos(a), 0.35 + 0.55 * Math.sin(a), 1], pole: [0, 1, 0.5] }, ...both(SEAT) };
    },
  },

  /* ---------- breathing: p runs from 0 (empty) to 0.5 (full) and back ---------- */
  "box": {
    cam: [34, 6, 2.55, 0.86], period: 1, glow: [["c", 0, -0.12, 0.1, 0.15]],
    move: (p) => ({ belly: wave(p), shrug: 0.006 * wave(p), curve: [mix(3, -3, wave(p)), 0, 0] }),
  },
  "four-seven-eight": {
    cam: [50, 5, 2.3, 0.92], period: 1, glow: [["c", 0, -0.28, 0.1, 0.17]],
    move: (p, turn) => ({ belly: wave(p), purse: 0.8 * Number(turn), curve: [mix(3, -3, wave(p)), 0, 0], neck: [mix(4, -3, wave(p)), 0, 0] }),
  },
  "pursed-lip": {
    cam: [58, 4, 2.05, 0.96], period: 1, glow: [["c", 0, -0.12, 0.1, 0.15]],
    move: (p, turn) => ({ belly: wave(p), purse: Number(turn), curve: [mix(3, -2, wave(p)), 0, 0] }),
  },
  "belly": {
    cam: [56, 7, 2.35, 0.84], period: 1, glow: [["c", 0, -0.31, 0.11, 0.17]],
    move: (p) => {
      const k = wave(p);
      return {
        belly: 1.25 * k,
        L: { s: "c", at: [0.02, -0.31, 0.125 + 0.06 * k], dir: [-1, -0.1, 0], palm: [0, 0, -1], pole: [1, -0.5, -0.3], curl: 0.15 },
        R: { s: "c", at: [-0.02, -0.12, 0.142 + 0.012 * k], dir: [1, 0.25, 0], palm: [0, 0, -1], pole: [-1, -0.7, -0.1], curl: 0.15 },
      };
    },
  },
  "alternate-nostril": {
    cam: [14, 4, 1.8, 1.02], period: 1, glow: [["h", 0, -0.02, 0.1, 0.045]],
    move: (p, turn) => {
      const x = mix(-0.03, 0.03, Number(turn));   // fingers rest on the closed side: right at 0, left at 1
      return { belly: wave(p), R: { s: "h", at: [x - 0.012, -0.112, 0.128], dir: [0.1, 1, -0.06], palm: [0, 0, -1], pole: [-0.8, -1, 0.1], curl: 0.1 } };
    },
  },
};
