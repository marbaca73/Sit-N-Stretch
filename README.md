# Sit N Stretch

\
Five-minute desk yoga routines you can do without leaving your chair. Pick a sticky note, follow the Trainer, and stretch.

It is a plain website: HTML, CSS and JavaScript, with nothing to install or build. Double-click `index.html` to run it.

## Routines

| Routine | Stretches (seconds; "x2" means each side) |
| --- | --- |
| Neck Stretches | Chin Tucks 40, Chair Neck Side Tilt 30 x2, Scalene Stretch 30 x2, Ear to Shoulder 30 x2, Neck Flexion 40 |
| Posture Stretches | Chin Tucks 40, Shoulder Blade Squeeze 40, Seated Cat-Cow 40, Seated Twist 35 x2, Overhead Reach 40, Seated Diver 35 |
| Shoulder Stretches | Shoulder Rolls 35, Cross-Body 30 x2, Overhead Triceps 30 x2, Eagle Arms 35 x2, Overhead Reach 35 |
| Chest Stretches | Chest Opener 45, One-Arm Chest Stretch 35 x2, Cactus Arms 45, Seated Side Bend 35 x2, Elbows Wide 35 |
| Screen Break | Half Neck Rolls 45, Neck Turn 35 x2, Nose to Armpit 30 x2, Seated Diver 45, Chest Opener 45 |
| Leg Stretches | Knee Hug 30 x2, Seated Hamstring 35 x2, Figure Four 35 x2, Ankle Circles 30 x2 |

Each part also has 5 seconds to get into position, which brings every routine to exactly 5 minutes.

## Meditation

Breathing exercises below the routines. Each stands on its own, with a demonstration, a timer and a choice of session length.

| Exercise | One round (seconds) | Targets |
| --- | --- | --- |
| Box Breathing | In 4, hold 4, out 4, rest 4 | Sudden stress, racing thoughts and focus |
| 4-7-8 Breathing | In 4, hold 7, out 8 | Anxiety, tension and winding down before sleep |
| Pursed-Lip Breathing | In 2, out 4 | Shortness of breath and fast, shallow breathing |
| Slow Belly Breathing | In 5, out 5 | Everyday stress, tight shoulders and chest breathing |
| Alternate Nostril | In left 4, out right 4, in right 4, out left 4 | Stress, scattered attention and settling before a task |

Keyboard: Space pauses, left and right arrows change stretch, Esc ends the routine. In a breathing exercise, Space starts and pauses, and Esc goes back.

## Features

- **Daily Login:** once a day, a popup on the first screen offers the next day (Day 1 to Day 5) to claim. Close it without claiming and a button stays on the card. Missing a day doesn't lose your progress. The card starts over every Monday and is saved in the browser, so each browser keeps its own.
- **Previews:** on a routine's page, point at a stretch (or Tab to it) to see it move, with a short description.
- **Your Trainer:** choose Trainer 1 or Trainer 2 and one of six outfit colors on the first screen. The choice follows you through every routine until the page is refreshed or closed.

## Changing things

| To change | Edit |
| --- | --- |
| Stretch names, descriptions, instructions, times, routines, note colors | `js/stretches.js` |
| Breathing exercises, their timing, wording and session lengths | `js/breathing.js` |
| How the Trainer moves in each stretch and breathing exercise | `js/poses.js` |
| How the Trainers look (`LOOK` and `OUTFITS` at the top set the colors, `BUILDS` the body shapes) | `js/trainer.js` |
| Buttons, timer, daily login, previews and screens | `js/app.js` |
| Fonts, paper, tape and layout | `css/style.css` |

If you change a routine's times, keep the total at 300 seconds. The browser console (F12) warns you if it isn't.

## References

The instructions are written for this app, based on the stretches described in these sources. "Seated Diver" adapts the Diver stretch from the Bend app, which is done standing. Half Neck Rolls stay in the front half of the circle so the head never tips back.

- [Mayo Clinic: Desk stretches](https://www.mayoclinic.org/healthy-lifestyle/adult-health/in-depth/office-stretches/art-20046041)
- [Mayo Clinic community health: Sitting stretches](https://communityhealth.mayoclinic.org/featured-stories/sitting-stretches)
- [University of Michigan Health: Neck exercises](https://uofmhealth.org/health-library/sig54597)
- [Peloton: Neck stretches, including scalene](https://www.onepeloton.com/blog/neck-stretches)
- [Columbia: Levator scapula stretch](https://www.columbiadoctors.org/health-library/multimedia/levator-scapula-stretch/)
- [Bend: Neck routine](https://bend.com/routines/neck-3)
- [Head Start: Chest opener](https://headstart.gov/video/chest-opener)
- [Healthline: Stretches at work](https://www.healthline.com/health/shoulder-pain/stretches-at-work)
- [Johns Hopkins: Chair yoga](https://www.hopkinsmedicine.org/-/media/office-of-well-being/chair_yoga_2019.pdf)
- [Denver Health: Yoga at your desk](https://www.denverhealth.org/-/media/files/blog-articles/yoga-at-your-desk.pdf)
- [HSS: Seated stretches](https://www.hss.edu/health-library/move-better/seated-stretches)
- [USC: Ergonomics stretches](https://emeriti.usc.edu/wp-content/uploads/2022/02/Ergonomics-Stretches-Handout.pdf)
- [Cleveland Clinic: Box breathing](https://health.clevelandclinic.org/box-breathing-benefits)
- [Cleveland Clinic: 4-7-8 breathing](https://health.clevelandclinic.org/4-7-8-breathing)
- [American Lung Association: Breathing exercises](https://www.lung.org/lung-health-diseases/wellness/breathing-exercises)
- [Cleveland Clinic: Pursed-lip breathing](https://my.clevelandclinic.org/health/procedures/9443-pursed-lip-breathing)
- [VA Whole Health: Diaphragmatic breathing](https://www.va.gov/WHOLEHEALTHLIBRARY/tools/diaphragmatic-breathing.asp)
- [Study: equal breathing at 5.5 to 6 breaths a minute](https://pubmed.ncbi.nlm.nih.gov/24380741/)
- [Cleveland Clinic: Alternate nostril breathing](https://health.clevelandclinic.org/alternate-nostril-breathing)

Sit N Stretch is general wellness information, not medical advice.
