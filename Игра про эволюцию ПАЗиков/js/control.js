/* Режим контролёра: автобус ведёт дядя Коля, а игрок ходит по салону, проверяет билеты и даёт сигнал на отправление.
   Главы лежат в stories4.js (поле ctl). Сюда их передаёт story.js: begin — начало главы, step — каждый кадр, off — выход.
   pilot — водитель: едет по стрелкам, стоит на красный, уступает и останавливается в жёлтой зоне. Штрафов в этом режиме нет. */
(function () {
'use strict';
const T = THREE, { Batch, clamp, damp, wrap, lerp } = KIT, $ = id => document.getElementById(id), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; };
const touch = () => matchMedia('(pointer: coarse)').matches, K = 'Дядя Коля', A = 'Тётя Галя', X0 = -.24;
let on = false, api = null, task = null, C = null, S = null, W = null, people = [], seats = [], galya = null, marker = null, tick = null, arm = null, capOn = null, mats = [];
let back = 0, inside = true, me = { x: X0, z: 0, yaw: 0, pitch: 0, bob: 0 }, faceT = null, aim = null, open = null, go = false, steer = 0, idle = 0, nagN = 0, earlyN = 0, stuck = 0, junc = 0, juncKey = '', yellow = '', since = 9, walkers = 0, out = 0, sure = 0, bell = 0, swing = 0;

/* ---------- Люди в салоне ---------- */
const mat = c => { const m = new T.MeshLambertMaterial({ vertexColors: true, color: c || '#ffffff', emissive: '#a98e66', emissiveIntensity: CITY.E.night > .5 ? .16 : .1 }); if (CITY.E.night > .5) m.color.multiplyScalar(2.6); mats.push(m); return m; };
/* Голова отдельно от тела: честный пассажир поворачивается к контролёру, а заяц отворачивается */
function head(p) {
  const b = new Batch(), h = p.hair || '#4a3526', y = 0; b.ball(.14, 0, y, 0, '#e2b592', 2); b.ball(.147, 0, y + .038, -.032, h, 2);
  if (p.g === 'f') { b.ball(.12, 0, y - .06, -.085, h, 1, [1.15, 1.35, .7]); for (const s of [-1, 1]) b.box(.03, .17, .09, s * .128, y - .05, -.01, h); }
  for (const s of [-1, 1]) { b.ball(.017, s * .05, y + .012, .13, '#23201e', 1); b.box(.046, .01, .012, s * .05, y + .046, .131, h); } b.ball(.02, 0, y - .022, .142, '#d9a27e', 1); b.box(.05, .009, .01, 0, y - .062, .127, '#a8574a');
  if (p.sleep) { b.cyl(.15, .152, .09, 0, y + .075, .012, '#a8322a', 12, .25); b.ball(.04, 0, y + .15, -.01, '#f1f1ee', 1); }
  const g = new T.Group(); g.add(b.mesh(mat())); g.position.y = 1.06; return g;
}
const UP = .42; // стоящий человек выше сидящего
function build(p, sit) {
  const R = bus().riders[0], g = new T.Group(), body = new T.Mesh(sit ? R.ib.geometry : BUS.personBody, mat(p.col)), h = head(p); g.add(body, h);
  if (sit) { g.add(new T.Mesh(R.il.geometry, mat(p.leg || '#2f3438'))); const b = new Batch(); for (const s of [1, -1]) b.box(.075, .06, .09, s * .15, .575, .31, '#e2b592'); if (p.bag) { b.box(.42, .3, .2, 0, .72, .34, '#17181a'); b.box(.2, .05, .03, 0, .89, .34, '#2b2d30'); } g.add(b.mesh(mat())); }
  else { body.position.y = UP; h.position.y += UP; const b = new Batch(); for (const x of [-.09, .09]) { b.box(.15, .76, .17, x, .44, 0, p.leg || '#2f3438'); b.box(.13, .08, .24, x, .04, .03, '#1d1f21'); } for (const x of [-.23, .23]) b.box(.08, .08, .09, x, .8, 0, '#e2b592'); if (p.bag) b.box(.14, .3, .42, -.34, .66, 0, '#17181a'); g.add(b.mesh(mat())); }
  g.scale.setScalar(p.sc || 1); g.userData = { p, head: h }; return g;
}
function show(p, sit) { drop(p.g3); p.g3 = build(p, sit); bus().body.add(p.g3); return p.g3; }
const drop = g => { if (!g) return; if (g.parent) g.parent.remove(g); g.traverse(m => { if (m.isMesh && !m.geometry.userData.shared) m.geometry.dispose(); }); };
const bus = () => GAME.bus, st = () => GAME.st;
function readSeats() {
  const R = bus().riders[0], m = new T.Matrix4(), v = new T.Vector3(); seats = []; for (let i = 0; i < R.max; i++) { R.ib.getMatrixAt(i, m); v.setFromMatrixPosition(m); seats.push({ x: v.x, y: v.y, z: v.z, p: null }); } seats.sort((a, b) => b.z - a.z);
}
/* Место: у прохода и подальше от соседей. rear — в самом конце салона */
function seatFor(p) {
  if (p.rear) { const L = seats.filter(s => !s.p); return L.filter(s => s.z < L[L.length - 1].z + .1).sort((a, b) => (p.sleep ? b.x - a.x : Math.abs(a.x - X0) - Math.abs(b.x - X0)))[0]; }
  let best = null; for (const s of seats) { if (s.p || s.z < seats[seats.length - 1].z + .1) continue; let k = Math.abs(s.x) > .8 && s.x > 0 ? -.7 : 0; for (const q of seats) if (q.p) { const d = Math.hypot(q.x - s.x, (q.z - s.z)); k -= 1.4 / (.4 + d); } k += Math.sin(s.z * 7.3 + s.x * 3.1) * .25; if (!best || k > best.k) best = { k, s }; } return best && best.s;
}
function seat(p) {
  p.stage = 'in'; if (p.stand) { const d = doors()[1] || doors()[0]; show(p, false); p.g3.position.set(-.72, bus().g.floor, d.z - d.w / 2 - .32); p.g3.rotation.y = 1.4; p.at = p.g3.position; return; }
  const s = p.seat; show(p, true); p.g3.position.set(s.x, s.y + (1 - (p.sc || 1)) * .4, s.z); if (p.sleep) p.g3.rotation.z = .16; p.at = p.g3.position;
}
const doors = () => bus().g.doors, doorAt = z => doors().reduce((a, d) => Math.abs(d.z - z) < Math.abs(a.z - z) ? d : a);
/* Вошедший идёт от двери к своему месту, выходящий обратно */
function walkIn(p) { const w = bus().w / 2; p.seat = p.stand ? null : seatFor(p); if (p.seat) p.seat.p = p; const z = p.seat ? p.seat.z : (doors()[1] || doors()[0]).z - .5, d = doorAt(z); show(p, false); p.way = [[-w + .35, d.z], [X0 - .1, d.z], [X0 - .1, z]]; if (p.seat) p.way.push([p.seat.x > 0 ? .05 : -.5, z]); p.k = 0; p.stage = 'walk'; p.g3.position.set(p.way[0][0], bus().g.floor, p.way[0][1]); walkers++; }
function walkOut(p) { const w = bus().w / 2, z = p.at.z, d = doorAt(z); if (p.seat) p.seat.p = null; show(p, false); p.way = [[X0 - .1, z], [X0 - .1, d.z], [-w + .3, d.z]]; p.k = 0; p.stage = 'out'; p.g3.position.set(X0 - .1, bus().g.floor, z); out++; }
function stepPeople(dt) {
  const t = performance.now() / 1000; if (galya) { const h = galya.userData.head, a = wrap(Math.atan2(me.x - galya.position.x, me.z - galya.position.z) - galya.rotation.y), d = Math.hypot(me.x - galya.position.x, me.z - galya.position.z); galya.visible = !inside || d > .5; h.rotation.y = damp(h.rotation.y, inside && d < 4 ? clamp(a, -1.2, 1.2) : 0, 5, dt); }
  for (const p of people) {
    if (p.stage === 'walk' || p.stage === 'out') { const w = p.way[p.k + 1], q = p.g3.position, dx = w[0] - q.x, dz = w[1] - q.z, d = Math.hypot(dx, dz), v = 1.9 * dt; p.g3.visible = !inside || Math.hypot(q.x - me.x, q.z - me.z) > .55; p.g3.rotation.y = Math.atan2(dx, dz); q.y = bus().g.floor + Math.abs(Math.sin(t * 9)) * .02; if (d <= v) { q.x = w[0]; q.z = w[1]; if (++p.k >= p.way.length - 1) { if (p.stage === 'walk') { walkers--; seat(p); } else { out--; p.stage = 'gone'; drop(p.g3); p.g3 = null; Object.assign(api.letOff(p.sc || 1), { col: p.col, leg: p.leg }); } } } else { q.x += dx / d * v; q.z += dz / d * v; } continue; }
    if (p.stage !== 'in') continue; const h = p.g3.userData.head, dx = me.x - p.at.x, dz = me.z - p.at.z, near = inside && Math.hypot(dx, dz) < 2.3, a = wrap(Math.atan2(dx, dz) - p.g3.rotation.y); let y = Math.sin(t * .4 + p.at.z * 3) * .25, x = 0;
    if (p.sleep && !p.woke) { y = .5; x = .35; } else if (near) { if (p.bad && !p.done && !p.honest && !p.asked) { y = clamp(-Math.sign(a || 1) * 1.15, -1.2, 1.2); x = -.3; } else { y = clamp(a, -1.25, 1.25); x = -.18; } } h.rotation.y = damp(h.rotation.y, y, 6, dt); h.rotation.x = damp(h.rotation.x, x, 6, dt);
  }
}
/* Тётя Галя: синяя форма, берет, сумка через плечо */
function putGalya() {
  const g = new T.Group(), b = new Batch(), c = '#2b3a55', body = new T.Mesh(BUS.personBody, mat(c)); body.position.y = UP; g.add(body); b.box(.4, .42, .3, 0, .68, 0, '#1f2a3f'); for (const x of [-.09, .09]) { b.box(.1, .4, .12, x, .3, 0, '#c9a58a'); b.box(.12, .1, .22, x, .05, .03, '#17181a'); } for (const x of [-.23, .23]) b.box(.08, .08, .09, x, .8, 0, '#e2b592');
  b.box(.36, .05, .26, 0, .9, 0, '#17181a'); b.box(.07, .05, .015, .1, 1.18, .125, '#e6b422'); b.box(.05, .56, .02, 0, 1.06, .128, '#6b4a2c', 0, 0, .6); b.box(.24, .2, .1, .27, .84, .08, '#6b4a2c');
  const h = head({ g: 'f', hair: '#a8a39a' }); { const q = new Batch(); q.ball(.175, 0, .12, -.035, '#7a1f1c', 2, [1, .52, 1]); q.cyl(.15, .15, .03, 0, .085, -.02, '#5f1715', 16, -.12); q.ball(.02, 0, .215, -.035, '#7a1f1c', 1); h.position.y += UP; for (const s of [-1, 1]) q.at(new T.TorusGeometry(.036, .006, 5, 14), '#2a2320', s * .05, .012, .143); q.box(.03, .006, .006, 0, .014, .146, '#2a2320'); h.add(q.mesh(mat())); }
  g.add(b.mesh(mat()), h); g.userData = { head: h }; galya = g; const z = frontZ() + .32; g.position.set(.02, bus().g.floor, z); g.rotation.y = Math.PI * .86; bus().body.add(g);
}
/* Дядя Коля за рулём: кепка вместо головного убора игрока */
function putKolya() { const d = bus().driver, q = new Batch(); if (d.userData.cap) d.userData.cap.visible = false; q.cyl(.15, .155, .07, 0, 1.22, -.01, '#3b3f42', 12); q.box(.2, .025, .12, 0, 1.2, .15, '#2a2d30'); q.ball(.148, 0, 1.09, -.035, '#d9d9d4', 1); capOn = q.mesh(mat()); d.add(capOn); if (d.children[0].material.color) { d.userData.col = d.children[0].material.color.getHex(); d.children[0].material.color.set('#56708a'); } d.visible = true; }
/* Гипс видно в нижнем углу, пока смотрим из глаз */
function putArm() { arm = new T.Group(); const b = new Batch(); b.cyl(.052, .06, .3, 0, 0, 0, '#f3f1ea', 12, 0, 0, 1.25); b.cyl(.054, .054, .012, -.07, .024, 0, '#dcd9cf', 12, 0, 0, 1.25); for (let i = 0; i < 4; i++) b.box(.052, .022, .02, -.175, .062 - i * .005, -.034 + i * .022, '#e2b592', 0, 0, .3); b.box(.012, .3, .05, .02, -.02, .05, '#4a6a8c', 0, 0, .25); b.box(.035, .005, .02, .03, .054, .012, '#c4513a', 0, 0, -.32); const m = b.mesh(mat()); arm.add(m); arm.scale.setScalar(.72); GAME.core.scene.add(arm); }
const frontZ = () => Math.min(bus().eye.z - 1.25, bus().zF - 1.9), backZ = () => (seats.length ? seats[seats.length - 1].z : bus().zR + .8) - .1;

/* ---------- Начало и конец ---------- */
function begin(tk, a) {
  off(); on = true; task = tk; C = tk.c; api = a; people = []; walkers = out = 0; S = task.S = { checked: 0, found: 0, missed: 0, wrong: 0, free: 0, early: 0, seen: {}, police: false, rechecked: false }; api.vars().S = S; for (const k of task.steps) k.ph = '';
  const first = CFG.STOPS[task.steps[0].at], s = st(); GAME.spawn(first); s.doorOpen = false; s.door = 0; s.doorK = s.doorK.map(() => 0); s.turn = 0; s.hazard = false; s.v = 0; s.pax = 0; bus().setRiders(0); GAME.setCam(0); readSeats(); mats = [];
  marker = new T.Mesh(new T.OctahedronGeometry(.055), new T.MeshBasicMaterial({ color: '#ffd23a' })); marker.visible = false; bus().body.add(marker);
  const map = KIT.tex(64, 64, c => { c.fillStyle = '#2f8f4a'; c.beginPath(); c.arc(32, 32, 28, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(18, 33); c.lineTo(28, 43); c.lineTo(46, 22); c.stroke(); }); tick = new T.SpriteMaterial({ map, transparent: true, depthWrite: false });
  putKolya(); if (C.galya) putGalya(); if (C.cast) putArm(); if (CITY.E.night > .5) { s.salon = true; bus().setSalon(true, true); s.lights = true; bus().setLights(true); }
  Object.assign(me, { x: X0, z: frontZ() - 1.15, yaw: C.galya ? .1 : 0, pitch: 0, bob: 0 }); inside = false; view(true); go = false; since = 9; stuck = junc = idle = swing = 0; juncKey = yellow = ''; nagN = 0; bell = 0; document.body.classList.add('ctl'); pedals(true); buttons();
  $('eraTag').textContent = 'Октябрь 2015'; UI.hint('', .01); GAME.orbit.yaw = GAME.orbit.pitch = 0;
}
function off() {
  if (!on) return; on = false; close(); for (const q of task.steps) for (const w of q.queue || []) w.w.dead = true; document.body.classList.remove('ctl'); pedals(false); const b = bus(); for (const p of people) drop(p.g3); people = []; drop(galya); drop(marker); if (capOn) { const d = b.driver; d.remove(capOn); capOn.geometry.dispose(); if (d.userData.cap) d.userData.cap.visible = true; if (d.userData.col !== undefined) d.children[0].material.color.setHex(d.userData.col); }
  if (arm) { GAME.core.scene.remove(arm); drop(arm); } for (const m of mats) m.dispose(); if (tick) { tick.map.dispose(); tick.dispose(); } galya = marker = tick = arm = capOn = null; mats = []; task = null; if (b) { b.setCabin(false); if (CITY.E.night > .5) lamp(b, false); } if (document.pointerLockElement) document.exitPointerLock();
}
/* Ночью внутри горят лампы: кресла и поручни светлее, но их форма видна. Снаружи окна светятся тёплым, как обычно */
function lamp(b, v) { if (CITY.E.night <= .5 || !b.M || !b.M.inner || !b.M.rail || !b.setSalon) return; b.setSalon(true, true); b.M.inner.color.setScalar(v ? 2.7 : 1); b.M.rail.color.set('#e8b71a').multiplyScalar(v ? 2.4 : 1); if (v) { b.M.inner.emissiveIntensity = .05; b.M.glass.color.set('#22353d'); b.M.glass.emissiveIntensity = 0; } }
/* Вид из глаз или обычный вид снаружи */
function view(v) { inside = v; const b = bus(); b.setCabin(v, CITY.E.night > .5); b.driver.visible = true; lamp(b, v); GAME.orbit.yaw = GAME.orbit.pitch = 0; if (arm) arm.visible = v; }

/* ---------- Билет ---------- */
const DAY = () => C.date[0], MON = { '01': 'янв.', '02': 'фев.', '03': 'мар.', '04': 'апр.', '05': 'мая', '06': 'июн.', '07': 'июл.', '08': 'авг.', '09': 'сен.', 10: 'окт.', 11: 'ноя.', 12: 'дек.' };
function paper(d) {
  const n = el('div', 'tk ' + d.t); if (d.t === 'none') { n.append(el('p', '', 'Билета нет'), el('small', '', 'Пассажир хлопает по карманам и смотрит в сторону')); return n; }
  const row = (a, b, c) => { const r = el('div', 'tkr'); r.append(el('span', '', a), el('b', c || '', b)); n.append(r); };
  if (d.t === 'ticket') { n.append(el('strong', '', 'Светлогорск'), el('small', '', 'Билет на одну поездку')); row('Дата', d.date); row('Время', d.time); row('Маршрут', '№ ' + d.route); row('Цена', CFG.ERAS[CITY.era].fare + ' ₽'); n.append(el('i', '', '№ ' + d.no)); }
  if (d.t === 'pass') { n.append(el('strong', '', d.city), el('small', '', 'Проездной билет')); row('Месяц', d.month, 'big'); row('Маршруты', 'все городские'); n.append(el('i', '', '№ ' + d.no), el('em', '', d.city)); }
  if (d.t === 'card') { const [a, b] = d.date.split('.'), ok = d.date === DAY() && d.route === C.num; n.append(el('strong', '', 'Терминал'), el('small', '', 'Транспортная карта, последняя оплата')); row('Дата', `${+a} ${MON[b]}`); row('Время', d.time); row('Маршрут', '№ ' + d.route); void ok; }
  return n;
}
const line = (p, k) => { const Q = STORIES.control; return [p.who || (p.g === 'f' ? 'Пассажирка' : 'Пассажир'), p[k] || Q[k][p.g]]; };
function ask() {
  const p = aim; if (!p || open || !on) return; const s = task.steps[task.i];
  if (p.scene) { if (p.done || p.busy) return; p.woke = p.busy = true; api.scene(p.scene, () => { finish(p, p.honest ? 'ok' : 'found'); }); return; }
  if (p.done && p.who === 'Продавец' && s.recheck && s.ph === 'hold') { if (S.rechecked) return; S.rechecked = true; api.scene(s.recheck, () => { sure = Math.min(sure, 5); }); return; }
  if (p.done) return; open = p; p.asked = true; const first = !p.heard; p.heard = true; if (first) say([line(p, 'ask')], true); const d = $('ticket'); d.textContent = ''; d.append(el('small', 'day', `Сегодня ${C.date[1]}. Маршрут № ${C.num}`), paper(p.doc)); const r = el('div', 'tka');
  const B = [['ok', 'Всё в порядке'], p.doc.t === 'none' ? null : C.take && p.doc.t === 'pass' ? ['take', 'Изъять: подделка'] : null, ['fine', 'Выписать штраф'], ['sell', 'Продать билет'], ['free', 'Простить']].filter(Boolean); B.forEach(([k, t], i) => { const b = el('button', k === 'ok' ? 'yes' : '', t); b.type = 'button'; b.append(el('kbd', '', String(i + 1))); b.onclick = () => decide(k); r.append(b); }); d.append(r); d.tabIndex = -1; d.showModal(); if (document.pointerLockElement) document.exitPointerLock(); d.focus();
}
function close() { const d = $('ticket'); if (d && d.open) d.close(); open = null; back = .9; }
function finish(p, r) { if (p.done) return; S.checked++; p.done = true; badge(p); S.seen[p.id] = 1; if (r === 'found') { S.found++; SND.coin(); } }
function badge(p, no) { if (p.mark) { p.mark.parent && p.mark.parent.remove(p.mark); p.mark = null; } if (no || !p.g3) return; const q = p.mark = new T.Sprite(tick); q.scale.setScalar(.11 / (p.sc || 1)); q.position.y = 1.38 + (p.stand ? UP : 0); p.g3.add(q); }
function decide(k) {
  const p = open; if (!p) return; close(); const Q = STORIES.control, bad = p.bad, tip = bad && Q.tips[bad];
  if (!bad) { if (k !== 'ok') { if (!p.scold) S.wrong++; p.scold = true; say([line(p, 'wrong')], true); if (!p.done) finish(p, 'ok'); return; } say([line(p, 'ok')], true); finish(p, 'ok'); return; }
  if (k === 'ok') { if (!p.missed) S.missed++; p.missed = true; if (C.strict && tip) { say([[A, tip]], true); return; } say([line(p, 'ok')], true); finish(p, 'miss'); p.loose = true; return; }
  if (bad === 'typo' && k !== 'take') { say([[A, 'Подделку изымаем. Нажми «Изъять» и спроси, где купил.']], true); return; } if (k === 'take' && bad !== 'typo') { say([[A, Q.tips[bad]]], true); return; }
  if (k === 'free') S.free++; p.loose = false; say([line(p, k)], true); const count = C.what ? bad === 'typo' : true; finish(p, count ? 'found' : 'ok'); if (!count) SND.coin();
}
/* now — ответить сразу. Сюжетный разговор при этом не пропадает: он продолжится, когда пассажир договорит */
function say(list, now) { if (now) api.cut(list); else api.say(list); }

/* ---------- Сигнал и ход рейса ---------- */
function ding() { for (const t of [0, 380]) setTimeout(() => SND.bell(1.6), t); bell = 1; }
function signal() {
  if (!on || open) return; const s = task.steps[task.i], Q = STORIES.control; if (!s || !s.began) return; ding(); if (s.ph === 'drive') { if (since > 4) say([[K, Q.moving]], true); return; } if (s.last || s.ph !== 'hold') { if (s.ph === 'board') { S.early++; say([[K, Q.early[earlyN++ % Q.early.length]]], true); } return; }
  if (s.hold && !s.hold(S)) { S.early++; if (s.refuse && !s.refused) { s.refused = true; api.scene(s.refuse, () => { if (s.late) late(s); }); } else if (s.holdSay) say([s.holdSay], true); return; }
  st().doorOpen = false; SND.door(); idle = 0; since = 0; api.next(task);
}
/* Мальчик на последнем сиденье: его видно, только если дойти до конца салона */
function late(s) { for (const id of s.late || []) if (!people.some(p => p.id === id)) { const p = add(id); p.seat = seatFor(p); if (p.seat) p.seat.p = p; seat(p); } }
const add = id => { const p = Object.assign({ id }, C.people[id]); people.push(p); return p; };
function begins(s, t) {
  api.begin(s, t, task); s.ph = task.i ? 'drive' : 'stop'; go = !!task.i; s.queue = (s.on || []).map((id, k) => ({ id, w: Object.assign(api.waiter(CFG.STOPS[s.at], (k - ((s.on || []).length - 1) / 2) * 1.05), (({ col, leg, sc }) => sc ? { col, leg, sc } : { col, leg })(C.people[id])) })); s.going = 0; s.n = 0;
  if (s.before) api.scene(s.before, () => { if (!task) return; api.say(s.chat || []); if (!task.i) UI.hint(touch() ? 'Слева повороты, справа «Вперёд» и «Назад». Смотреть можно пальцем' : 'W A S D: идти по салону. Мышь или Q и E: смотреть', 7); }); else api.say(s.chat || []);
}
const key = (k, t) => touch() ? `кнопка «${t}»` : `клавиша ${k}`;
function step(dt, t, z) {
  const s = task.steps[task.i], g = st(); if (!s) return ''; if (!s.began) { if (UI.blocked()) return ''; begins(s, t); return ''; }
  since += dt; bell = Math.max(0, bell - dt); stepPeople(dt); pick(); g.pax = people.filter(p => p.stage === 'in').length; const near = aim ? aim.stage === 'in' && (!aim.done || again(aim)) ? `${aim.sleep && !aim.woke ? 'Разбудить' : aim.done ? 'Попросить билет ещё раз' : 'Попросить билет'}: ${key('Enter', 'Билет')}` : '' : '';
  if (s.ph === 'drive') { if (z && Math.abs(g.v) < .15) { go = false; s.ph = 'stop'; idle = 0; } else { rescue(dt); return near; } }
  if (s.ph === 'stop') { if (s.stop && !s.stopped) { s.stopped = true; api.scene(s.stop, () => {}); return ''; } if (s.last && s.hold && !s.hold(S)) { missedAgain(s, dt); return near || s.holdHint; } g.doorOpen = true; g.doorSel = g.doorSel.map(() => true); SND.door(); s.ph = 'board'; s.b = .4; }
  if (g.door < .95 && s.ph === 'board') return ''; s.b -= dt;
  if (s.last) { const L = people.filter(p => p.stage === 'in'); if (L.length && !s.quick) { if (s.b <= 0) { s.b = .45; walkOut(L[0]); } return ''; } if (out) return ''; if (s.fin) return ''; s.fin = true; const Q = typeof s.after === 'function' ? s.after(api.vars()) : s.after; api.scene(Q, () => { g.doorOpen = false; api.next(task); }); return ''; }
  if (s.ph === 'board') {
    const L = people.filter(p => p.stage === 'in' && (s.off || []).includes(p.id)); if (L.length) { if (s.b <= 0) { s.b = .6; walkOut(L[0]); } return ''; }
    if (s.queue.length && s.b <= 0) { s.b = .75; const q = s.queue.shift(); s.going++; api.getOn(q.w, () => { s.going--; if (on) walkIn(add(q.id)); }); } if (s.queue.length || s.going || walkers || out) return near || 'Пассажиры входят и рассаживаются…'; s.ph = 'hold'; idle = 0; if (s.police) sure = 34;
  }
  idle += dt; if (s.police && !S.police) { sure -= dt; if (sure <= 0 && (S.rechecked || idle > 75)) cops(s); return near || s.holdHint; }
  const ready = !s.hold || s.hold(S); if (!ready) missedAgain(s, dt); else if (idle > 24) { idle = 0; const Q = STORIES.control.nag; api.say([[K, Q[nagN++ % Q.length]]]); }
  return near || (ready ? `Все вошли. Дайте сигнал: ${key('F', 'Два звонка')}` : s.refuse && !s.refused ? `Дайте сигнал: ${key('F', 'Два звонка')}` : s.holdHint);
}
/* Кого-то пропустили, а найти нужно всех: снимаем с него галочку и просим пройти ещё раз */
function missedAgain(s, dt) { const L = people.filter(p => p.loose && p.stage === 'in'); if (!L.length || !C.hares || people.some(p => p.stage === 'in' && !p.done)) return; for (const p of L) { p.loose = false; p.done = false; p.asked = false; S.checked--; badge(p, true); } api.say([[C.galya ? A : K, STORIES.control.again]]); void dt; void s; }
function cops(s) {
  S.police = true; const p = people.find(q => q.id === 'seller'), w = bus().w / 2, d = doors()[0], mk = k => { const c = { g: 'm', col: '#1f2f52', leg: '#17213a', hair: '#2a2320' }; const g = show(c, false); const b = new Batch(); b.cyl(.17, .15, .06, 0, 1.2, -.01, '#1f2f52', 14); b.cyl(.151, .151, .02, 0, 1.17, -.01, '#a8322a', 14); b.box(.16, .02, .1, 0, 1.165, .15, '#0e0f10'); b.box(.35, .06, .25, 0, .62, 0, '#dfe6ea'); g.add(b.mesh(mat())); g.position.set(-w + .55 + k * .55, bus().g.floor, d.z - k * .5); g.rotation.y = Math.PI * .9; return g; }, L = [mk(0), mk(1)];
  api.scene(s.cops, () => { L.forEach(drop); if (p) { if (!p.done) finish(p, 'ok'); walkOut(p); } st().doorOpen = true; UI.toast('Серую куртку увёл наряд', 'good'); });
}

/* ---------- Ходьба и взгляд ---------- */
const again = p => p.id === 'seller' && task.steps[task.i].recheck && task.steps[task.i].ph === 'hold' && !S.rechecked;
function pick() {
  aim = null; let best = 9; if (inside) for (const p of people) { if (p.stage !== 'in' || p.done && !again(p)) continue; const dx = p.at.x - me.x, dz = p.at.z - me.z, d = Math.hypot(dx, dz), a = Math.abs(wrap(Math.atan2(dx, dz) - me.yaw)); if (d > 1.75 || a > 1.05 && d > .5) continue; const k = d * .5 + a; if (k < best) { best = k; aim = p; } }
  if (marker) { marker.visible = !!aim && !open; if (aim) { marker.position.set(aim.at.x, aim.at.y + (1.4 + (aim.stand ? UP : 0)) * (aim.sc || 1) + Math.sin(performance.now() / 220) * .02, aim.at.z); marker.rotation.y = performance.now() / 500; } } const b = $('ctlAsk'); if (b) { b.classList.toggle('need', !!aim); $('ctlBell').classList.toggle('need', ready()); }
}
const ready = () => { const s = task && task.steps[task.i]; return !!(s && !s.last && s.ph === 'hold' && (!s.hold || s.hold(S) || s.refuse && !s.refused)); };
function walk(dt, I) {
  if (!inside) return; const m = touch(); let f = I.up - I.down, s = 0; if (m) me.yaw = wrap(me.yaw + (I.left - I.right) * 1.9 * dt); else s = I.right - I.left; if (open) f = s = 0; const n = Math.min(1, Math.hypot(f, s)), v = (I.run ? 2.5 : 1.7) * n; if (n < .05) { me.bob = damp(me.bob, 0, 8, dt); return; }
  const a = me.yaw + Math.atan2(-s, f), z0 = backZ(), z1 = frontZ(); const x = me.x + Math.sin(a) * v * dt, z = clamp(me.z + Math.cos(a) * v * dt, z0, z1); if (galya && Math.hypot(x - galya.position.x, z - galya.position.z) < .42 && Math.hypot(x - galya.position.x, z - galya.position.z) < Math.hypot(me.x - galya.position.x, me.z - galya.position.z)) return; me.x = clamp(damp(x, X0, Math.abs(Math.cos(a)) * 1.2, dt), -.46, -.02); me.z = z; me.ph = (me.ph || 0) + v * dt * 5.2; me.bob = damp(me.bob, 1, 8, dt);
}
const posOf = who => { if (who === K) return { x: bus().driver.position.x, y: bus().driver.position.y + 1.05, z: bus().driver.position.z }; if (who === A && galya) return { x: galya.position.x, y: galya.position.y + 1.06 + UP, z: galya.position.z }; const p = people.find(q => q.who === who && q.stage === 'in'); return p ? { x: p.at.x, y: p.at.y + (1.06 + (p.stand ? UP : 0)) * (p.sc || 1), z: p.at.z } : null; };
const v1 = new T.Vector3(), v2 = new T.Vector3(), q1 = new T.Quaternion(), e1 = new T.Euler();
function camera(cam, dt) {
  if (!inside) return false; const O = GAME.orbit, b = bus(), d = $('scene'), D = d.open; if (O.yaw || O.pitch) { me.yaw = wrap(me.yaw + O.yaw); me.pitch = clamp(me.pitch + O.pitch * 1.2, -.9, .9); O.yaw = O.pitch = 0; faceT = null; }
  if (D) { const w = d.querySelector('.who'), n = w && w.textContent; if (n !== camera.last) { camera.last = n; faceT = posOf(n); } } else camera.last = null; const F = open ? { x: open.at.x, y: open.at.y + (1 + (open.stand ? UP : 0)) * (open.sc || 1), z: open.at.z } : D ? faceT : null, y0 = b.g.floor + 1.6 + Math.sin(me.ph || 0) * .018 * me.bob;
  if (F) { const dx = F.x - me.x, dz = F.z - me.z, a = Math.atan2(dx, dz), l = Math.max(.35, Math.hypot(dx, dz)); me.yaw = wrap(me.yaw + wrap(a - me.yaw) * (1 - Math.exp(-5 * dt))); me.pitch = damp(me.pitch, clamp((y0 - F.y) / l * .8 + (open ? .3 : 0), -.5, .95), 5, dt); }
  else if (back > 0) { back -= dt; me.pitch = damp(me.pitch, Math.min(me.pitch, .3), 5, dt); } // после билета поднимаем взгляд
  const fov = cam.aspect < 1 ? 80 : 68; if (cam.near !== .08 || cam.fov !== fov) { cam.near = .08; cam.fov = fov; cam.updateProjectionMatrix(); } b.body.updateWorldMatrix(true, false); v1.set(me.x, y0, me.z).applyMatrix4(b.body.matrixWorld); const c = Math.cos(me.pitch); v2.set(me.x + Math.sin(me.yaw) * c, y0 - Math.sin(me.pitch), me.z + Math.cos(me.yaw) * c).applyMatrix4(b.body.matrixWorld); cam.up.set(0, 1, 0); cam.position.copy(v1); cam.lookAt(v2); void q1; void e1;
  if (arm) { arm.visible = !D; arm.position.copy(cam.position); arm.quaternion.copy(cam.quaternion); arm.translateX(.2 * Math.min(1, cam.aspect)); arm.translateY(-.285 + Math.sin((me.ph || 0) * .5) * .006 * me.bob); arm.translateZ(-.36); } return true;
}
/* Кнопки игры: что можно контролёру. Возвращает true, если нажатие уже разобрано */
let quitAt = -1e9; const PASS = ['pause', 'full', 'sound', 'weather', 'help', 'radio'];
function act(k) {
  if (!on) return false; if (PASS.includes(k)) return false; if (GAME.paused) return true; if (k === 'doors') signal(); else if (k === 'walk') ask(); else if (k === 'camera') { view(!inside); UI.hint(inside ? 'Вы в салоне' : 'Вид снаружи. Чтобы ходить, вернитесь в салон', 1.6); } else if (k === 'left' || k === 'right') me.yaw = wrap(me.yaw + (k === 'left' ? .7 : -.7));
  else if (k === 'garage') { if (performance.now() - quitAt < 4000) { GAME.openGarage(); } else { quitAt = performance.now(); UI.hint('Нажмите ещё раз, чтобы закончить рейс и вернуться в депо', 3); } } else if (k !== 'run') UI.hint('За рулём дядя Коля', 1.2); return true;
}
const pedals = v => { for (const [k, a, c] of [['up', 'Газ', 'Вперёд'], ['down', 'Тормоз', 'Назад']]) { const n = document.querySelector(`.pedals [data-hold=${k}]`); if (n) n.textContent = v ? c : a; } };
function buttons() { if ($('ctlActs')) return; const n = el('div', 'ctla'); n.id = 'ctlActs'; const B = (id, t, k, f) => { const b = el('button', '', t + ' '); b.id = id; b.type = 'button'; b.append(el('kbd', '', k)); b.onclick = () => { SND.init(); f(); b.blur(); }; n.append(b); }; B('ctlAsk', 'Билет', 'Enter', ask); B('ctlBell', 'Два звонка', 'F', signal); document.querySelector('.controls').insertBefore(n, document.querySelector('.controls .pedals')); }
{ const v = $('view'), held = () => document.pointerLockElement === v; let q = null; const ray = new T.Raycaster(), m = new T.Vector2();
  v.addEventListener('pointerdown', e => { if (!on) return; q = [e.clientX, e.clientY, held()]; if (inside && e.pointerType === 'mouse' && e.isTrusted && !held() && v.requestPointerLock) { const p = v.requestPointerLock(); if (p && p.catch) p.catch(() => 0); } });
  v.addEventListener('pointerup', e => { if (!on || !q || !inside) return; const h = q[2], d = Math.hypot(e.clientX - q[0], e.clientY - q[1]); q = null; if (h) { ask(); return; } if (d > 8) return; m.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(m, GAME.core.cam); let best = null; for (const p of people) if (p.stage === 'in') { const L = ray.intersectObject(p.g3, true).filter(i => i.object.isMesh); if (L.length && (!best || L[0].distance < best.d)) best = { p, d: L[0].distance }; } if (!best || best.p.done && !again(best.p)) return; if (best.d > 2.6) { UI.hint('Подойдите ближе', 1.2); return; } aim = best.p; ask(); });
  addEventListener('mousemove', e => { if (!on || !held() || GAME.paused || open) return; const O = GAME.orbit; O.yaw -= clamp(e.movementX, -120, 120) * .0023; O.pitch += clamp(e.movementY, -120, 120) * .0019; });
  setInterval(() => { if (on && held() && (GAME.paused || UI.blocked())) document.exitPointerLock(); }, 150);
  const d = $('ticket'); d.addEventListener('close', () => { if (open) back = .9; open = null; }); d.addEventListener('keydown', e => { const n = /^(?:Digit|Numpad)([1-5])$/.exec(e.code); if (n) { const b = d.querySelectorAll('.tka button')[n[1] - 1]; if (b) { e.preventDefault(); b.click(); } } }); d.addEventListener('click', e => { if (e.target === d) d.close(); }); }

/* ---------- Дядя Коля за рулём ---------- */
const sig = (e, turn) => e.l < 3.9 ? CITY.light(e.b, e.axis, true) : turn < 0 && CITY.rightArrow(e) ? CITY.light(e.b, e.axis, 'r') : CITY.light(e.b, e.axis);
function pilot(I, dt) {
  const s = st(), b = bus(), P = GAME.path; let i = GAME.pathIdx; I.hand = 0; if (!go || s.door > .04 || !P || !P[i] || GAME.seq) { I.hand = 1; steer = damp(steer, 0, 2, dt); return; }
  const sn = Math.sin(s.h), cs = Math.cos(s.h), fx = s.x + sn * b.wb, fz = s.z + cs * b.wb, v = Math.max(0, s.v), N = P.length - 1, fo = b.g.fo; { let bd = 1e9, q = i; for (let k = Math.max(0, i - 2); k <= Math.min(N, i + 14); k++) { const d = Math.hypot(P[k].x - fx, P[k].z - fz); if (d < bd) { bd = d; q = k; } } i = q; }
  const D = (p, x, z) => Math.hypot(p.x - x, p.z - z), hd = k => { let q = clamp(k, 0, N), n = q; while (n < N && D(P[n], P[q].x, P[q].z) < 1.2) n++; while (q > 0 && D(P[n], P[q].x, P[q].z) < 1.2) q--; return Math.atan2(P[n].x - P[q].x, P[n].z - P[q].z); }, end = hd(N - 1), along = (P[N].x - fx) * Math.sin(end) + (P[N].z - fz) * Math.cos(end), left = i >= N - 1 ? along : P[i + 1].left + D(P[i + 1], fx, fz);
  /* Скорость: повороты, конец пути, светофор, машины и люди впереди */
  let vt = 11.3; const lim = (vc, d, a = 1.5) => { vt = Math.min(vt, Math.sqrt(vc * vc + 2 * a * Math.max(0, d))); }; let turn = 0, td = 99; for (let k = i, d = 0; k < N - 3 && d < 48; k++) { const a = wrap(hd(k + 3) - hd(k)), l = Math.max(2, D(P[k + 3], P[k].x, P[k].z)); if (Math.abs(a) > .12) lim(clamp(Math.sqrt(1.7 * l / Math.abs(a)), 3, 12), d - 1); if (Math.abs(a) > .3 && td > 90) { turn = Math.sign(a); td = d; } d += D(P[k + 1], P[k].x, P[k].z); }
  /* Руль: переднее колесо идёт по линии, у самого угла направо берём шире, если слева свободно: иначе задние колёса заедут на тротуар */
  const L = clamp(2.4 + v * .42, 3, 8); let j = i; while (j < N && (D(P[j], fx, fz) < L || (P[j].x - fx) * sn + (P[j].z - fz) * cs < 0 && j < i + 4)) j++; let tx = P[j].x, tz = P[j].z; if (j === N && D(P[N], fx, fz) < L) { tx = fx + Math.sin(end) * L + (P[N].x - fx - Math.sin(end) * along); tz = fz + Math.cos(end) * L + (P[N].z - fz - Math.cos(end) * along); }
  { const r = wrap(hd(Math.min(N - 1, i + 9)) - hd(i)), sharp = r < -.5 || turn < 0 && td < 9; let w = sharp && td < 9 ? 1.7 : r < -.08 ? .5 : 0; if (w > .5) for (const c of CITY.cars) { const p = c.g.position, dx = p.x - fx, dz = p.z - fz, al = dx * sn + dz * cs, la = dx * cs - dz * sn; if (c.ghost <= 0 && la > .8 && la < 5.2 && al < fo + 7 && al > -b.wb - 5 - Math.max(0, c.v - v) * 2) { w = .5; break; } } swing = damp(swing, w, w > swing ? 2.2 : 3.5, dt); if (swing > .03) { const h = hd(j); tx += Math.cos(h) * swing; tz -= Math.sin(h) * swing; } } steer = clamp(wrap(Math.atan2(tx - fx, tz - fz) - s.h), -.78, .78);
  lim(0, left - .15, 1.25); if (left < .35) { I.hand = 1; return; }
  const bx = fx + sn * fo, bz = fz + cs * fo, e = CITY.edgeAt(bx, bz, s.h), wait = x => { lim(0, x - .5, 2.4); };
  if (e && !e.pad && e.c > .8 && CITY.nbrs(...e.b).length > 2) { const to = e.L - CITY.SL - .3 - e.s, k = e.a + '|' + e.b; if (to > -1.5 && to < 60 && left > to + 4) {
    if (CITY.hasSig(e.b)) { const l = sig(e, td < e.L - e.s + fo + 3 ? turn : 0); if (l === 'g') yellow = ''; if (l === 'y' && yellow !== k + 'go') yellow = to > v * v / 6.4 + .4 || to > v * 1.5 ? k : k + 'go'; if (l === 'r' && to > -.8 || l === 'y' && yellow === k) wait(to); if (l === 'r' && yellow === k + 'go' && to < 0) yellow = ''; }
    else if (to < 34) { lim(4.2, to); if (juncKey !== k) { juncKey = k; junc = 0; } const n = CITY.node(...e.b), nx = n.x !== undefined ? n.x : n[0], nz = n.z !== undefined ? n.z : n[1]; let busy = false; for (const c of CITY.cars) { if (c.ghost > 0 || c.state === 'road' && c.a + '' === e.a + '') continue; const p = c.g.position, dx = nx - p.x, dz = nz - p.z, d = Math.hypot(dx, dz); if (d > 13 + c.v * 3.4 || Math.abs(p.y - s.y) > 3) continue; if (c.b + '' !== e.b + '' || c.state === 'road' && c.v < 1 && d > 14) continue; busy = true; break; } if (to < 14) junc += dt; if (busy && to > -.6 && junc < 16) wait(to); } } }
  const S0 = s.y; for (const c of CITY.cars) { if (c.ghost > 0) continue; const p = c.g.position, dd = Math.hypot(p.x - fx, p.z - fz); if (dd > 34 || Math.abs(p.y - S0) > 2.8 || (p.x - fx) * sn + (p.z - fz) * cs < -1) continue; const dir = Math.cos(c.h - s.h); let hit = null; for (let k = i, d = 0; k < N && d < 30; k++) { for (const q of c.L > 6 ? [-.35, 0, .35, .5 + c.v * .7 / c.L] : [-.2, .2, .4 + c.v * .7 / c.L]) if (D(P[k], p.x + Math.sin(c.h) * c.L * q, p.z + Math.cos(c.h) * c.L * q) < (dir > .5 ? 2.1 : 2.8)) { hit = d; break; } if (hit !== null) break; d += D(P[k + 1], P[k].x, P[k].z); } if (hit === null) continue; const gap = hit - fo - (dir > .5 ? c.L / 2 + .5 : 2.6); vt = Math.min(vt, Math.sqrt(2 * 2 * Math.max(0, gap)) + Math.max(0, c.v * dir) * .85); }
  /* Перестраиваемся влево, только когда соседняя полоса свободна */
  { const q = P[Math.min(N, i + 4)], sl = (q.x - fx) * cs - (q.z - fz) * sn; if (sl > .45 && e && e.c > .9 && e.l > 3.4 && td > 8 && stuck < 20) for (const c of CITY.cars) { const p = c.g.position, dx = p.x - fx, dz = p.z - fz, al = dx * sn + dz * cs, la = dx * cs - dz * sn; if (c.ghost <= 0 && Math.cos(c.h - s.h) > .7 && la > 1.2 && la < 5.5 && al < fo + 4 && al > -b.wb - 6 - Math.max(0, c.v - v) * 2) vt = Math.min(vt, Math.max(0, c.v - 3)); } }
  if (stuck < 14) for (const p of CITY.crowd) { if (!p.on) continue; const dd = Math.hypot(p.x - fx, p.z - fz); if (dd > 22 || (p.x - fx) * sn + (p.z - fz) * cs < 0) continue; for (let k = i, d = 0; k < N && d < 20; k++) { if (D(P[k], p.x, p.z) < 2.6) { lim(0, d - fo - 2.6, 2.4); break; } d += D(P[k + 1], P[k].x, P[k].z); } }
  { const X = XING.LIST && Math.abs(fz - XING.rail) < 34 && XING.LIST.find(q => Math.abs(fx - q.x) < 16); if (X && X.on) { const to = Math.abs(fz - XING.rail) - XING.STOP - fo - 1; if (to > 0 && (XING.rail - fz) * cs > 0) wait(to); } }
  if (v < vt - .25) I.up = clamp((vt - v) * .5, .25, .72); else if (v > vt + .3) I.down = clamp((v - vt) / 2.2, .12, 1); if (vt < .35 && v < .6) { I.up = 0; I.hand = 1; }
  const T0 = turn && td < 38 ? turn > 0 ? -1 : 1 : since < 3.2 ? -1 : left < 28 ? 1 : 0; if (T0 !== s.turn && !(s.turn && Math.abs(s.steer) > .12)) s.turn = T0;
}
/* Если автобус застрял, через полминуты расступаются машины, а через полторы минуты дядя Коля находит объезд */
function rescue(dt) { const s = st(); if (s.door > .04 || Math.abs(s.v) > .5) { stuck = Math.max(0, stuck - dt * 4); return; } stuck += dt; if (stuck > 30 && stuck < 30 + dt * 2) for (const c of CITY.cars) if (Math.hypot(c.g.position.x - s.x, c.g.position.z - s.z) < 18) c.ghost = Math.max(c.ghost || 0, 6); if (stuck > 75) { stuck = 0; GAME.spawn(CFG.STOPS[task.steps[task.i].at]); } }

/* ---------- Экран и итог ---------- */
function hud() {
  const s = task.steps[clamp(task.i, 0, task.steps.length - 1)], H = C.hares, n = H ? Math.min(S.found, H) : Math.min(S.checked, C.need), all = H || C.need, what = H ? C.what || 'Зайцы' : 'Проверено', drive = s.ph === 'drive';
  return { num: C.num, kind: `${s.kind}, ${Math.min(task.i + 1, task.steps.length)} из ${task.steps.length}`, name: (drive ? 'Едем: ' : 'Стоим: ') + CFG.STOPS[s.at].name, free: true, info: `${what}: ${n} из ${all}`, bar: what, v: n / all, n: n + '/' + all, noDoor: true };
}
/* Оценка: внимательность, вежливость, терпение. Вождение дяди Коли на неё не влияет */
function bars() { const q = S || { missed: 0, wrong: 0, early: 0 }; return [['Внимательность', clamp(100 - q.missed * 14, 20, 100)], ['Вежливость', clamp(100 - q.wrong * 20, 20, 100)], ['Терпение', clamp(100 - q.early * 8, 40, 100)]]; }
const rows = () => S ? [['Проверено билетов', S.checked], ['Нашли без билета', S.found], ['Простили', S.free], ['Пропустили', S.missed], ['Зря обвинили', S.wrong]] : [];
const TIPS = { 'Внимательность': 'Сверяйте дату и маршрут с верхней строкой.', 'Вежливость': 'Не штрафуйте тех, у кого билет в порядке.', 'Терпение': 'Давайте сигнал, когда все вошли и расселись.' };
window.CONTROL = { get on() { return on; }, get steer() { return steer; }, get inside() { return inside; }, begin, off, step, act, walk, camera, pilot, hud, bars, rows, TIPS, ask, signal, decide, get me() { return me; }, get people() { return people; }, get aim() { return aim; }, get open() { return open; }, get S() { return S; } };
})();
