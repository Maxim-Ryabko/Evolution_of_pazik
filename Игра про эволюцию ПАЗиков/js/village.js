/* Деревня у просёлка: избы с наличниками, заборы, огороды, колодец, магазин, навесы на остановках.
   VILLAGE.build({ scene, mats, line, width, stops, addCol, colliders, name, from, to, keep }) — line: точки дороги [{x, z}], земля ровная, stops: [{ s, side, name }] (s — метры от начала, side: 1 — справа по ходу, −1 — слева).
   from, to — где по дороге стоят дома и столбы (метры), keep: [{ x, z, r }] — круги, которые надо оставить пустыми (разворотное кольцо).
   VILLAGE.setEra(год, ночь 0…1) и VILLAGE.update(dt, {x, z}). Ничего из этого не вызвали — деревни нет, остальной город не меняется. */
(function () {
'use strict';
const T = THREE, { Batch, tex, rng, clamp, lerp, fitText } = KIT, PI = Math.PI, G0 = .2; // G0 — высота травы
const NAMES = ['Журавлёвка'];
const WALL = ['#5f8f86', '#c9a15a', '#a8563f', '#6f8fb0', '#8a6a48', '#7b9a5c', '#9a7a52', '#b98a4a'], LOG = ['#8a6a48', '#9a7a52', '#7d6448'], SIDING = ['#e6dcc0', '#cfdde0', '#e9d9a8', '#d5e0c4'], TRIM = ['#f4f1e6', '#f4f1e6', '#e8eef2', '#dbe9f2'], SHUT = ['#3f6f9a', '#4f7f5a', '#a8452f', '#2f5f6a'];
const SLATE = ['#8b8f8c', '#7d827f', '#96958c'], METAL = ['#7c2f2a', '#2f5a44', '#5a3a2c', '#2f4a6a'], FENCE = ['#5f8f6a', '#8a7255', '#6d5b45', '#4f7389', '#9a8a6a'];
/* Одна улица со своими домами; VILLAGE держит их списком: старая улица и, если пришли streets, вторая с переулком */
function street() {
let C = null, root = null, cur = null, tier = -1, night = 0, hens = null, dog = null, birds = null, clock = 0;

/* ---------- линия дороги ---------- */
function track(P) {
  const q = [0]; for (let i = 1; i < P.length; i++) q.push(q[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z)); const L = q[q.length - 1];
  const at = (s, off = 0) => { s = clamp(s, 0, L); let i = 1; while (i < q.length - 1 && q[i] < s) i++; const a = P[i - 1], b = P[i], t = (s - q[i - 1]) / Math.max(.001, q[i] - q[i - 1]), h = Math.atan2(b.x - a.x, b.z - a.z); return { x: lerp(a.x, b.x, t) - Math.cos(h) * off, z: lerp(a.z, b.z, t) + Math.sin(h) * off, h }; };
  return { L, at };
}
/* Ближе всего к дороге: нужно, чтобы участок на повороте не вылез на неё */
const gap = (x, z) => { let d = 1e9; for (let s = 0; s <= C.L; s += 4) { const p = C.at(s); d = Math.min(d, Math.hypot(p.x - x, p.z - z)); } return d; };
/* Участок: начало координат у забора, +z смотрит на дорогу, вглубь двора −z */
function plot(s, w, off) { const p = C.at(s, w * off), ry = p.h + w * PI / 2; return local(p.x, p.z, ry); }
function local(X, Z, ry) {
  const c = Math.cos(ry), n = Math.sin(ry), M0 = new T.Matrix4().makeRotationY(ry).setPosition(X, 0, Z), m = new T.Matrix4(), r = new T.Matrix4(), e = new T.Euler();
  const put = (B, g, col, x, y, z, rx = 0, ry2 = 0, rz = 0) => B.add(g, col, m.copy(M0).multiply(r.makeRotationFromEuler(e.set(rx, ry2, rz)).setPosition(x, y, z)));
  return { ry, X, Z, put, P: (x, z) => ({ x: X + x * c + z * n, z: Z - x * n + z * c }), box: (B, w, h, d, x, y, z, col, rx, ry2, rz) => put(B, new T.BoxGeometry(w, h, d), col, x, y, z, rx, ry2, rz), cyl: (B, a, b, h, x, y, z, col, k = 6, rx, ry2, rz) => put(B, new T.CylinderGeometry(a, b, h, k), col, x, y, z, rx, ry2, rz),
    sub(x, z, a) { const q = this.P(x, z); return local(q.x, q.z, ry + a); }, hit(x, z, w, d) { const q = this.P(x, z); C.hits.push([q.x, q.z, w, d, ry]); } };
}
const prism = (w, h, d) => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); };

/* ---------- план: один на все эпохи ---------- */
function layout() {
  const r = rng(C.seed), SP = (C.spans || [[C.from, C.to]]).map(([a, b]) => { const n = C.spans ? Math.max(1, Math.floor((b - a) / 25)) : clamp(Math.floor((b - a) / 25), 4, 11); return [a, (b - a) / n, n]; }), [, step, n] = SP[0], H = [], F = C.W / 2 + 3.4; let shop = null, well = null, best = Math.floor(n / 2); /* магазин — рядом с одноимённой остановкой, но не вплотную к навесу */ { const q = C.stops.find(q => q.name === 'Магазин'); if (q) { let bd = 1e9; for (let k = 0; k < n; k++) { const d = Math.abs(C.from + step * (k + .5) - 2 - q.s); if (d > 16 && d < bd) { bd = d; best = k; } } } } const clear = (x, z, m) => C.keep.every(q => Math.hypot(q.x - x, q.z - z) > q.r + m);
  for (const [from, step, n] of SP) for (let k = 0; k < n; k++) for (const w of [1, -1]) {
    const s = from + step * (k + .5) + (w < 0 ? 4 : -2), st = C.stops.find(q => q.side === w && Math.abs(q.s - s) < (q.bay ? 34 : 12)), id = H.length, seed = Math.floor(r() * 1e6), back = plot(s, w, F + 26);
    if (!C.quiet && !shop && w > 0 && k === best) { shop = { s, w }; continue; } if (!well && w < 0 && k >= Math.floor(n / 3)) { well = { s, w }; continue; }
    if (gap(back.X, back.Z) < F + 14 || !clear(back.X, back.Z, 13) || !clear(plot(s, w, F + 8).X, plot(s, w, F + 8).Z, 13)) continue; /* внутри крутого поворота двору нет места */
    const h = { id, s, w, seed, off: F + (st ? 3.6 + (st.bay || 0) : 0), side: r() < .5 ? 1 : -1, wd: 6.6 + r() * 1.6, dp: 7.4 + r() * 1.6, set: 4.5 + r() * 3, half: Math.min(12, step / 2 - .6) }, at = plot(s, w, h.off).P(h.side * (h.half - h.wd / 2 - 1.2), -h.set - h.dp / 2); if (H.some(q => Math.hypot(q.at.x - at.x, q.at.z - at.z) < 12.5)) continue; h.at = at; if (C.quiet) { const q = rect(h); if (C.taken.some(t => cross(t, q)) || H.some(t => cross(rect(t), q))) continue; } H.push(h);
  }
  return { H, shop, well, F };
}

/* ---------- дом ---------- */
function windowAt(B, D, W, L, x, y, z, a, o, lit) { // окно с наличником: a — поворот стены
  const q = L.sub(x, z, a), t = o.trim; q.box(D, 1.34, 1.66, .07, 0, y, .02, t); q.box(D, 1.62, .13, .16, 0, y - .86, .05, t); if (!o.plain) { q.put(D, prism(1.66, .42, .1), t, 0, y + .84, .05); q.box(D, 1.7, .1, .16, 0, y + .84, .05, t); q.box(D, .3, .3, .05, 0, y + 1, .12, o.shut, 0, 0, PI / 4); for (const e of [-1, 1]) { q.box(D, .46, 1.5, .06, e * .95, y, .05, o.shut); q.box(D, .26, .5, .03, e * .95, y + .34, .09, t); q.box(D, .26, .5, .03, e * .95, y - .34, .09, t); } }
  q.put(lit ? W : B, new T.PlaneGeometry(1.02, 1.34), lit ? '#ffffff' : '#2b414c', 0, y, .065); q.box(D, .07, 1.34, .03, 0, y, .08, t); q.box(D, 1.02, .07, .03, 0, y + .28, .08, t);
}
function hut(b, L, h, tr) {
  const r = rng(h.seed), { solid: S, det: D, top: R, win: W } = b, x = h.side * (h.half - h.wd / 2 - 1.2), z = -h.set - h.dp / 2, w = h.wd, d = h.dp, H = 2.9, y0 = .7, log = r() < .45, want = r(), rf = r(), mt = Math.floor(r() * 4), c0 = log ? LOG[mt % 3] : WALL[Math.floor(r() * 8)];
  const sid = tr > 2 ? want < .5 : tr > 1 && want < .15, metal = tr > 2 ? rf < .6 : tr > 1 && rf < .25, c = sid ? SIDING[mt] : c0, rc = metal ? METAL[mt] : SLATE[mt % 3], o = { trim: TRIM[Math.floor(r() * 4)], shut: SHUT[Math.floor(r() * 4)], plain: sid }, q = L.sub(x, z, 0), top = y0 + H, rise = 2.5 + r() * .5;
  q.box(S, w + .2, y0, d + .2, 0, y0 / 2, 0, sid ? '#8f8a80' : '#9a9488'); q.box(S, w, H, d, 0, y0 + H / 2, 0, c); q.put(S, prism(w, rise, d), c, 0, top, 0);
  for (let k = 1; k < (sid ? 9 : 7); k++) { const y = y0 + k * H / (sid ? 9 : 7); q.box(D, w + .05, .05, d + .05, 0, y, 0, sid ? '#b9b39e' : log ? '#5d4630' : shade(c, .78)); }
  for (const e of [-1, 1]) for (const g of [-1, 1]) q.box(D, .26, H, .26, e * w / 2, y0 + H / 2, g * d / 2, log && !sid ? shade(c, .85) : o.trim);
  { const a = Math.atan2(rise, w / 2), l = Math.hypot(rise, w / 2) + .55; for (const e of [-1, 1]) { q.box(R, l, .12, d + 1, e * (w / 4 + .19 * Math.cos(a)), top + rise / 2 - .19 * Math.sin(a) + .06, 0, rc, 0, 0, -e * a); for (const g of [-1, 1]) q.box(D, l, .26, .08, e * (w / 4 + .19 * Math.cos(a)), top + rise / 2 - .19 * Math.sin(a) - .05, g * (d / 2 + .5), o.trim, 0, 0, -e * a); } q.box(R, .34, .1, d + 1, 0, top + rise + .12, 0, shade(rc, .8)); }
  q.box(S, .7, 1.7, .7, w * .18, top + rise * .8, -d * .15, '#9a5a45'); q.box(R, .84, .12, .84, w * .18, top + rise * .8 + .9, -d * .15, '#7d4a3a');
  const on = () => r() < .5; for (const e of w > 7.4 ? [-2.35, 0, 2.35] : [-1.65, 1.65]) windowAt(S, D, W, q, e, y0 + 1.5, d / 2, 0, o, on()); for (const e of [-1, 1]) for (const g of [-.24, .24]) if (e !== -h.side || g > 0) windowAt(S, D, W, q, e * w / 2, y0 + 1.5, g * d, e * PI / 2, o, on());
  { const v = q.sub(0, d / 2, 0); v.box(D, .9, .9, .07, 0, top + rise * .36, .02, o.trim); v.put(S, new T.PlaneGeometry(.62, .62), '#2b414c', 0, top + rise * .36, .07); }
  // сени с крыльцом сбоку
  { const e = -h.side, X = e * (w / 2 + 1.2), c2 = sid ? c : shade(c, .9); q.box(S, 2.4, 2.5, 3.2, X, y0 + 1.25, -d * .2, c2); q.box(R, 2.9, .12, 3.7, X + e * .1, y0 + 2.68, -d * .2, rc, 0, 0, -e * .18); q.box(D, .95, 2, .08, X, y0 + 1.05, -d * .2 + 1.63, '#6a4a34'); q.box(S, 1.7, y0, 1.1, X, y0 / 2, -d * .2 + 2.1, '#8a7255'); q.box(S, 1.5, y0 / 2, .5, X, y0 / 4, -d * .2 + 2.9, '#7d6448'); for (const g of [-.75, .75]) q.box(D, .1, 2.2, .1, X + g, y0 + 1.1, -d * .2 + 2.6, o.trim); q.box(R, 1.9, .1, 1.3, X, y0 + 2.25, -d * .2 + 2.1, rc, .2); L.hit(x + X, z - d * .2, 2.4, 3.2); }
  L.hit(x, z, w, d);
  // антенна на шесте, позже тарелка
  if (tr < 3 || r() < .3) { q.cyl(D, .035, .035, 3.4, -w * .25, top + rise + .9, -d * .3, '#7d8488', 4); for (let k = 0; k < 4; k++) q.box(D, 1.1 - k * .2, .03, .03, -w * .25, top + rise + 2.5 - k * .18, -d * .3, '#9aa0a3'); }
  if (tr > 2 ? r() < .7 : tr > 1 && r() < .35) { q.put(D, new T.SphereGeometry(.5, 10, 4, 0, PI * 2, 0, .9), '#dfe3e4', h.side * -w * .3, top + .35, d / 2 + .25, -PI / 2 - .5, 0, 0); q.cyl(D, .03, .03, .5, h.side * -w * .3, top + .2, d / 2 + .3, '#7d8488', 4, PI / 2); }
}
/* Куст на грядке: четыре треугольника */
const bush = (() => { const g = new T.BufferGeometry(), v = [], q = .38, P = [[q, 0], [0, -q], [-q, 0], [0, q]]; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; v.push(a[0], 0, a[1], b[0], 0, b[1], 0, .55, 0); } g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; })();
const _c = new T.Color(), shade = (c, k) => '#' + _c.set(c).multiplyScalar(k).getHexString();

