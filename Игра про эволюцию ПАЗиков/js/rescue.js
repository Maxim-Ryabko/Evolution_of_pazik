/* Спасатели: МЧС едет на утечку газа, пожарный ПАЗик — на вызовы по городу. Настройки в config.js → MISSIONS. */
(function () {
'use strict';
const T = THREE, { clamp, lerp, Batch } = KIT, SPEED = 8; // м/с: с таким средним темпом успевают к вызову
let G, sc = null, booms = [], lastAt = '', MB = {};
const mat = (k, c, o) => MB[k] || (MB[k] = new T.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1 }));
const ball = new T.IcosahedronGeometry(1, 1), cone = new T.ConeGeometry(.5, 1.3, 7).translate(0, .5, 0);

/* ---------- Место вызова ---------- */
function wall(e) { // ближайший фасад напротив точки: ищем крупный дом за тротуаром
  let best = null; for (const al of [8, 2, 14, -4, 20, -10]) for (let d = CITY.curb(e) + 4; d < CITY.curb(e) + 29; d += .5) { const p = CITY.point(CITY.shift(e, al), d); if (CITY.colliders.some(c => c.r > 5 && CITY.inBox(c, p.x, p.z, 0))) { if (!best || d < best.d - 2) best = { al, d: d - .5 }; break; } }
  return best || { al: 8, d: CITY.curb(e) + 11, none: true };
}
function fireTruck() { // красная автоцистерна с лестницей
  const g = new T.Group(), b = new Batch(), R = '#c4231d', W = '#f4f4f0', D = '#1b1d1f';
  b.box(2.3, .3, 7, 0, .75, 0, D); b.box(2.4, 1.75, 1.9, 0, 1.75, 2.5, R); b.box(2.2, .75, .06, 0, 2.05, 3.46, '#22353d'); b.box(2.44, .65, 1.1, 0, 2.1, 2.6, '#22353d'); b.box(2.4, 1.6, 4.4, 0, 1.7, -1.1, R); b.box(2.44, .22, 6.6, 0, 1.25, 0, W);
  for (let i = 0; i < 3; i++) b.box(2.43, .8, 1.15, 0, 1.95, .35 - i * 1.4, '#a9b0b4'); for (const x of [-.38, .38]) b.box(.08, .1, 5.6, x, 2.75, -.4, W); for (let i = 0; i < 12; i++) b.box(.76, .06, .06, 0, 2.75, -3 + i * .47, W);
  b.box(2.4, .3, .2, 0, .8, 3.5, W); for (const x of [-.85, .85]) b.box(.35, .2, .08, x, 1.15, 3.48, '#fff4cf'); for (const z of [2.3, -1.9]) for (const x of [-1, 1]) b.cyl(.5, .5, .32, x, .5, z, D, 14, 0, 0, Math.PI / 2);
  g.add(b.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true)); const L = [-.55, .55].map(x => { const m = new T.Mesh(new T.BoxGeometry(.6, .18, .3), new T.MeshBasicMaterial({ color: '#2a6bff' })); m.position.set(x, 2.74, 2.7); g.add(m); return m; });
  g.blink = on => L.forEach((m, i) => m.material.color.set(on === !!i ? '#5d9bff' : '#12285e')); return g;
}
const free = () => { if (!sc) return; G.scene.remove(sc.g); sc.g.traverse(o => { if (o.geometry && o.geometry !== ball && o.geometry !== cone) o.geometry.dispose(); }); for (const c of sc.cols) { const i = CITY.colliders.indexOf(c); if (i >= 0) CITY.colliders.splice(i, 1); } for (const p of sc.people) p.dead = true; sc = null; };
function scene(e, gas) {
  free(); const w = wall(e), at = (al, d) => CITY.point(CITY.shift(e, al), d), curb = CITY.curb(e), g = new T.Group(), P = at(w.al, w.d); sc = { g, gas, e, w, pw: gas ? 1 : .55, cols: [], people: [], fl: [], puff: [], t: 0, P, at, jet: null, trucks: [] }; const f = new T.Group(); f.position.set(P.x, 0, P.z); f.rotation.y = Math.atan2(-P.d.rx, -P.d.rz); g.add(f); sc.f = f; // +z смотрит на дорогу
  const b = new Batch(); if (w.none) { b.box(5, 3, 3, 0, 1.5, -1.6, '#8a7a66'); b.box(5.3, .2, 3.3, 0, 3.1, -1.6, '#4b4640'); }
  if (gas) { b.box(1.1, 1.3, .5, 0, .65, .3, '#e8b71a'); b.box(1.14, .12, .54, 0, 1.1, .3, '#c4231d'); b.cyl(.06, .06, 2.4, .8, 1.2, .3, '#e8b71a', 8); }
  else for (const [x, y] of [[-2.6, 1.5], [0, 1.5], [2.6, 1.5], [-1.3, 4.4], [1.6, 4.4]]) if (!w.none || y < 2) { b.box(1.5, 1.5, .1, x, y, .08, '#17110d'); for (let k = 0; k < 3; k++) { const m = new T.Mesh(cone, mat('f' + k % 3, ['#ff5a14', '#ff9a1c', '#ffd84a'][k], k ? .92 : .85)); m.position.set(x + (k - 1) * .42, y - .7, .25 + k * .1); m.userData = { s: 1.5 - k * .32, p: Math.random() * 6 }; f.add(m); sc.fl.push(m); } }
  if (gas) for (const x of [-3.4, -1.7, 0, 1.7, 3.4]) { b.at(new T.ConeGeometry(.2, .6, 8), '#ff6a14', x, .4, 4.4); b.box(.42, .06, .42, x, .12, 4.4, '#ff6a14'); }
  if (!b.empty) f.add(b.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true));
  const col = gas ? '#cfd98a' : '#3b3735'; for (let i = 0; i < 20; i++) { const m = new T.Mesh(ball, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false })); m.userData = { k: i / 20, x: (Math.random() - .5) * (gas ? 2 : 5), d: Math.random() }; f.add(m); sc.puff.push(m); }
  if (gas) { const t = fireTruck(), p = at(17, curb + 2.6); t.position.set(p.x, .12, p.z); t.rotation.y = p.h; g.add(t); sc.trucks.push(t); const c = { x: p.x, z: p.z, w: 1.25, d: 3.6, c: Math.cos(p.h), s: Math.sin(p.h), r: 3.9 }; CITY.colliders.push(c); sc.cols.push(c); }
  for (let i = 0; i < 7; i++) { const p = at(-7 - i * 1.1, curb + 2 + i % 3); sc.people.push(CITY.person({ st: 'wait', x: p.x, z: p.z, h: Math.atan2(P.x - p.x, P.z - p.z) })); }
  G.scene.add(g);
}
function boom() { // взрыв: огненный шар, дым, тряска
  const f = sc.f; SND.boom(); UI.flash(); G.st.shake = 3; for (let i = 0; i < 26; i++) { const m = new T.Mesh(ball, new T.MeshBasicMaterial({ color: ['#ffd84a', '#ff8a1c', '#ff4a14', '#3a3533'][i % 4], transparent: true, depthWrite: false })); m.position.set(0, 1.5, .8); m.userData = { t: 0, x: (Math.random() - .5) * 9, y: 2 + Math.random() * 8, z: Math.random() * 8, s: 1 + Math.random() * 2.4 }; f.add(m); booms.push(m); }
}
function water(on) { // струя от автобуса к огню
  if (!on) { if (sc && sc.jet) { sc.jet.visible = false; } return; } if (!sc.jet) { sc.jet = new T.Group(); for (let i = 0; i < 44; i++) sc.jet.add(new T.Mesh(ball, mat('water', '#bfe6ff', .75))); sc.g.add(sc.jet); } sc.jet.visible = true;
  const st = G.st, b = G.bus(), rx = -Math.cos(st.h), rz = Math.sin(st.h); sc.jet.children.forEach((m, i) => { const q = i % 2, u = (i / 44 + sc.t * 1.3) % 1, s = q ? 1.5 : -2.5, x0 = st.x + rx * (b.w / 2 + 1.6) + Math.sin(st.h) * (b.wb * .5 + s), z0 = st.z + rz * (b.w / 2 + 1.6) + Math.cos(st.h) * (b.wb * .5 + s), x1 = sc.P.x + Math.sin(sc.P.h) * s, z1 = sc.P.z + Math.cos(sc.P.h) * s; m.position.set(lerp(x0, x1, u), 1.2 + u * 1.6 + Math.sin(u * Math.PI) * 2.2, lerp(z0, z1, u)); m.scale.setScalar(.08 + u * .16); });
}
function tick(dt) {
  for (const m of booms) { const u = m.userData; u.t += dt; const k = 1 - Math.exp(-u.t * 3); m.position.set(u.x * k, 1.5 + u.y * k + u.t, .8 + u.z * k); m.scale.setScalar(u.s * (.4 + k * 1.5)); m.material.opacity = Math.max(0, 1 - u.t / 2.6); if (u.t > 2.6 && m.parent) { m.parent.remove(m); m.material.dispose(); } } booms = booms.filter(m => m.userData.t <= 2.6);
  if (!sc) return; sc.t += dt; const w = sc.pw; for (const m of sc.fl) { const u = m.userData, s = u.s * 1.35 * Math.sqrt(w) * (1 + Math.sin(sc.t * 11 + u.p) * .16); m.visible = w > .03; m.scale.set(s, s * (1.15 + Math.sin(sc.t * 7 + u.p * 2) * .3), s); }
  for (const m of sc.puff) { const u = m.userData; u.k += dt * (sc.gas ? .4 : .2); if (u.k > 1) u.k -= 1; const k = u.k; m.visible = w > .03; m.position.set(u.x * (sc.gas ? .3 + k * 2 : 1 + k * .5), sc.gas ? 1 + k * 3.4 : 5 + k * 12, sc.gas ? .5 + k * 3 * u.d : .5 + k * 1.5); m.scale.setScalar((sc.gas ? .3 + k * 1.1 : .6 + k * 2.2) * (.5 + w * .5)); m.material.opacity = (sc.gas ? .42 : .6) * w * Math.sin(Math.PI * Math.min(1, k + .06)); }
  for (const t of sc.trucks) t.blink(sc.t % .5 < .25);
}

