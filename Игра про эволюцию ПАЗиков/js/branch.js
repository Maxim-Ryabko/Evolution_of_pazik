/* Ветка от главного хода к аэропорту: однопутный съезд, тупиковая станция «Аэропорт» и переход в терминал.
   Координата поезда на ветке: до стрелки это x, после неё — метры пути по кривой. */
(function () {
'use strict';
const T = THREE, { Batch, tex, fitText, lerp } = KIT;
const R0 = 261.5, ZA = 372, H = ZA - R0, OFF = 2.6, MERGE = 125, UP = .43;
/* Ветка стоит вместе с Заречным: все x отсчитываются от его сдвига CITY.DX, его передаёт place() */
let DX, J, XE, XS, XB, UE, US, UB;
const curve = x => x <= J ? R0 : x >= XE ? ZA : R0 + H * (1 - Math.cos(Math.PI * (x - J) / (XE - J))) / 2;
/* Таблица: метры пути -> x */
let tab = []; function place(dx) { if (dx === DX) return; DX = dx; J = 293 + dx; XE = 653 + dx; XS = 722 + dx; XB = 790.5 + dx; tab = [J]; let x = J; const st = .05; let left = 1; while (x < XE) { const d = Math.hypot(st, curve(x + st) - curve(x)); left -= d; x += st; if (left <= 0) { tab.push(x); left += 1; } } UE = J + tab.length - 1; US = uOf(XS); UB = uOf(XB); }
const xAt = u => { if (u <= J) return u; if (u >= UE) return tab[tab.length - 1] + (u - UE); const i = Math.floor(u - J), f = u - J - i; return lerp(tab[i], tab[i + 1] === undefined ? tab[i] + 1 : tab[i + 1], f); }, uOf = x => UE + x - tab[tab.length - 1];
/* Ось съезда: с путей туда и обратно две нитки сходятся в одну */
const k = u => u <= J ? 1 : u >= J + MERGE ? 0 : (1 + Math.cos(Math.PI * (u - J) / MERGE)) / 2;
const raw = (u, d) => { const x = xAt(u), s = (curve(x + .5) - curve(x - .5)), n = Math.hypot(1, s), o = d * OFF * k(u); return { x: x - s / n * o, z: curve(x) + o / n }; };
/* Точка пути и курс поезда, который едет в сторону d. side — метров вправо по ходу */
function at(u, d, side = 0) { const p = raw(u, d), a = raw(u - .6, d), b = raw(u + .6, d), h = Math.atan2((b.x - a.x) * d, (b.z - a.z) * d); return { x: p.x - Math.cos(h) * side, z: p.z + Math.sin(h) * side, h }; }
place(window.CITY ? CITY.DX : 1400); // city.js грузится позже и сразу вызывает RAILWAY.stops(DX), место уточняется там
/* Ветки нет до 2014 года. В 2014 году обычная станция, в 2024 большой вокзал. */
const FROM = { y2010: 0, y2020: 1 }, cols = [[], []]; let way = null, kits = [], open = false;
function setEra(id) {
  if (!way) return; const n = FROM[id]; open = n !== undefined; way.visible = open; kits.forEach((g, i) => { g.visible = i === n; });
  for (const L of cols) for (const c of L) { const i = CITY.colliders.indexOf(c); if (i >= 0) CITY.colliders.splice(i, 1); } if (open) CITY.colliders.push(...cols[n]);
}

function build(o) {
  place(CITY.DX);
  const { mats } = o, G = new Batch(), S = new Batch(), scene = way = new T.Group(), kit = (n, f) => { const g = new T.Group(), a = new Batch(), b = new Batch(); f({ ground: a, solid: b, scene: g, addCol: (x, z, w, d) => cols[n].push({ x, z, w: w / 2, d: d / 2, c: 1, s: 0, r: Math.hypot(w, d) / 2 }) }); g.add(a.mesh(mats.solid, false, true), b.mesh(mats.solid, true, true)); o.scene.add(g); kits.push(g); };
  /* насыпь и рельсы */
  const t = tex(64, 128, c => { c.fillStyle = '#8b857a'; c.fillRect(0, 0, 64, 128); for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? '#7a7469' : '#9d978b'; c.fillRect((i * 37) % 64, (i * 53) % 128, 3, 2); } c.fillStyle = '#5a4a3b'; for (const x of [6, 38]) c.fillRect(x, 18, 13, 92); }, true);
  const ribbon = (d, u0, u1, y, f) => { const P = [], U = [], I = []; let n = 0; for (let u = u0; u < u1 + 2; u += 3) { const q = Math.min(u, u1); for (const s of [-3.1, 3.1]) { const p = at(q, d, s); P.push(p.x, y, p.z); U.push(q / 1.27, s > 0 ? 1 : 0); } if (n) { const a = n * 2; I.push(...(d > 0 ? [a - 2, a - 1, a, a - 1, a + 1, a] : [a - 2, a, a - 1, a - 1, a, a + 1])); } n++; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: t, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f })); m.receiveShadow = true; scene.add(m); };
  ribbon(1, J, UB + 1, .302, -5); ribbon(-1, J, J + MERGE + 4, .306, -6);
  const line = (d, side, u0, u1, w, h, y, col, st) => { for (let u = u0; u < u1 - .01; u += st) { const a = at(u, d, side), b = at(Math.min(u1, u + st), d, side), L = Math.hypot(b.x - a.x, b.z - a.z); S.box(w, h, L + .03, (a.x + b.x) / 2, y, (a.z + b.z) / 2, col, 0, Math.atan2(b.x - a.x, b.z - a.z)); } };
  for (const s of [-.76, .76]) { line(1, s, J, UB, .08, .16, .4, '#9aa0a3', 4); line(-1, s, J, J + MERGE, .08, .16, .4, '#9aa0a3', 4); }
  line(1, 0, J, UB, .03, .03, 6.24, '#3a3f42', 8); line(-1, 0, J, J + MERGE, .03, .03, 6.24, '#3a3f42', 8);
  /* опоры контактной сети: одна сторона, консоль над путём */
  const mast = (S, u) => { const st = u > US - 66, m = st ? 7.1 : 4.6, p = at(u, 1, m), q = at(u, 1, -.6), h = p.h; S.cyl(.12, .16, 8, p.x, 4, p.z, '#8f9698', 6); S.box(m + .6, .14, .14, (p.x + q.x) / 2, 7.2, (p.z + q.z) / 2, '#8f9698', 0, h); S.box(.05, .95, .05, at(u, 1).x, 6.72, at(u, 1).z, '#5d6a66'); }; for (let u = J + 95; u < US - 66; u += 38) mast(S, u);
  /* стрелка и сигнал перед ней */
  for (const [u, d, s] of [[J - 14, 1, 3.6], [J + MERGE + 30, -1, 3.6]]) { const p = at(u, d, s); S.cyl(.07, .09, 4.6, p.x, 2.3, p.z, '#6f787c', 6); S.box(.6, 1.5, .3, p.x, 4.6, p.z, '#17191b', 0, p.h); S.ball(.15, p.x - Math.sin(p.h) * .16, 4.95, p.z - Math.cos(p.h) * .16, '#3ddc6a'); }
  way.add(S.mesh(mats.solid, true, true)); o.scene.add(way); void G; kit(0, q => { for (let u = J + 95; u < UB; u += 38) if (u > US - 66) mast(q.solid, u); station(q); }); kit(1, grand); setEra('');
}
function station({ ground: G, solid: S, scene, addCol }) {
  const RED = '#d92a1c', GR = '#3a4146', W = '#eceff0', ROWS = [['АЭРОПОРТ ЗАРЕЧНЫЙ', '#ffffff', '#d92a1c'], ['АЭРОЭКСПРЕСС', '#d92a1c', '#ffffff'], ['ВЫХОД В ТЕРМИНАЛ', '#17212b', '#ffd23a'], ['К ПОЕЗДАМ В ГОРОД', '#17212b', '#ffffff']];
  const map = tex(1024, 512, c => ROWS.forEach(([s, bg, fg], i) => { c.fillStyle = bg; c.fillRect(0, i * 128, 1024, 128); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, s, 512, i * 128 + 68, 940, 96, 'bold $px "PT Sans Narrow",Arial'); })), N = new Batch(), sign = (i, x, y, z, nx, nz, w) => { S.box(w + .16, w / 8 + .16, .1, x, y, z, GR, 0, Math.atan2(nx, nz)); N.quad(x + nx * .07, y, z + nz * .07, nx, nz, w, w / 8, [0, 1 - (i + 1) / 4, 1, 1 - i / 4]); };
  const glass = new Batch(), y = v => v + UP;
  for (const w of [-1, 1]) { const z = ZA + w * 4; G.box(118, 1.53, 4.4, XS, .815, z + w * .1, '#b4b1a6'); G.box(118, .02, .3, XS, y(1.16), z - w * 1.7, '#e6b422'); addCol(XS, z + w * .1, 118, 4.4, 0);
    // навес волной на наклонных стойках
    S.box(92, .16, 4.4, XS + 8, y(4.6), z + w * .5, W, w * -.1); S.box(92, .34, .14, XS + 8, y(4.42), z - w * 1.68, RED);
    for (let x = XS - 34; x <= XS + 50; x += 12) { S.cyl(.1, .14, 3.6, x, y(2.9), z + w * 1.3, GR, 7, w * .12); S.box(.1, .1, 3.2, x, y(4.32), z + w * .1, GR); S.box(1.6, .06, .24, x + 6, y(4.36), z, '#fff6dc'); }
    // стеклянная стенка, скамейки, фонари на открытом конце
    for (let x = XS - 58; x < XS + 58; x += 4) { S.box(.08, 1.5, .08, x, y(1.9), z + w * 2.2, GR); glass.box(3.9, 1.25, .04, x + 2, y(1.86), z + w * 2.2, '#bfe0ea'); } S.box(118, .07, .1, XS, y(2.6), z + w * 2.2, GR);
    for (let i = -46; i <= 46; i += 13) { S.box(2.2, .1, .5, XS + i, y(1.62), z + w * 1.35, '#8a6038'); for (const e of [-.9, .9]) S.box(.08, .45, .4, XS + i + e, y(1.38), z + w * 1.35, GR); }
    for (const x of [XS - 54, XS - 44]) { S.cyl(.06, .08, 4.4, x, y(3.3), z + w * 1.8, GR, 6); S.box(.2, .1, 1.1, x, y(5.5), z + w * 1.35, W); }
    for (const i of [-30, 8, 44]) sign(0, XS + i, y(3.62), z + w * 1.25, 0, -w, 5.4); sign(2, XS + 26, y(3.7), z, -1, 0, 3.4);
    for (let i = 0; i < 6; i++) { const x = XS - 30 + (i * 29 + (w > 0 ? 13 : 0)) % 84, c = ['#7a5f49', '#4c5b6e', '#8b3b33', '#3a4f9b', '#d8d3c4', '#a58f6a'][(i + (w > 0 ? 3 : 0)) % 6], q = z + w * (.6 + i % 3 * .4); S.box(.32, .78, .22, x, y(1.55), q, '#33383d'); S.box(.42, .62, .26, x, y(2.24), q, c); S.box(.24, .26, .24, x, y(2.7), q, '#e2b48c'); S.box(.42, .62, .28, x + .55, y(1.5), q, ['#d92a1c', '#2f6f9e', '#2b2f33'][i % 3]); } }
  // упор в конце пути
  S.box(.5, .5, 2.6, XB + .3, 1.35, ZA, RED); for (const e of [-.76, .76]) { S.box(1.8, .2, .2, XB + 1, .9, ZA + e, GR, 0, 0, .7); S.box(.24, 1.2, .24, XB + .35, .9, ZA + e, GR); S.box(.1, .3, .3, XB - .02, 1.35, ZA + e, '#ffffff'); }
  // вестибюль: стеклянный зал между платформами и терминалом
  const x0 = XB + 2.6, x1 = 814 + DX, cx = (x0 + x1) / 2, w = x1 - x0; G.box(w, 1.5, 15.4, cx, .81, ZA, '#c9c6bc'); G.box(12.4, 1.53, 4.4, XB - 3.6, .815, ZA - 4.1, '#b4b1a6'); G.box(12.4, 1.53, 4.4, XB - 3.6, .815, ZA + 4.1, '#b4b1a6'); S.box(w + 1.6, .4, 17, cx, 6.9, ZA, W); S.box(w + 1.7, .36, 17.1, cx, 6.5, ZA, RED); addCol(cx, ZA, w, 15.4, 0);
  for (const e of [-1, 1]) { glass.box(w, 4.6, .06, cx, 4, ZA + e * 7.5, '#a9d3e2'); for (let x = x0; x <= x1 + .1; x += w / 6) S.box(.16, 4.9, .16, x, 4, ZA + e * 7.5, GR); S.box(w, .1, .12, cx, 3.6, ZA + e * 7.55, GR); }
  for (const z of [-7.5, -1.9, 1.9, 7.5]) S.box(.18, 4.9, .18, x0, 4, ZA + z, GR); glass.box(.06, 4.6, 3.8, x0, 4, ZA, '#a9d3e2'); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { S.box(.3, 1.05, 1.1, x0 + 4, 2.1, ZA + e * (3 + i * 1.5), '#c9d0d3'); S.box(.32, .1, 1.12, x0 + 4, 2.66, ZA + e * (3 + i * 1.5), RED); }
  S.box(.4, 1.9, 13, x0 - .5, 8.1, ZA, GR); { const s = 12; N.quad(x0 - .74, 8.1, ZA, -1, 0, s, s / 8, [0, .5, 1, .75]); } sign(1, cx, 7.9, ZA - 7.9, 0, -1, 11); sign(1, cx, 7.9, ZA + 7.9, 0, 1, 11);
  // дорожка и лестница от площади аэропорта
  G.box(5, .1, 14, cx, .3, ZA - 15, '#b8b2a4'); for (let i = 0; i < 6; i++) G.box(4.6, .26 * (6 - i), .42, cx, .13 * (6 - i), ZA - 7.9 - i * .4, '#a9a59a'); sign(3, cx, 5.7, ZA - 7.7, 0, -1, 5);
  scene.add(N.mesh(new T.MeshBasicMaterial({ map })), glass.mesh(new T.MeshLambertMaterial({ color: '#cfe8f0', transparent: true, opacity: .38, depthWrite: false })));
}
/* 2024: вокзал под стеклянным сводом, который накрывает платформы, поезд и зал до самого терминала */
function grand({ ground: G, solid: S, scene, addCol }) {
  const RED = '#d92a1c', GR = '#4a545b', W = '#f2f4f5', ST = '#d9d6cc', x0 = 660 + DX, x1 = 813 + DX, RX = 14, RY = 15.6, B = .5, SEG = 14, gl = new Batch(), lit = new Batch(), N = new Batch(), arc = i => { const a = Math.PI * i / SEG; return [B + Math.sin(a) ** .8 * RY, ZA - Math.cos(a) * RX]; };
  const ROWS = [['АЭРОПОРТ ЗАРЕЧНЫЙ', '#ffffff', '#d92a1c'], ['АЭРОЭКСПРЕСС', '#d92a1c', '#ffffff'], ['ТЕРМИНАЛ   →', '#17212b', '#ffd23a'], ['К ПОЕЗДАМ В ГОРОД', '#17212b', '#ffffff'], ['КОФЕ', '#5a3a26', '#ffffff'], ['БИЛЕТЫ', '#1f5a96', '#ffffff']], NR = 8;
  const map = tex(1024, 1024, c => { c.fillStyle = '#10161c'; c.fillRect(0, 0, 1024, 1024); c.textAlign = 'center'; c.textBaseline = 'middle'; ROWS.forEach(([s, bg, fg], i) => { c.fillStyle = bg; c.fillRect(0, i * 128, 1024, 128); c.fillStyle = fg; fitText(c, s, 512, i * 128 + 68, 940, 96, 'bold $px "PT Sans Narrow",Arial'); });
    c.font = 'bold 44px "PT Sans Narrow",Arial'; [['09:10', 'Сочи', 'посадка'], ['09:35', 'Казань', 'регистрация'], ['10:05', 'Владивосток', 'регистрация'], ['10:40', 'Калининград', 'по расписанию'], ['11:15', 'Мурманск', 'по расписанию']].forEach((r, i) => { const y = 768 + 26 + i * 50; c.fillStyle = '#ffc93a'; c.textAlign = 'left'; c.fillText(r[0], 40, y); c.fillStyle = '#ffffff'; c.fillText(r[1], 220, y); c.fillStyle = i ? '#8fd6a4' : '#ff7a5c'; c.textAlign = 'right'; c.fillText(r[2], 984, y); }); });
  const quad = (i, x, y, z, nx, nz, w, h = w / 8, n = 1) => N.quad(x + nx * .08, y, z + nz * .08, nx, nz, w, h, [0, 1 - (i + n) / NR, 1, 1 - i / NR]), sign = (i, x, y, z, nx, nz, w) => { S.box(w + .2, w / 8 + .2, .12, x, y, z, GR, 0, Math.atan2(nx, nz)); quad(i, x, y, z, nx, nz, w); };
  // свод: рёбра через 9 метров, стекло, белый гребень с лентами света
  const beam = (x, a, b, w, col) => { const dy = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dy, dz); S.box(w, .34, L + .12, x, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, col, -Math.atan2(dy, dz)); }, n = 17, step = (x1 - x0) / n;
  for (let r = 0; r <= n; r++) { const x = x0 + r * step, end = r === 0 || r === n; for (let i = 0; i < SEG; i++) beam(x, arc(i), arc(i + 1), end ? .9 : .34, end ? RED : W); for (const s of [0, SEG]) S.box(end ? 1.2 : .7, 1.6, .9, x, 1.1, arc(s)[1], ST); }
  for (let i = 0; i < SEG; i++) { const a = arc(i), b = arc(i + 1), dy = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dy, dz), top = i > 5 && i < SEG - 6, y = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, rx = -Math.atan2(dy, dz); (top ? S : gl).box(x1 - x0, top ? .2 : .05, L, (x0 + x1) / 2, y, z, top ? W : '#c4e4ee', rx); if (i) S.box(x1 - x0, .14, .14, (x0 + x1) / 2, a[0], a[1], W); }
  for (const s of [-1, 1]) { lit.box(x1 - x0 - 4, .1, .5, (x0 + x1) / 2, B + RY - .75, ZA + s * 1.5, '#fff4d8'); lit.box(x1 - x0 - 4, .1, .22, (x0 + x1) / 2, 7.6, ZA + s * (RX - 1.3), '#fff4d8'); }
  // въездной портал: стекло над поездом и большая вывеска
  for (let i = 2; i < SEG - 2; i++) { const a = arc(i), b = arc(i + 1), y = Math.min(a[0], b[0]); if (y > 9.6) gl.box(.05, y - 9.4, Math.abs(b[1] - a[1]), x0, (y + 9.4) / 2, (a[1] + b[1]) / 2, '#c4e4ee'); } S.box(.7, .5, 21, x0, 9.3, ZA, W); S.box(.4, 2.1, 15.4, x0 - .3, 10.9, ZA, GR); quad(1, x0 - .52, 10.9, ZA, -1, 0, 14.8, 1.85); quad(1, x0 - .08, 10.9, ZA, 1, 0, 14.8, 1.85);
  // широкие платформы
  for (const w of [-1, 1]) { const z = ZA + w * 7.4; G.box(XB + 2 - x0, 1.53, 11, (x0 + XB + 2) / 2, .815, z, '#cfccc2'); G.box(XB - x0, .02, .34, (x0 + XB) / 2, 1.59, ZA + w * 2.4, '#e6b422'); addCol((x0 + x1) / 2, ZA + w * 8, x1 - x0, 12.4, 0); G.box(XB - x0, .02, 1.1, (x0 + XB) / 2, 1.587, ZA + w * 5.2, '#a8a59b');
    for (let i = 0; i < 5; i++) { const x = x0 + 14 + i * 25, q = ZA + w * 9.6; S.cyl(1.5, 1.3, .8, x, 1.98, q, ST, 16); S.cyl(.14, .2, 2.4, x, 3.4, q, '#7a5a3f', 7); S.ball(1.35, x, 5.2, q, i % 2 ? '#5f9a4c' : '#4d8a45'); S.ball(.95, x + .7, 4.5, q + .3, '#6aa656'); for (const e of [-3.4, 3.4]) { S.box(2.6, .12, .6, x + e, 2.05, q, '#9a6b42'); S.box(2.6, .5, .1, x + e, 2.4, q + w * .32, '#9a6b42'); for (const d of [-1, 1]) S.box(.1, .45, .5, x + e + d, 1.8, q, GR); } }
    for (let i = 0; i < 4; i++) { const x = x0 + 26 + i * 25, q = ZA + w * 6.4; S.cyl(.12, .16, 4.4, x, 3.8, q, GR, 8); S.box(.14, .14, 3.4, x, 6, q - w * 1.4, GR); sign(i % 2 ? 2 : 0, x, 5.2, q - w * 1.2, -1, 0, 3); quad(3, x - .04, 5.2, q - w * 1.2, 1, 0, 3); lit.box(1.6, .06, .5, x, 5.86, q - w * 1.4, '#fff4d8'); }
    for (const [x, r] of [[x0 + 45, 4], [x0 + 95, 5]]) { const q = ZA + w * 11.2; S.box(6, 2.9, 2.4, x, 3.05, q, W); S.box(6.4, .25, 3.2, x, 4.6, q - w * .2, r === 4 ? '#5a3a26' : '#1f5a96'); S.box(5.2, 1.3, .1, x, 3.2, q - w * 1.22, '#2a3338'); lit.box(4.8, .9, .06, x, 3.35, q - w * 1.28, '#ffe2a8'); sign(r, x, 5.15, q - w * 1.1, 0, -w, 4.6); }
    for (let i = 0; i < 15; i++) { const x = x0 + 8 + (i * 41 + (w > 0 ? 17 : 0)) % 120, q = ZA + w * (4.6 + (i * 7 % 10) * .42), c = ['#7a5f49', '#4c5b6e', '#8b3b33', '#3a4f9b', '#d8d3c4', '#a58f6a', '#2f6b57'][i % 7]; S.box(.32, .78, .22, x, 1.98, q, '#33383d'); S.box(.42, .62, .26, x, 2.67, q, c); S.box(.24, .26, .24, x, 3.13, q, '#e2b48c'); if (i % 2) S.box(.42, .62, .28, x + .55, 1.93, q, ['#d92a1c', '#2f6f9e', '#2b2f33'][i % 3]); } }
  // упор и подвеска провода к своду
  S.box(.5, .5, 2.6, XB + .3, 1.35, ZA, RED); for (const e of [-.76, .76]) { S.box(1.8, .2, .2, XB + 1, .9, ZA + e, GR, 0, 0, .7); S.box(.1, .3, .3, XB - .02, 1.35, ZA + e, '#ffffff'); } for (let r = 0; r < n - 2; r += 3) S.box(.07, B + RY - 6.3, .07, x0 + r * step, (B + RY + 6.3) / 2, ZA, GR);
  // зал у терминала: турникеты, табло, второй ярус с эскалаторами
  const h0 = XB + 2, hx = (h0 + x1) / 2; G.box(x1 - h0, 1.5, 25.6, hx, .82, ZA, '#dcd9cf'); for (let i = -5; i <= 5; i++) { if (!i) continue; S.box(1.5, 1.05, .3, h0 + 2.4, 2.1, ZA + i * 1.9, '#c9d0d3'); S.box(1.52, .08, .32, h0 + 2.4, 2.66, ZA + i * 1.9, RED); lit.box(.06, .1, .2, h0 + 1.62, 2.5, ZA + i * 1.9, '#58e07a'); }
  S.box(.3, 5.2, 10.4, h0 + .2, 10.2, ZA, '#10161c'); { const q = h0 + .04; N.quad(q - .02, 10.2, ZA, -1, 0, 10, 4.9, [0, 0, 1, 2 / 8]); } for (const e of [-4.6, 4.6]) S.box(.12, 3.6, .12, h0 + .2, 14, ZA + e, GR);
  S.box(9, .4, 24, x1 - 4.5, 6.3, ZA, W); for (let i = -12; i <= 12; i += 2) S.box(.07, 1.1, .07, x1 - 9, 7.05, ZA + i, GR); S.box(.1, .08, 24, x1 - 9, 7.6, ZA, RED); gl.box(.04, 1, 24, x1 - 9, 7.05, ZA, '#c4e4ee'); for (const z of [-9, 0, 9]) S.cyl(.26, .26, 4.7, x1 - 7.6, 3.9, ZA + z, W, 12);
  for (const s of [-1, 1]) { const a = Math.atan2(4.9, 8); S.box(9.6, .3, 1.5, x1 - 12.8, 4, ZA + s * 7, GR, 0, 0, a); for (const e of [-.75, .75]) { S.box(9.6, .8, .08, x1 - 12.8, 4.5, ZA + s * 7 + e, '#a9c4ce', 0, 0, a); S.box(9.6, .1, .14, x1 - 12.8, 4.95, ZA + s * 7 + e, '#1b1e21', 0, 0, a); } }
  sign(2, x1 - 9.1, 5.7, ZA, -1, 0, 7);
  // вход с площади и часовая башня
  const ex = 782 + DX, ez = ZA - RX; S.box(18, .5, 9, ex, 6.4, ez - 3.6, W); S.box(18.2, .4, 9.2, ex, 6, ez - 3.6, RED); for (const e of [-8, -3, 3, 8]) S.cyl(.2, .26, 5.8, ex + e, 2.9, ez - 7.4, GR, 9); gl.box(16, 4.2, .06, ex, 3.7, ez - .2, '#c4e4ee'); for (let e = -8; e <= 8; e += 4) S.box(.16, 4.4, .2, ex + e, 3.7, ez - .2, GR); sign(0, ex, 7.7, ez - 7.8, 0, -1, 15); lit.box(15, .06, .5, ex, 5.76, ez - 4, '#fff4d8');
  G.box(34, .1, 13, ex - 4, .2, ez - 6.4, '#c2beb2'); for (let i = 0; i < 6; i++) G.box(16, .26 * (6 - i), .45, ex, .13 * (6 - i) + .04, ez - .5 - i * .45, '#a9a59a');
  const tx = 763 + DX, tz = 351.6; S.box(4.4, 27, 4.4, tx, 13.5, tz, W); S.box(5, 1.2, 5, tx, .8, tz, ST); S.box(4.7, .5, 4.7, tx, 21, tz, RED); S.box(5, .6, 5, tx, 27.2, tz, RED); S.cyl(.1, .3, 7, tx, 31, tz, GR, 6); addCol(tx, tz, 5, 5, 0);
  for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const px = tx + a * 2.24, pz = tz + b * 2.24, r = a ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]; lit.cyl(1.7, 1.7, .1, px, 24, pz, '#fff8e6', 24, ...r); const hand = (l, ang, w) => S.box(a ? .06 : w, l, a ? w : .06, px + a * .08 + (a ? 0 : Math.sin(ang) * l / 2), 24 + Math.cos(ang) * l / 2, pz + b * .08 + (a ? Math.sin(ang) * l / 2 : 0), '#17191b', a ? ang : 0, 0, a ? 0 : -ang); hand(1, .9, .2); hand(1.4, 2.6, .13); }
  scene.add(N.mesh(new T.MeshBasicMaterial({ map })), lit.mesh(new T.MeshBasicMaterial({ vertexColors: true })), gl.mesh(new T.MeshPhongMaterial({ color: '#d6eef5', transparent: true, opacity: .26, specular: '#ffffff', shininess: 90, depthWrite: false, side: T.DoubleSide })));
}
/* Свободная полоса для деревьев и мелочей */
const keep = (x, z) => x > J - 5 && x < XE + 5 && Math.abs(z - curve(x)) < 13 || x >= XE && x < 818 + DX && Math.abs(z - ZA) < 30;
window.BRANCH = { build, setEra, get open() { return open; }, at, keep, place, get J() { return J; }, get US() { return US; }, get UB() { return UB; }, get XS() { return XS; }, ZA, NAME: 'АЭРОПОРТ',
  /* Любой поезд: по ветке или по прямой */
  pos: (q, u, side = 0) => q.br ? at(u, q.d, side) : { x: u, z: R0 + q.d * (OFF + side), h: q.d * Math.PI / 2 }, on: (q, u = q.x) => !!q.br && u > J };
})();
