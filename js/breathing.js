/* The breathing exercises in the Meditation section.
 *
 *   does     what the technique does     targets   what it is good for
 *   pattern  one round, as [what, seconds, label, where the air goes, turn]
 *            what:  "in", "hold" (lungs full), "out" or "rest" (lungs empty)
 *            where: "nose", "mouth", "left" or "right" (nostril)
 *            turn:  passed to the pose in js/poses.js: lips pursed, or which nostril is closed
 *   rounds   the session lengths to choose from, counted in full rounds
 *   note     optional extra advice
 * The Trainer's pose for each one is in js/poses.js, under the same id.
 */

const BREATHING = [
  {
    id: "box",
    name: "Box Breathing",
    blurb: "Four equal sides to steady a busy mind.",
    color: "#bccad3",
    does: "Slow, even counts help shift your body out of \"fight or flight\" and into \"rest and digest\". The counting gives your mind one simple thing to hold on to.",
    targets: "Sudden stress, racing thoughts and focus",
    steps: [
      "Breathe in through your nose for 4.",
      "Hold gently for 4.",
      "Breathe out slowly for 4.",
      "Rest with empty lungs for 4, then start again.",
    ],
    pattern: [["in", 4, "Breathe in", "nose"], ["hold", 4, "Hold"], ["out", 4, "Breathe out", "nose"], ["rest", 4, "Rest"]],
    rounds: [4, 11, 19],
  },
  {
    id: "four-seven-eight",
    name: "4-7-8 Breathing",
    blurb: "A long breath out to help you wind down.",
    color: "#cac2d0",
    does: "The breath out lasts twice as long as the breath in, which slows your breathing right down and helps your body relax.",
    targets: "Anxiety, tension and winding down before sleep",
    steps: [
      "Breathe in quietly through your nose for 4.",
      "Hold for 7.",
      "Breathe out through your mouth with a soft whoosh for 8.",
    ],
    pattern: [["in", 4, "Breathe in", "nose", 0], ["hold", 7, "Hold", "", 0], ["out", 8, "Breathe out", "mouth", 1]],
    rounds: [4, 8],
    note: "New to this one? Stay with the 1 minute session (4 breaths) and build up slowly.",
  },
  {
    id: "pursed-lip",
    name: "Pursed-Lip Breathing",
    blurb: "Slow things down when you feel short of breath.",
    color: "#e5c9b3",
    does: "Breathing out through pursed lips keeps your airways open longer, so you take fewer breaths and each one does more.",
    targets: "Shortness of breath and fast, shallow breathing",
    steps: [
      "Relax your neck and shoulders.",
      "Breathe in through your nose for 2, with your mouth closed.",
      "Purse your lips as if to whistle and breathe out gently for 4.",
    ],
    pattern: [["in", 2, "Breathe in", "nose", 0], ["out", 4, "Breathe out", "mouth", 1]],
    rounds: [10, 30, 50],
  },
  {
    id: "belly",
    name: "Slow Belly Breathing",
    blurb: "Equal breaths, all the way down.",
    color: "#c3cbb7",
    does: "Breathing low into your belly uses your diaphragm fully. Equal breaths at about six a minute are linked to feeling more relaxed and a steadier heart rhythm.",
    targets: "Everyday stress, tight shoulders and chest breathing",
    steps: [
      "Rest one hand on your chest and the other on your belly.",
      "Breathe in through your nose for 5 and feel your belly rise. Keep your chest quiet.",
      "Breathe out for 5 and let your belly sink back.",
    ],
    pattern: [["in", 5, "Breathe in", "nose"], ["out", 5, "Breathe out", "nose"]],
    rounds: [6, 18, 30],
  },
  {
    id: "alternate-nostril",
    name: "Alternate Nostril",
    blurb: "A traditional yoga breath for calm focus.",
    color: "#e6d9b8",
    does: "Switching sides slows your breath and gives you something to concentrate on. In yoga it is called Nadi Shodhana and is used to bring balance.",
    targets: "Stress, scattered attention and settling before a task",
    steps: [
      "Close your right nostril and breathe in through the left for 4.",
      "Switch: close the left and breathe out through the right for 4.",
      "Breathe in through the right for 4.",
      "Switch again and breathe out through the left for 4.",
    ],
    pattern: [["in", 4, "In, left side", "left", 0], ["out", 4, "Out, right side", "right", 1], ["in", 4, "In, right side", "right", 1], ["out", 4, "Out, left side", "left", 0]],
    rounds: [4, 11, 19],
    note: "Skip this one if your nose is blocked.",
  },
].map((exercise) => ({
  ...exercise,
  pattern: exercise.pattern.map(([what, seconds, label, air = "", turn = 0]) => ({ what, seconds, label, air, turn })),
  length: exercise.pattern.reduce((sum, [, seconds]) => sum + seconds, 0),   // seconds in one round
}));

/* Where a session is after `time` seconds. full: 0 = lungs empty, 1 = lungs full */
function breathAt({ pattern, length }, time) {
  const round = Math.floor(time / length);
  let into = time - round * length, i = 0;
  while (i < pattern.length - 1 && into >= pattern[i].seconds) into -= pattern[i++].seconds;
  const phase = pattern[i], before = pattern[(i + pattern.length - 1) % pattern.length];
  const done = into / phase.seconds;
  const full = { in: ease(done), hold: 1, out: 1 - ease(done), rest: 0 }[phase.what];
  return { round, i, phase, into, done, full, turn: mix(before.turn, phase.turn, ease(into / 0.6)) };
}