/* ---------- Ход миссии ---------- */
const place = id => CFG.PLACES[id], dist = id => { const p = CITY.point(place(id), 6); return Math.hypot(p.x - G.st.x, p.z - G.st.z); };
function choose(list, min) { const ok = list.filter(id => id !== lastAt && dist(id) > min), l = ok.length ? ok : list.filter(id => id !== lastAt); return l[Math.floor(Math.random() * l.length)]; }
function call(task) { // новый вызов: место, время в пути по маршруту
  const m = task.m; task.at = lastAt = choose(m.from, 170); task.phase = 'go'; task.busy = false; task.t = 0; const st = G.st, b = G.bus(), p = CITY.plan(st.x + Math.sin(st.h) * b.wb, st.z + Math.cos(st.h) * b.wb, st.h, place(task.at)); task.limit = Math.round(24 + (p ? p[0].left : 600) / SPEED); scene(place(task.at), m.gas); G.path(); SND.alarm();
  UI.toast((m.gas ? 'Утечка газа: ' : 'Вызов! Пожар: ') + place(task.at).name, 'bad'); setTimeout(() => SND.say(m.gas ? 'gas' : 'fire'), 900);
}
function start(kind, m) { const task = { type: 'rescue', kind, m, i: 0, t: 0, earned: 0, list: [] }; for (let i = 0; i < m.count; i++) task.list.push(i); G.st.pax = 6; G.bus().setRiders(6); call(task); return task; }
function patrol(task) { task.phase = 'patrol'; task.at = choose(task.m.patrol, 120); task.wait = task.m.pause; free(); G.path(); UI.toast('Возвращаемся на патруль. Ждём следующий вызов', 'good'); }
const man = (p, task) => { if (task.m.gas) p.hat = true; else { p.col = '#c4141c'; p.leg = '#131416'; p.fire = true; } return p; };
function step(dt, t, z, task) {
  const m = task.m, st = G.st, b = G.bus(); G.board(-dt); tick(dt);
  if (!sc && task.phase !== 'patrol') return ''; // задание уже сменили, идёт заставка
  if (task.phase === 'patrol') { task.wait -= dt; if (task.wait <= 0 || dist(task.at) < 30) { task.i++; call(task); } return 'Патрулируем город. Ждём вызова'; }
  if (task.phase === 'boom') { if (dist(task.at) < 45) G.cam(-1.05); task.work -= dt; sc.pw = 0; if (task.work > 0) return 'Не успели: газ взорвался'; free(); G.again(task.kind); return ''; }
  if (task.phase === 'go' || task.phase === 'out') {
    if (task.phase === 'go') { task.t += dt; if (!m.gas) sc.pw = clamp(.55 + .45 * task.t / task.limit, 0, 1); }
    if (m.gas && task.t > task.limit) { boom(); task.phase = 'boom'; task.work = 5; UI.toast('Газ взорвался. Жильцов успели вывести, но дом повреждён', 'bad'); return ''; }
    if (!z) return task.phase === 'out' ? 'Вернитесь в жёлтую зону' : st.beacon ? '' : 'Включите маячки: клавиша B'; if (!G.stopped()) return 'Остановитесь в жёлтой зоне'; if (st.door < .95) return st.doorOpen ? '' : 'Откройте двери: F'; task.phase = 'out';
    if (st.pax > 0) { if (G.boardT() <= 0) { G.board(.3); st.pax--; b.setRiders(st.pax); const p = man(G.letOff(), task), q = sc.at(sc.w.al + (Math.random() - .5) * 6, Math.max(CITY.curb(t) + 2, sc.w.d - 2.5)); Object.assign(p, { tx: q.x, tz: q.z, sp: 4 }); } return m.gas ? 'Спасатели выходят…' : 'Расчёт выходит…'; }
    task.phase = 'work'; task.full = task.work = m.gas ? 6 : 5 + sc.pw * 5; task.p0 = sc.pw; if (!m.gas) SND.water(task.work); }
  if (task.phase === 'work' || task.phase === 'out') G.cam(-1.05); // камера поворачивается к месту вызова
  if (task.phase === 'work') { task.work -= dt; const k = clamp(task.work / task.full, 0, 1); sc.pw = task.p0 * k; if (!m.gas) water(k > 0); if (task.work > 0) return (m.gas ? 'Спасатели перекрывают газ… ' : 'Тушим пожар… ') + Math.ceil(task.work); water(false); task.phase = 'back'; task.busy = true; task.wait = Array.from({ length: 6 }, (_, i) => man(G.waiter(t, (i - 2.5) * 1.1), task)); task.going = 0; }
  if (task.phase === 'back') { if (!z) return 'Вернитесь: экипаж остался на месте'; if (task.wait.length && G.boardT() <= 0 && st.door > .9) { G.board(.35); task.going++; G.getOn(task.wait.pop(), () => { task.going--; st.pax++; b.setRiders(st.pax); }); }
    if (task.wait.length || task.going) return st.doorOpen ? 'Экипаж возвращается…' : 'Откройте двери: F'; if (st.doorOpen) return 'Все на месте. Закройте двери: F'; if (st.door > .1) return '';
    const last = task.i >= m.count - 1, bonus = Math.round(m.bonus / m.count * clamp(1.45 - task.t / task.limit, .1, 1)); G.earn(m.pay / m.count, m.gas ? 'Газ перекрыт, дом спасён' : 'Пожар потушен'); G.earn(bonus, `В пути ${Math.round(task.t)} с, премия`); G.store(); if (last) { free(); G.again(task.kind); } else patrol(task); }
  return '';
}
function hud(task) { const m = task.m, go = task.phase === 'go', left = Math.max(0, task.limit - task.t), p = task.phase === 'patrol', H = { num: m.letter, kind: p ? 'Патруль' : m.gas ? 'Утечка газа' : `Пожар ${task.i + 1} из ${m.count}`, name: place(task.at).name, noDoor: p };
  if (m.gas) return Object.assign(H, { bar: 'До взрыва', v: left / task.limit, n: Math.round(left) + ' с', info: go ? `, ${Math.round(left)} с до взрыва` : '' }); return Object.assign(H, { bar: p ? 'Экипаж' : 'Огонь', v: p ? st6() : sc ? sc.pw : 0, n: p ? G.st.pax + '/6' : Math.round((sc ? sc.pw : 0) * 100) + '%' }); }
const st6 = () => G.st.pax / 6;
/* Пожар для сюжета: огонь у точки и пожарная машина рядом, без самой миссии */
function burn(e) { scene(e, false); sc.pw = .95; const t = fireTruck(), p = sc.at(17, CITY.curb(e) + 2.6); t.position.set(p.x, .12, p.z); t.rotation.y = p.h; sc.g.add(t); sc.trucks.push(t); const c = { x: p.x, z: p.z, w: 1.25, d: 3.6, c: Math.cos(p.h), s: Math.sin(p.h), r: 3.9 }; CITY.colliders.push(c); sc.cols.push(c); }
window.RESCUE = { bind(g) { G = g; }, truck: fireTruck, wall, burn, douse: free, tick, start, step, hud, target: task => place(task.at), drop(task) { free(); booms = []; for (const p of Array.isArray(task.wait) ? task.wait : []) p.dead = true; }, get scene() { return sc; } };
})();
