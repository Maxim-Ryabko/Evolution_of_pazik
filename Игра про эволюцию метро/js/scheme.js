/* Схема метро: рисуется по веткам из config.js. at — [x, y, сторона подписи] для каждой станции, d — ход линии. */
(function () {
'use strict';
const PT = (deg, r = 0) => { const a = deg * Math.PI / 180; return [Math.round(600 + (283.5 + r) * Math.cos(a)), Math.round(400 + (223.5 + r) * Math.sin(a))]; };
/* Там, где ветка идёт вместе с кольцом, она рисуется рядом с ним, чуть внутри */
const arc = (a, b, cw) => `L${PT(a, -6.5)}A277 217 0 0 ${cw} ${PT(b, -6.5)}`;
const WAY = [
  { d: 'M190 770V676L' + PT(150) + arc(150, 232, 1), at: [[190, 770, 'r'], [190, 695, 'r'], [272, 594, 'r', 32], [...PT(150), 'r', 34], [...PT(180), 'r', 34], [...PT(232), 't', -46, -4]] },
  { d: 'M480 770V602' + arc(115, 65, 0) + 'L720 602V770', at: [[480, 770, 'r'], [480, 700, 'r'], [...PT(115), 'l', 28, 36], [...PT(65), 'r', 28, 36], [720, 700, 'r'], [720, 770, 'r']] },
  { d: 'M' + PT(-62) + arc(-62, 38, 1) + `L${PT(38)}L945 660V770`, at: [[...PT(-62), 'r', 22, -36], [...PT(-32), 'r', 34], [...PT(0), 'r', 34], [...PT(38), 'l', 32, -22], [945, 690, 'r'], [945, 770, 'r']] },
  { d: 'M890 400A290 230 0 1 1 310 400A290 230 0 1 1 890 400Z' },
  { d: 'M' + PT(232) + 'Q510 282 600 282H1820', at: [null, null, ...[1120, 1295, 1470, 1645, 1820].map(x => [x, 282, 't'])] },
  { d: 'M720 770V830Q720 870 760 870H905Q945 870 945 830V770H1770Q1820 770 1820 720V282', at: [null, [832, 870, 'r', -40, 42], null, [1170, 770, 't'], [1395, 770, 't'], [1620, 770, 't'], null] },
  { d: 'M110 1085H1840', at: Array.from({ length: 16 }, (_, i) => [Math.round(110 + i * 1730 / 15), 1085, 't', i ? i < 15 ? 0 : -14 : 14, i % 2 ? 88 : 0]) }
];
/* Год схемы. В отдельной игре открыто всё. В городе из игры про автобусы показываем, что уже работает, а что ещё строят:
   до 2000 года есть только начало Речной, в 2000-м открыли остальное, в 2014-м Кольцевую, в 2024-м Балтийскую и Приморскую. Строящееся — пунктиром, с годом открытия */
const HALF = 'M190 770V676L' + PT(150), NORTH = ['vokzal', 'pobeda', 'park', 'orbita'];
function svg(year) {
  const F = 'font-family="PT Sans Narrow,Arial Narrow,Arial,sans-serif"', TOWN = window.CITY, Y = year || TOWN && TOWN.Y, L = (TOWN ? TOWN.FULL : CFG.LINES).filter(l => !Y || !l.real), RED = L[6], VH = RED ? 1190 : 950, t = (x, y, s, size, o = '') => `<text x="${x}" y="${y}" font-size="${size}" ${o}>${s}</text>`;
  const born = (l, s) => !Y ? s.year : l.from || (NORTH.includes(s.id) ? s.year : 2000), done = (l, s) => !Y || born(l, s) <= Y, ready = l => l.STATIONS.some(s => done(l, s)), swap = (l, s) => L.some(q => q !== l && q.STATIONS.some(z => z.name === s.name && done(q, z))) && done(l, s), dash = 'stroke-dasharray="26 15"', grey = '#8a929c';
  let h = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1950 ${VH}" ${F} fill="#1d2430" role="img" aria-label="Схема метро"><rect width="1950" height="${VH}" fill="#f7f8f6"/>`;
  h += `<path d="M-20 372C160 430 330 368 520 402S900 372 1220 420S1600 380 1980 440" fill="none" stroke="#bfdff0" stroke-width="66"/>` + t(600, 411, 'Река', 24, 'fill="#5b93b3" font-style="italic" text-anchor="middle"');
  h += t(60, 88, 'Схема метро', 52, 'font-weight="700"') + (Y ? t(1890, 92, Y + ' год', 60, 'font-weight="700" text-anchor="end"') : ''); if (RED) h += `<path d="M40 940H1910" stroke="#d5d9dc" stroke-width="3"/><path d="M62 982h46" stroke="${RED.color}" stroke-width="11" stroke-linecap="round"/>` + t(126, 992, 'Москва. ' + RED.name, 34, 'font-weight="700"'); L.forEach((l, i) => { if (l.real) return; const y = 132 + i * 29, k = ready(l); h += `<path d="M62 ${y}h46" stroke="${l.color}" stroke-width="11" ${k ? 'stroke-linecap="round"' : 'stroke-dasharray="18 10"'}/>` + t(126, y + 8, l.name, 25, k ? '' : `fill="${grey}"`); });
  let on = '', sol = ''; [3, 5, 4, 0, 1, 2, 6].forEach(i => { if (!L[i]) return; const l = L[i], w = WAY[i], all = l.STATIONS.every(s => done(l, s)), P = (d, o) => `<path d="${d}" fill="none" stroke="${l.color}" stroke-width="13" stroke-linejoin="round" ${o}/>`; if (all) sol += P(w.d, 'stroke-linecap="round"'); else { h += P(w.d, dash); if (ready(l)) sol += P(HALF, 'stroke-linecap="round"'); }
    if (w.at) l.STATIONS.forEach((s, j) => { if (!w.at[j]) return; const [x, y, side, dx = 26, dy = 0] = i === 2 && j === 1 ? [...PT(-32), 'r', 34, -36] : i === 2 && j === 5 ? [945, 770, 'r', 26, 36] : w.at[j], k = done(l, s), end = !j || j === l.STATIONS.length - 1, f = k ? '' : `fill="${grey}"`, yr = k ? born(l, s) : 'откроют в ' + born(l, s); on += swap(l, s) ? `<circle cx="${x}" cy="${y}" r="18" fill="#fff" stroke="#1d2430" stroke-width="5"/>` : `<circle cx="${x}" cy="${y}" r="${end ? 14 : 11}" fill="${s.land ? '#ffe08a' : '#fff'}" stroke="${l.color}" stroke-width="6"/>`;
      on += side === 't' ? t(x + (w.at[j][3] || 0), y - 46 + dy, s.name, 25, f + ' font-weight="700" text-anchor="middle"') + t(x + (w.at[j][3] || 0), y - 25 + dy, yr, 17, 'fill="#68717d" text-anchor="middle"') : t(side === 'l' ? x - dx : x + dx, y + 3 + dy, s.name, 25, f + ` font-weight="700" text-anchor="${side === 'l' ? 'end' : 'start'}"`) + t(side === 'l' ? x - dx : x + dx, y + 23 + dy, yr, 17, `fill="#68717d" text-anchor="${side === 'l' ? 'end' : 'start'}"`); }); });
  h += `<circle cx="85" cy="320" r="12" fill="#fff" stroke="#1d2430" stroke-width="4"/>` + t(126, 328, 'Пересадка', 25) + '<circle cx="85" cy="349" r="10" fill="#ffe08a" stroke="#d6336c" stroke-width="5"/>' + t(126, 357, 'На улице', 25); if (L.some(l => !l.STATIONS.every(s => done(l, s)))) h += `<path d="M62 378h46" stroke="${grey}" stroke-width="11" stroke-dasharray="18 10"/>` + t(126, 386, 'Ещё строят', 25);
  return h + sol + on + '</svg>';
}
/* Плакат со схемой для вагонов: одна картинка на все поезда */
let tx = null; function poster() {
  if (tx) return tx; const c = document.createElement('canvas'), [, vw, vh] = svg().match(/viewBox="0 0 (\d+) (\d+)/), w = vw / vh; c.height = 600; c.width = Math.round(600 * w); const x = c.getContext('2d'); x.fillStyle = '#f7f8f6'; x.fillRect(0, 0, c.width, 600); tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.ratio = w;
  const im = new Image(); im.onload = () => { x.drawImage(im, 0, 0, c.width, 600); tx.needsUpdate = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg().replace('<svg ', `<svg width="${c.width}" height="600" `)); return tx;
}
/* Узкая карта у прохода между вагонами: сверху схема, снизу станции своей линии. В «Москве» это экран без нажатий, в «Русиче» бумага */
function panel(lit) {
  const c = document.createElement('canvas'), W = c.width = 640, H = c.height = 1000, x = c.getContext('2d'), l = WORLD.line, me = l.src || l, S = l.STATIONS, F = '"PT Sans Narrow","Arial Narrow",Arial,sans-serif', tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  x.fillStyle = lit ? '#f7f8f6' : '#f1ecdd'; x.fillRect(0, 0, W, H); x.fillStyle = me.color; x.fillRect(0, 0, W, 84); x.fillStyle = '#ffffff'; x.textBaseline = 'middle'; x.font = `700 50px ${F}`; x.fillText(me.name, 30, 45); const y0 = 440, st = (H - y0 - 30) / S.length, tr = s => { const o = []; for (const q of CFG.LINES) { const a = q.src || q; if (a !== me && !o.includes(a) && q.STATIONS.some(z => z.name === s.name)) o.push(a); } return o; };
  x.fillStyle = me.color; x.fillRect(54, y0 + st / 2, 12, st * (S.length - 1)); S.forEach((s, i) => { const y = y0 + st * (i + .5), t = tr(s); x.beginPath(); x.arc(60, y, 15, 0, 7); x.fillStyle = '#ffffff'; x.fill(); x.lineWidth = 7; x.strokeStyle = t.length ? '#1d2430' : me.color; x.stroke(); x.fillStyle = '#1d2430'; x.font = `700 ${Math.min(44, st * .62)}px ${F}`; x.fillText(s.name, 100, y + 2); t.forEach((a, j) => { x.beginPath(); x.arc(W - 40 - j * 38, y, 14, 0, 7); x.fillStyle = a.color; x.fill(); }); });
  const vh = +svg().match(/viewBox="0 0 \d+ (\d+)/)[1], q = Math.min(1, 950 / vh), im = new Image(); im.onload = () => { x.drawImage(im, 8 + (W - 16) * (1 - q) / 2, 98, (W - 16) * q, 304); tx.needsUpdate = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg().replace('<svg ', `<svg width="${Math.round(1248 * q)}" height="608" `)); return tx;
}
window.SCHEME = { svg, poster, panel };
})();
