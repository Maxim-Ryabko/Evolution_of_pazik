/* Происшествия на обычных маршрутах: пожарная мчится на пожар, скорая едет к аварии, полиция с сиреной, дорожные работы.
   Всегда одно за раз, место выбирается впереди на пути автобуса. */
(function () {
'use strict';
const T = THREE, { Batch, clamp, lerp } = KIT, R = Math.random;
const FIRST = [30, 55], PAUSE = [60, 110]; // секунды до первого и между следующими
let G, ev = null, wait = 40, owner = null, last = '', snd = null;
const same = (a, b) => a[0] === b[0] && a[1] === b[1], rnd = ([a, b]) => a + R() * (b - a), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const old = () => CITY.era === 'ussr' || CITY.era === 'n90';
const solid = () => new T.MeshLambertMaterial({ vertexColors: true });

/* ---------- Машины ---------- */
function sedan(col, o = {}) {
  const g = new T.Group(), b = new Batch(), D = '#1a1c1e', GL = '#24363f'; b.box(1.72, .55, 4.2, 0, .62, 0, col); b.box(1.5, .5, 2, 0, 1.13, -.2, GL); b.box(1.46, .07, 1.8, 0, 1.41, -.2, col); for (const x of [-.74, .74]) for (const z of [.75, -.2, -1.15]) b.box(.06, .5, .08, x, 1.13, z, col);
  b.box(1.76, .12, .14, 0, .5, 2.12, '#8b9094'); b.box(1.76, .12, .14, 0, .5, -2.12, '#8b9094'); for (const x of [-.62, .62]) { b.box(.3, .16, .05, x, .74, 2.11, '#fff4cf'); b.box(.3, .16, .05, x, .74, -2.11, '#b3202a'); } for (const z of [1.3, -1.3]) for (const x of [-.78, .78]) b.cyl(.31, .31, .2, x, .31, z, D, 12, 0, 0, Math.PI / 2);
  if (o.band) for (const x of [-.87, .87]) b.box(.02, .2, 3.9, x, .68, 0, o.band); if (o.wreck) { b.box(1.5, .2, .7, .1, .95, 1.7, '#3a3d40'); b.box(.5, .35, .4, .55, .6, 2.05, '#2b2d2f'); }
  g.add(b.mesh(solid(), true)); if (o.blue) lamps(g, 1.52, -.2, .5); return g;
}
function lamps(g, y, z, w) { const L = ['#2a6bff', o => o].map((_, i) => { const m = new T.Mesh(new T.BoxGeometry(w, .14, .24), new T.MeshBasicMaterial({ color: '#2a6bff' })); m.position.set(i ? -w * .56 : w * .56, y, z); g.add(m); return m; }); g.blink = on => L.forEach((m, i) => m.material.color.set(on === !!i ? '#6aa5ff' : '#12285e')); }
function van() { // скорая
  const g = new T.Group(), b = new Batch(), W = '#f3f4f2', D = '#1a1c1e', RED = '#c4231d'; b.box(1.95, 1.55, 3.5, 0, 1.33, -.75, W); b.box(1.9, .75, 1.6, 0, .92, 1.7, W); b.box(1.8, .72, .9, 0, 1.62, 1.35, '#24363f'); b.box(1.78, .08, .9, 0, 2, 1.25, W);
  for (const x of [-.985, .985]) { b.box(.02, .26, 4.9, x, 1.02, 0, RED); b.box(.02, .5, 1.3, x, 1.68, -.9, '#24363f'); } b.box(1.9, .16, .1, 0, .52, 2.53, '#55595c'); for (const x of [-.7, .7]) { b.box(.3, .2, .05, x, .95, 2.51, '#fff4cf'); b.box(.2, .3, .05, x, 1, -2.51, '#b3202a'); } for (const z of [1.6, -1.6]) for (const x of [-.88, .88]) b.cyl(.36, .36, .24, x, .36, z, D, 12, 0, 0, Math.PI / 2);
  g.add(b.mesh(solid(), true)); lamps(g, old() ? 2.12 : 2.2, 1.1, .5); const t = new T.MeshLambertMaterial({ map: KIT.tex(256, 64, c => { c.fillStyle = W; c.fillRect(0, 0, 256, 64); c.fillStyle = RED; c.textAlign = 'center'; c.textBaseline = 'middle'; KIT.fitText(c, old() ? 'СКОРАЯ 03' : 'СКОРАЯ 103', 128, 34, 240, 50, 'bold $px Arial'); }) });
  for (const q of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(1.7, .42), t); m.position.set(q * 1, 1.98 - .28, -.9); m.rotation.y = q * Math.PI / 2; g.add(m); } return g;
}
const CARS = {
  fire: { name: 'пожарная', make: () => RESCUE.truck(), L: 7, w: 1.25 },
  amb: { name: 'скорая', make: van, L: 5.1, w: 1 },
  pol: { name: old, make: () => sedan(old() ? '#e2b92e' : '#f4f6f7', { band: '#2456a8', blue: true }), L: 4.3, w: .9 }
};
const nameOf = k => k === 'pol' ? old() ? 'милиция' : 'полиция' : CARS[k].name;

/* ---------- Место впереди на пути ---------- */
/* Путь до следующей остановки короткий, поэтому продолжаем его ещё на две остановки маршрута */
function far() {
  const [P, i0] = G.route(), k = GAME.task; if (!P || !P[i0]) return null; const L = [P.slice(i0)], S = k.r.stops; let q = P[P.length - 1], h = CITY.point(GAME.target(), 6).h;
  for (let n = 1; n <= 2; n++) { const t = CFG.STOPS[S[(k.i + n) % S.length]], p = CITY.plan(q.x + Math.sin(h) * 3, q.z + Math.cos(h) * 3, h, t); if (!p || p.length < 3) break; L.push(p); q = p[p.length - 1]; h = CITY.point(t, 6).h; }
  const A = L.flat().map(p => ({ x: p.x, z: p.z, left: 0 })); for (let i = A.length - 2; i >= 0; i--) A[i].left = A[i + 1].left + Math.hypot(A[i].x - A[i + 1].x, A[i].z - A[i + 1].z); return A;
}
function ahead(d0, d1, len, need) {
  const P = far(), ok = []; if (!P) return null; const from = P[0].left;
  for (let i = 0; i < P.length - 2; i++) {
    const d = from - P[i].left; if (d < d0) continue; if (d > d1) break; const h = Math.atan2(P[i + 1].x - P[i].x, P[i + 1].z - P[i].z), e = CITY.edgeAt(P[i].x, P[i].z, h); if (!e || e.pad || Math.abs(e.l - 5.9) > .7) continue;
    const E = CITY.edge(e.a, e.b), t = e.s / E.L; if (E.hw || E.bus || e.s < 28 || e.s > E.L - 28 - len) continue;
    const y = s => CITY.HE(e.a, e.b, s); if (y(e.s) > .6 || Math.abs(y(e.s - 14) - y(e.s + len + 12)) > .05) continue;
    let bad = false; for (const k in CFG.STOPS) { const q = CFG.STOPS[k], s = q.a && q.b && same(q.a, e.a) && same(q.b, e.b) ? q.t * E.L : NaN; if (s > e.s - 18 && s < e.s + len + 16) { bad = true; break; } }
    for (const k in CFG.PADS) { const q = CFG.PADS[k]; if (same(q.a, e.a) && same(q.b, e.b) && Math.abs(q.s - e.s - len / 2) < 34) bad = true; } if (bad || window.XING && XING.at(e.a, e.b) && Math.abs(XING.at(e.a, e.b).s - e.s) < 60) continue;
    const p = { a: e.a, b: e.b, t }; if (!need || need(p)) ok.push(p);
  }
  return ok.length ? ok[Math.floor(R() * ok.length)] : null;
}
/* Точка за спиной автобуса, откуда появится машина с сиреной */
function behind(dist) {
  const st = G.st, e = CITY.edgeAt(st.x, st.z, st.h); if (!e || e.pad) return null; let { a, b, s } = e, d = dist;
  for (let k = 0; k < 4; k++) { if (s - 18 > d) return { a, b, t: (s - d) / CITY.edge(a, b).L }; d -= s; const E = CITY.edge(a, b), n = CITY.nbrs(...a).filter(q => !same(q, b)).sort((p, q) => Math.cos(CITY.edge(q, a).h - E.h) - Math.cos(CITY.edge(p, a).h - E.h))[0]; if (!n) return null; b = a; a = n; s = CITY.edge(a, b).L; if (d < 18) d = 18; }
  return null;
}

/* ---------- Машина с сиреной ---------- */
function route(from, to) {
  const p = CITY.point(from, 5.9), P = CITY.plan(p.x, p.z, p.h, to); if (!P || P.length < 8) return null; let m = 0; const Q = P.map((q, i) => { if (i) m += Math.hypot(q.x - P[i - 1].x, q.z - P[i - 1].z); return { x: q.x, z: q.z, y: q.y || 0, m }; }).filter((q, i, l) => !i || q.m > l[i - 1].m + .05); return Q;
}
function call(kind, to, park) {
  const from = behind(120) || behind(80); if (!from) return null; const P = route(from, to); if (!P) return null;
  const K = CARS[kind], g = K.make(), box = { x: 0, z: 0, w: K.w, d: K.L / 2, c: 1, s: 0, r: K.L / 2 + .3 }; G.scene.add(g); CITY.colliders.push(box);
  return { kind, K, g, P, end: P[P.length - 1].m, m: 0, v: 14, sh: 3.8, want: 3.8, park, box, t: 0, stuck: 0, bad: 0, x: P[0].x, z: P[0].z, y: 0, h: 0 };
}
const at = (P, m) => { let i = 1; while (i < P.length - 1 && P[i].m < m) i++; const a = P[i - 1], b = P[i], t = clamp((m - a.m) / (b.m - a.m), 0, 1); return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), y: lerp(a.y, b.y, t) }; };
const dirAt = (P, m) => { const a = at(P, m - 2.5), b = at(P, m + 2.5); return Math.atan2(b.x - a.x, b.z - a.z); };
/* Свободно ли впереди при таком смещении; возвращает расстояние и того, кто мешает */
function clear(c, sh, far) {
  let d = far, who = null; const st = G.st, b = G.bus(), S = []; for (let q = 6; q < far + 6; q += 3) { const m = Math.min(c.end, c.m + q), p = at(c.P, m), h = dirAt(c.P, m); S.push([p.x + Math.cos(h) * sh, p.z - Math.sin(h) * sh, q]); }
  const test = (x, z, r, o) => { for (const [X, Z, q] of S) if (Math.abs(X - x) < 4 && Math.abs(Z - z) < 4 && Math.hypot(X - x, Z - z) < r) { const k = q - c.K.L / 2; if (k < d) { d = Math.max(0, k); who = o; } return; } };
  for (const o of CITY.cars) { if (o.ghost > 0) continue; const p = o.g.position; if (Math.abs(p.x - c.x) > 60 || Math.abs(p.z - c.z) > 60) continue; for (const k of o.L > 7 ? [-.35, 0, .35] : [-.25, .25]) test(p.x + Math.sin(o.h) * o.L * k, p.z + Math.cos(o.h) * o.L * k, 2.5, o); }
  for (let z = b.zR + 1; z <= b.zF; z += 2.2) test(st.x + Math.sin(st.h) * z, st.z + Math.cos(st.h) * z, 2.7, 'me'); return { d, who };
}
function run(c, dt) {
  const st = G.st, b = G.bus(), left = c.end - c.m, turn = Math.abs(wrap(dirAt(c.P, c.m + 14) - dirAt(c.P, c.m))); c.t += dt;
  let vmax = turn > .5 ? 7.5 : turn > .2 ? 11 : 18; if (left < 60 && c.park !== undefined) vmax = Math.min(vmax, Math.sqrt(2 * 2.4 * Math.max(.1, left)) + .3);
  const far = 12 + c.v * 1.7, now = clear(c, c.want, far); let use = now;
  if (now.who && left > 30) { for (const s of [3.8, 7.8, .2]) { if (s === c.want) continue; const q = clear(c, s, s > 5 ? 55 : far); if (!q.who) { if (now.who === 'me' && s > 5) c.round = true; c.want = s; use = q; break; } } } else if (!now.who && c.want !== 3.8 && left > 30 && !clear(c, 3.8, far).who) c.want = 3.8;
  if (use.who && !(c.free > 0)) vmax = Math.min(vmax, use.d < 3 ? 0 : Math.sqrt(2 * 5 * (use.d - 2.5)));
  if (use.who && use.who !== 'me' && c.v < 3) { c.stuck += dt; if (c.stuck > 2) { use.who.ghost = 3; c.stuck = 0; } } else c.stuck = 0;
  if (use.who === 'me' && c.v < Math.max(4, st.v + 1.5) && use.d < 16) { c.bad += dt; if (c.bad > 12) { c.free = 6; c.bad = 3; } } c.free = Math.max(0, (c.free || 0) - dt); c.box.off = c.free > 0;
  for (const o of CITY.cars) if (!o.bus && !o.lane && o.state === 'road' && Math.hypot(o.g.position.x - c.x, o.g.position.z - c.z) < 60 && CITY.edge(o.a, o.b).L - o.s > 45 && Math.cos(o.h - c.h) > .8) o.lane = 1; // левый ряд освобождают
  c.v += clamp(vmax - c.v, -8 * dt, 4 * dt); if (c.v < .03 && vmax < .1) c.v = 0; c.m = Math.min(c.end, c.m + c.v * dt);
  let want = c.want; if (c.park !== undefined && left < 24) want = lerp(c.park, c.want, clamp(left / 24 - .05, 0, 1)); c.sh += clamp(want - c.sh, -1, 1) * Math.min(1, Math.max(c.v, 1) * .3 * dt * (left < 24 ? 3 : 1)); if (left < .6 && c.park !== undefined) c.sh = c.park;
  const p = at(c.P, c.m), h = dirAt(c.P, clamp(c.m, 2.5, c.end - 2.5)); c.x = p.x + Math.cos(h) * c.sh; c.z = p.z - Math.sin(h) * c.sh; c.y = Math.max(p.y, CITY.HE ? 0 : 0); c.h = h + clamp((c.sh - want) * -.05, -.15, .15) * Math.min(1, c.v / 5);
  c.g.position.set(c.x, c.y, c.z); c.g.rotation.y = c.h; Object.assign(c.box, { x: c.x, z: c.z, c: Math.cos(c.h), s: Math.sin(c.h) }); if (c.y > 2.5) c.box.lvl = 'up'; else delete c.box.lvl;
  c.g.blink(c.t % .4 < .2); sound(Math.hypot(c.x - st.x, c.z - st.z), c.kind);
  // уступил ли автобус
  const dx = c.x - st.x, dz = c.z - st.z, al = dx * Math.sin(st.h) + dz * Math.cos(st.h), la = Math.abs(dx * Math.cos(st.h) - dz * Math.sin(st.h)), near = Math.hypot(dx, dz), N = nameOf(c.kind);
  if (!c.told && al < 0 && near < 95 && la < 25) { c.told = true; UI.toast(`Сзади ${N} с сиреной! Держитесь правой полосы и притормозите`, 'bad'); }
  if (c.told && !c.done && al < 2 && near < 70 && la < 14) UI.hint(c.bad > 1 ? `Вы мешаете: уйдите вправо, пропустите машину` : `Пропустите: сзади ${N}`, .2);
  if (c.told && !c.done && al > b.zF + 6 && near < 60) { c.done = true; if (c.bad > 3 || c.round) G.fine(300, 'Не уступили машине с сиреной'); else G.earn(150, 'Пропустили спецмашину'); }
  return left < .4;
}
function sound(d, kind) { // сирена слышна издалека, громче рядом; без обновления сама затихает
  const ac = SND.ctx; if (!ac) return; const t = ac.currentTime; if (!snd) { const o = ac.createOscillator(), l = ac.createOscillator(), k = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; l.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 1900; g.gain.value = 0; l.connect(k); k.connect(o.frequency); o.connect(f); f.connect(g); g.connect(SND.out); o.start(); l.start(); const Q = { fire: [620, 200, .22], amb: [820, 260, .5], pol: [900, 340, .9] }[kind]; o.frequency.value = Q[0]; k.gain.value = Q[1]; l.frequency.value = Q[2]; snd = { o, l, g }; }
  const v = .1 * Math.pow(clamp(1 - d / 150, 0, 1), 1.6); snd.g.gain.cancelScheduledValues(t); snd.g.gain.setTargetAtTime(v, t, .05); snd.g.gain.setTargetAtTime(0, t + .3, .06);
}
function mute() { if (snd) { const s = snd; snd = null; s.g.gain.cancelScheduledValues(0); s.g.gain.value = 0; s.o.stop(); s.l.stop(); } }

