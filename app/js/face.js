/* Forja face check: measures a selfie on this phone with MediaPipe Face Landmarker (no upload, no account),
   compares each day to your own baseline, and looks for habits that go with a puffier face.
   Nothing here is a medical measurement: it is shape change relative to you, in the same light and pose. */
(function (root) {
  "use strict";
  var lib = null, landmarker = null, loading = null;

  /* ---------- model loading (first use only; the service worker keeps it for offline) ---------- */
  function load() {
    if (landmarker) return Promise.resolve(landmarker);
    if (loading) return loading;
    loading = import('../vendor/vision_bundle.mjs').then(function (m) {
      lib = m;
      return m.FilesetResolver.forVisionTasks('vendor/wasm');
    }).then(function (files) {
      return lib.FaceLandmarker.createFromOptions(files, {
        baseOptions: {modelAssetPath: 'vendor/face_landmarker.task', delegate: 'CPU'},
        runningMode: 'IMAGE', numFaces: 1
      });
    }).then(function (lm) { landmarker = lm; return lm; }, function (e) { loading = null; throw e; });
    return loading;
  }

  /* ---------- measuring ---------- */
  /* Landmark numbers are the standard MediaPipe face-mesh points. Everything is divided by the distance
     between the outer eye corners, so how far the camera is does not matter. */
  function measure(pts, w, h) {
    function P(i) { return {x: pts[i].x * w, y: pts[i].y * h}; }
    function d(a, b) { var A = P(a), B = P(b); return Math.hypot(A.x - B.x, A.y - B.y); }
    var iod = d(33, 263), a = P(33), b = P(263);
    var roll = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    var dl = d(234, 1), dr = d(454, 1), yaw = (dl - dr) / (dl + dr);
    return {
      m: {
        width: d(234, 454) / iod,                         /* whole face width */
        cheeks: d(205, 425) / iod,                        /* cheek fullness */
        jaw: d(172, 397) / iod,                           /* jaw width */
        eyes: ((d(159, 145) + d(386, 374)) / 2) / iod     /* how open the eyes are (puffy eyes are narrower) */
      },
      roll: roll, yaw: yaw
    };
  }
  /* The model can run on still photos (IMAGE) or on the live camera (VIDEO). Switch only when needed. */
  var cur = 'IMAGE';
  function setMode(m) {
    return load().then(function (lm) {
      if (cur === m) return lm;
      cur = m;
      return Promise.resolve(lm.setOptions({runningMode: m})).then(function () { return lm; });
    });
  }
  function analyze(canvas) {
    return setMode('IMAGE').then(function (lm) {
      var res = lm.detect(canvas);
      if (!res.faceLandmarks || !res.faceLandmarks.length) return {ok: false, reason: 'I could not find a face. Try brighter light and face the camera.'};
      var pts = res.faceLandmarks[0], r = measure(pts, canvas.width, canvas.height);
      if (Math.abs(r.roll) > 7) return {ok: false, reason: 'Your head is tilted. Hold the phone level, at eye height.', pts: pts};
      if (Math.abs(r.yaw) > .08) return {ok: false, reason: 'Your face is turned. Look straight at the camera.', pts: pts};
      return {ok: true, m: r.m, pts: pts};
    });
  }

  /* ---------- live view ---------- */
  function liveStart() { return setMode('VIDEO'); }
  /* null = not ready yet, {found:false}, or the 478 points plus tilt/turn */
  function liveRead(video) {
    if (!landmarker || cur !== 'VIDEO' || video.readyState < 2 || !video.videoWidth) return null;
    var res = landmarker.detectForVideo(video, performance.now());
    if (!res.faceLandmarks || !res.faceLandmarks.length) return {found: false};
    var p = res.faceLandmarks[0], r = measure(p, video.videoWidth, video.videoHeight);
    return {found: true, pts: p, roll: r.roll, yaw: r.yaw};
  }
  /* The exact point pairs that are measured. Each line below is one of the numbers behind the percentages. */
  var LINES = [['width', 234, 454], ['cheeks', 205, 425], ['jaw', 172, 397], ['eyes', 159, 145], ['eyes', 386, 374]];
  /* Draws the face mesh, then the measured lines on top. colors = {width:'#..', ...} per area. */
  function draw(g, pts, map, o) {
    o = o || {};
    function seg(list, style, w) {
      g.strokeStyle = style; g.lineWidth = w; g.beginPath();
      list.forEach(function (c) { var a = map(pts[c.start]), b = map(pts[c.end]); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); });
      g.stroke();
    }
    var F = lib.FaceLandmarker;
    seg(F.FACE_LANDMARKS_TESSELATION, o.mesh || 'rgba(255,255,255,.30)', .7);
    seg(F.FACE_LANDMARKS_FACE_OVAL, o.edge || 'rgba(255,255,255,.85)', 2);
    seg(F.FACE_LANDMARKS_LEFT_EYE.concat(F.FACE_LANDMARKS_RIGHT_EYE, F.FACE_LANDMARKS_LIPS), o.edge || 'rgba(255,255,255,.7)', 1.2);
    LINES.forEach(function (L) {
      var a = map(pts[L[1]]), b = map(pts[L[2]]), col = (o.colors && o.colors[L[0]]) || '#7fd6ff';
      g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 3; g.lineCap = 'round';
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      [a, b].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 4.5, 0, 7); g.fill(); });
    });
  }
  /* Fit a w by h picture into a box: returns a function turning a 0..1 point into box pixels. fit 'cover' fills, 'contain' shows all. */
  function mapper(bw, bh, w, h, fit) {
    var s = fit === 'contain' ? Math.min(bw / w, bh / h) : Math.max(bw / w, bh / h), ox = (w * s - bw) / 2, oy = (h * s - bh) / 2;
    var f = function (p) { return [p.x * w * s - ox, p.y * h * s - oy]; };
    f.s = s; f.ox = ox; f.oy = oy; return f;
  }

  /* ---------- baseline and puffiness index ---------- */
  var AREAS = [['width', 'Face width'], ['cheeks', 'Cheeks'], ['jaw', 'Jawline'], ['eyes', 'Eyes']];
  function median(a) { var s = a.slice().sort(function (x, y) { return x - y; }), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; }
  function scans(face) { return Object.keys(face || {}).sort().filter(function (k) { return face[k] && face[k].m; }); }
  function baseline(face) {
    var ks = scans(face).slice(0, 5); if (ks.length < 3) return null;
    var b = {}; AREAS.forEach(function (a) { b[a[0]] = median(ks.map(function (k) { return face[k].m[a[0]]; })); });
    return b;
  }
  /* percent change vs baseline per area, positive = fuller / puffier */
  function change(m, base) {
    var o = {};
    AREAS.forEach(function (a) { var k = a[0]; o[k] = (k === 'eyes' ? base[k] / m[k] - 1 : m[k] / base[k] - 1) * 100; });
    o.all = (o.width + o.cheeks + o.jaw + o.eyes) / 4;
    return o;
  }
  function series(face) {
    var base = baseline(face); if (!base) return [];
    return scans(face).map(function (k) { return {d: k, c: change(face[k].m, base)}; });
  }

  /* ---------- habits ---------- */
  var HABITS = [
    {id: 'sleep', name: 'Sleep last night', opts: ['Under 6h', '6 to 7.5h', '7.5h+'], bad: function (v) { return v === 0; }},
    {id: 'salt', name: 'Salt yesterday', opts: ['Low', 'Normal', 'High'], bad: function (v) { return v === 2; }},
    {id: 'sugar', name: 'Over your sugar limit yesterday', opts: [], auto: true, bad: function (v) { return v === 2; }},
    {id: 'water', name: 'Water yesterday', opts: ['Low', 'Good', 'Lots'], bad: function (v) { return v === 0; }}
  ];
  /* For each habit: face change on "bad" days vs the other days. Needs enough days of both. */
  function triggers(face, habits) {
    var ser = series(face), out = [], paired = 0;
    ser.forEach(function (s) { if (habits[s.d]) paired++; });
    HABITS.forEach(function (h) {
      var bad = [], ok = [];
      ser.forEach(function (s) { var v = habits[s.d] && habits[s.d][h.id]; if (v === undefined || v === null) return; (h.bad(v) ? bad : ok).push(s.c.all); });
      if (bad.length < 3 || ok.length < 3) return;
      var mean = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
      out.push({id: h.id, name: h.name, diff: mean(bad) - mean(ok), nBad: bad.length, nOk: ok.length});
    });
    out.sort(function (a, b) { return b.diff - a.diff; });
    return {paired: paired, list: out};
  }

  /* Old versions kept small selfie thumbnails in this phone's storage. They are never shown now, so remove them. */
  try { if (root.indexedDB) root.indexedDB.deleteDatabase('forja-face'); } catch (e) {}

  root.ForjaFace = {liveStart: liveStart, liveRead: liveRead, draw: draw, mapper: mapper, LINES: LINES, load: load, ready: function () { return !!landmarker; }, analyze: analyze, AREAS: AREAS, HABITS: HABITS, scans: scans, baseline: baseline, change: change, series: series, triggers: triggers, measure: measure};
})(window);
