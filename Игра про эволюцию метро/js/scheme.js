/* Схема метро: рисуется по веткам из config.js. at — [x, y, сторона подписи] для каждой станции, d — ход линии. */
(function () {
'use strict';
const PT = (deg, r = 0) => { const a = deg * Math.PI / 180; return [Math.round(600 + (283.5 + r) * Math.cos(a)), Math.round(400 + (223.5 + r) * Math.sin(a))]; };
/* Там, где ветка идёт вместе с кольцом, она рисуется рядом с ним, чуть внутри */
const arc = (a, b, cw) => `L${PT(a, -6.5)}A277 217 0 0 ${cw} ${PT(b, -6.5)}`;
const WAY = [
  { d: 'M190 770V676L' + PT(150) + arc(150, 232, 1), at: [[190, 770, 'r'], [190, 695, 'r'], [272, 594, 'r', 32], [...PT(150), 'r', 34], [...PT(180), 'r', 34], [...PT(232), 't']] },
  { d: 'M480 770V602' + arc(115, 65, 0) + 'L720 602V770', at: [[480, 770, 'r'], [480, 700, 'r'], [...PT(115), 'l', 28, 36], [...PT(65), 'r', 28, 36], [720, 700, 'r'], [720, 770, 'r']] },
  { d: 'M' + PT(-62) + arc(-62, 38, 1) + `L${PT(38)}L945 660V770`, at: [[...PT(-62), 't'], [...PT(-32), 'r', 34], [...PT(0), 'r', 34], [...PT(38), 'l', 32, -22], [945, 690, 'r'], [945, 770, 'r']] },
  { d: 'M890 400A290 230 0 1 1 310 400A290 230 0 1 1 890 400Z' }
];
function svg() {
  const F = 'font-family="PT Sans Narrow,Arial Narrow,Arial,sans-serif"', TOWN = window.CITY, L = TOWN ? TOWN.base : CFG.LINES, t = (x, y, s, size, o = '') => `<text x="${x}" y="${y}" font-size="${size}" ${o}>${s}</text>`;
  let h = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 830" ${F} fill="#1d2430" role="img" aria-label="Схема метро"><rect width="1200" height="830" fill="#f7f8f6"/>`;
  h += '<path d="M-20 372C160 430 330 368 520 402S900 372 1220 420" fill="none" stroke="#bfdff0" stroke-width="66"/>' + t(600, 411, 'Река', 24, 'fill="#5b93b3" font-style="italic" text-anchor="middle"');
  h += t(60, 88, 'Схема метро', 52, 'font-weight="700"'); L.forEach((l, i) => { const y = 132 + i * 38; h += `<path d="M62 ${y}h46" stroke="${l.color}" stroke-width="11" stroke-linecap="round"/>` + t(126, y + 8, l.name, 25); });
  let on = ''; [3, 0, 1, 2].filter(i => L[i]).forEach(i => { const l = L[i], w = TOWN && TOWN.OLD ? { d: 'M190 770V676L' + PT(150), at: WAY[0].at } : WAY[i]; h += `<path d="${w.d}" fill="none" stroke="${l.color}" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (w.at) l.STATIONS.forEach((s, j) => { const [x, y, side, dx = 26, dy = 0] = w.at[j], end = !j || j === 5, ch = CFG.change(l, s.name); on += ch ? `<circle cx="${x}" cy="${y}" r="18" fill="#fff" stroke="#1d2430" stroke-width="5"/>` : `<circle cx="${x}" cy="${y}" r="${end ? 14 : 11}" fill="#fff" stroke="${l.color}" stroke-width="6"/>`;
      on += side === 't' ? t(x, y - 46, s.name, 25, 'font-weight="700" text-anchor="middle"') + t(x, y - 25, s.year, 17, 'fill="#68717d" text-anchor="middle"') : t(side === 'l' ? x - dx : x + dx, y + 3 + dy, s.name, 25, `font-weight="700" text-anchor="${side === 'l' ? 'end' : 'start'}"`) + t(side === 'l' ? x - dx : x + dx, y + 23 + dy, s.year, 17, `fill="#68717d" text-anchor="${side === 'l' ? 'end' : 'start'}"`); }); });
  h += '<circle cx="85" cy="290" r="12" fill="#fff" stroke="#1d2430" stroke-width="4"/>' + t(126, 298, 'Пересадка', 25);
  return h + on + '</svg>';
}
window.SCHEME = { svg };
})();
