/* Вокзал Светлогорска: здание с часами, площадь, четыре пути, мост над ними.
   На крайних путях всегда стоит поезд своей эпохи, каждый раз другой. Строится вместо платформы «5-й километр» с 2000 года. */
(function () {
'use strict';
const T = THREE, { Batch, tex, fitText } = KIT;
const CX = 905, R = 261.5, X0 = 846, X1 = 964, SIDE = 10.9, TOP = 1.58, BZ = 217, MX = 941;
/* Кто может стоять у платформы в каждую эпоху */
const STAND = {
  y2000: [['er2', 'green75'], ['er2t', 'blue94'], ['er2t', 'green94'], ['ed4m', 'redgrey'], ['ed4m', 'exp08'], ['et2m', 'et2mGreen'], ['er200', 'er200'], ['er200', 'er200b']],
  y2010: [['er2t', 'rzd'], ['ed4m', 'rzd'], ['ed4m', 'reks'], ['ed4m', 'reksRed'], ['ed4m', 'exp08'], ['et2m', 'rzd'], ['es2g', 'lasto'], ['ed4ma', 'aeroRed'], ['sapsan', 'sapsan']],
  y2020: [['ivolga', 'oriole'], ['ivolga', 'orioleRed'], ['ivolga', 'mgt'], ['es2g', 'lasto'], ['es2g', 'rzd'], ['es2g', 'mgt'], ['ep2d', 'rzd'], ['ep2d', 'ep2dBlue'], ['ep2d', 'mgt'], ['ed4m', 'rzd'], ['ed4m', 'mgt'], ['sapsan', 'sapsan'], ['strizh', 'strizh'], ['esh2', 'aero'], ['esh2', 'aeroWhite']]
};
/* Полы, по которым ходит персонаж: прямоугольник, высота на двух концах, ось подъёма. Стены: где не пройти */
const NEW = { st: 1 }, FLOOR = [], WALL = [], floor = (x0, x1, z0, z1, y0, y1 = y0, ax = 'x', o = {}) => FLOOR.push(Object.assign({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0: x0 > x1 && ax === 'x' || z0 > z1 && ax === 'z' ? y1 : y0, y1: x0 > x1 && ax === 'x' || z0 > z1 && ax === 'z' ? y0 : y1, ax, solid: true }, o)), wall = (x0, x1, z0, z1, y0, y1, o = {}) => WALL.push(Object.assign({ x0, x1, z0, z1, y0, y1 }, o));
const ROWS = ['СВЕТЛОГОРСК', 'ПУТЬ 1', 'ПУТЬ 2', 'ПУТЬ 3', 'ПУТЬ 4', 'ВОКЗАЛ', 'ВЫХОД В ГОРОД', 'К ПОЕЗДАМ'], uv = i => [0, 1 - (i + 1) / 8, 1, 1 - i / 8];
let hands = [], era = null, trains = [], folk = [], recent = [], far = 0, scene = null, dark = false, tick = 0, signMat = null;

function build(o) {
  const { base: G, solid: S, root, addCol, tree, lampAt, carGeo } = o, N = new Batch(), col = (x, z, w, d) => addCol(x, z, w, d, 0), pave = '#c9c5ba', stone = '#efe0bd', white = '#f6f1e4', roof = '#4c6b5f';
  const sign = (i, x, y, z, nz, w) => { S.box(w + .16, w / 8 + .16, .1, x, y, z, '#23303a'); N.quad(x, y, z + nz * .07, 0, nz, w, w / 8, uv(i)); };
  // площадь
  G.box(150, .1, 62, CX, .2, 196, pave); for (let k = -6; k <= 6; k++) G.box(.3, .02, 40, CX + k * 11, .262, 186, '#aca798'); G.box(12, .02, 44, CX, .264, 186, '#ddd6c2');
  S.cyl(6, 6.4, .8, CX - 30, .6, 186, '#d9d3c4', 28); S.cyl(5.5, 5.5, .1, CX - 30, .98, 186, '#5fa3b8', 28); S.cyl(.25, .7, 2.6, CX - 30, 2.2, 186, '#d9d3c4', 8); S.cyl(1.7, .5, .4, CX - 30, 3.4, 186, '#d9d3c4', 14); addCol(CX - 30, 186, 11.4, 11.4, 0);
  for (const [x, z] of [[CX + 30, 186], [CX - 56, 186], [CX + 56, 186]]) { G.box(16, .12, 10, x, .26, z, '#7fae5c'); for (let k = 0; k < 12; k++) S.box(1, .4, 1, x - 6 + (k % 6) * 2.4, .45, z + (k < 6 ? -2.6 : 2.6), ['#d9503f', '#e6b422', '#b0558a'][k % 3]); tree(x - 5, z, 1.1, 0, .2); tree(x + 5, z, 1, 0, .2); }
  for (const x of [-46, -16, 14, 44]) for (const z of [178, 194]) { S.box(2.4, .1, .6, CX + x, .75, z, '#8a6038'); S.box(2.4, .5, .08, CX + x, 1.05, z + .3, '#8a6038'); for (const e of [-1, 1]) S.box(.1, .5, .5, CX + x + e, .45, z, '#3b4146'); }
  for (const x of [-66, -44, -22, 22, 44, 66]) lampAt({ x: CX + x, z: 176, d: { rx: 0, rz: -1 } }, .12);
  { const K = ['granta', 'priora', 'volga2', 'kalina', 'desyatka'], C = ['#f1c21b', '#c9ced1', '#f1c21b', '#7a2430', '#2f5577']; G.box(44, .04, 12, CX + 47, .262, 170, '#5c5f60'); for (let k = 0; k < 5; k++) { const x = CX + 30 + k * 7.4, g = carGeo(K[k]), M = new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(x, .28, 171); S.add(g.p, C[k], M); S.add(g.d, '', M); S.add(g.g, '', M); col(x, 171, 4.5, 1.8); } }
  // здание: средний зал с башней, два крыла
  const block = (x, w, h, d) => { S.box(w, h, d, x, h / 2 + .2, BZ, stone); S.box(w + .8, 1, d + .8, x, .7, BZ, '#a59f92'); S.box(w + 1, .7, d + 1, x, h + .4, BZ, white); S.box(w - 1, 2.4, d - 2, x, h + 1.8, BZ, roof); S.box(w - 5, 1.2, d - 7, x, h + 3.4, BZ, roof); col(x, BZ, w, d); };
  block(CX, 32, 13, 19); for (const q of [-1, 1]) { block(CX + q * 29, 26, 8.4, 15); block(CX + q * 46, 9, 10.4, 17); }
  for (const nz of [-1, 1]) { const z = BZ + nz * 9.5; for (let k = -2; k <= 2; k++) { const x = CX + k * 5.6; S.box(3.4, 7.4, .2, x, 4.6, z + nz * .06, white); S.box(2.7, 6.6, .2, x, 4.3, z + nz * .12, '#35566a'); S.cyl(1.35, 1.35, .22, x, 7.6, z + nz * .13, '#35566a', 18, Math.PI / 2); for (const y of [2.6, 4.6, 6.6]) S.box(2.7, .12, .26, x, y, z + nz * .13, white); S.box(.12, 6.6, .26, x, 4.3, z + nz * .13, white); }
    for (let k = -3; k <= 2; k++) { const x = CX + (k + .5) * 5.6; S.cyl(.42, .5, 11, x, 5.9, z + nz * 1, white, 12); S.box(1.3, .5, 1.3, x, 11.6, z + nz * 1, white); } S.box(31, .8, 2.4, CX, 12.2, z + nz * .9, white); S.box(20, .2, 4, CX, 3.7, z + nz * 2.6, '#3f6a86');
    for (const x of [-2.2, 0, 2.2]) S.box(1.8, 2.7, .1, CX + x, 1.6, z + nz * .3, '#5a4030'); sign(0, CX, 13.6, z + nz * .8, nz, 17); sign(nz < 0 ? 5 : 6, CX, 4.5, z + nz * 4.5, nz, 6.4);
    for (const q of [-1, 1]) for (let k = 0; k < 6; k++) { const x = CX + q * (18.6 + k * 4.2); S.box(2.4, 4.6, .12, x, 4.1, BZ + nz * 7.55, white); S.box(1.8, 4, .14, x, 4.1, BZ + nz * 7.6, '#35566a'); S.box(1.8, .1, .2, x, 4.6, BZ + nz * 7.62, white); } for (const q of [-1, 1]) { S.box(3, 5, .12, CX + q * 46, 5, BZ + nz * 8.55, white); S.box(2.3, 4.3, .14, CX + q * 46, 5, BZ + nz * 8.6, '#35566a'); } }
  // башня с часами: стрелки живые
  S.box(8, 12, 8, CX, 20.5, BZ, stone); S.box(9, .8, 9, CX, 26.7, BZ, white); S.box(9, .5, 9, CX, 17.2, BZ, white); S.at(new T.ConeGeometry(6, 8, 4), roof, CX, 31, BZ, 0, Math.PI / 4); S.cyl(.08, .16, 5, CX, 37, BZ, '#d9b64a', 6); S.ball(.4, CX, 39.4, BZ, '#d9b64a', 1);
  const hm = new T.MeshBasicMaterial({ color: '#1b2024' }), face = new T.Group(); for (const [nx, nz] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) { const a = Math.atan2(nx, nz), g = new T.Group(); g.position.set(CX + nx * 4.06, 22.4, BZ + nz * 4.06); g.rotation.y = a; const b = new Batch(); b.cyl(2.9, 2.9, .12, 0, 0, 0, '#b8923a', 32, Math.PI / 2); b.cyl(2.65, 2.65, .16, 0, 0, 0, '#fbf8ee', 32, Math.PI / 2); for (let k = 0; k < 12; k++) { const q = k / 12 * 6.283; b.box(.12, k % 3 ? .3 : .55, .04, Math.sin(q) * 2.2, Math.cos(q) * 2.2, .1, '#1b2024', 0, 0, -q); } g.add(b.mesh(new T.MeshLambertMaterial({ vertexColors: true, emissive: '#fff3d0', emissiveIntensity: .25 }))); const H = new T.Mesh(new T.BoxGeometry(.22, 1.5, .04).translate(0, .6, .13), hm), M = new T.Mesh(new T.BoxGeometry(.14, 2.2, .04).translate(0, .9, .17), hm); g.add(H, M); hands.push([H, M]); face.add(g); } root.add(face);
  floor(CX - 75, CX + 75, 165, 243.5, .25, .25, 'x', NEW); floor(CX - 3, CX + 3, 283, 367, .25, .25, 'x', NEW);
  // перрон за вокзалом
  G.box(150, .1, 18, CX, .2, 234.5, pave);
  // платформы: 1 и 4 крайние, 2 и 3 островные
  const P = [[-15.2, 4.8, -1], [-6.7, 4.4, 0], [6.7, 4.4, 0], [15.2, 4.8, 1]];
  P.forEach(([dz, w, out], i) => { const z = R + dz, len = X1 - X0; G.box(len, TOP - .05, w, CX, TOP / 2 + .025, z, '#b3afa3'); for (const e of out ? [-out] : [-1, 1]) { G.box(len, .02, .3, CX, TOP + .012, z + e * (w / 2 - .55), '#e6b422'); G.box(len, .1, .16, CX, TOP - .04, z + e * (w / 2 - .02), '#d9d5c9'); } floor(X0, X1, z - w / 2, z + w / 2, TOP, TOP, 'x', NEW);
    S.box(64, .18, w - .2, CX - 14, 5.5, z, roof); S.box(64, .34, .14, CX - 14, 5.45, z - w / 2 + .1, white); S.box(64, .34, .14, CX - 14, 5.45, z + w / 2 - .1, white); for (let k = 0; k < 9; k++) { S.cyl(.11, .14, 3.9, CX - 45 + k * 7.75, 3.5, z, '#3f5d52', 8); S.box(.12, .12, w - .6, CX - 45 + k * 7.75, 5.3, z, '#3f5d52'); }
    for (let k = 0; k < 7; k++) { const x = CX - 41.2 + k * 7.75; S.box(2.2, .1, .5, x, TOP + .5, z + .0, '#8a6038'); S.box(2.2, .5, .08, x, TOP + .85, z + .26, '#8a6038'); for (const e of [-.9, .9]) S.box(.08, .5, .4, x + e, TOP + .25, z, '#3b4146'); }
    for (const x of [-52, 28]) { S.cyl(.07, .09, 4.8, CX + x, TOP + 2.4, z, '#6f787c', 6); S.box(.2, .1, w - 1.4, CX + x, TOP + 4.8, z, '#eef2f2'); }
    for (const x of [-36, 8]) for (const nz of out ? [-out] : [-1, 1]) sign(0, CX + x, 4.55, z + nz * .1, nz, 5); const face2 = out ? [-out] : [-1, 1]; for (const nz of face2) { sign(1 + i, CX - 14, 4.6, z + nz * .1, nz, 3); }
    // лестницы: с площади, с Южной стороны и на мост
    if (out) { for (const x of [CX - 50, CX, CX + 50]) { const z0 = z + out * w / 2; for (let k = 0; k < 7; k++) G.box(4.6, .2 * (7 - k), .42, x, .1 * (7 - k) + .14, z0 + out * (.21 + k * .42), '#a19d92'); floor(x - 2.3, x + 2.3, z0, z0 + out * 3.2, TOP, .25, 'z', NEW); } const zf = z + out * (w / 2 - .12); for (let x = X0 + 1; x < X1; x += 2) { if ([-50, 0, 50].some(q => Math.abs(x - CX - q) < 3.3)) continue; S.box(.06, 1.1, .06, x, TOP + .55, zf, '#5f7f8c'); S.box(2, .07, .06, x, TOP + 1.1, zf, '#5f7f8c'); S.box(2, .05, .05, x, TOP + .55, zf, '#5f7f8c'); } let a = X0; for (const q of [-50, 0, 50, 1e3]) { const b = Math.min(X1, CX + q - 2.3); wall(a, b, zf - .1, zf + .1, TOP - .5, TOP + 1.2, NEW); a = CX + q + 2.3; if (a > X1) break; } }
    // спуск с моста
    { const H = 9.3, n = 18, dx = .76; for (let k = 0; k < n; k++) S.box(.8, .12, 2, MX - 1.6 - k * dx, H - (k + .5) * (H - TOP) / n, z, '#9aa3a8'); const L = n * dx, ang = Math.atan2(H - TOP, L); for (const e of [-1.02, 1.02]) { S.box(Math.hypot(L, H - TOP), .5, .08, MX - 1.2 - L / 2, (H + TOP) / 2 + .55, z + e, '#4f7f9c', 0, 0, ang); } floor(MX - 1.2 - L, MX - 1.2, z - 1, z + 1, TOP, H, 'x', { solid: false, st: 1 }); for (const e of [-1.02, 1.02]) WALL.push({ x0: MX - 1.2 - L + 1.6, x1: MX - 1.2, z0: z + e - .05, z1: z + e + .05, slope: [MX - 1.2 - L, MX - 1.2, TOP, H], st: 1 }); for (const e of [-1.1, 1.1]) S.cyl(.18, .22, H - TOP, MX + e, (H + TOP) / 2, z, '#6f7f8c', 8); for (const [x, y] of [[MX - 6, 6.2]]) S.cyl(.14, .16, y - TOP, x, (y + TOP) / 2 - .2, z, '#6f7f8c', 8); } });
  // мост
  { const a = R - 16.4, b = R + 16.4, H = 9.3; S.box(2.8, .22, b - a, MX, H - .11, (a + b) / 2, '#9aa3a8'); floor(MX - 1.4, MX + 1.4, a, b, H, H, 'x', { solid: false, st: 1 }); S.box(.1, 1.2, b - a, MX + 1.36, H + .6, R, '#4f7f9c'); for (const z of [a, b]) S.box(2.8, 1.2, .1, MX, H + .6, z, '#4f7f9c'); let q = a + .1; for (const [dz] of P.concat([[99]])) { const z1 = dz === 99 ? b : R + dz - 1; if (z1 - q > .2) { S.box(.1, 1.2, z1 - q, MX - 1.36, H + .6, (q + z1) / 2, '#4f7f9c'); wall(MX - 1.45, MX - 1.3, q, z1, H - .4, H + 1.3, NEW); } q = R + dz + 1; } wall(MX + 1.3, MX + 1.45, a, b, H - .4, H + 1.3, NEW); wall(MX - 1.4, MX + 1.4, a - .1, a + .1, H - .4, H + 1.3, NEW); wall(MX - 1.4, MX + 1.4, b - .1, b + .1, H - .4, H + 1.3, NEW);
    S.box(3.6, .16, b - a + .6, MX, H + 3.1, R, roof); for (let z = a + .2; z <= b; z += 5.4) for (const e of [-1.36, 1.36]) S.cyl(.06, .06, 3, MX + e, H + 1.55, z, '#3f5d52', 6); }
  // тупиковые пути со съездами на главные, упоры, провод
  for (const w of [-1, 1]) { const zc = x => { const t = KIT.clamp((x - 775) / 42, 0, 1); return R + w * (2.6 + (SIDE - 2.6) * t * t * (3 - 2 * t)); };
    for (let x = 775; x < 974; x += 3) { const a = zc(x), b = zc(x + 3), m = (a + b) / 2, h = -Math.atan2(b - a, 3), l = Math.hypot(3, b - a); G.box(l + .1, .12, 3.6, x + 1.5, .26, m, '#8b857a', 0, h); for (const k of [.7, 1.45, 2.2, 2.95]) G.box(.26, .06, 2.6, x + k, .335, m, '#5a4a3b', 0, h); for (const e of [-.76, .76]) S.box(l + .05, .16, .08, x + 1.5, .42, m + e, '#9aa0a3', 0, h); S.box(l, .03, .03, x + 1.5, 6.24, m, '#3a3f42', 0, h); }
    for (const e of [-.9, .9]) S.box(.3, 1.4, .3, 974.6, 1, R + w * SIDE + e, '#59636a'); S.box(.35, .5, 2.6, 974.4, 1.5, R + w * SIDE, '#d8261c'); S.box(.37, .5, .5, 974.4, 1.5, R + w * SIDE, '#ffffff'); for (let x = 820; x < 980; x += 50) { S.box(.14, .14, 6, x, 6.6, R + w * 9.6, '#8f9698'); } }
  // дорожка к Южным дворам
  G.box(6, .1, 84, CX, .2, 325, pave); sign(7, CX, 3.6, 362, 1, 5); for (const e of [-2.8, 2.8]) S.cyl(.07, .09, 3.6, CX + e, 1.9, 362, '#6f787c', 6); for (let z = 292; z < 360; z += 13) { tree(CX - 6.5, z, .9, 0, .1); tree(CX + 6.5, z + 5, .95, 0, .1); lampAt({ x: CX + 3.6, z: z + 7, d: { rx: 1, rz: 0 } }, .1); }
  const t = tex(1024, 1024, c => ROWS.forEach((s, i) => { c.fillStyle = i ? '#1f4f86' : '#20465f'; c.fillRect(0, i * 128, 1024, 128); c.strokeStyle = '#fff'; c.lineWidth = 6; c.strokeRect(9, i * 128 + 9, 1006, 110); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, s, 512, i * 128 + 68, 920, 94, 'bold $px "PT Sans Narrow",Arial'); }));
  root.add(N.mesh(signMat = new T.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .15 })));
}
/* Платформы остальных станций тоже годятся для прогулки: их добавляет rail.js */
const drop = () => { for (const q of trains) { scene.remove(q.m.root); q.m.dispose(); } trains = []; };
/* Поезд на тупиковом пути; недавние не повторяются */
function park(w) {
  const all = STAND[era]; let L = all.filter(k => !recent.includes(k.join()) && !trains.some(t => t.id === k[0])); if (!L.length) L = all; const [id, liv] = L[Math.floor(Math.random() * L.length)]; recent.push([id, liv].join()); if (recent.length > Math.floor(all.length / 2)) recent.shift();
  const s = EL_CFG.TRAINS[id], n = id === 'strizh' ? 6 : Math.max(3, Math.min(5, Math.floor(117 / (s.g.len + .62)))), d = Math.random() < .5 ? 1 : -1, q = TRAFFIC.make(id, liv, d, { cars: n, night: dark }); q.w = w; q.x = CX + d * q.len / 2; q.m.root.position.set(q.x, TRAFFIC.UP, R + w * SIDE); q.m.setBoard(Math.random() < .5 ? 'Северный' : 'Заречный'); const side = d * w > 0 ? 'R' : 'L'; q.m.setDoors(side, 1); q.doors = q.m.doorOffsets.map(o => q.x - d * o).filter(x => x > X0 + 2 && x < X1 - 2); q.name = s.name; trains.push(q); return q;
}
/* Один поезд стоит всегда, второй путь занят через раз */
function refill() { drop(); const w = Math.random() < .5 ? -1 : 1; park(w); if (Math.random() < .5) park(-w); far = 0; }
function setEra(sc, id, year, isDark, n) { scene = sc; dark = n > .5; era = STAND[id] ? id : null; const s = RAILWAY.list.find(q => q.halt && q.x === CX); s.name = era ? 'СВЕТЛОГОРСК' : '5-Й КИЛОМЕТР'; RAILWAY.halt(!era); if (signMat) signMat.emissiveIntensity = .15 + n * .7; clearFolk(); if (era) refill(); else drop(); }
const clearFolk = () => { for (const p of folk) p.dead = true; folk = []; };
const rnd = (a, b) => a + Math.random() * (b - a), SPOT = () => [rnd(CX - 19, CX + 60), rnd(172, 203)];
function stroll(p) { const [x, z] = SPOT(); setTimeout(() => { if (!p.dead) Object.assign(p, { st: 'go', tx: x, tz: z, sp: rnd(1.1, 1.7), done: stroll }); }, rnd(400, 7000)); }
/* Люди на площади гуляют, на платформах ждут, садятся в стоящий поезд и выходят из него */
function people() {
  if (!folk.length) { for (let k = 0; k < 9; k++) { const [x, z] = SPOT(), p = CITY.person({ st: 'wait', x, z, y: .26, h: rnd(0, 6), bag: Math.random() < .4 }); folk.push(p); stroll(p); }
    for (let k = 0; k < 15; k++) { const dz = [-15.6, -6.9, 6.9, 15.6][k % 4]; folk.push(CITY.person({ st: 'wait', x: rnd(X0 + 6, MX - 18), z: R + dz + rnd(-.7, .7), y: TOP, h: rnd(0, 6), bag: Math.random() < .3 })); } }
  folk = folk.filter(p => !p.dead); if ((tick -= 1) > 0 || !trains.length || folk.length > 34) return; tick = 2 + Math.floor(Math.random() * 4); const q = trains[Math.floor(Math.random() * trains.length)], x = q.doors[Math.floor(Math.random() * q.doors.length)], z = R + q.w * 12.7, on = Math.random() < .55, a = { x: CX + (Math.random() < .5 ? -1 : 1) * rnd(6, 48), z: R + q.w * 16 };
  folk.push(on ? CITY.person({ st: 'go', x: a.x, z: a.z, y: TOP, tx: x, tz: R + q.w * 15.4, sp: 1.6, bag: Math.random() < .4, done: p => Object.assign(p, { st: 'go', tx: x, tz: z, end: true }) }) : CITY.person({ st: 'go', x, z, y: TOP, tx: x, tz: R + q.w * 15.6, sp: 1.4, bag: Math.random() < .4, done: p => Object.assign(p, { st: 'go', tx: a.x, tz: R + q.w * 16, end: true }) }));
}
let sec = 0;
function update(dt, px, pz) {
  if (!era) return; const d = Math.hypot(px - CX, pz - R); for (const q of trains) q.m.root.visible = d < 640; far += dt; if (d > 560 && far > 45) refill(); // пока никто не видит, на путях стоит уже другой поезд
  if ((sec += dt) < 1) return; sec = 0; if (d < 260) people(); else if (folk.length && d > 320) clearFolk();
  const C = CITY.E.clock, n = new Date(), [h, m] = C ? C.split(':').map(Number) : [n.getHours(), n.getMinutes()]; for (const [H, M] of hands) { H.rotation.z = -(h % 12 + m / 60) / 12 * 6.283; M.rotation.z = -m / 60 * 6.283; }
}
/* Место под вокзал: чужие деревья здесь не нужны */
const keep = (x, z) => x > 828 && x < 982 && z > 164 && z < 284 || x > CX - 14 && x < CX + 14 && z > 280 && z < 368;
window.VOKZAL = { build, setEra, update, keep, refill, floor, wall, FLOOR, WALL, STAND, X: CX, get trains() { return trains; }, get on() { return !!era; } };
})();