/* ---------- двор ---------- */
function yard(b, h, tr) {
  const L = plot(h.s, h.w, h.off), r = rng(h.seed + 7), { solid: S, det: D, ground: G, top: R } = b, E = h.half, deep = 30, fc = FENCE[Math.floor(r() * 5)], modern = tr > 2 && h.seed % 5 < 2, gx = -h.side * (E - 3.2);
  hut(b, L, h, tr);
  // забор: спереди штакетник или профлист, с боков и сзади жерди
  const run = (x0, x1) => { const w = x1 - x0, m = (x0 + x1) / 2; if (w < .6) return; if (modern) { L.box(S, w, 1.9, .06, m, G0 + 1, 0, METAL[h.seed % 4]); for (let x = x0; x <= x1; x += 2.4) L.box(D, .1, 2, .1, x, G0 + 1, -.08, '#4a4f52'); } else { for (const y of [.45, 1]) L.box(S, w, .09, .06, m, G0 + y, -.06, shade(fc, .8)); for (let x = x0 + .1; x < x1; x += .26) L.box(D, .13, 1.15 + (Math.round(x * 4) % 2) * .07, .035, x, G0 + .68, 0, fc); for (let x = x0; x <= x1 + .1; x += 2.6) L.box(S, .13, 1.3, .13, x, G0 + .65, -.12, shade(fc, .7)); } L.hit(m, 0, w, .25); };
  run(-E, gx - 1.7); run(gx + 1.7, E); for (const e of [-1, 1]) L.box(S, .2, 2.1, .2, gx + e * 1.75, G0 + 1, 0, '#6d5b45'); for (const e of [-1, 1]) { const q = L.sub(gx + e * 1.7, 0, e * 1.25); if (modern) q.box(S, 1.6, 1.8, .05, -e * .8, G0 + 1, 0, METAL[h.seed % 4]); else for (let k = 0; k < 6; k++) q.box(D, .2, 1.3, .04, -e * (.18 + k * .27), G0 + .75, 0, fc); }
  for (const e of [-1, 1]) { for (const y of [.5, 1]) L.box(S, .07, .09, deep, e * E, G0 + y, -deep / 2, '#7d6b50'); for (let z = 0; z >= -deep; z -= 3) L.box(S, .12, 1.25, .12, e * E, G0 + .6, z, '#6d5b45'); L.hit(e * E, -deep / 2, .25, deep); } for (const y of [.5, 1]) L.box(S, E * 2, .09, .07, 0, G0 + y, -deep, '#7d6b50'); L.hit(0, -deep, E * 2, .25);
  L.box(G, 3, .05, C.W > 9 ? 17 : 15, gx, G0 + .02, -5, '#a68e66');
  // огород: грядки, кусты картошки, капуста
  const z0 = -h.set - h.dp - 2.4, rows = Math.max(3, Math.floor((deep + z0 - 1) / 1.5)), gw = E * 2 - 7; for (let k = 0; k < rows; k++) { const z = z0 - k * 1.5, X = h.side * 2.6; L.box(G, gw, .2, .95, X, G0 + .06, z, '#6b4f38'); const g = ['#5f8a44', '#7aa04f', '#4f7a3f', '#8fb36a'][(k + h.seed) % 4], n = Math.floor(gw / 1.25); for (let i = 0; i < n; i++) L.put(D, bush, g, X - gw / 2 + .6 + i * 1.25, G0 + .14, z + (r() - .5) * .2, 0, i); }
  // сарай, баня или теплица, поленница
  { const X = -h.side * (E - 2.4), Z = -deep + 3.4, c = ['#7d6b55', '#8a7560', '#6d6050'][h.seed % 3]; L.box(S, 3.8, 2.5, 4.4, X, G0 + 1.25, Z, c); L.box(R, 4.4, .12, 5, X, G0 + 2.72, Z, tr > 2 && h.seed % 2 ? METAL[h.seed % 4] : SLATE[h.seed % 3], .12); L.box(D, 1.1, 1.9, .06, X, G0 + .98, Z + 2.24, '#4d3f30'); for (let k = -3; k <= 3; k++) L.box(D, .04, 2.4, .04, X + k * .55, G0 + 1.25, Z + 2.21, shade(c, .7)); L.hit(X, Z, 3.8, 4.4); }
  if (h.seed % 100 < 62) { const X = -h.side * (E - 2.1), Z = -deep + 11; if (tr > 1) { L.put(b.glass, new T.CylinderGeometry(1.3, 1.3, 5, 10, 1, false, 0, PI), '#dcebe4', X, G0 + .7, Z, PI / 2, PI / 2, 0); L.box(b.glass, 2.6, .7, 5, X, G0 + .35, Z, '#dcebe4'); for (let k = -2; k <= 2; k++) L.box(D, 2.66, .06, .06, X, G0 + .7, Z + k * 1.25, '#b9c2c6'); } else { L.box(b.glass, 2.6, 1.5, 5, X, G0 + .75, Z, '#dcebe4'); L.put(b.glass, prism(2.6, .8, 5), '#dcebe4', X, G0 + 1.5, Z); for (const e of [-1.3, 0, 1.3]) for (let k = -2; k <= 2; k++) L.box(D, .07, e ? 1.5 : 2.3, .07, X + e, G0 + (e ? .75 : 1.15), Z + k * 1.25, '#e8e6dc'); } L.hit(X, Z, 2.6, 5); }
  if (r() < .7) { const X = h.side * (E - .8), Z = -3; for (let y = 0; y < 4; y++) for (let k = 0; k < 5; k++) L.cyl(D, .17, .17, 1, X, G0 + .17 + y * .31, Z + k * .36, (k + y) % 2 ? '#b98a55' : '#a07648', 5, 0, 0, PI / 2); }
  L.box(D, 1.7, .08, .4, h.side * (E - 3.4), G0 + .5, 1.1, '#8a7255'); for (const e of [-.65, .65]) L.box(D, .1, .5, .34, h.side * (E - 3.4) + e, G0 + .25, 1.1, '#6d5b45'); // лавочка у забора
  // машина во дворе
  const K = tr > 2 ? ['solaris', 'crossover', 'logan', 'niva', 'uaz', 'focus'] : tr > 1 ? ['logan', 'niva', 'desyatka', 'devyatka', 'uaz'] : tr ? ['kopeyka', 'niva', 'moskvich', 'devyatka'] : ['moskvich', 'kopeyka', 'uaz'], p = r(), cr = r(), cc = r(); if (p < [.22, .36, .48, .6][tr]) { const k = K[Math.floor(cr * K.length)], g = CITY.carGeo(k); for (const [q, col] of [[g.p, ['#c9503f', '#e9e9e4', '#3f5f8c', '#7d8a86', '#d8c48a', '#5a6e4a'][Math.floor(cc * 6)]], [g.d, ''], [g.g, '']]) if (q) L.put(S, q, col, gx, G0 + .02, -5.5, 0, 0, 0); { const q = L.P(gx, -5.5); C.cars[h.id] = [q.x, q.z, g.W, g.L, L.ry]; } }
  return L;
}

