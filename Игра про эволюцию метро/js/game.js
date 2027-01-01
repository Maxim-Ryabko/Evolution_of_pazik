/* Игра: рукоятка, физика, автостоп, светофоры, двери, пассажиры, график, камеры, депо. */
(function () {
'use strict';
const T = THREE, { clamp, lerp, damp, Batch, mat, rng } = KIT, { TRAINS, SHIFTS, LINES } = CFG, TOWN = window.CITY, KEY = TOWN ? 'metro-city' : 'metro-evo-1', PI = Math.PI;
const fresh = () => ({ money: 0, own: ['a'], view: 'a', liv: {}, shift: 'calm', line: 0, miss: {}, free: false, seen: 0, stat: { trips: 0, fives: 0, pax: 0, exact: 0, best: 0 } });
let save = fresh(); try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.own)) save = Object.assign(fresh(), s, { stat: Object.assign(fresh().stat, s.stat) }); } catch (e) { /* чистое начало */ } save.own = save.own.map(x => x === 'm' ? 'm17' : x); if (save.view === 'm') save.view = 'm17'; if (!TRAINS[save.view]) save.view = 'a'; for (const id in save.liv) if (TRAINS[id] && !TRAINS[id].liveries[save.liv[id]]) save.liv[id] = 0; if (!SHIFTS[save.shift]) save.shift = 'calm'; if (!LINES[save.line]) save.line = 0;
if (TOWN) { save = fresh(); save.free = true; save.view = TOWN.pass || TOWN.job ? TOWN.train : TOWN.first; if (TOWN.job && TOWN.job.liv) save.liv[TOWN.train] = TOWN.job.liv; else if (TOWN.pass && !TOWN.job) save.liv[TOWN.train] = TOWN.liv; } // из автобусной игры: своё сохранение не трогаем
const store = () => { if (TOWN) return; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* без сохранения */ } }, owned = id => save.free || save.own.includes(id);
let W = null, ST = null; // ветка, которая сейчас построена
let ren, scene, cam, beam, hall, show = null, train = null, ahead = null, opp = null, trip = null, paused = false, mode = 'depot', camMode = 0, look = { yaw: 0, pitch: 0 }, orbit = { a: .62, y: 2.1, r: 11 }, now = 0, openK = 0;
let lastPlay = null, depotCab = false, depotDoors = false, depotK = 0;
const CAMS = ['Кабина', 'Перед поездом', 'Салон', 'Платформа'];

/* ---------- РЕЙС ---------- */
/* Строит ветку i, если сейчас стоит другая. Миссии всегда идут на первой */
function useLine(i) { if (W && W.line === LINES[i]) return; if (W) { props(null); clearPeople(); peopleAt = -1; W.dispose(); } W = window.WORLD = makeWorld(LINES[i]); ST = W.ST; W.init(scene); }
function start(mid, from = 0) {
  useLine(mid ? 0 : save.line); UI.line(W.line);
  const m = mid ? CFG.MISSIONS[mid] : TOWN && TOWN.job || null, t = TRAINS[save.view], key = m ? m.shift || 'calm' : save.shift, sh = m ? Object.assign({}, SHIFTS[key], m.sh) : SHIFTS[key], list = m ? m.stops : ST.map((_, i) => i).slice(from), first = list[0], last = list[list.length - 1]; SND.init(); SND.setKind(t.snd); W.night(!!sh.dark, m ? !!m.rain : Math.random() < .25); wipeOn = false; /* в обычном рейсе на открытом участке иногда идёт дождь, на тормоза он не влияет */ clearDepot(); hall.visible = false; mode = 'drive';
  train = new TRAIN.Train(t.id, save.liv[t.id] || 0); scene.add(train.g); W.gates(train.ds, t.dw); const P = W.line.only && W.line.only.filter(k => k !== t.id && (W.line.real ? k !== 'a' : k[0] === 'p')), A = TOWN ? TOWN.mate([t.id]) : P ? [P[0], 0] : [t.id === 'n' ? 'm20' : 'n', 0], O = TOWN ? TOWN.mate([t.id, A[0]]) : P ? [P[1], 0] : [t.id === 'm24' ? 'r' : 'm24', 0]; ahead = { T: new TRAIN.Train(A[0], A[1], { lite: true }), s: 0, v: 0, i: first + 1, wait: 0, on: true, held: 0 }; opp = { T: new TRAIN.Train(O[0], O[1], { lite: true, dest: W.line.dest || ST[0].name }), s: 0, v: 0, wait: 0 }; scene.add(ahead.T.g, opp.T.g);
  // график: ход между станциями по характеристикам поезда плюс стоянка
  const sched = []; sched[first] = { arr: 0, dep: sh.dwell }; for (let j = 1; j < list.length; j++) { const i = list[j], p = list[j - 1], D = ST[i].stop - ST[p].stop, run = D / (t.vmax / 3.6 * .74) + 20 + (i - p - 1) * 9; sched[i] = { arr: sched[p].dep + run, dep: sched[p].dep + run + sh.dwell }; }
  trip = { m, mid, key, list, last, zones: [], missed: 0, left: 0, t: m && m.late || 0, s: ST[first].stop, v: 0, h: 0, a: 0, i: first, stand: true, sched, sh, side: 0, k: 0, want: 0, pax: Math.round(t.cap * t.cars * (sh.crowd > 20 ? .35 : .08)), carried: 0, pen: {}, bonus: 0, exact: 0, stops: [], tries: 0, over: 0, auto: false, eb: false, served: false, said: false, done: 0, hints: {} };
  ahead.s = ST[first + 1].stop; ahead.wait = m ? 0 : Math.max(5, sched[first + 1].dep - sh.head); opp.s = ST[first].b + 300; if (m) { ahead.on = false; ahead.T.g.visible = false; } else for (const x of W.signals) x.fault = 0; props(m); paused = false; camMode = 0; look.yaw = look.pitch = 0; spawn(first); train.load(trip.pax / (t.cap * t.cars)); setCam(TOWN && TOWN.pass ? 2 : 0); UI.mode('drive', t); document.body.classList.toggle('mis', !!m); UI.task(m ? m.name : '', m ? taskText() : ''); if (m) document.getElementById('bAuto').hidden = true; if (TOWN && TOWN.job) { trip.talk = []; chatter(0, 3); UI.note(m.goal); } else if (TOWN && TOWN.pass) UI.note(`${W.line.name}: ${TOWN.ends(W.line)}`); else UI.toast(m ? `Цель: ${m.goal[0].toLowerCase() + m.goal.slice(1)}` : `${sh.name}. ${LINE()}`, 'good'); step(0);
}
/* Разговоры в рейсе из сюжета: n — после какой по счёту станции */
function chatter(n, wait) { const J = TOWN && TOWN.job; if (!J || !trip.talk) return; let t = trip.t + wait; for (const [k, who, text] of J.say || []) if (k === n) { trip.talk.push([t, who, text]); t += 3.5 + text.length * .06; } }
/* ---------- МИССИИ ---------- */
let people3 = [], wipeOn = false; const missOpen = id => save.free || !!save.miss[id] || save.own.includes(CFG.MISSIONS[id].train);
function props(m) {
  for (const p of people3) { p.m.parent && p.m.parent.remove(p.m); p.m.geometry.dispose(); } people3 = []; const Z = [];
  if (m) {
    for (const x of W.signals) x.fault = 0;
    for (const [g, a, len] of m.works || []) { const s = W.GAPS[g].a + a; Z.push({ a: s, b: s + len, lim: 25, who: 'Бригада' }); for (let i = 0; i < 4; i++) people3.push({ m: W.man(true), s: s + 12 + i * (len - 24) / 3, x: -1.72, y: -.15, face: i }); }
    for (const i of m.edge || []) { const st = ST[i], z = { a: st.a - 2, b: st.a + 72, lim: 25, who: 'Человек у края', st: i }; Z.push(z); people3.push({ m: W.man(false), s: st.a + 46, x: sideOf(st) * 1.72, y: W.PH, face: 0, z, sg: sideOf(st) }); }
    for (const i of m.pass || []) Z.push({ a: ST[i].a - 2, b: ST[i].b + 2, lim: 40, who: `«${ST[i].name}»`, pass: true });
    if (m.faults) { const f = ST[m.stops[0]].stop, L = W.signals.filter(x => x.s > f + 330); m.faults.forEach(i => { L[i].fault = 1; }); }
  }
  if (trip) trip.zones = Z; W.temp = Z; for (const p of people3) set3(p); return Z;
}
function set3(p) { const o = W.at(p.s, p.x, p.y); p.m.position.set(o.x, o.y, o.z); p.m.rotation.y = o.w + p.face; }
function zones(s0, dt) {
  const q = trip, m = q.m; for (const z of q.zones) {
    const d = z.a - q.s; if (!z.told && d < 340 && d > 0) { z.told = 1; SND.beep(); UI.toast(`${z.who} впереди: гудок и до ${z.lim} км/ч`, 'bad'); }
    if (z.done) continue; if (s0 <= z.a && q.s > z.a && !z.horn) bad(z, 'Не было гудка'); if (q.s > z.a && q.s < z.b && q.v * 3.6 > z.lim + 2) bad(z, `Быстрее ${z.lim} км/ч`);
    if (q.s >= z.b) { z.done = 1; if (!z.bad) { UI.toast(z.pass ? `${z.who} пройдена как надо` : 'Проехали правильно', 'good'); SND.chime(); } }
  }
  for (const p of people3) { if (p.z && p.z.horn && Math.abs(p.x) < 3.1) { p.x += p.sg * dt * 1.1; p.face = p.sg > 0 ? 0 : PI; set3(p); } p.m.visible = Math.abs(p.s - q.s) < 420; }
  // светофор закрывается перед поездом и открывается, когда тот постоит
  for (const x of W.signals) { if (x.fault === 1 && x.s - q.s < 290 && x.s > q.s) { x.fault = 2; SND.beep(); } if (x.fault === 2 && q.v < .3 && x.s - q.s < 200) { x.wait = (x.wait || 0) + dt; if (x.wait > 6) { x.fault = 0; x.wait = 0; q.halts = (q.halts || 0) + 1; UI.toast('Светофор открылся, можно ехать', 'good'); } } }
  if (m.smooth && q.v > .5 && q.h < -m.smooth - .01 && !q.harsh) { q.harsh = 1; UI.toast(m.broke || 'Люстры звякнули: слишком резко!', 'bad'); SND.bad(); }
}
function bad(z, why) { if (z.bad) return; z.bad = why; SND.bad(); UI.toast(`${z.who}: ${why.toLowerCase()}`, 'bad'); }
const lateEnd = () => trip.finArr === undefined ? 1e9 : trip.finArr - trip.sched[trip.last].arr;
function goalOk() {
  const q = trip, m = q.m, S = q.stops, on = q.list.slice(1).every(i => S.some(x => x.i === i && !x.miss)) && !q.pen.skip; if (!on) return false;
  if (m.near && S.some(x => Math.abs(x.e) > m.near + .04)) return false; if (m.max && lateEnd() > m.max) return false; if (m.smooth && (q.harsh || q.pen.eb)) return false;
  if (m.sh && m.sh.hold && q.left) return false; if (q.zones.some(z => z.bad || !z.done)) return false; if (m.faults && (q.pen.red || q.pen.eb)) return false; return !(m.runners && q.missed);
}
function taskText() {
  const q = trip, m = q.m; if (m.runners) { const r = pl.filter(p => p.run); return q.missed ? `Не успели сесть: ${q.missed}` : q.want && r.length ? `Опоздавшие: сели ${r.filter(p => p.st === 'off').length} из ${r.length}` : 'Опоздавших пока не потеряли'; }
  if (q.zones.length) { const b = q.zones.find(z => z.bad); if (b) return `${b.who}: ${b.bad.toLowerCase()}`; const z = q.zones.find(z => !z.done); if (!z) return 'Опасные места позади'; const d = z.a - q.s; return d > 340 ? m.goal : d > 0 ? `${z.who} через ${Math.round(d / 10) * 10} м. ${z.horn ? 'Гудок есть' : 'Дайте гудок: H'}, до ${z.lim} км/ч` : `Держите до ${z.lim} км/ч`; }
  if (m.smooth) return q.harsh || q.pen.eb ? m.brokeText || 'Люстры звякнули: цель сорвана' : `Тормоз не дальше ступени ${m.smooth}`; if (m.faults) return q.pen.red || q.pen.eb ? 'Цель сорвана' : `Внезапных красных пройдено: ${q.halts || 0} из ${m.faults.length}`;
  if (m.near) { const x = q.stops.find(x => Math.abs(x.e) > m.near + .04 || x.miss); return x ? 'Одна остановка неточная: цель сорвана' : `Точных остановок: ${q.stops.length} из ${q.list.length - 1}`; } if (m.sh && m.sh.hold) return q.left ? `Не сели: ${q.left}` : 'Пока забрали всех'; return m.goal;
}
const voice = (t, i) => W.line.say ? W.line.say(t, i) : W.line.k + t + i; // имя записи: st — станция, next — следующая, fact — рассказ
const LINE = () => W.line.name, destOf = l => l.dest || l.STATIONS[l.STATIONS.length - 1].name;
/* ---------- ПЕРЕСАДКА ---------- на другую ветку с той же станции: при открытых дверях или после конечной */
const link = () => { const q = trip, c = q && !q.m && CFG.change(W.line, ST[q.i].name); return c && c.go && (q.done || q.stand && q.want && q.k >= 1) ? c : null; };
function transfer() {
  const c = link(); if (!c || paused && !trip.done) return; let sum = 0; const trip0 = trip; if (!trip.done) { const r = settle(trip.stops.length, false); sum = r.sum; }
  SND.hush(); UI.close(); if (TOWN && TOWN.pass) { const n = TOWN.mate([train.t.id]); save.view = n[0]; save.liv[n[0]] = n[1]; } depotless(); const from = TOWN ? TOWN.enter(c.n, ST[trip0.i].id) : c.i; save.line = c.n; if (!TOWN && !CFG.runs(LINES[c.n], save.view)) { save.view = best(LINES[c.n]); setTimeout(() => UI.toast(`Дальше едем на поезде ${TRAINS[save.view].name}: другие сюда не ходят`), 1500); } store(); start(undefined, from); if (sum) UI.toast(`Пересадка. За прошлый рейс +${UI.rub(sum)}`, 'good');
}
const fine = (key, n, text) => { trip.pen[key] = trip.pen[key] || { n: 0, text }; trip.pen[key].n += n; };
const tgt = () => ST[trip.i], err = () => trip.s - tgt().stop, sideOf = st => st.side === 'L' ? -1 : 1;

