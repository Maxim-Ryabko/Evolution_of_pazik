/* Питомец дяди Вани: рыжий пёс из главы «Безбилетник» (сюжет «Дом у конечной»). Знакомство и обои для телефона. */
(function () {
'use strict';
const CH = 42;
/* Глава пройдена, если она есть в альбоме, отмечена в депо или псу уже дали имя: так знакомство видно и в старых сохранениях */
const known = save => { const s = save || {}, q = s.story || {}; return !!(q.dog || (q.pages || []).includes(CH) || (s.marks || {})['story' + CH]); };
const name = save => ((save || {}).story || {}).dog || 'Кондуктор';
const cache = new Map();
/* Рисунок в условном экране 390×844: сверху спокойное небо под часы, пёс в нижней половине */
function paint(c) {
  const E = (x, y, a, b, f, r = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill(); }, P = (f, ...p) => { c.fillStyle = f; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) c.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); c.closePath(); c.fill(); };
  const W = 900, X = -255, grad = (y0, y1, ...s) => { const g = c.createLinearGradient(0, y0, 0, y1); s.forEach((k, i) => g.addColorStop(i / (s.length - 1), k)); return g; };
  c.fillStyle = grad(0, 560, '#2d5673', '#5f8a98', '#e9b27c', '#f6cf94'); c.fillRect(X, -200, W, 1300);
  { const g = c.createRadialGradient(300, 430, 10, 300, 430, 230); g.addColorStop(0, 'rgba(255,240,196,.95)'); g.addColorStop(.22, 'rgba(255,226,160,.6)'); g.addColorStop(1, 'rgba(255,214,140,0)'); c.fillStyle = g; c.fillRect(X, 150, W, 600); }
  // Южные дворы: дома, на пятом этаже горит окно
  for (const [x, w, y, f] of [[-240, 190, 380, '#7f8790'], [-40, 150, 352, '#747e89'], [128, 96, 420, '#8b8d90'], [330, 130, 372, '#7a838c'], [470, 160, 400, '#858a90']]) { c.fillStyle = f; c.fillRect(x, y, w, 300); for (let i = 0; i < Math.floor((w - 12) / 23); i++) for (let j = 0; j < 9; j++) { c.fillStyle = (i * 7 + j * 5 + w) % 4 ? 'rgba(38,52,66,.42)' : 'rgba(255,214,130,.8)'; c.fillRect(x + 12 + i * 23, y + 14 + j * 24, 12, 14); } }
  c.fillStyle = grad(560, 880, '#8aa05a', '#4f7440'); c.fillRect(X, 566, W, 600); c.fillStyle = '#6d7072'; c.fillRect(X, 566, W, 46); c.fillStyle = '#c9c4b6'; c.fillRect(X, 610, W, 8);
  { // ПАЗик у двора
    const x = 14, y = 470; E(x + 78, 592, 96, 8, 'rgba(30,35,35,.35)'); KIT.rr(c, x, y, 156, 108, 18); c.fillStyle = '#edb72f'; c.fill(); c.fillStyle = '#f8f1dc'; c.fillRect(x, y + 56, 156, 13); c.fillStyle = '#38545f'; for (const [q, w] of [[10, 26], [42, 26], [74, 26], [122, 26]]) { KIT.rr(c, x + q, y + 14, w, 34, 5); c.fill(); } c.fillStyle = '#c99518'; c.fillRect(x + 104, y + 12, 14, 88); for (const q of [34, 118]) { E(x + q, y + 110, 17, 17, '#24292b'); E(x + q, y + 110, 7, 7, '#cfd4d5'); } E(x + 152, y + 82, 4, 6, '#fff3c0'); }
  for (let i = 0; i < 46; i++) { const x = X + (i * 97) % W, y = 640 + (i * 53) % 220; c.strokeStyle = i % 3 ? 'rgba(190,214,120,.4)' : 'rgba(40,74,36,.4)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 2, y - 9, x + 6, y - 15); c.stroke(); }
  // пёс сидит и смотрит на вас
  const f = '#cf8741', d = '#a9642b', l = '#e3a45c', w = '#f8ecd8', k = '#2a201c'; E(212, 806, 128, 19, 'rgba(25,45,22,.38)');
  P(d, 286, 780, 372, 776, 352, 690, 344, 668, 326, 690, 330, 736, 280, 736); P(w, 352, 690, 344, 664, 326, 690, 330, 706, 350, 712); // хвост
  E(282, 758, 48, 42, d); E(142, 758, 48, 42, d); P(f, 146, 600, 122, 700, 134, 798, 212, 812, 290, 798, 302, 700, 278, 600, 212, 560, 146, 600); // тело
  P(w, 178, 616, 152, 700, 188, 772, 212, 786, 236, 772, 272, 700, 246, 616, 212, 600, 178, 616);
  for (const x of [178, 246]) { c.fillStyle = f; KIT.rr(c, x - 19, 690, 38, 112, 18); c.fill(); KIT.rr(c, x - 21, 770, 42, 36, 16); c.fillStyle = w; c.fill(); c.strokeStyle = 'rgba(120,80,50,.55)'; c.lineWidth = 2.5; for (const q of [-7, 7]) { c.beginPath(); c.moveTo(x + q, 788); c.lineTo(x + q, 803); c.stroke(); } }
  for (const x of [118, 306]) E(x, 794, 30, 14, w);
  P('#b92f28', 152, 612, 212, 650, 272, 612, 276, 630, 272, 638, 212, 676, 152, 638, 148, 630, 152, 612); E(212, 670, 15, 15, '#e9c14a'); E(212, 670, 10, 10, '#f6dc83'); // ошейник
  P(d, 138, 470, 96, 452, 92, 520, 96, 580, 128, 578, 152, 540, 160, 484); P(d, 286, 470, 328, 452, 332, 520, 328, 580, 296, 578, 272, 540, 264, 484); // уши
  E(212, 540, 84, 84, f); E(212, 478, 44, 20, l); P(w, 212, 470, 196, 520, 168, 552, 150, 596, 212, 628, 274, 596, 256, 552, 228, 520, 212, 470); // голова
  for (const x of [176, 248]) { E(x, 532, 13, 15, k); E(x + 4, 526, 4.6, 5, '#fff'); E(x - 4, 538, 2, 2, 'rgba(255,255,255,.7)'); c.strokeStyle = d; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 11, 505 + (x < 212 ? 3 : 0)); c.quadraticCurveTo(x, 498, x + 11, 505 + (x < 212 ? 0 : 3)); c.stroke(); }
  P('#e2737a', 196, 598, 194, 632, 212, 634, 230, 632, 228, 598); c.strokeStyle = '#c4555e'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(212, 602); c.lineTo(212, 624); c.stroke();
  P(k, 190, 562, 212, 550, 234, 562, 234, 578, 212, 586, 190, 578, 190, 562); E(204, 563, 6, 3, 'rgba(255,255,255,.45)'); c.strokeStyle = k; c.lineWidth = 4; c.beginPath(); c.moveTo(178, 594); c.quadraticCurveTo(200, 610, 212, 586); c.quadraticCurveTo(224, 610, 246, 594); c.stroke();
}
/* Обои на весь экран w × h, без искажений, низ всегда виден. Картинка запоминается, рисовать можно хоть каждый кадр */
function draw(ctx, w, h) {
  w = Math.round(w); h = Math.round(h); if (!(w > 0 && h > 0)) return; const key = w + 'x' + h; let q = cache.get(key);
  if (!q) { q = KIT.canvas(w, h, c => { const s = Math.max(w / 390, h / 844); c.translate(w / 2, h); c.scale(s, s); c.translate(-212, -844); paint(c); }); if (cache.size > 3) cache.clear(); cache.set(key, q); }
  ctx.drawImage(q, 0, 0, w, h);
}
window.PET = { known, name, draw, chapter: CH };
})();
