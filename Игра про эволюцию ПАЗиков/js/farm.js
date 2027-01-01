/* Техника на полях перед Заречьем: комбайн убирает поле, тракторы пашут и опрыскивают, трактор с прицепом ездит по полевой дороге.
   FARM.build({ scene, year, night }), FARM.setEra(год, ночь 0…1), FARM.update(dt, {x, z}), FARM.lite(), FARM.dispose().
   Поля берём те же, что рисует farms() в city.js: метры города, ряды идут вдоль x. За комбайном остаётся стерня, за плугом — тёмная полоса.
   Машины останавливаются перед игроком. Столкновения — движущиеся записи в CITY.colliders. */
(function () {
'use strict';
const T = THREE, { Batch, clamp, lerp, wrap } = KIT, PI = Math.PI, ROW = 4.6;
/* Поле: x0…x1, z0…z1; top — высота посева над землёй, mark — цвет готовой полосы, work — ширина захвата */
const JOBS = [
  { kind: 'combine', x0: 1975, x1: 2125, z0: 44, z1: 122, v: 2.1, top: .84, mark: '#a8935a', at: .38 },
  { kind: 'plough', x0: 1732, x1: 1825, z0: 44, z1: 122, v: 2.3, top: .45, mark: '#4d3626', at: .3 },
  { kind: 'spray', x0: 1835, x1: 1965, z0: 44, z1: 122, v: 2.8, top: 0, step: 3, at: .15 },
  { kind: 'plough', x0: 1910, x1: 2125, z0: 134, z1: 212, v: 2.5, top: .45, mark: '#4d3626', at: .55 },
  { kind: 'trailer', x0: 1580, x1: 2120, z: 128, v: 4.6, at: .5 }
];
const LOOK = { old: { tr: '#2f6fb0', cb: '#b8392c', trim: '#e7e2d2' }, mid: { tr: '#b5382a', cb: '#c9472f', trim: '#ece8dc' }, now: { tr: '#3f7d3a', cb: '#4b8b3c', trim: '#e6c52e' } };
let C = null, night = 0, weak = false;

const box = (B, w, h, d, x, y, z, c, rx = 0) => B.at(new T.BoxGeometry(w, h, d), c, x, y, z, rx);
function wheelGeo(R, w) {
  const B = new Batch();
  B.add(new T.CylinderGeometry(R, R, w, 20).rotateZ(PI / 2), '#1b1c1e'); B.add(new T.CylinderGeometry(R * .55, R * .55, w + .03, 14).rotateZ(PI / 2), '#d8c9a0');
  for (let k = 0; k < 12; k++) B.add(new T.BoxGeometry(w + .02, .09, .1), '#2a2b2e', new T.Matrix4().makeRotationX(k / 12 * PI * 2).multiply(new T.Matrix4().makeTranslation(0, R, 0)));
  return B.geo();
}
/* Машина смотрит вдоль +z, начало координат на земле под серединой */
function tractorBody(B, G, L, K) {
  box(B, .95, .75, 1.9, 0, 1.25, 1.05, K.tr); box(B, .8, .5, .08, 0, 1.25, 2.02, '#24292c'); box(B, 1, .1, 2, 0, 1.66, 1.05, K.tr);
  box(B, .8, .4, 3.2, 0, .75, .4, '#2b3034'); box(B, 1.5, .5, 1.5, 0, 1.1, -.75, K.tr);
  for (const x of [-.72, .72]) for (const z of [-1.4, .05]) box(B, .08, 1.3, .08, x, 1.95, z, K.tr);
  box(G, 1.4, 1, .04, 0, 2.05, .06, '#9fc0c8'); box(G, 1.4, 1, .04, 0, 2.05, -1.42, '#9fc0c8'); for (const x of [-.73, .73]) box(G, .04, 1, 1.35, x, 2.05, -.68, '#9fc0c8');
  box(B, 1.7, .12, 1.75, 0, 2.66, -.68, K.trim);
  box(B, .45, 1, .4, 0, 1.75, -.85, '#3a4a5c'); B.at(new T.SphereGeometry(.15, 10, 8), '#d9a980', 0, 2.4, -.8);
  for (const x of [-.95, .95]) { box(B, .55, .08, 1.5, x, 1.72, -.85, K.tr); }
  B.at(new T.CylinderGeometry(.05, .05, 1.1, 8), '#3b3f42', .38, 2.1, 1.4);
  for (const x of [-.3, .3]) { box(L, .2, .18, .05, x, 1.4, 2.07, '#fff3cf'); box(L, .2, .13, .05, x * 2, 2.74, .16, '#fff3cf'); }
}
function make(job, K) {
  const g = new T.Group(), B = new Batch(), G = new Batch(), L = new Batch(), m = C.mat, V = { g, job, wheels: [], spin: [], len: 4, w: 2.2, mid: 0 };
  const wheel = (R, w, x, z) => { const q = new T.Mesh(C.wg[R] = C.wg[R] || wheelGeo(R, w), m.solid); q.position.set(x, R, z); q.castShadow = true; g.add(q); V.wheels.push([q, R]); };
  if (job.kind === 'combine') {
    box(B, 2.7, 1.9, 4.6, 0, 2.15, -1.1, K.cb); box(B, 2.4, .8, 2.6, 0, 3.45, -1.2, K.cb); box(B, 2.5, .08, 2.7, 0, 3.88, -1.2, K.trim); box(B, 2.76, .25, 4.62, 0, 1.75, -1.1, K.trim);
    box(B, 1.6, .7, 1.2, 0, 1.5, -3.6, '#565b5e', .35);
    box(B, 1.8, .15, 1.5, 0, 2.15, 1.9, '#3b4044'); box(G, 1.7, 1.5, .05, 0, 3, 2.6, '#9fc0c8', -.08); for (const x of [-.88, .88]) box(G, .05, 1.5, 1.4, x, 3, 1.9, '#9fc0c8'); box(B, 1.95, .14, 1.7, 0, 3.82, 1.85, K.trim);
    box(B, .45, .9, .4, 0, 2.7, 1.6, '#3a4a5c'); B.at(new T.SphereGeometry(.15, 10, 8), '#d9a980', 0, 3.3, 1.65);
    box(B, 1, .6, 2, 0, 1.3, 2.6, '#8c2f22', .32);
    box(B, 4.8, .7, .25, 0, .85, 3.4, K.cb); box(B, 4.8, .12, 1.3, 0, .45, 3.95, '#70767a'); for (const x of [-2.4, 2.4]) box(B, .12, .8, 1.9, x, .75, 4.1, K.trim);
    B.at(new T.CylinderGeometry(.17, .17, 3.6, 10), K.trim, 1.55, 3.55, -1.6, PI / 2 - .12);
    const R = new Batch(); R.add(new T.CylinderGeometry(.07, .07, 4.6, 8).rotateZ(PI / 2), '#8a8f92'); for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; box(R, 4.6, .1, .06, 0, Math.cos(a) * .58, Math.sin(a) * .58, '#e2c33a'); for (const x of [-2.25, 0, 2.25]) box(R, .05, .58, .05, x, Math.cos(a) * .29, Math.sin(a) * .29, '#9a8a3a', a); }
    const reel = R.mesh(m.solid, true); reel.position.set(0, 1.12, 4.35); g.add(reel); V.spin.push([reel, 2.4]);
    for (const x of [-.6, .6]) { box(L, .25, .16, .05, x, 3.96, 2.72, '#fff3cf'); box(L, .22, .18, .05, x * 1.6, 2.1, 2.68, '#fff3cf'); }
    wheel(.95, .6, -1.5, .9); wheel(.95, .6, 1.5, .9); wheel(.55, .4, -1.15, -2.7); wheel(.55, .4, 1.15, -2.7);
    V.len = 9; V.w = 4.9; V.mid = .5; V.beam = 7;
  } else {
    tractorBody(B, G, L, K); wheel(.85, .45, -.98, -.85); wheel(.85, .45, .98, -.85); wheel(.5, .3, -.82, 1.35); wheel(.5, .3, .82, 1.35); V.beam = 4;
    if (job.kind === 'plough') { box(B, .2, .2, 2.6, 0, .95, -3.1, '#9c3a2a'); box(B, 3.9, .14, .14, 0, .95, -3.3, '#9c3a2a'); for (let k = 0; k < 6; k++) { box(B, .1, .8, .12, -1.75 + k * .7, .6, -3.3 - (k % 2) * .5, '#9c3a2a'); box(B, .42, .34, .1, -1.75 + k * .7, .3, -3.2 - (k % 2) * .5, '#aab0b3', -.5); } V.len = 6.4; V.w = 3.9; V.mid = -.9; }
    if (job.kind === 'spray') { B.at(new T.CylinderGeometry(.7, .7, 1.7, 16), '#e9ecea', 0, 1.65, -2.6, 0, 0, PI / 2); box(B, 1.5, .2, 1.1, 0, .9, -2.6, '#3b4044'); for (const s of [-1, 1]) { box(B, 5.2, .08, .08, s * 3.1, 1.15, -3.5, '#d0a62e'); box(B, 5.2, .05, .05, s * 3.1, 1.5, -3.5, '#d0a62e'); for (let k = 0; k < 5; k++) box(B, .05, .4, .05, s * (1 + k * 1.1), 1.3, -3.5, '#d0a62e'); } V.len = 6; V.w = 2.4; V.mid = -.8; }
    if (job.kind === 'trailer') {
      const P = new Batch(); box(P, .12, .12, 1.6, 0, .75, 2.6, '#4a4f52'); box(P, 2.2, .16, 4, 0, 1.05, 0, '#4a4f52'); for (const x of [-1.1, 1.1]) box(P, .08, .8, 4, x, 1.5, 0, K.cb); for (const z of [-2, 2]) box(P, 2.2, .8, .08, 0, 1.5, z, K.cb);
      for (const [x, z, y] of [[0, -1.1, 1.95], [0, .5, 1.95], [0, -.3, 2.95]]) P.at(new T.CylinderGeometry(.75, .75, 1.7, 14), '#dcc268', x, y, z, 0, 0, PI / 2);
      const t = new T.Group(); t.add(P.mesh(m.solid, true, true)); for (const x of [-1, 1]) for (const z of [-1.2, 1.2]) { const q = new T.Mesh(C.wg[.5], m.solid); q.position.set(x, .5, z); t.add(q); V.wheels.push([q, .5]); }
      V.tail = t; C.root.add(t); V.len = 4.4;
    }
  }
  g.add(B.mesh(m.solid, true, true), G.mesh(m.glass)); V.lamps = L.mesh(m.lamp); g.add(V.lamps);
  V.pool = new T.Mesh(C.pg, m.pool); V.pool.scale.set(V.beam, 1, 15); V.pool.position.set(0, .62, 2.5 + 7.5 + (job.kind === 'combine' ? 2.5 : 0)); g.add(V.pool);
  C.root.add(g); const hit = () => { const h = { x: 0, z: 0, w: 1, d: 1, c: 1, s: 0, r: 1, lvl: 'down' }; CITY.colliders.push(h); C.hits.push(h); return h; };
  V.hit = hit(); if (V.tail) V.hit2 = hit(); return V;
}
/* Путь по полю змейкой: ряд, разворот полукругом на краю, следующий ряд. Дошли до конца — поле начинаем заново */
function track(j) {
  const P = [], put = (x, z) => P.push([x, z]);
  if (j.kind === 'trailer') { const r = 1.15, n = 8; for (let x = j.x0; x < j.x1; x += 12) put(x, j.z + r); for (let k = 0; k <= n; k++) { const a = PI / 2 - k / n * PI; put(j.x1 + Math.cos(a) * 3.2, j.z + Math.sin(a) * r); } for (let x = j.x1 - 12; x > j.x0; x -= 12) put(x, j.z - r); for (let k = 0; k <= n; k++) { const a = -PI / 2 - k / n * PI; put(j.x0 + Math.cos(a) * 3.2, j.z + Math.sin(a) * r); } j.loop = true; }
  else { const e = 7, st = (j.step || 1) * ROW, a = j.x0 + e, b = j.x1 - e; let k = 0; for (let z = j.z0 + 2.5 + (j.step ? ROW : 0); z < j.z1 - 1.5; z += st, k++) { const f = k % 2 ? b : a, t = k % 2 ? a : b, s = k % 2 ? -1 : 1; for (let i = 0; i <= 8; i++) put(lerp(f, t, i / 8), z); if (z + st < j.z1 - 1.5) for (let i = 1; i < 8; i++) { const q = -PI / 2 + i / 8 * PI; put(t + s * Math.cos(q) * 3, z + st / 2 + Math.sin(q) * st / 2); } } }
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  let L = S[S.length - 1]; if (j.loop) { L += Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]); P.push(P[0]); S.push(L); } return { P, S, L };
}
function pos(t, s, o) { s = t.loop ? (s % t.L + t.L) % t.L : clamp(s, 0, t.L); let a = 0, b = t.S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (t.S[m] <= s) a = m; else b = m; } const u = (s - t.S[a]) / (t.S[b] - t.S[a] || 1); o.x = lerp(t.P[a][0], t.P[b][0], u); o.z = lerp(t.P[a][1], t.P[b][1], u); return o; }
const p1 = {}, p2 = {};
function place(V) {
  const t = V.t, R = 1.6; pos(t, V.s + R, p1); pos(t, V.s - R, p2); V.h = Math.atan2(p1.x - p2.x, p1.z - p2.z); V.x = (p1.x + p2.x) / 2; V.z = (p1.z + p2.z) / 2;
  V.g.position.set(V.x, V.job.kind === 'trailer' ? .24 : .26, V.z); V.g.rotation.y = V.h; set(V.hit, V.x + Math.sin(V.h) * V.mid, V.z + Math.cos(V.h) * V.mid, V.h, V.w, V.len);
  if (V.tail) { pos(t, V.s - 3.7, p1); pos(t, V.s - 6.3, p2); const h = Math.atan2(p1.x - p2.x, p1.z - p2.z), x = (p1.x + p2.x) / 2, z = (p1.z + p2.z) / 2; V.tail.position.set(x, .24, z); V.tail.rotation.y = h; set(V.hit2, x, z, h, 2.3, 4.2); }
}
function set(h, x, z, a, w, d) { h.x = x; h.z = z; h.w = w / 2; h.d = d / 2; h.c = Math.cos(a); h.s = Math.sin(a); h.r = Math.hypot(w, d) / 2; }
/* Готовые полосы: по одной на ряд, растут за машиной */
function strips(V) {
  const j = V.job; if (!j.mark) return; const n = Math.ceil((j.z1 - 1.5 - j.z0 - 2.5) / ROW); V.rows = new T.InstancedMesh(new T.BoxGeometry(1, .04, 1), C.mat.plain, n); V.rows.frustumCulled = false; V.rows.receiveShadow = true;
  const c = new T.Color(j.mark); for (let k = 0; k < n; k++) V.rows.setColorAt(k, c); V.n = n; V.one = (j.x1 - j.x0 - 14); V.turn = (V.t.L - n * V.one) / Math.max(1, n - 1); C.root.add(V.rows);
}
const M = new T.Matrix4();
function grow(V) {
  if (!V.rows) return; const j = V.job, per = V.one + V.turn, back = j.kind === 'combine' ? 4 : -3;
  for (let k = 0; k < V.n; k++) { const d = clamp(V.s + back - k * per, 0, V.one), z = j.z0 + 2.5 + k * ROW, f = k % 2 ? j.x1 - 7 : j.x0 + 7, s = k % 2 ? -1 : 1, full = d >= V.one, L = d + (d > 0 ? 5 : 0) + (full ? 5 : 0); M.makeScale(Math.max(L, .001), d > 0 ? 1 : .001, d > 0 ? ROW + .02 : .001); M.setPosition(f - s * 5 + s * L / 2, d > 0 ? j.top : -2, z); V.rows.setMatrixAt(k, M); }
  V.rows.instanceMatrix.needsUpdate = true;
}
function build(o) {
  if (C) dispose(); const lamb = q => new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, q)), pg = new T.PlaneGeometry(1, 1, 1, 6).rotateX(-PI / 2), col = [];
  for (let i = 0; i < pg.attributes.position.count; i++) { const k = .5 - pg.attributes.position.getZ(i); col.push(k * .9, k * .82, k * .6); } pg.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  C = { scene: o.scene, root: new T.Group(), hits: [], list: [], wg: {}, pg, mat: { solid: lamb({}), glass: lamb({ transparent: true, opacity: .45, depthWrite: false }), plain: new T.MeshLambertMaterial(), lamp: new T.MeshBasicMaterial({ vertexColors: true }), pool: new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }) }, look: '' };
  C.root.name = 'farm'; o.scene.add(C.root); setEra(o.year, o.night); if (o.weak) lite();
}
const lookOf = y => y < 1995 ? 'old' : y < 2012 ? 'mid' : 'now';
function clear() { for (const h of C.hits) { const i = CITY.colliders.indexOf(h); if (i >= 0) CITY.colliders.splice(i, 1); } C.hits = []; C.root.traverse(m => { if (m.geometry && m.geometry !== C.pg) m.geometry.dispose(); }); C.root.clear(); C.wg = {}; C.list = []; }
function setEra(year, n = 0) {
  if (!C) return; night = n; C.mat.pool.opacity = .32 * n; C.mat.lamp.color.setScalar(n ? 1 : .8); const k = lookOf(year); if (k === C.look) return; const was = C.list.map(V => V.s); clear(); C.look = k;
  JOBS.forEach((j, i) => { const V = make(j, LOOK[k]); V.t = track(j); V.t.loop = j.loop; V.s = was[i] === undefined ? V.t.L * j.at : was[i]; V.v = j.v; strips(V); place(V); grow(V); C.list.push(V); });
}
/* Кто стоит на пути: автобус или машина игрока, а на прогулке сам Ваня */
function near(V) {
  const G = window.GAME, W = window.WALK, sn = Math.sin(V.h), cs = Math.cos(V.h), see = (x, z, r) => { const dx = x - V.x, dz = z - V.z, f = dx * sn + dz * cs, s = Math.abs(dx * cs - dz * sn), q = V.len / 2 + V.mid; return f > 0 && f < q + 7 + r && s < V.w / 2 + 1 + r; };
  if (W && W.on && W.pos && see(W.pos.x, W.pos.z, .4)) return true; const st = G && G.st, b = G && G.bus; if (!st || !b) return false; for (let z = b.zR; z <= b.zF; z += 2.5) if (see(st.x + Math.sin(st.h) * z, st.z + Math.cos(st.h) * z, 1.3)) return true; return false;
}
function update(dt, p) {
  if (!C) return; const far = weak ? 300 : 520, dx = Math.max(1575 - p.x, 0, p.x - 2125), dz = Math.max(44 - p.z, 0, p.z - 212), vis = Math.hypot(dx, dz) < far; C.root.visible = vis; if (!vis || !(dt > 0)) return; dt = Math.min(dt, .1);
  for (const V of C.list) {
    const want = near(V) ? 0 : V.job.v; V.v += clamp(want - V.v, -3 * dt, 1 * dt); if (V.v < .01) continue; V.s += V.v * dt; if (V.s >= V.t.L) { if (V.job.loop) V.s -= V.t.L; else if (Math.hypot(V.x - p.x, V.z - p.z) > 260) V.s = 0; else { V.s = V.t.L; V.v = 0; } }
    place(V); for (const [q, R] of V.wheels) q.rotation.x += V.v * dt / R; for (const [q, k] of V.spin) q.rotation.x += k * dt * V.v / V.job.v; if (V.rows && (V.tick = (V.tick || 0) + dt) > .15) { V.tick = 0; grow(V); }
  }
}
function lite() { weak = true; if (C) C.root.traverse(m => { m.castShadow = false; }); }
function dispose() { if (!C) return; clear(); C.pg.dispose(); for (const k in C.mat) C.mat[k].dispose(); C.scene.remove(C.root); C = null; }
window.FARM = { build, setEra, update, lite, dispose, get list() { return C ? C.list : []; }, get root() { return C && C.root; }, get tris() { let n = 0; if (C) C.root.traverse(m => { if (m.geometry) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); }); return Math.round(n); } };
})();
