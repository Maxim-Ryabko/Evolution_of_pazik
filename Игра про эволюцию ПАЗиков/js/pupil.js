/* Миссии «Новое поколение»: за рулём ученик, вы на месте наставника. Автобус едет сам, ошибки ученика исправляете вы:
   тормоз, поворотник, фары и двери работают с вашего пульта. Кузов и кабина — в teach.js */
(function () {
'use strict';
const { clamp } = KIT, $ = id => document.getElementById(id), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const UNCLE = 'Дядя Ваня', KIRA = 'Кира', PASHA = 'Паша', ME = 'Ваня';
/* stops — куда едем; plan — какие ошибки ждут своего случая, по порядку; talk — разговор после каждой остановки */
const SHIFT = {
  gene: { who: KIRA, plan: ['lights', 'signal', 'doors', 'speed', 'red', 'signal', 'doors'], stops: ['market', 'victory', 'cinema', 'hosp', 'mira'],
    talk: [[[KIRA, 'Сегодня весь маршрут веду я? Теорию я выучила наизусть.'], [UNCLE, 'Автобус её не читал. Садись за руль, Кира.'], [KIRA, 'А вы всё время будете у меня за спиной?'], [UNCLE, 'За спиной. И с педалью.']],
      [[KIRA, 'Он такой тихий. Я даже не понимаю, еду я или нет.'], [UNCLE, 'Смотри на остановку. Если люди стали меньше, значит едешь.']],
      [[KIRA, 'А вы, когда учились, тоже всё путали?'], [UNCLE, 'Однажды вместо поворотника нажал сигнал. Проснулся весь рынок.']],
      [[KIRA, 'А если я нажму не ту кнопку?'], [UNCLE, 'Откроется не та дверь. Ничего страшного, пассажиры выйдут в другую.']],
      [[KIRA, 'Кто вас учил?'], [UNCLE, 'Дядя Коля. Он говорил: трогай плавно, люди в салоне не дрова.']],
      [[KIRA, 'На последнем перегоне вы молчали.'], [UNCLE, 'Заметила?'], [KIRA, 'Я всю дорогу слушала вашу педаль.'], [UNCLE, 'Вот теперь можешь слушать дорогу.']]] },
  genl: { who: PASHA, plan: ['lights', 'red', 'doors', 'signal', 'speed', 'doors', 'signal'], stops: ['market', 'gagarin', 'school', 'post', 'mira'],
    talk: [[[PASHA, 'Экзамен я сдал. Дальше ведь будет легче?'], [ME, 'Дальше за спиной будет сто человек.'], [PASHA, 'Сейчас же пусто.'], [ME, 'А ты веди так, будто полно.']],
      [[PASHA, 'Зеркала огромные, а угол всё равно не вижу.'], [ME, 'Угол и не надо видеть. Надо помнить, что он есть.']],
      [[PASHA, 'Вы так спокойно сидите. Вам не страшно?'], [ME, 'Страшно. Поэтому у меня педаль, а не газета.']],
      [[PASHA, 'А ваш первый наставник кричал?'], [ME, 'Дядя Коля? Один раз. На голубя.']],
      [[PASHA, 'Мама говорит: иди в офис, там тепло.'], [ME, 'Тут тоже тепло. Печка под третьим сиденьем.']],
      [[PASHA, 'Ну как? Честно.'], [ME, 'Честно? Утром я держал ногу на тормозе. А сейчас держу на полу.'], [PASHA, 'Это пятёрка?'], [ME, 'Это лучше. Это доверие.']]] }
};
const MISTAKE = { lights: ['забыл{а} про фары', 'Включите фары: клавиша L или кнопка «Фары»'], signal: ['поворачивает без поворотника', ''], doors: ['хочет ехать с открытыми дверями', 'Закройте двери: клавиша F или кнопка «Двери»'], speed: ['превышает скорость', 'Притормозите: S или «Тормоз»'], red: ['не видит красный', 'Тормозите! S или «Тормоз»'] };
let G, line = 0, lines = [];
const her = k => SHIFT[k.kind].who === KIRA, bend = (s, k) => s.replace('{а}', her(k) ? 'а' : '');
function say(l) { lines.push(...l); }
function talk(dt) { const c = $('chat'); if (line > 0) { line -= dt; if (line <= 0 && !lines.length) c.hidden = true; return; } const l = lines.shift(); if (!l) return; $('chatWho').textContent = l[0]; $('chatText').textContent = l[1]; c.hidden = false; line = 2.2 + l[1].length * .055; }
function quiet() { lines = []; line = 0; $('chat').hidden = true; }
function start(kind, m) {
  G = GAME; quiet(); const S = SHIFT[kind]; if (G.bus.flipSeat) G.bus.flipSeat(true); G.setCam(1); G.st.lights = false; G.bus.setLights(false); say(S.talk[0]);
  return { type: 'pupil', kind, m, i: 0, t: 0, earned: 0, comfort: 60, plan: S.plan.slice(), good: 0, bad: 0, phase: 'ready', wait: 0, P: null, k: 0 };
}
const target = k => k.exam ? STORY.target(GAME.task) : CFG.STOPS[SHIFT[k.kind].stops[Math.min(k.i, SHIFT[k.kind].stops.length - 1)]];
/* Ошибка началась: ждём, что сделает наставник */
function slip(k, type, tip) { k.plan.splice(k.plan.indexOf(type), 1); k.err = { type, t: 0, tip: tip || MISTAKE[type][1] }; SND.tick(true); }
function solved(k, ok, text) { const e = k.err; k.err = null; k[ok ? 'good' : 'bad']++; k.comfort = clamp(k.comfort + (ok ? 9 : -10), 0, 100); if (ok) SND.coin(); else SND.bad(); UI.toast(text || (ok ? 'Верно, наставник!' : SHIFT[k.kind].who + ' ' + bend(MISTAKE[e.type][0], k)), ok ? 'good' : 'bad'); }

/* ---------- Как едет ученик ---------- */
function route(k, s) { if (!k.P) { const q = CITY.plan(s.x, s.z, s.h, target(k)); if (!q || q.length < 2) return null; k.P = q; k.k = 0; let d = 0; q.forEach((p, i) => { if (i) d += Math.hypot(p.x - q[i - 1].x, p.z - q[i - 1].z); p.m = d; }); }
  const P = k.P; let b = 1e9, at = k.k; for (let i = Math.max(0, k.k - 2); i < Math.min(P.length - 1, k.k + 14); i++) { const p = P[i], n = P[i + 1], l = n.m - p.m || 1e-3, t = clamp(((s.x - p.x) * (n.x - p.x) + (s.z - p.z) * (n.z - p.z)) / l / l, 0, 1), d = Math.hypot(p.x + (n.x - p.x) * t - s.x, p.z + (n.z - p.z) * t - s.z); if (d < b - .01) { b = d; at = i; k.way = p.m + l * t; } } k.k = at; k.off = b; if (b > 9) k.P = null; return k.P; }
function along(P, m) { const L = P[P.length - 1]; let i = 1; while (i < P.length - 1 && P[i].m < m) i++; const p = P[i - 1], n = P[i], t = (m - p.m) / ((n.m - p.m) || 1e-3), h = Math.atan2(n.x - p.x, n.z - p.z); return m > L.m ? { x: L.x + Math.sin(h) * (m - L.m), z: L.z + Math.cos(h) * (m - L.m), h } : { x: p.x + (n.x - p.x) * t, z: p.z + (n.z - p.z) * t, h }; }
function pilot(dt, I, hand) { // I — педали автобуса, hand — что нажал наставник
  const k = GAME.task.ex || GAME.task, s = GAME.st, b = GAME.bus, stop = () => { I.up = 0; if (Math.abs(s.v) > .4) { I.down = 1; I.hand = 0; } else { I.down = 0; I.hand = 1; } }; for (const q of ['up', 'down', 'left', 'right', 'hand']) I[q] = 0; s.auto = 0;
  if (k.phase !== 'go' || k.over) { stop(); return; } const P = route(k, s); if (!P) { stop(); return; }
  const v = Math.max(0, s.v), Ld = clamp(v * .95, 5.5, 13), A = along(P, k.way + Ld), al = wrap(Math.atan2(A.x - s.x, A.z - s.z) - s.h); s.auto = Math.atan(2 * b.wb * Math.sin(al) / Ld);
  const fastE = !!(k.err && k.err.type === 'speed' && k.err.past === undefined); let vt = fastE ? 20.5 : 50 / 3.6; const cap = (w, d, a = 1.5) => { if (fastE) a = Math.max(a, 2.7); vt = Math.min(vt, Math.sqrt(w * w + 2 * a * Math.max(0, d))); }, end = P[P.length - 1].m - k.way - (b.zF + b.zR) / 2;
  // повороты: чем круче, тем медленнее
  let turnAt = 1e9, dir = 0; for (let d = 0; d < 110; d += 3) { const q = wrap(along(P, k.way + d + 7).h - along(P, k.way + d).h); if (Math.abs(q) > .22) { cap(Math.max(3.9, Math.sqrt(1.7 * 7 / Math.abs(q))), d - 3); if (!dir && Math.abs(q) > .3) { dir = q > 0 ? -1 : 1; turnAt = d - b.zF; } } }
   cap(0, end - .3, 1.3);
  // светофор: место до стоп-линии считаем от переднего бампера
  const fx = Math.sin(s.h), fz = Math.cos(s.h), e = CITY.edgeAt(s.x + fx * b.zF, s.z + fz * b.zF, s.h); let red = 1e9;
  if (e && !e.pad && !CITY.isHw(e.a, e.b)) { const D = e.L - CITY.SL - e.s; if (CITY.hasSig(e.b)) { const c = CITY.light(e.b, e.axis, dir < 0 && turnAt < D + 40); if (D > -1 && (c === 'r' || c === 'y' && D > (k.exam ? Math.min(v * v / 5.6, Math.max(0, v * 2 - 1)) : v * v / 5.6))) red = D; } else if (D > -8 && D < 45 && end > D + 10) { const n = e.a + '|' + e.b; if (k.exam && CITY.stopSign(e) && k.halt !== n && D > -1) { cap(0, D - .8, 1.4); if (v < .3 && D < 3.5 && (k.ht = (k.ht || 0) + dt) > .8) { k.halt = n; k.ht = 0; } } else cap(4.6, D, 1.4); } }
  // перестраиваемся: сначала пропускаем того, кто едет рядом в той полосе
  if (turnAt > 9 && v > .5) { const q = along(P, k.way + 16), side = (q.x - s.x) * fz - (q.z - s.z) * fx; k.yield = Math.abs(side) > .55 && CITY.cars.some(c => { const x = c.g.position.x - s.x, z = c.g.position.z - s.z, la = (x * fz - z * fx) * Math.sign(side), lo = x * fx + z * fz; return Math.cos(c.h - s.h) > .8 && !(c.ghost > 0) && Math.abs(c.g.position.y - (s.y || 0)) < 2.8 && la > 1.4 && la < 5.2 && lo > -9 - Math.max(0, (c.v || 0) - v) * 2 && lo < b.zF + 5; }) && (k.yt = (k.yt || 0) + dt) < 12; if (k.yield) { s.auto = side * s.auto > 0 ? 0 : s.auto; vt = Math.min(vt, 2.6); } else k.yt = Math.max(0, (k.yt || 0) - dt * .5); }
  const blindRed = k.err && k.err.type === 'red' && k.err.past === undefined; if (red < 1e9 && !blindRed) cap(0, red - 1.4, 1.8);
  // машины и люди впереди по пути
  for (let d = b.zF; d < b.zF + 26; d += 2.5) { const q = along(P, k.way + d), y = s.y || 0; if (CITY.cars.some(c => { const p = c.g.position; return !(c.ghost > 0) && Math.abs(p.y - y) < 2.8 && Math.abs(p.x - q.x) < 9 && Math.abs(p.z - q.z) < 9 && [-.3, 0, .3].some(r => Math.hypot(p.x + Math.sin(c.h) * r * c.L - q.x, p.z + Math.cos(c.h) * r * c.L - q.z) < 2.35); }) || CITY.crowd.some(p => p.on && Math.hypot(p.x - q.x, p.z - q.z) < 2.3)) { const g = Math.max(0, d - b.zF - 3.5); vt = Math.min(vt, Math.sqrt(2 * 2.6 * g)); k.block = 1; break; } }
  if (k.exam) vt = EXAM.watch(k, dt, { s, v, e, dir, turnAt, red, end, vt, hand, block: k.block }); else { // экзамен: ошибки и «Стоп» считает exam.js
  // ошибки ждут подходящего места
  const want = q => !k.err && k.plan.includes(q) && k.t - (k.last || 0) > 6;
  if (want('signal') && dir && turnAt < 42 && turnAt > 22 && !s.turn) slip(k, 'signal', dir < 0 ? 'Налево без поворотника! Нажмите Q или ◁' : 'Направо без поворотника! Нажмите E или ▷');
  else if (dir && turnAt < 38 && turnAt > -2 && !(k.err && k.err.type === 'signal') && s.turn !== dir) s.turn = dir;
  if (want('red') && red < 62 && red > Math.max(20, v * v / 9 + 9) && v > 5) slip(k, 'red'); if (want('speed') && v > 11 && red > 150 && turnAt > 90 && end > 90 && vt > 12) slip(k, 'speed');
  const q = k.err; if (q) {
    if (q.type === 'signal') { if (s.turn === dir) { k.last = k.t; solved(k, true, 'Поворотник включён'); } else if (!dir || turnAt < 3) { k.last = k.t; solved(k, false); s.turn = dir; } }
    else if (q.type === 'red') { if (hand.down) { k.last = k.t; k.free = 4; solved(k, true, 'Успели! Автобус остановится у линии'); } else if (red > 1e8) { k.err = null; k.last = k.t; k.plan.push('red'); } else if (red < v * v / 9 + 3) { k.last = k.t; solved(k, false, SHIFT[k.kind].who + ': «Красный!» Затормозить пришлось резко'); } }
    else if (q.type === 'speed') { if (v > 16.9) q.fast = 1; if (hand.down) { k.last = k.t; k.free = 4; solved(k, true, v > 14.2 ? 'Скорость снова в норме' : 'Вовремя! Лишнего не набрали'); } else if (q.t > 9 || (red < 45 || end < 45 || turnAt < 40) && q.t > 1.5) { k.last = k.t; if (q.fast) solved(k, false); else { k.err = null; k.plan.push('speed'); } } }
  }
  if (hand.down) { if (v > 2 && !k.err && !k.block && !(k.free > 0)) { k.press = (k.press || 0) + dt; if (k.press > .7) { k.press = -16; k.comfort = clamp(k.comfort - 5, 0, 100); UI.toast(her(k) ? 'Кира едет правильно. Дайте ей вести самой' : 'Паша едет правильно. Дайте ему вести самому', 'bad'); } } vt = 0; } else k.press = Math.min(0, (k.press || 0) + dt); }
  k.free = Math.max(0, (k.free || 0) - dt); k.block = 0; const er = vt - v; if (vt < .25 && v < .5) stop(); else if (er > .15) I.up = clamp(er * .55, .12, 1); else if (er < -.35) I.down = clamp(-er * .32, .12, 1);
  if (v < .5 && vt < .5 && end < 1.6) { k.phase = 'stop'; k.wait = 0; k.P = null; s.turn = 0; }
}
/* ---------- Ход занятия ---------- */
function step(dt, t, z, k) {
  const s = GAME.st, S = SHIFT[k.kind], who = S.who, n = S.stops.length; k.t += dt; if (k.err) k.err.t += dt; talk(dt); const tip = () => k.err && k.err.t > .5 ? k.err.tip : '';
  if (k.phase === 'ready') { if (lines.length || line > 0) return 'Вы на месте наставника. Осмотритесь: мышью или пальцем'; if (!k.err && k.plan[0] === 'lights') { if (s.lights) { k.plan.shift(); k.phase = 'go'; return ''; } slip(k, 'lights'); say([[who, 'Всё готово. Едем?']]); } if (k.err) { if (s.lights) { solved(k, true, 'Фары горят. Можно ехать'); k.phase = 'go'; } else if (k.err.t > 14) { solved(k, false); s.lights = true; GAME.bus.setLights(true); k.phase = 'go'; } } return tip(); }
  if (k.phase === 'stop') { k.wait += dt;
    if (!k.open) { if (k.wait > .8) { k.open = 1; k.wait = 0; if (!s.doorOpen) GAME.act.doors(); k.i++; if (k.i < n) say(S.talk[k.i]); } return ''; }
    if (k.i >= n) { if (!k.fin) { k.fin = 1; say(S.talk[n]); } if (lines.length || line > 0) return ''; const all = k.good + k.bad, r = GAME.run, pay = k.m.pay; k.over = true; quiet(); if (r) { r.over = 0; r.pay += pay; } GAME.save.money += pay; GAME.store(); SND.coin(); UI.toast(`Занятие окончено. Исправлено ошибок: ${k.good} из ${all}`, 'good'); if (GAME.bus.flipSeat) GAME.bus.flipSeat(false); GAME.finishMission(k.kind); return ''; }
    if (lines.length || line > 0 || k.wait < 2.5) return s.doorOpen ? '' : ''; if (k.err) { if (!s.doorOpen) { solved(k, true, 'Двери закрыты'); } else if (k.err.t > 12) { solved(k, false); GAME.act.doors(); } else return tip(); }
    else if (s.doorOpen && k.mine) { if (k.wait < 15) return 'Двери открыли вы. Закройте их, и поедем'; GAME.act.doors(); } else if (s.doorOpen) { if (k.plan.includes('doors')) { slip(k, 'doors'); say([[who, her(k) ? 'Ну что, поехали?' : 'Трогаюсь!']]); return ''; } GAME.act.doors(); }
    if (s.door < .05 && !s.doorOpen) { k.phase = 'go'; k.open = 0; k.mine = 0; k.P = null; k.last = k.t; } return ''; }
  if (k.phase === 'go' && s.doorOpen) { if (k.err) { k.plan.push(k.err.type); k.err = null; } k.phase = 'stop'; k.open = 1; k.wait = 3; k.mine = 1; } return tip() || (k.t < 45 ? `${who} за рулём. Тормозите, только если видите ошибку` : '');
}
const hud = k => { const n = SHIFT[k.kind].stops.length; return { num: 'Н', kind: `Остановка ${Math.min(k.i + 1, n)} из ${n}`, name: target(k).name, bar: 'Уверенность', v: k.comfort / 100, n: Math.round(k.comfort) + '%' }; };
setInterval(() => { if ((lines.length || line > 0) && !(window.GAME && GAME.task && GAME.task.type === 'pupil')) quiet(); }, 400);
window.PUPIL = { SHIFT, start, pilot, step, hud, target };
})();
