/* Миссии-цепочки: рабочий маршрут, ритуальный рейс, свадьба, медосмотр. Шаги описаны в config.js → MISSIONS. */
(function () {
'use strict';
const T = THREE, { clamp, lerp, Batch } = KIT, rnd = a => a[Math.floor(Math.random() * a.length)];
let G, bearers = [], coffin = null, docs = []; const P = id => CFG.PLACES[id] || CFG.STOPS[id]; // G — то, что даёт game.js

function start(kind, m) {
  clear(); const steps = []; for (const s of m.steps) if (s.pick) for (const at of s.pick.slice().sort(() => Math.random() - .5).slice(0, m.count)) steps.push(Object.assign({}, s, { at })); else steps.push(Object.assign({}, s));
  const task = { type: 'chain', kind, m, steps, i: 0, t: 0, earned: 0, comfort: 100, n: 0 }; for (const s of steps) if (s.do === 'on' || s.do === 'med') s.wait = Array.from({ length: s.n }, (_, k) => { const p = G.waiter(P(s.at), (k - (s.n - 1) / 2) * 1.05); p.hat = !!m.hat; p.box = !!m.box && k % 5 < 3; if (m.sc) p.sc = m.sc * (.95 + Math.random() * .1); if (m.wear) p.col = m.wear[k % m.wear.length]; p.bag = !!m.bags && k % 4 < 3; if (s.guard) p.col = k < s.guard ? '#23365c' : '#26282b'; if (kind === 'funeral') p.col = rnd(['#26282b', '#33363a', '#2b2b30', '#3b3636']); if (s.couple && k < 2) p.col = k ? '#1d1f24' : '#ffffff'; return p; });
  if (steps[0].sign) G.bus().setBoard('101', steps[0].sign); else if (m.own) G.bus().setBoard('', 'Заказной'); if (kind === 'med') doctors(true);
  if (steps[0].do === 'coffinIn') { makeCoffin(); team(P(steps[0].at)); } if (m.escort) escort(P(steps[0].at)); if (kind === 'cash') { if (G.bus().bags) G.bus().bags(0); bankSign(); } return task;
}
/* Два врача: в пути стоят в салоне, на точке выходят к дверям и встречают пациентов */
let salon = null; const WHITE = '#fbfbf8';
function doctors(on) {
  if (!on) { if (salon) { salon.parent.remove(salon); salon = null; } return; } doctors(false); const b = G.bus(), g = b.g, x = new Batch(); salon = new T.Group();
  for (const [q, z] of [[0, .3], [1, -1.1]]) { const p = new T.Group(), body = new T.Mesh(BUS.personBody, new T.MeshLambertMaterial({ vertexColors: true, color: WHITE })), head = new T.Mesh(BUS.personHead, new T.MeshLambertMaterial({ vertexColors: true })); const c = new Batch(); c.box(.075, .25, .03, 0, .66, -.135, '#d8141c'); c.box(.25, .075, .03, 0, .66, -.135, '#d8141c'); for (const w of [-.09, .09]) c.box(.14, .4, .16, w, .18, 0, WHITE); c.cyl(.13, .145, .1, 0, 1.22, -.01, '#ffffff', 10); p.add(body, head, c.mesh(new T.MeshLambertMaterial({ vertexColors: true }))); p.position.set(q ? -.12 : .12, g.floor, g.wb * .5 + z); p.rotation.y = q ? Math.PI * .92 : .3; salon.add(p); } void x; b.body.add(salon);
}
function docsOut(t) { // вышли: один у дверей, второй принимает очередь
  if (docs.length || !salon) return; salon.visible = false; const st = G.st, rx = -Math.cos(st.h), rz = Math.sin(st.h); for (const k of [0, 1]) { const p = G.stepOut(), s = k ? 2.1 : -1.5, w = k ? 1.5 : 1; Object.assign(p, { col: WHITE, leg: WHITE, med: true, sp: 1.8, sc: 1, end: false, tx: p.x + rx * w + Math.sin(st.h) * s, tz: p.z + rz * w + Math.cos(st.h) * s, done: q => { q.h = Math.atan2(rx, rz) + (k ? -.5 : .5); } }); docs.push(p); } void t;
}
function docsIn() { if (!docs.length) return true; if (!docs.back) { docs.back = true; docs.in = 2; const D = docs; for (const p of docs) G.goIn(p, () => { D.in--; }); } if (docs.in > 0) return false; docs = []; if (salon) salon.visible = true; return true; }
function clear() { cashOff(); doctors(false); for (const p of docs) p.dead = true; docs = []; for (const c of cars) c.car.free(); cars = []; trail = []; for (const p of bearers) p.dead = true; bearers = []; if (coffin) { coffin.parent.remove(coffin); coffin.geometry.dispose(); coffin.material.dispose(); coffin = null; } }
const waiting = task => task.steps.flatMap(s => s.wait || []);
function drop(task) { for (const p of waiting(task)) p.dead = true; clear(); }

/* ---------- Гроб и носильщики ---------- */
function makeCoffin() { // вытянутый шестигранник с крышкой
  const b = new Batch(), sh = k => { const s = new T.Shape(); s.moveTo(-.2 * k, -.95 * k); s.lineTo(.2 * k, -.95 * k); s.lineTo(.31 * k, .5 * k); s.lineTo(.2 * k, .95 * k); s.lineTo(-.2 * k, .95 * k); s.lineTo(-.31 * k, .5 * k); return s; };
  b.add(new T.ExtrudeGeometry(sh(1), { depth: .26, bevelEnabled: false }).rotateX(-Math.PI / 2), '#5a2f28'); b.add(new T.ExtrudeGeometry(sh(1.03), { depth: .05, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, .26, 0), '#c9b98c'); b.add(new T.ExtrudeGeometry(sh(.86), { depth: .09, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, .31, 0), '#5a2f28');
  coffin = b.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true); G.scene.add(coffin);
}
const from = e => { const p = CITY.point(e, CITY.curb(e) + 5); return { x: p.x, z: p.z, h: p.h }; };
function team(e) { const p = from(e); for (let k = 0; k < 4; k++) { const q = CITY.person({ st: 'hold', x: 0, z: 0, h: 0, sc: 1, col: '#26282b' }); bearers.push(q); } carry(p.x, p.z, p.h, .62); }
function carry(x, z, h, y, hold = true) { // гроб в точке, люди по бокам
  coffin.position.set(x, y, z); coffin.rotation.y = h; const s = Math.sin(h), c = Math.cos(h); if (hold) bearers.forEach((p, k) => { const lx = k % 2 ? .5 : -.5, lz = k < 2 ? .55 : -.55; p.x = x + lx * c + lz * s; p.z = z - lx * s + lz * c; p.h = h; }); }
/* Дорога гроба: от тротуара за автобус и в люк. k 0..1, обратный ход — выгрузка */
function route(e) { const b = G.bus(), st = G.st, s = Math.sin(st.h), c = Math.cos(st.h), back = q => ({ x: st.x + s * (b.zR - q), z: st.z + c * (b.zR - q) }), a = from(e), near = back(1.75), side = { x: near.x - c * 4.2, z: near.z + s * 4.2 }; return { a, side, near, inn: back(-1.15), h: st.h }; }
function move(e, k) { const r = route(e), seg = k < .4 ? [r.a, r.side, k / .4, 0] : k < .7 ? [r.side, r.near, (k - .4) / .3, 1] : [r.near, r.inn, (k - .7) / .3, 2], u = seg[2], x = lerp(seg[0].x, seg[1].x, u), z = lerp(seg[0].z, seg[1].z, u), y = .62 + (G.bus().g.floor + .06 - .62) * clamp((k - .5) / .2, 0, 1), dir = seg[2] === undefined ? 0 : r.h; coffin.visible = k < .995; carry(x, z, dir, y, k < .7); if (k >= .7) { const w = r.near; const c = Math.cos(r.h), s = Math.sin(r.h); bearers.forEach((p, i) => { const lx = i % 2 ? .62 : -.62, lz = i < 2 ? .1 : -.75; p.x = w.x + lx * c + lz * s; p.z = w.z - lx * s + lz * c; }); } }
let hatch = 0; const setHatch = (t, dt) => { hatch = clamp(hatch + (t ? 1 : -1) * dt * 1.2, 0, 1); const b = G.bus(); if (b.setHatch) b.setHatch(hatch * hatch * (3 - 2 * hatch)); };

/* ---------- Инкассатор ----------
   Двери открываются на пару секунд: инкассатор вышел, дошёл до кассы, вернулся с сумкой. В банке выносит всё по одной. */
let guard = null, sign = null; const GREEN = '#2b4a38';
function bankSign() { const e = P('bank'), w = RESCUE.wall(e), p = CITY.point(CITY.shift(e, w.al), w.d - .16); sign = new T.Mesh(new T.PlaneGeometry(6, 1.1), new T.MeshLambertMaterial({ map: KIT.tex(512, 94, c => { c.fillStyle = '#1f5a3c'; c.fillRect(0, 0, 512, 94); c.fillStyle = '#f2c31a'; c.textAlign = 'center'; c.textBaseline = 'middle'; KIT.fitText(c, 'БАНК «СЕВЕРНЫЙ»', 256, 50, 480, 62, 'bold $px Arial'); }) })); sign.position.set(p.x, 4.6, p.z); sign.rotation.y = Math.atan2(-p.d.rx, -p.d.rz); G.scene.add(sign); }
function cashOff() { if (guard) { guard.dead = true; guard = null; } if (sign) { G.scene.remove(sign); sign.geometry.dispose(); sign.material.map.dispose(); sign.material.dispose(); sign = null; } }
function cash(dt, t, s, task, last) {
  const st = G.st, b = G.bus(), door = v => { if (st.doorOpen !== v) { st.doorOpen = v; SND.door(); } }, q = s.q = s.q || { k: 'open', left: task.n }; task.busy = true; G.lock(); q.t = (q.t || 0) + dt; const to = k => { q.k = k; q.t = 0; };
  if (q.k === 'open') { door(true); if (st.door > .9) { const p = CITY.point(CITY.shift(t, -3), CITY.curb(t) + 6.5); guard = G.stepOut(); Object.assign(guard, { col: GREEN, leg: '#1c2422', hat: true, sp: 2.4, sc: 1, end: false, box: s.do === 'bank', tx: p.x, tz: p.z, done: () => { to('in'); } }); if (s.do === 'bank') { q.left--; b.bags(q.left); } to('go'); } return s.do === 'cash' ? 'Инкассатор выходит' : 'Выносим выручку'; }
  if (q.k === 'go') { if (q.t > 1.3) door(false); if (q.t > 15) to('in'); return s.do === 'cash' ? 'Инкассатор идёт в кассу, двери закрыты' : `Сдаём сумки в банк, осталось ${q.left + 1}`; }
  if (q.k === 'in') { if (q.t < 1.6) return s.do === 'cash' ? 'Пересчитывают выручку…' : 'Сумку принимают…'; guard.box = s.do === 'cash'; door(true); if (st.door > .9) { G.goIn(guard, () => { guard = null; to('back'); }); to('ret'); } return 'Открываем двери'; }
  if (q.k === 'ret') { if (q.t > 14) { if (guard) guard.dead = true; guard = null; to('back'); } return s.do === 'cash' ? 'Инкассатор возвращается с сумкой' : 'Инкассатор возвращается'; }
  if (s.do === 'cash' && !q.got) { q.got = true; task.n++; b.bags(task.n); SND.coin(); UI.toast(`Сумка в сейфе: ${task.n} из ${task.m.count}`, 'good'); }
  if (s.do === 'bank' && q.left > 0) { to('open'); return ''; } door(false); if (st.door > .1) return 'Закрываем двери'; if (last) finish(task); else next(task); return '';
}

/* ---------- Ход миссии ---------- */
function next(task, msg) { task.i++; task.busy = false; task.look = 0; G.path(); if (task.i < task.steps.length) { const s = task.steps[task.i], same = s.at === task.steps[task.i - 1].at; if (s.sign) G.bus().setBoard('101', s.sign); UI.toast(msg || task.m.go || (same ? s.kind : 'Дальше: ' + CFG.low(P(s.at).name))); } G.store(); }
function finish(task) {
  const m = task.m, k = m.bar === 'time' ? clamp(1.6 - task.t / m.time, .15, 1) : task.comfort / 100; G.earn(m.pay, m.done, m.quiet); const b = Math.round(m.bonus * k * (task.hazOk ? 1.1 : 1)); if (b) G.earn(b, m.bar === 'time' ? `За ${Math.round(task.t)} с, премия` : `${m.comfortName} ${Math.round(task.comfort)}%, премия`, m.quiet); drop(task); G.store(); G.again(task.kind);
}
function step(dt, t, z, task) {
  const s = task.steps[task.i], m = task.m, st = G.st, b = G.bus(); if (!s) return ''; if (task.i || task.busy) task.t += dt; if (m.bar === 'time' && task.t > m.time && !task.late) { task.late = true; UI.toast(window.DEADLINE && DEADLINE.on ? 'Полной премии уже не будет, но время ещё есть' : 'Опоздали. Доезжайте, премия будет меньше', 'bad'); } G.board(-dt);
  const lim = m.limit && (G.onHw() ? m.hwLimit : m.limit); if (lim && st.pax && Math.abs(st.v) * 3.6 > lim) { task.comfort = Math.max(0, task.comfort - dt * 3); UI.hint(`Не быстрее ${lim} км/ч`, .6); }
  const cof = s.do === 'coffinIn' || s.do === 'coffinOut'; if (!cof && hatch > 0) setHatch(false, dt);
  if (!z) return task.busy ? 'Вернитесь в жёлтую зону' : ''; if (!G.stopped()) return 'Остановитесь в жёлтой зоне'; const last = task.i === task.steps.length - 1;
  if (cof) {
    if (!st.hazard && !task.busy) return 'Включите аварийку: X. Погрузка идёт с проезжей части'; if (st.hazard) task.hazOk = true; const out = s.do === 'coffinOut', T0 = 9; if (!task.busy) { task.busy = true; task.k = 0; if (out) { makeCoffin(); team(t); coffin.visible = false; } }
    setHatch(task.k < T0 + 1, dt); G.lock(); if (hatch < .98 && task.k < T0) return 'Открываем задний люк'; task.k += dt; const k = clamp(task.k / T0, 0, 1); if (coffin) move(t, out ? 1 - k : k);
    if (task.k < T0) return out ? 'Провожающие выносят гроб' : 'Гроб заносят через задний люк'; if (!out && bearers.length && task.k > T0 && !task.left) { task.left = true; for (const p of bearers) { const q = CITY.point(t, CITY.curb(t) + 6); Object.assign(p, { st: 'go', tx: q.x + Math.random() * 2, tz: q.z + Math.random() * 2, sp: 1.6, end: true }); } bearers = []; } if (hatch > 0) return 'Закрываем люк'; task.left = false;
    if (last) { const h = coffin; coffin = null; if (h) { G.scene.remove(h); h.geometry.dispose(); h.material.dispose(); } for (const p of bearers) p.dead = true; bearers = []; finish(task); } else next(task); return '';
  }
  if (s.do === 'rest') { if (!s.said) { s.said = true; SND.say(/3$/.test(s.at) ? 'st_rest1' : 'st_rest2', true); } const h = G.restStep(dt, s.q = s.q || {}); if (h !== true) return h; next(task); return ''; }
  if (s.do === 'charge') { task.busy = true; s.k = (s.k || 0) + (st.panto > .98 ? dt : 0); st.plug = s.k < 7; if (s.k < 7) return st.panto > .98 ? `Идёт зарядка… ${Math.ceil(7 - s.k)}` : 'Пантограф опускается'; if (st.panto > .05) return 'Пантограф поднимается'; next(task); return ''; }
  if (s.do === 'cash' || s.do === 'bank') return cash(dt, t, s, task, last);
  if (s.do === 'look') { if (!task.look) { task.look = s.time; task.busy = true; if (s.say) SND.say(s.say); } task.look -= dt; if (s.flash && Math.random() < dt * 3) UI.flash(); if (task.look > 0) return s.text + '… ' + Math.ceil(task.look); next(task); return ''; }
  if (st.door < .95 && !task.busy) return st.doorOpen ? '' : 'Откройте двери: F'; task.busy = true; const ready = G.boardT() <= 0 && st.door > .9;
  if (m.bags && b.hasHold) { const done = s.do === 'on' ? !s.wait.length && !s.going : st.pax <= (s.keep || 0) && !st.grab; if (!done && st.hold < .9) return st.holdOpen ? '' : 'Откройте багажник: R. Пассажиры с чемоданами'; if (done && st.holdOpen) return 'Закройте багажник: R'; }
  if (s.do === 'on') { if (s.wait.length && ready) { G.board(.42); s.going = (s.going || 0) + 1; G.getOn(s.wait.pop(), () => { s.going--; st.pax += m.by || 1; b.setRiders(st.pax); }); } if (s.wait.length || s.going) return task.kind === 'work' ? 'Рабочие садятся…' : s.load || 'Посадка…'; }
  if (s.do === 'off') { if (s.say && !s.said) { s.said = true; SND.say(s.say); } if (st.pax > (s.keep || 0)) { if (ready) { G.board(.38); st.pax = Math.max(s.keep || 0, st.pax - (m.by || 1)); b.setRiders(st.pax); const p = G.letOff(m.sc); p.hat = !!m.hat; p.box = !!m.box && st.pax % 5 < 3; if (m.wear) p.col = rnd(m.wear); if (task.kind === 'funeral') p.col = '#2b2d30'; if (m.bus === 'pazpolice' || m.escort) p.col = st.pax < 2 ? '#23365c' : '#26282b'; } return 'Выходят…'; } }
  if (s.do === 'med') { // по одному: зашёл, осмотр, вышел
    if (!s.docs) { s.docs = true; docsOut(t); G.board(1.6); }
    if (task.pat > 0) { task.pat -= dt; if (task.pat <= 0) { st.pax = 0; b.setRiders(0); G.letOff(); task.n++; } return `Врач осматривает… ${Math.max(1, Math.ceil(task.pat))}`; } if (s.going) return 'Пациент заходит…';
    if (s.wait.length) { if (ready) { G.board(.5); s.going = 1; G.getOn(s.wait.pop(), () => { s.going = 0; st.pax = 1; b.setRiders(1); task.pat = 1.8; }); } return 'Следующий!'; } if (st.door > .9 && !docsIn()) return 'Врачи возвращаются в автобус'; }
  if (st.doorOpen) return 'Готово. Закройте двери: F'; if (st.door > .1) return ''; if (last) finish(task); else next(task); return '';
}
function hud(task) { const m = task.m, s = task.steps[task.i] || task.steps[task.steps.length - 1], T = window.DEADLINE && DEADLINE.total(task) || m.time, left = Math.max(0, T - task.t); return { num: m.letter, kind: s.kind + (m.count ? ` ${Math.min(task.i + 1, task.steps.length)} из ${task.steps.length}` : ''), name: P(s.at).name, info: m.bar === 'time' && G.st.pax ? `, в салоне ${G.st.pax}` : '', bar: m.bar === 'time' ? 'Время' : m.comfortName, v: m.bar === 'time' ? left / T : task.comfort / 100, n: m.bar === 'time' ? (left ? Math.round(left) + ' с' : 'вышло') : Math.round(task.comfort) + '%', noDoor: s.do === 'cash' || s.do === 'bank' || s.do === 'look' || s.do === 'charge' || s.do.startsWith('coffin') }; }
/* ---------- Сопровождение ДПС ----------
   Передняя машина держится впереди по маршруту игрока, задняя идёт по его следу. */
let cars = [], trail = [], blinkT = 0;
function escort(e) { trail = []; const L = CITY.edge(e.a, e.b).L; cars = [16, -46].map((d, i) => { const p = CITY.at(e.a, e.b, clamp(e.t * L + d, 8, L - 8), 6), c = { car: CITY.patrolCar(), back: !!i, x: p.x, z: p.z, h: p.h }; c.car.g.position.set(p.x, 0, p.z); c.car.g.rotation.y = p.h; return c; }); }
function ahead(d) { // точка в d метрах впереди по пути, за целью — дальше по той же улице
  const [W, i0] = G.route(), task = GAME.task, t = task && P(task.steps[Math.min(task.i, task.steps.length - 1)].at); if (!W || !W[i0]) return null; let i = i0; while (i < W.length - 1) { const l = Math.hypot(W[i + 1].x - W[i].x, W[i + 1].z - W[i].z); if (l >= d) { const u = d / l; return { x: lerp(W[i].x, W[i + 1].x, u), z: lerp(W[i].z, W[i + 1].z, u) }; } d -= l; i++; }
  const L = CITY.edge(t.a, t.b).L; return CITY.at(t.a, t.b, Math.min(L - 9, t.t * L + d), 6); }
function convoy(dt) {
  if (!cars.length) return []; const st = G.st, b = G.bus(), v = Math.abs(st.v), sn = Math.sin(st.h), cs = Math.cos(st.h), tail = { x: st.x + sn * b.zR, z: st.z + cs * b.zR }, go = GAME.task && GAME.task.i > 0; blinkT += dt;
  const last = trail[trail.length - 1]; if (!last || Math.hypot(last.x - tail.x, last.z - tail.z) > .6) { trail.push(tail); if (trail.length > 90) trail.shift(); }
  for (const c of cars) { let q = null; if (go) { if (!c.back) q = ahead(b.zF - b.wb + 9 + v * .75); else { let d = 6.5 + v * .6, p = tail; for (let i = trail.length - 1; i >= 0; i--) { const l = Math.hypot(trail[i].x - p.x, trail[i].z - p.z); if (l >= d) { q = { x: lerp(p.x, trail[i].x, d / l), z: lerp(p.z, trail[i].z, d / l) }; break; } d -= l; p = trail[i]; } } }
    if (q) { const dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz), s = Math.min(d, Math.max(d * 3.2, 0) * dt, (v + 9) * dt); if (d > 60) { c.x = q.x; c.z = q.z; } else if (d > .15) { c.x += dx / d * s; c.z += dz / d * s; if (s / dt > .5 && dx * Math.sin(c.h) + dz * Math.cos(c.h) > -.2) c.h += KIT.wrap(Math.atan2(dx, dz) - c.h) * Math.min(1, s * .45); } }
    c.car.g.position.set(c.x, 0, c.z); c.car.g.rotation.y = c.h; c.car.set(blinkT % .5 < .25); }
  return cars.flatMap(c => [-1.4, 1.4].map(k => ({ x: c.x + Math.sin(c.h) * k, z: c.z + Math.cos(c.h) * k })));
}
window.CHAIN = { convoy, lead: () => cars[0] && GAME.task && GAME.task.i > 0 ? cars[0] : null, get escort() { return cars; }, bind(g) { G = g; }, start, step, hud, drop, target: task => P((task.steps[task.i] || task.steps[task.steps.length - 1]).at), reset() { hatch = 0; } };
})();
