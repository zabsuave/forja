/* Forja app. One state object, one render function, events caught at the document. Written from scratch. */
(function () {
  "use strict";
  var D = ForjaData, EX = D.EX, DAYS = D.DAYS, WEEK = D.WEEK, GROUPS = D.GROUPS;
  var KEY = 'forja.v1', OLDKEY = 'miEntreno.v1';
  var SAVED = ['v', 'setup', 'name', 'weight', 'equip', 'start', 'logs', 'weights', 'lastBackup', 'face', 'habits', 'sugar', 'sugarMax'];
  var REST_SECS = 90;

  /* ---------- state and saving ---------- */
  var S = (function () {
    var s = {v: 1, setup: false, name: '', weight: '', equip: 'none', start: null, logs: {}, weights: [], lastBackup: null, face: {}, habits: {}, sugar: {}, sugarMax: 25,
      view: 'start', dayKey: null, exi: 0, preview: false, draft: {}, rest: 0, hold: null, note: '', saveFailed: false};
    var raw = null;
    try { raw = localStorage.getItem(KEY) || localStorage.getItem(OLDKEY); } catch (e) {}
    if (!raw) { s.setup = true; s.equip = 'db'; s.start = key(today()); s.view = 'today'; s.fresh = true; return s; }
    try {
      var o = JSON.parse(raw);
      if (!isBackup(o)) throw 0;
      SAVED.forEach(function (k) { if (o[k] !== undefined) s[k] = o[k]; });
      s.face = s.face || {}; s.habits = s.habits || {}; s.sugar = s.sugar || {}; s.sugarMax = s.sugarMax || 25;
      s.view = 'today'; s.setup = true; if (!s.start) s.start = key(today());
    } catch (e) { try { localStorage.setItem(KEY + '.damaged-' + Date.now(), raw); } catch (_) {} }
    return s;
  })();
  function isBackup(o) { return !!o && o.v === 1 && !!o.logs && typeof o.logs === 'object' && Array.isArray(o.weights); }
  function pack() { var o = {}; SAVED.forEach(function (k) { o[k] = S[k]; }); return o; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(pack())); S.saveFailed = false; } catch (e) { S.saveFailed = true; } }
  if (S.fresh) { delete S.fresh; save(); }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});

  /* ---------- small helpers ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function key(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function today() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function dow(d) { return (d.getDay() + 6) % 7; }                       /* Monday = 0 */
  function planOf(d) { return WEEK[dow(d)]; }
  function fmt(d, o) { return new Intl.DateTimeFormat('en-US', o).format(d); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function clock(s) { return Math.floor(s / 60) + ':' + pad(s % 60); }
  function hex(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }

  var ICON = {
    today: '<path d="M4 11l8-7 8 7M6 10v9h12v-9"/>', plan: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    face: '<path d="M12 3c-4 0-6.5 3-6.5 7.5 0 5 3 10.5 6.5 10.5s6.500-5.500 6.500-10.500C18.500 6 16 3 12 3z"/><path d="M9 10.500h.01M15 10.500h.01M9.500 15c1.500 1 3.500 1 5 0"/>',
    chart: '<path d="M4 20V5M4 20h16M8 15l4-4 3 3 5-7"/>', plus: '<path d="M12 5v14M5 12h14"/>', back: '<path d="M15 5l-7 7 7 7"/>',
    gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', warn: '<path d="M12 4l9 16H3zM12 10v4M12 17v.5"/>', up: '<path d="M12 19V6M6 11l6-6 6 6"/>',
    down: '<path d="M12 5v13M6 13l6 6 6-6"/>', flat: '<path d="M5 12h14"/>', play: '<path d="M8 5l11 7-11 7z"/>', skip: '<path d="M6 5l9 7-9 7zM18 5v14"/>'
  };
  function ico(n, c) { return '<svg class="ico ' + (c || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + '</svg>'; }

  /* ---------- plan logic ---------- */
  function weekNo() { return S.start ? Math.max(0, Math.floor((today() - parse(S.start)) / 864e5 / 7)) : 0; }
  function light() { return (weekNo() + 1) % 4 === 0; }
  function nSets() { return light() ? 2 : 3; }
  function done(k) { var e = S.logs[k]; return !!(e && e.done); }
  function tk() { return key(today()); }
  function dayName(dk) { return DAYS[dk].name; }

  /* planned days in the last 6 days that were never done (a catch-up on a later day counts) */
  function missedDays() {
    if (!S.start) return [];
    var t = today(), st = parse(S.start), out = [], i, d, p, j, c;
    for (i = 6; i >= 1; i--) {
      d = addDays(t, -i); p = planOf(d);
      if (!p || d < st) continue;
      var ok = false;
      for (j = 0; j <= i; j++) { c = S.logs[key(addDays(d, j))]; if (c && c.done && c.day === p) { ok = true; break; } }
      if (!ok) out.push({date: d, dk: p});
    }
    return out;
  }
  function streak() {
    var t = today(), n = 0, i = 0, d, p;
    if (!S.start) return 0;
    for (i = 0; i < 400; i++) {
      d = addDays(t, -i); if (d < parse(S.start)) break;
      p = planOf(d);
      if (!p) continue;
      if (done(key(d))) n++;
      else if (i > 0) break;
    }
    return n;
  }
  function sessionsOf(id, before) {
    return Object.keys(S.logs).sort().reverse().filter(function (k) { return (!before || k < before) && S.logs[k].ex && S.logs[k].ex[id]; })
      .map(function (k) { return S.logs[k].ex[id].filter(Boolean); }).filter(function (a) { return a.length; });
  }
  function lastOf(id) { return sessionsOf(id, tk())[0] || null; }
  function entry() {
    var k = tk(), e = S.logs[k];
    if (!e) e = S.logs[k] = {day: S.dayKey || planOf(today()) || '', ex: {}, done: false};
    if (!e.ex) e.ex = {};
    return e;
  }
  function today_() { var e = S.logs[tk()]; return e && e.ex ? e.ex : {}; }

  function draftFor(id) {
    if (S.draft[id]) return S.draft[id];
    var ex = EX[id], last = lastOf(id), n = nSets(), logged = today_()[id] || [], out = [], i, p, base;
    for (i = 0; i < n; i++) {
      p = last ? (last[i] || last[last.length - 1]) : null;
      base = {r: p ? Math.min(ex.hi, p.r >= ex.hi ? ex.hi : p.r + (ex.hold ? 5 : 1)) : ex.lo, w: p && p.w ? p.w : (ex.load ? (ex.w0 !== undefined ? ex.w0 : 10) : 0)};
      if (logged[i]) base = {r: logged[i].r, w: logged[i].w};
      out.push(base);
    }
    return (S.draft[id] = out);
  }
  function showWeight(ex) { return !!ex.load; }

  /* ---------- screens ---------- */
  function figThumb(id) { return '<canvas class="fig" data-fig="' + id + '" style="--c:' + GROUPS[EX[id].grp][1] + '"></canvas>'; }
  function groupsOf(dk) {
    var seen = {}, out = [];
    DAYS[dk].ex.forEach(function (id) { var g = EX[id].grp; if (!seen[g]) { seen[g] = 1; out.push(GROUPS[g][0]); } });
    return out;
  }
  function exRows(dk, preview) {
    var log = today_();
    return '<div class="box list">' + DAYS[dk].ex.map(function (id) {
      var e = EX[id], d = !preview && log[id] && log[id].some(Boolean);
      return '<button class="item' + (d ? ' done' : '') + '" type="button" data-open="' + dk + ':' + id + '"' + (preview ? ' data-pv="1"' : '') + '>' + figThumb(id) +
        '<span class="fill"><b>' + esc(e.name) + (e.side ? ' ' + ('(each side)') : '') + '</b><span class="soft">' + e.lo + '–' + e.hi + (e.hold ? ' s' : ' reps') + '</span></span>' +
        (preview ? '' : '<span class="tick">' + (d ? ico('check', 's') : '') + '</span>') + '</button>';
    }).join('') + '</div>';
  }

  var V = {};
  V.start = function () {
    return '<h1 class="h-xl">' + ('Your training, at home.') + '</h1>' +
      '<p class="soft sub">' + ('4 days a week. Every fourth week is lighter. No gym needed.') + '</p>' +
      '<button class="btn" type="button" data-act="begin">' + ('Begin') + '</button>' +
      '<button class="link" type="button" data-act="restore">' + ('Have a backup? Load it here') + '</button>' +
      (S.note === 'rx' ? '<p class="bad" role="alert">' + ('That file is not a backup from this app.') + '</p>' : '');
  };

  V.today = function () {
    var t = today(), p = planOf(t), tkey = tk(), monday = addDays(t, -dow(t)), miss = missedDays(), h = '';
    h += '<h1 class="sr">' + ('Today') + '</h1>';
    h += '<div class="week" role="list">';
    for (var i = 0; i < 7; i++) {
      var d = addDays(monday, i), pk = WEEK[i], k = key(d), cls = 'wd';
      if (!pk) cls += ' off';
      if (pk && done(k)) cls += ' ok';
      else if (pk && d < t && miss.some(function (m) { return key(m.date) === k; })) cls += ' miss';
      if (i === dow(t)) cls += ' today';
      h += '<div class="' + cls + '" role="listitem"><span>' + cap(fmt(d, {weekday: 'narrow'})) + '</span><i>' + (pk && done(k) ? ico('check', 's') : d.getDate()) + '</i></div>';
    }
    h += '</div>';
    if (light()) h += '<p class="note">' + ('Light week: 2 sets instead of 3. Your body grows while it recovers.') + '</p>';
    if (S.saveFailed) h += '<div class="box warn">' + ico('warn') + '<p>' + ('I could not save on this phone. Make a backup in Settings.') + '</p></div>';
    if (miss.length) {
      var m = miss[0];
      h += '<div class="box warn">' + ico('warn') + '<div class="fill"><b>' + ('You missed: ') + esc(dayName(m.dk)) + '</b><p class="soft">' + cap(fmt(m.date, {weekday: 'long'})) + '. ' +
        ('Do it today and carry on with the week.') + '</p><button class="link" type="button" data-open="' + m.dk + ':' + DAYS[m.dk].ex[0] + '" data-catch="' + m.dk + '">' + ('Do it now') + '</button></div></div>';
    }
    var runDk = p && !done(tkey) ? p : null;
    if (runDk) {
      h += '<div class="box tile"><h2>' + esc(dayName(runDk)) + '</h2><p class="soft">' + cap(fmt(t, {weekday: 'long', month: 'long', day: 'numeric'})) + ' · ' + nSets() + (' sets') + '</p>' +
        '<div class="tags">' + groupsOf(runDk).map(function (g) { return '<span class="tag">' + g + '</span>'; }).join('') + '</div>' +
        '<p class="soft" style="margin:10px 0">' + ('Warm up first, 3 minutes: arm circles, cat-cow, a slow deep squat hold. Never force a stretch.') + '</p>' + '<button class="btn" type="button" data-open="' + runDk + ':' + DAYS[runDk].ex[0] + '">' + ico('play', 's') + ('Start workout') + '</button></div>';
      h += sugarCard() + exRows(runDk, false);
    } else if (p && done(tkey)) {
      h += '<div class="box tile"><h2>' + ('Done') + '</h2><p class="soft">' + ('Good work. Rest up and eat well.') + '</p></div>' + sugarCard() + exRows(p, false);
    } else {
      var nx = null, j; for (j = 1; j < 8 && !nx; j++) { if (planOf(addDays(t, j))) nx = {d: addDays(t, j), dk: planOf(addDays(t, j))}; }
      h += '<div class="box tile"><h2>' + ('Rest day') + '</h2><p class="soft">' + (dow(t) === 5 ? ('Optional: an easy 15 to 20 minute run, slow enough to talk. ') : '') + (nx ? ('Next: ') + esc(dayName(nx.dk)) + ' · ' + cap(fmt(nx.d, {weekday: 'long'})) : '') + '</p></div>';
    }
    if (!runDk && !(p && done(tkey))) h += sugarCard();
    return h;
  };

  V.plan = function () {
    return '<h1 class="h-xl">' + ('The plan') + '</h1><p class="soft sub">' + ('Monday and Tuesday, Thursday and Friday. Tap an exercise to see how it is done.') + '</p>' +
      Object.keys(DAYS).map(function (dk) {
        var wd = WEEK.indexOf(dk);
        return '<div class="box"><div class="line"><h2 class="h-md fill">' + esc(dayName(dk)) + '</h2><span class="soft">' + cap(fmt(addDays(addDays(today(), -dow(today())), wd), {weekday: 'long'})) + '</span></div>' + exRows(dk, true).replace('box list', 'list').replace('class="list"', 'class="list" style="padding:4px 0 0"') + '</div>';
      }).join('');
  };

  function wlRow(w) {
    return '<div class="wl"><span class="fill">' + cap(fmt(parse(w.d), {month: 'short', day: 'numeric'})) + '</span><b>' + w.w + ' lb</b><button class="mini" type="button" data-delw="' + w.d + '" aria-label="' + ('Delete') + '">' + ico('flat', 's') + '</button></div>';
  }
  function chart() {
    var ws = S.weights.slice(-20);
    if (ws.length < 2) return '<p class="soft">' + ('Log your weight twice to see the line.') + '</p>';
    var W = 320, H = 120, p = 14, mn = Math.min.apply(null, ws.map(function (w) { return w.w; })), mx = Math.max.apply(null, ws.map(function (w) { return w.w; }));
    if (mx - mn < 2) { mx += 1; mn -= 1; }
    var pts = ws.map(function (w, i) { return [p + i * (W - 2 * p) / (ws.length - 1), H - p - (w.w - mn) / (mx - mn) * (H - 2 * p)]; });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + ('Weight chart') + '"><polyline fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="' +
      pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '"/>' + pts.map(function (q) { return '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3.5" fill="var(--ground)" stroke="var(--accent)" stroke-width="2"/>'; }).join('') +
      '</svg><div class="line soft" style="justify-content:space-between"><span>' + mn.toFixed(0) + ' lb</span><span>' + mx.toFixed(0) + ' lb</span></div>';
  }
  /* ---------- sugar ---------- */
  function sugarOf(k) { return (S.sugar[k] || []).reduce(function (x, y) { return x + y; }, 0); }
  function sugarCard() {
    var k = tk(), n = sugarOf(k), mx = S.sugarMax, over = n > mx, w = Math.min(100, Math.round(n / mx * 100));
    return '<div class="box sugar' + (over ? ' over' : '') + '"><div class="line"><h2 class="h-md fill">Added sugar</h2><b class="sg-n">' + n + ' <span class="soft">/ ' + mx + ' g</span></b></div>' +
      '<div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="' + mx + '" aria-valuenow="' + n + '"><i style="width:' + w + '%"></i></div>' +
      '<p class="soft" style="margin:8px 0 10px">' + (over ? 'Over your limit today. Tomorrow is a fresh start.' : n === 0 ? 'Nothing logged yet. Check labels for "added sugars".' : (mx - n) + ' g left today.') + '</p>' +
      '<div class="sgrow"><button type="button" class="mini" data-sugar="+5">+5</button><button type="button" class="mini" data-sugar="+10">+10</button><button type="button" class="mini" data-sugar="+20">+20</button>' +
      '<button type="button" class="mini" data-sugar="+39" title="A can of soda">+39 can</button><button type="button" class="mini" data-sugar="undo"' + (n ? '' : ' disabled') + '>Undo</button></div>' +
      '<form class="weigh" id="sForm" style="margin-top:8px"><input id="sIn" type="number" inputmode="numeric" min="1" max="300" placeholder="Other grams" aria-label="Grams of sugar"><button class="btn quiet" type="submit">Add</button></form></div>';
  }
  function sugarHistory() {
    var t = today(), bars = '', under = 0, streakN = 0, i, d, k, n, mx = S.sugarMax, top = mx * 1.6;
    for (i = 6; i >= 0; i--) {
      d = addDays(t, -i); k = key(d); n = sugarOf(k);
      bars += '<div class="sb"><i class="' + (n > mx ? 'o' : '') + '" style="height:' + Math.max(n ? 6 : 2, Math.min(100, n / Math.max(top, n) * 100)) + '%"></i><span>' + cap(fmt(d, {weekday: 'narrow'})) + '</span></div>';
      if (n && n <= mx) under++;
    }
    for (i = 0; i < 90; i++) { k = key(addDays(t, -i)); n = sugarOf(k); if (i === 0 && !n) continue; if (n && n <= mx) streakN++; else break; }
    return '<div class="box"><h2 class="h-md">Sugar, last 7 days</h2><div class="sbars" style="--lim:' + Math.round(mx / Math.max(top, 1) * 100) + '%">' + bars + '</div>' +
      '<p class="soft">' + streakN + (streakN === 1 ? ' day' : ' days') + ' in a row under ' + mx + ' g · ' + under + ' of the last 7 under</p></div>';
  }

  V.progress = function () {
    var t = today(), st = streak(), dots = '', labs = '', i, d, k, p, monday = addDays(t, -dow(t) - 21), miss = missedDays();
    for (i = 0; i < 28; i++) {
      d = addDays(monday, i); k = key(d); p = planOf(d);
      var c = done(k) ? 'd' : (p && d < t && S.start && d >= parse(S.start) ? (miss.some(function (m) { return key(m.date) === k; }) ? 'm' : 'f') : (p ? 'f' : ''));
      if (done(k)) c = 'd';
      dots += '<i class="' + c + (k === tk() ? ' n' : '') + '" title="' + k + '"></i>';
    }
    for (i = 0; i < 7; i++) labs += '<span>' + cap(fmt(addDays(monday, i), {weekday: 'narrow'})) + '</span>';
    var done30 = Object.keys(S.logs).filter(function (x) { return S.logs[x].done; }).length;
    var ws = S.weights.slice().reverse().slice(0, 5);
    var str = Object.keys(EX).map(function (id) {
      var ss = sessionsOf(id); if (!ss.length) return '';
      var tot = function (a) { return a.reduce(function (x, y) { return x + y.r; }, 0); }, a = tot(ss[0]), b = ss[1] ? tot(ss[1]) : null, dl = b === null ? 'flat' : (a > b ? 'up' : a < b ? 'down' : 'flat');
      return '<li><span class="fill">' + esc(EX[id].name) + '</span><b>' + a + (EX[id].hold ? ' s' : '') + '</b><span class="delta ' + dl + '">' + ico(dl, 's') + (b === null ? '' : Math.abs(a - b)) + '</span></li>';
    }).join('');
    return '<h1 class="h-xl">' + ('Your progress') + '</h1>' +
      '<div class="box"><div class="streak"><div class="num">' + st + '</div><div><b>' + ('workouts in a row') + '</b><p class="soft">' + done30 + (' in total') + '</p></div></div>' +
      '<div class="dots">' + dots + '</div><div class="dlab">' + labs + '</div><p class="soft" style="margin-top:10px">' + ('Filled = done · dashed = missed · outline = still to do') + '</p></div>' +
      '<div class="box"><h2 class="h-md">' + ('Weight') + '</h2>' + chart() +
      '<form class="weigh" id="wForm"><input id="wIn" type="number" inputmode="decimal" step="0.1" min="40" max="900" placeholder="lb" aria-label="' + ('Weight in pounds') + '"><button class="btn" type="submit">' + ('Save') + '</button></form>' +
      (S.note === 'w' ? '<p class="okay" role="status">' + ('Weight saved.') + '</p>' : '') +
      (ws.length ? '<div style="margin-top:8px">' + ws.map(wlRow).join('') + '</div>' : '') + '</div>' +
      sugarHistory() + '<div class="box"><h2 class="h-md">' + ('Strength') + '</h2>' + (str ? '<ul class="rows">' + str + '</ul>' : '<p class="soft" style="margin-top:6px">' + ('Finish a workout and it will show up here.') + '</p>') + '</div>';
  };

  /* ---------- face tab ---------- */
  function pct(x) { return (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toFixed(1) + '%'; }
  function word(x) { return x > 1.5 ? 'fuller' : x < -1.5 ? 'leaner' : 'usual'; }
  function faceChart(ser) {
    var W = 320, H = 110, p = 14, vals = ser.map(function (s) { return s.c.all; }), mx = Math.max(3, Math.max.apply(null, vals)), mn = Math.min(-3, Math.min.apply(null, vals));
    var y = function (v) { return H - p - (v - mn) / (mx - mn) * (H - 2 * p); }, pts = ser.map(function (s, i) { return [p + i * (W - 2 * p) / (ser.length - 1), y(s.c.all)]; });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Face puffiness trend"><line x1="' + p + '" x2="' + (W - p) + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="var(--edge)" stroke-dasharray="4 4"/>' +
      '<polyline fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="' + pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '"/>' +
      pts.map(function (q) { return '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3" fill="var(--ground)" stroke="var(--accent)" stroke-width="2"/>'; }).join('') + '</svg>' +
      '<div class="line soft" style="justify-content:space-between"><span>leaner</span><span>dashed line = your baseline</span><span>fuller</span></div>';
  }
  V.face = function () {
    var F = ForjaFace, k = tk(), hab = S.habits[k] || {}, ser = F.series(S.face), sc = F.scans(S.face), base = F.baseline(S.face), cur = S.face[k], h = '';
    h += '<h1 class="h-xl">Face</h1><p class="soft sub">Same spot, same light, every morning. It compares you to you.</p>';
    h += '<div class="box"><h2 class="h-md">Morning log</h2><div class="habs">' + F.HABITS.filter(function (x) { return !x.auto; }).map(function (x) {
      return '<div class="hab"><span class="soft">' + x.name + '</span><div class="seg3">' + x.opts.map(function (o, i) {
        return '<button type="button" data-hab="' + x.id + ':' + i + '" aria-pressed="' + (hab[x.id] === i) + '">' + o + '</button>';
      }).join('') + '</div></div>';
    }).join('') + '</div></div>';
    h += '<div class="box"><h2 class="h-md">Morning photo</h2><p class="soft" style="margin:4px 0 12px">Neutral face, phone level at eye height, window light, no hat or glasses.</p>' +
      '<button class="btn" type="button" data-act="cam">' + (cur ? 'Retake photo' : 'Take photo') + '</button>' +
      '<button class="link" type="button" data-act="pick">Or choose a photo</button>' +
      (S.faceMsg ? '<p class="' + (S.faceGood ? 'okmsg' : S.faceBusy ? 'soft' : 'bad') + '" role="status">' + esc(S.faceMsg) + '</p>' : '') + '</div>';
    if (!base) {
      h += '<div class="box"><b>' + sc.length + ' of 3 mornings</b><p class="soft">' + (cur ? 'Today\'s scan is saved and the face was read fine. ' : '') +
        'A single photo can\'t tell you if you\'re bloated, because "bloated" means different from your own normal. Take ' + (3 - sc.length) + ' more morning' + (3 - sc.length === 1 ? '' : 's') +
        ' (one per day) to set your normal. From then on, every photo shows which area is fuller or leaner, in percent.</p>' +
        '</div>';
    } else if (cur) {
      var c = F.change(cur.m, base);
      h += '<div class="box"><div class="streak"><div class="num">' + pct(c.all) + '</div><div><b>vs your baseline</b><p class="soft">' + (c.all > 1.5 ? 'Fuller than usual today.' : c.all < -1.5 ? 'Leaner than usual today.' : 'About your usual. Changes under 1.5% are within the noise.') + '</p></div></div>' +
        '<ul class="rows">' + F.AREAS.map(function (a) { var v = c[a[0]]; return '<li><span class="fill">' + a[1] + '</span><b>' + pct(v) + '</b><span class="delta ' + (v > 1.5 ? 'down' : v < -1.5 ? 'up' : 'flat') + '">' + word(v) + '</span></li>'; }).join('') + '</ul>' + '</div>';
    }
    if (ser.length > 1) h += '<div class="box"><h2 class="h-md">Trend</h2>' + faceChart(ser.slice(-30)) + '</div>';
    var hx = {};
    Object.keys(S.face).forEach(function (d) {
      var yk = key(addDays(parse(d), -1)), v = S.habits[d] ? JSON.parse(JSON.stringify(S.habits[d])) : {};
      if (sugarOf(yk)) v.sugar = sugarOf(yk) > S.sugarMax ? 2 : 0;
      hx[d] = v;
    });
    var tr = F.triggers(S.face, hx);
    h += '<div class="box"><h2 class="h-md">What puffs you up</h2>';
    if (tr.paired < 10) h += '<p class="soft" style="margin-top:6px">Log your habits and scan for ' + (10 - tr.paired) + ' more mornings to see your own triggers.</p>';
    else if (!tr.list.length) h += '<p class="soft" style="margin-top:6px">Not enough variety in your log yet. Mix of good and bad days is what shows a pattern.</p>';
    else h += '<ul class="rows">' + tr.list.map(function (t) { return '<li><span class="fill">' + t.name + '<small class="soft" style="display:block">' + t.nBad + ' rough days vs ' + t.nOk + ' others</small></span><span class="delta ' + (t.diff > 1 ? 'down' : t.diff < -1 ? 'up' : 'flat') + '"><b>' + pct(t.diff) + '</b></span></li>'; }).join('') + '</ul>';
    h += '</div>';
    h += '<div class="box"><h2 class="h-md">What actually helps</h2><ul class="tips">' +
      '<li><b>Salt.</b> The biggest short-term cause of a puffy morning face. Go light on it the evening before.</li>' +
      '<li><b>Sleep 7 to 9 hours</b> and keep your head slightly raised.</li>' +
      '<li><b>Drink water steadily</b> through the day. Too little makes your body hold on to fluid.</li>' +
      '<li><b>Keep training.</b> Your 4 days a week and lower overall body fat change your face the most over months. You cannot spot-reduce face fat.</li>' +
      '<li><b>Cold water or a cold compress</b> can briefly calm morning puffiness. Facial massage tools have weak evidence.</li></ul>' +
      '<p class="soft" style="margin-top:10px">This is a trend tool, not a medical test. Swelling that is constant, sudden, one-sided or comes with pain or breathing trouble needs a doctor.</p></div>';
    return h;
  };

  V.settings = function () {
    var sgBox = '<div class="box"><h2 class="h-md">Daily sugar limit</h2><p class="soft" style="margin:6px 0 12px">Added sugar, in grams. Health groups suggest staying well under 50 g; lower is better.</p><div class="line"><button class="mini" type="button" data-smax="-5">−5</button><b class="fill" style="text-align:center;font-size:20px">' + S.sugarMax + ' g</b><button class="mini" type="button" data-smax="5">+5</button></div></div>';
    var ago = S.lastBackup ? Math.floor((today() - parse(S.lastBackup)) / 864e5) : null;
    return '<h1 class="h-xl">' + ('Settings') + '</h1>' + sgBox +
      '<div class="box"><h2 class="h-md">' + ('Your gear') + '</h2><p class="soft" style="margin-top:6px">' + ('Dumbbells 35, 20, 10, 5 and 5 lb, a backpack you can pack, and a chair. Every plan already uses all of it. Log the weight you used, in pounds.') + '</p></div>' +
      '<div class="box"><h2 class="h-md">' + ('Backup') + '</h2><p class="soft" style="margin:6px 0 12px">' +
      ('Your data lives only on this phone. Save a copy now and then.') +
      (ago === null ? '' : ' ' + ('Last backup: ') + ago + (ago === 1 ? ' day ago.' : ' days ago.')) + '</p>' +
      '<div class="two"><button class="btn quiet" type="button" data-act="backup">' + ('Save backup') + '</button><button class="btn quiet" type="button" data-act="restore">' + ('Load backup') + '</button></div>' +
      (S.note === 'b' ? '<p class="okay" role="status" style="margin-top:8px">' + ('Backup saved to Downloads.') + '</p>' : S.note === 'r' ? '<p class="okay" role="status" style="margin-top:8px">' + ('Backup loaded.') + '</p>' :
        S.note === 'rx' ? '<p class="bad" role="alert" style="margin-top:8px">' + ('That file is not a backup from this app. Nothing was changed.') + '</p>' : '') + '</div>' +
      '<p class="soft">' + ('Built from your dumbbells, backpack and bodyweight. If you have pain or an injury, talk to a doctor or trainer.') + '</p>';
  };

  V.workout = function () {
    var dk = S.dayKey, day = DAYS[dk], id = day.ex[S.exi], ex = EX[id], dr = draftFor(id), log = (today_()[id] || []), last = lastOf(id), n = dr.length;
    var allMax = last && last.every(function (s) { return s.r >= ex.hi; });
    var stp = ex.hold ? 5 : 1, isLast = S.exi === day.ex.length - 1;
    var note = !last ? ('First time. Aim for ') + ex.lo + '–' + ex.hi + (ex.hold ? ' s.' : (' clean reps.'))
      : allMax ? ('You hit ' + ex.hi + ' on every set. Make it harder: ') + ex.up
        : ('Last time: ') + last.map(function (s) { return s.r; }).join(', ') + ('. Beat it by one.');
    var sets = dr.map(function (s, i) {
      var dn = !!log[i], holding = S.hold && S.hold.ex === id && S.hold.i === i;
      return '<div class="set' + (dn ? ' is-done' : '') + '"><span class="n">' + (i + 1) + '</span><div class="step">' +
        '<button type="button" data-step="' + i + ':r:-' + stp + '" aria-label="' + ('Less') + '">−</button><div><b>' + (holding ? S.hold.left : s.r) + '</b><small>' + (ex.hold ? ('sec') : 'reps') + '</small></div><button type="button" data-step="' + i + ':r:' + stp + '" aria-label="' + ('More') + '">+</button></div>' +
        (showWeight(ex) ? '<div class="step"><button type="button" data-step="' + i + ':w:-5" aria-label="' + ('Less weight') + '">−</button><div><b>' + s.w + '</b><small>lb</small></div><button type="button" data-step="' + i + ':w:5" aria-label="' + ('More weight') + '">+</button></div>' : '') +
        '<button class="go" type="button" data-set="' + i + '" aria-label="' + ('Set ') + (i + 1) + '">' + (dn ? ico('check') : (ex.hold ? (holding ? ('Stop') : ico('play', 's')) : 'OK')) + '</button></div>';
    }).join('');
    var steps = [0, 1, 2].map(function (i) {
      return '<figure><canvas data-step-fig="' + i + '"></canvas><figcaption><b>' + (i + 1) + '</b> ' + esc(ex.st[i]) + '</figcaption></figure>';
    }).join('');
    return '<div class="line"><button class="round" type="button" data-act="exit" aria-label="' + ('Leave') + '">' + ico('back') + '</button><div class="fill"><h1 class="h-md">' + esc(ex.name) + (ex.side ? ' ' + ('(each side)') : '') + '</h1><p class="soft">' + esc(dayName(dk)) + ' · ' + (S.exi + 1) + '/' + day.ex.length + ' · ' + esc(ex.mus) + '</p></div></div>' +
      '<div class="box stage"><canvas id="stage" aria-label="' + ('Animated figure of ' + ex.name) + '"></canvas>' +
      '<div class="bar"><span class="soft">' + ('Rotate') + '</span><input type="range" id="yaw" min="-90" max="90" value="26" aria-label="' + ('Rotate the figure') + '"></div></div>' +
      '<p>' + esc(ex.tip) + '</p>' +
      '<p class="note">' + esc(note) + '</p>' +
      (S.preview ? '' : '<div class="sets">' + sets + '</div>') +
      '<div class="steps">' + steps + '</div>' +
      (S.preview ? '<button class="btn quiet" type="button" data-act="exit">' + ('Back to the plan') + '</button>' :
        '<button class="btn' + (isLast ? '' : ' quiet') + '" type="button" data-act="' + (isLast ? 'finish' : 'next') + '">' + (isLast ? ('Finish workout') : ('Next exercise')) + '</button>') +
      (S.rest > 0 && !S.preview ? '<div class="rest" role="timer"><b id="restTxt">' + clock(S.rest) + '</b><span class="fill soft">' + ('Rest') + '</span><button class="mini" type="button" data-act="skip">' + ('Skip') + '</button></div>' : '');
  };

  /* ---------- render ---------- */
  var viewEl = $('#view'), navEl = $('#nav'), raf = 0, yaw = .45, t0 = 0, dragging = false;
  var TABS = [['today', 'today', function () { return ('Today'); }], ['plan', 'plan', function () { return ('Plan'); }], ['progress', 'chart', function () { return ('Progress'); }], ['face', 'face', function () { return ('Face'); }]];

  function render(keepScroll) {
    var sc = viewEl.scrollTop;
    if (!S.setup && S.view !== 'start') S.view = 'start';
    var behind = S.setup && missedDays().length > 0 && !done(tk());
    document.body.classList.toggle('behind', behind);
    $('#gearBtn').innerHTML = ico('gear'); 
    viewEl.innerHTML = V[S.view]();
    var inWork = S.view === 'workout';
    navEl.hidden = S.view === 'start';
    navEl.innerHTML = TABS.map(function (t) {
      var cur = S.view === t[0] || (inWork && t[0] === (S.preview ? 'plan' : 'today'));
      return '<button class="tab" type="button" data-go="' + t[0] + '"' + (cur ? ' aria-current="page"' : '') + '>' + ico(t[1]) + '<span>' + t[2]() + '</span>' + (t[0] === 'today' && behind ? '<i class="flag"></i>' : '') + '</button>';
    }).join('') + '<button class="plus" type="button" data-act="plus" aria-label="' + ('Log my weight') + '">' + ico('plus') + '</button>';
    viewEl.scrollTop = keepScroll ? sc : 0;
    paintFigures();  }
  function go(v) { S.note = ''; S.view = v; S.hold = null; render(); }

  function paintFigures() {
    cancelAnimationFrame(raf);
    [].forEach.call(document.querySelectorAll('canvas[data-fig]'), function (c) {
      var ex = EX[c.getAttribute('data-fig')];
      Figure.draw(c, ex.fig, .5, .45, {rgb: hex(GROUPS[ex.grp][1]), weights: showWeight(ex) || ex.fig.weights});
    });
    if (S.view !== 'workout') return;
    var ex = EX[DAYS[S.dayKey].ex[S.exi]], f = ex.fig, rgb = hex(GROUPS[ex.grp][1]), stage = $('#stage'), w = !!f.weights;
    [].forEach.call(document.querySelectorAll('canvas[data-step-fig]'), function (c) {
      var i = +c.getAttribute('data-step-fig');
      Figure.draw(c, f, [0, 1, ex.hold ? 1 : 0][i], .45, {rgb: rgb, weights: w});
    });
    var ys = $('#yaw'); if (ys) ys.oninput = function () { yaw = ys.value * Math.PI / 180; };
    yaw = (ys ? ys.value : 26) * Math.PI / 180;
    stage.onpointerdown = function (e) { dragging = true; stage.setPointerCapture(e.pointerId); stage._x = e.clientX; };
    stage.onpointermove = function (e) { if (!dragging) return; yaw = Math.max(-1.6, Math.min(1.6, yaw + (e.clientX - stage._x) * .01)); stage._x = e.clientX; if (ys) ys.value = Math.round(yaw * 180 / Math.PI); };
    stage.onpointerup = stage.onpointercancel = function () { dragging = false; };
    t0 = 0;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    (function loop(ts) {
      if (!t0) t0 = ts || 0;
      var p = ((ts || 0) - t0) / 3400 % 1, u = reduce ? 0 : (1 - Math.cos(p * Math.PI * 2)) / 2;
      u = u * u * (3 - 2 * u);
      Figure.draw(stage, f, u, yaw, {rgb: rgb, weights: w});
      raf = requestAnimationFrame(loop);
    })(0);
  }

  /* ---------- actions ---------- */
  function openEx(dk, id, preview, catchUp) {
    S.dayKey = dk; S.exi = DAYS[dk].ex.indexOf(id); S.preview = !!preview; S.draft = {}; S.hold = null; S.rest = 0; S.note = '';
    S.view = 'workout'; render();
  }
  function toggleSet(i) {
    var ex = EX[DAYS[S.dayKey].ex[S.exi]], id = ex.id, dr = draftFor(id), e = entry(), arr = e.ex[id] || (e.ex[id] = []);
    if (ex.hold && !arr[i]) {
      if (S.hold && S.hold.ex === id && S.hold.i === i) { S.hold = null; render(true); return; }
      S.hold = {ex: id, i: i, left: dr[i].r}; render(true); return;
    }
    if (arr[i]) { arr[i] = null; if (!arr.some(Boolean)) delete e.ex[id]; S.rest = 0; }
    else { arr[i] = {r: dr[i].r, w: showWeight(ex) ? dr[i].w : 0}; S.rest = i < dr.length - 1 ? REST_SECS : 0; }
    save(); render(true);
  }
  function finish() { var e = entry(); e.done = true; e.day = S.dayKey; S.rest = 0; S.hold = null; save(); go('today'); }
  function addWeight(v) {
    var k = tk(); S.weights = S.weights.filter(function (x) { return x.d !== k; }); S.weights.push({d: k, w: +v});
    S.weights.sort(function (a, b) { return a.d < b.d ? -1 : 1; }); save();
  }
  function backup() {
    var blob = new Blob([JSON.stringify(pack(), null, 1)], {type: 'application/json'}), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'forja-' + tk() + '.json'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    S.lastBackup = tk(); S.note = 'b'; save(); render(true);
  }
  function restore() {
    var f = document.createElement('input'); f.type = 'file'; f.accept = 'application/json,.json';
    f.onchange = function () {
      var r = new FileReader();
      r.onload = function () {
        try {
          var o = JSON.parse(r.result); if (!isBackup(o)) throw 0;
          SAVED.forEach(function (k) { if (o[k] !== undefined) S[k] = o[k]; });
          S.setup = true; S.note = 'r'; save(); S.view = 'settings'; render();
        } catch (e) { S.note = 'rx'; render(true); }
      };
      r.readAsText(f.files[0]);
    };
    f.click();
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-go],[data-hab],[data-sugar],[data-smax],[data-act],[data-open],[data-step],[data-set],[data-delw]'); if (!t) return;
    if (t.dataset.sugar) {
      var sk = tk(), sl = S.sugar[sk] || (S.sugar[sk] = []);
      if (t.dataset.sugar === 'undo') sl.pop(); else sl.push(+t.dataset.sugar);
      if (!sl.length) delete S.sugar[sk]; save(); render(true);
    }
    else if (t.dataset.smax) { S.sugarMax = Math.max(5, Math.min(100, S.sugarMax + (+t.dataset.smax))); save(); render(true); }
    else if (t.dataset.hab) { var hp = t.dataset.hab.split(':'), hk = tk(), hv = S.habits[hk] || (S.habits[hk] = {}); hv[hp[0]] = hv[hp[0]] === +hp[1] ? undefined : +hp[1]; save(); render(true); }
    else if (t.dataset.go) go(t.dataset.go);
    else if (t.dataset.open) { var p = t.dataset.open.split(':'); openEx(p[0], p[1], !!t.dataset.pv, t.dataset.catch); }
    else if (t.dataset.step) {
      var q = t.dataset.step.split(':'), id = DAYS[S.dayKey].ex[S.exi], d = draftFor(id)[+q[0]], v = d[q[1]] + (+q[2]), ex = EX[id];
      d[q[1]] = q[1] === 'r' ? Math.max(1, Math.min(300, v)) : Math.max(0, Math.min(500, v));
      var lg = today_()[id]; if (lg && lg[+q[0]]) { lg[+q[0]] = {r: d.r, w: showWeight(ex) ? d.w : 0}; save(); }
      render(true);
    }
    else if (t.dataset.set) toggleSet(+t.dataset.set);
    else if (t.dataset.delw) { S.weights = S.weights.filter(function (x) { return x.d !== t.dataset.delw; }); save(); render(true); }
    else switch (t.dataset.act) {
      case 'begin': S.setup = true; S.start = S.start || tk(); save(); go('today'); break;
      case 'exit': S.rest = 0; S.hold = null; go(S.preview ? 'plan' : 'today'); break;
      case 'next': S.exi++; S.rest = 0; S.hold = null; S.draft = S.draft; render(); break;
      case 'finish': finish(); break;
      case 'skip': S.rest = 0; render(true); break;
      case 'backup': backup(); break;
      case 'restore': restore(); break;
      case 'cam': openCam(); break;
      case 'pick': $('#file').click(); break;
      case 'plus': go('progress'); var w = $('#wIn'); if (w) w.focus(); break;
    }
  });
  $('#gearBtn').addEventListener('click', function () { go('settings'); });
  document.addEventListener('submit', function (e) {
    if (e.target.id === 'sForm') {
      e.preventDefault(); var g = Math.round(parseFloat($('#sIn').value)); if (!(g >= 1 && g <= 300)) return;
      var sk = tk(); (S.sugar[sk] || (S.sugar[sk] = [])).push(g); save(); render(true); return;
    }
    if (e.target.id !== 'wForm') return; e.preventDefault();
    var v = parseFloat($('#wIn').value); if (!(v >= 40 && v <= 900)) return;
    addWeight(v); S.note = 'w'; render(true);
  });

  /* ---------- camera and scan ---------- */
  var camEl = $('#cam'), vid = $('#camV'), stream = null, camCv = $('#camCv'), camHint = $('#camHint'), camGo = $('#camGo'), camOval = $('#camOval'), liveOn = false, liveOk = false;
  function stopCam() { liveOn = false; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; vid.srcObject = null; camEl.hidden = true; }
  /* Live view: every ~50 ms the face reader runs on the camera picture. The mesh and the highlighted measuring lines are drawn from its real output. */
  function liveTick() {
    if (!liveOn) return;
    var cw = camEl.clientWidth, ch = camEl.clientHeight;
    if (camCv.width !== cw || camCv.height !== ch) { camCv.width = cw; camCv.height = ch; }
    var g = camCv.getContext('2d'); g.clearRect(0, 0, cw, ch);
    var r = null; try { r = ForjaFace.liveRead(vid); } catch (e) { r = null; }
    if (!r) { liveOk = false; camHint.textContent = ForjaFace.ready() ? 'Starting the camera…' : 'Loading the face reader (first time about 18 MB)…'; }
    else if (!r.found) { liveOk = false; camHint.textContent = 'No face found. Face a window or lamp and fit your face in the oval.'; }
    else {
      var msg = Math.abs(r.roll) > 7 ? 'Head tilted. Hold the phone level.' : Math.abs(r.yaw) > .08 ? 'Face turned. Look straight at the camera.' : '';
      liveOk = !msg;
      camHint.textContent = msg || '✓ Face locked. Hold still and tap Take photo.';
      ForjaFace.draw(g, r.pts, ForjaFace.mapper(cw, ch, vid.videoWidth, vid.videoHeight, 'cover'), liveOk ? {mesh: 'rgba(143,227,168,.35)', colors: {width: '#8fe3a8', cheeks: '#8fe3a8', jaw: '#8fe3a8', eyes: '#8fe3a8'}} : {});
    }
    camOval.className = 'oval' + (liveOk ? ' ok' : '');
    camGo.disabled = !liveOk;
    setTimeout(liveTick, 50);
  }
  function openCam() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { S.faceMsg = 'This browser cannot open the camera. Use Choose a photo.'; S.faceBusy = false; render(true); return; }
    navigator.mediaDevices.getUserMedia({video: {facingMode: 'user', width: {ideal: 1280}, height: {ideal: 960}}, audio: false}).then(function (s) {
      stream = s; vid.srcObject = s; camEl.hidden = false; vid.play(); liveOk = false; camGo.disabled = true; camHint.textContent = 'Loading the face reader (first time about 18 MB)…';
      ForjaFace.liveStart().then(function () { if (stream) { liveOn = true; liveTick(); } }, function () {
        camHint.textContent = 'Live view is not available here. You can still take the photo.'; camGo.disabled = false;
      });
    }, function () { S.faceMsg = 'The camera is blocked. Allow it in your browser settings, or use Choose a photo.'; S.faceBusy = false; render(true); });
  }
  /* Result screen: the face mesh and the same lines the numbers come from, on a dark background. The photo is not shown. */
  function drawScan(photo, pts, colors) {
    var cv = $('#scanCv'), cw = cv.parentNode.clientWidth, ch = cv.parentNode.clientHeight; cv.width = cw; cv.height = ch;
    var g = cv.getContext('2d'), map = ForjaFace.mapper(cw, ch, photo.width, photo.height, 'contain');
    g.fillStyle = '#0c0708'; g.fillRect(0, 0, cw, ch); /* no photo shown: only the measuring lines are drawn */
    if (pts) ForjaFace.draw(g, pts, map, colors ? {colors: colors} : {});
  }
  function scan(canvas) {
    var k = tk(), had = !!S.face[k], ov = $('#scanOv'), base = ForjaFace.baseline(S.face);
    ov.hidden = false; ov.className = 'cam scanov'; S.faceMsg = ''; S.faceGood = false; S.faceBusy = true;
    $('#scanSpin').hidden = false; $('#scanDone').hidden = true; $('#scanRows').innerHTML = ''; $('#scanTtl').textContent = 'Reading your face';
    $('#scanTxt').textContent = ForjaFace.ready() ? 'Finding your face points. Measuring on this phone, nothing is uploaded.' : 'First time only: downloading the face reader (about 18 MB). This can take a minute.';
    drawScan(canvas, null);
    function finish(title, text, rows) {
      S.faceBusy = false; ov.className = 'cam scanov done'; $('#scanSpin').hidden = true;
      $('#scanTtl').textContent = title; $('#scanTxt').textContent = text; $('#scanRows').innerHTML = rows || ''; $('#scanDone').hidden = false;
    }
    ForjaFace.analyze(canvas).then(function (r) {
      if (!r.ok) {
        finish('Not saved', r.reason, ''); drawScan(canvas, r.pts); S.faceMsg = 'Not saved. ' + r.reason; render(true); return;
      }
      S.face[k] = {m: r.m}; S.faceGood = true;
      var n = ForjaFace.scans(S.face).length, rows = '', colors = {}, c = base ? ForjaFace.change(r.m, base) : null;
      ForjaFace.AREAS.forEach(function (a) {
        var v = c ? c[a[0]] : null, col = c ? (v > 1.5 ? '#ff9aa8' : v < -1.5 ? '#7fd6ff' : '#8fe3a8') : '#ffd86b';
        colors[a[0]] = col;
        rows += '<li><span class="fill"><span style="color:' + col + '">●</span> ' + a[1] + '</span>' + (c ? '<b>' + pct(v) + '</b><span class="delta ' + (v > 1.5 ? 'down' : v < -1.5 ? 'up' : 'flat') + '">' + word(v) + '</span>' : '<b>measured</b>') + '</li>';
      });
      var note = c ? (c.all > 1.5 ? 'Fuller than your usual today. Red lines are the areas that changed most.' : c.all < -1.5 ? 'Leaner than your usual today.' : 'About your usual. Changes under 1.5% are within the noise.')
        : 'Your face was read and the 4 areas measured. To say fuller or leaner I first need your usual face: ' + n + ' of 3 mornings done, ' + (3 - n) + ' to go (one photo per day).';
      finish('✓ Face found, ' + n + ' of 3 mornings', note, rows);
      drawScan(canvas, r.pts, colors);
      S.faceMsg = '✓ Face found and saved for today. ' + (had ? 'This replaced your earlier photo from today, so you still have ' + n + ' of 3 mornings. Only one photo per day counts.' : 'That is ' + n + ' of 3 mornings.');
      save(); render(true); /* the photo itself is never kept, only the measurements */
    }, function () { S.faceBusy = false; ov.hidden = true; S.faceMsg = 'I could not load the face model. Connect to the internet once and try again.'; render(true); });
  }
  $('#scanDone').addEventListener('click', function () { $('#scanOv').hidden = true; render(true); });
  $('#camX').addEventListener('click', stopCam);
  $('#camGo').addEventListener('click', function () {
    var c = document.createElement('canvas'); c.width = vid.videoWidth; c.height = vid.videoHeight;
    var x = c.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(vid, 0, 0);
    stopCam(); scan(c);
  });
  $('#file').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return; var im = new Image();
    im.onload = function () {
      var m = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * m); c.height = Math.round(im.height * m);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(im.src); scan(c);
    };
    im.src = URL.createObjectURL(f); e.target.value = '';
  });

  /* one clock for the rest timer and the hold timer */
  setInterval(function () {
    if (S.view !== 'workout') return;
    var redo = false;
    if (S.rest > 0) { S.rest--; var r = $('#restTxt'); if (r) r.textContent = clock(S.rest); if (S.rest === 0) redo = true; }
    if (S.hold) {
      S.hold.left--;
      if (S.hold.left <= 0) {
        var id = S.hold.ex, i = S.hold.i, dr = draftFor(id), e = entry(); S.hold = null;
        if (!e.ex[id]) e.ex[id] = []; e.ex[id][i] = {r: dr[i].r, w: 0}; S.rest = i < dr.length - 1 ? REST_SECS : 0; save(); redo = true;
      } else redo = true;
    }
    if (redo) render(true);
  }, 1000);

  /* ---------- go ---------- */
  render();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(function () {});
})();
