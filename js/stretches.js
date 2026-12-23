/* Sit N Stretch: every stretch and routine lives in this file.
 *
 * STRETCHES
 *   name    shown as the title
 *   about   one short sentence, shown in the preview when you point at a stretch
 *   sides   leave out for a one-part stretch. Otherwise two labels, [left, right];
 *           both sides always get the same amount of time.
 *   steps   how to do it, in order
 *   feel    where the stretch should be felt
 *   (The Trainer's movement for each stretch is in js/poses.js, under the same id.)
 *
 * ROUTINES
 *   plan    [stretch id, seconds]. For two-sided stretches the seconds are PER SIDE.
 *           Every part also gets READY_SECONDS to move into position, and each
 *           routine must add up to exactly 5 minutes. The browser console warns
 *           you if one doesn't.
 */

const READY_SECONDS = 5;
const ROUTINE_SECONDS = 300;

const STRETCHES = {
  /* ---------- Neck ---------- */
  "chin-tuck": {
    name: "Chin Tucks",
    about: "Glide your head straight back to undo screen slouch.",
    steps: [
      "Sit tall and look straight ahead.",
      "Slide your head straight back, as if making a double chin. Keep your eyes level.",
      "Hold for a few seconds, relax forward, and repeat slowly.",
    ],
    feel: "Back of the neck, just under the skull",
  },
  "side-tilt": {
    name: "Chair Neck Side Tilt",
    about: "Hold your seat and tip your head away to loosen one side of the neck.",
    sides: ["Tilt left", "Tilt right"],
    steps: [
      "Hold the edge of your seat with the hand on the side you are tilting away from.",
      "Let your head drop gently toward the opposite shoulder.",
      "Keep facing forward and let the holding arm stay long and heavy.",
    ],
    feel: "Side of the neck, down to the shoulder",
  },
  "ear-to-shoulder": {
    name: "Ear to Shoulder",
    about: "Drop an ear to your shoulder and let the weight of your hand deepen it.",
    sides: ["Left ear", "Right ear"],
    steps: [
      "Bring your ear toward the shoulder on the same side.",
      "Reach that arm over your head and rest your hand above the other ear.",
      "Let the weight of your hand do the work. Don't pull.",
    ],
    feel: "Side of the neck",
  },
  "neck-rolls": {
    name: "Half Neck Rolls",
    about: "Roll slowly from ear to ear through the front half of the circle.",
    steps: [
      "Lower your chin toward your chest.",
      "Roll your head slowly until one ear is over its shoulder.",
      "Roll back through the middle to the other side. Stay in the front half and never tip your head back.",
    ],
    feel: "Back and sides of the neck",
  },
  "scalene": {
    name: "Scalene Stretch",
    about: "Anchor your collarbone and tilt away to open the front of the neck.",
    sides: ["Tilt left", "Tilt right"],
    steps: [
      "Stack both hands on the collarbone of the side you are stretching and press down lightly.",
      "Tilt your head away from your hands.",
      "Lift your chin a little toward the ceiling until you feel the front of your neck lengthen.",
    ],
    feel: "Front and side of the neck",
  },
  "neck-flexion": {
    name: "Neck Flexion",
    about: "Let your chin sink to your chest under the weight of your hands.",
    steps: [
      "Lace your fingers behind your head.",
      "Lower your chin toward your chest and let your elbows fall forward.",
      "Rest the weight of your arms there without pulling, and keep breathing.",
    ],
    feel: "Back of the neck",
  },
  "neck-turn": {
    name: "Neck Turn",
    about: "Look over one shoulder, a little further with each breath out.",
    sides: ["Turn left", "Turn right"],
    steps: [
      "Sit tall with your shoulders relaxed and square.",
      "Turn your head to look over one shoulder.",
      "Keep your chin level and turn a little further on each breath out.",
    ],
    feel: "Side of the neck",
  },
  "nose-to-armpit": {
    name: "Nose to Armpit",
    about: "Turn and look down to reach the stubborn spot by your shoulder blade.",
    sides: ["Look left", "Look right"],
    steps: [
      "Turn your head halfway toward one side.",
      "Look down toward your armpit.",
      "Rest that side's hand on the back of your head and let it hang heavy.",
    ],
    feel: "Back corner of the neck, into the shoulder blade",
  },
  "seated-diver": {
    name: "Seated Diver",
    about: "Reach forward and round your upper back, like a diver about to go in.",
    steps: [
      "Reach both arms forward at shoulder height, one hand on top of the other.",
      "Tuck your head down between your arms, like a diver about to go in.",
      "Round your upper back and keep reaching through your fingertips.",
    ],
    feel: "Back of the neck and between the shoulder blades",
  },

  /* ---------- Chest ---------- */
  "chest-opener": {
    name: "Chest Opener",
    about: "Clasp your hands behind you and lift your chest.",
    steps: [
      "Slide forward on your seat and clasp your hands behind your lower back.",
      "Straighten your arms as far as is comfortable and draw your shoulders back.",
      "Lift your chest toward the ceiling without leaning back.",
    ],
    feel: "Across the chest and front of the shoulders",
  },
  "cactus-arms": {
    name: "Cactus Arms",
    about: "Raise your arms like a cactus and gently draw your elbows back.",
    steps: [
      "Lift your elbows out to shoulder height with your palms facing forward.",
      "Draw both elbows back and squeeze your shoulder blades.",
      "Ease off slightly, then open again with each breath in.",
    ],
    feel: "Across the chest",
  },
  "elbows-wide": {
    name: "Elbows Wide",
    about: "Hands behind your head, elbows open, chest lifted.",
    steps: [
      "Rest your hands lightly behind your head.",
      "Open your elbows out to the sides.",
      "Lift your breastbone and look slightly up, without pressing on your head.",
    ],
    feel: "Chest and front of the armpits",
  },
  "one-arm-chest": {
    name: "One-Arm Chest Stretch",
    about: "Reach one arm out and back while you turn the other way.",
    sides: ["Left arm", "Right arm"],
    steps: [
      "Reach one arm out to the side at shoulder height, palm facing forward.",
      "Let the arm drift behind you.",
      "Turn your head and chest away from that arm.",
    ],
    feel: "Chest and front of the shoulder on the reaching side",
  },
  "side-bend": {
    name: "Seated Side Bend",
    about: "Reach up and over to lengthen the whole side of your body.",
    sides: ["Bend left", "Bend right"],
    steps: [
      "Hold the side of your seat with one hand.",
      "Reach the other arm up and over your head.",
      "Bend to the side. Keep both hips on the chair and your chest facing forward.",
    ],
    feel: "Along your ribs, from hip to armpit",
  },

  /* ---------- Shoulders ---------- */
  "shoulder-rolls": {
    name: "Shoulder Rolls",
    about: "Slow, wide circles to melt tension out of your shoulders.",
    steps: [
      "Rest your hands on your thighs.",
      "Lift your shoulders toward your ears, then roll them back and down.",
      "Keep the circles slow and wide, with your neck relaxed.",
    ],
    feel: "Tops of the shoulders",
  },
  "cross-body": {
    name: "Cross-Body Shoulder Stretch",
    about: "Draw one arm across your chest to release the back of the shoulder.",
    sides: ["Left arm", "Right arm"],
    steps: [
      "Bring one arm straight across your chest.",
      "Hook your other forearm around it, just above the elbow.",
      "Draw the arm closer without turning your body.",
    ],
    feel: "Back of the shoulder",
  },
  "triceps": {
    name: "Overhead Triceps Stretch",
    about: "Drop one hand behind your neck and guide the elbow inward.",
    sides: ["Left arm", "Right arm"],
    steps: [
      "Lift one elbow beside your head and drop that hand behind your neck.",
      "Hold the raised elbow with your other hand.",
      "Guide the elbow gently inward. Keep your ribs down and your head up.",
    ],
    feel: "Back of the upper arm",
  },
  "eagle-arms": {
    name: "Eagle Arms",
    about: "Wrap your arms in front of you to spread your shoulder blades.",
    sides: ["Left arm on top", "Right arm on top"],
    steps: [
      "Cross one elbow over the other in front of your chest.",
      "Bend your elbows and bring the backs of your hands, or your palms, together.",
      "Lift your elbows a little and let your shoulders drop.",
    ],
    feel: "Between the shoulder blades",
  },
  "overhead-reach": {
    name: "Overhead Reach",
    about: "Lace your fingers, press your palms up and grow taller.",
    steps: [
      "Lace your fingers together and turn your palms to the ceiling.",
      "Straighten your arms overhead.",
      "Grow taller through your whole spine and let your shoulders settle.",
    ],
    feel: "Shoulders, sides and upper back",
  },
  "blade-squeeze": {
    name: "Shoulder Blade Squeeze",
    about: "Pull your elbows back and pinch your shoulder blades together.",
    steps: [
      "Bend your elbows by your sides.",
      "Draw your elbows back and squeeze your shoulder blades together.",
      "Hold for a few seconds, release, and repeat. Don't shrug.",
    ],
    feel: "Between the shoulder blades",
  },

  /* ---------- Back ---------- */
  "cat-cow": {
    name: "Seated Cat-Cow",
    about: "Arch and round your spine in time with your breath.",
    steps: [
      "Rest your hands on your thighs with both feet flat.",
      "Breathe in, lift your chest and gently arch your back.",
      "Breathe out, round your spine and drop your chin. Keep moving with your breath.",
    ],
    feel: "All along the spine",
  },
  "twist": {
    name: "Seated Twist",
    about: "Turn gently from the ribs to wring out a stiff back.",
    sides: ["Twist left", "Twist right"],
    steps: [
      "Sit tall and place one hand on the outside of the opposite thigh.",
      "Rest your other hand on the back of your chair.",
      "Turn from your ribs, then your shoulders, then your head. Grow taller as you breathe in.",
    ],
    feel: "Middle and lower back",
  },

  /* ---------- Legs ---------- */
  "hamstring": {
    name: "Seated Hamstring Stretch",
    about: "Straighten one leg and hinge forward with a long back.",
    sides: ["Left leg", "Right leg"],
    steps: [
      "Slide forward and straighten one leg, heel on the floor and toes up.",
      "Rest your hands on your bent leg.",
      "Hinge forward from your hips with a long, flat back.",
    ],
    feel: "Back of the straight thigh",
  },
  "figure-four": {
    name: "Figure Four",
    about: "Rest an ankle on your knee and lean in to open the hip.",
    sides: ["Left leg", "Right leg"],
    steps: [
      "Cross one ankle over your opposite knee and keep that foot flexed.",
      "Sit tall and let the crossed knee relax downward.",
      "Lean forward from your hips until you feel a stretch. Don't push on the knee.",
    ],
    feel: "Outer hip and glute of the crossed leg",
  },
  "knee-hug": {
    name: "Knee Hug",
    about: "Draw one knee toward your chest while you sit tall.",
    sides: ["Left knee", "Right knee"],
    steps: [
      "Lift one knee and hold it just below the kneecap.",
      "Draw it toward your chest.",
      "Keep your back tall and your other foot flat on the floor.",
    ],
    feel: "Glute and lower back",
  },
  "ankle-circles": {
    name: "Ankle Circles",
    about: "Lift a foot and draw slow circles to get your legs moving again.",
    sides: ["Left ankle", "Right ankle"],
    steps: [
      "Hold the sides of your seat and lift one foot off the floor.",
      "Draw slow, wide circles with your toes.",
      "Change direction about halfway through.",
    ],
    feel: "Ankle, shin and calf",
  },
};

