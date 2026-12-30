/* Шесть миссий курьера: почта, пицца, букет, час пик, ливень и гонка с ровером. Смена, езда и модели лежат в courier.js.
   Миссия: L[id]; begin() ставит точки, work() ведёт заказ, off() всё убирает. Лучшие оценки в save.gigs = { id: 2…5 } */
(() => {
'use strict';
const T = THREE, { clamp, damp, wrap } = KIT, S = () => GAME.save, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rnd = (a, b) => a + Math.random() * (b - a), any = L => L[Math.floor(Math.random() * L.length)];
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; return n; }, km = m => m > 950 ? (m / 1000).toFixed(1).replace('.', ',') + ' км' : Math.round(m / 10) * 10 + ' м', ms = t => { t = Math.max(0, Math.ceil(t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
/* n — сколько адресов, free — порядок любой, pay — оплата за хорошую работу */
const L = {
  mail: { name: 'Утренняя почта', era: 'ussr', ride: 'bike', form: 'sov', head: 'form', n: 5, free: true, near: [70, 520], pay: 700, from: ['postoff', 'Отделение связи'], items: ['газета «Труд»', 'письмо от сестры', 'журнал «Наука и жизнь»', 'телеграмма', 'открытка к празднику', 'бандероль'], text: 'Развезите газеты и письма по пяти дворам до восьми утра, пока все не ушли на работу. Порядок любой.', tip: 'Пять адресов отмечены на карте. Начните с ближнего', c: '#2f4f7d' },
  pizza: { name: 'Горячая пицца', era: 'n90', ride: 'moped', form: 'pizza', head: 'helmet', n: 3, back: true, near: [160, 420], pay: 900, from: ['cafe', 'Пиццерия'], items: ['пицца с грибами', 'пицца с колбасой', 'пицца без лука', 'две пиццы'], text: 'Три пиццы, за каждой возвращайтесь в пиццерию. По дороге пицца остывает: чем горячее привезёте, тем больше чаевые.', tip: 'Как только пицца в сумке, она начинает остывать', c: '#c8322b' },
  flowers: { name: 'Букет к свадьбе', era: 'y2000', ride: 'kick', form: 'flowers', head: 'form', pay: 900, text: 'Довезите букет невесты до загса и не помните. Букет не любит ударов и резкого торможения: заранее отпускайте «Вперёд» и катитесь.', tip: 'Не тормозите резко: отпустите «Вперёд» заранее и катитесь', c: '#3f8a55' },
  rush: { name: 'Час пик', era: 'y2020', ride: 'bike', form: 'eda', head: 'helmet', n: 4, free: true, near: [90, 560], pay: 1100, from: ['cafe', 'Кафе в торговом центре'], items: ['шаверма', 'роллы', 'пельмени', 'борщ в банке', 'пирожки с капустой'], text: 'Четыре заказа в одном рюкзаке, и у каждого своё время. Кого везти первым, решаете вы: список в «Смене».', tip: 'У каждого заказа своё время. Весь список в «Смене»', c: '#ffcc12' },
  rain: { name: 'Ливень', era: 'y2020', ride: 'bike', form: 'lavka', head: 'helmet', n: 3, near: [150, 420], night: true, wx: 'rain', grip: .55, pay: 1600, from: ['cash2', 'Склад «Лавки»'], items: ['молоко и хлеб', 'бананы', 'корм для кота', 'горячий чай'], text: 'Вечер, дождь и двойная оплата. Дорога скользкая: тормозите раньше и не поворачивайте на скорости, занесёт.', tip: 'Скользко: сбросьте скорость до поворота, а не в нём', c: '#19a3e0' },
  race: { name: 'Курьер против ровера', era: 'y2020', ride: 'bike', form: 'own', head: 'helmet', n: 3, near: [170, 400], pay: 1300, from: ['cafe', 'Кафе в торговом центре'], items: ['одинаковая посылка'], text: 'У вас и у робота по три одинаковые посылки и одни и те же адреса. Кто развезёт быстрее?', tip: 'Держите «Бег» и срезайте через дворы: ровер едет только вдоль дорог', c: '#e0301e' }
};
const IDS = Object.keys(L);

/* ---------- Точки и дорога ---------- */
const side = (e, d = 2.2) => { for (const k of [0, .04, -.04, .08, -.08, .13, -.13, .18, -.18]) { const s = { a: e.a, b: e.b, t: e.t + k }, p = CITY.point(s, CITY.curb(s) + d); if (!WALK.blocked(p.x, p.z, WALK.ground(p.x, p.z, 1))) return { x: p.x, z: p.z }; } const p = CITY.point(e, CITY.curb(e) + d); return { x: p.x, z: p.z }; };
const place = (id, name) => Object.assign(side(CFG.PLACES[id]), { name: name || CFG.PLACES[id].name });
/* Кратчайший путь вдоль улиц: ломаная по тротуару и её длина. По ней считаем время и ведём ровера */
function road(p, q) {
  const A = TAXI.navAt(p), B = TAXI.navAt(q), len = (a, b) => CITY.edge(a, b).L, pts = [], run = (a, b, s0, s1) => { const Q = len(a, b); for (let s = s0; s < s1; s += 6) { const e = { a, b, t: s / Q }, o = CITY.point(e, CITY.curb(e) + 1.3); pts.push({ x: o.x, z: o.z }); } }, sum = () => { let d = 0, c = p; for (const o of pts) { d += dist(c, o); c = o; } return d + dist(c, q); };
  const same = A.a + '' === B.a + '' && A.b + '' === B.b + '', opp = A.a + '' === B.b + '' && A.b + '' === B.a + ''; if (same || opp) { const t = same ? B.t : 1 - B.t, Q = len(A.a, A.b); if (t >= A.t) run(A.a, A.b, A.t * Q, t * Q); else run(A.b, A.a, (1 - A.t) * Q, (1 - t) * Q); pts.push({ x: q.x, z: q.z }); return { pts, L: sum() }; }
  const adj = {}; for (const [a, b] of CITY.edges) if (!CITY.isHw(a, b)) { (adj[a] = adj[a] || []).push(b); (adj[b] = adj[b] || []).push(a); } const D = {}, P = {}, N = {}, open = new Set(), put = (n, d, f) => { if (D[n] === undefined || d < D[n]) { D[n] = d; P[n] = f; N[n] = n; open.add(n + ''); } }; const La = len(A.a, A.b), Lb = len(B.a, B.b); put(A.a, A.t * La, null); put(A.b, (1 - A.t) * La, null);
  while (open.size) { let k = null; for (const n of open) if (k === null || D[n] < D[k]) k = n; open.delete(k); for (const m of adj[k] || []) put(m, D[k] + len(N[k], m), k); }
  const viaA = (D[B.a] ?? 1e9) + B.t * Lb < (D[B.b] ?? 1e9) + (1 - B.t) * Lb, W = []; for (let k = (viaA ? B.a : B.b) + ''; k; k = P[k]) W.unshift(N[k]); if (!W.length) return { pts: [{ x: q.x, z: q.z }], L: dist(p, q) * 1.3 };
  const pad = 13; if (W[0] + '' === A.b + '') run(A.a, A.b, A.t * La, La - pad); else run(A.b, A.a, (1 - A.t) * La, La - pad); for (let i = 1; i < W.length; i++) run(W[i - 1], W[i], pad, len(W[i - 1], W[i]) - pad); if (viaA) run(B.a, B.b, pad, B.t * Lb); else run(B.b, B.a, pad, (1 - B.t) * Lb); pts.push({ x: q.x, z: q.z }); return { pts, L: sum() };
}
/* Адреса на расстоянии near от начала, не вплотную друг к другу и с разными названиями */
function spots(from, n, near, chain) { const R = []; let c = from; for (let i = 0; i < 90 && R.length < n; i++) { const w = i > 45 ? 1.7 : 1, s = TAXI.spot(c, near[0] / w, near[1] * w); if (!s || dist(s, from) < 40 || R.some(o => dist(o, s) < 55 || i < 60 && o.name === s.name)) continue; R.push({ x: s.x, z: s.z, name: s.name }); if (chain) c = s; } return R; }

/* ---------- Начало и конец ---------- */
let mats = null, posts = [];
const col = p => p.late || p.left < 25 ? 'r' : 'y';
function marks(q) { mats = mats || Object.fromEntries([['y', '#ffd23a'], ['r', '#ff5a36']].map(([k, c]) => [k, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .34, side: 2, depthWrite: false })])); const N = q ? q.pts.filter(p => !p.done && q.st === 'ride') : []; while (posts.length < N.length) { const m = new T.Mesh(new T.CylinderGeometry(.9, .9, 14, 20, 1, true).translate(0, 7, 0), mats.y); posts.push(m); GAME.core.scene.add(m); } posts.forEach((m, i) => { const p = N[i]; m.visible = !!p; if (p) { m.position.set(p.x, CITY.lift(p.x, p.z), p.z); m.material = mats[col(p)]; } }); }
/* Где стартовать: в двух десятках метров от первой точки. Меняет место героя */
function setup(id, pos) {
  const M = L[id], q = { id, M, st: 'take', t: 0, tt: 0, bump: 0, skid: 0, soft: 100, heat: 100, hot: [], got: 0, m: 0, i: 0, pts: [], grip: M.grip || 1, tips: 0, slip: 0, brake: 0 };
  if (id === 'flowers') { q.a = Object.assign(place('cash1', 'Рынок, цветочный ряд'), { item: 'букет невесты' }); q.pts = [Object.assign(place('d2', 'Дом быта, ателье'), { item: 'лента для букета', add: true }), Object.assign(place('zags'), { item: 'букет невесты' })]; }
  else { q.a = place(...M.from); q.pts = spots(q.a, M.n, M.near, !M.free && !M.back); const I = M.items.slice().sort(() => Math.random() - .5); q.pts.forEach((p, i) => { p.item = I[i % I.length]; }); }
  let b = null; for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 14 + i % 5 * 3, x = q.a.x + Math.sin(a) * r, z = q.a.z + Math.cos(a) * r; if (WALK.blocked(x, z, WALK.ground(x, z, 1))) continue; let ok = true; for (let k = .1; k < 1 && ok; k += .1) ok = !WALK.blocked(x + (q.a.x - x) * k, z + (q.a.z - z) * k, 1); const v = (ok ? 0 : 50) + (CITY.isStreet && CITY.isStreet(x, z) ? 10 : 0) + i * .1; if (!b || v < b.v) b = { x, z, v }; } b = b || q.a;
  Object.assign(pos, { x: b.x, z: b.z, y: WALK.ground(b.x, b.z, 1), v: 0, h: Math.atan2(q.a.x - b.x, q.a.z - b.z) }); return q;
}
function begin(j, q) {
  j.q = q; const M = q.M, v = j.vm; WX.set(M.wx || 'clear', true); CITY.clearAround(j.x, j.z, 8);
  let c = q.a, s = 0; const go = d => d / (v * (M.free ? .95 : .8)) + 9; if (M.free) { const R = q.pts.slice(); while (R.length) { R.sort((a, b) => dist(c, a) - dist(c, b)); const p = R.shift(); s += go(road(c, p).L); p.lim = s * 1.15 + 15; c = p; } } else for (const p of q.pts) { const d = go(road(c, p).L); p.lim = d; s += d; if (M.back) s += d; else c = p; } q.lim = s * 1.2 + 15;
  if (q.id === 'race') { const g = ROVER.model('yandex'), P = [], ends = []; c = q.a; for (const p of q.pts) { P.push(...road(c, p).pts); ends.push(P.length - 1); c = p; } const x = q.a.x + 1.4, z = q.a.z; GAME.core.scene.add(g); g.userData.lights(!!GAME.dark); let left = 0; const rest = new Array(P.length); for (let i = P.length - 1; i >= 0; i--) { rest[i] = left; if (i) left += dist(P[i], P[i - 1]); } q.rov = { g, P, ends, rest, i: 0, x, z, y: WALK.ground(x, z, 1), h: 0, v: 0, wait: 0, n: 0, t: 0 }; rover(q, 0); }
  { const n = document.getElementById('toasts'); if (n) n.textContent = ''; } UI.toast(`Миссия «${M.name}»`, 'good'); UI.hint(`Заберите: «${q.a.name}». ${COURIER.keys()}`, 7);
}
function off(j) { const q = j.q; if (!q) return; for (const p of q.pts) if (p.man) { p.man.dead = true; p.man = null; } if (q.rov) { GAME.core.scene.remove(q.rov.g); const p = q.rov.g.userData.pool; if (p) { p.material.map.dispose(); p.material.dispose(); } } marks(null); WX.set(S().weather || 'auto', false); }

/* ---------- Соперник ---------- */
function rover(q, dt) {
  const r = q.rov, U = r.g.userData; r.t += dt; if (q.st === 'ride' && !r.end) { if (r.wait > 0) { r.wait -= dt; r.v = damp(r.v, 0, 8, dt); U.lid && U.lid(r.lid ? clamp(Math.min(r.wait, 2.4 - r.wait) * 1.6, 0, 1) : 0); } else { r.lid = false; r.v = damp(r.v, 6.1, 1.6, dt); let d = r.v * dt; while (d > 0 && r.i < r.P.length) { const p = r.P[r.i], k = dist(p, r); if (k > .01) r.want = Math.atan2(p.x - r.x, p.z - r.z); if (k > d) { r.x += (p.x - r.x) / k * d; r.z += (p.z - r.z) / k * d; break; } d -= k; r.x = p.x; r.z = p.z; if (r.i === r.ends[r.n]) { r.n++; r.i++; r.wait = 2.4; r.lid = true; if (r.n === r.ends.length) { r.end = q.tt; UI.toast('Ровер всё развёз первым. Довезите свои посылки', 'bad'); } else UI.toast(`Ровер отдал посылку: ${r.n} из ${r.ends.length}`); break; } const o = r.P[r.i + 1]; r.i++; if (o && dist(p, o) > 14) { r.wait = 1.4; break; } } } } else r.v = damp(r.v, 0, 6, dt);
  if (r.want !== undefined) r.h = wrap(r.h + clamp(wrap(r.want - r.h), -4 * dt, 4 * dt)); r.y = damp(r.y, WALK.ground(r.x, r.z, r.y), 12, dt || 1); r.g.position.set(r.x, r.y, r.z); r.g.rotation.y = r.h; for (const w of U.wheels) w.rotation.x += r.v * dt / .135; U.lamps(r.t, r.wait > 0, false, false);
}
const roverRest = r => r.end ? 0 : r.i < r.P.length ? dist(r, r.P[r.i]) + r.rest[r.i] : 0;
/* Сколько осталось мне: до своей точки и дальше по тем же улицам */
const myRest = (j, q) => { const p = q.pts[q.i]; return p ? dist(j, p) * 1.15 + q.rov.rest[q.rov.ends[q.i]] : 0; };

/* ---------- Ход миссии ---------- */
function cur(j) { const q = j.q; if (q.st === 'take') return q.a; const R = q.pts.filter(p => !p.done); if (!q.M.free) return R[0]; if (q.pick && !q.pick.done) return q.pick; let b = q.near && !q.near.done ? q.near : null; for (const p of R) if (!b || dist(p, j) < dist(b, j) - 15) b = p; return q.near = b; }
const good = (t, k) => UI.toast(t, k);
function work(j, dt) {
  const q = j.q, M = q.M; if (q.over) return; const p = cur(j), was = q.v || 0, dv = dt > 0 ? (was - Math.abs(j.v)) / dt : 0; q.v = Math.abs(j.v); q.m += q.v * dt; if (q.st === 'ride') { q.t += dt; q.tt += dt; } q.hitT = (q.hitT || 0) - dt;
  if (q.rov) rover(q, dt); if (q.st === 'take') { TAXI.beam(p); marks(null); } else { TAXI.beam(null); marks(q); }
  if (q.st === 'ride') for (const o of q.pts) if (!o.done) { if (M.free) { o.left = o.lim - q.tt; if (q.id === 'rush' && o.left < 0 && !o.late) { o.late = true; good(`Опоздали: «${o.name}», ${o.item}. Довезите, но без чаевых`, 'bad'); } } if (!o.man && !o.add && dist(o, j) < 110) o.man = CITY.person({ st: 'wait', x: o.x + .9, z: o.z, y: CITY.lift(o.x, o.z) + .13, h: 0 }); if (o.man) o.man.h = Math.atan2(j.x - o.man.x, j.z - o.man.z); }
  if (q.id === 'pizza' && q.st === 'ride') { const was = q.heat; q.heat = Math.max(0, q.heat - dt * 62 / p.lim); if (was > 45 && q.heat <= 45) UI.hint('Пицца остывает!', 2); }
  if (q.id === 'flowers' && q.st === 'ride' && q.hitT <= 0 && dv > 7 && was > 1.6) { const a = q.soft; q.soft = Math.max(0, q.soft - Math.min(dv - 6, 14) * dt * 3.4); if (!(q.brake > 0)) { UI.hint('Букет мнётся! Тормозите плавно', 1.6); q.brake = 1; } if (a > 50 && q.soft <= 50) good('Половина лепестков уже на дороге', 'bad'); } q.brake -= dt;
  if (q.id === 'flowers' && q.soft <= 0) { finish(j, true); return; }
  if (j.give) { j.gt += dt; if (j.gt < 1.7) return; j.give = false; done(j, p); return; }
  if (dist(p, j) < 2.6) { if (Math.abs(j.v) > .6) UI.hint(q.id === 'flowers' ? 'Катитесь и останавливайтесь плавно' : 'Остановитесь в круге', .4); else { j.give = true; j.gt = 0; } }
}
function done(j, p) {
  const q = j.q, M = q.M, s = S(); if (q.st === 'take') { q.st = 'ride'; q.t = 0; SND.door(); if (!q.told) { q.told = true; UI.hint(M.tip, 6); } const n = cur(j); good(M.free ? `Всё в сумке, адресов: ${q.pts.length}` : q.id === 'race' ? `Поехали! Первый адрес: «${n.name}»` : q.id === 'flowers' ? `Букет у вас. Теперь за лентой: «${n.name}»` : `${n.item[0].toUpperCase() + n.item.slice(1)}: в сумке. Везём: «${n.name}»`, 'good'); if (q.id === 'pizza') q.heat = 100; return; }
  p.done = true; p.at = q.tt; q.pick = null; q.i = q.pts.filter(o => o.done).length; const rest = q.pts.length - q.i; let tip = 0; if (p.man) { const m = p.man; p.man = null; Object.assign(m, { st: 'go', tx: m.x + rnd(-6, 6), tz: m.z + rnd(-6, 6), sp: 1.4, box: true, end: true }); }
  if (p.add) { SND.door(); good('Лента завязана. Теперь в загс, и очень плавно', 'good'); return; }
  s.courier = (s.courier || 0) + 1; if (q.id === 'pizza') { q.hot.push(q.heat); tip = Math.round(q.heat * 1.2 / 10) * 10; } else if (q.id === 'rush') tip = p.late ? 0 : 60; else if (q.id === 'rain') tip = 80; q.tips += tip; SND.coin();
  if (!rest) { finish(j); return; } if (M.back) q.st = 'take'; good((q.id === 'pizza' ? q.heat > 60 ? 'Пицца горячая!' : q.heat > 30 ? 'Пицца тёплая.' : 'Пицца остыла.' : 'Доставлено.') + (tip ? ` Чаевые ${GAME.rub(tip)}.` : '') + ` Осталось: ${rest}`, 'good');
}
/* Удары и занос сообщает courier.js */
function bump(j) { const q = j.q; if (!q || q.over || q.hitT > 0) return; q.hitT = 1.2; q.bump++; if (q.id === 'flowers' && q.st === 'ride') { q.soft = Math.max(0, q.soft - 22); UI.hint('Букет помялся!', 1.6); } }
function skid(j, dt) { const q = j.q; if (!q || q.grip >= 1) return; q.slip = Math.max(0, q.slip + (Math.abs(j.rate * j.v) > 6.2 ? dt : -dt * 2)); q.cool = (q.cool || 0) - dt; if (q.slip > .4 && q.cool <= 0) { q.slip = 0; q.cool = 3; q.skid++; j.v *= .35; j.rate *= -.4; SND.crash(); UI.hint('Занесло! Сбрасывайте скорость до поворота', 2); } }
function finish(j, bad) {
  const q = j.q, M = q.M, s = S(), tidy = clamp(100 - q.bump * 14 - q.skid * 12, 0, 100), late = Math.max(0, q.tt - q.lim), time = clamp(100 - late / q.lim * 220, 0, 100), B = []; q.over = true; let text = 'Отличная работа, курьер!', name = `Миссия «${M.name}»`, head = '';
  if (q.id === 'mail') { B.push(['Время', time], ['Аккуратность', tidy]); if (late > 0) text = 'Кто-то уже ушёл на работу и прочтёт газету вечером. Срезайте через дворы.'; }
  if (q.id === 'pizza') { const h = q.hot.reduce((a, x) => a + x, 0) / Math.max(1, q.hot.length); B.push(['Горячая пицца', clamp(h / .62, 0, 100)], ['Аккуратность', tidy]); if (h < 45) text = 'Пицца успела остыть. На мопеде можно быстрее: кнопка «Бег».'; }
  if (q.id === 'flowers') { B.push(['Букет', q.soft], ['Время', time]); text = bad ? 'От букета остались одни стебли. Невеста расстроилась, попробуйте ещё раз.' : q.soft > 80 ? 'Букет как с клумбы, невеста счастлива!' : 'Букет немного помят, но невеста сказала, что так даже лучше.'; if (bad) head = 'Букет не доехал'; }
  if (q.id === 'rush') { const ok = q.pts.filter(p => !p.late).length; B.push(['Вовремя', ok / q.pts.length * 100], ['Аккуратность', tidy]); if (ok < q.pts.length) text = 'Сначала везите тем, у кого мало времени: список открывается кнопкой «Смена».'; }
  if (q.id === 'rain') { B.push(['Аккуратность', tidy], ['Время', time]); if (q.skid) text = 'Мокрая дорога не прощает спешки: сначала тормозим, потом поворачиваем.'; }
  if (q.id === 'race') { const r = q.rov, win = !r.end; B.push(['Гонка', win ? 100 : clamp(70 - (q.tt - r.end) * 1.5, 20, 70)], ['Аккуратность', tidy]); head = win ? 'Вы обогнали ровера!' : 'Ровер был быстрее'; text = win ? 'Робот уважительно мигает фарами. Живой курьер пока впереди!' : 'Ровер ни разу не остановился отдохнуть. Срезайте через дворы и держите «Бег».'; }
  const bars = B.map(([a, v]) => [a, Math.round(v)]), all = bars.reduce((a, x) => a + x[1], 0) / bars.length, lost = q.id === 'race' && q.rov.end, mark = bad ? 2 : Math.min(lost ? 4 : 5, all >= 88 ? 5 : all >= 72 ? 4 : all >= 50 ? 3 : 2), pay = bad ? 0 : Math.round(M.pay * (.4 + .6 * all / 100) / 10) * 10 + q.tips, G = s.gigs = s.gigs || {}, best = G[q.id] || 0; if (!bad) G[q.id] = Math.max(best, mark); s.money += pay; GAME.store(); marks(null); TAXI.beam(null); GAME.paused = true; for (const k in GAME.input) GAME.input[k] = 0; if (!bad) SND.era();
  const rows = [['Время в пути', ms(q.tt)], ['Проехали', (q.m / 1000).toFixed(1).replace('.', ',') + ' км'], ['Удары', q.bump]]; if (q.grip < 1) rows.push(['Заносы', q.skid]); if (q.rov) rows.push(['Ровер', q.rov.end ? ms(q.rov.end) : 'не успел']); if (q.tips) rows.push(['Чаевые', GAME.rub(q.tips)]);
  UI.result({ mark, best, done: head, name, text, bars, rows, pay, plain: true, again: () => { GAME.paused = false; again(q.id); }, depot: () => { GAME.paused = false; COURIER.end(true); GAME.openGarage(); } });
}
function again(id) { COURIER.end(true); COURIER.gig = id; COURIER.start(); }

/* ---------- Табличка, карта, меню ---------- */
function hud(j) {
  const q = j.q, p = q.over ? null : cur(j); if (!p) return { num: '★', kind: q.M.name, name: 'Готово', info: '' }; let x = ''; if (q.st === 'ride') { if (q.id === 'mail') { const k = Math.min(59, Math.round(20 + 40 * q.tt / q.lim)); x = q.tt > q.lim ? 'уже 8:00' : `7:${String(k).padStart(2, '0')}`; } if (q.id === 'pizza') x = `пицца ${Math.round(q.heat)}%`; if (q.id === 'flowers') x = `букет ${Math.round(q.soft)}%`; if (q.id === 'rush') x = p.late ? 'опоздали' : ms(p.left); if (q.id === 'race') { const d = roverRest(q.rov) - myRest(j, q); x = q.rov.end ? 'ровер закончил' : Math.abs(d) < 10 ? 'вровень' : d > 0 ? `впереди на ${km(d)}` : `позади на ${km(-d)}`; } if (q.id === 'rain') x = q.tt > q.lim ? 'опаздываем' : ms(q.lim - q.tt); }
  return { num: '★', kind: q.st === 'take' ? 'Забрать' : p.add ? 'Забрать ленту' : `Адрес ${q.i + 1} из ${q.pts.length}`, name: p.name, info: km(dist(p, j)) + (x ? ' · ' + x.replace(/ /g, '\u00a0') : '') };
}
function dots(j) { const q = j.q; if (q.over) return []; const p = cur(j), R = q.st === 'take' ? [{ x: p.x, z: p.z, c: '#ffd23a' }] : (q.M.free ? q.pts.filter(o => !o.done && o !== p) : []).map(o => ({ x: o.x, z: o.z, c: col(o) === 'r' ? '#ff5a36' : '#ff9d3a' })).concat({ x: p.x, z: p.z, c: '#ffd23a' }); if (q.rov) R.push({ x: q.rov.x, z: q.rov.z, c: '#e0301e' }); return R; }
function menu(j, add) { const q = j.q; if (q.M.free && q.st === 'ride') for (const p of q.pts.filter(o => !o.done).sort((a, b) => a.left - b.left)) add(p.name, `${p.item}, ${km(dist(p, j))}` + (q.id === 'rush' ? p.late ? ', опоздали' : `, осталось ${ms(p.left)}` : ''), () => { q.pick = p; }); add('Начать миссию заново', 'С первого адреса', () => again(q.id)); add('Закончить миссию', 'Без оплаты и оценки', () => COURIER.end(true)); }

/* ---------- Карточка в депо ---------- */
const sel = () => L[(S().cour || {}).gig] ? S().cour.gig : 'mail', on = () => (S().cour || {}).mode === 'gigs', conf = (id = sel()) => { const M = L[id]; return { era: M.era, ride: M.ride, form: M.form, head: M.head }; };
function card(n, dl, row, put, draw, go, c) {
  const id = sel(), M = L[id], G = S().gigs || {}, y = CFG.ERAS[M.era].year; row('Год', String(y)); row('Транспорт', COURIER.RIDE[M.ride].name(y)); row('Оплата', 'до ' + GAME.rub(M.pay) + (['pizza', 'rush', 'rain'].includes(id) ? ' и чаевые' : '')); 
  const l = el('div', 'livs gigs'); l.append(el('h3', '', `Миссии, пройдено ${IDS.filter(k => G[k]).length} из ${IDS.length}`)); for (const k of IDS) { const o = L[k], b = el('button'), i = el('i', '', String(CFG.ERAS[o.era].year)), t = el('span'); i.style.background = o.c; if (k === 'rush') i.style.color = '#1b1d20'; t.append(el('b', '', o.name), el('small', '', G[k] ? 'пройдена' + (MARKS.on ? ', оценка ' + G[k] : '') : 'ещё не пройдена')); b.append(i, t); b.setAttribute('aria-pressed', k === id); b.onclick = () => { put({ gig: k }); draw(); }; l.append(b); } n.append(l, el('p', '', M.text), dl); go.textContent = 'Начать миссию'; go.onclick = () => run(id); n.append(c);
}
function run(id) { const s = S(), M = L[id], night = s.night; s.walkEra = M.era; const car = ['volga', 'niva', 'kalina', 'granta', 'zhiguli'].find(k => GAME.carOpen(k) && NIVA.eraOf(k, M.era) === M.era) || 'volga'; COURIER.auto = 'courier'; COURIER.gig = id; s.night = !!M.night; try { GAME.startLine(car, undefined, 'foot'); } finally { s.night = night; GAME.store(); } }
window.GIGS = { L, IDS, setup, begin, work, off, bump, skid, hud, dots, menu, card, run, sel, on, conf, road };
})();
