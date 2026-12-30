/* Машины ДПС по годам: до 2011 года милиция и ГАИ, потом полиция. Кузова из cars.js, здесь раскраска, надписи и маячки.
   model() — готовая машина для улицы, deco() — та же раскраска на личной машине, traffic() — патрули в городском потоке */
(function () {
'use strict';
const T = THREE, { Batch, tex, clamp, fitText } = KIT, BLUE = '#1f4fa3';
const yearOf = id => CFG.ERAS[id].year, now = () => window.CITY && CITY.era || 'y2020', old = (id = now()) => yearOf(id) < 2011;
/* Кто служил в эти годы: кузов из cars.js */
const FLEET = { ussr: ['volga', 'shesterka', 'moskvich', 'niva'], n90: ['shesterka', 'semerka', 'devyatka', 'volga', 'niva'], y2000: ['pyatnashka', 'desyatka', 'semerka', 'volga2', 'niva'], y2010: ['priora', 'granta', 'patriot', 'largus'], y2020: ['vesta', 'granta', 'largus', 'patriot', 'travel'] };
const style = id => ({ col: id === 'ussr' ? '#e6b422' : id === 'n90' ? '#ecc12e' : '#f4f6f7', a: id === 'ussr' || id === 'n90' ? 'ГАИ' : 'ДПС', b: old(id) ? 'МИЛИЦИЯ' : 'ПОЛИЦИЯ', bar: yearOf(id) < 2000 ? 1 : 3 });
const nameOf = id => old(id) ? 'милиция' : 'полиция';

const words = {}, decal = (s, w, h, col) => { const k = [s, w, h, col].join(); return words[k] || (words[k] = tex(w, h, c => { c.clearRect(0, 0, w, h); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, s, w / 2, h / 2 + h * .04, w * .97, Math.round(h * .98), 'bold $px "PT Sans Narrow",Arial'); })); };
const stick = map => new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
const plane = (w, h, s) => new T.Mesh(new T.PlaneGeometry(w, h), stick(decal(s, 512, Math.round(512 * h / w), BLUE)));
/* Полоса по борту: повторяет изгиб кузова, bend(z) → [x, z] */
function strip(s, y, h, z0, z1, bend, mat) {
  const n = Math.max(2, Math.ceil((z1 - z0) / .22)), P = []; for (let i = 0; i < n; i++) { const [x0, a] = bend(z0 + (z1 - z0) * i / n), [x1, b] = bend(z0 + (z1 - z0) * (i + 1) / n), q = [[s * x0, y - h / 2, a], [s * x1, y - h / 2, b], [s * x1, y + h / 2, b], [s * x0, y + h / 2, a]]; for (const k of s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) P.push(...q[k]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return new T.Mesh(g, mat);
}
/* Маячки: до 2000 года один синий, потом планка с красным и синим */
function lamps(g, y, z, kind, w) {
  const b = new Batch(), L = []; const lamp = (geo, x, on, off) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: off })); m.position.set(x, 0, z); m.userData = { on, off }; g.add(m); L.push(m); return m; };
  if (kind === 1) { b.box(.22, .025, .22, 0, y + .012, z, '#22272b'); lamp(new T.CylinderGeometry(.075, .09, .15, 14), 0, '#6aa5ff', '#1c4bb8').position.y = y + .1; }
  else { b.box(w + .04, .045, .26, 0, y + .04, z, '#22272b'); b.box(.16, .1, .24, 0, y + .105, z, '#d5d8d6'); lamp(new T.BoxGeometry(w / 2 - .1, .11, .24), w / 4 + .04, '#ff4038', '#8f1a18').position.y = y + .11; lamp(new T.BoxGeometry(w / 2 - .1, .11, .24), -w / 4 - .04, '#5c9bff', '#173c94').position.y = y + .11; }
  g.add(b.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true));
  return (l, r) => L.forEach((m, i) => m.material.color.set((L.length < 2 || !i ? l : r) ? m.userData.on : m.userData.off));
}