const ROUTINES = [
  {
    id: "neck",
    name: "Neck Stretches",
    blurb: "Loosen every side of a stiff neck.",
    color: "#dcc3be",
    cover: "ear-to-shoulder",
    plan: [["chin-tuck", 40], ["side-tilt", 30], ["scalene", 30], ["ear-to-shoulder", 30], ["neck-flexion", 40]],
  },
  {
    id: "posture",
    name: "Posture Stretches",
    blurb: "Undo the slouch and sit tall again.",
    color: "#c3cbb7",
    cover: "overhead-reach",
    plan: [["chin-tuck", 40], ["blade-squeeze", 40], ["cat-cow", 40], ["twist", 35], ["overhead-reach", 40], ["seated-diver", 35]],
  },
  {
    id: "shoulders",
    name: "Shoulder Stretches",
    blurb: "Let go of keyboard and mouse tension.",
    color: "#bccad3",
    cover: "eagle-arms",
    plan: [["shoulder-rolls", 35], ["cross-body", 30], ["triceps", 30], ["eagle-arms", 35], ["overhead-reach", 35]],
  },
  {
    id: "chest",
    name: "Chest Stretches",
    blurb: "Open up after hours of leaning in.",
    color: "#e6d9b8",
    cover: "cactus-arms",
    plan: [["chest-opener", 45], ["one-arm-chest", 35], ["cactus-arms", 45], ["side-bend", 35], ["elbows-wide", 35]],
  },
  {
    id: "screen",
    name: "Screen Break",
    blurb: "For necks that look down at screens all day.",
    color: "#cac2d0",
    cover: "seated-diver",
    plan: [["neck-rolls", 45], ["neck-turn", 35], ["nose-to-armpit", 30], ["seated-diver", 45], ["chest-opener", 45]],
  },
  {
    id: "legs",
    name: "Leg Stretches",
    blurb: "Wake up your hips, hamstrings and ankles.",
    color: "#e5c9b3",
    cover: "knee-hug",
    plan: [["knee-hug", 30], ["hamstring", 35], ["figure-four", 35], ["ankle-circles", 30]],
  },
];

/* Turns a routine's plan into the list of timed parts the player runs through. */
function buildParts(routine) {
  return routine.plan.flatMap(([id, seconds]) => {
    const sides = STRETCHES[id].sides;
    return sides
      ? sides.map((label, side) => ({ id, seconds, side, label }))
      : [{ id, seconds, side: 0, label: "" }];
  });
}

ROUTINES.forEach((routine) => {
  const total = buildParts(routine).reduce((sum, part) => sum + part.seconds + READY_SECONDS, 0);
  if (total !== ROUTINE_SECONDS) {
    console.warn(`"${routine.name}" lasts ${total}s instead of ${ROUTINE_SECONDS}s. Adjust its plan in js/stretches.js.`);
  }
});