/* ---------- Сцены на дороге ---------- */
function stand(e, al, off, col, hat) { const p = CITY.point(CITY.shift(e, al), off), y = off > 8 ? .26 : CITY.HE(e.a, e.b, e.t * CITY.edge(e.a, e.b).L + al), q = CITY.person({ st: 'wait', x: p.x, z: p.z, y, h: p.h + (off > 8 ? Math.PI / 2 : Math.PI * R()), col, hat }); ev.people.push(q); return q; }
function put(m, e, al, off, turn = 0) { const p = CITY.point(CITY.shift(e, al), off); m.position.set(p.x, CITY.HE(e.a, e.b, e.t * CITY.edge(e.a, e.b).L + al), p.z); m.rotation.y = p.h + turn; ev.g.add(m); return p; }
function wall(e, al, off, w, d, turn = 0) { const p = CITY.point(CITY.shift(e, al), off), h = p.h + turn, c = { x: p.x, z: p.z, w, d, c: Math.cos(h), s: Math.sin(h), r: Math.hypot(w, d) }; CITY.colliders.push(c); ev.cols.push(c); }
function mark(e, a0, a1, off) { const L = CITY.edge(e.a, e.b).L; for (let a = a0; a <= a1; a += 3.5) for (const o of off) { const p = CITY.point(CITY.shift(e, a), o); ev.obst.push({ x: p.x, z: p.z, y: CITY.HE(e.a, e.b, e.t * L + a) }); } ev.zone = { a: e.a, b: e.b, s0: e.t * L + a0, s1: e.t * L + a1 }; }
function board(draw, w, h, y) { const g = new T.Group(), b = new Batch(); b.box(.08, y, .08, 0, y / 2, 0, '#8b9094'); b.box(.6, .08, .6, 0, .04, 0, '#3a3d40'); g.add(b.mesh(solid(), true)); const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ side: 2, transparent: true, map: KIT.tex(128, 128 * h / w | 0, draw) })); m.position.set(0, y, -.06); m.rotation.y = Math.PI; g.add(m); return g; }
const tri = c => { c.beginPath(); c.moveTo(64, 6); c.lineTo(124, 112); c.lineTo(4, 112); c.closePath(); c.fillStyle = '#f4c21d'; c.fill(); c.lineWidth = 11; c.strokeStyle = '#d0202a'; c.lineJoin = 'round'; c.stroke(); };
const SIGN = { // знаки
  works: () => board(c => { tri(c); c.strokeStyle = c.fillStyle = '#111'; c.lineWidth = 7; c.beginPath(); c.arc(56, 48, 6, 0, 7); c.fill(); c.beginPath(); c.moveTo(56, 58); c.lineTo(62, 78); c.lineTo(50, 98); c.moveTo(62, 78); c.lineTo(70, 98); c.moveTo(57, 62); c.lineTo(80, 88); c.stroke(); c.beginPath(); c.moveTo(74, 100); c.lineTo(88, 82); c.lineTo(102, 100); c.fill(); }, 1.1, 1, 2.1),
  left: () => board(c => { c.fillStyle = '#1f62b5'; c.beginPath(); c.arc(64, 64, 60, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 13; c.beginPath(); c.moveTo(92, 34); c.lineTo(42, 86); c.moveTo(42, 50); c.lineTo(42, 88); c.lineTo(80, 88); c.stroke(); }, .9, .9, 1.7),
  stop: () => { const g = new T.Group(), b = new Batch(); for (const [x, z] of [[0, 0]]) { b.box(.75, .06, .05, x, .06, z, '#d0202a'); for (const q of [-1, 1]) b.box(.06, .7, .05, q * .19, .36, 0, '#d0202a', 0, 0, q * .5); } g.add(b.mesh(solid())); return g; }
};
function works(e) {
  const LEN = 18, b = new Batch(), g = new T.Group(); ev.len = LEN; ev.cones = [];
  // конусы: клин перед местом работ и ряд вдоль полосы
  const cone = () => { const q = new T.Group(), c = new Batch(); c.at(new T.ConeGeometry(.2, .66, 10), '#f0641e', 0, .4, 0); c.cyl(.12, .155, .13, 0, .42, 0, '#f4f4f0', 10); c.box(.44, .06, .44, 0, .06, 0, '#26282a'); q.add(c.mesh(solid(), true)); return q; };
  for (let i = 0; i < 5; i++) ev.cones.push(put2(cone(), e, -12 + i * 2.6, 7.6 - i * .85)); for (let a = 1; a <= LEN; a += 3) ev.cones.push(put2(cone(), e, a, 4.15));
  for (const a of [.5, LEN]) { const f = new T.Group(), c = new Batch(); for (let i = 0; i < 6; i++) c.box(.5, .28, .06, -1.25 + i * .5, 1, 0, i % 2 ? '#f4f4f0' : '#d0202a'); for (const x of [-1.2, 1.2]) { c.box(.08, 1.1, .08, x, .55, 0, '#8b9094'); c.box(.1, .06, .8, x, .03, 0, '#3a3d40'); } f.add(c.mesh(solid(), true)); put(f, e, a, 6.1); }
  // вскрытый асфальт, куча щебня, каток
  { const f = new T.Group(), c = new Batch(); c.box(2.7, .03, 7.6, 0, .03, 0, '#5b4a3a'); c.box(2.3, .03, 7, 0, .05, 0, '#3f342a'); f.add(c.mesh(solid())); put(f, e, 5.6, 6.2); }
  { const f = new T.Group(), c = new Batch(); c.at(new T.ConeGeometry(1.2, 1, 9), '#8d8a84', 0, .5, 0); c.at(new T.ConeGeometry(.8, .7, 8), '#9b978f', .3, .35, 1.1); f.add(c.mesh(solid(), true)); put(f, e, 11, 6.3); }
  { const f = new T.Group(), c = new Batch(), Y = '#f0b21c', D = '#24272a'; c.cyl(.62, .62, 1.7, 0, .62, 1.45, '#8b9094', 18, 0, 0, Math.PI / 2); c.cyl(.62, .62, 1.7, 0, .62, -1.45, '#8b9094', 18, 0, 0, Math.PI / 2); c.box(1.5, .7, 2.7, 0, 1.2, 0, Y); c.box(1.3, .08, 1.5, 0, 2.7, -.3, Y); for (const x of [-.58, .58]) for (const z of [.35, -.95]) c.box(.07, 1.2, .07, x, 2.1, z, D); c.box(.6, .5, .5, 0, 1.75, -.5, D); f.add(c.mesh(solid(), true)); ev.roll = f; put(f, e, 14.6, 6.2); }
  put(SIGN.works(), e, -17, 8.9); put(SIGN.left(), e, -1, 5.4); wall(e, LEN / 2, 6.4, 1.5, LEN / 2 - .2); mark(e, -2, LEN + 1, [6.4]);
  for (const [a, o] of [[4, 5], [9.4, 7.3], [9.2, 5], [12.2, 5]]) stand(e, a, o, '#f07a1e', true); ev.e = e;
}
function put2(m, e, al, off) { put(m, e, al, off); return { m, v: null }; }
function crash(e) {
  const C = ['#b9402f', '#3f6ea5', '#d9d6cc', '#4d7a55'], i = Math.floor(R() * 4); ev.len = 14; const a = sedan(C[i], { wreck: true }), b = sedan(C[(i + 1) % 4], { wreck: true });
  put(a, e, 5, 6.1, .35); put(b, e, 9.2, 6.7, Math.PI + .7); wall(e, 5, 6.1, .95, 2.15, .35); wall(e, 9.2, 6.7, .95, 2.15, .7); put(SIGN.stop(), e, -9, 6); { const p = sedan(old() ? '#e2b92e' : '#f4f6f7', { band: '#2456a8', blue: true }); put(p, e, 16.5, 6.6); wall(e, 16.5, 6.6, .95, 2.2); ev.blink = p; }
  { const f = new T.Group(), c = new Batch(); for (let k = 0; k < 14; k++) c.box(.1 + R() * .18, .02, .1 + R() * .12, (R() - .5) * 3.2, .03, (R() - .5) * 4, ['#cfe3ea', '#2b2d2f', '#d9822b'][k % 3], 0, R() * 3, 0); f.add(c.mesh(solid())); put(f, e, 7, 6.2); }
  stand(e, 3, 9.2, '#7a5a8a'); stand(e, 5, 9.7, '#4d6a7a'); stand(e, 13, 9, '#22406e'); mark(e, 1, 19, [6.4, 8.4]); ev.e = e;
}

/* ---------- Ход ---------- */
function begin(kind) {
  ev = { kind, g: new T.Group(), people: [], cols: [], obst: [], t: 0, puff: 0 }; const st = G.st; G.scene.add(ev.g); let ok = false;
  if (kind === 'fire') { const e = ahead(230, 800, 14, p => { const w = RESCUE.wall(p); return !w.none; }); if (e) { ev.car = call('fire', CITY.shift(e, 17), 5.9 - CITY.curb(e) - 2.6); if (ev.car) { RESCUE.burn(e); ev.sc = RESCUE.scene; ev.e = e; const t = ev.sc.trucks[0]; t.visible = false; ev.sc.cols.forEach(c => { c.off = true; }); ok = true; } } }
  if (kind === 'crash') { const e = ahead(170, 640, 19); if (e) { crash(e); ev.car = call('amb', CITY.shift(e, -4.5), -.3); ok = true; } }
  if (kind === 'works') { const e = ahead(130, 620, 19); if (e) { works(e); ok = true; } }
  if (kind === 'pol') { const e = ahead(380, 900, 5) || ahead(200, 400, 5); if (e) { ev.car = call('pol', e); ok = !!ev.car; } }
  if (!ok) { clear0(); return false; } last = kind; const zone = ev.zone; if (zone) for (const c of CITY.cars) if (c.state === 'road' && same(c.a, zone.a) && same(c.b, zone.b) && c.s > zone.s0 - 6 && c.s < zone.s1 + 6) c.lane = 0, c.off = 2;
  G.path(); return true;
}
function clear0() {
  if (!ev) return; const kill = o => o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); G.scene.remove(ev.g); kill(ev.g); for (const p of ev.people) p.dead = true; const cols = ev.cols.concat(ev.car ? [ev.car.box] : []); for (const c of cols) { const i = CITY.colliders.indexOf(c); if (i >= 0) CITY.colliders.splice(i, 1); }
  if (ev.car && ev.car.g.parent) { G.scene.remove(ev.car.g); kill(ev.car.g); } if (ev.zone) for (const c of CITY.cars) if (c.bus) c.lane = 1; if (ev.sc && RESCUE.scene === ev.sc) RESCUE.douse(); mute(); ev = null; if (G.route()[0]) G.path();
}
function tick(dt) {
  const task = GAME.task, st = G.st, b = G.bus(); if (task !== owner) { clear0(); owner = task; wait = rnd(FIRST); } if (!task || task.type !== 'route' || !b) { if (ev) clear0(); return; }
  if (!ev) { if (Math.abs(st.v) > 3) wait -= dt; if (wait > 0) return; const L = ['fire', 'fire', 'crash', 'crash', 'works', 'works', 'works', 'pol'].filter(k => k !== last).sort(() => R() - .5); for (const k of new Set(L)) if (begin(k)) { wait = rnd(PAUSE); return; } wait = 6; return; }
  ev.t += dt; if (ev.sc) { if (RESCUE.scene !== ev.sc) { ev.sc = null; clear0(); return; } RESCUE.tick(dt); if (ev.water) RESCUE.scene.pw = Math.max(.12, RESCUE.scene.pw - dt * .012); }
  if (ev.blink) ev.blink.blink(ev.t % .5 < .25); if (ev.roll) ev.roll.position.addScaledVector(new T.Vector3(Math.sin(ev.roll.rotation.y), 0, Math.cos(ev.roll.rotation.y)), Math.cos(ev.t * .5) * .3 * dt);
  const c = ev.car; if (c && !c.parked) { const end = run(c, dt); if (end) { if (c.park !== undefined) { c.parked = true; mute(); if (ev.sc) { G.scene.remove(c.g); ev.sc.trucks[0].visible = true; ev.sc.cols.forEach(q => { q.off = false; }); c.box.off = true; ev.water = true; } else if (ev.zone) { ev.zone.s0 -= 8; ev.obst.push({ x: c.x, z: c.z, y: c.y }); } } else c.gone = true; } if (c.gone || c.park === undefined && c.done && Math.hypot(c.x - st.x, c.z - st.z) > 190) { clear0(); return; } }
  else if (c && !ev.sc) c.g.blink(ev.t % .4 < .2);
  // автобусы города объезжают место по левой полосе
  if (ev.zone) for (const q of CITY.cars) if (q.bus && q.state === 'road' && same(q.a, ev.zone.a) && same(q.b, ev.zone.b)) q.lane = q.s > ev.zone.s0 - 26 && q.s < ev.zone.s1 + q.L / 2 + 2 ? 0 : 1;
  if (st.shake > .02) ev.hit = true; // в обычном рейсе удары видно по тряске
  if (ev.cones) cones(dt); if (!ev.e) return;
  const p = CITY.point(ev.e, 6), dx = p.x - st.x, dz = p.z - st.z, al = dx * p.d.dx + dz * p.d.dz, d = Math.hypot(dx, dz), here = Math.abs(dx * p.d.rx + dz * p.d.rz) < 12 && Math.cos(st.h - p.h) > .8;
  if (!ev.seen && here && al > 0 && al < 95) { ev.seen = true; ev.hit = false; UI.toast({ works: 'Впереди дорожные работы: правая полоса закрыта', crash: 'Впереди авария: объезжайте по левой полосе', fire: 'Впереди пожар: снизьте скорость' }[ev.kind]); }
  if (ev.seen && !ev.past && here && al < -(ev.len || 20) - 8) { ev.past = true; if (ev.kind !== 'fire' && !ev.hit && !ev.fell) G.earn(100, ev.kind === 'works' ? 'Аккуратный объезд' : 'Аварию объехали'); }
  if ((ev.past ? d > 170 : d > 900) || ev.t > 420 && d > 170) clear0();
}
/* Сбитые конусы отлетают */
function cones(dt) {
  const st = G.st, b = G.bus(); for (const q of ev.cones) { const m = q.m; if (q.v) { if (q.v.y0 <= 0) continue; q.v.t += dt; m.position.x += q.v.x * dt; m.position.z += q.v.z * dt; m.position.y = Math.max(q.y + .15, q.y + 2.2 * q.v.t - 5 * q.v.t * q.v.t); m.rotation.x = Math.min(1.45, q.v.t * 5); if (q.v.t > .7) q.v.y0 = 0; continue; }
    const dx = m.position.x - st.x, dz = m.position.z - st.z, al = dx * Math.sin(st.h) + dz * Math.cos(st.h), la = dx * Math.cos(st.h) - dz * Math.sin(st.h); if (al > b.zR - .2 && al < b.zF + .3 && Math.abs(la) < b.w / 2 + .15 && Math.abs(st.v) > .3) { q.y = m.position.y; q.v = { x: Math.sin(st.h) * st.v * .5 + Math.cos(st.h) * Math.sign(la || 1) * 1.6, z: Math.cos(st.h) * st.v * .5 - Math.sin(st.h) * Math.sign(la || 1) * 1.6, t: 0, y0: 1 }; ev.fell = (ev.fell || 0) + 1; SND.clank(); if (ev.fell === 1) G.fine(100, 'Сбит дорожный конус'); } }
}
/* Стрелки пути обходят закрытую полосу */
function bend(P) {
  if (!P || !ev || !ev.zone) return P; const z = ev.zone, E = CITY.edge(z.a, z.b); for (const p of P) { const dx = p.x - E.x, dz = p.z - E.z, s = dx * E.dx + dz * E.dz, k = clamp((s - z.s0 + 30) / 18, 0, 1) * clamp((z.s1 + 22 - s) / 16, 0, 1); if (k <= 0) continue; const w = CITY.at(z.a, z.b, s, 5.9), v = CITY.at(z.a, z.b, s, 2.1); if (Math.hypot(p.x - w.x, p.z - w.z) > 2.5) continue; const q = k * k * (3 - 2 * k); p.x += (v.x - w.x) * q; p.z += (v.z - w.z) * q; } return P;
}
window.EVENTS = { bind(g) { G = g; }, tick, bend, clear: () => clear0(), start: k => { clear0(); owner = GAME.task; return begin(k); }, prio: () => ev && ev.car && !ev.car.parked ? [{ x: ev.car.x, z: ev.car.z, h: ev.car.h, r: 75 }] : [], obst: () => ev ? ev.obst.concat(ev.car && !ev.car.parked ? [{ x: ev.car.x, z: ev.car.z, y: ev.car.y }] : []) : [], get now() { return ev; } };
})();