/* ---------- Машина для улицы ---------- */
function wear(kind, id) {
  const o = CARS.KINDS[kind], S = style(id), g = new T.Group(), h = o.L / 2, X = o.W / 2, R = o.R || .3, dk = kind === 'devyatka' || kind === 'desyatka', y = dk ? .57 : R * 2 + .15, ty = dk ? .72 : y - .165, sm = new T.MeshLambertMaterial({ color: BLUE, polygonOffset: true, polygonOffsetFactor: -2 });
  const bend = z => { const f = clamp((z - h + .95) / 1, 0, 1.1), r = clamp((-h + .85 - z) / .9, 0, 1.1); return [X * (1 - o.tp * f * f - o.tp * .7 * r * r) + .014, z - o.bow * f * f + o.bow * .55 * r * r]; };
  const top = z => z < o.c[3] ? o.b : o.b + (o.h1 - o.b) * (z - o.c[3]) / (h - o.c[3]); let z1 = h - .3; while (z1 > o.ax[0] && top(z1) < y + .075) z1 -= .05;
  const A = R + .065, d0 = o.ax[1] + A, d1 = o.ax[0] - A, zm = (o.ax[0] + o.ax[1]) / 2 - .12;
  for (const s of [1, -1]) { g.add(strip(s, y, .11, -h + .16, z1, bend, sm)); const a = plane(.5, .2, S.a), b = plane(Math.min(.86, zm - d0 + .12), .15, S.b); a.position.set(s * (X + .018), ty, (zm + d1) / 2 + .04); b.position.set(s * (X + .018), ty, (zm + d0) / 2); for (const m of [a, b]) { m.rotation.y = s * Math.PI / 2; g.add(m); } }
  { const zc = (o.c[3] + h) / 2, k = Math.atan2(o.b - o.h1, h - o.c[3]), m = plane(.62, .24, S.a); m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2 + k; m.position.set(0, (o.b + o.h1) / 2 + .052, zc); m.rotation.z = 0; g.add(m); }
  const set = lamps(g, o.H + .005, (o.c[1] + o.c[2]) / 2 + .1, S.bar, 1.1); g.userData.set = set; return g;
}
let SOL = null, LIT = null;
/* Обычная машина группой: угнанная, битая */
function plain(kind, col) { const q = CARS.geo(kind, true), g = new T.Group(); SOL = SOL || new T.MeshLambertMaterial({ vertexColors: true }); LIT = LIT || new T.MeshBasicMaterial({ vertexColors: true }); const p = new T.Mesh(q.p, new T.MeshPhongMaterial({ color: col, specular: 0x444444, shininess: 60 })); p.castShadow = true; g.add(p, new T.Mesh(q.d, SOL.clone()), new T.Mesh(q.g, LIT.clone())); g.L = q.L; return g; }
function model(o = {}) {
  const id = o.era || now(), F = FLEET[id], kind = o.kind || F[(o.i === undefined ? Math.floor(Math.random() * F.length) : o.i) % F.length], g = plain(kind, style(id).col), w = wear(kind, id); g.add(w); g.kind = kind;
  g.blink = on => w.userData.set(on, !on); return g;
}

/* ---------- Патрули в потоке ---------- */
const units = [];
function traffic(c, cars) {
  if (c.dps) { c.g.remove(c.dps); c.dps = null; } const i = units.indexOf(c); if (i >= 0) units.splice(i, 1); const E = now(); if (!FLEET[E] || c.bus) return;
  for (let k = units.length - 1; k >= 0; k--) if (!cars.includes(units[k])) units.splice(k, 1); if (units.length >= (CITY.open ? 4 : 3)) return;
  const F = FLEET[E], L = F.filter(k => !units.some(u => u.kind === k)), kind = L[Math.floor(Math.random() * L.length)] || F[0], q = CARS.geo(kind, true); c.kind = kind; c.near = true; c.heavy = false; c.top = 33; c.L = q.L; c.meshes[0].geometry = q.p; c.meshes[1].geometry = q.d; c.meshes[2].geometry = q.g; c.pm.color.set(style(E).col); c.dps = wear(kind, E); c.dpsT = 20 + Math.random() * 60; c.g.add(c.dps); units.push(c);
}
let clock = 0; // иногда патруль включает маячки на несколько секунд
function tick(dt) { clock += dt; for (const c of units) { if (!c.dps) continue; c.dpsT -= dt; const on = c.dpsT < 0; if (c.dpsT < -9) c.dpsT = 40 + Math.random() * 90; const f = clock % .5 < .25; if (on) c.dps.userData.set(f, !f); else if (c.dpsOn) c.dps.userData.set(false, false); if (on && !c.dpsOn && !old()) { const p = c.g.position, d = Math.hypot(p.x - GAME.st.x, p.z - GAME.st.z); if (d < 70 && GAME.mode === 'drive') SND.quack(.5 * (1 - d / 70)); } c.dpsOn = on; } }

