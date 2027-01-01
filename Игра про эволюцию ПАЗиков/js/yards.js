/* Площадки в стороне от улиц: дворы, завод, автовокзал с платформами, АЗС с колонками, зарядкой и СТО.
   Где они стоят, задано в config.js → PADS; дороги внутри считает city.js. */
(function () {
'use strict';
const T = THREE, { Batch, lerp, clamp, tex } = KIT;
let X, puffs = [], masts = {}, hose = null;
/* Местные координаты площадки: s — вдоль улицы от середины, l — вправо от её оси */
function frame(P) {
  const o = X.at(P.a, P.b, P.s, 0), ry = o.h - Math.PI / 2, F = { P, o, ry, h: o.h, at: (s, l) => ({ x: o.x + o.d.dx * s + o.d.rx * l, z: o.z + o.d.dz * s + o.d.rz * l }), n: [-o.d.rx, -o.d.rz] };
  F.box = (B, w, h, d, s, y, l, col, rx = 0, rz = 0) => { const p = F.at(s, l); B.add(new T.BoxGeometry(w, h, d), col, new T.Matrix4().makeRotationY(ry).setPosition(p.x, y, p.z).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz)))); };
  F.cyl = (B, a, b, h, s, y, l, col, n = 8, rx = 0, rz = 0) => { const p = F.at(s, l); B.add(new T.CylinderGeometry(a, b, h, n), col, new T.Matrix4().makeRotationY(ry).setPosition(p.x, y, p.z).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz)))); };
  F.hit = (w, d, s, l) => { const p = F.at(s, l); X.addCol(p.x, p.z, w, d, ry); };
  F.house = (w, d, h, s, l, kind, col, o = {}) => { const p = F.at(s, l); X.house(p.x, p.z, w, d, h, kind, col, Object.assign({ ry, shops: false }, o)); };
  F.sign = (i, s, y, l, w, back) => { const h = w / 5.2, p = F.at(s, l), k = back ? -1 : 1; F.box(X.solid, w + .3, h + .3, .22, s, y, l + .13 * k, '#2b2d30'); X.signs.quad(p.x, y, p.z, F.n[0] * k, F.n[1] * k, w, h, X.cell(16 + i, 2, 18)); };
  return F;
}
function pave(P) { // асфальт повторяет изгиб улицы, а у дороги полого спускается к ней
  const v = [], put = (...q) => { for (const [s, l, y] of q) { const p = X.at(P.a, P.b, P.s + s, l); v.push(p.x, y, p.z); } }, H = (s, l) => Math.max(.006, X.rise(P, s, l));
  for (const r of P.R) { const S = [], L = [], l0 = Math.max(8, r[2]), l1 = X.slip(P, r[0]) || X.slip(P, r[1]) ? 15 : 12; for (let s = r[0]; s < r[1] - .01; s += Math.min(4, Math.max(.5, r[1] - s))) S.push(s); S.push(r[1]); for (let l = l0; l < Math.min(l1, r[3]) - .01; l += .5) L.push(l); if (r[3] > l1) L.push(Math.max(l1, l0)); L.push(r[3]);
    const face = (a, b, c, d) => put(a, b, c, a, c, d);
    for (let i = 0; i < S.length - 1; i++) { const s = S[i], e = S[i + 1]; for (let k = 0; k < L.length - 1; k++) { const l = L[k], m = L[k + 1]; face([s, l, H(s, l)], [e, l, H(e, l)], [e, m, H(e, m)], [s, m, H(s, m)]); } const z = r[3]; face([s, z, H(s, z)], [e, z, H(e, z)], [e, z, 0], [s, z, 0]); if (l0 > 8.1) face([s, l0, 0], [e, l0, 0], [e, l0, H(e, l0)], [s, l0, H(s, l0)]); }
    for (let k = 0; k < L.length - 1; k++) { const l = L[k], m = L[k + 1]; face([r[0], l, 0], [r[0], l, H(r[0], l)], [r[0], m, H(r[0], m)], [r[0], m, 0]); face([r[1], l, H(r[1], l)], [r[1], l, 0], [r[1], m, 0], [r[1], m, H(r[1], m)]); } }
  // порядок вершин зависит от того, с какой стороны улицы площадка: верх всегда смотрит вверх
  { const ux = v[3] - v[0], uz = v[5] - v[2], wx = v[6] - v[0], wz = v[8] - v[2]; if (uz * wx - ux * wz < 0) for (let i = 0; i < v.length; i += 9) for (let k = 0; k < 3; k++) { const t = v[i + 3 + k]; v[i + 3 + k] = v[i + 6 + k]; v[i + 6 + k] = t; } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); X.ground.add(g, '#5d5f60');
}
const line = (F, w, d, s, l, col = '#dcdcd4') => F.box(X.ground, w, .012, d, s, X.PADY + .008, l, col);
function car(F, s, l, col, k = 'kopeyka', flip) { const g = X.carGeo(k), p = F.at(s, l), M = new T.Matrix4().makeRotationY(F.h + (flip ? Math.PI : 0)).setPosition(p.x, X.PADY - .05, p.z); X.solid.add(g.p, col, M); X.solid.add(g.d, '', M); X.solid.add(g.g, '', M); F.hit(g.L, g.W, s, l); }
function truck(F, s, l, col) { const S = X.solid; F.box(S, 8, 2.7, 2.5, s - 1, 2.4, l, '#d9d6ca'); F.box(S, 2, 2.4, 2.4, s + 4.4, 1.75, l, col); F.box(S, .1, .9, 2.1, s + 5.42, 2.2, l, '#22343d'); for (const q of [-4, -2.6, 4.2]) F.box(S, .95, .9, 2.55, s + q, .7, l, '#1b1c1d'); F.hit(11, 2.6, s, l); }