/* ---------- общее: магазин, колодец, столбы, остановки ---------- */
const cellUV = Array.from({ length: 8 }, (_, i) => [0, 1 - (i + 1) / 8, 1, 1 - i / 8]);
function signs(tr) {
  return tex(512, 1024, c => { const row = (i, bg, fg, s, k = 84) => { c.fillStyle = bg; c.fillRect(0, i * 128, 512, 128); c.strokeStyle = fg; c.lineWidth = 6; c.strokeRect(7, i * 128 + 7, 498, 114); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, s, 256, i * 128 + 68, 460, k, 'bold $px "PT Sans Narrow",Arial'); };
    row(0, '#f4f4ef', '#1c1f22', C.name); row(1, ['#2f5f8a', '#8a2f2a', '#2f6f4a', '#c9382c'][tr], '#ffffff', ['СЕЛЬПО', 'ПРОДУКТЫ', 'ПРОДУКТЫ', 'МАГАЗИН «ЖУРАВЛИК»'][tr], 92); row(2, '#f2c31a', '#1c1f22', 'АВТОБУС'); row(3, '#e9e6da', '#2f3a44', 'Хлеб привозят во вторник и пятницу', 50); C.titles.slice(0, 4).forEach((s, i) => row(4 + i, '#f4f4ef', '#1c1f22', s)); });
}
function shop(b, q, tr) {
  const L = plot(q.s, q.w, C.plan.F + 2), { solid: S, det: D, ground: G, top: R, win: W, sign } = b, c = ['#d9d3c4', '#c9b79a', '#e2d3b0', '#e9e4d6'][tr]; L.box(G, 20, .08, 15, 0, G0 + .03, -5, '#9a958a');
  L.box(S, 12, 3.5, 7.5, 0, G0 + 1.9, -8, c); L.box(S, 12.3, .5, 7.8, 0, G0 + .25, -8, '#8f8a80'); L.box(R, 13, .25, 8.6, 0, G0 + 3.8, -8, tr > 2 ? '#c9382c' : '#7d827f', .05); L.hit(0, -8, 12, 7.5); L.box(S, 3, .35, 1.8, 0, G0 + .18, -3.5, '#a7a59b');
  for (const x of [-3.9, 3.9]) { L.box(D, 2.9, 1.8, .08, x, G0 + 1.9, -4.23, '#f1efe8'); L.put(W, new T.PlaneGeometry(2.6, 1.5), '#ffffff', x, G0 + 1.9, -4.17); for (const e of [-.65, 0, .65]) L.box(D, .05, 1.5, .03, x + e, G0 + 1.9, -4.15, tr ? '#f1efe8' : '#4a5a5f'); } L.box(D, 1.3, 2.2, .1, 0, G0 + 1.45, -4.22, tr > 1 ? '#d9dee0' : '#4f6a5a'); L.box(R, 3.4, .12, 1.7, 0, G0 + 2.85, -3.5, tr > 2 ? '#c9382c' : '#7d827f');
  const g = (w, h, x, y, z, i, a = 0) => { const P = new T.PlaneGeometry(w, h), U = P.attributes.uv, [u0, v0, u1, v1] = cellUV[i]; for (let k = 0; k < U.count; k++) U.setXY(k, lerp(u0, u1, U.getX(k)), lerp(v0, v1, U.getY(k))); L.put(sign, P, '#ffffff', x, y, z, 0, a); }; g(6, 1.3, 0, G0 + 4.75, -3.9, 1); L.box(S, 6.2, 1.5, .12, 0, G0 + 4.75, -3.98, '#4a4f52'); for (const e of [-2.4, 2.4]) L.box(S, .1, .5, .1, e, G0 + 4, -4, '#4a4f52'); g(1.5, .4, 1.9, G0 + 1.9, -4.19, 3);
  for (let k = 0; k < 3; k++) L.box(D, .55, .35, .8, 5.2, G0 + .2 + k * .37, -3.6, ['#8a6a3c', '#9a7a48'][k % 2]); L.box(D, 2, .1, .5, -4, G0 + .55, -3.2, '#8a7255'); for (const e of [-.8, .8]) L.box(D, .1, .5, .4, -4 + e, G0 + .27, -3.2, '#5d5040');
}
function well(b, q) {
  const L = plot(q.s, q.w, C.plan.F + 4), { solid: S, det: D, ground: G, top: R } = b; L.cyl(G, 4, 4, .06, 0, G0 + .03, 0, '#a68e66', 16); for (let k = 0; k < 4; k++) { const y = G0 + .14 + k * .25, c = k % 2 ? '#8a6a48' : '#7d5f40'; for (const e of [-.65, .65]) { L.box(S, 1.6, .2, .2, 0, y, e, c); L.box(S, .2, .2, 1.6, e, y + .05, 0, c); } }
  for (const e of [-.95, .95]) L.box(S, .16, 2.4, .16, e, G0 + 1.2, 0, '#6d5b45'); for (const e of [-1, 1]) L.box(R, 2.7, .08, 1.25, 0, G0 + 2.55, e * .48, '#7d6b50', e * .65); L.cyl(D, .12, .12, 1.9, 0, G0 + 1.5, 0, '#8a7255', 8, 0, 0, PI / 2); L.cyl(D, .18, .14, .34, .1, G0 + 1.12, .2, '#8f9aa0', 8); L.box(D, .03, .5, .03, .1, G0 + 1.4, .1, '#5d5040'); L.hit(0, 0, 1.9, 1.7);
  for (let k = 0; k < 3; k++) { L.cyl(S, .16, .16, 5 - k, 6, G0 + .18 + (k ? .3 : 0), -3 - k * .5, '#a07648', 7, 0, 0, PI / 2); }
}
function poles(b) {
  const { solid: S, det: D } = b, off = -(C.W / 2 + 1.7), N = Math.max(2, Math.round((C.to - C.from) / 32)), y = 7.1; let was = null; for (let k = 0; k <= N; k++) { const s = lerp(C.from, C.to, k / N), st = C.stops.find(q => q.side < 0 && Math.abs(q.s - s) < (q.bay ? 24 : 7)), p = C.at(s, st ? off - Math.max(4, st.bay || 0) : off); if (gap(p.x, p.z) < C.W / 2 + 1 || C.quiet && C.keep.some(q => Math.hypot(q.x - p.x, q.z - p.z) < q.r)) continue; /* на углах опор нет: длинный автобус срезает поворот */ S.cyl(.1, .15, 7.6, p.x, G0 + 3.8, p.z, '#7a6a55', 6); S.box(1.7, .12, .12, p.x, G0 + y, p.z, '#6d5b45', 0, p.h, 0); C.hits.push([p.x, p.z, .35, .35, p.h]);
    if (was) for (const e of [-.7, .7]) { const A = [was.x + Math.cos(was.h) * e, was.z - Math.sin(was.h) * e], B = [p.x + Math.cos(p.h) * e, p.z - Math.sin(p.h) * e]; for (let i = 0; i < 4; i++) { const f = t => [lerp(A[0], B[0], t), G0 + y + .12 - Math.sin(PI * t) * .7, lerp(A[1], B[1], t)], a = f(i / 4), c = f((i + 1) / 4), l = Math.hypot(c[0] - a[0], c[2] - a[2]); D.add(new T.BoxGeometry(.035, .035, Math.hypot(l, c[1] - a[1]) + .02), '#2b2d30', new T.Matrix4().makeRotationFromEuler(new T.Euler(-Math.atan2(c[1] - a[1], l), Math.atan2(c[0] - a[0], c[2] - a[2]), 0, 'YXZ')).setPosition((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2)); } } was = p; if (k % 2) { const a = p.h - PI / 2; S.box(.07, .07, 1.5, p.x + Math.sin(a + PI) * -.7, G0 + y - .5, p.z + Math.cos(a + PI) * -.7, '#6d7478', 0, a, 0); S.box(.2, .1, .46, p.x + Math.sin(a) * 1.5, G0 + y - .52, p.z + Math.cos(a) * 1.5, '#8a9094', 0, a, 0); b.win.box(.15, .04, .38, p.x + Math.sin(a) * 1.5, G0 + y - .59, p.z + Math.cos(a) * 1.5, '#ffffff', 0, a, 0); } }
}
/* Навес: через один деревянный и железный. Начало координат у края дороги, +z к дороге */
function shelter(b, st, i, tr) {
  const L = plot(st.s, st.side, C.W / 2 + 1.2 + (st.bay || 0)), { solid: S, det: D, ground: G, top: R, sign } = b, wood = i % 2 === 0, c = wood ? ['#6f8f76', '#8a7255', '#8a7255', '#9a7a52'][tr] : ['#4f7389', '#5f7f8c', '#4f7f6a', '#2f6f9e'][tr], X = -1.5, Z = -2.6, P = wood ? '#6d5b45' : '#5a666c';
  L.box(G, 11, .16, 4.6, 0, G0 + .03, -1.5, '#9a958a'); for (const x of [-1.9, 1.9]) for (const z of [-.85, .85]) L.box(S, .13, z > 0 ? 2.5 : 2.25, .13, X + x, G0 + (z > 0 ? 1.3 : 1.17), Z + z, P);
  if (wood) { for (let k = 0; k < 9; k++) L.box(S, 3.9, .2, .05, X, G0 + .35 + k * .22, Z - .88, k % 2 ? c : shade(c, .9)); for (const x of [-1.93, 1.93]) for (let k = 0; k < 5; k++) L.box(S, .05, .2, 1.7, X + x, G0 + .35 + k * .22, Z, k % 2 ? c : shade(c, .9)); } else { L.box(S, 3.9, 1.9, .05, X, G0 + 1.2, Z - .88, c); for (const x of [-1.93, 1.93]) L.box(S, .05, 1.9, 1.1, X + x, G0 + 1.2, Z - .3, c); for (let k = -6; k <= 6; k++) L.box(D, .05, 1.9, .03, X + k * .3, G0 + 1.2, Z - .84, shade(c, .8)); }
  L.box(R, 4.6, .1, 2.5, X, G0 + 2.52, Z + .1, wood ? '#8b8f8c' : shade(c, .75), -.14); L.box(S, 3.3, .09, .42, X, G0 + .6, Z - .55, '#9a7a52'); for (const x of [-1.3, 1.3]) L.box(S, .1, .5, .36, X + x, G0 + .32, Z - .55, P); L.hit(X, Z - .88, 4, .25); for (const x of [-1.93, 1.93]) L.hit(X + x, Z, .2, 1.7);
  L.cyl(S, .05, .05, 2.9, 3, G0 + 1.45, -.5, '#8a9094', 6); const g = (w, h, y, k) => { for (const e of [0, PI]) { const Q = new T.PlaneGeometry(w, h), U = Q.attributes.uv, [u0, v0, u1, v1] = cellUV[k]; for (let n = 0; n < U.count; n++) U.setXY(n, lerp(u0, u1, U.getX(n)), lerp(v0, v1, U.getY(n))); const q = L.sub(3, -.5, PI / 2 + e); q.put(sign, Q, '#ffffff', 0, y, .07); } }; g(1.1, .3, G0 + 2.75, 2); g(1.1, .3, G0 + 2.4, 4 + Math.max(0, C.titles.indexOf(st.name || C.name)) % 4); L.cyl(D, .17, .13, .5, 1.3, G0 + .36, Z + .4, '#5a666c', 8);
}
/* Жители стоят у магазина, колодца, на остановках и в огородах: простые фигуры в общей сетке */
function person(B, L, x, z, a, k, o = {}) {
  const q = L.sub(x, z, a), coat = ['#8a3f4a', '#3f5f8c', '#5a6e4a', '#6b4a35', '#b98a4a', '#4a4f5a'][k % 6], old = o.scarf, y = G0 + .1, n = o.bend ? .9 : 0; q.box(B, .17, .78, .2, -.11, y + .39, 0, '#33383f'); q.box(B, .17, .78, .2, .11, y + .39, 0, '#33383f'); if (old) q.cyl(B, .24, .34, .62, 0, y + .72, 0, shade(coat, .8), 8);
  q.box(B, .46, .6, .27, 0, y + 1.06 - n * .12, n * .22, coat, n); q.put(B, new T.IcosahedronGeometry(.15, 1), '#e2b592', 0, y + 1.53 - n * .34, n * .52); q.put(B, new T.SphereGeometry(.18, 8, 5, 0, PI * 2, 0, 1.7), old ? ['#c9503f', '#e8e4da', '#4aa0a8'][k % 3] : '#3a3f47', 0, y + 1.56 - n * .34, n * .52 - .03); for (const e of [-.29, .29]) q.box(B, .12, .58, .14, e, y + 1.02 - n * .2, n * .46 + .02, shade(coat, .9), n ? 0 : e > 0 && o.bag ? 0 : .12); if (o.bag) q.box(B, .3, .36, .14, .36, y + .56, .03, '#d8c48a'); if (o.hoe) q.cyl(B, .025, .025, 1.7, .25, y + .75, .8, '#9a7a52', 5, .7);
}

/* ---------- сборка одной эпохи ---------- */
function make(tr) {
  const b = {}; for (const k of ['solid', 'det', 'ground', 'top', 'win', 'glass', 'sign']) b[k] = new Batch(); C.hits = []; C.cars = {}; const { H, shop: sh, well: wl, F } = C.plan, yards = H.map(h => yard(b, h, tr));
  if (sh) { shop(b, sh, tr); const L = plot(sh.s, sh.w, F + 2); person(b.det, L, 1.9, -2.4, -.5, 1, { bag: 1 }); person(b.det, L, 2.8, -1.9, -2.3, 2, { scarf: 1 }); } if (wl) { well(b, wl); person(b.det, plot(wl.s, wl.w, F + 4), 1.5, .8, -2, 0, { scarf: 1 }); } poles(b); C.stops.forEach((s, i) => { shelter(b, s, i, tr); if (i !== 1) person(b.det, plot(s.s, s.side, C.W / 2 + 1.2 + (s.bay || 0)), .9, -1.5, .2, i + 3, { scarf: i % 2 === 0, bag: 1 }); });
  H.forEach((h, i) => { if (i % 5 === 1) person(b.det, yards[i], h.side * 2, -h.set - h.dp - 3.1, 1.2, i, { scarf: 1, bend: 1, hoe: 1 }); });
  for (const [s, e] of C.quiet ? [] : C.keep.length ? [[C.from + 1, 1]] : [[C.from - 11, 1], [C.to + 11, -1]]) { const L = plot(s, e, C.W / 2 + 2.2), a = e > 0 ? -PI / 2 : -PI / 2; for (const x of [-1.1, 1.1]) { const q = L.sub(0, x * .9, 0); q.cyl(b.solid, .05, .05, 2.6, 0, G0 + 1.3, 0, '#8a9094', 6); } for (const t of [0, PI]) { const q = L.sub(0, 0, a + t), P = new T.PlaneGeometry(2.9, .72), U = P.attributes.uv; for (let k = 0; k < U.count; k++) U.setY(k, lerp(.875, 1, U.getY(k))); q.put(b.sign, P, '#ffffff', 0, G0 + 2.2, .05); } }
  const g = new T.Group(), M = C.mat, add = (k, m, cast, rec) => { if (b[k].empty) return null; const q = b[k].mesh(m, cast, rec); g.add(q); return q; }; add('solid', M.solid, true, true); add('ground', M.ground, false, true); add('top', M.top, true, true); add('win', M.win, false, false); add('glass', M.glass, false, false); if (!b.sign.empty) { M.sign.map = M.sign.emissiveMap = signs(tr); M.sign.needsUpdate = true; } add('sign', M.sign, false, false); g.userData.det = add('det', M.solid, false, true);
  g.userData.tris = Object.values(b).reduce((n, q) => n + q.p.length / 9, 0); return g;
}
/* Берёзы, яблони и кусты: одна сетка на породу */
function trees() {
  const r = rng(77), crown = (B, n, R, y0, h, cols) => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = R * (1 - i / n * .65); B.ball(.62 + (1 - i / n) * .5, Math.cos(a) * q, y0 + i / n * h, Math.sin(a) * q, cols[i % cols.length], 0, [1, 1.25, 1]); } }, A = new Batch(), B = new Batch(), put = [[], []];
  A.cyl(.09, .17, 6.4, 0, 3.2, 0, '#eceae2', 6); for (let k = 0; k < 6; k++) A.box(.24 - k * .02, .1, .2, 0, .5 + k * .85, .02, '#3a3a38', 0, k, 0); crown(A, 9, 1.15, 3.6, 4.4, ['#7da84e', '#8fb85c', '#6f9a48']); B.cyl(.1, .16, 1.5, 0, .75, 0, '#6d5b45', 6); crown(B, 6, 1.05, 1.7, 1.5, ['#5f8f45', '#6f9f50', '#547f3e']);
  for (const h of C.plan.H) { const L = plot(h.s, h.w, h.off); for (let k = 0; k < 2; k++) { const p = L.P(-h.side * (1 + r() * 3), -6 - r() * 6 - k * 4); put[1].push([p.x, p.z, .8 + r() * .4]); } if (r() < .7) { const p = L.P(h.side * (h.half - .9) * (r() < .5 ? 1 : -.1), 1.9); put[0].push([p.x, p.z, .85 + r() * .4]); } for (let k = 0; k < 2; k++) { const p = L.P((r() - .5) * h.half * 2, -33 - r() * 14); if (gap(p.x, p.z) > 22) put[0].push([p.x, p.z, .9 + r() * .6]); } }
  return [A, B].map((Q, i) => { const P = put[i].filter(p => !C.stops.some(s => { const q = C.at(s.s, s.side * (C.W / 2 + 3 + (s.bay || 0))); return Math.hypot(q.x - p[0], q.z - p[1]) < 8; }) && gap(p[0], p[1]) > C.W / 2 + 2.4 && far(p[0], p[1], 39) && C.keep.every(q => Math.hypot(q.x - p[0], q.z - p[1]) > q.r + 2)), m = new T.InstancedMesh(Q.geo(), C.mat.tree, Math.max(1, P.length)), M = new T.Matrix4(); m.count = P.length; P.forEach((p, k) => { M.compose(new T.Vector3(p[0], G0 - .1, p[1]), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), r() * 6), new T.Vector3(p[2], p[2], p[2])); m.setMatrixAt(k, M); }); m.castShadow = true; m.frustumCulled = false; return m; });
}
/* Куры клюют во дворах, собака бегает вдоль забора */
function animals() {
  const B = new Batch(); B.ball(.17, 0, .27, 0, '#ffffff', 1, [1, .9, 1.35]); B.ball(.085, 0, .48, .2, '#ffffff', 1); B.box(.03, .07, .1, 0, .57, .2, '#d23a2a'); B.at(new T.ConeGeometry(.03, .09, 4), '#e2a12c', 0, .47, .31, PI / 2); B.at(new T.ConeGeometry(.13, .26, 5), '#ffffff', 0, .38, -.24, -.9); for (const e of [-.06, .06]) B.box(.02, .18, .02, e, .09, 0, '#e2a12c');
  const r = rng(12), hs = C.plan.H.filter((h, i) => i % 4 === 0).slice(0, 4); birds = []; for (const h of hs) { const L = plot(h.s, h.w, h.off); for (let k = 0; k < 5; k++) { const p = L.P(-h.side * (h.half - 6.3 + r() * 1.5), -8 - r() * 4); birds.push({ x: p.x, z: p.z, h: r() * 6, t: r() * 9, k: 0 }); } }
  hens = new T.InstancedMesh(B.geo(), C.mat.solid, Math.max(1, birds.length)); hens.count = birds.length; hens.frustumCulled = false; birds.forEach((q, i) => hens.setColorAt(i, new T.Color(['#f1efe8', '#b5713a', '#8a4f2a'][i % 3])));
  const D = new Batch(), c = '#8a6a44', l = '#d9c4a0'; D.box(.26, .28, .74, 0, .5, 0, c); D.box(.2, .1, .5, 0, .36, 0, l); D.box(.22, .24, .26, 0, .74, .44, c); D.box(.12, .11, .17, 0, .69, .63, l); D.box(.05, .05, .04, 0, .73, .72, '#22201e'); for (const e of [-.09, .09]) D.at(new T.ConeGeometry(.05, .13, 4), '#5d4630', e, .92, .4); D.box(.07, .07, .36, 0, .74, -.48, c, .8); dog = D.mesh(C.mat.solid, true, false); const legs = new T.Group(); dog.userData.legs = []; for (const x of [-.09, .09]) for (const z of [-.28, .28]) { const Q = new Batch(); Q.box(.07, .38, .07, 0, -.19, 0, c); const m = Q.mesh(C.mat.solid); m.position.set(x, .38, z); legs.add(m); dog.userData.legs.push(m); } dog.add(legs); dog.userData.t = 0;
}