function lever(h, byAuto) {
  if (!trip || paused || TOWN && TOWN.pass && !byAuto) return; if (trip.auto && !byAuto) { trip.auto = false; UI.toast('Автоведение выключено'); } if (trip.eb && h > -6) { UI.hint('Экстренное торможение: дождитесь остановки'); return; } h = byAuto ? clamp(h, -5, 4) : clamp(Math.round(h), -6, 4); if (h === trip.h) return;
  if (h > 0 && (trip.k > 0 || trip.want)) { UI.toast('Сначала закройте двери', 'bad'); SND.bad(); return; } if (h > 0 && trip.stand && !trip.served) { UI.toast(`Сначала откройте двери ${tgt().side === 'L' ? 'слева' : 'справа'}`, 'bad'); SND.bad(); return; }
  trip.h = h; if (!byAuto) SND.notch(); if (h === -6 && trip.v > 2) { emergency('Экстренное торможение'); }
}
function emergency(text) { if (trip.eb) return; trip.eb = true; trip.auto = false; trip.h = -6; fine('eb', .5, 'Экстренное торможение'); SND.air(); UI.toast(text, 'bad'); }

function step(dt) {
  const t = train.t, q = trip; q.t += dt; let a = 0;
  if (q.talk && q.talk.length && q.t >= q.talk[0][0]) { const [, who, text] = q.talk.shift(); UI.say(who, text); }
  aheadStep(dt); signals(); if (TOWN && TOWN.pass) rider(); if (q.auto) autopilot();
  if (q.back) { q.v = -1.5; if (err() <= .2) { q.back = false; q.v = 0; UI.toast('Поезд осажен к месту остановки'); } }
  else {
    const v = q.v; if (q.h > 0) a = t.acc * q.h / 4 * Math.min(1, 11 / Math.max(v, .1)) * (v * 3.6 > t.vmax ? 0 : 1); else if (q.h < 0) a = (q.h === -6 ? -1.65 : -t.brk * -q.h / 5) * (q.m && q.m.rain && W.isOpen(q.s) ? q.m.rain : 1);
    if (v > 0 || q.h > 0) a -= .012 + .00009 * v * v + 9.81 * W.grade(q.s - 40) * (v > .3 || q.h > 0 ? .7 : 0);
    let nv = v + a * dt; if (nv <= 0 || v === 0 && q.h <= 0) { if (v > .05 && !q.eb && a < -.75 && q.h < -3) { fine('jolt', .06, 'Резкие остановки'); if (!q.hints.jolt) { q.hints.jolt = 1; UI.toast('Мягче: у самой остановки ослабьте тормоз до 1–2'); } } nv = 0; a = 0; if (q.eb && v >= 0 && nv === 0) { q.eb = false; q.h = -3; } } q.v = nv;
  }
  const s0 = q.s; q.s += q.v * dt; q.a = damp(q.a, a, 5, dt);
  if (q.v < 2 && !q.stand && redAhead() < 60) q.held = (q.held || 0) + dt; // стоим на красном не по своей вине
  if (q.m) zones(s0, dt);
  // автостоп: проезд красного
  for (const x of W.signals) if (s0 < x.s && q.s >= x.s && x.st === 'r') { fine('red', 1, 'Проезд красного сигнала'); emergency('Красный! Сработал автостоп'); }
  // скорость
  const kmh = q.v * 3.6, lim = Math.min(W.limitAt(q.s), t.vmax); q.lim = lim; if (kmh > lim + 3) { q.over += dt; if (kmh > lim + 14) emergency('Сильное превышение: сработала защита'); else if (q.over > 3) { q.over = -4; fine('speed', .15, 'Превышение скорости'); UI.toast(`Здесь можно ${lim} км/ч`, 'bad'); SND.beep(); } } else q.over = Math.min(0, q.over + dt);
  // станции
  if (q.stand && !q.served && Math.abs(err()) > 6) { fine('skip', 1, 'Уехали без посадки'); UI.toast('Уехали без посадки!', 'bad'); if (q.i < q.last) next(); else finish(); if (q.done) return; }
  if (q.auto && !q.stand && err() > -150) q.byAuto = true; // останавливает автоведение, а не машинист
  const st = tgt(), e = err(); if (!q.stand && !q.said && e > -190) { q.said = true; SND.say(voice('st', q.i)); }
  if (!q.stand && !q.served && e > 45) { fine('miss', 1, 'Проехали станцию без остановки'); UI.toast(`Станция «${st.name}» проехана`, 'bad'); q.stops.push({ i: q.i, miss: true }); if (q.i < q.last) next(); else finish(); }
  if (!q.stand && q.v === 0 && !q.back && Math.abs(e) <= 2.5) { q.stand = true; q.arr = q.t; if (q.i === q.last) q.finArr = q.t; const x = Math.abs(e); q.stops.push({ i: q.i, e }); if (x <= .5 && q.byAuto) { SND.chime(); if (!TOWN || !TOWN.pass) UI.toast('Автоведение остановило точно. Премия только за ручную остановку'); } else if (x <= .5) { q.exact++; q.bonus += 120; SND.chime(); UI.toast('Точно к рейке! +120 ₽', 'good'); } else { UI.toast(`Остановка: ${e > 0 ? 'дальше' : 'раньше'} на ${x.toFixed(1).replace('.', ',')} м`); if (x > 1.5) fine('stop', .08, 'Неточные остановки'); } const late = q.t - q.sched[q.i].arr; if (late > 20 + (q.held || 0) * 3) { fine('late', .12, 'Опоздания'); if (late > 60) UI.toast('Поезд сзади уже ждёт в тоннеле', 'bad'); } if (q.auto && q.i === q.last) q.auto = false; }
  // двери
  if (q.want !== (q.k > 0 ? 1 : 0) || q.k > 0 && q.k < 1) { const to = q.want; q.k = clamp(q.k + (to ? 1 : -1) * dt / 1.5, 0, 1); if (!to && q.k < .35 && q.blocked) { q.blocked = false; q.want = 1; SND.bad(); UI.toast('Двери держат! Попросите отпустить: 3', 'bad'); q.holdT = q.t; } train.doors(q.side, q.k * q.k * (3 - 2 * q.k)); W.gate(q.i, q.k * q.k * (3 - 2 * q.k)); if (!to && q.k === 0) departed(); }
  people(dt); oppStep(dt);
}
function openDoors(side) {
  const q = trip; if (!q || paused || q.want || q.k > 0) return; if (q.v !== 0) { UI.toast('На ходу двери не открываются', 'bad'); SND.bad(); return; }
  if (!q.stand) { const e = err(); UI.toast(e < -2.5 && e > -110 ? `До рейки ещё ${Math.round(-e)} м, подтяните поезд` : e > 0 ? 'Проехали рейку: осадите поезд, B' : 'Здесь нет платформы', 'bad'); SND.bad(); return; }
  if (q.served) { UI.toast('Посадка закончена, пора ехать'); return; } if (side !== sideOf(tgt())) { fine('side', .3, 'Двери не с той стороны'); UI.toast('Платформа с другой стороны!', 'bad'); SND.bad(); return; }
  q.side = side; q.want = 1; q.h = Math.min(q.h, -2); q.openT = q.t; q.tries = 0; SND.door(); train.place(q.s); exchange(); if (q.i === q.last) SND.say('last');
}
function closeDoors() {
  const q = trip; if (!q || paused || !q.want) return; if (q.i === q.last) { UI.toast('Конечная: пассажиры выходят'); return; }
  const rest = pl.filter(p => p.st === 'in').length; q.blocked = q.tries < 2 && q.t - (q.freed || -99) > 9 && (rest > 3 ? Math.random() < q.sh.hold + .25 : Math.random() < q.sh.hold * .6); q.tries++; q.want = 0; SND.door(); if (q.tries === 1) SND.say(voice('next', after()), true); else SND.say('close', true);
}
function departed() { seatGone(); const q = trip, all = pl.filter(p => p.want).length, rest = pl.filter(p => p.want && p.st !== 'off').length; if (all && rest / all > .3) { fine('left', .15, 'Пассажиры остались на платформе'); UI.toast('Не все успели сесть', 'bad'); } q.left += rest; for (const p of pl) { if (p.run && p.st !== 'off') { q.missed++; p.st = 'wait'; p.m.visible = true; } if (p.st === 'in') p.st = 'wait'; } q.served = true; next(); }
/* Табло над дверями: станция, что дальше и пересадки. На конечной и когда рейс окончен посадки нет */
const links = name => { const o = []; for (const l of LINES) { const c = l.src || l, me = W.line.src || W.line; if (c === me || o.some(q => q.name === c.name) || !l.STATIONS.some(s => s.name === name)) continue; o.push({ name: c.name, color: c.color }); } return o; };
const board = () => { const q = trip; if (!q) return null; if (q.done || q.i === q.last && (q.stand || q.served)) return { end: true }; const go = q.stand && q.served, i = go ? after() : q.i; if (i === undefined) return { end: true }; return { i, at: q.stand && !go, side: sideOf(ST[i]), color: W.line.color, stops: q.list.slice(q.list.indexOf(i)).map(j => ({ name: ST[j].name, to: links(ST[j].name) })) }; };
const after = () => trip.list[trip.list.indexOf(trip.i) + 1];
function next() { const q = trip; q.i = after(); q.flow = q.stand = q.served = q.said = q.byAuto = false; if (q.talk) chatter(q.list.indexOf(q.i) - 1, q.list.indexOf(q.i) > 1 ? 5 : 9); }
/* Информатор, как в электричках: 1 — уступите места, 2 — отойдите от дверей, 3 — не держите двери, 4 — не забывайте вещи.
   Только в метро: 5 — поезд задерживается, 6 — пропустите выходящих, 7 — о следующей станции, N — с Новым годом */
