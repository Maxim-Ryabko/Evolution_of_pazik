/* Середина проспектов. На проспекте Ленина аллея подстриженных тополей, на проспекте Мира фонари с флагами и рекламой.
   Деревья и столбы стоят в общем списке CITY.thin: сбитое падает и потом само встаёт. Грузится после city.js, до GAME.init. */
(function () {
'use strict';
const T = THREE, { Batch, tex, fitText } = KIT, NC = NEWCITY, N = s => s.split(',').map(Number);
const LENIN = ['4,1|14,0', '8,1|9,1', '9,1|10,1', '10,1|11,1', '11,1|12,1'], MIRA = ['4,0|4,1', '4,1|4,2'], HW = .45; // HW — половина ширины островка
const END = n => n === NC.ROUND ? 50 : n === '14,0' ? 10 : 20; // отступ от перекрёстка: зебра, стоп-линия, поворот налево
let lenin, mira, map, bm, heads, poles = 0, trees = 0;
/* Участки, где посередине можно ставить островок: без въездов во дворы и съездов */
function runs(a, b) {
  const L = CITY.edge(a, b).L, s1 = L - END(b + ''), R = []; let from = null;
  for (let s = END(a + ''); s <= s1; s += 1) { const c = CITY.at(a, b, s, 0), bad = [12, -12].some(o => { const p = CITY.at(a, b, s, o); return NC.inArea(p.x, p.z, 4) || CITY.padAt(p.x, p.z, 4); }) || ALLR.some(p => Math.hypot(p.x - c.x, p.z - c.z) < 6); if (!bad && from === null) from = s; if (from !== null && (bad || s + 1 > s1)) { if (s - from > 9) R.push([from, s]); from = null; } }
  return R;
}
let ALLR = [];
function island(B, a, b, [s0, s1], top) {
  const y = s => CITY.HE(a, b, s), seg = (s, e, w, h, dy, col, off = 0) => { const m = (s + e) / 2, p = CITY.at(a, b, m, off); B.box(w, h, e - s + .04, p.x, y(m) + dy, p.z, col, -Math.atan2(y(e) - y(s), e - s), p.h, 0); };
  for (let s = s0; s < s1; s += 3) { const e = Math.min(s1, s + 3); seg(s, e, HW * 2, .2, .07, '#cfcdc5'); seg(s, e, HW * 2 - .22, .04, .17, top); for (const o of [-.68, .68]) seg(s, e, .11, .012, .026, '#dcdcd4', o); }
  for (const s of [s0, s1]) { const p = CITY.at(a, b, s, 0); B.cyl(HW, HW, .2, p.x, y(s) + .07, p.z, '#cfcdc5', 14); B.cyl(HW - .11, HW - .11, .04, p.x, y(s) + .17, p.z, top, 14); }
}
function spread(R, step, f) { for (const [s0, s1] of R) { const n = Math.max(1, Math.floor((s1 - s0 - 3) / step)), d = (s1 - s0 - 3) / n; for (let i = 0; i <= n; i++) f(s0 + 1.5 + i * d); } }
/* Один столб сбивается вместе с лампами и полотнищами, поэтому пишем место сразу в несколько мешей */
const many = L => ({ setMatrixAt(i, m) { for (const [q, k] of L) if (k[i] !== undefined) q.setMatrixAt(k[i], m); }, instanceMatrix: { set needsUpdate(v) { for (const [q] of L) q.instanceMatrix.needsUpdate = v; } } });
function build(sc) {
  ALLR = NC && [].concat(...rampsAll().map(r => r.pts || [])); const solid = new T.MeshLambertMaterial({ vertexColors: true });
  { // аллея
    lenin = new T.Group(); sc.add(lenin); const B = new Batch(), P = {}; for (const k of LENIN) { const [a, b] = k.split('|').map(N), R = runs(a, b); CITY.edge(a, b).mid = CITY.edge(b, a).mid = R.length > 0; for (const r of R) island(B, a, b, r, '#6f9a4c'); spread(R, 6.5, s => { const p = CITY.at(a, b, s, 0), id = Math.floor(p.x / 420); (P[id] = P[id] || []).push([p.x, CITY.HE(a, b, s) + .12, p.z]); }); }
    lenin.add(B.mesh(solid, false, true)); const g = new Batch(); g.cyl(.075, .11, 1.5, 0, .75, 0, '#8a7f72', 6); g.ball(.56, 0, 3.7, 0, '#ffffff', 1, [1, 4.7, 1]); g.ball(.5, 0, 2.5, 0, '#e6eedd', 1, [1, 2.4, 1]); const G = g.geo(), M = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), C = new T.Color();
    for (const id in P) { const L = P[id], m = new T.InstancedMesh(G, M, L.length); m.userData.x = (+id + .5) * 420; m.userData.when = 'new'; m.castShadow = true; m.frustumCulled = false; L.forEach(([x, y, z], i) => { put({ x, z, y, ry: i * 1.7, r: .25, s: .97 + (i * 7 % 5) * .015, i, kind: 'poplar', mesh: m, when: 'new' }); m.setColorAt(i, C.setHSL(.275 + (i * 3 % 4) * .006, .4, .34 + (i * 5 % 3) * .012)); trees++; }); sc.add(m); CITY.env.trees.push(m); }
  }
  { // фонари
    mira = new T.Group(); sc.add(mira); const B = new Batch(), P = []; for (const k of MIRA) { const [a, b] = k.split('|').map(N), R = runs(a, b); CITY.edge(a, b).mid = CITY.edge(b, a).mid = R.length > 0; for (const r of R) island(B, a, b, r, '#a7a59b'); spread(R, 21, s => { const p = CITY.at(a, b, s, 0); P.push([p.x, CITY.HE(a, b, s) + .12, p.z, p.h]); }); }
    mira.add(B.mesh(solid, false, true)); poles = P.length;
    const g = new Batch(), h = new Batch(); g.cyl(.2, .24, .5, 0, .25, 0, '#3d454a', 10); g.cyl(.07, .12, 8.2, 0, 4.1, 0, '#4a5358', 10); g.box(4.4, .09, .09, 0, 8.05, 0, '#4a5358'); for (const q of [-1, 1]) { g.box(.36, .12, .95, q * 2.2, 8.08, 0, '#3d454a'); h.box(.28, .05, .8, q * 2.2, 8, 0, '#ffffff'); for (const y of [4.02, 5.72]) g.box(.86, .04, .04, q * .47, y, 0, '#8d959b'); }
    map = tex(1024, 512, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 1024, 512); }); bm = new T.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .05 }); heads = new T.MeshBasicMaterial({ color: '#c9c9c0' });
    const cloth = k => { const b = new Batch(); [-1, 1].forEach((q, i) => { const u = [(k + i) / 4, 0, (k + i + 1) / 4, 1]; for (const e of [1, -1]) b.quad(q * .48, 4.87, e * .012, 0, e, .78, 1.6, u); }); return b.geo(); };
    const inst = (geo, mat, n, sh) => { const m = new T.InstancedMesh(geo, mat, Math.max(1, n)); m.frustumCulled = false; m.castShadow = !!sh; mira.add(m); return m; }, all = P.map((p, i) => i), F = {}, A = {}; P.forEach((p, i) => { const D = i % 2 ? A : F; D[i] = Object.keys(D).length; });
    const mesh = many([[inst(g.geo(), solid, P.length, true), all], [inst(h.geo(), heads, P.length), all], [inst(cloth(0), bm, Object.keys(F).length), F], [inst(cloth(2), bm, Object.keys(A).length), A]]);
    P.forEach(([x, y, z, ry], i) => put({ x, z, y, ry, r: .2, s: 1, i, kind: 'mast', mesh })); 
  }
}
const _m = new T.Matrix4(), _q = new T.Quaternion(), _Y = new T.Vector3(0, 1, 0);
function put(o) { Object.assign(o, { a: 0, ta: 0 }); CITY.thin.push(o); o.mesh.setMatrixAt(o.i, _m.compose(new T.Vector3(o.x, o.y, o.z), _q.setFromAxisAngle(_Y, o.ry), new T.Vector3(o.s, o.s, o.s))); o.mesh.instanceMatrix.needsUpdate = true; }
const rampsAll = () => CITY.rampsAll || CITY.ramps;
/* Два флага и две рекламы на каждую эпоху */
const ADS = { ussr: [['#c9302c', '#fff3d6', 'ХРАНИТЕ', 'ДЕНЬГИ', 'В СБЕРКАССЕ'], ['#2f5d7a', '#f3ecd6', 'ЧИТАЙТЕ', 'СВЕЖИЕ', 'ГАЗЕТЫ']], n90: [['#1b1d20', '#ffd84a', 'ВИДЕО', 'ПРОКАТ', '24 ЧАСА'], ['#e8872e', '#ffffff', 'РЫНОК', 'НИЗКИЕ', 'ЦЕНЫ']], y2000: [['#169b46', '#ffffff', 'ИНТЕРНЕТ', 'КАФЕ', '1 ЭТАЖ'], ['#0b58c4', '#ffffff', 'НОВЫЙ', 'ГОРОД', 'ОТКРЫТ!']], y2010: [['#5b2a86', '#ffffff', 'КИНО', '«ЗАРЯ»', 'ТЕПЕРЬ 3D'], ['#1d8a99', '#ffffff', 'НА АВТОБУСЕ', 'БЕЗ', 'ПРОБОК']], y2020: [['#f2c230', '#26313a', 'РОВЕР', 'ПРИВЕЗЁТ', 'ОБЕД'], ['#0f766e', '#ffffff', 'ЭЛЕКТРО', 'БУС', 'ЕДЕТ ТИХО']] };
function draw(id) {
  const c = map.image.getContext('2d'), F = 'bold $px "PT Sans Narrow","PT Sans",Arial', W = 256, H = 512, R = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); }; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (id === 'ussr') { for (const x of [0, W]) R(x, 0, W, H, '#c4201c'); c.fillStyle = '#ffd34a'; const star = (X, Y, r) => { c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * .4 : r; c.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } c.fill(); }; star(128, 130, 76); star(384, 130, 76); fitText(c, 'МИРУ', 128, 340, 210, 100, F); fitText(c, 'МИР', 384, 340, 210, 100, F); }
  else { R(0, 0, W / 3 + 1, H, '#ffffff'); R(W / 3, 0, W / 3 + 1, H, '#1c4aa8'); R(W * 2 / 3, 0, W / 3, H, '#d0271d'); R(W, 0, W, H, '#1f5fae'); R(W, 0, W, 40, '#ffffff'); R(W, H - 40, W, 40, '#ffffff'); R(W + 38, 190, 180, 110, '#f2c230'); R(W + 38, 250, 180, 14, '#ffffff'); for (let k = 0; k < 4; k++) R(W + 50 + k * 42, 206, 32, 34, '#26313a'); c.fillStyle = '#1b1c1d'; for (const x of [78, 180]) { c.beginPath(); c.arc(W + x, 302, 20, 0, 7); c.fill(); } c.fillStyle = '#ffffff'; fitText(c, 'СЕВЕРНЫЙ', W + 128, 390, 220, 60, F); }
  (ADS[id] || ADS.y2020).forEach(([bg, fg, ...t], i) => { const x = W * (2 + i); R(x, 0, W, H, bg); c.strokeStyle = fg; c.lineWidth = 8; c.strokeRect(x + 14, 14, W - 28, H - 28); c.fillStyle = fg; t.forEach((s, k) => fitText(c, s, x + 128, 130 + k * 126, 204, k === 1 ? 86 : 72, F)); });
  map.needsUpdate = true;
}
let was = '';
const init0 = CITY.init, era0 = CITY.setEra;
CITY.init = sc => { init0(sc); build(sc); };
CITY.setEra = (id, dark) => { era0(id, dark); if (!lenin) return; lenin.visible = CITY.open; if (was !== id) { was = id; draw(id); } const n = CITY.E.night || 0; bm.emissiveIntensity = .05 + n * .6; heads.color.set(n > .5 ? '#fff0d0' : '#c9c9c0'); };
window.AVENUE = { get trees() { return trees; }, get poles() { return poles; }, runs: () => [...LENIN, ...MIRA].map(k => [k, runs(...k.split('|').map(N))]) };
})();
