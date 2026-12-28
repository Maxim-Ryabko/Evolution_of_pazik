/* Дом и двор дяди Вани: пасхалка в Новом Городе, Южные дворы, у остановки из сюжета «Дом у конечной».
   Дом уже стоит в городе (южный дом квартала между улицами 380 и 520). Здесь въезд к подъезду и всё, что во дворе.
   Въезд есть с 2000 года, двор обжит с 2015-го. До этого Ваня живёт в общежитии в Черёмушках (двор yC, см. «Общежитие» ниже). Грузится после newcity.js и city.js, до GAME.init. */
(function () {
'use strict';
const T = THREE, { Batch, tex, fitText, rr } = KIT, NC = NEWCITY;
const Q = { x0: 834, z0: 380, wall: 493, south: 506 }, STEP = 147 / 46, col = k => Q.x0 + STEP * (k + .5); // окна дома идут через STEP метров
const PX = col(30), FL = 13.5; // подъезд; высота окон пятого этажа
const LANE = [947, 955, 423, 487], YARD = [921, 947.2, 469, 487]; NC.AREA.push(LANE, YARD); // город сам считает это дорогой: и колёса, и пешеходы
const SPOT = { x: 932, z: 483.6, w: 13.4, d: 4.4 }, DOG = { x: 919.4, z: 489.6 };
let root, lane, late, dogM, plate, glow = [], cols = [], shown = false, t = 0, named = null;

/* Надписи одним листом */
const UV = (x, y, w, h) => [x / 1024, 1 - (y + h) / 1024, (x + w) / 1024, 1 - y / 1024];
const SIGN = { house: UV(0, 0, 1024, 176), door: UV(0, 180, 1024, 150), yard: UV(0, 340, 1024, 340), spot: UV(0, 690, 1024, 150), p: UV(0, 850, 170, 170) };
function sheet(c) {
  const F = 'bold $px "PT Sans Narrow","PT Sans",Arial'; c.clearRect(0, 0, 1024, 1024); c.textBaseline = 'middle'; c.textAlign = 'center';
  c.fillStyle = '#1f4f94'; c.fillRect(0, 0, 1024, 176); c.strokeStyle = '#fff'; c.lineWidth = 8; c.strokeRect(12, 12, 1000, 152); c.fillStyle = '#fff'; fitText(c, 'ЮЖНЫЕ ДВОРЫ', 400, 92, 700, 118, F); c.fillRect(800, 12, 8, 152); fitText(c, '7', 906, 94, 160, 150, F);
  c.fillStyle = '#f4f1e8'; c.fillRect(0, 180, 1024, 150); c.fillStyle = '#26313a'; fitText(c, 'ПОДЪЕЗД 2   ·   КВАРТИРЫ 37–72', 512, 258, 960, 96, F);
  c.fillStyle = '#8a5f38'; c.fillRect(0, 340, 1024, 340); c.strokeStyle = 'rgba(60,35,15,.35)'; c.lineWidth = 5; for (const y of [424, 510, 596]) { c.beginPath(); c.moveTo(0, y); c.lineTo(1024, y); c.stroke(); }
  c.fillStyle = '#fff3d6'; fitText(c, 'Двор дяди Вани', 640, 462, 700, 128, F); c.fillStyle = '#ffd36b'; fitText(c, 'Дом, он как автобус. Пустой не греет', 640, 590, 700, 56, F);
  { const x = 40, y = 430; c.fillStyle = '#f2c230'; rr(c, x, y, 220, 130, 22); c.fill(); c.fillStyle = '#f7f2e4'; c.fillRect(x, y + 66, 220, 18); c.fillStyle = '#33505e'; for (let k = 0; k < 4; k++) { rr(c, x + 14 + k * 50, y + 18, 40, 40, 8); c.fill(); } c.fillStyle = '#23282b'; for (const q of [52, 168]) { c.beginPath(); c.arc(x + q, y + 132, 24, 0, 7); c.fill(); } c.fillStyle = '#d5d9da'; for (const q of [52, 168]) { c.beginPath(); c.arc(x + q, y + 132, 10, 0, 7); c.fill(); } }
  c.fillStyle = 'rgba(244,244,238,.88)'; fitText(c, 'МЕСТО ДЯДИ ВАНИ', 512, 768, 980, 128, F);
  c.fillStyle = '#1f4f94'; rr(c, 0, 850, 170, 170, 18); c.fill(); c.fillStyle = '#fff'; fitText(c, 'P', 85, 942, 150, 150, F);
}
/* Рисунок мелом: жёлтый автобус, четверо человек и рыжая собака */
function chalk(c) {
  c.clearRect(0, 0, 512, 320); c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; const S = v => { c.strokeStyle = v; }, L = (...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); }, O = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); };
  S('#ffd84a'); rr(c, 24, 50, 210, 116, 18); c.stroke(); for (const x of [46, 106, 166]) { rr(c, x, 72, 42, 38, 6); c.stroke(); } S('#f4f4ee'); O(76, 176, 19); O(184, 176, 19);
  [['#8fc7ff', 272, 1], ['#ff9ac2', 326, .94], ['#ffd84a', 374, .62], ['#f4f4ee', 424, 1]].forEach(([k, x, s]) => { S(k); const y = 200, h = 130 * s; O(x, y - h, 15 * s + 3); L(x, y - h + 20 * s, x, y - 42 * s, x - 14, y); L(x, y - 42 * s, x + 14, y); L(x - 20, y - h * .5, x, y - h * .72, x + 20, y - h * .5); }); S('#f4f4ee'); L(454, 128, 454, 200);
  S('#ff9a4a'); L(300, 262, 352, 262, 352, 292); L(300, 262, 300, 292); O(368, 248, 13); L(300, 262, 284, 244); S('#ffe08a'); O(462, 44, 22);
}
/* Тот же пёс, что ездит в автобусе */
function dog() {
  const c = new Batch(), f = '#c98b4a', w = '#f3e6d2', k = '#2a2320'; c.box(.2, .3, .24, 0, .2, 0, f); c.box(.14, .24, .06, 0, .2, .11, w); for (const x of [-.07, .07]) { c.box(.06, .22, .07, x, .11, .13, w); c.box(.08, .09, .2, x * 1.5, .05, -.02, f); }
  c.box(.05, .05, .2, 0, .16, -.2, f); c.box(.21, .035, .21, 0, .35, .06, '#c4322b'); const h = new Batch(); for (const x of [-.07, .07]) { h.box(.05, .11, .03, x * 1.25, .19, 0, '#8a5a2c'); h.box(.022, .03, .01, x * .6, .11, .162, k); } h.box(.2, .19, .2, 0, .08, .06, f); h.box(.1, .09, .1, 0, .04, .19, w); h.box(.045, .035, .02, 0, .075, .245, k);
  const m = new T.MeshLambertMaterial({ vertexColors: true }), g = new T.Group(), a = c.mesh(m, true), b = h.mesh(m, true); b.position.set(0, .37, .06); g.add(a, b); g.scale.setScalar(1.5); g.userData.head = b; return g;
}
const PO = k => ({ polygonOffset: true, polygonOffsetFactor: k, polygonOffsetUnits: k });
function build(sc) {
  root = new T.Group(); lane = new T.Group(); late = new T.Group(); root.add(lane, late); sc.add(root); const lamb = o => new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, o)), solid = lamb();
  const hit = (x, z, w, d) => { const c = { x, z, w: w / 2, d: d / 2, c: 1, s: 0, r: Math.hypot(w, d) / 2, off: true, home: true }; cols.push(c); CITY.colliders.push(c); };
  { // въезд, бордюры, тротуар у подъезда
    const A = new Batch(), B = new Batch(), y = NC.RY; for (const r of [LANE, YARD]) A.flat((r[0] + r[1]) / 2, y + .022, (r[2] + r[3]) / 2, r[1] - r[0], r[3] - r[2], '#5c5f60');
    const curb = (x0, x1, z0, z1) => B.box(Math.max(.22, x1 - x0), .16, Math.max(.22, z1 - z0), (x0 + x1) / 2, y + .05, (z0 + z1) / 2, '#b9b7b0'); curb(955.1, 955.1, 425, 487); curb(946.9, 946.9, 425, 469); curb(921, 946.9, 468.9, 468.9); curb(920.9, 920.9, 469, 487); curb(921, PX - 3, 487.1, 487.1); curb(PX + 3, 955, 487.1, 487.1);
    B.box(40, .1, 5.7, 936, y - .01, 490.15, '#bdb9ae'); lane.add(A.mesh(lamb(PO(-3)), false, true), B.mesh(solid, false, true));
  }
  const S = new Batch(), W = new Batch(), N = new Batch(), G = new Batch(), z = Q.wall, y = NC.RY;
  // подъезд: дверь, козырёк, домофон, фонарь, перила
  S.box(4.4, 3.5, .3, PX, 1.95, z - .1, '#d8cbb2'); S.box(1.7, 2.5, .12, PX, 1.52, z - .3, '#5a3a2c'); S.box(.05, 2.4, .05, PX, 1.5, z - .38, '#33231b'); S.box(.07, .5, .1, PX + .16, 1.45, z - .42, '#d5d9da'); W.box(.5, .75, .06, PX + .46, 2.05, z - .37, '#ffe3ad'); W.box(.5, .75, .06, PX - .46, 2.05, z - .37, '#ffe3ad');
  S.box(.3, .42, .08, PX - 1.35, 1.6, z - .3, '#8d9599'); W.box(.18, .1, .03, PX - 1.35, 1.7, z - .36, '#bfe8ff'); S.box(5, .22, 2.4, PX, 3.6, z - 1.2, '#8c3f34'); for (const q of [-2.2, 2.2]) { S.cyl(.07, .07, 3.3, PX + q, 1.9, z - 2.1, '#e8e4d8', 8); hit(PX + q, z - 2.1, .24, .24); } W.ball(.17, PX, 3.36, z - 1.2, '#fff0c8', 1); S.box(4.8, .14, 2.2, PX, y + .1, z - 1.2, '#a8a49a');
  S.box(4.1, .62, .08, PX, 3.62, z - 2.42, '#f4f1e8'); N.quad(PX, 3.62, z - 2.47, 0, -1, 3.9, .57, SIGN.door); N.quad(PX + 6.4, 4.4, z - .08, 0, -1, 4.4, .76, SIGN.house);
  // звонок из автобуса у двери: подарок дяди Коли
  S.box(.16, .22, .07, PX + 1.3, 1.6, z - .3, '#c23a30'); S.cyl(.05, .05, .05, PX + 1.3, 1.6, z - .35, '#f4f1e8', 10, Math.PI / 2);
  // окна на пятом этаже, во двор и на остановку: занавески, фикус и лампа из каски метростроевки
  for (const [zz, n] of [[z, -1], [Q.south, 1]]) for (const k of [29, 30]) { const x = col(k), o = zz + n * .07; W.box(1.76, 1.72, .06, x, FL, o, '#ffd98f'); for (const e of [-.92, .92]) S.box(.1, 1.9, .16, x + e, FL, o, '#f4f1e8'); for (const e of [-.9, .9]) S.box(1.94, .1, .16, x, FL + e, o, '#f4f1e8'); S.box(2.1, .08, .4, x, FL - .97, o + n * .14, '#e6e2d6'); for (const e of [-.66, .66]) S.box(.4, 1.66, .05, x + e, FL, o + n * .05, k === 30 ? '#c9604a' : '#5f8fae');
    if (k === 30) { S.at(new T.SphereGeometry(.27, 12, 6, 0, 6.3, 0, 1.57), '#e8872e', x, FL + .2, o + n * .1); S.box(.03, .5, .03, x, FL + .66, o + n * .1, '#33383d'); W.ball(.1, x, FL + .15, o + n * .1, '#fff6d8', 1); } else { S.cyl(.13, .1, .2, x, FL - .82, o + n * .16, '#a8553a', 8); for (const [e, h] of [[-.12, .1], [.12, .16], [0, .32], [-.05, .2]]) S.ball(.15, x + e, FL - .7 + h, o + n * .16, '#3f7a42', 0); } }
  // вывеска двора
  { const x = 916.2, w = z - 11; for (const q of [-1.75, 1.75]) S.cyl(.08, .09, 2.7, x + q, 1.5, w, '#6b4a2b', 7); S.box(3.9, 1.34, .1, x, 2.1, w + .05, '#6b4a2b'); S.box(4.3, .1, .5, x, 2.92, w, '#7a3b30'); N.quad(x, 2.1, w - .02, 0, -1, 3.7, 1.23, SIGN.yard); hit(x, w, 3.9, .4); }
  // лавки, урна, клумбы из старых автобусных колёс
  for (const q of [-5, 5.2]) { const x = PX + q; for (const e of [-.16, 0, .16]) S.box(2.2, .06, .13, x, .82, z - 1 + e, '#a5683a'); for (const e of [0, .2]) S.box(2.2, .13, .06, x, 1.08 + e, z - .72, '#a5683a'); for (const e of [-.85, .85]) S.box(.1, .55, .5, x + e, .54, z - .95, '#33383d'); hit(x, z - .95, 2.2, .6); } S.cyl(.24, .19, .7, PX - 3.4, .6, z - .9, '#4a5a4e', 9);
  [[925.2, '#d9503f'], [941.6, '#e6b422'], [944.2, '#f1f1ec']].forEach(([x, c], i) => { const w = z - 1.6; S.at(new T.TorusGeometry(.5, .2, 7, 16), c, x, y + .24, w, Math.PI / 2); S.cyl(.46, .46, .24, x, y + .18, w, '#4a3626', 12); for (let k = 0; k < 7; k++) { const a = k * .9, r = k ? .3 : 0; G.cyl(.02, .02, .4, x + Math.cos(a) * r, y + .46, w + Math.sin(a) * r, '#4f8a44', 4); G.ball(.11, x + Math.cos(a) * r, y + .7, w + Math.sin(a) * r, ['#ffd84a', '#d9503f', '#c67ad0', '#ffffff'][(k + i) % 4], 0); } hit(x, w, 1.2, 1.2); });
  // место для машины: разметка, надпись, знак
  { const { x, z: w, w: a, d } = SPOT, M = new Batch(), L = '#e9e9e2', h = y + .03; for (const q of [-1, 1]) { M.flat(x, h, w + q * d / 2, a, .12, L); } M.flat(x - a / 2, h, w, .12, d, L); late.add(M.mesh(lamb(PO(-5)), false, true));
    const m = new T.Mesh(new T.PlaneGeometry(8.4, 1.23).rotateX(-Math.PI / 2), null), g = m.geometry.attributes.uv, u = SIGN.spot; for (let i = 0; i < 4; i++) g.setXY(i, g.getX(i) ? u[2] : u[0], g.getY(i) ? u[3] : u[1]); m.rotation.y = Math.PI; m.position.set(x, h + .004, w); m.name = 'spot'; late.add(m);
    S.cyl(.045, .045, 2.5, 921.6, 1.45, 487.7, '#aeb4b6', 6); S.box(.62, .62, .04, 921.6, 2.5, 487.7, '#1f4f94'); N.quad(921.6, 2.5, 487.67, 0, -1, .6, .6, SIGN.p); hit(921.6, 487.7, .2, .2); }
  // будка с миской
  { const { x, z: w } = DOG, r = '#a86f3e'; S.box(1.5, .1, 1.7, x, y + .06, w + .9, '#6b4a2b'); for (const q of [-.66, .66]) S.box(.08, 1, 1.4, x + q, .86, w + .95, r); S.box(1.36, 1, .08, x, .86, w + 1.62, r); for (const q of [-.5, .5]) S.box(.36, 1, .08, x + q, .86, w + .28, r); S.box(1.36, .24, .08, x, 1.26, w + .28, r); S.box(.66, .78, .04, x, .72, w + .4, '#2a201a'); for (const q of [-1, 1]) S.box(1, .08, 1.75, x + q * .4, 1.6, w + .93, '#8c3f34', 0, 0, -q * .62); for (const q of [.3, 1.6]) S.at(new T.CylinderGeometry(.01, .92, .5, 4, 1).rotateY(Math.PI / 4), r, x, 1.6, w + q, 0, 0, 0, [1, 1, .06]);
    hit(x, w + .95, 1.5, 1.6); S.cyl(.2, .24, .13, x + 1.25, y + .12, w + .35, '#c4322b', 12); S.cyl(.16, .16, .02, x + 1.25, y + .18, w + .35, '#7a4a2a', 12); S.cyl(.2, .24, .13, x + 1.8, y + .12, w + .5, '#3f7fae', 12); S.cyl(.16, .16, .02, x + 1.8, y + .18, w + .5, '#a9d4e6', 12); S.ball(.1, x - 1.2, y + .14, w - .3, '#d9503f', 1);
    plate = new T.Mesh(new T.PlaneGeometry(.8, .2), new T.MeshLambertMaterial({ map: tex(512, 128, () => 0) })); plate.position.set(x, 1.27, w + .225); plate.rotation.y = Math.PI; late.add(plate); dogM = dog(); dogM.position.set(x - .15, y + .05, w - .75); dogM.rotation.y = Math.PI; late.add(dogM); }
  { const m = new T.Mesh(new T.PlaneGeometry(4.6, 2.9).rotateX(-Math.PI / 2), new T.MeshLambertMaterial(Object.assign({ map: tex(512, 320, chalk), transparent: true, opacity: .85, depthWrite: false }, PO(-6)))); m.rotation.y = Math.PI; m.position.set(942.4, y + .034, 477); m.name = 'chalk'; late.add(m); }
  const map = tex(1024, 1024, sheet), nm = new T.MeshLambertMaterial(Object.assign({ map, transparent: true, alphaTest: .3, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .1 }, PO(-6))), wm = lamb({ emissive: '#ffc873', emissiveIntensity: .1 }); glow = [[wm, .1, .85], [nm, .06, .4]]; late.getObjectByName('spot').material = nm;
  late.add(S.mesh(solid, true, true), G.mesh(solid, true), W.mesh(wm), N.mesh(nm)); root.visible = false;
}
/* ---------- Общежитие: дом Вани до 2015 года ----------
   Стоит во дворе yC. Всё в местных координатах двора: x — вдоль улицы, z — вглубь, стена дома на z = 46 */