const ANN = ['newyear', 'seat', 'away', 'jam', 'bags', 'delay', 'exit', 'fact'];
const atRed = () => { const q = trip; return !q.stand && q.v < .3 && q.sig && q.sig.st === 'r' && q.sig.s - q.s < 200 && q.calm !== q.sig; };
const festive = () => /новогод/i.test((train.t.liveries[save.liv[train.t.id]] || train.t.liveries[0]).name);
function announce(n) { const q = trip; if (!q || paused || q.t - (q.annT || -9) < 2.5) return; if (n === 0 && !festive()) return; let k = ANN[n];
  if (n === 7) { const i = q.stand ? after() : q.i; if (!i) { UI.toast('Дальше станций нет'); return; } k = voice(k, i); } else if (n && n < 5) k += Math.random() < .5 ? 1 : 2; q.annT = q.t; SND.say(k, true);
  if (n === 5 && atRed()) { q.calm = q.sig; q.bonus += 60; UI.toast('Пассажиры спокойно ждут, +60 ₽', 'good'); }
  if (n === 6 && q.want && !q.flow && boarding() < .97) { q.flow = true; for (const p of pl) if (p.st === 'in' || p.st === 'out') p.t *= .5; UI.toast('Посадка идёт быстрее', 'good'); }
  if ((n === 2 || n === 3) && q.want) { if (q.holdT > (q.freed || 0)) UI.toast('Пассажиры освобождают двери', 'good'); q.freed = q.t; } }
const jammed = () => !!trip.want && trip.holdT > (trip.freed || 0);
function reverse() { const q = trip; if (!q || paused || q.stand || q.v !== 0) return; const e = err(); if (e > 2.5 && e <= 45) { q.back = true; q.auto = false; q.h = -2; fine('back', .25, 'Осаживание поезда'); SND.horn(); } else UI.toast('Осаживать можно, только если проехали рейку'); }

/* ---------- АВТОВЕДЕНИЕ ---------- */
function allowed(s, b, list) { let v = Math.min(W.limitAt(s), 79) / 3.6 - .4; for (let d = 10; d < 260; d += 10) { const l = W.limitAt(s + d) / 3.6 - .4; v = Math.min(v, Math.sqrt(l * l + 2 * b * Math.max(0, d - 10))); } for (const d of list) v = Math.min(v, Math.sqrt(2 * b * Math.max(0, d))); return v; }
function redAhead() { for (const x of W.signals) if (x.s > trip.s && x.st === 'r') return x.s - trip.s - 12; return 1e9; }
function autopilot() { const q = trip, t = train.t; if (q.stand || q.k > 0) { if (q.served === false && q.v === 0) q.h = -2; return; } const d = -err(), r = redAhead(), D = Math.min(d, r), v = allowed(q.s, .8, [D]), al = Math.sqrt(2 * .8 * Math.max(0, D)); let a; if (q.v > .9 * al && D < 200) a = D > .05 ? -q.v * q.v / (2 * D) : -1; else a = clamp((v - q.v) * .8, -1, t.acc); if (D < 4 && q.v < .4 && D > .3 && D === d) a = .25; if (q.v < .1 && D === r && D < 6) a = -.5; a += .012 + 9.81 * W.grade(q.s - 40) * .7; q.h = a >= 0 ? clamp(a / t.acc * 4 / Math.min(1, 11 / Math.max(q.v, .1)), 0, 4) : clamp(a / t.brk * 5, -5, 0); if (q.t % .5 < .02) UI.lever(q.h); }
/* Едем пассажиром: поезд ведёт себя сам, двери тоже сами */
function rider() {
  const q = trip; if (q.back || q.done) return; if (q.stand && !q.served) { q.auto = false; if (!q.want && !q.k) openDoors(sideOf(tgt())); else if (q.want && q.i !== q.last && q.k >= 1 && q.t - q.openT > 9 && boarding() >= .97) { q.freed = q.t; closeDoors(); } } else if (!q.stand) q.auto = true;
}
/* Выйти в город можно на станции при открытых дверях; в автобусную игру уходят станция и заработок */
const canExit = () => !!TOWN && !!trip && (trip.done || !TOWN.job && trip.stand && trip.want && trip.k >= 1);
function leave() { if (!TOWN || !canExit()) return; if (!TOWN.pass && !trip.done) settle(trip.stops.length, false); SND.hush(); if (TOWN.job) { TOWN.post({ out: ST[trip.i].id, job: { ok: !!trip.ok } }); return; } TOWN.post({ out: ST[trip.i].id, sum: TOWN.pass ? 0 : TOWN.sum }); }
function toggleAuto() { const q = trip; if (!q || paused) return; if (q.m) { UI.toast('В миссии ведём поезд сами'); return; } if (!train.t.auto) { UI.toast('Автоведение есть только у «Москвы» и «Балтийца»'); return; } if (q.k > 0) { UI.toast('Сначала закройте двери', 'bad'); return; } q.auto = !q.auto; if (!q.auto) lever(0); UI.toast(q.auto ? 'Автоведение: двери остаются за вами' : 'Автоведение выключено', 'good'); }

/* ---------- ПОЕЗДА РЯДОМ ---------- */
function aheadStep(dt) {
  const o = ahead; if (!o.on) return; if (o.wait > 0) { o.wait -= dt; if (o.wait <= 0) o.i++; return place(o); }
  const st = ST[o.i], D = st ? st.stop - o.s : 1e9, held = trip.sh.held; let stop = D; if (held && !o.held && o.i === held[0] + 1) { const m = ST[held[0]].b + W.GAPS[held[0]].len * .55 - o.s; if (m > 0) stop = Math.min(stop, m); if (m < 1.5) { o.held = 1; o.wait2 = held[1]; } } if (o.wait2 > 0) { o.wait2 -= dt; o.v = 0; return place(o); }
  const v = allowed(o.s, .85, [stop]); o.v = clamp(v, o.v - 1.4 * dt, o.v + 1 * dt); o.s += Math.max(o.v, stop > .4 ? .25 : 0) * dt; if (st && D < .5) { o.v = 0; o.wait = trip.sh.dwell; } if (o.s > W.LEN - 15) { o.on = false; o.T.g.visible = false; } place(o);
}
const place = o => { o.T.g.visible = o.on && Math.abs(o.s - trip.s) < 700; if (o.T.g.visible) o.T.place(o.s); };
function signals() { const L = W.signals, tail = ahead.on ? ahead.s - ahead.T.len : 1e9; for (let i = L.length - 1; i >= 0; i--) { const s = L[i].s, n = L[i + 1] ? L[i + 1].s : 1e9; let red = ahead.on && ahead.s > s && tail < n + 25; if (L[i].fault === 2) red = true; L[i].red = red; W.setSignal(L[i], red ? 'r' : L[i + 1] && L[i + 1].red ? 'y' : 'g'); } trip.sig = null; for (const x of L) if (x.s > trip.s) { trip.sig = x; break; } }
function oppStep(dt) {
  const o = opp; if (o.wait > 0) { o.wait -= dt; if (o.wait <= 0) o.i = null; } else { const st = ST.filter(t => t.a + 2 < o.s - .4).pop(), D = st ? o.s - st.a - 2 : 1e9, v = Math.min(17, Math.sqrt(1.6 * Math.max(0, D - .3))); o.v = clamp(v, o.v - 1.4 * dt, o.v + dt); o.s -= Math.max(o.v, .3) * dt; if (D < .6 && o.i !== st.i) { o.i = st.i; o.wait = 20; o.v = 0; o.s = st.a + 1.6; } }
  if (o.s < trip.s - 260 || o.s < 30) { o.s = Math.min(W.LEN - 30, trip.s + 620 + Math.random() * 300); o.wait = 0; o.v = 15; } o.T.place(o.s, W.oppX, -1, m => W.oppX(m) !== null);
}