function build(o) {
  if (root) dispose(); const t = track(o.line); C = Object.assign({ W: o.width || 6, name: o.name || NAMES[0], stops: (o.stops || []).slice(), col: o.addCol, scene: o.scene, hits: [], axes: o.axes || [], taken: o.taken || [], quiet: !!o.quiet, seed: o.seed || 1984, spans: o.spans }, t); const lamb = q => new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, q));
  C.from = o.from === undefined ? 15 : o.from; C.to = o.to === undefined ? C.L - 15 : o.to; C.keep = o.keep || []; C.titles = [...new Set(C.stops.map(q => q.name || C.name))];
  C.mat = { solid: o.mats.solid, ground: o.mats.ground, top: lamb({}), tree: lamb({ flatShading: true }), win: lamb({ color: '#4a5f68', emissive: '#ffc878', emissiveIntensity: 0 }), glass: lamb({ transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false }), sign: new T.MeshLambertMaterial({ emissive: '#ffffff', emissiveIntensity: .05 }) };
  C.plan = layout(); root = new T.Group(); C.scene.add(root); C.wood = trees(); animals(); root.add(...C.wood, hens, dog); tier = -1; { const m = C.at(C.L / 2); C.c = m; C.R = C.L / 2 + 45; } const h = C.plan.H[Math.min(2, C.plan.H.length - 1)]; C.dogAt = h ? [h.s - 14, h.s + 14, h.w * (C.plan.F - 1.3)] : null; dog.visible = !!h;
  setEra(o.year || 1984, o.night || 0); if (C.col) { const was = C.hits; /* дома, заборы и теплицы одни на все годы */ for (const q of was) C.col(...q); C.slots = {}; for (const h of C.plan.H) { C.col(1e6, 1e6, 2, 4, 0); const L = o.colliders; if (L) C.slots[h.id] = L[L.length - 1]; } park(); } return api;
}
function setEra(year, n = 0) {
  if (!C) return; night = n; const t = year < 1990 ? 0 : year < 2010 ? 1 : year < 2015 ? 2 : 3; C.mat.win.emissiveIntensity = n * .95; C.mat.sign.emissiveIntensity = .05 + n * .22; if (t === tier) return; tier = t;
  if (cur) { root.remove(cur); cur.children.forEach(m => m.geometry.dispose()); if (C.mat.sign.map) C.mat.sign.map.dispose(); } cur = make(t); root.add(cur); park();
}
/* Машины в каждой эпохе свои: место столкновения заранее лежит в списке города и переезжает вместе с машиной */
function park() { if (!C.slots) return; for (const id in C.slots) { const c = C.slots[id], q = C.cars[id]; if (!q) { c.x = c.z = 1e6; continue; } Object.assign(c, { x: q[0], z: q[1], w: q[2] / 2, d: q[3] / 2, c: Math.cos(q[4]), s: Math.sin(q[4]), r: Math.hypot(q[2], q[3]) / 2 }); } }
const M4 = new T.Matrix4(), Q4 = new T.Quaternion(), E3 = new T.Euler(), V3 = new T.Vector3(), ONE = new T.Vector3(1, 1, 1); let snow = '';
function update(dt, pos) {
  if (!C || !root) return; const d = Math.hypot(pos.x - C.c.x, pos.z - C.c.z) - C.R; root.visible = d < 430; if (!root.visible) return; const det = cur.userData.det; if (det) det.visible = d < 130; C.mat.solid && (hens.visible = d < 60); dog.visible = !!C.dogAt && d < 90;
  const e = C.mat.ground.emissive; if (e && e.getHexString() !== snow) { snow = e.getHexString(); C.mat.top.emissive.copy(e).multiplyScalar(.95); C.mat.tree.emissive.copy(e).multiplyScalar(.5); } /* снег ложится на крыши и деревья вместе с землёй */
  if (d > 60) return; clock += dt; if (hens.visible) { birds.forEach((q, i) => { q.t -= dt; if (q.t < 0) { q.t = 1 + Math.random() * 4; q.k = Math.random() < .6 ? 1 : 0; q.h += (Math.random() - .5) * 1.5; } const a = q.k ? Math.max(0, Math.sin(clock * 5 + i)) * .7 : 0; hens.setMatrixAt(i, M4.compose(V3.set(q.x, G0, q.z), Q4.setFromEuler(E3.set(a, q.h, 0, 'YXZ')), ONE)); }); hens.instanceMatrix.needsUpdate = true; }
  if (C.dogAt) { const u = dog.userData; u.t += dt; const [a, b, off] = C.dogAt, L = b - a, c = (u.t * 1.9) % (2 * L + 12), go = c < L || c > L + 6 && c < 2 * L + 6, s = c < L ? a + c : c < L + 6 ? b : c < 2 * L + 6 ? b - (c - L - 6) : a, p = C.at(s, off); dog.position.set(p.x, G0 + (go ? Math.abs(Math.sin(u.t * 9)) * .04 : 0), p.z); dog.rotation.y = p.h + (c < L + 6 ? 0 : PI); u.legs.forEach((m, i) => { m.rotation.x = go ? Math.sin(u.t * 9 + (i === 1 || i === 2 ? PI : 0)) * .6 : 0; }); }
}
function dispose() { if (!root) return; C.scene.remove(root); root.traverse(m => m.geometry && m.geometry.dispose()); root = cur = null; C = null; }
/* Участки прямоугольниками: чужие дворы и деревья сюда не заходят */
const rect = h => { const q = plot(h.s, h.w, h.off).P(0, -15), ry = C.at(h.s).h + h.w * PI / 2; return { x: q.x, z: q.z, c: Math.cos(ry), n: Math.sin(ry), a: h.half, b: 15 }; };
const inside = (q, x, z, m = 0) => { const X = x - q.x, Z = z - q.z; return Math.abs(X * q.c - Z * q.n) < q.a + m && Math.abs(X * q.n + Z * q.c) < q.b + m; }, cross = (p, q) => [[p, q], [q, p]].some(([a, b]) => { for (let i = -2; i <= 2; i++) for (let j = -3; j <= 3; j++) { const u = i / 2 * a.a, v = j / 3 * a.b; if (inside(b, a.x + u * a.c + v * a.n, a.z - u * a.n + v * a.c, 1)) return true; } return false; });
const far = (x, z, m) => (C.axes || []).every(L => { for (let i = 1; i < L.length; i++) { const a = L[i - 1], dx = L[i].x - a.x, dz = L[i].z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(a.x + dx * t - x, a.z + dz * t - z) < m) return false; } return true; });
const api = { build, setEra, update, dispose, get root() { return root; }, get tris() { return cur ? cur.userData.tris : 0; }, get plan() { return C && C.plan; }, get hits() { return C && C.hits; }, get at() { return C && C.at; }, get rects() { return C ? C.plan.H.map(rect) : []; } };
return api;
}
const A = street(), B = street(), all = [A, B]; let two = false;
/* streets: [{ pts: [{x, z}…] }…] — куски, которые продолжают друг друга; старую улицу не трогаем */
function chain(L) { const P = []; for (const q of L) { let p = q.pts || q; if (P.length) { const e = P[P.length - 1], d = k => Math.hypot(k.x - e.x, k.z - e.z); if (d(p[p.length - 1]) < d(p[0])) p = p.slice().reverse(); if (d(p[0]) > 15) continue; p = p.filter(k => d(k) > .5); } P.push(...p); } return P; }
function build(o) {
  const S = o.streets || [], one = S.length ? chain(S) : []; two = one.length > 1; B.dispose(); A.build({ ...o, axes: two ? [one] : [] }); if (!two) return api;
  let L = 0; const q = S[0].pts || S[0]; for (let i = 1; i < q.length; i++) L += Math.hypot(q[i].x - q[i - 1].x, q[i].z - q[i - 1].z); const e = q[q.length - 1], full = one.reduce((n, p, i) => i ? n + Math.hypot(p.x - one[i - 1].x, p.z - one[i - 1].z) : 0, 0), spans = [[35, L - 33]]; if (full - L > 60) spans.push([L + 30, full - 30]);
  B.build({ ...o, line: one, stops: [], quiet: true, seed: 2027, from: 35, to: full > L + 5 ? full - 30 : L - 33, spans, keep: [...(o.keep || []), { x: q[0].x, z: q[0].z, r: 30 }, { x: e.x, z: e.z, r: 28 }], axes: [o.line], taken: A.rects }); return api;
}
const api = window.VILLAGE = { NAMES, build, setEra(y, n) { for (const q of all) q.setEra(y, n); }, update(dt, p) { for (const q of all) q.update(dt, p); }, dispose() { for (const q of all) q.dispose(); two = false; }, get root() { return A.root; }, get tris() { return A.tris + B.tris; }, get plan() { return A.plan; }, get hits() { return A.hits; }, get at() { return A.at; }, get second() { return two ? B : null; }, get rects() { return all.flatMap(q => q.rects); } };
})();