const HD = { s: 5.3, wall: 46, win: 1.643, fl: 4.72 }; let hos, sets = {}, hglow = [], hcols = [], HP = null, hAt = null;
const HS = { name: UV(0, 0, 1024, 170), ussr: UV(0, 180, 330, 300), n90: UV(340, 180, 330, 300), y2000: UV(680, 180, 330, 300), net: UV(0, 490, 1024, 170), seed: UV(0, 670, 512, 170) };
function hsheet(c) {
  const F = 'bold $px "PT Sans Narrow","PT Sans",Arial'; c.clearRect(0, 0, 1024, 1024); c.textBaseline = 'middle'; c.textAlign = 'center';
  c.fillStyle = '#8d2a22'; c.fillRect(0, 0, 1024, 170); c.strokeStyle = '#f3ecd6'; c.lineWidth = 7; c.strokeRect(12, 12, 1000, 146); c.fillStyle = '#f3ecd6'; fitText(c, 'ОБЩЕЖИТИЕ № 3', 512, 90, 940, 122, F);
  const board = (x, head, col, notes) => { c.fillStyle = '#6b4a2b'; c.fillRect(x, 180, 330, 300); c.fillStyle = '#c9b48c'; c.fillRect(x + 12, 192, 306, 276); c.fillStyle = col; c.fillRect(x + 12, 192, 306, 54); c.fillStyle = '#fff'; fitText(c, head, x + 165, 221, 290, 40, F); notes.forEach(([t, u, k], i) => { const a = x + 24 + (i % 2) * 146, b = 258 + (i >> 1) * 104; c.fillStyle = k; c.fillRect(a, b, 136, 92); c.fillStyle = '#26313a'; fitText(c, t, a + 68, b + 32, 122, 32, F); fitText(c, u, a + 68, b + 64, 122, 26, F); }); };
  board(0, 'ОБЪЯВЛЕНИЯ', '#a8322a', [['СУББОТНИК', 'в 9:00', '#fff'], ['ТИХО!', 'после 23:00', '#f7e7b0'], ['КИНО', 'красный уголок', '#fff'], ['ДЕЖУРНЫЙ', 'по кухне: Ваня', '#dbe9d2']]);
  board(340, 'ОБЪЯВЛЕНИЯ', '#33505f', [['МЕНЯЮ', 'комнату', '#fff'], ['КУПЛЮ', 'ваучер', '#f7e7b0'], ['ПРОДАМ', 'сапоги, 43', '#dbe9d2'], ['ЧАЙНИК', 'вернуть!', '#fff']]);
  board(680, 'ОБЪЯВЛЕНИЯ', '#2456a8', [['ИНТЕРНЕТ', 'в комнаты', '#fff'], ['МОБИЛЬНЫЙ', 'б/у, недорого', '#f7e7b0'], ['КОТЯТА', 'в добрые руки', '#fff'], ['ЧАЙНИК', 'опять пропал', '#dbe9d2']]);
  c.fillStyle = '#2456a8'; c.fillRect(0, 490, 1024, 170); c.fillStyle = '#ffd84a'; fitText(c, 'ИНТЕРНЕТ В КОМНАТЫ', 512, 578, 960, 112, F);
  c.fillStyle = '#f4f1e8'; c.fillRect(0, 670, 512, 170); c.fillStyle = '#a8322a'; fitText(c, 'СЕМЕЧКИ', 256, 758, 460, 120, F);
}
function hostel(sc) {
  const P = CFG.PADS.yC, o = CITY.at(P.a, P.b, P.s, 0), ry = o.h - Math.PI / 2, y = .26, W0 = HD.wall; hAt = (s, l) => ({ x: o.x + o.d.dx * s + o.d.rx * l, z: o.z + o.d.dz * s + o.d.rz * l, h: o.h });
  hos = new T.Group(); hos.name = 'hostel'; hos.position.set(o.x, 0, o.z); hos.rotation.y = ry; sc.add(hos);
  const lamb = q => new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, q)), solid = lamb(), map = tex(1024, 1024, hsheet), nm = new T.MeshLambertMaterial(Object.assign({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .06 }, PO(-4))), wm = lamb({ emissive: '#ffc873', emissiveIntensity: .1 }); hglow = [[wm, .1, .85], [nm, .06, .45]];
  const hit = (s, l, w, d, key) => { const p = hAt(s, l), c = { x: p.x, z: p.z, w: w / 2, d: d / 2, c: Math.cos(ry), s: Math.sin(ry), r: Math.hypot(w, d) / 2, off: true, home: true, key }; hcols.push(c); CITY.colliders.push(c); };
  const S = new Batch(), W = new Batch(), N = new Batch(), x = HD.s;
  // вывеска на козырьке, фонарь, домовая лампа, доска объявлений
  S.box(4.5, .84, .1, x, 3.46, 44.2, '#5d1d18'); for (const q of [-1.6, 1.6]) S.box(.06, .06, .9, x + q, 3.5, 44.65, '#33383d'); N.quad(x, 3.46, 44.13, 0, -1, 4.36, .72, HS.name); W.ball(.15, x, 2.74, 45, '#fff0c8', 1); W.box(.36, .5, .05, x, 1.95, 45.81, '#ffe3ad');
  S.box(1.36, 1.24, .06, 3.286, 1.85, W0 - .04, '#6b4a2b');
  // окно Вани на втором этаже: свет, занавески, общий чайник на подоконнике и модель автобуса
  { const w = HD.win, f = HD.fl, l = W0 - .05; W.box(1.6, 1.56, .06, w, f, l, '#ffd98f'); for (const e of [-.84, .84]) S.box(.1, 1.76, .14, w + e, f, l, '#f4f1e8'); for (const e of [-.83, .83]) S.box(1.78, .1, .14, w, f + e, l, '#f4f1e8'); S.box(.07, 1.56, .1, w + .2, f, l, '#f4f1e8'); S.box(1.95, .08, .42, w, f - .9, l - .16, '#e6e2d6'); for (const e of [-.62, .62]) S.box(.34, 1.5, .04, w + e, f, l - .05, '#c9604a');
    const k = w - .42, b = f - .86, z = l - .2; S.cyl(.14, .19, .26, k, b + .13, z, '#3f7fae', 12); S.cyl(.15, .15, .03, k, b + .275, z, '#2c5f86', 12); S.ball(.035, k, b + .32, z, '#26313a', 0); S.box(.17, .05, .05, k + .22, b + .19, z, '#3f7fae', 0, 0, .6); for (const e of [-.12, .12]) S.box(.025, .2, .025, k + e, b + .38, z, '#26313a'); S.box(.27, .025, .025, k, b + .48, z, '#26313a');
    S.box(.5, .2, .18, w + .42, b + .16, z, '#f2c230'); S.box(.51, .07, .19, w + .42, b + .2, z, '#33505e'); for (const e of [-.15, .15]) S.cyl(.05, .05, .2, w + .42 + e, b + .06, z, '#1b1c1d', 8, Math.PI / 2); }
  hos.add(S.mesh(solid, true, true), W.mesh(wm), N.mesh(nm));
  const set = (key, f) => { const g = new T.Group(), A = new Batch(), B = new Batch(); f(A, B); B.quad(3.286, 1.85, W0 - .08, 0, -1, 1.28, 1.16, HS[key]); g.add(A.mesh(solid, true, true), B.mesh(nm)); hos.add(g); sets[key] = g; };
  const bike = (A, s, l, c) => { for (const e of [-.52, .52]) A.at(new T.TorusGeometry(.32, .03, 6, 18), '#1b1c1d', s + e, y + .35, l); A.box(.62, .045, .045, s - .02, y + .72, l, c); A.box(.05, .5, .05, s - .3, y + .56, l, c); A.box(.5, .045, .045, s + .1, y + .52, l, c, 0, 0, .75); A.box(.05, .5, .05, s + .42, y + .62, l, c, 0, 0, .22); A.box(.05, .04, .5, s + .36, y + .9, l, '#8a8f8c'); A.box(.24, .06, .14, s - .32, y + .85, l, '#33231b'); };
  const domino = (A, s, l) => { A.box(1.5, .07, .9, s, y + .74, l, '#a5683a'); A.box(.12, .72, .12, s, y + .37, l, '#5a4632'); for (const q of [-.85, .85]) { A.box(1.5, .06, .3, s, y + .44, l + q, '#a5683a'); for (const e of [-.55, .55]) A.box(.08, .42, .2, s + e, y + .21, l + q, '#5a4632'); } for (let k = 0; k < 6; k++) A.box(.13, .025, .065, s - .4 + k * .15, y + .79, l + (k > 3 ? .1 : 0), '#f4f1e8', 0, k > 3 ? 1.57 : 0); };
  set('ussr', A => { domino(A, -11, 43.4); bike(A, 11.6, 45.4, '#2f6b57'); bike(A, 12.9, 45.1, '#8d2a22'); });
  set('n90', (A, B) => { domino(A, -11, 43.4); A.box(1.7, .06, .7, 12.4, y + .74, 43.6, '#d8cbb2'); for (const e of [-.75, .75]) A.box(.06, .72, .6, 12.4 + e, y + .37, 43.6, '#8a8f8c'); for (const e of [-.5, 0, .5]) A.cyl(.16, .13, .22, 12.4 + e, y + .88, 43.6, '#e8e4d8', 10); B.quad(12.4, y + .5, 43.22, 0, -1, 1.2, .4, HS.seed); A.box(1.24, .44, .03, 12.4, y + .5, 43.26, '#d8cbb2');
    for (const [s, c] of [[14.3, '#b8c6d8'], [15.1, '#d8b8b8']]) { A.box(.68, .6, .42, s, y + .3, 44.6, c); for (const e of [-.2, 0, .2]) { A.box(.05, .61, .43, s + e, y + .3, 44.6, '#4f6fa8'); A.box(.69, .05, .43, s, y + .3 + e, 44.6, '#a8413a'); } } });
  set('y2000', (A, B) => { A.cyl(.44, .44, .06, -11, y + .74, 43.4, '#f4f4f0', 16); A.cyl(.05, .05, .72, -11, y + .37, 43.4, '#f4f4f0', 8); for (const q of [-.85, .85]) { A.box(.46, .05, .46, -11 + q, y + .43, 43.4, '#c23a30'); A.box(.05, .5, .46, -11 + q * 1.26, y + .68, 43.4, '#c23a30'); for (const e of [-.18, .18]) for (const v of [-.18, .18]) A.box(.04, .42, .04, -11 + q + e, y + .21, 43.4 + v, '#c23a30'); }
    A.box(3.7, .68, .06, -5.3, 3.4, 44.2, '#1a3f7c'); B.quad(-5.3, 3.4, 44.15, 0, -1, 3.6, .6, HS.net); A.at(new T.SphereGeometry(.42, 14, 6, 0, 6.3, 0, 1).rotateX(1.2), '#dfe3e6', 3.286, 5.5, W0 - .2); A.box(.05, .05, .42, 3.286, 5.35, W0 - .3, '#8a8f8c'); bike(A, 11.6, 45.4, '#2456a8'); });
  hit(-11, 43.4, 2.2, 2); hit(12.2, 45.2, 2.6, .7, 'bike'); hit(12.4, 43.6, 1.7, .7, 'n90');
  const p = hAt(-2, 36); HP = { name: 'Общежитие в Черёмушках', short: 'Дом', note: 'Комната на втором этаже, чайник общий.', x: p.x, z: p.z, h: o.h, a: P.a, b: P.b, t: .5 }; hos.visible = false;
}
function hostelEra(id, year) {
  const on = !shown, key = year < 1990 ? 'ussr' : year < 2000 ? 'n90' : 'y2000'; hos.visible = on; for (const k in sets) sets[k].visible = k === key; for (const c of hcols) c.off = !on || c.key === 'n90' && key !== 'n90' || c.key === 'bike' && key === 'n90';
  for (const [m, a, b] of hglow) m.emissiveIntensity = a + (CITY.E.night || 0) * b;
}
/* Имя на будке и сам пёс: только если он уже нашёлся */
function pet() {
  const s = window.GAME && GAME.save, know = !!(window.PET && PET.known(s)), n = know ? PET.name(s) : ''; dogM.visible = know; if (n === named) return; named = n;
  const c = plate.material.map.image.getContext('2d'); c.fillStyle = '#f4e6c4'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#5a3a22'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, n || 'Свободно', 256, 68, 480, 104, 'bold $px "PT Sans Narrow","PT Sans",Arial'); plate.material.map.needsUpdate = true;
}
/* Эпоха 2010-х в игре одна на 2010–2019: прячем двор только в главах, которые идут раньше переезда */
const early = () => { const b = window.GAME && GAME.bus && GAME.bus.spec, m = b && b.mission && /: (\d{4}) год/.exec(b.years || ''); return !!m && +m[1] < 2015; };
function setEra(id) {
  if (!root) return; const year = CFG.ERAS[id].year; root.visible = year >= 2000; shown = late.visible = year >= 2014 && !early(); late.getObjectByName('chalk').visible = year >= 2020; for (const c of cols) c.off = !shown;
  for (const [m, a, b] of glow) m.emissiveIntensity = a + (CITY.E.night || 0) * b; if (shown) pet(); hostelEra(id, year);
}
let slow = 0;
function update(dt, p) {
  if (!shown) { if (hos) hos.visible = Math.hypot(p.x - HP.x, p.z - HP.z) < 420; return; } const d = Math.hypot(p.x - DOG.x, p.z - DOG.z); root.visible = Math.abs(p.x - 935) < 420 && Math.abs(p.z - 480) < 420; if (d > 60) return; t += dt; if ((slow -= dt) <= 0) { slow = 1; pet(); } if (!dogM.visible) return;
  const near = d < 14, h = near ? Math.atan2(p.x - dogM.position.x, p.z - dogM.position.z) : Math.PI, w = Math.max(-1.1, Math.min(1.1, KIT.wrap(h - dogM.rotation.y))), q = dogM.userData.head; q.rotation.y = KIT.damp(q.rotation.y, w, 5, dt); q.rotation.z = near ? Math.sin(t * 1.3) * .12 : 0; dogM.rotation.z = near ? Math.sin(t * 11) * .035 : 0; // рад гостям: виляет всем телом
}
const init0 = CITY.init, era0 = CITY.setEra, upd0 = CITY.update;
CITY.init = sc => { init0(sc); build(sc); hostel(sc); };
CITY.setEra = (id, dark) => { era0(id, dark); setEra(id); };
CITY.update = (dt, pos, ...r) => { upd0(dt, pos, ...r); update(dt, pos); };
/* x, z, h — само место для машины; a, b, t — точка на улице у въезда во двор, для маршрута */
/* Где стоит машина в начале прогулки: носом к выезду, правым боком к подъезду. Второе место — для личной машины, если вышли на автобусе.
   До 2015 года это место у общежития: автобус у подъезда, личная машина позади него */