/* ---------- ПАССАЖИРЫ ---------- */
let pl = [];
function clearPeople() { for (const p of W.pool) { p.m.visible = false; p.st = 'off'; } pl = []; }
function spawn(i) { const st = ST[i], sg = sideOf(st), n = Math.round(trip.sh.crowd * (i === trip.last ? .3 : i ? 1 : .9)); clearPeople(); for (let j = 0; j < n; j++) { const p = W.pool[j]; Object.assign(p, { st: 'wait', want: i !== trip.last && trip.list.includes(i), run: 0, s: st.a + 5 + Math.random() * (CFG.PLAT - 14), x: sg * (2.35 + Math.random() * 1.5), face: Math.random() * 6, t: Math.random() * 3 }); p.m.visible = true; if (Math.abs(p.s - st.stop + 16) < 4) p.s -= 9; pl.push(p); } peopleAt = i; }
let peopleAt = -1;
function exchange() {
  const q = trip, st = tgt(), sg = q.side, t = train.t, cap = t.cap * t.cars, last = q.i === q.last, doors = train.nd, unit = cap * (q.sh.crowd > 20 ? .009 : .006); q.unit = unit; if (peopleAt !== q.i) spawn(q.i);
  const near = p => { let b = 1e9, r = 0; for (let j = 0; j < doors; j++) { const d = Math.abs(train.doorS(j) - p.s); if (d < b) { b = d; r = train.doorS(j); } } return r; };
  for (const p of pl) if (p.want) { p.st = 'in'; p.ds = near(p); p.t = 3 + Math.random() * 5; p.step = 0; }
  const out = Math.min(W.pool.length - pl.length, last ? 44 : q.i ? Math.round(q.sh.crowd * .7) : 0), leave = last ? q.pax : Math.min(q.pax, Math.round(out * unit)); q.pax -= leave; q.carried += leave;
  for (let j = 0; j < out; j++) { const p = W.pool[pl.length]; Object.assign(p, { st: 'out', want: false, run: 0, ds: train.doorS(Math.floor(Math.random() * doors)), x: sg * .5, t: .8 + Math.random() * 4, tx: sg * (2.6 + Math.random() * 1.1), dir: st.kind === 'neo' || Math.random() < .5 ? 1 : -1 }); p.s = p.ds + (Math.random() - .5) * .5; pl.push(p); }
  if (q.m && q.m.runners && !last) for (let j = 0; j < q.m.runners; j++) { const p = W.pool[pl.length], s = clamp(st.stop - 16 + (j % 2 ? -1 : 1) * 34, st.a + 4, st.b - 5); Object.assign(p, { st: 'run', run: 1, want: false, s, x: sg * 3.7, ds: near({ s: s + (st.stop - 45 - s) * .55 }), step: 0, t: 5 + j * 6 + Math.random() * 4, w: 0 }); p.m.visible = false; pl.push(p); }
  load();
}
const load = () => train.load(trip.pax / (train.t.cap * train.t.cars) * 1.05), P0 = {};
function people(dt) {
  const q = trip; if (peopleAt !== q.i && !q.stand && q.s > ST[q.i].a - 420 && (q.i === 0 || q.s > ST[q.i - 1].b + 110)) spawn(q.i); if (q.m && q.m.pass) for (const i of q.m.pass) if (peopleAt !== i && q.s > ST[i].a - 400 && q.s < ST[i].b && q.s > ST[i - 1].b + 60) spawn(i); if (!pl.length) return; const st = ST[peopleAt], sg = sideOf(st), vis = Math.abs(q.s - st.stop) < 520; let load_ = false;
  for (const p of pl) { if (p.st === 'off') continue; let dx = 0, ds = 0; p.t -= dt;
    if (p.st === 'run') p.m.visible = p.t < 0; if ((p.st === 'in' || p.st === 'run') && p.t < 0 && q.k > .7) { const tx = p.step ? 0 : sg * 1.75; ds = p.step ? 0 : p.ds - p.s; dx = tx - p.x; if (!p.step && Math.hypot(ds, dx) < .15) p.step = 1; if (p.step && Math.abs(p.x) < .7) { p.st = 'off'; p.m.visible = false; q.pax += Math.round(q.unit); load_ = true; continue; } }
    else if (p.st === 'out') { if (p.t < 0 && (q.k > .7 || Math.abs(p.x) > 1.5)) { if (Math.abs(p.x) < Math.abs(p.tx) - .1) dx = p.tx - p.x, ds = 0; else ds = p.dir * 5; if (p.s > st.b - 3 || p.s < st.a + 3) { p.st = 'off'; p.m.visible = false; continue; } } p.m.visible = Math.abs(p.x) > .55; }
    const L = Math.hypot(ds, dx); if (L > .05) { const v = Math.min(p.st === 'run' ? 3.6 : q.flow ? 2.3 : 1.5, L / Math.max(dt, .001)) * dt; p.s += ds / L * v; p.x += dx / L * v; p.face = Math.atan2(-dx, ds); p.w = (p.w || 0) + dt * 9; } else p.w = 0;
    if (p.st === 'wait' || p.st === 'in') p.m.visible = true; if (camMode === 3 && Math.abs(p.s - st.stop + 16) < 4 && Math.abs(Math.abs(p.x) - 3.35) < 1.5) p.m.visible = false; // не загораживать камеру
    if (vis) { W.at(p.s, p.x, W.PH + Math.abs(Math.sin(p.w)) * .05, P0); p.m.position.set(P0.x, P0.y, P0.z); p.m.rotation.y = P0.w + p.face + PI / 2; } }
  if (load_) load();
  if (q.want && q.i === q.last && q.t - q.openT > 9) finish();
}
const boarding = () => { const a = pl.filter(p => p.want).length, r = pl.filter(p => p.want && p.st !== 'off').length; return a ? 1 - r / a : 1; };

function finish() {
  if (trip.done) return; trip.done = 1; const r = settle(trip.list.length - 1, true), c = link(); trip.ok = TOWN && TOWN.pass || r.ok; paused = true; SND.run(0, 0, 0, false, 0, 0, 0); SND.coin(); UI.result(Object.assign(r, { change: c && c.line.to }));
}
/* Оплата и оценка за all перегонов; full — рейс доведён до конца. Плата за рейс считается от пяти перегонов */
function settle(all, full) {
  const q = trip, t = train.t; if (q.pax) { q.carried += q.pax; q.pax = 0; } let pen = 0; for (const k in q.pen) { if (k !== 'miss' && k !== 'skip') q.pen[k].n = Math.min(q.pen[k].n, 1.5); pen += q.pen[k].n; } const rate = clamp(5 - pen, 1, 5), lost = q.stops.filter(x => x.miss).length + (q.pen.skip ? q.pen.skip.n : 0), ok = q.m ? goalOk() : null, prize = ok ? Math.round(q.m.pay * (.5 + rate * .1) / 10) * 10 : 0, part = all ? clamp(1 - lost / all, 0, 1) : 0, base = q.m ? 100 * Math.round(all * part) : Math.round(q.sh.pay * (.4 + rate * .12) * t.mult * part * all / 5 / 10) * 10, sum = base + q.bonus + prize; save.money += sum; if (TOWN) TOWN.sum += sum; const S = save.stat; S.pax += q.carried; S.exact += q.exact; if (q.m) { if (ok) save.miss[q.mid] = Math.max(save.miss[q.mid] || 0, rate); } else if (full) { S.trips++; if (rate >= 4.75) S.fives++; S.best = Math.max(S.best, rate); } store(); return { m: q.m, ok, prize, of: all, lost, rate, base, bonus: q.bonus, sum, pen: Object.values(q.pen), stops: q.stops, pax: q.carried, exact: q.exact };
}

/* ---------- ДЕПО ---------- */
function buildHall() {
  hall = new T.Group(); const B = new Batch(.75), G = new Batch(1.25); B.box(30, .1, 90, 0, -.2, 30, '#6f7270'); for (const x of [-10, 0, 10]) for (const e of [-.76, .76]) B.box(.09, .16, 90, x + e, -.07, 30, '#b9c0c3'); for (const x of [-10, 0, 10]) { B.box(1.1, .03, 90, x, -.14, 30, '#3a3d3c'); B.box(.08, .02, 90, x - 1.9, -.13, 30, '#e8b52a'); B.box(.08, .02, 90, x + 1.9, -.13, 30, '#e8b52a'); }
  for (const x of [-15, 15]) { B.box(.4, 9, 90, x, 4.3, 30, '#b8b09c'); B.box(.42, 1.8, 90, x, .8, 30, '#4f7a6c'); } B.box(30, 9, .4, 0, 4.3, 75, '#a79f8b'); B.box(30, .3, 90, 0, 8.9, 30, '#8f9290'); B.box(30, 9, .3, 0, 4.3, -14.9, '#b8b09c'); for (const x of [-10, 0, 10]) { B.box(4.6, 5.2, .2, x, 2.4, -14.7, '#2f6b70'); for (const y of [1, 2.6, 4.2]) B.box(4.6, .08, .24, x, y, -14.68, '#24555a'); G.box(2.6, .8, .22, x, 3.4, -14.66, '#cfe4ee'); } for (let z = -14; z < 74; z += 8) { if (z > 16) for (const x of [-5, 5]) B.box(.4, 9, .4, x, 4.3, z, '#3d7d86'); B.box(30, .5, .3, 0, 8.4, z, '#3d7d86'); for (const x of [-10, -2.6, 2.6, 10]) G.box(.25, .08, 5, x, 7.6, z + 4, '#fff8e4'); for (const e of [-14.7, 14.7]) G.box(.1, 2, 4, e, 5.6, z + 4, '#cfe4ee'); }
  hall.add(B.mesh(mat()), G.mesh(mat())); hall.position.set(0, 600, 0); scene.add(hall);
}
function clearDepot() { depotCab = depotDoors = false; depotK = 0; if (show) { hall.remove(show.g); KIT.dispose(show.g); show = null; } }
/* На Балтийскую и Приморскую линии московские новинки не выходят. by — что выбрали последним: поезд или ветку, под него подбираем второе */
const best = l => l.only.filter(owned).sort((a, b) => TRAINS[b].price - TRAINS[a].price)[0] || 'a';
function fit(by) {
  const l = LINES[save.line]; if (TOWN || CFG.runs(l, save.view)) return; const n = TRAINS[save.view].name;
  if (by === 'line') { save.view = best(l); UI.toast(`${n} сюда не ходит. Выбран ${TRAINS[save.view].name}`); } else { save.line = 0; if (by) UI.toast(`${n} по этой линии не ходит. Выбрана Речная`); } store();
}
function depotTrain() { clearDepot(); const id = save.view; show = new TRAIN.Train(id, save.liv[id] || 0, { cut: TRAINS[id].style === 'r' ? 4 : 3, dest: destOf(LINES[save.line]) }); show.cars.forEach((c, i) => { c.position.set(0, 0, show.q[i].at); c.userData.amb.value = 1; }); show.load(0); hall.add(show.g); UI.tools(false, false); }
function depot() { mode = 'depot'; fit(); document.body.classList.remove('mis'); UI.task('', ''); props(null); for (const x of W.signals) x.fault = 0; document.body.classList.remove('incab'); cam.fov = 55; cam.updateProjectionMatrix(); SND.hush(); SND.run(0, 0, 0, false, 0, 0, 0); if (train) { for (const x of [train, ahead.T, opp.T]) x.dispose(); train = ahead = opp = trip = null; clearPeople(); peopleAt = -1; } paused = false; hall.visible = true; W.update(-9e3, 0); for (const q of W.signals) q.g.visible = false; beam.intensity = 0; depotTrain(); UI.mode('depot', TRAINS[save.view]); UI.depot(); }

