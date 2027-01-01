/* Метро в городе: павильоны станций у дорог, депо в Северном и окно, в котором едет само метро (соседняя игра «Эволюция метро»).
   До 2000 года открыты депо и четыре станции Речной линии, потом все; Кольцевая с 2014 года. S — где стоит павильон: улица a→b, метры вдоль неё, сторона (1 — справа). */
(function () {
'use strict';
const T = THREE, { Batch, tex, fitText, clamp } = KIT, $ = id => document.getElementById(id), HOME = '../Игра про эволюцию метро/index.html';
const S = {
  vokzal: ['Вокзальная', [2, 3], [3, 3], 82, 1], pobeda: ['Площадь Мастеров', [1, 1], [2, 1], 26, -1], park: ['Лесопарк', [2, 0], [3, 0], 26, 1], orbita: ['Орбита', [4, 1], [4, 2], 26, -1],
  most: ['Речной мост', [8, 1], [9, 1], 110, 1], gorod: ['Новый Город', [10, 1], [11, 1], 110, 1],
  sad: ['Ботанический сад', [0, 0], [1, 0], 90, 1], mozaika: ['Мозаичная', [0, 1], [1, 1], 118, 1], zavod: ['Заводская', [0, 1], [0, 2], 26, -1], yantar: ['Янтарная', [15, 0], [16, 0], 26, -1], stadion: ['Стадион', [15, 0], [18, 0], 110, 1], parus: ['Парусная', [17, 0], [20, 0], 110, 1],
  sever: ['Северный вокзал', [2, 3], [3, 3], 26, 1], kniga: ['Библиотека', [10, 3], [11, 3], 32, -1], bereg: ['Набережная', [8, 3], [8, 4], 90, 1], zvezda: ['Обсерватория', [16, 0], [17, 0], 130, 1], lab: ['Лаборатория', [8, 4], [8, 5], 54, 1], polar: ['Полярная', [12, 4], [12, 5], 54, -1]
};
/* Ветки в том же порядке, что в игре про метро: у каждой номер 2n туда и 2n + 1 обратно */
const LINES = [['Речная', '#1f9d7a', ['vokzal', 'pobeda', 'park', 'orbita', 'most', 'gorod']], ['Садовая', '#e0782a', ['sad', 'mozaika', 'zavod', 'yantar', 'stadion', 'parus']], ['Северная', '#2f6fd0', ['sever', 'kniga', 'bereg', 'zvezda', 'lab', 'polar']], ['Кольцевая', '#8a5a3c', ['gorod', 'most', 'orbita', 'zavod', 'yantar', 'zvezda', 'bereg', 'kniga', 'sever'], true, 2014]];
/* Кольцевую построили к 2014 году, раньше на неё не сесть и на схемах её нет */
const built = l => (l[4] || 0) <= CFG.ERAS[CITY.era].year;
const OLD = ['vokzal', 'pobeda', 'park', 'orbita'], GLASS = ['most', 'gorod', 'stadion', 'parus', 'bereg', 'zvezda', 'lab', 'polar', 'yantar'], isOpen = id => id === 'depot' || CITY.open || OLD.includes(id);
const DEPOT = { x: -289, z: -186, w: 44, d: 28, h: 9.4 }, at = {}; // at — точка у двери: x, z и куда смотрит выходящий
let neu, frame = null, G = null, wait = 0, cd = 0;

/* ---------- Постройка ---------- */
function build(o) {
  const { scene, mats, addCol, colliders } = o, ids = Object.keys(S), old = [new Batch(), new Batch(), new Batch()], add = [new Batch(), new Batch(), new Batch()], N = ids.length + 1;
  const t = tex(1024, 64 * N, c => { ids.concat('depot').forEach((id, i) => { const l = LINES.find(q => q[2].includes(id)); c.fillStyle = id === 'depot' ? '#7a1f1c' : l[1]; c.fillRect(0, i * 64, 1024, 64); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, id === 'depot' ? 'ДЕПО МЕТРО' : 'МЕТРО  ' + S[id][0].toUpperCase(), 512, i * 64 + 35, 960, 52, 'bold $px "PT Sans Narrow",Arial'); }); });
  const uv = i => [0, 1 - (i + 1) / N, 1, 1 - i / N];
  /* Буква «М» на столбе: видна с дороги издалека */
  const big = (B, L, x, z, h, y0) => { B.cyl(.09, .11, 5.2, x, y0 + 2.6, z, '#8a9094', 8); B.box(1.5, 1.5, .22, x, y0 + 5.7, z, '#b3221c', 0, h); for (const w of [-1, 1]) { const f = (u, v, W, H, r) => { const c = Math.cos(h), s = Math.sin(h); L.box(W, H, .04, x + u * c + w * .13 * s, y0 + 5.7 + v, z - u * s + w * .13 * c, '#ffffff', 0, h, r); }; f(-.46, 0, .17, 1.02, 0); f(.46, 0, .17, 1.02, 0); f(-.22, .1, .17, .84, .5); f(.22, .1, .17, .84, -.5); } };
  ids.forEach((id, i) => {
    const [, a, b, s, q] = S[id], first = OLD.includes(id), [B, L, X] = first ? old : add, p = CITY.at(a, b, s, q * 17), f = CITY.at(a, b, s, 0), y = first ? .12 : .24, h = Math.atan2(f.x - p.x, f.z - p.z), c = Math.cos(h), n = Math.sin(h), P = (u, v) => [p.x + u * c + v * n, p.z - u * n + v * c], box = (w, H, d, u, Y, v, col, K = B) => { const [x, z] = P(u, v); K.box(w, H, d, x, y + Y, z, col, 0, h); }, glass = GLASS.includes(id);
    box(11, .16, 9, 0, .06, 0, '#b9b6ad');
    if (glass) { // стеклянный павильон с широкой крышей
      box(8.4, 3.3, .2, 0, 1.75, -2.9, '#7fa6b8'); for (const w of [-1, 1]) { box(.2, 3.3, 5.8, w * 4.2, 1.75, 0, '#7fa6b8'); for (const v of [-2.9, 0, 2.9]) box(.24, 3.4, .24, w * 4.2, 1.75, v, '#dfe4e6'); box(2.7, 3.3, .2, w * 2.85, 1.75, 2.9, '#8fb6c6'); box(.24, 3.4, .24, w * 1.5, 1.75, 2.95, '#dfe4e6'); } box(10.4, .35, 8, 0, 3.6, .3, '#e6e9ea'); box(10.5, .12, 8.1, 0, 3.4, .3, LINES.find(l => l[2].includes(id))[1]);
    } else { // каменный вестибюль с колоннами
      box(9, 4.2, 6.4, 0, 2.1, -.3, '#d9cba8'); box(9.4, .5, 6.8, 0, .25, -.3, '#8f8a7e'); box(10, .5, 7.6, 0, 4.4, 0, '#c9b993'); box(6.4, .9, 5, 0, 5, -.4, '#d9cba8'); for (const u of [-4.2, -2.1, 2.1, 4.2]) { const [x, z] = P(u, 3.2); B.cyl(.27, .3, 3.9, x, y + 2.1, z, '#efe6cf', 12); }
    }
    box(2.7, 2.7, .12, 0, 1.45, glass ? 2.94 : 2.92, '#4a3222'); for (const w of [-1, 1]) box(1.14, 2.2, .06, w * .64, 1.45, glass ? 3.02 : 3, '#ffe9b8', L);
    { const [x, z] = P(0, glass ? 4.36 : 3.86); X.quad(x, y + (glass ? 3.6 : 4.4), z, n, c, 8, .5, uv(i)); } { const [x, z] = P(-5.2, 3.6); big(B, L, x, z, h, y); }
    addCol(p.x, p.z, 9, 6.6, h); if (!first) colliders[colliders.length - 1].neu = true; const [x, z] = P(0, 5.8); at[id] = { x, z, h, px: p.x, pz: p.z };
  });
  depot(old, uv(N - 1), addCol, big);
  neu = new T.Group(); const sign = new T.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .35 }), glow = new T.MeshBasicMaterial({ vertexColors: true });
  for (const [k, g] of [[old, scene], [add, neu]]) g.add(k[0].mesh(mats.solid, true, true), k[1].mesh(glow), k[2].mesh(sign)); scene.add(neu);
}
/* Депо: длинный корпус с тремя воротами, пути, вагоны во дворе. Дверь для людей смотрит на улицу Гагарина */
function depot([B, L, X], uv, addCol, big) {
  const { x, z, w, d, h } = DEPOT, y = .12, x1 = x + w / 2, x0 = x - w / 2, RED = '#a5563f', LIGHT = '#d9cba8';
  B.box(w + 10, .1, d + 10, x + 1, .22, z, '#8b8c86'); B.box(w, h, d, x, y + h / 2, z, RED); B.box(w + .5, .7, d + .5, x, y + h + .2, z, '#7d8388'); B.box(w + .3, 1, d + .3, x, y + .5, z, '#77736a'); for (let i = -2; i <= 2; i++) { B.box(5, 1.5, d - 4, x + i * 8.4, y + h + 1.1, z, '#8f969a'); L.box(5.05, .7, d - 4.4, x + i * 8.4, y + h + 1.2, z, '#cfe4ee'); }
  for (const q of [-1, 1]) for (let i = -3; i <= 3; i++) { B.box(.7, h, .3, x + i * 6.4 + 3.2, y + h / 2, z + q * (d / 2 + .1), LIGHT); L.box(3.6, 3, .1, x + i * 6.4, y + 5.4, z + q * (d / 2 + .06), '#bcd3de'); }
  // ворота смотрят на запад: оттуда поезда уходят в тоннель
  for (const q of [-9, 0, 9]) { B.box(.3, 5.4, 5, x0 - .1, y + 2.7, z + q, '#2f6b70'); for (const e of [-.76, .76]) B.box(40, .14, .1, x0 - 20, y + .17, z + q + e, '#b9c0c3'); for (let k = 0; k < 34; k++) B.box(.3, .08, 2.6, x0 - 1 - k * 1.15, y + .1, z + q, '#4a4038'); }
  B.box(6, 5.6, 26, x0 - 42, y + 2.7, z, '#8f8a7e'); for (const q of [-9, 0, 9]) B.box(.2, 4.4, 4.2, x0 - 38.95, y + 2.2, z + q, '#0b0c0d'); addCol(x0 - 42, z, 6, 26);
  // вагоны во дворе
  for (const [k, q] of [[0, -9], [0, 9], [1, 9]]) { const cx = x0 - 11 - k * 14.4, cz = z + q; B.box(13.6, 2.5, 2.7, cx, y + 2.25, cz, '#3d7da3'); B.box(13.2, .4, 2.3, cx, y + 3.65, cz, '#4b7f9d'); B.box(13.5, .7, 2, cx, y + .75, cz, '#23282b'); for (const e of [-1, 1]) { B.box(13.4, .16, .04, cx, y + 1.75, cz + e * 1.36, '#e4e6dc'); for (let i = 0; i < 4; i++) L.box(1.7, .85, .04, cx - 4.9 + i * 3.27, y + 2.6, cz + e * 1.37, '#cfdfe6'); for (let i = 0; i < 3; i++) B.box(1.1, 1.9, .05, cx - 3.27 + i * 3.27, y + 2, cz + e * 1.37, '#2f6686'); } addCol(cx, cz, 13.6, 2.7); }
  // вход для людей
  B.box(.4, 3.6, 6, x1 + .15, y + 1.8, z, LIGHT); B.box(2.6, .3, 6.6, x1 + 1.2, y + 3.7, z, '#7d8388'); B.box(.12, 2.7, 2.7, x1 + .4, y + 1.45, z, '#4a3222'); for (const q of [-.64, .64]) L.box(.06, 2.2, 1.14, x1 + .48, y + 1.45, z + q, '#ffe9b8'); X.quad(x1 + .3, y + 6.6, z, 1, 0, 17, 1.4, uv); for (const q of [-9.5, 9.5]) L.box(.1, 2.6, 5, x1 + .06, y + 4.6, z + q, '#bcd3de'); big(B, L, x1 + 4, z - 5, Math.PI / 2, y);
  addCol(x + .6, z, w + 1.2, d); VOKZAL.floor(x0 - 4, x1 + 26, z - 18, z + 22, .27); const e = CITY.node(0, 0), a = Math.atan2(e.x - x1 - 4, e.z - z), l = Math.hypot(e.x - x1 - 4, e.z - z) - 15; B.box(4, .1, l, x1 + 4 + Math.sin(a) * l / 2, .22, z + Math.cos(a) * l / 2, '#8b8c86', 0, a); at.depot = { x: x1 + 4, z, h: Math.PI / 2, px: x, pz: z };
}
/* Деревья и кусты на месте павильонов и депо не сажаем */
const keep = (x, z) => Math.abs(x - DEPOT.x + 16) < 48 && Math.abs(z - DEPOT.z) < 22 || x > -270 && x < -232 && Math.abs(z + 178) < 14 || Object.values(S).some(([, a, b, s, q]) => { const p = CITY.at(a, b, s, q * 17); return Math.hypot(p.x - x, p.z - z) < 9; });
const setEra = () => { if (neu) neu.visible = CITY.open; };