function start(b, second) { if (!b || !HP) return null; if (!shown) { const p = hAt(second ? -17 : -2, second ? 37 : 36), k = (b.zF + b.zR) / 2; return { x: p.x - Math.sin(p.h) * k, z: p.z - Math.cos(p.h) * k, h: p.h, psi: p.h, v: 0, steer: 0, sv: 0, y: .25, yb: 0, roll: 0, pitch: 0 }; } const h = Math.PI / 2, m = (b.zF + b.zR) / 2, x = second ? 927 : SPOT.x; return { x: x - m, z: second ? 473 : SPOT.z, h, psi: h, v: 0, steer: 0, sv: 0, y: NC.RY, yb: 0, roll: 0, pitch: 0 }; }
const FLAT = { name: 'Двор дяди Вани', short: 'Дом', note: 'Пятый этаж, лифт обещают к зиме.', x: SPOT.x, z: SPOT.z, h: Math.PI / 2, a: [9, 3], b: [10, 3], t: .5 };
/* Дом есть в любую эпоху, меняется только адрес */
window.HOME = { start, get place() { return shown ? FLAT : HP; }, get door() { return shown ? { x: PX, z: Q.wall - 3 } : hAt(HD.s, 43); }, get open() { return shown || !!HP; }, get flat() { return shown; }, get root() { return shown ? root : hos; } };
})();