/* ---------- КАМЕРЫ ---------- */
const cabFov = () => { const a = innerWidth / innerHeight; return a > 1.1 && a < 1.5 ? 74 : 62; }; // на планшете кабина видна шире, чтобы пульт поместился
function setCam(i) { camMode = i; look.yaw = look.pitch = 0; document.body.classList.toggle('incab', mode === 'drive' && i === 0); if (trip) { train.inside(i === 0); seat(); cam.fov = i === 0 ? cabFov() : i === 2 ? 72 : 55; cam.updateProjectionMatrix(); UI.cam(CAMS[i]); } }
const vA = new T.Vector3(), vB = new T.Vector3(), eu = new T.Euler(0, 0, 0, 'YXZ'), qq = new T.Quaternion();
/* ---------- ХОДЬБА ПО ВАГОНАМ ---------- пассажир в поездке из города: t — метры от носа поезда, x — поперёк салона.
   Между вагонами можно пройти там, где поезд сквозной: «Москва» целиком, «Русич» внутри одного вагона */
const foot = { y: 2.62, t: 0, x: .1, id: null, keys: {}, sx: 0, sy: 0, said: false }, rides = () => TOWN && TOWN.pass && trip && camMode === 2;
/* ---------- СМОТРОВАЯ ПЛОЩАДКА ---------- наверх поднимаются, пока поезд стоит на «Взлётной»; поезд и часы в это время ждут */
const up = { on: false, x: 0, z: 0 }, canDeck = () => up.on || !!trip && !trip.mid && !trip.done && trip.stand && !!trip.want && ST[trip.i].deck === true && !(TOWN && TOWN.job);
function deckTo(on) {
  if (on === up.on || on && !canDeck()) return; up.on = on; document.body.classList.toggle('deck', on); foot.keys = {}; foot.sx = foot.sy = 0;
  if (on) { SND.hush(); SND.run(0, 0, 0, false, 0, 0, 0); W.update(-9e3, 0); document.body.classList.remove('incab'); if (cam.view && cam.view.enabled) cam.clearViewOffset(); shift.k = null; beam.intensity = 0; train.inside(false); cam.fov = 62; cam.updateProjectionMatrix(); up.x = 4.7; up.z = -60; look.yaw = -1.45; look.pitch = -.02; UI.toast(matchMedia('(pointer:coarse)').matches ? 'Смотровая площадка. Ходить можно кружком слева' : 'Смотровая площадка. Ходить можно клавишами W, A, S, D'); }
  else { W.deck(false); setCam(camMode); }
}
function deckStep(dt) {
  const k = foot.keys, D = (a, b) => (k[a] || k[b] ? 1 : 0), N = W.DECK; let f = D('KeyW', 'ArrowUp') - D('KeyS', 'ArrowDown') + foot.sy, s = D('KeyD') - D('KeyA') + foot.sx; look.yaw += (D('ArrowLeft') - D('ArrowRight')) * dt * 1.8;
  for (const g of navigator.getGamepads ? navigator.getGamepads() : []) if (g && g.axes.length > 1) { const A = g.axes; if (Math.abs(A[0]) > .2) s += A[0]; if (Math.abs(A[1]) > .2) f -= A[1]; if (Math.abs(A[2] || 0) > .2) look.yaw -= A[2] * dt * 2; if (Math.abs(A[3] || 0) > .2) look.pitch = clamp(look.pitch - A[3] * dt * 1.4, -.8, .6); }
  const l = Math.max(1, Math.hypot(f, s)), v = 2.6 * dt / l, a = look.yaw, free = (x, z) => Math.abs(x) < N.x - .5 && z < N.z0 - .5 && z > N.z1 + .5 && !(x > N.hut[0] - .5 && x < N.hut[1] + .5 && z > N.hut[2] - .5 && z < N.hut[3] + .5), nx = up.x + (-Math.sin(a) * f + Math.cos(a) * s) * v, nz = up.z + (-Math.cos(a) * f - Math.sin(a) * s) * v;
  if (free(nx, up.z)) up.x = nx; if (free(up.x, nz)) up.z = nz; W.deck(true, dt); cam.position.set(up.x, N.y + N.h + 1.68, up.z); eu.set(look.pitch, look.yaw, 0); cam.quaternion.setFromEuler(eu);
}
/* ---------- МЕСТА И ПОРУЧНИ ---------- пассажир садится на свободное место или держится за поручень; если рядом встал тот, кому место нужнее, его можно уступить */
const sat = { st: '', car: 0, j: -1, n: 0, guest: null, kind: '', wait: 0, left: 0, old: [], last: -1 }, NEED = {
  gran: ['Бабушка', ['Спасибо, сынок!', 'Спасибо, милок! Храни тебя Бог!', 'Ой, спасибо, милок! Я за тебя свечку в церкви поставлю.', 'Дай тебе Бог здоровья, сынок!', 'Спасибо, родной! Ноги совсем не держат.']],
  grand: ['Дедушка', ['Спасибо, сынок! Сразу видно: воспитанный человек.', 'Вот спасибо! Ноги уже не те.', 'Спасибо тебе! Храни тебя Бог!']],
  mum: ['Пассажирка', ['Спасибо вам большое!', 'Ой, спасибо! А то нас тут двое.', 'Спасибо! Стоять уже тяжело.']] };
