/* Forja exercises and the weekly plan.
   Reps are a range (lo to hi); for holds the numbers are seconds.
   fig: how the mannequin shows it. a = start pose, b = end pose (see figure.js). hl = lit muscle groups. */
(function (root) {
  "use strict";
  var FEET = {feet: 0};
  function E(id, name, lo, hi, o) { o.id = id; o.name = name; o.lo = lo; o.hi = hi; return o; }

  var EX = {
    pushup: E('pushup', 'Push-ups', 10, 20, {
      grp: 'push', load: true, w0: 0, mus: 'Chest · shoulders · triceps',
      tip: 'Straight body line. Lower until your chest nearly touches the floor. Weight = what is in the backpack on your back (0 = no backpack).',
      up: 'Hit 20 on every set: wear the backpack with 10 lb, then add 5 lb at a time.',
      st: ['Hands under your shoulders, body straight.', 'Lower for 3 seconds.', 'Press up until your arms are straight.'],
      fig: {hl: 'torso', touch: {feet: 0, hands: 0}, pin: {j: 'waL', x: 0},
        a: {t: 105, ua: 0, fa: 0, th: -75, sh: -75, ft: 15}, b: {t: 92, ua: -85, fa: 60, th: -88, sh: -88, ft: 15}}}),

    row: E('row', 'Rows', 10, 15, {
      grp: 'back', load: true, w0: 20, mus: 'Back · biceps',
      tip: 'Flat back. Hold the packed backpack by its straps with both hands. Pull your elbows toward your hips.',
      up: 'Pack more into the backpack, or pause 1 second at the top.',
      st: ['Hinge forward with a flat back.', 'Pull your elbows back.', 'Lower for 3 seconds.'],
      fig: {hl: 'torso', touch: FEET, pin: {j: 'anL', x: 0}, weights: true,
        a: {t: 122, ua: 0, fa: 0, th: 25, sh: -8}, b: {t: 122, ua: -105, fa: 0, th: 25, sh: -8}}}),

    pike: E('pike', 'Pike push-ups', 6, 12, {
      grp: 'push', mus: 'Shoulders · triceps',
      tip: 'Hips high. Lower your head between your hands.',
      up: 'Put your feet up on a chair.',
      st: ['Hips up, an upside-down V.', 'Lower your head toward the floor.', 'Press back up.'],
      fig: {hl: 'torso', touch: {feet: 0, hands: 0}, pin: {j: 'waL', x: 0},
        a: {t: 40, h: 25, ua: 18, fa: 10, th: -42, sh: -42, ft: 20}, b: {t: 62, h: 40, ua: -40, fa: 30, th: -40, sh: -40, ft: 20}}}),

    curl: E('curl', 'Biceps curls', 8, 12, {
      grp: 'arms', load: true, side: true, w0: 20, mus: 'Biceps',
      tip: 'Use the 20 lb dumbbell, one arm at a time, or the 35 lb when it gets easy. Elbow pinned to your side. No swinging.',
      up: 'Go up to the 35 lb dumbbell, or lower for 4 seconds.',
      st: ['Arms down, elbows tight.', 'Curl the weight to your shoulder.', 'Lower slowly.'],
      fig: {hl: ['arms'], touch: FEET, pin: {j: 'anL', x: 0}, weights: true,
        a: {ua: 4, fa: 4}, b: {ua: 4, fa: 150}}}),

    plank: E('plank', 'Plank', 30, 60, {
      grp: 'core', hold: true, mus: 'Core · shoulders',
      tip: 'Straight line. Squeeze your abs and glutes.',
      up: 'Add 5 seconds each week.',
      st: ['Forearms on the floor.', 'Body in a straight line.', 'Brace and keep breathing.'],
      fig: {hl: ['torso'], touch: {feet: 0, elbows: 0}, pin: {j: 'elL', x: 0},
        a: {t: 100, ua: 0, fa: 90, th: -80, sh: -80, ft: 15}, b: {t: 98, ua: 0, fa: 90, th: -82, sh: -82, ft: 15}}}),

    splitsq: E('splitsq', 'Split squats', 8, 12, {
      grp: 'legs', side: true, load: true, w0: 35, mus: 'Quads · glutes',
      tip: 'Hold the 35 lb dumbbell at your chest, or wear the packed backpack. Back foot on a chair or the floor. Drop straight down.',
      up: 'Back foot on a chair, or pack the backpack heavier.',
      st: ['One foot forward, one back.', 'Drop straight down until your back knee nearly touches the floor.', 'Drive up through your front foot.'],
      fig: {hl: ['legs'], touch: FEET, pin: {j: 'anL', x: 0}, weights: true,
        a: {t: 180, th: 18, sh: -4, th2: -32, sh2: -38, ft2: 40}, b: {t: 180, th: 72, sh: -6, th2: -12, sh2: -100, ft2: 30}}}),

    slrdl: E('slrdl', 'Single-leg Romanian deadlifts', 8, 12, {
      grp: 'legs', side: true, load: true, w0: 35, mus: 'Hamstrings · glutes',
      tip: 'Hold the 35 lb dumbbell in the hand opposite your standing leg. Flat back. Push your hips back.',
      up: 'Lower for 4 seconds, or hold the backpack as well.',
      st: ['Stand on one leg, knee slightly soft.', 'Hips back, your other leg rises behind you.', 'Squeeze your glute to stand tall.'],
      fig: {hl: 'torso', touch: {feet: 0}, pin: {j: 'anL', x: 0}, weights: true,
        a: {t: 180, ua: 0, fa: 0, th: 0, sh: 0, th2: 0, sh2: 0}, b: {t: 98, ua: 0, fa: 0, th: 6, sh: -2, th2: -84, sh2: -84, ft2: -60}}}),

    bridge: E('bridge', 'Glute bridges', 12, 20, {
      grp: 'legs', load: true, w0: 35, mus: 'Glutes',
      tip: 'Rest the 35 lb dumbbell or the packed backpack on your hips. Squeeze at the top for 1 second.',
      up: 'Add the second weight on top, or do it on one leg.',
      st: ['Lie down with your knees bent.', 'Lift your hips and squeeze.', 'Lower slowly.'],
      fig: {hl: ['legs'], touch: {feet: 0}, pin: {j: 'anL', x: .55},
        a: {t: 270, h: 270, ua: 90, fa: 90, th: 140, sh: -28, ft: 90}, b: {t: 300, h: 285, ua: 90, fa: 90, th: 112, sh: -4, ft: 90}}}),

    calf: E('calf', 'Calf raises', 15, 25, {
      grp: 'legs', load: true, w0: 35, mus: 'Calves',
      tip: 'Hold the 35 lb dumbbell in one hand. Rise high, lower slowly.',
      up: 'Stand on a step, or do it on one leg.',
      st: ['Stand tall next to a support.', 'Rise onto your toes.', 'Lower slowly.'],
      fig: {hl: ['legs'], touch: FEET, pin: {j: 'toL', x: .1}, props: [{x: [.52, .62], h: 1.5, z: .45}],
        a: {ua: 62, fa: 84, ft: 90}, b: {ua: 62, fa: 84, ft: 38, th: 4, sh: 4}}}),

    hollow: E('hollow', 'Hollow hold', 20, 40, {
      grp: 'core', hold: true, mus: 'Core',
      tip: 'Keep your lower back on the floor.',
      up: 'Add 5 seconds each week.',
      st: ['Lie on your back, arms overhead.', 'Lift shoulders and legs. Lower back pressed down.', 'Breathe and hold.'],
      fig: {hl: ['torso'], touch: {hip: 0}, pin: {j: 'P', x: 0},
        a: {t: 250, h: 245, ua: -100, fa: -100, th: 112, sh: 112, ft: 100}, b: {t: 246, h: 240, ua: -100, fa: -100, th: 108, sh: 108, ft: 100}}}),

    /* Added 2026-12-17 for the bar, light weights and shoulders */
    pullup: E('pullup', 'Pull-ups', 5, 10, {
      grp: 'back', load: true, w0: 0, mus: 'Back · biceps',
      tip: 'Hands a bit wider than your shoulders, palms away. Start from a full hang and pull your chin over the bar. Weight = backpack on your back (0 = none).',
      up: 'Hit 10 on every set: wear the backpack with 5 lb, then add 5 lb at a time.',
      st: ['Hang with straight arms, shoulders pulled down.', 'Pull your elbows down until your chin is over the bar.', 'Lower for 3 seconds to a full hang.'],
      fig: {hl: ['torso', 'arms'], touch: {hands: 2.1}, props: [{bar: true, x: [-.45, .45], h: 2.1}],
        a: {t: 180, ua: 176, fa: 178, th: 4, sh: 2, ft: 95}, b: {t: 180, ua: 22, fa: 168, th: 4, sh: 2, ft: 95}}}),

    chinup: E('chinup', 'Chin-ups', 5, 10, {
      grp: 'back', load: true, w0: 0, mus: 'Biceps · back',
      tip: 'Hands shoulder-width, palms toward you. Pull your chin over the bar. Weight = backpack on your back (0 = none).',
      up: 'Hit 10 on every set: wear the backpack with 5 lb, then add 5 lb at a time.',
      st: ['Hang with straight arms, palms toward you.', 'Pull your chin over the bar, elbows to your ribs.', 'Lower for 3 seconds to a full hang.'],
      fig: {hl: ['torso', 'arms'], touch: {hands: 2.1}, props: [{bar: true, x: [-.45, .45], h: 2.1}],
        a: {t: 180, ua: 176, fa: 178, th: 4, sh: 2, ft: 95}, b: {t: 180, ua: 22, fa: 168, th: 4, sh: 2, ft: 95}}}),

    latraise: E('latraise', 'Lateral raises', 12, 20, {
      grp: 'push', load: true, w0: 5, mus: 'Side shoulders',
      tip: 'Use the two 5 lb dumbbells, one in each hand. Lift out to the sides to shoulder height, elbows slightly bent. No swinging. The weight shown is per hand.',
      up: 'Hit 20 on every set: use the 10 lb dumbbell, one arm at a time.',
      st: ['Arms down at your sides.', 'Lift out to the sides to shoulder height.', 'Lower for 3 seconds.'],
      fig: {hl: ['arms'], touch: FEET, pin: {j: 'anL', x: 0}, weights: true,
        a: {ua: 4, fa: 6}, b: {ua: 86, fa: 90}}}),

    triext: E('triext', 'Overhead triceps extension', 10, 15, {
      grp: 'arms', load: true, w0: 20, mus: 'Triceps',
      tip: 'Hold the 20 lb dumbbell with both hands behind your head. Elbows point up and stay close to your ears.',
      up: 'Hit 15 on every set: use the 35 lb dumbbell, or lower for 4 seconds.',
      st: ['Dumbbell overhead, arms straight.', 'Bend your elbows and lower it behind your head.', 'Press back up until your arms are straight.'],
      fig: {hl: ['arms'], touch: FEET, pin: {j: 'anL', x: 0}, weights: true,
        a: {ua: 176, fa: 178}, b: {ua: 176, fa: 24}}}),

    /* Upper B */
    elevpush: E('elevpush', 'Feet-elevated push-ups', 8, 15, {
      grp: 'push', load: true, w0: 0, mus: 'Chest · shoulders',
      tip: 'Feet on a chair, body straight. Weight = backpack on your back (0 = none).',
      up: 'Hit 15 on every set: add the backpack, 10 lb first.',
      st: ['Feet on a chair, hands under your shoulders.', 'Lower for 3 seconds, body straight.', 'Press up until your arms are straight.'],
      fig: {hl: 'torso', touch: {feet: .42, hands: 0}, pin: {j: 'waL', x: 0}, props: [{x: [-1.75, -1.3], h: .42, z: .3}],
        a: {t: 100, ua: 0, fa: 0, th: -84, sh: -84, ft: 15}, b: {t: 88, ua: -85, fa: 60, th: -92, sh: -92, ft: 15}}}),

    oarow: E('oarow', 'One-arm rows', 10, 15, {
      grp: 'back', side: true, load: true, w0: 35, mus: 'Back · biceps',
      tip: 'Rest one hand on a chair. Pull the 35 lb dumbbell to your hip. Flat back.',
      up: 'Pause 1 second at the top, or lower for 4 seconds.',
      st: ['One hand on a chair, flat back.', 'Pull your elbow toward your hip.', 'Lower slowly and repeat.'],
      fig: {hl: 'torso', touch: FEET, pin: {j: 'anL', x: 0}, props: [{x: [.5, .95], h: .52, z: .3}],
        a: {t: 118, ua: 0, fa: 0, ua2: 32, fa2: 22, th: 25, sh: -8}, b: {t: 118, ua: -105, fa: 0, ua2: 32, fa2: 22, th: 25, sh: -8}}}),

    press: E('press', 'Shoulder press', 8, 12, {
      grp: 'push', side: true, load: true, w0: 20, mus: 'Shoulders · triceps',
      tip: 'One arm at a time. Start with the 20 lb dumbbell, then the 35 lb. Do not arch your back.',
      up: 'Go up to the 35 lb dumbbell, or lower for 4 seconds.',
      st: ['Hands at shoulder height.', 'Press straight up.', 'Lower slowly to your shoulders.'],
      fig: {hl: 'torso', touch: FEET, pin: {j: 'anL', x: 0}, weights: true,
        a: {ua: 22, fa: 176}, b: {ua: 176, fa: 178}}}),

    dips: E('dips', 'Chair dips', 8, 15, {
      grp: 'arms', mus: 'Triceps',
      tip: 'Sturdy chair against a wall. Elbows go back.',
      up: 'Straighten your legs, or rest the backpack on your lap.',
      st: ['Hands on the chair edge, arms straight.', 'Lower by bending your elbows back.', 'Press up until your arms are straight.'],
      fig: {hl: ['arms'], touch: {hands: .46, feet: 0}, pin: {j: 'waL', x: -.3}, props: [{x: [-.78, -.3], h: .46, z: .3}],
        a: {t: 182, ua: -14, fa: -8, th: 88, sh: 2, ft: 90}, b: {t: 176, ua: -62, fa: 2, th: 88, sh: 2, ft: 90, dy: -.02}}}),

    sideplank: E('sideplank', 'Side plank', 20, 40, {
      grp: 'core', hold: true, side: true, mus: 'Obliques',
      tip: 'Hips up, body in a line.',
      up: 'Add 5 seconds each week.',
      st: ['Lie on your side, elbow under your shoulder.', 'Lift your hips into a straight line.', 'Brace and keep breathing.'],
      fig: {hl: ['torso'], touch: {feet: 0, elbows: 0}, pin: {j: 'elL', x: 0},
        a: {t: 100, ua: 0, fa: 90, ua2: 180, fa2: 180, th: -80, sh: -80, th2: -80, sh2: -80, ft: 90},
        b: {t: 104, ua: 0, fa: 90, ua2: 180, fa2: 180, th: -92, sh: -92, th2: -92, sh2: -92, ft: 90}}}),

    /* Lower B */
    slowsq: E('slowsq', 'Slow squats', 10, 15, {
      grp: 'legs', load: true, w0: 35, mus: 'Quads · glutes',
      tip: 'Hold the packed backpack or the 35 lb dumbbell at your chest. Lower for 3 seconds. Heels stay down.',
      up: 'Pack more in the backpack, or pause at the bottom.',
      st: ['Feet shoulder-width apart.', 'Lower for 3 seconds, heels down.', 'Push the floor away to stand.'],
      fig: {hl: ['legs'], touch: FEET, pin: {j: 'anL', x: 0},
        a: {t: 180, ua: 90, fa: 90}, b: {t: 140, ua: 90, fa: 90, th: 78, sh: -26}}}),

    revlunge: E('revlunge', 'Reverse lunges', 10, 15, {
      grp: 'legs', side: true, load: true, w0: 20, mus: 'Quads · glutes',
      tip: 'Hold a dumbbell at your chest (20 lb, then 35 lb), or wear the backpack. Step back. Keep your torso tall.',
      up: 'Go up to the 35 lb dumbbell, or hold the backpack as well.',
      st: ['Stand tall.', 'Step back and drop straight down.', 'Drive up through your front foot.'],
      fig: {hl: ['legs'], touch: FEET, pin: {j: 'anL', x: 0},
        a: {t: 180}, b: {t: 176, th: 64, sh: -4, th2: -22, sh2: -100, ft2: 30}}}),

    slthrust: E('slthrust', 'Single-leg hip thrusts', 10, 15, {
      grp: 'legs', side: true, load: true, w0: 35, mus: 'Glutes',
      tip: 'Upper back on a couch. Rest the 35 lb dumbbell or the backpack on your hips. Squeeze at the top.',
      up: 'Add the second weight on top.',
      st: ['Upper back on a couch, one leg straight.', 'Drive your hips up and squeeze.', 'Lower slowly.'],
      fig: {hl: ['legs'], touch: {feet: 0}, pin: {j: 'anL', x: .6}, props: [{x: [-1.1, -.45], h: .42, z: .35}],
        a: {t: 258, h: 252, ua: 90, fa: 90, th: 130, sh: -22, th2: 150, sh2: 150, ft: 90}, b: {t: 282, h: 270, ua: 90, fa: 90, th: 108, sh: -4, th2: 108, sh2: 108, ft: 90}}}),

    slcalf: E('slcalf', 'Single-leg calf raises', 10, 15, {
      grp: 'legs', side: true, load: true, w0: 20, mus: 'Calves',
      tip: 'Hold a wall for balance with one hand, the 20 lb dumbbell in the other.',
      up: 'Go up to the 35 lb dumbbell, or do them off a step.',
      st: ['One hand on a wall, one foot lifted.', 'Rise onto the toes.', 'Lower slowly.'],
      fig: {hl: ['legs'], touch: {feet: 0}, pin: {j: 'toL', x: .1}, props: [{x: [.52, .62], h: 1.5, z: .45}],
        a: {ua: 62, fa: 84, ft: 90, th2: 8, sh2: -105, ft2: 0}, b: {ua: 62, fa: 84, ft: 38, th: 4, sh: 4, th2: 8, sh2: -105, ft2: 0}}}),

    legraise: E('legraise', 'Leg raises', 10, 15, {
      grp: 'core', mus: 'Lower abs',
      tip: 'Keep your lower back on the floor.',
      up: 'Lower more slowly.',
      st: ['Lie on your back, hands under your hips.', 'Raise your straight legs up.', 'Lower slowly without touching the floor.'],
      fig: {hl: ['torso'], touch: {back: 0}, pin: {j: 'P', x: 0},
        a: {t: 270, h: 270, ua: 88, fa: 88, th: 96, sh: 96, ft: 100}, b: {t: 270, h: 270, ua: 88, fa: 88, th: 176, sh: 178, ft: 130}}})
  };

  var DAYS = {
    UA: {name: 'Upper A', ex: ['pushup', 'pullup', 'press', 'oarow', 'latraise', 'curl']},
    LA: {name: 'Lower A', ex: ['slowsq', 'splitsq', 'bridge', 'calf', 'hollow']},
    UB: {name: 'Upper B', ex: ['chinup', 'elevpush', 'row', 'pike', 'triext']},
    LB: {name: 'Lower B', ex: ['revlunge', 'slthrust', 'slcalf', 'legraise', 'sideplank']}
  };
  /* Monday first: Mon Upper A, Tue Lower A, Thu Upper B, Fri Lower B */
  var WEEK = ['UA', 'LA', null, 'UB', 'LB', null, null];
  var GROUPS = {push: ['Push', '#c79bff'], back: ['Back', '#6fb4ff'], arms: ['Arms', '#ff7aa8'], legs: ['Legs', '#ffc23a'], core: ['Core', '#4fd8b8']};

  root.ForjaData = {EX: EX, DAYS: DAYS, WEEK: WEEK, GROUPS: GROUPS};
})(window);