/* ---------- Двор ---------- */
function yard(P, k, green) {
  const F = frame(P), S = X.solid, G = X.ground, r = X.r, Y = X.PADY, kind = ['khru', 'panel', 'khru', 'stal'][k % 4], h = kind === 'panel' ? 27 : 15, W = P.inner ? 32 : 46, c = ['#fff0dc', '#ffffff', '#efe3d0', '#fbe7c6'][k % 4]; pave(P);
  F.box(G, 44, .14, 4.6, 0, .19, 43.4, '#a7a59b'); F.house(W, 12, h, 0, 52, kind, c); // дом с подъездами на проезд
  for (const s of P.inner ? [-10, 0, 10] : [-16, -5.3, 5.3, 16]) { F.box(S, 3, .16, 1.9, s, 2.95, 45.1, '#7f7d76'); for (const q of [-1.3, 1.3]) F.box(S, .12, 2.7, .12, s + q, 1.5, 44.3, '#8a8f8c'); F.box(S, 1.5, 2.3, .14, s, 1.35, 45.9, '#4a3a2e'); F.box(S, 2.2, .12, .45, s + 3, .7, 44.8, '#7c5a3a'); for (const q of [-.8, .8]) F.box(S, .1, .45, .4, s + 3 + q, .45, 44.8, '#444444'); F.cyl(S, .22, .18, .6, s - 2.2, .55, 44.8, '#5a6a5e', 8); }
  if (!P.inner) for (const q of [-1, 1]) F.house(12, 21, 15, q * 31, 30, 'khru', q > 0 ? '#ffeedd' : '#f0dcc8');
  // детская площадка в середине двора
  F.box(G, 21, .06, 15, 0, .24, 21.5, '#c9b48c'); const col = ['#c9503f', '#3f7f9e', '#d9a53c', '#5e8a55'];
  for (const q of [-1.5, 1.5]) { F.box(S, 3.2, .35, .16, -6, .4, 18.5 + q, col[0]); F.box(S, .16, .35, 3.2, -6 + q, .4, 18.5, col[2]); } F.box(S, 2.9, .1, 2.9, -6, .32, 18.5, '#e2c98f');
  for (const q of [-1.7, 1.7]) for (const z of [-1, 1]) F.box(S, .1, 2.7, .1, q, 1.5, 17.5 + z * .55, col[1], z * -.36); F.box(S, 3.6, .1, .1, 0, 2.75, 17.5, col[1]); for (const q of [-.8, .8]) { F.box(S, .55, .06, .3, q, .85, 17.5, '#7c5a3a'); for (const w of [-.24, .24]) F.box(S, .03, 1.9, .03, q + w, 1.8, 17.5, '#8a8a86'); }
  F.box(S, 1.2, .1, 3.4, 6.5, 1.25, 18.6, '#c3c9cc', .56); F.box(S, 1.3, .1, 1.1, 6.5, 2.1, 16.6, col[0]); for (const q of [-.6, .6]) for (const z of [-.5, .5]) F.box(S, .09, q ? 2.9 : 2, .09, 6.5 + q, 1.6, 16.6 + z, col[3]); F.box(S, .9, .08, 2.2, 6.5, 1.2, 15.4, col[2], -.95);
  F.cyl(S, .1, .12, 2.1, -1, 1.2, 25.5, '#f1ede2', 8); { const p = F.at(-1, 25.5); S.at(new T.ConeGeometry(1.5, .8, 10), '#c9302c', p.x, 2.5, p.z); } F.box(S, 2, .1, .5, 3.6, .65, 26.2, '#7c5a3a'); F.box(S, .1, .4, .4, 3, .42, 26.2, '#444444'); F.box(S, .1, .4, .4, 4.2, .42, 26.2, '#444444');
  for (const q of [-9.6, -5]) F.box(S, .09, 2, .09, q, 1.2, 26.8, '#7d8488'); for (const z of [-.2, .2]) F.box(S, 4.6, .02, .02, -7.3, 2.1, 26.8 + z, '#cfd3d6'); for (let q = 0; q < 4; q++) F.box(S, .75, .9, .03, -8.8 + q, 1.65, 26.8, ['#ffffff', '#cfe0ea', '#f3d9c4', '#ffffff'][q]);
  car(F, -4, 29.5, ['#d9d2bd', '#9c3b2e', '#4f7389'][k % 3]); car(F, 3.4, 29.5, ['#6d7d4e', '#e8e4d8', '#d8b24a'][k % 3], k % 2 ? 'devyatka' : 'kopeyka', true); if (!P.inner) for (let q = 0; q < 3; q++) F.box(S, 3.2, 2.2, 5.4, -20 + q * 3.5, 1.2, 62.5, ['#7d8f86', '#8d7f72', '#6f7f8f'][q]);
  for (const [s, l] of [[-9.5, 14.5], [9.5, 14.5], [-9.8, 23], [9.8, 23.5], [2, 14.8], [-26.5, 45], [26.5, 45], [10, 27.6]]) { const p = F.at(s + r(), l + r()); green.push([p.x, p.z, .85 + r() * .35, 0]); }
}