const crowdOf = i => train.cars[i] && train.cars[i].userData.crowd && train.cars[i].userData.crowd.userData, freeSeat = (u, j) => j >= u.shown && !sat.old.some(o => o.car === foot.car && o.j === j);
function seatReset() { Object.assign(sat, { st: '', j: -1, n: 0, guest: null, old: [], wait: 0 }); foot.y = 2.62; if (train && !TOWN.job) { train.full = 1; train.load(train.f || 0); } }
function near() { const u = crowdOf(foot.car); if (!u) return null; const z = (foot.t - train.q[foot.car].at) * u.flip, x = foot.x * u.flip; let b = null, d = 1.25; u.spots.forEach(([e, sz], j) => { const q = Math.hypot(sz - z, e * .8 - x); if (freeSeat(u, j) && q < d) { d = q; b = ['sit', j]; } }); if (b) return b; d = 1.1; u.poles.forEach(([px, pz], j) => { const q = Math.hypot(pz - z, px - x); if (q < d) { d = q; b = ['grip', j]; } }); return b; }
/* У занятого места никто не стоит вплотную */
function room() { const u = crowdOf(sat.car), z = u.spots[sat.j][1]; u.at.forEach((a, k) => { if (Math.abs(a.z - z) < 1.15 && !u.hid.has(u.seats + k)) { train.hide(sat.car, u.seats + k, true); sat.old.push({ car: sat.car, j: u.seats + k }); } }); }
function take([st, j]) { standUp(); const u = crowdOf(foot.car); Object.assign(sat, { st, j, car: foot.car, n: 0, wait: 7 }); if (st === 'sit') { const e = u.spots[j][0] * u.flip; look.yaw = e * PI / 2 - .28; look.pitch = 0; train.hide(sat.car, j, true); room(); } SND.notch(); }
function standUp() { if (sat.st === 'sit' && !sat.guest) sat.old.push({ car: sat.car, j: sat.j }); if (sat.st === 'sit' && sat.guest && sat.guest.parent) { dropGuest(); sat.old.push({ car: sat.car, j: sat.j }); } if (sat.st) { const w = .42; foot.x = clamp(foot.x, -w, w); } sat.st = ''; }
function dropGuest() { if (sat.guest) { sat.guest.removeFromParent(); sat.guest.geometry.dispose(); } sat.guest = null; }
function give() { const k = sat.kind, [who, T] = NEED[k], n = (sat.last + 1 + Math.floor(Math.random() * (T.length - 1))) % T.length; dropGuest(); const m = train.guest(sat.car, sat.j, k, true); sat.old.push({ car: sat.car, j: sat.j, m, n: 2 }); sat.st = ''; { const u = crowdOf(sat.car), e = u.spots[sat.j][0] * u.flip; foot.x = -e * .22; look.yaw = -e * PI / 2 - .28; look.pitch = -.3; } sat.last = n; UI.say(who, T[n]); SND.notch(); }
function seatAct() { if (!rides() || paused) return; if (sat.guest) give(); else if (sat.st) standUp(); else { const b = near(); if (b) take(b); } }
const seatText = () => !rides() || trip.done ? '' : sat.guest ? 'Уступить место' : sat.st === 'sit' ? 'Встать' : sat.st ? 'Отпустить поручень' : (b => !b ? '' : b[0] === 'sit' ? 'Сесть' : 'Взяться за поручень')(near());
/* После каждой станции: освободившиеся места занимают другие, гость через две станции выходит */
function seatGone() { if (!rides() || foot.id !== train) return; sat.old = sat.old.filter(o => { if (o.m && --o.n > 0) return true; if (o.m) { o.m.removeFromParent(); o.m.geometry.dispose(); } train.hide(o.car, o.j, false); return false; }); if (sat.guest) { dropGuest(); } if (sat.st === 'sit') { sat.n++; sat.wait = 5; room(); } if (!TOWN.job) { train.full = 2; train.load(train.f || 0); } }
function seatStep(dt) {
  if (sat.st === 'sit' && !sat.guest && !TOWN.job && sat.n > 0 && trip.v > 1 && sat.wait > 0 && (sat.wait -= dt) <= 0 && (sat.n === 1 || Math.random() < .6)) { const K = Object.keys(NEED).filter(k => k !== sat.kind); sat.kind = K[Math.floor(Math.random() * K.length)]; sat.guest = train.guest(sat.car, sat.j, sat.kind, false); UI.toast({ gran: 'Рядом встала бабушка. Уступите место?', grand: 'Рядом встал дедушка. Уступите место?', mum: 'Рядом встала беременная женщина. Уступите место?' }[sat.kind]); }
}
/* Нажали на место, поручень или человека, которому нужно место */
function seatTap(ray) {
  const c = train.cars[foot.car], u = crowdOf(foot.car); if (!u) return; c.updateMatrixWorld(); const P = new T.Vector3(), o = ray.ray, hit = (x, y, z, r, far) => { P.set(x * u.flip, y, z * u.flip).applyMatrix4(c.matrixWorld); const d = P.distanceTo(o.origin); return d < far && o.distanceToPoint(P) < r ? d : 99; }; let b = null, d = 98;
  if (sat.guest && sat.st === 'sit') { const [e, z] = u.spots[sat.j], gz = z + (z > 0 ? -.62 : .62); for (const y of [1.6, 2, 2.4, 2.7]) if (hit(-e * .12, y, gz, .34, 3) < 99) { give(); return; } }
  u.spots.forEach(([e, z], j) => { if (sat.st === 'sit' && j === sat.j) return; const q = Math.min(hit(e * .95, 1.62, z, .27, 3.4), hit(e * 1.15, 1.95, z, .25, 3.4)); if (q < d) { d = q; b = ['sit', j]; } }); u.poles.forEach(([x, z], j) => { for (let y = 1.3; y < 3.05; y += .17) { const q = hit(x, y, z, .12, 3.2); if (q < d) { d = q; b = ['grip', j]; } } });
  if (!b) return; if (b[0] === 'sit' && !freeSeat(u, b[1])) { UI.toast('Это место занято'); return; } take(b);
}
function walkStep(dt) {
  if (foot.id !== train) { seatReset(); foot.id = train; const q = train.q[1]; foot.t = q.at + q.L / 2 - 1.2; foot.x = .1; if (!foot.said) { foot.said = true; UI.toast(matchMedia('(pointer:coarse)').matches ? 'Ходить: кружок слева. Нажмите на свободное место, чтобы сесть, или на поручень, чтобы держаться' : 'Ходить: W, A, S, D. Нажмите на свободное место, чтобы сесть, или на поручень, чтобы держаться'); } }
  const k = foot.keys, D = (a, b) => (k[a] || k[b] ? 1 : 0); let f = D('KeyW', 'ArrowUp') - D('KeyS', 'ArrowDown') + foot.sy, s = D('KeyD') - D('KeyA') + foot.sx; look.yaw += (D('ArrowLeft') - D('ArrowRight')) * dt * 2;
  for (const g of navigator.getGamepads ? navigator.getGamepads() : []) if (g && g.axes.length > 1) { if (Math.abs(g.axes[0]) > .2) s += g.axes[0]; if (Math.abs(g.axes[1]) > .2) f -= g.axes[1]; }
  if (sat.st && Math.hypot(f, s) > .3 && !paused) standUp();
  foot.y += ((sat.st === 'sit' ? 2.3 : 2.62) - foot.y) * Math.min(1, dt * 6); if (sat.st) { const u = crowdOf(sat.car), [a, z] = sat.st === 'sit' ? u.spots[sat.j] : u.poles[sat.j], k = Math.min(1, dt * 5); foot.v = 0; foot.x += (a * u.flip * (sat.st === 'sit' ? .93 : .6) - foot.x) * k; foot.t += (train.q[sat.car].at + z * u.flip - foot.t) * k; return; }
  const l = Math.hypot(f, s), v = paused || !l ? 0 : 1.5 * dt / Math.max(1, l), a = .28 + look.yaw, q0 = foot.t, x0 = foot.x; let dz = (-Math.cos(a) * f - Math.sin(a) * s) * v, dx = (-Math.sin(a) * f + Math.cos(a) * s) * v;
  const Q = train.q, thru = i => train.t.style[0] === 'm' || train.t.style === 'r' && i % 2 === 0, /* проход из вагона i в следующий */ CW = train.t.style[0] === 'm' ? 2.35 : 2.1, half = t => { let i = Q.findIndex(c => Math.abs(t - c.at) <= c.L / 2 - .12); if (i < 0) { const j = Q.findIndex(c => c.at > t); return j > 0 && thru(j - 1) ? .42 : -1; } const c = Q[i], z = t - c.at, e = c.L / 2; if (c.cab && (c.rear ? z > e - CW : z < CW - e)) return -1; if (Math.abs(z) > e - .45 && !(z > 0 ? i < Q.length - 1 && thru(i) : i && thru(i - 1))) return -1; if (Math.abs(z) > e - .45) return .42; return c.doors.some(d => Math.abs((c.rear ? -d : d) - z) < train.t.dw / 2 - .1) ? .95 : .5; };
  const wide = half(foot.t + dz); if (wide > 0) { if (Math.abs(x0) > wide + .02) dz = 0; else foot.t += dz; } const w = half(foot.t); foot.x = clamp(x0 + dx, -w, w); foot.v = Math.hypot(foot.t - q0, foot.x - x0) / Math.max(dt, .001); foot.p = (foot.p || 0) + foot.v * dt;
}
function walkCam(sh) {
  const Q = train.q, y = foot.y + Math.sin(foot.p * 7.5) * .018 * Math.min(1, foot.v) + Math.sin(now * 23) * sh, pos = (i, o) => { train.cars[i].updateMatrixWorld(); return o.set(foot.x + Math.sin(now * 9) * sh, y, foot.t - Q[i].at).applyMatrix4(train.cars[i].matrixWorld); }; let i = 0; while (i < Q.length - 1 && foot.t > Q[i].at + Q[i].L / 2 + Q[i].gap / 2) i++; foot.car = i;
  cam.position.copy(pos(i, vA)); const e = foot.t - Q[i].at, h = Q[i].L / 2 + Q[i].gap / 2, j = e > 0 ? i + 1 : i - 1, k = clamp((Math.abs(e) - h + .6) / 1.2, 0, .5); cam.quaternion.copy(train.cars[i].quaternion); if (k > 0 && train.cars[j]) { cam.position.lerp(pos(j, vB), k); cam.quaternion.slerp(train.cars[j].quaternion, k); } // стык вагонов на повороте проходим без рывка
  eu.set(-.12 + look.pitch, .28 + look.yaw, sat.st ? 0 : clamp(trip.a || 0, -1.5, 1.5) * .02); cam.quaternion.multiply(qq.setFromEuler(eu));
}
function stick() { const d = document.createElement('div'), n = document.createElement('i'); d.id = 'walk'; d.append(n); document.getElementById('hud').append(d); let id = null; const mv = e => { const r = d.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left) / R - 1, y = (e.clientY - r.top) / R - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } foot.sx = Math.abs(x) < .12 ? 0 : x; foot.sy = Math.abs(y) < .12 ? 0 : -y; n.style.transform = `translate(${x * R * .55}px,${y * R * .55}px)`; }; d.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; try { d.setPointerCapture(id); } catch (x) { /* палец уже убран */ } mv(e); }); d.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) d.addEventListener(t, e => { if (e.pointerId !== id) return; id = null; foot.sx = foot.sy = 0; n.style.transform = ''; }); }
{ addEventListener('DOMContentLoaded', stick); addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (/^Arrow/.test(e.code) && (rides() || up.on)) e.preventDefault(); foot.keys[e.code] = true; }); addEventListener('keyup', e => { foot.keys[e.code] = false; }); addEventListener('blur', () => { foot.keys = {}; }); }
function camera(dt) {
  let cs = 0; if (mode === 'depot' && depotCab && show) { if (cam.view && cam.view.enabled) cam.clearViewOffset(); const c = show.cars[0]; c.updateMatrixWorld(true); cam.position.copy(vA.copy(show.cab.eye).setZ(show.cab.eye.z - show.L / 2)).applyMatrix4(c.matrixWorld); eu.set(-.2 + look.pitch, .03 + look.yaw, 0); cam.quaternion.setFromEuler(eu); shift(show); return -1; }
  if (mode === 'depot') { const tall = innerWidth < innerHeight; if (!orbit.hand) orbit.a += dt * .02; const R = orbit.r * (tall ? 1.35 : 1); cam.position.set(Math.sin(orbit.a) * R, 600 + orbit.y, 2 - Math.cos(orbit.a) * R); cam.position.x = clamp(cam.position.x, -14, 14); cam.position.z = Math.max(cam.position.z, -14); const wide = innerWidth > 900 ? 1 : 0; cam.lookAt(vA.set(0, 601.7, 3)); cam.setViewOffset(innerWidth, innerHeight, tall ? innerWidth * .16 : 0, innerHeight * (tall ? .1 : .07 * wide), innerWidth, innerHeight); return -1; }
  if (cam.view && cam.view.enabled) cam.clearViewOffset(); const q = trip, sh = Math.min(1, q.v / 20) * .006;
  if (rides()) { walkStep(dt); if (!paused) seatStep(dt); walkCam(sh); train.aside(foot.car, foot.x, foot.t - train.q[foot.car].at, dt); return q.s; }
  if (camMode === 0 || camMode === 2) { const c = train.cars[camMode ? 1 : 0], e = camMode ? vA.set(.1, 2.62, train.L / 2 - 1.2) : vA.copy(train.cab.eye).setZ(train.cab.eye.z - train.L / 2); e.y += Math.sin(now * 23) * sh; e.x += Math.sin(now * 9) * sh; c.updateMatrixWorld(); cam.position.copy(e).applyMatrix4(c.matrixWorld); eu.set((camMode ? -.12 : -.13) + look.pitch, (camMode ? .28 : .03) + look.yaw, 0); cam.quaternion.copy(c.quaternion).multiply(qq.setFromEuler(eu)); if (camMode === 0) { cam.position.add(vB.set(0, 0, q.a * .02).applyQuaternion(c.quaternion)); shift(train); } return q.s; }
  if (camMode === 1) { cs = q.s + 9.5; const o = W.at(cs, -1 + look.yaw * .8, 2.2 + look.pitch); cam.position.set(o.x, o.y, o.z); const p = W.at(q.s - 6, .1, 2); cam.lookAt(p.x, p.y, p.z); return cs; }
  const st = ST[q.i && !q.stand && q.s < ST[q.i].a - 260 && q.s < ST[q.i - 1].stop + 150 ? q.i - 1 : q.i], sg = sideOf(st), o = W.at(st.stop - 16, sg * 3.35, W.PH + 1.65); cam.position.set(o.x, o.y, o.z); const p = W.at(clamp(q.s - 4, st.a - 40, st.stop + 5), 0, 2); cam.lookAt(p.x, p.y, p.z); cam.rotateY(look.yaw); return st.stop;
}
/* Зеркала и камеры: та же сцена глазами зеркала, в маленькую картинку и не каждый кадр. В тоннеле зеркала тёмные, камеры выключены */
const eyeCam = new T.PerspectiveCamera(40, 1, .05, 400); let eyeN = 0, eyeRT = [], eyeTr = null;
const nearSt = (a, b) => ST.find(t => trip.s > t.a - a && trip.s < t.b + b);
function eyes() {
  const c = train.cab; if (eyeTr !== train) { for (const r of eyeRT) r.dispose(); eyeRT = []; eyeTr = train; } if (camMode) return; eyeN++;
  const rt = (i, w, h) => eyeRT[i] || (eyeRT[i] = new T.WebGLRenderTarget(w, h, { samples: sharp > 1 ? 4 : 0 })), pace = sharp > 1 ? 3 : 7, plat = tgt().side === 'L' ? -1 : 1, M = c.g.parent;
  const snap = (r, x, y, z, yaw, pitch, fov, hide) => { M.updateWorldMatrix(true, false); eyeCam.fov = fov; eyeCam.aspect = r.width / r.height; eyeCam.updateProjectionMatrix(); eyeCam.position.set(x, y, z).applyMatrix4(M.matrixWorld); eu.set(pitch, PI + yaw, 0); M.getWorldQuaternion(eyeCam.quaternion); eyeCam.quaternion.multiply(qq.setFromEuler(eu)); for (const o of hide) o.visible = false; ren.setRenderTarget(r); ren.render(scene, eyeCam); ren.setRenderTarget(null); for (const o of hide) o.visible = true; };
  if (c.eyes.mirrors) { const lit = nearSt(40, 60) || W.isOpen(trip.s, 20), all = [c.eyes.near]; c.eyes.mirrors.forEach((q, i) => { const m = q.m.material; if (!lit) { if (m.map) { m.map = null; m.color.set('#2a3034'); m.needsUpdate = true; } return; }
      if (m.map && eyeN % (q.e === plat ? pace : pace * 4) !== i) return; const r = rt(i, q.w, q.h); snap(r, q.x, q.y, q.z + .1, q.e * .1, -.07, 46, all); if (!m.map) { m.map = r.texture; m.color.set('#ffffff'); m.needsUpdate = true; } }); return; }
  const d = c.cams, st = nearSt(2, 30), m = d.pic.material; if (!!st !== d.on) { d.on = !!st; if (st) d.n = sideOf(st) < 0 ? 1 : 3; else { m.map = null; m.color.set('#05080b'); m.needsUpdate = true; } } TRAIN.camKeys(d); for (const q of c.eyes.ears) q.led.material.color.set(d.on ? '#3dff86' : '#3a1410');
  if (!d.on || m.map && d.shown === d.n && eyeN % pace) return; d.shown = d.n; const r = rt(0, 512, 384), q = c.eyes.ears[d.n === 1 ? 0 : 1]; if (d.n === 2) snap(r, 0, 2.95, 2.25, 0, -.3, 78, [d.g]); else snap(r, q.x, q.y, q.z, q.e * .12, -.16, 52, [d.g]); if (!m.map) { m.map = r.texture; m.color.set('#ffffff'); m.needsUpdate = true; }
}
function pickCam(n) { const c = mode === 'drive' && !paused && train && train.cab.cams; if (!c) return false; if (!c.on) { UI.toast('Камеры включаются на станциях'); return true; } c.n = n; SND.notch(); return true; }
/* Сдвигает картинку влево ровно настолько, чтобы кнопки справа не закрывали пульт */
function shift(tr) {
  if (innerWidth < innerHeight * 1.2) return; const y = look.yaw, p = look.pitch, k = innerWidth + 'x' + innerHeight + tr.t.id + mode; if (shift.k !== k && !y && !p) { const b = document.querySelector(mode === 'drive' ? '.controls' : '#card').getBoundingClientRect(); if (!b.width) return; cam.updateMatrixWorld(true); tr.cab.scr.updateWorldMatrix(true, false); let R = 0, L = 1e9; for (const x of [-.68, .68]) for (const e of [-.255, .255]) { vB.set(x, e, 0).applyMatrix4(tr.cab.scr.matrixWorld).project(cam); const q = (vB.x + 1) / 2 * innerWidth; R = Math.max(R, q); L = Math.min(L, q); } shift.k = k; shift.d = Math.max(0, Math.min(R + 14 - b.left, L - 12)); }
  if (shift.k === k && shift.d) cam.setViewOffset(innerWidth, innerHeight, shift.d, 0, innerWidth, innerHeight);
}
function lights(cs) {
  const o = mode === 'drive' && W.isOpen(cs, 6) ? 1 : 0; openK = damp(openK, o, 3, 1 / 60); { const n = W.dark; scene.fog.color.setRGB(lerp(.004, n ? .012 : .55, openK), lerp(.004, n ? .018 : .72, openK), lerp(.006, n ? .045 : .82, openK)); } scene.background.copy(scene.fog.color); scene.fog.near = lerp(30, 200, openK); scene.fog.far = lerp(420, 1400, openK);
  if (mode !== 'drive') return; const a = W.at(trip.s + .3, 0, 1.4), b = W.at(trip.s + 40, 0, .9); beam.position.set(a.x, a.y, a.z); beam.target.position.set(b.x, b.y, b.z); beam.intensity = 260;
}