/* ---------- Раскраска личной машины, на которой едет игрок ---------- */
function deco(b, id = NIVA.now) {
  const K = NIVA.info(b.id, id), nv = b.id === 'niva', S = style(id), X = nv ? .79 : K.x, zF = nv ? 2.84 : K.zF, zR = nv ? -.84 : K.zR, tp = nv ? 0 : K.tp, bow = nv ? 0 : K.bow, D = nv ? [.62, 1.58] : [K.zr, K.zm, K.zf], y = nv ? .87 : K.R * 2 + .16, g = new T.Group(), stuck = [], sm = new T.MeshLambertMaterial({ color: BLUE, polygonOffset: true, polygonOffsetFactor: -2 });
  const bend = z => { const f = clamp((z - zF + 1) / 1.05, 0, 1.1), r = clamp((zR + .9 - z) / .95, 0, 1.1); return [X * (1 - tp * f * f - tp * .7 * r * r) + .012, z - bow * f * f + bow * .6 * r * r]; }, roof = K.roof || 1.63;
  b.setDoors(0); b.body.add(g); const put = (m, door) => { g.add(m); if (door !== undefined && b.doorG[door]) stuck.push([m, door]); };
  for (const s of [1, -1]) { const f = s > 0 ? 0 : 1; put(strip(s, y, .12, zR + .14, D[0] - .01, bend, sm)); if (nv) put(strip(s, y, .12, .63, 1.57, bend, sm), f); else { put(strip(s, y, .12, D[0] + .012, D[1] - .012, bend, sm), f + 2); put(strip(s, y, .12, D[1] + .012, D[2] - .012, bend, sm), f); } put(strip(s, y, .12, D[D.length - 1] + .012, zF - (nv ? .22 : .5), bend, sm));
    const a = plane(.56, .22, S.a), w = plane(nv ? .74 : .6, nv ? .15 : .14, S.b), zd = nv ? 1.1 : (D[1] + D[2]) / 2, ya = nv ? .6 : y - .19; a.position.set(s * (X + .017), ya, zd + (nv ? .0 : .02)); a.rotation.y = s * Math.PI / 2; put(a, f); w.position.set(s * (X + .017), nv ? 1.0 : ya + .01, nv ? 1.08 : (D[0] + D[1]) / 2 + .06); w.rotation.y = s * Math.PI / 2; put(w, nv ? f : f + 2); }
  { const z0 = nv ? 1.72 : K.fz, h0 = nv ? 1.06 : K.h0, h1 = nv ? .985 : K.h1, m = plane(.62, .24, S.a), k = Math.atan2(h0 - h1, zF - z0); m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2 + k; m.position.set(0, (h0 + h1) / 2 + .055, (z0 + zF) / 2 + .1); put(m); }
  const set = lamps(g, roof + (nv ? .01 : .025), nv ? .35 : (K.rfz + K.rrz) / 2 + .1, S.bar, 1.08); const was = b.M.paint.color.getHex(); b.M.paint.color.set(S.col); b.root.updateMatrixWorld(true); for (const [m, i] of stuck) b.doorG[i].attach(m);
  const spec = b.spec; b.spec = Object.assign({}, spec, { signal: true }); b.hasBeacon = true; b.hasQuack = !old(id); b.setBeacon = (l, r) => set(l, r); set(false, false);
  b.dps = { era: id, off() { b.setBeacon = () => {}; b.hasBeacon = b.hasQuack = false; b.spec = spec; b.body.remove(g); for (const [m] of stuck) g.add(m); KIT.dispose(g); b.M.paint.color.setHex(was); b.dps = null; } };
}
window.DPS = { FLEET, style, old, nameOf, wear, plain, model, traffic, tick, deco, get units() { return units; } };
})();