/* ---------- Завод ---------- */
function plant(P, green) {
  const F = frame(P), S = X.solid, G = X.ground, r = X.r; pave(P);
  for (const [a, b, l0, l1] of [[-52, 52, 41, 92], [-52, -27.5, 17, 41], [27.5, 52, 17, 41], [-16.5, 16.5, 25, 31]]) F.box(G, b - a, .1, l1 - l0, (a + b) / 2, .19, (l0 + l1) / 2, '#85847d');
  // проходная между воротами, забор, шлагбаумы
  F.house(24, 7, 7, 0, 21.5, 'plain', '#efe3cf'); F.sign(13, 0, 8.6, 17.9, 21); F.box(S, 24.6, .5, 1.6, 0, 3.4, 17.4, '#2f5d7a'); for (const s of [-3, 3]) F.box(S, 1.8, 2.5, .16, s, 1.4, 17.9, '#33505f');
  for (const q of [-1, 1]) { for (let s = 28.5; s < 52; s += 4) { F.box(S, 3.9, 2.3, .22, q * (s + 1.7), 1.25, 16.6, '#b9b2a2'); F.box(S, .35, 2.7, .35, q * (s - .3), 1.4, 16.6, '#8f8a7c'); } F.hit(24, .5, q * 40, 16.6); F.hit(.6, 74, q * 52.5, 54); F.box(S, .25, 2.3, 74, q * 52.5, 1.25, 54, '#b9b2a2');
    for (const s of [16, 28]) { F.box(S, .8, 5.4, .8, q * s, 2.8, 16.6, '#c7b27c'); } F.box(S, 13, .8, .5, q * 22, 5.9, 16.6, '#2f5d7a'); F.box(S, .25, 9, .25, q * 16.9, 5.2, 17.6, '#c9302c', 0, q * -.12); }
  // главный корпус с пилой крыши, второй цех, котельная с трубами
  F.house(84, 24, 13, 0, 62, 'plain', '#d9c4ae'); for (let q = -36; q < 42; q += 12) { F.box(S, 11.4, .5, 24, q, 14.8, 62, '#8a8f8c', 0, .26); F.box(S, .3, 2.9, 23.6, q + 5.4, 14.6, 62, '#9fb9c4'); } for (const s of [-26, 0, 26]) { F.box(X.shops, 7, 6.4, .3, s, 3.4, 49.85, '#4c6b5f'); for (let q = 0; q < 5; q++) F.box(X.shops, 6.8, .08, .36, s, 1.2 + q * 1.2, 49.85, '#3c564c'); F.box(S, 8.6, .3, 2.4, s, 7, 49, '#e0b23a'); }
  F.house(30, 15, 20, -26, 84, 'plain', '#cbb29a'); F.house(26, 13, 10, 26, 84, 'plain', '#e3d5bd'); for (const s of [2, 9]) { F.cyl(S, 1.5, 2.6, 46, s, 23, 86, '#a8604a', 12); for (const y of [36, 43]) F.cyl(S, 1.75, 1.85, 2.6, s, y, 86, '#e4ddcf', 12); const p = F.at(s, 86); for (let i = 0; i < 5; i++) puffs.push({ x: p.x, z: p.z, k: i / 5 }); }
  for (const [s, q] of [[42, 5], [42, 13]]) { F.cyl(S, 3, 3, 7, s, 3.6, 70 + q, '#dfe3e0', 16); F.cyl(S, .4, 3.05, 1, s, 7.6, 70 + q, '#b9c0bd', 16); F.hit(6, 6, s, 70 + q); }
  // эстакада с трубами и козловой кран над штабелями
  for (let s = -44; s <= 44; s += 11) F.box(S, .35, 6, .35, s, 3, 47, '#7d8488'); for (const [q, c] of [[-.4, '#c9a13b'], [0, '#8d979c'], [.4, '#a34a3c']]) F.cyl(S, .17, .17, 90, 0, 6.2, 47 + q, c, 8, 0, Math.PI / 2);
  for (const l of [20, 38]) for (const s of [34, 46]) { F.box(S, .4, 8.5, .4, s, 4.3, l, '#e0b23a'); F.hit(.8, .8, s, l); } for (const s of [34, 46]) F.box(S, .5, .6, 18.6, s, 8.7, 29, '#e0b23a'); F.box(S, 12.6, .8, .8, 40, 9.3, 27, '#e0b23a'); F.box(S, 1.6, 1, 1.4, 39, 8.4, 27, '#c9302c'); F.box(S, .06, 4.5, .06, 39, 6, 27, '#33383d');
  for (let y = 0; y < 3; y++) for (let q = 0; q < 5 - y; q++) F.cyl(S, .55, .55, 9, 40, .8 + y * .95, 27 + (q - (4 - y) / 2) * 1.12, '#a07a5c', 10, 0, Math.PI / 2); F.hit(9, 6, 40, 27);
  for (let y = 0; y < 4; y++) for (let q = 0; q < 3; q++) F.box(S, 8, .35, 1, -40, .45 + y * .42, 25 + q * 1.4, ['#8f979b', '#7d8589'][(y + q) % 2]); F.hit(8, 4.4, -40, 26.4); truck(F, -39, 34, '#c9a13b'); truck(F, -39, 38.4, '#4f7389');
  // доска почёта и клумба на площади
  F.box(S, 9, 2.4, .2, 0, 2, 26.2, '#8d2a22'); for (let q = -3; q <= 3; q++) F.box(S, .85, 1.2, .05, q * 1.2, 1.9, 26.33, '#f3ecd6'); for (const q of [-4, 4]) F.box(S, .2, 1.4, .2, q, .8, 26.2, '#6d6f6c'); for (const q of [-9, 9]) { F.cyl(S, 1.7, 1.8, .45, q, .45, 28.4, '#8f8a80', 12); F.cyl(S, 1.5, 1.5, .2, q, .72, 28.4, '#c9503f', 12); }
  for (const [s, l] of [[-14, 27], [14, 27], [-32, 20], [31, 44]]) { const p = F.at(s, l); green.push([p.x, p.z, .8, 0]); } void r;
  const m = new T.MeshLambertMaterial({ color: '#d9d8d2', transparent: true, opacity: .4, depthWrite: false }); puffs = puffs.map(p => { const q = new T.Mesh(new T.IcosahedronGeometry(1, 1), m); X.scene.add(q); return Object.assign(p, { m: q }); });
}