/* ---------- ПОДСКАЗКИ ---------- */
function guide() {
  const q = trip, st = tgt(), d = -err(), key = st.side === 'L' ? 'A' : 'D'; if (q.back) return 'Осаживаем поезд'; if (q.stand && !q.served) { if (!q.want && !q.k) return `Откройте двери ${st.side === 'L' ? 'слева' : 'справа'}: ${key}`; if (q.i === q.last) return 'Конечная станция'; if (q.want && pl.some(p => p.run && p.st === 'run')) return 'Ждём опоздавших'; const b = boarding(), dep = q.sched[q.i].dep - q.t; if (jammed()) return 'Двери держат: нажмите 3'; if (q.want && b >= .97) return dep > 3 ? `Все сели. До отправления ${Math.ceil(dep)} с` : 'Закройте двери: F'; return q.want ? `Посадка ${Math.round(b * 100)}%` : 'Двери закрываются'; }
  if (d < -2.5) return q.v ? 'Проехали рейку, тормозите!' : 'Осадите поезд: B'; if (q.auto) return ''; const r = redAhead(), bd = q.v * q.v / (2 * train.t.brk * .7); if (r < bd + 60 && r < d) return q.v > .5 ? 'Впереди красный, тормозите' : 'Ждём: впереди стоит поезд'; if (q.v === 0 && q.h <= 0) return 'Поехали: W или стрелка вверх'; if (d < bd + 25 && q.h > -2 && q.v > 1.5) return 'Тормозите: S'; if (d < 230 && d > 0) return `До рейки ${Math.round(d)} м`; return '';
}
function hud() { const q = trip, i = q.i, d = -err(), t = q.t, late = q.stand ? t - q.sched[i].dep : t - q.sched[i].arr, lt = q.stand ? late : Math.max(late, t + Math.max(0, d) / 15 - q.sched[i].arr); let nl = null; for (let x = 20; x < 320; x += 10) { const l = W.limitAt(q.s + x); if (l < q.lim) { nl = [l, x]; break; } }
  if (q.m) UI.task(q.m.name, taskText());
  UI.hud({ seat: seatText(), exit: canExit(), deck: canDeck(), jam: jammed(), red: atRed(), festive: festive(), change: (c => c && c.line)(link()), runs: pl.some(p => p.st === 'run'), q, st: tgt(), d, v: q.v * 3.6, lim: q.lim, nl, late: lt, old: camMode === 0 && /^[an]$/.test(train.cab.k), sig: q.sig && q.sig.s - q.s < 400 ? q.sig.st : 'g', sigD: q.sig ? q.sig.s - q.s : 0, guide: guide(), prog: progress(), money: save.money, load: q.pax / (train.t.cap * train.t.cars) }); return { nl, sw: { doorL: !!q.want && q.side < 0, doorR: !!q.want && q.side > 0 }, load: q.pax / (train.t.cap * train.t.cars), keys: { doorL: q.stand && !q.served && !q.want && !q.k && tgt().side === 'L', doorR: q.stand && !q.served && !q.want && !q.k && tgt().side === 'R', close: !!q.want && lt > -3 && i !== q.last && !pl.some(p => p.st === 'run'), auto: q.auto }, v: q.v * 3.6, h: q.h, lim: q.lim, sig: q.sig ? q.sig.st : 'g', clock: clock(), late: (lt > 0 ? '+' : '−') + Math.floor(Math.abs(lt) / 60) + ':' + String(Math.floor(Math.abs(lt) % 60)).padStart(2, '0'), lateBad: lt > 15, doors: q.k > 0 }; }
const clock = () => { const b = { calm: 13 * 60 + 5, rush: 8 * 60 + 10, night: 23 * 60 + 40 }[trip.key] * 60 + trip.t - (trip.m && trip.m.late || 0); return String(Math.floor(b / 3600) % 24).padStart(2, '0') + ':' + String(Math.floor(b / 60) % 60).padStart(2, '0'); };
const progress = () => { const q = trip, i = ST.findIndex(s => s.stop > q.s - .5 - 2); if (i < 0) return ST.length - 1; if (!i) return 0; return i - 1 + clamp((q.s - ST[i - 1].stop) / (ST[i].stop - ST[i - 1].stop), 0, 1); };

