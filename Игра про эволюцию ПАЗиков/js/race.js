/* Гонка маршруток: две «газели» на одном кольце, побеждает тот, кто собрал больше пассажиров.
   Соперник едет сам: по полосам, на зелёный, не быстрее разрешённого, пропускает людей и забирает пассажиров с тех же остановок */
(function () {
'use strict';
const T = THREE, B = CFG.BUSES, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const RING = ['lenina', 'school', 'post', 'theatre', 'mall', 'park', 'lenina'], CAP = 13, FIRST = 8, MORE = 4, CRUISE = 13.6; let G = null, R = null, box = null;
const src = B.gazelbus || B.paz3205;
B.gazrace = Object.assign({}, src, { id: 'gazrace', base: src.base || src.id || 'paz3205', name: 'Маршрутка «Кто больше»', years: 'гонка за пассажирами', tab: 'missions', mission: 'race', era: 'y2000', price: 0, cap: CAP, badge: undefined, liveries: ['route_yellow'], liveryLocked: true, board: '7', note: 'Конкуренты на том же маршруте.' });
CFG.MISSIONS.race = { bus: 'gazrace', race: true, name: 'Кто больше', letter: 'Г', text: 'На кольцо вышла чужая маршрутка. Обгоняйте её, приезжайте на остановки первым и соберите больше пассажиров. Ждать, пока подойдут ещё люди, или ехать дальше — решаете вы.', pay: 1200, bonus: 1500, comfortName: 'Пассажиры' };
if (window.DUR) DUR.MIN.race = 7;
const stop = i => Object.assign({}, CFG.STOPS[RING[i]], { back: 8 }), last = RING.length - 1;
const css = document.createElement('style'); css.textContent = '#race{position:absolute;left:50%;top:calc(12px + var(--st,0px));transform:translateX(-50%);z-index:4;display:flex;gap:10px;align-items:baseline;padding:4px 16px 5px;border-radius:12px;background:rgba(12,16,24,.86);color:#fff;font:700 26px/1.1 var(--head,Arial);font-variant-numeric:tabular-nums;white-space:nowrap;pointer-events:none}#race[hidden]{display:none}#race small{font-size:15px;font-weight:400}#race .a{color:#ffd23a}body:has(#race:not([hidden])) #toasts{margin-top:46px}@media(max-height:500px),(max-width:700px){#race{font-size:19px;padding:2px 11px 3px;gap:7px}#race small{font-size:12px}body:has(#race:not([hidden])) #toasts{margin-top:32px}}'; document.head.append(css);
function paint(t) { if (!box) { box = document.createElement('div'); box.id = 'race'; box.hidden = true; document.getElementById('hud').append(box); } if (!t) { box.hidden = true; return; } box.hidden = false; const s = t.got + ':' + R.got; if (box.dataset.s === s) return; box.dataset.s = s; box.innerHTML = `<small>Вы</small><span class="a">${t.got}</span><span>:</span><span>${R.got}</span><small>соперник</small>`; }

function start(kind, m) {
  clear(); const list = RING.map((id, i) => ({ wait: i === last ? [] : Array.from({ length: FIRST }, (_, k) => G.waiter(stop(i), (k - 4) * 1.1)), more: i === last ? 0 : MORE, cd: 5, hot: false }));
  const task = { type: 'race', kind, m, i: 0, t: 0, earned: 0, got: 0, on: [], list, cd: 3.9, going: 0 }; GAME.spawn(CFG.STOPS[RING[0]]);
  const e = CITY.shift(CFG.STOPS[RING[0]], -11), p = CITY.point(e, CITY.laneOf(CFG.STOPS[RING[0]])), b = BUS.build('gazrace', CFG.LIVERIES.white_pure || CFG.LIVERIES.white_blue); G.scene.add(b.root); if (b.setBoard) b.setBoard('7', 'Центр');
  R = { b, h: p.h, x: p.x, z: p.z, y: 0, v: 0, i: 0, st: 'load', t: 0, cd: 0, door: 0, got: 0, on: [], going: 0, side: 0, stuck: 0, pass: 0, stun: 0, pth: null, k: 0, car: null };
  const mid = (b.zF + b.zR) / 2; R.x -= Math.sin(p.h) * mid; R.z -= Math.cos(p.h) * mid; R.car = { g: { position: new T.Vector3() }, L: b.zF - b.zR, h: p.h, v: 0, ghost: 0, rival: true }; G.bus().setBoard('7', 'Центр'); show(0); UI.toast('Соберите больше пассажиров, чем соперник'); return task;
}
function clear() { if (!R) return; G.scene.remove(R.b.root); if (R.b.dispose) R.b.dispose(); R = null; if (box) box.hidden = true; }
function drop(task) { for (const s of task.list) { for (const p of s.wait) p.dead = true; s.wait = []; } clear(); }
const off = (A, i) => { let n = 0; for (let k = A.length - 1; k >= 0; k--) if (A[k] <= i || i === last) { A.splice(k, 1); n++; } return n; }, ride = i => i + 1 + Math.floor(Math.random() * 3);
/* Люди подходят, только пока у остановки кто-то стоит: первому достаётся больше */
function grow(s, i, dt) { if (!s.hot || !s.more) return; if ((s.cd -= dt) <= 0) { s.cd = 4 + Math.random() * 2; s.more--; s.wait.push(G.waiter(stop(i), (Math.random() - .5) * 9)); } }

/* ---------- Соперник ---------- */
function show(dt) {
  const b = R.b, mid = (b.zF + b.zR) / 2; R.y = CITY.lift ? 0 : 0; b.root.position.set(R.x, R.y, R.z); b.root.rotation.y = R.h; for (const w of b.wheels) { w.spin.rotation.x += R.v * dt / w.r; if (w.steer) w.g.rotation.y = R.st === 'go' ? clamp(R.turn || 0, -.6, .6) : 0; }
  b.setDoors(b.doorPts.map(() => R.door)); b.setBrake(!!R.brk); R.car.g.position.set(R.x + Math.sin(R.h) * mid, 0, R.z + Math.cos(R.h) * mid); R.car.h = R.h; R.car.v = R.v;
}
function door() { const d = R.b.doorPts[0]; return d.group.localToWorld(new T.Vector3(-R.b.w / 2 - .45, 0, d.z)); }
function load(dt, task) {
  R.v = 0; R.t += dt; R.door = clamp(R.door + dt * 1.7, 0, 1); const s = task.list[R.i]; s.hot = true; if (R.door < .95 || (R.cd -= dt) > 0) return;
  if (R.out === undefined) R.out = off(R.on, R.i); if (R.out > 0) { R.out--; R.cd = .38; R.b.setRiders(R.on.length + R.out); const p = door(), rx = -Math.cos(R.h), rz = Math.sin(R.h); CITY.person({ st: 'go', y: 0, x: p.x, z: p.z, tx: p.x + rx * 6, tz: p.z + rz * 6, end: true, sc: 1 }); return; }
  if (R.i === last) { if (R.st !== 'end') { R.st = 'end'; if (!task.over) UI.toast('Соперник уже на конечной'); } return; }
  if (s.wait.length && R.on.length + R.going < CAP) { R.cd = .46; R.going++; const p = s.wait.pop(), d = door(), me = R; Object.assign(p, { st: 'go', tx: d.x, tz: d.z, sp: 3.6, end: true, done: () => { if (R !== me) return; R.going--; R.on.push(ride(R.i)); R.got++; R.b.setRiders(R.on.length); } }); return; }
  if (!R.going && (R.on.length >= CAP || R.t > 12 || !s.wait.length && (!s.more || R.t > 5 || task.i > R.i))) { R.st = 'go'; R.i++; R.pth = null; R.out = undefined; }
}
function drive(dt, task) {
  R.door = clamp(R.door - dt * 1.7, 0, 1); if (R.door > .05) return; const b = R.b, sn = Math.sin(R.h), cs = Math.cos(R.h), F = { x: R.x + sn * b.wb, z: R.z + cs * b.wb }; R.stun = Math.max(0, R.stun - dt); if (R.car.stun) { R.stun = 1.2; R.car.stun = 0; }
  if (!R.pth) { R.pth = CITY.plan(F.x, F.z, R.h, stop(R.i)); R.k = 0; if (!R.pth) { R.fail = (R.fail || 0) + 1; return; } }
  /* Остановку занял игрок и людей почти не осталось: едем сразу к следующей */
  if (R.i < last - 1 && task.i === R.i && task.busy && R.pth[R.k].left < 75 && R.pth[R.k].left > 20 && task.list[R.i].wait.length < 6 && R.skip !== R.i - 1) { R.skip = R.i; R.i++; R.pth = CITY.plan(F.x, F.z, R.h, stop(R.i)) || R.pth; R.k = 0; }
  const P = R.pth; for (let i = R.k, bd = 1e9; i < Math.min(P.length, R.k + 16); i++) { const d = Math.hypot(P[i].x + Math.cos(R.h) * R.side - F.x, P[i].z - Math.sin(R.h) * R.side - F.z); if (d < bd) { bd = d; R.k = i; } }
  const left = P[R.k].left, gap = task.i - R.i; let lim = (gap > 1 ? 15.2 : gap < -1 ? 11.5 : CRUISE), why = '';
  for (let i = R.k; i < P.length - 2 && left - P[i].left < 6 + R.v * 1.7; i++) { const q = Math.abs(wrap(Math.atan2(P[i + 2].x - P[i + 1].x, P[i + 2].z - P[i + 1].z) - Math.atan2(P[i + 1].x - P[i].x, P[i + 1].z - P[i].z))); if (q > .1) lim = Math.min(lim, 5.6); }
  lim = Math.min(lim, Math.sqrt(2 * 1.7 * Math.max(0, left - .5)) + .3);
  { const nx = F.x + sn * (b.zF - b.wb), nz = F.z + cs * (b.zF - b.wb), e = CITY.edgeAt(nx, nz, R.h); if (e && e.c > .8 && CITY.hasSig(e.b)) { const d = e.L - CITY.SL + .6 - e.s, c = CITY.light(e.b, e.axis, !e.bus && e.l + R.side < 3.9); /* в левом ряду после обгона едем прямо, стрелку не ждём */ if (d > -.3 && (c === 'r' || c === 'y' && d > R.v * R.v / 7)) { const q = Math.sqrt(2 * 2.6 * Math.max(0, d - 1)); if (q < lim) { lim = q; why = 'light'; } } } }
  /* Кто впереди: машины, автобус игрока, люди на зебре */
  const st = G.st, me = G.bus(), ahead = (x, z, wide) => { const dx = x - F.x, dz = z - F.z, al = dx * sn + dz * cs - (b.zF - b.wb), la = dx * cs - dz * sn; return al > -1 && al < 32 && Math.abs(la) < wide + al * .02 ? al : 1e9; }; let near = 1e9, mine = false;
  for (const k of [me.zR, (me.zR + me.zF) / 2, me.zF]) { const d = ahead(st.x + Math.sin(st.h) * k, st.z + Math.cos(st.h) * k, 2.1); if (d < near) { near = d; mine = true; } }
  if (R.pass <= 0) for (const c of CITY.cars) { const p = c.g.position; if (Math.abs(p.x - F.x) > 36 || Math.abs(p.z - F.z) > 36 || c.ghost > 0) continue; for (const q of [-.35, 0, .35]) { const d = ahead(p.x + Math.sin(c.h) * q * c.L, p.z + Math.cos(c.h) * q * c.L, 1.9); if (d < near) { near = d; mine = false; } } }
  for (const p of CITY.crowd) if (p.on) { const d = ahead(p.x, p.z, 2); if (d < near) { near = d; mine = false; } }
  /* Игрок стоит на остановке или на дороге: объезжаем слева */
  const halt = Math.abs(st.v) < 1, rel = (st.x - R.x) * sn + (st.z - R.z) * cs, lat = Math.abs((st.x - R.x) * cs - (st.z - R.z) * sn), slow = !halt && Math.cos(st.h - R.h) > .97 && st.v < CRUISE - 2 && left > 60 && lim > 9, by = lat < 5 && rel > -8 && (halt ? rel < 17 && left > 24 : slow && rel < 22); R.side += clamp((by ? 3.3 : 0) - R.side, -1.6 * dt, 2.2 * dt); if (by) { if (halt) lim = Math.min(lim, 5); if (mine) near = Math.max(near, R.side > 2.2 ? 9 : 3.4); }
  if (near < 1e9) { const q = Math.sqrt(2 * 3 * Math.max(0, near - 2.2)); if (q < lim) { lim = q; why = 'car'; } }
  R.why = why; if (R.stun > 0) lim = Math.min(lim, 2); R.brk = lim < R.v - .3; R.v = R.brk ? Math.max(lim, R.v - 4.2 * dt) : Math.min(lim, R.v + 1.9 * dt); if (R.v < .05 && lim < .3) R.v = 0;
  R.stuck = R.v < .3 && why !== 'light' ? R.stuck + dt : 0; if (R.stuck > 9) { R.stuck = 0; R.pass = 4; } R.pass = Math.max(0, R.pass - dt);
  if (left < 1.5 || R.v < .4 && left < 15 && (mine || R.stuck > 2.5)) { R.st = 'load'; R.t = 0; R.cd = .2; R.pth = null; R.stuck = 0; return; }
  const look = 3.2 + R.v * .35; let q = P[P.length - 1]; for (let i = R.k; i < P.length; i++) if (left - P[i].left >= look) { q = P[i]; break; }
  const h = Math.atan2(q.x + cs * R.side - F.x, q.z - sn * R.side - F.z); R.turn = wrap(h - R.h); F.x += Math.sin(h) * R.v * dt; F.z += Math.cos(h) * R.v * dt; R.h = Math.atan2(F.x - R.x, F.z - R.z); R.x = F.x - Math.sin(R.h) * b.wb; R.z = F.z - Math.cos(R.h) * b.wb;
}
/* Вызывается из шага города: двигает соперника и отдаёт его точки, чтобы машины перед ним тормозили */
function obst(dt) { const task = GAME.task; if (!R || !task || task.type !== 'race') return []; if (!task.over && !(task.cd > 0)) { if (R.st === 'load') load(dt, task); else if (R.st === 'go') drive(dt, task); task.list.forEach((s, i) => grow(s, i, dt)); } show(dt); paint(task.over ? null : task); return [0, R.b.wb].map(k => ({ x: R.x + Math.sin(R.h) * k, z: R.z + Math.cos(R.h) * k })); }

/* ---------- Игрок ---------- */
function step(dt, t, z, task) {
  const st = G.st, b = G.bus(); if (task.over) return ''; if (task.cd > 0) { const a = Math.ceil(task.cd - .9); task.cd -= dt; G.lock(); if (task.cd <= 0) UI.toast('Поехали! Двери открывает F', 'good'); return a > 0 ? 'Старт через ' + a : 'Старт!'; }
  task.t += dt; G.board(-dt); if (!z) return task.busy ? 'Вернитесь в жёлтую зону' : ''; if (!G.stopped()) return 'Остановитесь в жёлтой зоне'; const s = task.list[task.i], end = task.i === last;
  if (end && !task.final) { task.final = [task.got, R.got]; R.st = 'stop'; R.v = 0; }
  if (st.door < .95 && !task.busy) return st.doorOpen ? '' : 'Откройте двери: F'; task.busy = true; s.hot = true; if (task.out === undefined) { task.out = off(task.on, task.i); } const ready = G.boardT() <= 0 && st.door > .9;
  if (task.out > 0) { if (ready) { G.board(.38); task.out--; st.pax = task.on.length + task.out; b.setRiders(st.pax); G.letOff(); } return 'Выходят…'; }
  if (!end && s.wait.length && ready && task.on.length + task.going < CAP) { G.board(.5); task.going++; const i = task.i; G.getOn(s.wait.pop(), () => { task.going--; task.on.push(ride(i)); task.got++; st.pax = task.on.length; b.setRiders(st.pax); }); }
  if (st.doorOpen) return end ? 'Конечная. Закройте двери: F' : task.going ? 'Посадка…' : task.on.length >= CAP ? 'Мест нет. Закройте двери: F' : s.wait.length ? 'Посадка…' : s.more ? 'Подходят ещё люди. Ждать или ехать: F' : 'Все сели. Закройте двери: F';
  if (st.door > .1 || task.going) return ''; if (end) { finish(task); return ''; } task.i++; task.busy = false; task.out = undefined; G.path(); UI.toast('Дальше: ' + CFG.low(CFG.STOPS[RING[task.i]].name)); G.store(); return '';
}
function finish(task) {
  const [a, c] = task.final, m = task.m; task.lost = a < c; task.outcome = `${a > c ? 'Победа' : a < c ? 'Соперник собрал больше' : 'Ничья'}, ${a} : ${c}`; task.comfort = clamp(70 + (a - c) * 5, 0, 100);
  G.earn(task.lost ? 400 : m.pay, 'Пассажиры оплатили проезд'); if (a >= c) G.earn(a > c ? m.bonus : m.bonus / 2, a > c ? 'Премия за победу' : 'Премия за ничью'); paint(null); G.again(task.kind);
}
const hud = task => ({ num: 'Г', kind: task.i === last ? 'Конечная' : `Остановка ${task.i + 1} из ${RING.length}`, name: CFG.STOPS[RING[task.i]].name, info: '', bar: 'В салоне', v: G.st.pax / CAP, n: G.st.pax + '/' + CAP });
window.RACE = { bind(g) { G = g; }, start, step, hud, drop, obst, target: t => stop(Math.min(t.i, last)), get cars() { return R ? [R.car] : []; }, get rival() { return R; } };
})();