/* ---------- Автовокзал: четыре платформы ---------- */
function terminal(P) {
  const F = frame(P), S = X.solid, G = X.ground, W = '#dfe3e0', A = '#2f6b57'; pave(P);
  const t = tex(512, 128, c => { for (let i = 0; i < 4; i++) { c.fillStyle = '#1766c2'; c.fillRect(i * 128, 0, 128, 128); c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.strokeRect(i * 128 + 8, 8, 112, 112); c.fillStyle = '#ffffff'; c.font = 'bold 96px "PT Sans Narrow",Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i + 1, i * 128 + 64, 70); } }), N = new Batch();
  for (let i = 0; i < 4; i++) { const l = 22 + i * 8; F.box(G, 28, .2, 3, 0, .32, l, '#b5b2a7'); F.box(G, 28, .02, .3, 0, .43, l - 1.3, '#e6b422'); for (const q of [-14, 14]) F.cyl(G, 1.5, 1.5, .2, q, .32, l, '#b5b2a7', 16);
    for (let s = -10; s <= 10; s += 5) { F.cyl(S, .08, .08, 3.2, s, 2, l + .5, '#5d6a66', 6); } F.box(S, 25, .16, 3, 0, 3.6, l + .1, A, .06); F.box(S, 25.1, .3, .12, 0, 3.6, l - 1.4, W); for (const s of [-6, 6]) { F.box(S, 3.4, .1, .5, s, .85, l + .7, '#a5764a'); F.box(S, 3.4, .5, .08, s, 1.2, l + .95, '#a5764a'); } F.box(S, 1.5, 1.7, .1, 0, 1.6, l + .8, '#f1ede2'); F.hit(22, .5, 0, l + .6);
    for (const s of [-13, 13]) { F.cyl(S, .07, .07, 3.8, s, 2.2, l, '#7d8488', 6); for (const k of [1, -1]) { const p = F.at(s + k * .09, l); N.quad(p.x, 3.6, p.z, F.o.d.dx * k, F.o.d.dz * k, 1.3, 1.3, [i / 4, 0, (i + 1) / 4, 1]); } }
    for (let s = -12; s < 12; s += 3) for (const q of [-1.75, 1.75]) line(F, 1.8, .13, s, l - 4 + q); }
  X.scene.add(N.mesh(new T.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .35 })));
  F.box(S, 17, .9, .5, 0, 5.4, 11.4, A); for (const s of [-8, 8]) { F.box(S, .5, 5.4, .5, s, 2.7, 11.4, W); F.hit(.6, .6, s, 11.4); } F.sign(16, 0, 7, 11.2, 15); // стела у улицы
}

/* ---------- АЗС: колонки, зарядка, СТО ---------- */
function station(P, k) {
  const F = frame(P), S = X.solid, G = X.ground, acc = ['#c9382c', '#2f6f9e', '#2e8a55'][k % 3], W = '#f1f1ec'; pave(P);
  F.box(S, 22, .7, 13, -1, 5.5, 21, W); F.box(S, 22.2, .3, 13.2, -1, 5.35, 21, acc); for (const s of [-9, 7]) for (const l of [16.6, 25.4]) { F.box(S, .45, 5.2, .45, s, 2.7, l, '#e8e8e2'); F.hit(.6, .6, s, l); }
  for (const l of [16.6, 25.4]) { F.box(G, 13, .18, 1.5, -1, .33, l, '#b9b6aa'); for (const s of [-4.5, 2.5]) { F.box(S, 1, 1.8, .65, s, 1.3, l, acc); F.box(S, 1.02, .55, .68, s, 1.75, l, '#e9ecec'); F.box(S, .6, .3, .7, s, 1.8, l, '#22343d'); F.box(S, .12, .5, .12, s + .6, 1.3, l, '#1b1c1d'); F.hit(1.1, .8, s, l); } }
  for (const s of [-9, -1, 7]) F.box(S, 1.4, .06, .5, s, 5.17, 21, '#fff6da');
  // стела с ценами
  const TL = X.slip(P, 13.5) ? 12.7 : 11.6; F.box(S, 2.6, 6.4, .5, 13.5, 3.3, TL, acc); for (let i = 0; i < 4; i++) { F.box(S, 2.2, .75, .56, 13.5, 4.1 - i * .95, TL, '#14181b'); F.box(S, 1.1, .34, .6, 13.9, 4.1 - i * .95, TL, '#ffd23a'); } F.sign(15, 13.5, 5.7, TL - .3, 2.5); F.hit(2.8, .8, 13.5, TL);
  // СТО: два бокса, рядом магазин
  F.box(G, 48, .12, 5, 0, .19, 40.4, '#85847d'); F.house(22, 11, 6, -11, 48, 'plain', '#dfe3e0'); F.sign(14, -11, 6.9, 42.2, 13); for (const s of [-16.5, -7.5]) { F.box(X.shops, 5.6, 4.6, .3, s, 2.5, 42.35, '#22282c'); F.box(X.shops, 5.6, 1, .36, s, 4.4, 42.3, '#8d979c'); for (const q of [-3, 3]) F.box(X.shops, .4, 4.8, .4, s + q, 2.5, 42.3, '#e0b23a'); F.box(S, 3.6, .25, .5, s, .5, 41.6, '#c9302c'); }
  for (let q = 0; q < 3; q++) for (let y = 0; y < 3 - q % 2; y++) F.cyl(S, .5, .5, .32, -22.8 + q * 1.1 - 1, .42 + y * .33, 42.8, '#1d1e1f', 12); F.house(15, 9, 4.4, 14, 47, 'plain', '#f1dfc4'); F.box(S, 15.3, .7, .3, 14, 4.2, 42.3, acc); F.sign(17, 14, 5.4, 42.2, 8); F.box(S, 9, 2, .16, 13, 1.7, 42.4, '#2e4551'); F.box(S, 1.5, 2.4, .2, 19, 1.4, 42.4, '#3b2f28');
  for (const q of [-1.75, 1.75]) for (let s = -14; s < 14; s += 3) line(F, 1.8, .13, s, 33 + q); for (let s = -11; s <= 11; s += 5.5) line(F, .5, 1.6, s, 33, '#6fd08a');
  masts[P.id] = { F, s: 0, y: 4.7 };
}
const MY = 5;
/* Зарядные мачты есть только в новых эпохах: балка над полосой, каретка и пантограф, который опускается на крышу */
function chargers(G) {
  const g = new T.Group(), b = new Batch(), em = new Batch(); for (const id in masts) { const F = masts[id].F; for (const s of [-11, 11]) { F.box(b, .5, MY + .5, .5, s, MY / 2 + .2, 36.9, '#f3f4f6'); F.box(b, .35, .35, 4.4, s, MY + .55, 34.9, '#f3f4f6'); } F.box(b, 22.6, .3, .5, 0, MY + .55, 33, '#3a434a'); F.box(b, 1.8, 2.1, .9, 15.5, 1.3, 37.2, '#2e8a55'); F.box(em, 1, .5, .05, 15.5, 1.7, 36.72, '#6dff9c'); for (const s of [-11, 11]) F.box(em, .06, 2.4, .1, s, 2.2, 36.62, '#6dff9c'); }
  g.add(b.mesh(X.mats.solid, true)); g.add(em.mesh(X.mats.neon)); G.add(g);
  for (const id in masts) { const F = masts[id].F, M = new T.Group(), tr = new Batch(), p = F.at(0, 33); tr.box(1.7, .3, 1.1, 0, 0, 0, '#2e8a55'); const base = tr.mesh(X.mats.solid, true), hb = new Batch(); hb.box(.1, .1, 1.5, -.5, 0, 0, '#d2691e'); hb.box(.1, .1, 1.5, .5, 0, 0, '#d2691e'); hb.box(1.1, .06, .1, 0, .07, 0, '#22272b'); const head = hb.mesh(X.mats.solid, true), arms = [0, 1, 2, 3].map(() => { const m = new T.Mesh(new T.BoxGeometry(.07, 1, .07), new T.MeshLambertMaterial({ color: '#d2691e' })); M.add(m); return m; }); M.add(base, head); M.rotation.y = F.ry; M.position.set(p.x, MY + .25, p.z); G.add(M); (masts[id].sets = masts[id].sets || []).push({ G, M, head, arms }); }
}
/* k 0..1 — насколько опущен пантограф, s — где на полосе контакты автобуса, y — высота крыши */
function panto(id, k, s = 0, y = 3) {
  const m = masts[id]; if (!m || !m.sets) return; const H = lerp(.35, MY + .25 - y, k); for (const q of m.sets) { if (!q.G.visible) continue; const p = m.F.at(clamp(s, -10, 10), 33); q.M.position.set(p.x, MY + .25, p.z); q.head.position.y = -H; const h2 = H / 2, w = Math.sqrt(Math.max(.02, 1 - Math.min(.98, h2 * h2 / 1.7))) * .55; q.arms.forEach((a, i) => { const up = i < 2, sx = i % 2 ? 1 : -1, len = Math.hypot(w, h2); a.scale.y = len; a.position.set(sx * w / 2, up ? -h2 / 2 : -h2 * 1.5, i % 2 ? .3 : -.3); a.rotation.z = (up ? 1 : -1) * sx * Math.atan2(w, h2); }); }
}
/* Шланг от колонки к баку */
function fuelHose(on, id, bus) {
  if (!on) { if (hose) { hose.parent.remove(hose); hose.geometry.dispose(); hose = null; } return; } if (hose) return; const F = masts[id].F, a = F.at(-3.9, 25.0), b = bus.root.localToWorld(new T.Vector3(-bus.w / 2 - .02, 1, bus.zR + 1.6)), q = [2.5, -4.5].map(s => F.at(s + .6, 25)).sort((p, r) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(r.x - b.x, r.z - b.z))[0]; void a;
  const c = new T.CatmullRomCurve3([new T.Vector3(q.x, 1.5, q.z), new T.Vector3(lerp(q.x, b.x, .4), .45, lerp(q.z, b.z, .4)), new T.Vector3(lerp(q.x, b.x, .85), .7, lerp(q.z, b.z, .85)), b]); hose = new T.Mesh(new T.TubeGeometry(c, 20, .045, 6), new T.MeshLambertMaterial({ color: '#17191b' })); X.scene.add(hose);
}
function update(dt) { for (const p of puffs) { p.k = (p.k + dt * .07) % 1; const k = p.k; p.m.position.set(p.x + k * 16, 47 + k * 16, p.z - k * 7); p.m.scale.setScalar((1 + k * 5) * Math.min(1, (1 - k) * 4)); } }
window.YARDS = {
  build(x) { X = x; const green = []; let y = 0, a = 0; for (const id in CFG.PADS) { const P = CFG.PADS[id]; if (P.kind === 'yard') yard(P, y++, green); else if (P.kind === 'plant') plant(P, green); else if (P.kind === 'term') terminal(P); else station(P, a++); } return green; },
  chargers, panto, hose: fuelHose, update, masts, door: id => masts[id].F.at(-7.5, 41.5)
};
})();