const IDLE = { v: 0, h: 0, lim: 60, sig: '', clock: 'Депо', late: '', doors: false, keys: {}, load: 0 };
function frame(dt) {
  now += dt; if (up.on) { deckStep(dt); W.rain(cam, dt); ren.render(scene, cam); return; } if (mode === 'drive' && !paused) { let r = dt; while (r > 0 && !trip.done) { const d = Math.min(r, 1 / 40); step(d); r -= d; } train.place(trip.s); const tun = W.stAt(trip.s) || W.isOpen(trip.s) ? 0 : 1; let cv = 0; for (const c of W.CURVES) if (trip.s > c.a && trip.s < c.b) cv = 1; SND.run(Math.abs(trip.v), trip.h > 0 ? trip.h / 4 : trip.h / 6, dt, true, tun, W.stAt(trip.s) ? Math.min(1, pl.length / 30) : 0, cv); TRAIN.dash(train.cab, hud(), performance.now()); }
  if (mode === 'depot' && show) { const o = depotDoors ? 1 : 0; if (o !== depotK) { depotK = clamp(depotK + (o - depotK > 0 ? 1 : -1) * dt / .9, 0, 1); for (const e of [-1, 1]) show.doors(e, depotK * depotK * (3 - 2 * depotK)); } if (depotCab) TRAIN.dash(show.cab, IDLE, performance.now()); }
  const cs = camera(dt); if (mode === 'drive') { W.update(cs, dt); W.rain.s = cs; W.rain(cam, paused ? 0 : dt); train.info(board()); if (!paused) train.wipe(dt, wipeOn || W.wet && W.isOpen(trip.s)); } lights(cs); if (mode === 'drive') eyes(); ren.render(scene, cam);
}
const act = {
  cam1() { pickCam(1); }, cam2() { pickCam(2); }, cam3() { pickCam(3); }, doorL() { openDoors(-1); }, doorR() { openDoors(1); }, close: closeDoors, horn() { SND.horn(); if (trip && !paused) for (const z of trip.zones) if (!z.horn && z.a - trip.s < 320 && z.a > trip.s) { z.horn = 1; break; } }, hold() { announce(trip && trip.want ? 3 : 1); }, ann1() { announce(1); }, ann2() { announce(2); }, ann3() { announce(3); }, ann4() { announce(4); }, ann5() { announce(5); }, ann6() { announce(6); }, ann7() { announce(7); }, ann0() { announce(0); }, info() { UI.info(); }, back: reverse, auto: toggleAuto, wiper() { wipeOn = !wipeOn; UI.toast(wipeOn ? 'Дворники включены' : 'Дворники выключены'); }, camera() { if (trip) setCam(TOWN && TOWN.pass ? camMode % 3 + 1 : (camMode + 1) % 4); }, leave, skip() { SND.hush(); if (TOWN && TOWN.job) TOWN.post({ out: '', job: { skip: true } }); }, town() { if (TOWN) TOWN.post({ out: '', sum: TOWN.sum }); }, turn() { save.line = LINES[save.line].pair; const f = TOWN.enter(save.line, ST[trip.i].id); UI.close(); depotless(); start(undefined, f); }, sound() { UI.sound(SND.toggle()); }, eb() { lever(-6); }, tDoors() { depotDoors = !depotDoors; SND.door(); UI.tools(depotDoors, depotCab); }, tCab() { depotCab = !depotCab; look.yaw = look.pitch = 0; show.inside(depotCab); cam.fov = depotCab ? cabFov() : 55; cam.updateProjectionMatrix(); UI.tools(depotDoors, depotCab); }, map() { UI.scheme(); }, transfer, cheats() { UI.cheats(); }, resume() { UI.close(); }, reset() { UI.close(); GAME.reset(); },
  seat: seatAct, deck() { deckTo(!up.on); }, pause() { if (up.on) { deckTo(false); return; } if (!trip || trip.done) return; paused = !paused; SND.pauseVoice(paused); if (paused) { SND.run(0, 0, 0, false, 0, 0, 0); UI.pause(); } else UI.close(); }, full() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => UI.toast('Браузер не разрешил полный экран')); },
  go(mid) { mid = typeof mid === 'string' ? mid : undefined; if (!mid && !owned(save.view)) return; if (!mid) fit(); UI.close(); const l0 = LINES[save.line], from = !mid && l0.starts && l0.starts.includes(save.from) ? save.from : 0; const t = TRAINS[save.view], last = save.last; save.last = t.id; store(); if (!last || CFG.TRAINS[last].theme !== t.theme) { SND.init(); UI.splash(last ? CFG.TRAINS[last].year : 1920, t, () => start(mid, from)); } else start(mid, from); }, from(i) { const l = LINES[save.line]; if (!l.starts || !l.starts.includes(i)) return; save.from = i; store(); UI.depot(); }, again() { const m = trip.mid; UI.close(); depotless(); start(m); }, depot() { UI.close(); depot(); }, buy() { const t = TRAINS[save.view]; if (owned(t.id) || save.money < t.price) return; save.money -= t.price; save.own.push(t.id); store(); SND.init(); SND.coin(); UI.depot(); }
};
/* Тумблер на пульте щёлкает и тогда, когда команду дали с клавиатуры */
for (const n of ['doorL', 'doorR', 'close', 'horn', 'hold', 'camera', ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => 'ann' + i)]) { const f = act[n]; act[n] = () => { const c = trip && train && train.cab; if (c) (c.flick = c.flick || {})[n.startsWith('ann') ? 'hold' : n] = performance.now(); f(); }; }
function depotless() { for (const x of [train, ahead.T, opp.T]) x.dispose(); train = ahead = opp = trip = null; clearPeople(); peopleAt = -1; }
function input() {
  const K = { KeyA: 'doorL', KeyD: 'doorR', KeyF: 'close', KeyH: 'horn', KeyC: 'camera', KeyM: 'sound', KeyU: 'full', KeyB: 'back', KeyO: 'auto', KeyG: 'wiper', Digit1: 'ann1', Digit2: 'ann2', Digit3: 'ann3', Digit4: 'ann4', Digit5: 'ann5', Digit6: 'ann6', Digit7: 'ann7', KeyN: 'ann0', KeyT: 'transfer', KeyR: 'deck', KeyE: 'seat', Enter: 'leave', Escape: 'pause', KeyP: 'pause' };
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (up.on) { if (/^(KeyR|Enter|Escape)$/.test(e.code) && !e.repeat) deckTo(false); return; } if (e.shiftKey && /^Digit[123]$/.test(e.code) && !e.repeat && mode === 'drive' && !camMode && pickCam(+e.code[5])) return; if (mode !== 'drive' || TOWN && TOWN.pass && !/Enter|Escape|Key[CMTPRE]/.test(e.code)) return; if (e.code === 'KeyW' || e.code === 'ArrowUp') { e.preventDefault(); lever(Math.floor(trip.h) + 1); } else if (e.code === 'KeyS' || e.code === 'ArrowDown') { e.preventDefault(); lever(Math.max(-5, Math.ceil(trip.h) - 1)); } else if (e.code === 'KeyX' || e.code === 'Digit0') lever(0); else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) lever(-6); } else if (K[e.code] && !e.repeat && (!paused || /pause|sound|full/.test(K[e.code]))) act[K[e.code]](); UI.lever(trip ? trip.h : 0); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && act[b.dataset.act]) { SND.init(); act[b.dataset.act](); b.blur(); } }); const v = ren.domElement; let p = null;
  const ray = new T.Raycaster(), m2 = new T.Vector2(), key = e => { const tr = mode === 'drive' ? train : null; if (!tr || camMode || paused) return null; m2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(m2, cam); const d = tr.cab.cams, b = d && ray.intersectObjects([d.keys, d.pic])[0]; if (b) return b.object === d.keys ? 'cam' + (1 + Math.min(2, Math.floor(b.uv.x * 3))) : 'cam' + (d.n % 3 + 1); const h = ray.intersectObject(tr.cab.scr)[0]; return h ? TRAIN.keyAt(h.uv, tr.t) : null; };
  v.addEventListener('pointermove', e => { if (!p) v.style.cursor = key(e) ? 'pointer' : ''; });
  v.addEventListener('pointerdown', e => { const k = key(e); if (k) { SND.init(); act[k](); return; } p = [e.clientX, e.clientY, e.pointerId]; tap = [e.clientX, e.clientY, performance.now()]; v.setPointerCapture(e.pointerId); }); let tap = null; v.addEventListener('pointerup', e => { if (!tap || !rides() || paused || up.on || Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) > 9 || performance.now() - tap[2] > 500) return; m2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(m2, cam); seatTap(ray); }); for (const n of ['pointerup', 'pointercancel']) v.addEventListener(n, e => { if (p && p[2] === e.pointerId) p = null; });
  v.addEventListener('pointermove', e => { if (!p) { if (e.pointerType === 'mouse') v.style.cursor = key(e) ? 'pointer' : ''; return; } if (e.pointerId !== p[2]) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p = [e.clientX, e.clientY, p[2]]; if (mode === 'depot' && !depotCab) { orbit.a += dx * .006; orbit.hand = true; orbit.y = clamp(orbit.y + dy * .012, .6, 6); } else { const w = camMode === 1 && mode !== 'depot' && !rides() && !up.on ? -1 : 1; /* картинка идёт за курсором и за пальцем */ look.yaw = rides() || up.on ? look.yaw + dx * .004 : clamp(look.yaw + dx * .004 * w, camMode === 2 ? -3.2 : -1.6, camMode === 2 ? 3.2 : 1.6); look.pitch = clamp(look.pitch + dy * .003 * w, -.8, .6); } }); v.addEventListener('wheel', e => { if (mode === 'depot') orbit.r = clamp(orbit.r + e.deltaY * .01, 6, 15); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'drive' && !paused && !up.on) act.pause(); });
}
let sharp = 2, slow = 0, frames = 0; // если компьютер не успевает, чёткость снижается сама
function pace(dt) { if (mode !== 'drive' || paused || dt > .5) { slow = frames = 0; return; } slow += dt; if (++frames < 60 || slow < 2) return; const f = slow / frames, top = Math.min(devicePixelRatio || 1, sharp); slow = frames = 0; if (f > .036 && top > 1) { sharp = Math.max(1, top - .35); size(); } } // 30 кадров — это режим экономии энергии, его не трогаем
/* Дисплей камер стоит слева от пульта. На узком экране он ушёл бы за край, тогда место ему на стойке справа */
function seat() { const d = train && train.cab && train.cab.cams; if (d) TRAIN.camSeat(d, innerHeight < 500 ? 2 : innerWidth / innerHeight < 1.95 ? 1 : 0); }
function size() { seat(); const w = innerWidth, h = innerHeight; ren.setPixelRatio(Math.min(devicePixelRatio || 1, sharp)); ren.setSize(w, h, false); cam.aspect = w / h; if (trip ? camMode === 0 : depotCab) cam.fov = cabFov(); cam.updateProjectionMatrix(); shift.k = null; }
function init() {
  ren = new T.WebGLRenderer({ canvas: document.getElementById('view'), antialias: true, powerPreference: 'high-performance' }); scene = new T.Scene(); scene.background = new T.Color('#050506'); scene.fog = new T.Fog('#050506', 30, 420); cam = new T.PerspectiveCamera(55, 1, .06, 2200); beam = new T.SpotLight('#fff0d2', 0, 170, .5, .7, 1.25); scene.add(beam, beam.target);
  useLine(save.line); buildHall(); size(); addEventListener('resize', size); input(); UI.init(); depot(); document.getElementById('boot').remove(); let last = performance.now(); const loop = t => { const raw = (t - last) / 1000, dt = Math.min(.1, raw); last = t; pace(raw); frame(Math.max(0, dt)); requestAnimationFrame(loop); }; requestAnimationFrame(loop); if (TOWN) { if (TOWN.job) { const J = TOWN.job; save.line = LINES[J.line] ? J.line : 0; const f = TOWN.enter(save.line, J.from); J.stops = Array.from({ length: J.n + 1 }, (_, i) => f + i); useLine(save.line); start(); } else if (TOWN.pass) { const n = +TOWN.Q.line || 0; save.line = LINES[n] ? n : 0; start(undefined, TOWN.enter(save.line, TOWN.Q.from)); } TOWN.post({ ready: 1 }); }
}
function mission(id) { const m = CFG.MISSIONS[id]; if (!m) return; save.view = m.train; store(); if (missOpen(id)) { act.go(id); return; } UI.tab('train'); depotTrain(); UI.mode('depot', TRAINS[m.train]); UI.depot(); UI.toast(`Для миссии «${m.name}» нужен этот поезд. Сначала купите его`); }
function cheat(n) { if (![5000, 25000, 100000].includes(n)) return; save.money += n; store(); SND.init(); SND.coin(); UI.close(); UI.depot(); UI.note('+' + UI.rub(n)); }
document.addEventListener('fullscreenchange', () => UI.full(!!document.fullscreenElement));
window.GAME = { init, sat, foot, up, walkStep, look, cheat, mission, missOpen, goalOk, step, get people() { return pl; }, orbit, act, lever, owned, store, get save() { return save; }, get trip() { return trip; }, get train() { return train; }, get ahead() { return ahead; }, get ren() { return ren; }, get cam() { return cam; }, look, get camMode() { return camMode; }, get mode() { return mode; }, get paused() { return paused; }, setCam, setLook(y, p) { look.yaw = y; look.pitch = p; }, setTrain(id) { save.view = id; fit('train'); store(); depotTrain(); UI.mode('depot', TRAINS[id]); UI.depot(); }, setLivery(i) { save.liv[save.view] = i; store(); depotTrain(); UI.depot(); }, setShift(k) { save.shift = k; store(); UI.depot(); }, setLine(i) { if (!LINES[i]) return; save.line = i; fit('line'); store(); depotTrain(); UI.mode('depot', TRAINS[save.view]); UI.depot(); }, setFree(v) { save.free = v; store(); UI.depot(); }, reset() { save = fresh(); store(); depot(); },
  /* быстрая прокрутка для проверок */ sim(sec, fn) { for (let i = 0; i < sec * 40 && trip && !trip.done; i++) { step(1 / 40); if (fn && fn(trip)) return true; } return false; }, boarding };
})();