/* ---------- Вход ---------- */
const near = () => { if (!window.WALK || !WALK.on || TAXI.busy) return ''; for (const id in at) if (isOpen(id) && Math.hypot(WALK.pos.x - at[id].x, WALK.pos.z - at[id].z) < 3.6 && WALK.pos.y < 2.5) return id; return ''; };
function hint(dt) { if ((cd -= dt) > 0) return; cd = .5; const id = near(), b = $('bMetro'); b.hidden = !id; if (TAXI.busy) { b.hidden = true; return; } if (id) { b.firstChild.textContent = id === 'depot' ? 'Войти в депо ' : 'Войти в метро '; UI.hint(id === 'depot' ? 'Enter — войти в депо метро' : `Enter — метро «${S[id][0]}»`, .7); } }
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; return n; };
function enter() {
  const id = near(); if (!id) return false; SND.init(); if (id === 'depot') { ride({}); return true; }
  const d = $('metro'); d.textContent = ''; d.append(el('h2', '', `Метро «${S[id][0]}»`), el('p', '', 'Куда поедем? Выйти в город можно на любой станции.')); const L = el('div', 'mways');
  LINES.forEach((l, n) => { let ids = l[2]; if (!built(l)) return; if (!CITY.open) { if (n) return; ids = OLD; } const i = ids.indexOf(id), m = ids.length; if (i < 0) return;
    for (const r of [0, 1]) { const next = l[3] ? ids[(i + (r ? m - 1 : 1)) % m] : ids[i + (r ? -1 : 1)]; if (!next) continue; const b = el('button'), dot = el('i'); dot.style.background = l[1]; b.append(dot, el('b', '', l[3] ? `${l[0]} линия, по кругу` : `${l[0]} линия до «${S[ids[r ? 0 : m - 1]][0]}»`), el('small', '', `Следующая: «${S[next][0]}»`)); b.onclick = () => { d.close(); ride({ ride: 1, line: n * 2 + r, from: id }); }; L.append(b); } });
  const row = el('div', 'mrow'), x = el('button', '', 'Остаться в городе'); x.onclick = () => d.close(); row.append(x); if (Math.hypot(GAME.st.x - WALK.pos.x, GAME.st.z - WALK.pos.z) > 60) { const b = el('button', '', GAME.bus.car ? 'Вернуться к машине' : 'Вернуться к автобусу'); b.onclick = () => { d.close(); toBus(); }; row.append(b); } d.append(L, row); d.showModal(); return true;
}
function toBus() { const s = GAME.st, b = GAME.bus; for (const u of [-(b.w / 2 + 1.1), b.w / 2 + 1.1]) for (const v of [0, 2, -2, 4]) { const x = s.x + u * Math.cos(s.h) + v * Math.sin(s.h), z = s.z - u * Math.sin(s.h) + v * Math.cos(s.h), y = WALK.ground(x, z, s.y + .6); if (!WALK.blocked(x, z, y)) { Object.assign(WALK.pos, { x, z, y, h: s.h, v: 0, vy: 0 }); return; } } }
/* ---------- Окно с метро ---------- */
/* Рейс из сюжета: в ответ приходит итог, а не станция */
let jobEnd = null;
function job(q, end) { jobEnd = end; SND.init(); ride({ y: 2027, job: q }); }
function ride(q) {
  if (frame) return; SND.hush(); SND.engine(0, 0, false); SND.siren(false); RADIO.stop(); q.y = q.y || CFG.ERAS[CITY.era].year; frame = el('iframe'); frame.id = 'metroWin'; frame.title = 'Метро'; frame.allow = 'autoplay; fullscreen'; frame.src = encodeURI(HOME) + '#city=' + encodeURIComponent(JSON.stringify(q)); document.body.append(frame); document.body.classList.add('inmetro'); frame.onload = () => frame && frame.contentWindow.focus();
  clearTimeout(wait); wait = setTimeout(() => { quit(); if (jobEnd) { const f = jobEnd; jobEnd = null; f({ skip: true }); } UI.toast('Метро не открылось: рядом должна лежать папка «Игра про эволюцию метро»', 'bad'); }, 25000);
}
function quit() { clearTimeout(wait); if (frame) frame.remove(); frame = null; document.body.classList.remove('inmetro'); window.focus(); RADIO.start(GAME.save.radio === undefined ? 0 : GAME.save.radio); }
function place(id) { const p = at[id]; if (!p) return; Object.assign(WALK.pos, { x: p.x, z: p.z, h: p.h, v: 0, vy: 0 }); WALK.pos.y = WALK.ground(p.x, p.z, 1); GAME.orbit.yaw = GAME.orbit.pitch = 0; WALK.look(p.h); cd = .1; }
addEventListener('message', e => {
  if (!frame || e.source !== frame.contentWindow || !e.data || e.data.metro !== 1) return; if (e.data.ready) { clearTimeout(wait); frame.contentWindow.focus(); return; } if (e.data.out === undefined) return;
  if (jobEnd) { const f = jobEnd; jobEnd = null; quit(); f(e.data.job || { skip: true }); return; }
  const id = S[e.data.out] && isOpen(e.data.out) ? e.data.out : 'depot', sum = clamp(Math.round(+e.data.sum || 0), 0, 1e5); quit(); place(id); const car = GAME.carTo(true); if (sum) { GAME.save.money += sum; GAME.store(); SND.coin(); UI.toast(`Заработано в метро: +${sum.toLocaleString('ru-RU')} ₽${car ? '. ' + car : ''}`, 'good'); } else if (id !== 'depot') UI.toast(`Вы вышли на станции «${S[id][0]}»${car ? '. ' + car : ''}`);
});
window.METRO = { S, get LINES() { return LINES.filter(built); }, OLD, DEPOT, at, build, setEra, keep, near, hint, enter, place, ride, job, isOpen, get on() { return !!frame; }, get win() { return frame; } };
})();
