/* Сокольническая линия Москвы: настоящие станции от «Сокольников» до «Юго-Западной», как линия шла в 1963 году.
   Подробнее всех сделана «Спортивная»: её отделка повторяет настоящую. Остальные узнаваемы, но проще.
   deep — глубокая станция с пилонами, flat — мелкая с колоннами, lib — один общий свод, river — над рекой. */
(function () {
'use strict';
const PI = Math.PI, W = '#f2f3f0', B = '#26282b';
const I = (id, name, year, y, look, text, o) => Object.assign({ id, name, year, kind: 'msk', side: 'L', y, look, text }, o);
const LINE = { name: 'Сокольническая линия', to: 'Сокольническую', color: '#d8251d', k: 'g', isl: 15, real: 'Москва', only: ['a', 'n', 'r', 'm19'], bridge: 12, starts: [0, 6, 10, 11], STATIONS: [
  I('sokol', 'Сокольники', 1935, -9, 'flat', 'Серо-голубые мраморные колонны', { col: '#8fa0ac', low: '#8a949b', up: '#ece8da', band: '#5d6b75', floor: ['#8d9297', '#5b6066'] }),
  I('krasn', 'Красносельская', 1935, -8, 'flat', 'Один ряд гранёных колонн', { one: true, n: 10, col: '#a8644c', low: '#a5543c', up: '#f0e3b8', band: '#7a3324', floor: ['#9a938a', '#6b655e'] }),
  I('koms', 'Комсомольская', 1935, -8, 'flat', 'Высокий зал с балконами над путями', { high: true, col: '#cfae8c', low: '#c9a878', up: '#f3ead2', band: '#8a5a34', cap: '#b98d3c', floor: ['#b9aea0', '#8a5f52'] }),
  I('kvor', 'Красные Ворота', 1935, -18, 'deep', 'Красный камень и ниши в пилонах', { pyl: '#9c4034', edge: '#e0cfa6', niche: '#dcc79a', low: '#8a3a30', up: '#efe6d0', band: '#6a2a22', vault: 'box', floor: ['#a3493c', '#d9d2c4'], lamp: 'bowl' }),
  I('chist', 'Чистые пруды', 1935, -20, 'deep', 'Серый уральский мрамор', { pyl: '#7d8b95', edge: '#dfe3e4', low: '#5d6a73', up: '#eef0ee', band: '#3f4a52', vault: 'box', floor: ['#8a8f93', '#3d4145'], lamp: 'bowl' }),
  I('lub', 'Лубянка', 1935, -20, 'deep', 'Белый мрамор и тёмный гранит', { pyl: '#eceeed', edge: '#8b98a2', low: '#4d5a66', up: '#e9eced', band: '#333c44', vault: 'plain', floor: ['#9a4a40', '#3a3b3d'], lamp: 'strip' }),
  I('ohot', 'Охотный Ряд', 1935, -14, 'deep', 'Белый мрамор с полуколоннами', { pyl: '#eef0ee', edge: '#9aa4aa', half: true, low: '#a9b0b3', up: '#f1f1ec', band: '#6d777d', vault: 'box', floor: ['#8b8f92', '#55595c'], lamp: 'ball' }),
  I('bibl', 'Библиотека имени Ленина', 1935, -10, 'lib', 'Один просторный свод без колонн', { low: '#3a3632', up: '#ecdba6', band: '#c9a24a', floor: ['#a9a49a', '#5c5853'] }),
  I('krop', 'Кропоткинская', 1935, -11, 'flat', 'Колонны расцветают светом под потолком', { star: true, n: 10, col: '#f0efe9', low: '#e4e2da', up: '#f6f5f0', band: '#b9b5aa', floor: ['#a5514a', '#9b9c9b'] }),
  I('park1', 'Парк культуры', 1935, -10, 'flat', 'Светлые колонны и медальоны на стенах', { medal: true, col: '#cdc5b2', low: '#2f4564', up: '#f1f1ea', band: '#1f2f47', floor: ['#6c6f72', '#3a3d40'] }),
  I('frunz', 'Фрунзенская', 1957, -18, 'deep', 'Кремовый свод, красный мрамор и люстры', { pyl: '#ecebe4', edge: '#8c2f2c', foot: '#8c2f2c', low: B, up: W, band: '#8c2f2c', vault: 'plain', cream: '#f6ecd2', floor: ['#8c3a34', '#2f3032'], lamp: 'chand' }),
  I('sport', 'Спортивная', 1957, -18, 'deep', 'Белый мрамор, зелёный карниз и хрусталь', { sport: true, pyl: '#ffffff', edge: '#2f6b4c', low: B, up: '#fbfbf8', band: B, vault: 'asb', lamp: 'crystal',
    exits: ['УЛИЦА 10-ЛЕТИЯ ОКТЯБРЯ', 'ХАМОВНИЧЕСКИЙ ВАЛ · СТАДИОН «ЛУЖНИКИ»'] }),
  I('vorob', 'Воробьёвы горы', 1959, 9, 'river', 'Стеклянная станция над Москвой-рекой', { msk: true }),
  I('univ', 'Университет', 1959, -16, 'deep', 'Светлый мрамор и спокойный свод', { pyl: '#f0f0ea', edge: '#c9a95a', low: '#3b3f44', up: '#f4efdc', band: '#c9a95a', vault: 'plain', floor: ['#9b9c9a', '#45474a'], lamp: 'strip' }),
  I('vern', 'Проспект Вернадского', 1963, -9, 'flat', 'Светлые колонны и плитка с полосой', { sq: true, col: '#b9cdd0', low: '#3f6f8c', up: '#f2f3ee', band: '#d9b23a', tube: true, floor: ['#8b8f91', '#5f6366'] }),
  I('yugo', 'Юго-Западная', 1963, -8, 'flat', 'Белые колонны и простые линии', { sq: true, col: '#eef0ee', low: '#37536e', up: '#f5f6f3', band: '#37536e', tube: true, floor: ['#96999b', '#6a6e70'] })
], GAPS: [
  { len: 860, curves: [[220, 260, 420, 1, 65]] },
  { len: 780, curves: [[240, 280, 360, -1, 60]] },
  { len: 860, curves: [[180, 260, 340, 1, 55]] },
  { len: 760, curves: [[200, 300, 420, 1, 65]] },
  { len: 780, curves: [[220, 280, 380, -1, 60]] },
  { len: 740, curves: [[210, 260, 340, 1, 55]] },
  { len: 720, curves: [[200, 260, 320, -1, 55]] },
  { len: 760, curves: [[220, 300, 420, 1, 65]] },
  { len: 860, curves: [[260, 300, 400, -1, 65]] },
  { len: 880, curves: [[180, 300, 360, -1, 60]] },
  { len: 840, curves: [[260, 300, 450, 1, 70]] },
  { len: 1300, curves: [[220, 300, 420, 1, 65]], open: 790 },
  { len: 1100, curves: [[420, 320, 400, -1, 65]], openEnd: 130 },
  { len: 980, curves: [[280, 340, 420, 1, 65]] },
  { len: 900, curves: [[260, 320, 450, -1, 70]] }
] };
CFG.LINES.push(LINE);

/* ---------- ОТДЕЛКА ---------- */
let K = null; const TX = {};
const keep = (id, f) => TX[id] = TX[id] && !TX[id].gone ? TX[id] : f();
const spot = (c, n, a, r) => { for (let i = 0; i < n; i++) { c.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '0,0,0'},${r() * a})`; const q = 1 + r() * 4; c.fillRect(r() * 512, r() * 512, q, q); } };
const tile = (c0) => keep('t' + c0, () => K.tex(256, 256, c => { const r = K.rng(3), dark = parseInt(c0.slice(1, 3), 16) < 90; c.fillStyle = dark ? '#0d0e10' : '#c3c6c4'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 64 + 1.5, y = j * 64 + 1.5; c.fillStyle = c0; c.fillRect(x, y, 61, 61); c.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '0,0,0'},${.02 + r() * .05})`; c.fillRect(x, y, 61, 61); c.fillStyle = dark ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.75)'; c.fillRect(x + 4, y + 4, 53, 5); } }, true));
const marble = () => keep('marb', () => K.tex(512, 512, c => { const r = K.rng(17); c.fillStyle = '#f3f4f1'; c.fillRect(0, 0, 512, 512); c.lineCap = 'round'; for (let i = 0; i < 46; i++) { let x = r() * 512, y = r() * 512, a = .5 + r() * .7; c.strokeStyle = `rgba(${r() > .3 ? '120,130,136' : '165,150,128'},${.05 + r() * .16})`; c.lineWidth = .6 + r() * 3.4; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 9; j++) { a += (r() - .5) * .7; x += Math.cos(a) * 26; y += Math.sin(a) * 26; c.lineTo(x, y); } c.stroke(); } c.fillStyle = 'rgba(90,96,100,.38)'; for (const q of [0, 256]) { c.fillRect(0, q, 512, 1.6); c.fillRect(q, 0, 1.6, 512); } }, true));
/* Тиснёные плиты свода */
const asb = () => keep('asb', () => K.tex(256, 256, c => { c.fillStyle = '#f4f2ea'; c.fillRect(0, 0, 256, 256); const fr = (m, l, d, w) => { c.fillStyle = l; c.fillRect(m, m, 256 - 2 * m, w); c.fillRect(m, m, w, 256 - 2 * m); c.fillStyle = d; c.fillRect(m, 256 - m - w, 256 - 2 * m, w); c.fillRect(256 - m - w, m, w, 256 - 2 * m); }; fr(0, '#d3d0c5', '#c6c2b6', 3); fr(14, '#ffffff', '#cbc7bb', 6); fr(34, '#d2cec2', '#ffffff', 5); c.save(); c.translate(128, 128); for (let i = 0; i < 8; i++) { c.rotate(PI / 4); c.fillStyle = i % 2 ? '#dfdbd0' : '#e9e6dc'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(26, -38, 0, -76); c.quadraticCurveTo(-26, -38, 0, 0); c.fill(); c.strokeStyle = '#c4c0b4'; c.lineWidth = 2; c.stroke(); } c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, 15, 0, 7); c.fill(); c.strokeStyle = '#c4c0b4'; c.stroke(); c.restore(); }, true));
const coff = () => keep('coff', () => K.tex(256, 256, c => { c.fillStyle = '#f1ede0'; c.fillRect(0, 0, 256, 256); for (const [m, q] of [[18, '#dad4c4'], [40, '#e9e4d6'], [62, '#d6d0c0'], [78, '#f3efe4']]) { c.fillStyle = q; c.fillRect(m, m, 256 - 2 * m, 256 - 2 * m); } }, true));
/* Пол «Спортивной»: чёрный, серый и красный гранит */
const granite = () => keep('gran', () => K.tex(512, 512, c => { const r = K.rng(8); c.fillStyle = '#8d9092'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#242628'; c.fillRect(0, 0, 512, 64); c.fillRect(0, 0, 64, 512); c.fillStyle = '#8e3a32'; c.fillRect(0, 0, 64, 64); const D = (q, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(288, 288 - q); c.lineTo(288 + q, 288); c.lineTo(288, 288 + q); c.lineTo(288 - q, 288); c.fill(); }; D(168, '#a9acad'); D(104, '#8e3a32'); D(52, '#242628'); spot(c, 5200, .17, r); c.fillStyle = 'rgba(20,20,20,.3)'; for (const q of [64, 288]) { c.fillRect(0, q, 512, 1.5); c.fillRect(q, 0, 1.5, 512); } }, true));
const chess = (a, b) => keep('c' + a + b, () => K.tex(512, 512, c => { const r = K.rng(6); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? a : b; c.fillRect(i * 128, j * 128, 127, 127); } spot(c, 2600, .1, r); }, true));
const FONT = '"PT Sans Narrow","Arial Narrow",Arial,sans-serif';
/* Буквы на стене без подложки */
const letters = (t, col) => K.tex(1024, 128, c => { c.clearRect(0, 0, 1024, 128); c.textAlign = 'center'; c.textBaseline = 'middle'; if ('letterSpacing' in c) c.letterSpacing = '10px'; c.fillStyle = 'rgba(0,0,0,.22)'; K.fitText(c, t.toUpperCase(), 515, 71, 960, 92, `700 $px ${FONT}`); c.fillStyle = col; K.fitText(c, t.toUpperCase(), 512, 67, 960, 92, `700 $px ${FONT}`); });
/* Лента линии на путевой стене: где мы и что дальше. rev — для встречного пути */
const strip = (i, rev) => K.tex(2048, 200, c => { const S = LINE.STATIONS, n = S.length; c.fillStyle = '#ffffff'; c.fillRect(0, 0, 2048, 200); c.fillStyle = LINE.color; c.fillRect(70, 50, 1908, 12); S.forEach((s, j) => { const p = rev ? j : n - 1 - j, /* куда едет поезд, туда и лента */ x = 80 + 1888 * p / (n - 1), me = j === i, past = rev ? j > i : j < i; c.beginPath(); c.arc(x, 56, me ? 22 : 13, 0, 7); c.fillStyle = me ? LINE.color : '#ffffff'; c.fill(); c.lineWidth = 7; c.strokeStyle = past ? '#aeb3b7' : LINE.color; c.stroke(); c.fillStyle = past ? '#9aa0a4' : '#1d2430'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = s.name.split(' '), L = w.length > 2 ? [w[0], w.slice(1).join(' ')] : w; L.forEach((t, q) => { c.font = `${me ? 700 : 400} ${me ? 30 : 25}px ${FONT}`; c.fillText(t, Math.min(1975, Math.max(72, x)), 106 + q * 30, 124); }); }); });
/* Указатель под сводом */
const board = (t, side, n) => K.tex(1024, 128, c => { c.fillStyle = '#1f2937'; c.fillRect(0, 0, 1024, 128); c.fillStyle = '#2f9e5b'; c.fillRect(side > 0 ? 896 : 0, 0, 128, 128); c.fillStyle = '#ffffff'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = `700 92px ${FONT}`; c.fillText('↑', side > 0 ? 960 : 64, 66); c.textAlign = 'left'; const x = side > 0 ? 36 : 164; c.font = `700 40px ${FONT}`; c.fillText('ВЫХОД В ГОРОД' + (n ? ' ' + n : ''), x, 38); K.fitText(c, t, x, 89, 820, 44, `400 $px ${FONT}`); });

/* ---------- СТАНЦИЯ ---------- x — что даёт world.js. Возвращает материал пола */
function build(x) {
  K = window.KIT; const T = THREE, { Batch, mat } = K, { g, S, G, st, X0, X1, iw, L, opp, PH, sh, ext, bench, ceil, vault } = x, mz = -L / 2, o = st, side = [1, -1], n = Math.round(L / 8), zc = i => -4 - 8 * i, at = e => iw + e;
  const layers = [], lay = (map, lit = .95, m = {}) => { const b = new Batch(lit); layers.push([b, Object.assign({ map }, m)]); return b; }, scale = (b, k) => { for (let i = 0; i < b.u.length; i++) b.u[i] *= k; };
  const wall = (b, y0, y1, U) => { b.quad(X1, (y0 + y1) / 2, mz, -1, 0, L, y1 - y0, [0, y0 / U, L / U, y1 / U]); b.quad(X0, (y0 + y1) / 2, mz, 1, 0, L, y1 - y0, [0, y0 / U, L / U, y1 / U]); };
  const line = (y, h, c, t = .03) => { S.box(t, h, L, X1 - t / 2, y, mz, c); S.box(t, h, L, X0 + t / 2, y, mz, c); };
  const tv = (b, cx, hw, y0, rise, k, U) => { let u = 0; for (let i = 0; i < k; i++) { const a = PI * i / k, c = PI * (i + 1) / k, p = [cx + Math.cos(a) * hw, y0 + Math.sin(a) * rise], q = [cx + Math.cos(c) * hw, y0 + Math.sin(c) * rise], w = u + Math.hypot(q[0] - p[0], q[1] - p[1]); b.face([p[0], p[1], -L], [p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], -L], '#ffffff', undefined, [L / U, u / U, 0, u / U, 0, w / U, L / U, w / U]); u = w; } };
  const sayName = (y, col, w = 6.4, h = .8) => { const b = new Batch(1.05); for (const z of [-16, -52, -88]) { b.quad(X1 - .045, y, z, -1, 0, w, h); b.quad(X0 + .045, y, z, 1, 0, w, h); } g.add(b.mesh(mat({ map: letters(st.name, col), transparent: true, depthWrite: false }))); };
  const scheme = y => { for (const [X, e, rev] of [[X1, -1, false], [X0, 1, true]]) { const b = new Batch(1.05); for (const z of [-34, -70]) { b.quad(X + e * .05, y, z, e, 0, 9.2, .9); S.box(.04, .96, 9.28, X + e * .02, y, z, '#b9bfc2'); } g.add(b.mesh(mat({ map: strip(st.i, rev) }))); } };
  const top = o.look === 'deep' ? 3.45 : 3.3;
  if (o.look !== 'river') { wall(lay(tile(o.up)), 1.95, top + .1, .6); wall(lay(tile(o.low)), -.2, 1.95, .6); line(1.95, .07, o.band); }

  if (o.look === 'deep') { // глубокая: три свода, между ними пилоны с проходами
    const hall = 2.7, th = 2.27, P = lay(o.sport || o.pyl[1] === 'e' || o.pyl[1] === 'f' ? marble() : null, .97), arch = new T.Path(); arch.moveTo(-1.6, PH - .09); arch.lineTo(-1.6, 2.75); arch.absellipse(0, 2.75, 1.6, .62, PI, 0, true); arch.lineTo(1.6, PH - .09); arch.closePath();
    const geo = ext(sh([[-4, PH - .1], [4, PH - .1], [4, 3.9], [-4, 3.9]], [arch]), th);
    for (const e of side) for (let i = 0; i < n; i++) P.at(geo, o.sport ? '#ffffff' : o.pyl, e > 0 ? iw + hall : iw - hall - th, 0, zc(i), 0, PI / 2); scale(P, .42);
    const faces = [[iw + hall, -1], [iw + hall + th, 1], [iw - hall, 1], [iw - hall - th, -1]]; // грани пилонов: x и куда смотрит
    for (const [X, e] of faces) { const inner = Math.abs(X - iw) < 3; S.box(.1, .1, L, X + e * .05, 3.86, mz, o.sport ? '#e8e9e4' : o.edge); for (let i = 0; i <= n; i++) { const z = -8 * i, w = i && i < n ? 4.8 : 2.4, c = i ? i < n ? z : z + 1.2 : z - 1.2, q = X + e * .04;
      S.box(.1, .26, w, q, PH + .13, c, o.foot || (o.sport ? '#1f2123' : '#3c3d3f'));
      if (o.sport) { S.box(.12, .4, w + .02, X + e * .05, 3.56, c, '#2f6b4c'); S.box(.15, .05, w + .06, X + e * .06, 3.78, c, '#dfe3dc'); S.box(.15, .05, w + .06, X + e * .06, 3.34, c, '#dfe3dc'); for (let d = -w / 2 + .3; d < w / 2; d += .6) S.box(.125, .3, .035, X + e * .05, 3.56, c + d, '#4f8d6b'); }
      else { S.box(.08, .2, w, q, 3.6, c, o.edge); for (const d of [-w / 2 + .1, w / 2 - .1]) S.box(.07, 2.1, .16, q, PH + 1.3, c + d, o.edge); }
      if (i && i < n) { if (o.niche && inner) { S.box(.04, 1.9, 1.5, X + e * .03, 2.35, z, o.niche); G.box(.05, .06, 1.3, X + e * .05, 3.2, z, '#ffe6b0'); } if (o.half) for (const d of [-1.5, 1.5]) S.cyl(.34, .36, 2.3, X + e * .02, PH + 1.35, z + d, '#dfe2e1', 12);
        if (o.lamp === 'crystal') crystal(S, G, X, e, 2.72, z); else if (o.lamp === 'ball') { S.box(.16, .05, .05, X + e * .1, 2.75, z, '#b9a15c'); G.ball(.19, X + e * .3, 2.8, z, '#fff3d6', 2); } } } }
    const VC = o.cream || '#f5f3ec', dec = o.vault === 'asb' ? asb() : o.vault === 'box' ? coff() : null, V = lay(dec, o.sport ? 1 : .96), U = o.vault === 'asb' ? 1.05 : 1.5;
    tv(V, iw, hall + .15, 3.85, 2.35, 18, U); for (const c of [(iw + hall + th + X1) / 2, (iw - hall - th + X0) / 2]) tv(V, c, (X1 - iw - hall - th) / 2 + .08, 3.5, 1.75, 14, U); if (!dec) for (let i = 0; i < V.c.length; i += 3) { const c = new T.Color(VC); V.c[i] = c.r; V.c[i + 1] = c.g; V.c[i + 2] = c.b; }
    line(3.5, .2, o.sport ? '#e8e9e4' : o.edge, .14);
    for (const e of side) { S.box(.3, .14, L, iw + e * (hall - .08), 3.98, mz, '#efece2'); G.box(.1, .03, L - 1, iw + e * (hall - .12), 4.07, mz, '#fff6df'); }
    if (o.lamp === 'chand') for (let i = 0; i <= n; i += 2) { const z = Math.min(-3, Math.max(-L + 3, -8 * i)); S.cyl(.03, .03, 1.1, iw, 5.6, z, '#b08a3a', 6); S.cyl(.12, .3, .3, iw, 4.95, z, '#c59a42', 10); for (let j = 0; j < 8; j++) { const a = j * PI / 4, X = iw + Math.cos(a) * .85, Z = z + Math.sin(a) * .85; S.box(.85, .05, .05, iw + Math.cos(a) * .42, 4.92, z + Math.sin(a) * .42, '#c59a42', 0, -a); G.cyl(.13, .07, .3, X, 5.06, Z, '#fff2d0', 8); } }
    if (o.lamp === 'bowl') for (let i = 0; i < n; i++) { const z = zc(i); S.cyl(.03, .03, .7, iw, 5.85, z, '#9c7c3a', 5); G.ball(.34, iw, 5.35, z, '#fff0cc', 2, [1, .62, 1]); S.cyl(.36, .36, .05, iw, 5.38, z, '#9c7c3a', 14); for (const c of [-1.1, opp + 1.1]) G.ball(.17, c, 5.05, z, '#fff0cc', 1); }
    if (o.lamp === 'strip' || o.lamp === 'ball') for (const c of [iw, -1.1, opp + 1.1]) for (let z = -3; z > -L; z -= 5) G.box(c === iw ? .5 : .24, .07, 3, c, c === iw ? 6.08 : 5.14, z, '#fbfaf2');
    if (o.sport) for (const c of [-1.1, opp + 1.1]) for (let z = -4; z > -L; z -= 8) { S.cyl(.2, .26, .08, c, 5.14, z, '#b99645', 12); G.ball(.2, c, 5.04, z, '#fff8e8', 2, [1, .6, 1]); }
    sayName(2.85, o.sport ? '#3a3f43' : '#33363a'); scheme(2.45 - .1);
    for (let i = 1; i < n; i += o.sport ? 1 : 2) { const z = -8 * i; for (const e of side) { const X = iw + e * (hall - .42); S.box(.52, .09, 2.5, X, PH + .46, z, '#8a5a34'); S.box(.07, .46, 2.5, iw + e * (hall - .14), PH + .8, z, '#8a5a34'); for (const d of [-1.05, 1.05]) S.box(.46, .42, .14, X, PH + .21, z + d, o.sport ? '#dfe1dd' : '#56585a'); } }
    // указатели: вперёд и назад по залу
    if (o.exits) for (const [z, d, t, k] of [[-20, 1, o.exits[1], 1], [-84, 1, o.exits[1], 1], [-24, -1, o.exits[0], 2], [-88, -1, o.exits[0], 2]]) { const b = new Batch(1.1); b.quad(iw, 4.25, z + d * .06, 0, d, 4.2, .52); g.add(b.mesh(mat({ map: board(t, d) }))); { const q = new Batch(1.1); q.quad(iw, 4.25, z - d * .06, 0, -d, 4.2, .525); g.add(q.mesh(mat({ map: K.tex(1024, 128, c => { c.fillStyle = '#1f2937'; c.fillRect(0, 0, 1024, 128); c.fillStyle = LINE.color; c.fillRect(0, 0, 26, 128); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 84px ${FONT}`; c.fillText('СПОРТИВНАЯ', 520, 68); }) }))); } S.box(4.3, .6, .08, iw, 4.25, z, '#39424c'); for (const e of [-1.7, 1.7]) S.cyl(.02, .02, 1.5, iw + e, 5.1, z, '#8f979c', 5); }
    if (o.sport) for (const z of [-30.6, -73.4]) { S.cyl(.3, .34, .12, iw, PH + .06, z, '#3a3f45', 14); S.box(.42, 1.9, .3, iw, PH + 1.05, z, '#d8dcde'); S.box(.44, .3, .32, iw, PH + 1.86, z, LINE.color); for (const e of side) { G.cyl(.06, .06, .03, iw, PH + 1.35, z + e * .16, '#ff5a4a', 12, PI / 2); G.box(.24, .2, .02, iw, PH + 1.62, z + e * .16, '#bfe3ff'); } }
  } else if (o.look === 'flat') { // мелкая: колонны и плоский потолок
    const H = o.high ? 6.4 : 5, C = lay(/^#[ef]/.test(o.col) ? marble() : null, .96); wall(lay(tile(o.up)), 3.3, H, .6); ceil(X0, X1, H, '#f3f1e8'); line(H - .15, .3, '#e2dfd2', .12);
    const rows = o.one ? [0] : [-3.1, 3.1], Z = o.one ? 7 : 6.5; for (let z = -5; z > -L + 3; z -= Z) { S.box(X1 - X0, .34, .6, (X0 + X1) / 2, H - .17, z, '#e9e6da');
      for (const e of rows) { const X = iw + e, h = H - PH - .36; if (o.sq || o.medal || !o.n && !o.high) { C.box(o.sq ? .62 : .84, h, o.sq ? .62 : .84, X, PH + h / 2, z, o.col); S.box(1, .24, 1, X, PH + .12, z, '#4a4c4e'); S.box(1.05, .18, 1.05, X, H - .43, z, '#f3f1e8'); } else { C.cyl(o.star ? .44 : .46, o.star ? .36 : .5, h, X, PH + h / 2, z, o.col, o.n || 12); S.cyl(.62, .66, .2, X, PH + .1, z, '#4a4c4e', o.n || 12); if (o.cap) { S.cyl(.74, .5, .5, X, H - .6, z, o.cap, 12); S.cyl(.52, .52, .1, X, H - .95, z, o.cap, 12); } if (o.star) { S.cyl(1.25, .44, .9, X, H - .5, z, '#faf9f4', 5); G.cyl(1.5, 1.5, .05, X, H - .03, z, '#fff7e2', 5); for (let j = 0; j < 5; j++) { const a = j * PI * .4 + .31; G.box(.1, .05, .9, X + Math.sin(a) * .85, H - .4, z + Math.cos(a) * .85, '#fff3d0', -.5, a); } } } }
      if (!o.star && !o.tube) for (const c of [iw, -1.2, opp + 1.2]) { S.cyl(.03, .03, .4, c, H - .2, z - Z / 2, '#a5883f', 5); G.ball(.27, c, H - .5, z - Z / 2, '#fff1cf', 2); } }
    if (!o.one) for (const e of rows) S.box(.6, .36, L, iw + e, H - .18, mz, '#e9e6da'); else S.box(.7, .36, L, iw, H - .18, mz, '#e9e6da');
    if (o.tube) for (const c of [iw - 1.2, iw + 1.2, -1.3, opp + 1.3]) for (let z = -2.5; z > -L; z -= 4) G.box(.2, .07, 3, c, H - .06, z, '#f6fbff');
    if (o.high) for (const e of side) { const X = iw + e * 5.9; S.box(1.5, .18, L - 14, X, 4.1, mz, '#efe5cf'); for (const d of [-.72, .72]) { S.box(.06, .08, L - 14, X + d, 5.06, mz, '#b98d3c'); for (let z = -8; z > -L + 8; z -= .8) S.box(.05, .86, .05, X + d, 4.62, z, '#b98d3c'); } for (let z = -11.5; z > -L + 8; z -= 6.5) S.box(2.9, .14, .3, iw + e * 4.55, 4.02, z, '#e3d3b4'); }
    if (o.medal) for (let z = -8; z > -L + 4; z -= 12) for (const [X, e] of [[X1 - .03, -1], [X0 + .03, 1]]) { S.cyl(.62, .62, .07, X, 3.95, z, '#dcdcd4', 26, 0, 0, PI / 2); S.cyl(.52, .52, .1, X, 3.95, z, '#f6f6f0', 26, 0, 0, PI / 2); S.ball(.15, X + e * .05, 4.16, z, '#dcdcd4', 1, [.4, 1, 1]); S.ball(.26, X + e * .05, 3.82, z, '#dcdcd4', 1, [.3, 1.2, .8]); }
    for (let z = -11.5; z > -L + 6; z -= 19.5) if (o.one) bench(S, iw - 1.4, z, '#7a4a28'); else bench(S, iw, z, '#7a4a28'); sayName(2.95, '#33363a'); scheme(2.4);
  } else if (o.look === 'lib') { // один свод от стены до стены
    vault(S, (X0 + X1) / 2, (X1 - X0) / 2, 3.3, 3.5, 0, -L, '#f3ecd6', 20); const A = (X0 + X1) / 2, R = (X1 - X0) / 2; line(3.3, .26, '#d9c48a', .2);
    for (let z = -4; z > -L; z -= 8) for (const a of [.3, .5, .7]) { const X = A + Math.cos(PI * a) * R * .985, Y = 3.3 + Math.sin(PI * a) * 3.42; S.cyl(.95, .95, .12, X, Y, z, '#e0cf9c', 24, 0, 0, (a - .5) * PI * .4); G.cyl(.72, .72, .16, X, Y - .03, z, '#fff3cf', 24, 0, 0, (a - .5) * PI * .4); }
    for (let z = -12; z > -L + 6; z -= 16) { S.box(1, .5, 3.4, iw, PH + .25, z, '#4a4640'); S.box(1.1, .08, 3.5, iw, PH + .53, z, '#8a5a34'); S.cyl(.05, .07, 2.4, iw, PH + 1.7, z, '#8f7434', 8); G.ball(.24, iw, PH + 3.05, z, '#fff1cf', 2); } sayName(2.85, '#3a3022', 8.4); scheme(2.35);
  } else { // над рекой: стекло с двух сторон
    const gl = new Batch(1), H = 5.4; for (const [X, e] of [[X0, -1], [X1, 1]]) { gl.box(.05, 4.1, L, X, 3.1, mz, '#bfe4ee'); S.box(.14, 1.1, L, X, .55, mz, '#8f999e'); for (let z = 0; z >= -L; z -= 4) S.box(.12, 4.4, .12, X, 3.1, z, '#e6ebed'); for (const y of [1.15, 3.1, 5.2]) S.box(.1, .09, L, X, y, mz, '#e6ebed'); S.box(1.2, .3, L, X + e * .2, H, mz, '#cfd6d9'); }
    const m = gl.mesh(mat({ transparent: true, opacity: .15, depthWrite: false })); m.renderOrder = 2; g.add(m); S.box(X1 - X0 + 2, .25, L, (X0 + X1) / 2, H + .2, mz, '#eef1f2'); S.box(X1 - X0 + 1, 1.2, L, (X0 + X1) / 2, -1, mz, '#a9b0b3');
    const C = lay(marble(), 1); for (let z = -6; z > -L + 2; z -= 7.6) { for (const e of side) { C.box(.6, H - PH, .6, iw + e * 3.3, (H + PH) / 2, z, '#ffffff'); S.box(.72, .2, .72, iw + e * 3.3, PH + .1, z, '#5b6066'); } S.box(X1 - X0, .2, .4, (X0 + X1) / 2, H, z, '#dfe4e6'); }
    for (const c of [iw - 1.4, iw + 1.4]) G.box(.3, .06, L - 2, c, H + .03, mz, '#fbfdff'); for (let z = -9.8; z > -L + 6; z -= 15.2) { S.box(.5, .9, 2.4, iw, PH + .45, z, '#6d777d'); S.box(.4, .9, 2.2, iw, PH + 1.35, z, '#cfe2e8'); S.box(.54, .06, 2.44, iw, PH + 1.83, z, '#6d777d'); bench(S, iw + 2, z - 7.6, '#8a5a34'); bench(S, iw - 2, z - 7.6, '#8a5a34'); }
    const b = new Batch(1.1); for (const z of [-22, -52, -82]) for (const [X, e] of [[X1 - .1, -1], [X0 + .1, 1]]) { b.quad(X, 4.5, z, e, 0, 5.6, .7); S.box(.05, .76, 5.7, X - e * .04, 4.5, z, '#39424c'); } g.add(b.mesh(mat({ map: K.tex(1024, 128, c => { c.fillStyle = LINE.color; c.fillRect(0, 0, 1024, 128); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; K.fitText(c, st.name.toUpperCase(), 512, 68, 960, 94, `700 $px ${FONT}`); }) })));
  }
  if (o.look !== 'river') ends(x, S, G, lay);
  for (const [b, m] of layers) if (!b.empty) { if (!m.map) delete m.map; g.add(b.mesh(mat(m))); }
  return o.look === 'river' ? chess('#a9adb0', '#8b9094') : o.sport ? granite() : chess(...o.floor);
}
/* Хрустальный светильник на пилоне: латунная розетка и гранёные чаши, по ним висят подвески */
function crystal(S, G, X, e, y, z) {
  const c = X + e * .2; S.box(.04, .74, .16, X + e * .02, y, z, '#b98f3e'); S.box(.06, .12, .26, X + e * .03, y - .22, z, '#d1a850'); S.box(.2, .035, .035, X + e * .12, y - .26, z, '#c59a42'); S.ball(.045, c, y - .36, z, '#d1a850', 1); S.cyl(.11, .04, .07, c, y - .29, z, '#c59a42', 12); S.cyl(.125, .125, .025, c, y + .005, z, '#d1a850', 12); S.cyl(.02, .05, .09, c, y + .4, z, '#c59a42', 8);
  for (const [h, a, b, k] of [[-.13, .15, .1, .24], [.11, .125, .15, .2], [.28, .07, .125, .14]]) G.cyl(a, b, k, c, y + h, z, '#fff7e6', 10);
  for (const [h, R, n, q] of [[-.03, .165, 12, '#e3f1fb'], [-.16, .135, 10, '#f4fbff'], [.17, .155, 12, '#e3f1fb'], [.03, .15, 10, '#cfe4f4']]) for (let j = 0; j < n; j++) { const a = j * Math.PI * 2 / n; G.ball(.021, c + Math.cos(a) * R, y + h, z + Math.sin(a) * R, q, 0, [1, 2.6, 1]); }
}
/* Торцы: у глубоких станций эскалаторы в обе стороны, у мелких лестница */
const DOOR = { deep: [2.45, 3.3, 2], flat: [2.3, 2.9, .9], lib: [2.3, 2.9, .9] };
function ends(x, S, G, lay) {
  const { st, iw, L, PH, vault } = x, [w, h, r] = DOOR[st.look], deep = st.look === 'deep', up = deep ? 13 : 5, a = deep ? .577 : .5;
  for (const [z0, d] of [[0, 1], [-L, -1]]) { const M = lay(marble(), .92), E = new K.Batch(1.15), far = up / a, lx = Math.hypot(up, far), ry = d > 0 ? 1 : -1, flat = 3, zz = t => z0 + d * t;
    const P = (t, y) => [t < flat ? y : y + (t - flat) * a, zz(t)]; for (const e of [-1, 1]) { const X = iw + e * w, q = [[0, PH], [flat, PH], [flat + far, PH]].map(([t, y]) => P(t, y)); for (let i = 0; i < 2; i++) { const [y0, za] = q[i], [y1, zb] = q[i + 1], f = [[X, y0 - .2, za], [X, y1 - .2, zb], [X, y1 + h, zb], [X, y0 + h, za]], uv = [0, 0, 8, 0, 8, 1.5, 0, 1.5]; M.face(...f, '#ffffff', .9, uv); M.face(f[1], f[0], f[3], f[2], '#ffffff', .9, uv); } }
    for (let i = 0; i < 10; i++) { const A = Math.PI * i / 10, B = Math.PI * (i + 1) / 10, p = [iw + Math.cos(A) * w, Math.sin(A) * r], q = [iw + Math.cos(B) * w, Math.sin(B) * r]; for (const [t0, t1] of [[0, flat], [flat, flat + far]]) { const [y0, za] = P(t0, PH + h - .3), [y1, zb] = P(t1, PH + h - .3), f = [[p[0], y0 + p[1], za], [p[0], y1 + p[1], zb], [q[0], y1 + q[1], zb], [q[0], y0 + q[1], za]]; S.face(...f, '#f3f1ea', .85); S.face(f[1], f[0], f[3], f[2], '#f3f1ea', .85); } }
    S.box(w * 2, .1, flat + .1, iw, PH - .06, zz(flat / 2), '#7f8386'); S.box(w * 2, h + 3, .2, iw, PH + up + 1.6, zz(flat + far), '#e9e7df'); G.box(w * 1.6, 1.4, .1, iw, PH + up + 1.5, zz(flat + far - .2), '#dff0ff');
    const tilt = -d * Math.atan(a), ym = PH + up / 2, zm = zz(flat + far / 2);
    if (deep) { const n = st.sport && d < 0 ? 4 : 3, p = w * 2 / n; for (let i = 0; i < n; i++) { const X = iw - w + p * (i + .5); E.box(p - .34, .1, lx, X, ym - .1, zm, '#5d646a', tilt); for (let t = 0; t < far - .3; t += .8) E.box(p - .36, .06, .36, X, PH + .04 + t * a, zz(flat + t), t % 1.6 < .8 ? '#8d949a' : '#70777d'); E.box(p - .36, .04, .7, X, PH + .02, zz(flat - .5), '#c9b03a'); }
      for (let i = 0; i <= n; i++) { const X = iw - w + p * i; E.box(.3, .9, lx, X, ym + .35, zm, '#a9774a', tilt); E.box(.1, .07, lx, X - .09, ym + .9, zm, '#17181a', tilt); E.box(.1, .07, lx, X + .09, ym + .9, zm, '#17181a', tilt); if (i && i < n) for (let t = 1.5; t < far; t += 3.2) { S.cyl(.035, .05, 1, X, PH + 1.35 + t * a, zz(flat + t), '#b08a3a', 6); G.ball(.17, X, PH + 1.95 + t * a, zz(flat + t), '#fff3d4', 1); } }  x.g.add(E.mesh(K.mat())); }
    else { for (let t = 0; t < far; t += .32) S.box(w * 2, .17, .34, iw, PH + .02 + t * a, zz(flat + t), '#8f9396'); for (const e of [-1, 0, 1]) S.box(.07, .07, lx, iw + e * (w - .15), ym + .95, zm, '#9aa2a6', tilt); for (let t = 1; t < far; t += 3) G.box(1.2, .06, .3, iw, PH + h + r - .5 + t * a, zz(flat + t), '#fff6e2'); }
  }
}
window.MOSCOW = { build, LINE, hole(T, st, iw, PH) { const [w, h, r] = DOOR[st.look] || [2, 2.6, .8], p = new T.Path(), y = PH + h - .3; p.moveTo(iw - w, PH - .1); p.lineTo(iw - w, y); p.absellipse(iw, y, w, r, Math.PI, 0, true); p.lineTo(iw + w, PH - .1); p.closePath(); return p; },
  /* Берега у «Воробьёвых гор»: стадион «Лужники» со стороны «Спортивной», лес и высотка университета на другом берегу */
  banks(O, L, r, tree) {
    const X = -185, Z = 62; O.cyl(104, 104, 20, X, 8, Z, '#efe6d2', 48); for (let i = 0; i < 48; i++) { const a = i * PI / 24; O.box(1.5, 20, 1.5, X + Math.cos(a) * 105, 8, Z + Math.sin(a) * 105, '#d9cbaa'); } O.cyl(112, 109, 3.4, X, 20, Z, '#f7f8f8', 48); O.cyl(60, 111, 9, X, 26, Z, '#dde5ea', 48); O.cyl(58, 60, 1.6, X, 31, Z, '#a9bac4', 48); for (const [dx, dz] of [[-52, -30], [52, -30], [-52, 30], [52, 30]]) O.box(1, 16, 1, X + dx, 36, Z + dz, '#b9c3c9');
    for (const [x, q, k] of [[-150, 130, .34], [60, 150, .36], [250, 130, .34], [-350, 140, .32], [430, 140, .32]]) O.ball(q, x, -8, -L - 118, '#5f8f48', 2, [1.2, k, .62]);
    for (let i = 0; i < 130; i++) { const x = (r() - .5) * 760, t = r(), z = -L + 4 - t * 60, y = 1 + t * 27; if (Math.abs(x + 9) < 34 && t < .5) continue; const k = 4 + r() * 5; O.ball(k, x, y + 2, z, ['#4f8a3f', '#5f9a45', '#3f7a42', '#7aa84e'][i % 4], 1); }
    const U = 150, V = -L - 330, C = '#e9dec4', D = '#d3c4a0'; O.box(190, 46, 40, U, 50, V, C); for (const e of [-1, 1]) { O.box(34, 74, 44, U + e * 92, 64, V, C); O.box(22, 22, 30, U + e * 92, 112, V, D); O.cyl(.6, 6, 26, U + e * 92, 134, V, '#c9b98e', 8); } O.box(64, 96, 48, U, 78, V, C); O.box(46, 50, 40, U, 148, V, D); O.box(30, 26, 30, U, 184, V, C); O.cyl(1, 11, 46, U, 218, V, '#cdbd92', 8); O.ball(3.4, U, 243, V, '#e0b84a', 1);
    for (const [x, w, y0, y1] of [[U, 64, 34, 124], [U, 190, 30, 70]]) for (let y = y0; y < y1; y += 6) O.box(w + .4, 1.6, 48.6, x, y, V, '#a79a7c');
  } };
})();
