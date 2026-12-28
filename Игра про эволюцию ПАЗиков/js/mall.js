/* Торговый центр «Светлый» в Новом Городе: оживляет здание между кольцом и Первой улицей (центр 907, −26).
   Вывески, витрины, входы, площадь перед ним. Остановка — на проспекте напротив входа. Грузится до city.js, чтобы город знал остановку. */
(function () {
'use strict';
const T = THREE, { Batch, tex, fitText } = KIT, CX = 907.5, FZ = -4, S = CFG.STOPS, R = CFG.ROUTES;
S.nmall = { name: 'Торговый центр «Светлый»', a: [10, 1], b: [9, 1], t: .5, neu: true }; S.nmall2 = { name: S.nmall.name, a: [9, 1], b: [10, 1], t: .5, of: 'nmall', neu: true };
/* К центру едут мимо него, от центра — тоже: добавляем в оба маршрута через мост */
const put = (r, prev, id) => { const L = R[r] && R[r].stops, i = L ? L.indexOf(prev) : -1; if (i >= 0) L.splice(i + 1, 0, id); };
put(30, 'nmost', 'nmall2'); put(31, 'ncenter', 'nmall');

const ROWS = ['СВЕТЛЫЙ', 'ТОРГОВЫЙ ЦЕНТР', 'ПРОДУКТЫ', 'ОБУВЬ', 'ИГРУШКИ', 'КИНОТЕАТР', 'КНИГИ', 'КАФЕ', 'ОДЕЖДА', 'ЭЛЕКТРОНИКА', 'ВХОД', 'СПОРТ'], INK = ['#ffffff', '#ffe08a', '#3f8a4a', '#b0483a', '#e0a72e', '#5a3f8a', '#2f6f9e', '#8a5a3c', '#b0558a', '#2b3f58', '#d9503f', '#2f8a86'];
const uv = i => [0, 1 - (i + 1) / 12, 1, 1 - i / 12];
let root, glow = [], anim = [];
function build(scene, mats) {
  root = new T.Group(); const G = new Batch(), B = new Batch(), W = new Batch(), N = new Batch(), col = (x, z, w, d) => CITY.colliders.push({ x, z, w: w / 2, d: d / 2, c: 1, s: 0, r: Math.hypot(w, d) / 2, neu: true });
  const sign = (i, x, y, z, w, h = w / 8) => N.quad(x, y, z, 0, 1, w, h, uv(i));
  // площадь: плитка с полосами, дорожки к остановке
  G.box(132, .1, 21, CX, .2, FZ + 10.6, '#c9c5ba'); for (let k = -10; k <= 10; k++) G.box(.25, .02, 20.6, CX + k * 6.2, .262, FZ + 10.5, '#aca798'); for (const z of [3, 9]) G.box(131, .02, .25, CX, .262, z, '#aca798'); G.box(9, .02, 20.6, CX, .266, FZ + 10.5, '#d8b98a');
  // большая вывеска над козырьком
  B.box(47, 7, .5, CX, 10.4, FZ + .4, '#c23a30'); B.box(48, .4, .8, CX, 14, FZ + .5, '#f4f1e8'); B.box(48, .4, .8, CX, 6.8, FZ + .5, '#f4f1e8'); sign(0, CX, 10.9, FZ + .68, 40, 5); sign(1, CX, 7.9, FZ + .69, 15, 1.4);
  for (const q of [-1, 1]) for (const [i, d] of [[q < 0 ? 2 : 5, 31], [q < 0 ? 8 : 9, 43], [q < 0 ? 4 : 11, 55]]) { B.box(10.6, 2.9, .3, CX + q * d, 10.6, FZ + .3, INK[i]); sign(i, CX + q * d, 10.6, FZ + .48, 9.4, 1.6); }
  // первый этаж: витрины с товаром, тёплый свет
  const shops = [[-56, 3], [-44, 8], [-20, 7], [20, 6], [44, 4], [56, 9]]; for (const [d, i] of shops) { const x = CX + d; B.box(10.8, 4.1, .5, x, 2.2, FZ + .1, '#2f4853'); W.box(10, 2.9, .1, x, 1.85, FZ + .4, '#ffe3ad'); B.box(10.8, .95, .5, x, 3.9, FZ + .55, INK[i]); sign(i, x, 3.9, FZ + .82, 5.6, .72); for (let k = -4; k <= 4; k += 2) B.box(.1, 2.9, .16, x + k * 1.25, 1.85, FZ + .48, '#e8eaea');
    for (let k = 0; k < 4; k++) { const u = x - 3.75 + k * 2.5, c = ['#7a2430', '#2f5577', '#33373b', '#c98b2e'][(k + i) % 4]; if (i === 3 || i === 8 || i === 9) { B.box(.42, .8, .1, u, 1.75, FZ + .5, c); B.box(.3, .7, .1, u, 1, FZ + .5, '#2b2d30'); B.ball(.14, u, 2.32, FZ + .5, '#e8ddcf', 1, [1, 1, .4]); } else for (let y = 0; y < 3; y++) B.box(1.4, .42, .1, u, .8 + y * .75, FZ + .5, ['#c9503f', '#3f7f5a', '#d9a53c', '#2f6f9e'][(k + y + i) % 4]); } }
  // три входа: стеклянные тамбуры, двери разъезжаются
  for (const d of [-32, 0, 32]) { const x = CX + d, big = !d, w = big ? 11 : 8; for (const q of [-1, 1]) { B.box(.35, 4.6, 3.4, x + q * w / 2, 2.5, FZ + 1.7, '#f4f1e8'); col(x + q * w / 2, FZ + 1.7, .5, 3.4); } B.box(w + .8, .7, 3.9, x, 4.9, FZ + 1.8, big ? '#c23a30' : '#f4f1e8'); sign(10, x, 4.9, FZ + 3.78, 3.8, .52); W.box(w - .4, 4.2, .1, x, 2.35, FZ + .35, '#ffedc9'); B.box(w + 2, .05, 2.6, x, .29, FZ + 4.4, '#4a4e52');
    for (const q of [-1, 1]) B.box((w - 4) / 2, 4.2, .08, x + q * (w + 4) / 4, 2.35, FZ + 3.1, '#8fb3c2'); const g = new T.Group(), P = new Batch(); P.box(1.9, 3.7, .07, 0, 2.1, 0, '#a9ccd8'); P.box(.07, 3.7, .1, -.95, 2.1, 0, '#e8eaea'); P.box(.07, 3.7, .1, .95, 2.1, 0, '#e8eaea'); P.box(1.9, .1, .1, 0, 3.9, 0, '#e8eaea'); for (const q of [-1, 1]) { const m = P.mesh(mats.solid); m.position.set(x + q, 0, FZ + 3.15); root.add(m); anim.push({ m, x, q, k: 0 }); } void g; }
  // лавки, клумбы, урны, тележки, велостоянка, флаги
  for (const d of [-60, -49, -38, -25, -14, 14, 25, 38, 49, 60]) { const x = CX + d; B.box(3, .6, 1.4, x, .55, 8.4, '#d9d3c4'); B.box(2.7, .1, 1.1, x, .88, 8.4, '#5b4634'); for (let k = 0; k < 5; k++) B.ball(.28, x - 1 + k * .5, 1.06, 8.4 + (k % 2 ? .22 : -.22), ['#d9503f', '#e6b422', '#b0558a', '#f1f1ec', '#5f9a4a'][(k + Math.abs(d)) % 5], 0); col(x, 8.4, 3, 1.4); }
  for (const d of [-54, -31, -19, 19, 31, 54]) { const x = CX + d; B.box(2.4, .1, .55, x, .75, 8.4, '#8a6038'); B.box(2.4, .45, .08, x, 1.05, 8.65, '#8a6038'); for (const e of [-1, 1]) B.box(.1, .5, .5, x + e, .48, 8.4, '#3b4146'); B.cyl(.24, .2, .75, x + 1.75, .62, 8.4, '#3b4146', 8); }
  for (let k = 0; k < 7; k++) { const x = CX - 9.5 - k * .42; B.box(.36, .5, .8, x, .95, FZ + 1.4, '#aeb6ba'); B.box(.36, .06, .9, x, 1.25, FZ + 1.35, '#d9503f'); B.box(.3, .06, .8, x, .42, FZ + 1.4, '#7b8489'); } col(CX - 10.8, FZ + 1.4, 3.2, 1);
  for (let k = 0; k < 6; k++) { const x = CX + 9 + k * .9; B.at(new T.TorusGeometry(.42, .035, 5, 12, Math.PI), '#8d9599', x, .28, FZ + 1.6, 0, Math.PI / 2, 0); } for (const [k, c] of [[0, '#2f6f9e'], [2, '#c9503f'], [5, '#3f7f5a']]) { const x = CX + 9.18 + k * .9; for (const z of [-.5, .5]) B.at(new T.TorusGeometry(.32, .035, 5, 14), '#23282b', x, .62, FZ + 1.6 + z, 0, Math.PI / 2, 0); B.box(.05, .05, .9, x, .95, FZ + 1.6, c); B.box(.05, .4, .05, x, .95, FZ + 1.25, c); B.box(.1, .05, .26, x, 1.17, FZ + 1.25, '#23282b'); B.box(.5, .04, .05, x, 1.2, FZ + 2, '#23282b'); }
  for (const [k, c] of [[-1.5, '#c23a30'], [-.5, '#f4f1e8'], [.5, '#e0a72e'], [1.5, '#2f6f9e']]) { const x = CX + 66 * Math.sign(k) + (Math.abs(k) - 1) * 4, z = 6; B.cyl(.07, .1, 10, x, 5.2, z, '#cfd4d6', 6); B.box(2.6, 1.7, .05, x + 1.35, 9.1, z, c); col(x, z, .4, .4); }
  // тумба с афишей и лоток с мороженым
  B.cyl(1.1, 1.1, 3, CX - 66, 1.75, 1, '#4c6b5f', 16); B.cyl(1.35, 1.25, .4, CX - 66, 3.4, 1, '#33483f', 16); for (let k = 0; k < 4; k++) B.box(1.05, 1.9, .06, CX - 66 + Math.sin(k * Math.PI / 2) * 1.1, 1.8, 1 + Math.cos(k * Math.PI / 2) * 1.1, ['#d9a53c', '#b0558a', '#2f6f9e', '#c9503f'][k], 0, k * Math.PI / 2, 0); col(CX - 66, 1, 2.4, 2.4);
  { const x = CX + 13, z = 4.4; B.box(2.2, 1, 1.1, x, .85, z, '#f4f1e8'); B.box(2.24, .3, 1.14, x, .8, z, '#5fa3b8'); B.cyl(.04, .04, 2.6, x + .9, 1.6, z, '#8d9599', 6); B.at(new T.ConeGeometry(1.7, .7, 8), '#d9503f', x + .5, 3, z); for (const e of [-.7, .7]) B.cyl(.28, .28, .1, x + e, .42, z + .6, '#23282b', 10, Math.PI / 2); col(x, z, 2.4, 1.3); }
  const PO = k => ({ polygonOffset: true, polygonOffsetFactor: k, polygonOffsetUnits: k }), t = tex(1024, 1536, c => { c.fillStyle = '#000'; c.clearRect(0, 0, 1024, 1536); c.textAlign = 'center'; c.textBaseline = 'middle'; ROWS.forEach((s, i) => { c.fillStyle = i === 1 ? '#ffe9b0' : '#ffffff'; fitText(c, s, 512, i * 128 + 68, 980, 112, 'bold $px "PT Sans Narrow","PT Sans",Arial'); }); });
  const wm = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#ffd89a', emissiveIntensity: .25 }), nm = new T.MeshLambertMaterial({ map: t, transparent: true, alphaTest: .3, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .3 }); glow = [[wm, .22, .75], [nm, .3, .7]];
  root.add(G.mesh(new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, PO(-2))), false, true), B.mesh(mats.solid, true, true), W.mesh(wm), N.mesh(nm)); scene.add(root);
}
/* Двери открываются, когда рядом кто-то есть */
function update(dt, folk) { if (!root || !root.visible) return; for (const a of anim) { let w = 0; for (const p of folk) if (Math.abs(p.x - a.x) < 2.6 && Math.abs(p.z - FZ - 3) < 4) { w = 1; break; } a.k += (w - a.k) * Math.min(1, dt * 4); a.m.position.x = a.x + a.q * (.97 + a.k * 1.75); } }
function setEra(year, night) { if (!root) return; root.visible = year >= 2000; for (const [m, a, b] of glow) m.emissiveIntensity = a + night * b; }
window.MALL = { get root() { return root; }, build, update, setEra, X: CX, Z: FZ, doors: [-32, 0, 32].map(d => CX + d) };
})();
