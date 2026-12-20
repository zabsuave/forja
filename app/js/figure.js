/* Forja figure engine.
   A posable clay mannequin drawn on a canvas. Written for Forja from scratch.

   How poses work
   - A pose is a handful of ABSOLUTE segment angles in degrees (the figure faces right, +x).
     0 = pointing straight down, 90 = pointing forward, 180 = pointing straight up, -90 = pointing back.
       t  torso (hips to neck)        h  head (defaults to t)
       ua upper arm   fa forearm      th thigh   sh shin   ft foot (ankle to toe)
     Add a "2" (ua2, th2 ...) for the right-hand limb; without it both sides match.
   - The engine places the body itself. "touch" says which parts rest on a surface and how high that
     surface is (feet, hands, elbows, hip, back, knees). "pin" keeps one joint at a fixed x so
     feet and hands do not slide while the pose animates from a to b.
   - "props" are simple boxes (a chair, a couch, a wall) drawn behind the figure. */
(function (root) {
  "use strict";
  var R = Math.PI / 180;
  var SEG = {torso: .52, neck: .05, head: .115, ua: .30, fa: .28, th: .44, sh: .43, ft: .20, sw: .19, hw: .09};
  var RAD = {torso: .105, hips: .075, shoulders: .055, ua: .046, fa: .039, th: .072, sh: .054, ft: .03};
  var TOUCH = {
    feet: {pts: ['anL', 'anR', 'toL', 'toR'], off: .06},
    hands: {pts: ['waL', 'waR'], off: .04},
    elbows: {pts: ['elL', 'elR'], off: .05},
    knees: {pts: ['knL', 'knR'], off: .07},
    hip: {pts: ['P'], off: .1},
    back: {pts: ['P', 'N'], off: .1}
  };

  function dir(a) { a *= R; return [Math.sin(a), -Math.cos(a)]; }
  function step(p, a, len) { var d = dir(a); return [p[0] + d[0] * len, p[1] + d[1] * len]; }
  function pick(p, k, d) { return p[k] !== undefined ? p[k] : d; }
  function side(p, k, i, d) { return i && p[k + '2'] !== undefined ? p[k + '2'] : pick(p, k, d); }

  /* joints relative to the pelvis, as [x, y, z] (z: +left side of the body, -right side) */
  function skeleton(p) {
    var t = pick(p, 't', 180), h = pick(p, 'h', t), J = {};
    var P = [0, 0], N = step(P, t, SEG.torso), S = step(P, t, SEG.torso - .035);
    J.P = [0, 0, 0]; J.N = [N[0], N[1], 0];
    var hd = step(N, h, SEG.neck + SEG.head); J.hd = [hd[0], hd[1], 0];
    [0, 1].forEach(function (i) {
      var n = i ? 'R' : 'L', z = i ? -1 : 1;
      var el = step(S, side(p, 'ua', i, 0), SEG.ua), wa = step(el, side(p, 'fa', i, 0), SEG.fa);
      var kn = step(P, side(p, 'th', i, 0), SEG.th), an = step(kn, side(p, 'sh', i, 0), SEG.sh), to = step(an, side(p, 'ft', i, 90), SEG.ft);
      J['sh' + n] = [S[0], S[1], z * SEG.sw];
      J['el' + n] = [el[0], el[1], z * SEG.sw]; J['wa' + n] = [wa[0], wa[1], z * SEG.sw];
      J['hp' + n] = [0, 0, z * SEG.hw];
      J['kn' + n] = [kn[0], kn[1], z * SEG.hw]; J['an' + n] = [an[0], an[1], z * SEG.hw]; J['to' + n] = [to[0], to[1], z * SEG.hw];
    });
    return J;
  }

  /* put the skeleton in the world: rest on the touch surfaces, hold the pin */
  function place(def, p) {
    var J = skeleton(p), k, n, py = -1e9, px = 0, touch = def.touch || {feet: 0};
    for (k in touch) {
      var g = TOUCH[k], low = 1e9;
      g.pts.forEach(function (q) { low = Math.min(low, J[q][1]); });
      py = Math.max(py, touch[k] + g.off - low);
    }
    py += pick(p, 'dy', 0);
    if (def.pin) px = def.pin.x - J[def.pin.j][0];
    var out = {};
    for (n in J) out[n] = [J[n][0] + px, J[n][1] + py, J[n][2]];
    return out;
  }

  function mixPose(a, b, u) {
    var o = {}, k;
    for (k in a) o[k] = typeof a[k] === 'number' && typeof b[k] === 'number' ? a[k] + (b[k] - a[k]) * u : a[k];
    for (k in b) if (o[k] === undefined) o[k] = b[k];
    return o;
  }

  /* Everything the camera needs to frame the exercise: computed once per exercise. */
  function bounds(def) {
    if (def._b) return def._b;
    var x0 = 1e9, x1 = -1e9, y1 = 0, pts = [];
    [def.a, def.b].forEach(function (p) { var J = place(def, p), n; for (n in J) pts.push(J[n]); });
    pts.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
    (def.props || []).forEach(function (b) { x0 = Math.min(x0, b.x[0]); x1 = Math.max(x1, b.x[1]); y1 = Math.max(y1, b.h); });
    x0 -= .22; x1 += .22; y1 += .2;
    return (def._b = {x0: x0, x1: x1, y1: y1, w: x1 - x0, h: y1 + .06});
  }

  function shade(c, f) { return 'rgb(' + c.map(function (v) { return Math.max(0, Math.min(255, Math.round(v * f))); }).join(',') + ')'; }

  /* Draw one frame. u = 0..1 between pose a and b. yaw in radians. opts: {rgb, w, h, weights, still} */
  function draw(cv, def, u, yaw, opts) {
    opts = opts || {};
    var W = cv.clientWidth || 100, H = cv.clientHeight || W, dpr = Math.min(root.devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    var c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    var B = bounds(def), sc = Math.min(W * .94 / B.w, H * .9 / B.h), cx = (B.x0 + B.x1) / 2, base = H / 2 + B.h * sc / 2 - .03 * sc;
    var co = Math.cos(yaw), si = Math.sin(yaw);
    function pr(p) {
      var x = p[0] - cx, X = x * co + p[2] * si, Z = -x * si + p[2] * co, f = 1 / (1 - Z * .1);
      return [W / 2 + X * sc * f, base - p[1] * sc * f + Z * sc * .14, Z, f];
    }
    var J = place(def, mixPose(def.a, def.b, u)), lit = def.hl || [], acc = opts.rgb || [255, 122, 146], items = [];

    /* floor */
    var fl = [[B.x0, 0, -.6], [B.x1, 0, -.6], [B.x1, 0, .6], [B.x0, 0, .6]].map(pr);
    c.fillStyle = '#170f12'; c.strokeStyle = '#2a1d22'; c.lineWidth = 1;
    c.beginPath(); fl.forEach(function (q, i) { i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); c.fill(); c.stroke();

    /* props: boxes */
    (def.props || []).forEach(function (b) {
      if (b.bar) {
        var A0 = pr([b.x[0], b.h, 0]), A1 = pr([b.x[1], b.h, 0]);
        c.lineCap = 'round'; c.strokeStyle = '#120b0d'; c.lineWidth = .055 * sc + 2; c.beginPath(); c.moveTo(A0[0], A0[1]); c.lineTo(A1[0], A1[1]); c.stroke();
        c.strokeStyle = '#8a6f78'; c.lineWidth = .04 * sc; c.beginPath(); c.moveTo(A0[0], A0[1]); c.lineTo(A1[0], A1[1]); c.stroke();
        return;
      }
      var zz = b.z || .3, xs = b.x, h = b.h, cs = [];
      [0, h].forEach(function (y) { [[xs[0], -zz], [xs[1], -zz], [xs[1], zz], [xs[0], zz]].forEach(function (q) { cs.push(pr([q[0], y, q[1]])); }); });
      var faces = [[0, 1, 2, 3, 1.0], [4, 5, 6, 7, 1.5], [0, 1, 5, 4, .85], [1, 2, 6, 5, .8], [2, 3, 7, 6, .85], [3, 0, 4, 7, .8]];
      faces.map(function (f) { var z = (cs[f[0]][2] + cs[f[1]][2] + cs[f[2]][2] + cs[f[3]][2]) / 4; return {f: f, z: z}; })
        .sort(function (a, b2) { return a.z - b2.z; })
        .forEach(function (o) {
          c.fillStyle = shade([74, 52, 60], o.f[4]); c.strokeStyle = '#120b0d'; c.lineWidth = 1;
          c.beginPath(); for (var i = 0; i < 4; i++) { var q = cs[o.f[i]]; i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.closePath(); c.fill(); c.stroke();
        });
    });

    function cap(a, b, r, grp, key) {
      var A = pr(J[a]), Bq = pr(J[b]);
      items.push({z: (A[2] + Bq[2]) / 2 + (key || 0), draw: function () {
        var on = lit.indexOf(grp) > -1, base3 = on ? acc : [214, 202, 196], f = .78 + (A[2] + Bq[2]) * .13;
        var lw = 2 * r * sc * (A[3] + Bq[3]) / 2;
        c.lineCap = 'round';
        c.strokeStyle = '#0c0708'; c.lineWidth = lw + 3; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(Bq[0], Bq[1]); c.stroke();
        c.strokeStyle = shade(base3, f); c.lineWidth = lw; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(Bq[0], Bq[1]); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,' + (on ? .28 : .3) + ')'; c.lineWidth = Math.max(1, lw * .22);
        c.beginPath(); c.moveTo(A[0] - lw * .2, A[1] - lw * .22); c.lineTo(Bq[0] - lw * .2, Bq[1] - lw * .22); c.stroke();
      }});
    }

    cap('P', 'N', RAD.torso, 'torso', .02);
    cap('hpL', 'hpR', RAD.hips, 'legs', 0);
    cap('shL', 'shR', RAD.shoulders, 'arms', .02);
    ['L', 'R'].forEach(function (s) {
      cap('sh' + s, 'el' + s, RAD.ua, 'arms'); cap('el' + s, 'wa' + s, RAD.fa, 'arms');
      cap('hp' + s, 'kn' + s, RAD.th, 'legs'); cap('kn' + s, 'an' + s, RAD.sh, 'legs'); cap('an' + s, 'to' + s, RAD.ft, 'legs');
      if (opts.weights) {
        var w = J['wa' + s], A = pr([w[0], w[1], w[2] - .085]), Bq = pr([w[0], w[1], w[2] + .085]);
        items.push({z: (A[2] + Bq[2]) / 2 + .05, draw: function () {
          c.lineCap = 'round'; c.strokeStyle = '#0c0708'; c.lineWidth = .075 * sc * A[3]; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(Bq[0], Bq[1]); c.stroke();
          c.strokeStyle = '#6b5b62'; c.lineWidth = .05 * sc * A[3]; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(Bq[0], Bq[1]); c.stroke();
        }});
      }
    });
    var N = pr(J.N), H2 = pr(J.hd), rr = SEG.head * sc * H2[3];
    items.push({z: H2[2] + .03, draw: function () {
      c.lineCap = 'round'; c.strokeStyle = '#0c0708'; c.lineWidth = .06 * sc * N[3] + 3; c.beginPath(); c.moveTo(N[0], N[1]); c.lineTo(H2[0], H2[1]); c.stroke();
      var g = c.createRadialGradient(H2[0] - rr * .35, H2[1] - rr * .4, rr * .1, H2[0], H2[1], rr);
      g.addColorStop(0, '#f3ebe6'); g.addColorStop(1, '#b8a9a2');
      c.fillStyle = '#0c0708'; c.beginPath(); c.arc(H2[0], H2[1], rr + 1.5, 0, 7); c.fill();
      c.fillStyle = g; c.beginPath(); c.arc(H2[0], H2[1], rr, 0, 7); c.fill();
    }});

    items.sort(function (a, b) { return a.z - b.z; }).forEach(function (it) { it.draw(); });
  }

  root.Figure = {draw: draw, place: place, mixPose: mixPose, bounds: bounds};
})(window);
