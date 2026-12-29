/* Игра: рукоятка, физика, расписание, сигналы, двери, пассажиры, депо, камеры. */
(function () {
'use strict';
const low = s => s[0].toLowerCase() + s.slice(1); // названия станций внутри фразы остаются с большой буквы
const T = THREE, { clamp, lerp, damp, Batch, rng } = KIT, { TRAINS, LIVERIES, ERAS, STATIONS, SHIFTS, LINES } = CFG, KEY = 'elektrichka-evo-1', V = (x, y, z) => new T.Vector3(x, y, z);
const fresh = () => ({ money: 0, own: ['sr3'], view: 'sr3', liv: {}, livOwn: {}, custom: {}, doors: {}, shift: 'short', line: 'north', lines: [], night: false, dir: 1, free: false, learned: false, miss: {}, stat: { shifts: 0, fives: 0, pax: 0, m: 0, best: null } });
let save = fresh(); try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.own)) save = Object.assign(fresh(), s, { stat: Object.assign(fresh().stat, s.stat) }); } catch (e) { /* чистое начало */ } if (!TRAINS[save.view]) save.view = 'sr3'; if (!Array.isArray(save.lines)) save.lines = []; if (!save.doors || typeof save.doors !== 'object') save.doors = {};
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* без сохранения */ } };
const realOwned = id => save.own.includes(id), owned = id => save.free || realOwned(id), livOwned = (id, k) => k === TRAINS[id].liveries[0] || (save.livOwn[id] || []).includes(k);
/* Линия открыта, если она куплена или в депо стоит скоростной поезд, которому без неё негде ездить */
const home = t => t.home || null, lineOwned = id => save.free || !LINES[id].price || save.lines.includes(id) || save.own.some(k => TRAINS[k] && home(TRAINS[k]) === id);
function fitLine() { if (!LINES[save.line]) save.line = 'north'; if (!CFG.runs(save.line, save.view)) save.line = home(TRAINS[save.view]) || 'north'; }
function setLine(id) { if (!LINES[id] || !CFG.runs(id, save.view)) return; if (!lineOwned(id)) { if (save.money < LINES[id].price) return; save.money -= LINES[id].price; save.lines.push(id); SND.coin(); UI.toast(`Открыта линия «${LINES[id].name}»`, 'good'); } save.line = id; store(); UI.depot(); }
const customLivery = c => ({ name: 'Своя', body: c.body, roof: c.roof, front: c.body, bands: [[1.5, 1.95, c.stripe], [3.1, 3.16, c.stripe]] }), livOf = id => save.liv[id] === 'custom' && save.custom[id] ? customLivery(save.custom[id]) : save.liv[id] || TRAINS[id].liveries[0];

let ren, scene, cam, train, hall, mode = 'depot', trip = null, paused = false, camMode = 0, traffic = [], pool = [], tow = null, elk = null, beam;
const orb = { yaw: -.62, pitch: .13, r: 21 }, look = { yaw: 0, pitch: 0 }, door = { L: 0, R: 0, open: null, tabs: false };
function setTrain(id, liv, cars) { if (train) { scene.remove(train.root); train.dispose(); } train = TRAIN.build(id, liv, Object.assign({ plug: doorKind(id) === 'plug' }, cars ? { cars } : {})); scene.add(train.root); door.L = door.R = 0; door.open = null; SND.setKind(train.spec.sound); }

const doorKind = id => TRAINS[id] && TRAINS[id].doorKinds && save.doors[id] === 'plug' ? 'plug' : 'slide';

/* ---------- Депо ---------- */
const HALL = { x: 0, z: -6000 };
function buildHall(era) {
  if (hall) { scene.remove(hall); KIT.dispose(hall); } const b = new Batch(), g = new Batch(), wall = { e57: '#a8694c', e75: '#c3c7bd', e94: '#a3a79c', e08: '#d5d9db', e24: '#46525d' }[era], tr = { e57: '#6b4a36', e75: '#3f7080', e94: '#6d5a4a', e08: '#b5342b', e24: '#f0812a' }[era];
  b.box(46, .3, 150, 4, -.16, -50, { e57: '#6f665a', e24: '#59626a' }[era] || '#85867f'); for (const x of [0, 11]) { for (const k of [-.76, .76]) b.box(.07, .06, 150, x + k, .02, -50, '#cfd6da'); b.box(1.1, .02, 150, x, .0, -50, '#3a3d3e'); for (const k of [-1.75, 1.75]) b.box(.12, .02, 150, x + k, .01, -50, '#e9b61c'); }
  b.box(.4, 10, 150, 19, 5, -50, wall); b.box(.4, 10, 150, -19, 5, -50, wall); b.box(38, 10, .4, 0, 5, -120, wall); for (const x of [-13.2, 5.5, 16.6]) b.box(x === 5.5 ? 3.4 : x < 0 ? 11.6 : 4.8, 10, .5, x, 5, 24, wall); b.box(38, 3, .5, 0, 8.6, 24, wall); b.box(38.4, .4, 150, 0, 10.2, -50, '#4a5054');
  for (let z = 18; z > -118; z -= 12) { for (const x of [-18.6, 6, 18.6]) b.box(.5, 10, .5, x, 5, z, tr); b.box(37, .5, .35, 0, 9.4, z, tr); for (const x of [-8, 11]) g.box(5, .12, .5, x, 8.9, z + 5, era === 'e57' ? '#ffd9a0' : '#fff6e2'); for (const x of [18.75, -18.75]) g.box(.06, 4, 8, x, 5.6, z - 6, ERAS[era].sky[1]); }
  const r = rng(5); for (let i = 0; i < 9; i++) { b.box(1.4, 1 + r(), 2, 16.6, .7, 14 - i * 9, ['#5a7a8a', '#8a5a3a', '#6b7a5a'][i % 3]); } b.box(1.2, 1, 3, 4.2, .5, 6, '#4a5a64'); b.box(1.3, .08, 3.1, 4.2, 1.04, 6, '#9a7a4a');
  hall = new T.Group(); const m = b.mesh(new T.MeshLambertMaterial({ vertexColors: true }), false, true); hall.add(m, g.mesh(new T.MeshBasicMaterial({ vertexColors: true })));
  const ground = new T.Mesh(new T.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: ERAS[era].grass[0] })); ground.position.y = -.4; hall.add(ground); hall.position.set(HALL.x, 0, HALL.z); scene.add(hall);
}
function showDepot(liv) {
  fitLine(); const id = save.view, t = TRAINS[id], era = t.era; mode = 'depot'; trip = null; paused = false; UI.modal(''); UI.setMode('depot'); UI.setEra(era); UI.lesson(); UI.hint(''); WORLD.clearCrowd(); clearTraffic();
  if (WORLD.era !== era) WORLD.build(era, WORLD.dir || 1, false, save.line); buildHall(era); setTrain(id, liv || livOf(id), 3); train.cars.forEach((c, i) => { c.group.position.set(HALL.x, 0, HALL.z - c.off + train.cars[0].off); c.group.rotation.y = c.flip ? Math.PI : 0; }); train.setLoad(0); train.setBoard('В депо'); train.setLights(true); beam.visible = false; filter(); UI.depot();
}
function filter() { ren.domElement.style.filter = CFG.eraOf(trip ? trip.era : train.spec.era, trip && trip.night).filter; }
function cheat(n) { if (![5000, 25000, 100000].includes(n)) return; save.money += n; store(); SND.coin(); UI.modal(''); UI.depot(); UI.toast('+' + UI.rub(n), 'good'); }
function buy() { const t = TRAINS[save.view]; if (save.money < t.price || realOwned(t.id)) return; save.money -= t.price; save.own.push(t.id); store(); SND.coin(); UI.depot(); }
function setLivery(k) { const id = save.view, buyIt = k !== 'custom' && !livOwned(id, k); if (!owned(id)) { showDepot(LIVERIES[k]); return; } if (buyIt) { if (save.money < CFG.LIVERY_PRICE && !save.free) { showDepot(LIVERIES[k]); UI.modal(`<h2>Это примерка</h2><p>Окраска стоит ${UI.rub(CFG.LIVERY_PRICE)}. Закройте смену, и денег хватит.</p><div class="row"><button data-act="resume">Понятно</button></div>`); return; } if (!save.free) save.money -= CFG.LIVERY_PRICE; (save.livOwn[id] = save.livOwn[id] || []).push(k); SND.coin(); } save.liv[id] = k; store(); showDepot(); }
function repaint(c) { const id = save.view; if (!owned(id) || save.money < CFG.REPAINT_PRICE) return; save.money -= CFG.REPAINT_PRICE; save.custom[id] = c; save.liv[id] = 'custom'; store(); SND.coin(); showDepot(); }
/* Двери: 'slide' уходят в стену, 'plug' выходят наружу и едут вдоль борта. Выбор есть у поездов с doorKinds. После выбора двери в депо сразу видно в движении */
function setDoorKind(k) { const id = save.view; if (!TRAINS[id].doorKinds || !['slide', 'plug'].includes(k) || !owned(id)) return; save.doors[id] = k; store(); const c = save.liv[id] === 'custom' && save.custom[id]; setTrainKeep(c ? customLivery(c) : livOf(id)); door.tabs = true; SND.door(); UI.depot(); }
function preview(c) { setTrainKeep(customLivery(c)); }
function setTrainKeep(l) { setTrain(save.view, l, 3); train.cars.forEach((c, i) => { c.group.position.set(HALL.x, 0, HALL.z - c.off + train.cars[0].off); c.group.rotation.y = c.flip ? Math.PI : 0; }); train.setLoad(0); train.setBoard('В депо'); train.setLights(true); train.setCabin(camMode === 0 && depotCab); }
let depotCab = false;

/* ---------- Смена ---------- */
/* Идеальный график скорости: разгон, ограничения, торможение. По нему считается расписание. */
function profile(t0, t1, spec, len, k = 1) {
  const D = 5, n = Math.max(2, Math.ceil((t1 - t0) / D)), v = [], ap = t1 - CFG.PLAT - 224; for (let i = 0; i <= n; i++) { const t = t0 + i * D; let m = Math.min(spec.vmax, limNose(t, len)); if (t > ap) m = Math.min(m, 60); v.push(m / 3.6 * .93); }
  v[0] = Math.min(v[0], 1); v[n] = .5; for (let i = 1; i <= n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * D * spec.acc * .8 * Math.min(1, ((spec.vp || 9.5) - .5) / Math.max(1, v[i - 1])))); for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * D * spec.brake * .55 * k)); let s = 0; const cum = [0]; for (let i = 0; i < n; i++) cum.push(s += D * 2 / (v[i] + v[i + 1])); return { v, D, t0, cum, time: s };
}
const limNose = (t, len) => { let m = 999; for (let q = t - len; q <= t; q += 10) m = Math.min(m, WORLD.limitAt(Math.max(1, q))); return Math.min(m, WORLD.limitAt(Math.max(1, t))); };
function start(learn, mid) {
  const m = mid ? CFG.MISSIONS[mid] : null, line = m ? m.line || 'north' : learn ? 'north' : save.line, cargo = !!(m && m.loco), id = cargo ? 'vl10' : m ? m.train : learn && TRAINS[save.view].aero ? 'sr3' : save.view, spec = Object.assign({}, cargo ? CFG.LOCOS.vl10 : TRAINS[id]), dir = learn ? 1 : m ? m.dir || 1 : save.dir, era = m && m.era || spec.era, night = m ? !!m.night : !learn && !!save.night, E = CFG.eraOf(era, night); mode = 'drive'; depotCab = false; if (hall) { scene.remove(hall); KIT.dispose(hall); hall = null; } if (m && m.ice) { spec.brake *= m.ice; spec.acc *= .75; } CFG.useLine(line); if (m && m.works) CFG.LIMITS = m.works.concat(CFG.LIMITS); if (m && m.works || patched) WORLD.stale(); patched = !!(m && m.works); WORLD.build(era, dir, night, line); WORLD.clearCrowd(); clearTraffic(); if (cargo) { setTrain(id, CFG.LOCOS.vl10.byEra[era]); if (!m.tow) STOCK.attach(train, consist(m)); } else setTrain(id, m ? m.livery || spec.liveries[0] : livOf(id)); SND.setVoice(era === 'e57' || era === 'e75' ? 'old' : 'new'); SND.hush();
  const order = STATIONS.slice(); if (dir < 0) order.reverse(); const picks = m ? m.stops.map(i => i === 'field' ? CFG.FIELD : order[i]) : !learn && LINES[line].express && save.shift === 'short' ? [order[0], order[order.length - 1]] : order.slice(0, learn ? 3 : SHIFTS[save.shift].n), n = picks.length, list = picks.map(st => { const c = dir > 0 ? st.s : CFG.LEN - st.s; return { st, c, stop: c + CFG.PLAT / 2 - 6, side: st.island ? 'L' : 'R', err: null, late: 0, state: '' }; });
  let clock = 26; list[0].dep = clock; for (let i = 1; i < n; i++) { const pr = list[i].prof = profile(list[i - 1].stop, list[i].stop, spec, train.len); clock += pr.time * 1.1 + 9; list[i].arr = clock; clock += 26; list[i].dep = clock; }
  if (m && m.late) for (const q of list) { if (q.arr) q.arr -= m.late; q.dep -= m.late; } if (m && m.tow) for (const q of list.slice(1)) { q.arr += 75; q.dep += 75; }
  trip = { mid, m, cargo, era, jam: null, jams: {}, need: null, said: 0, miss: 0, horns: 0, hornAt: -1, skip: order.filter(st => m && m.horn && !picks.includes(st) && order.indexOf(st) < order.indexOf(picks[n - 1])).map(st => ({ c: dir > 0 ? st.s : CFG.LEN - st.s, ok: false })), id, spec, dir, night, E, k: spec.pay * (night ? CFG.NIGHT_PAY : 1), dim: 0, learn: !!learn, list, i: 0, phase: 'stop', t: list[0].stop, v: 0, h: 0, eff: 0, time: 0, served: false, opened: false, onboard: 0, carried: 0, pay: 0, safe: 100, soft: 100, over: 0, eb: false, cap: null, exits: [], wait: [], jobs: [], step: 0, red: null, redT: 0, near: false, dist: 0, log: [], fines: 0, spawned: -1, onc: 12, end: 0 };
  const S = WORLD.sigs; for (const q of S) { q.exit = order.findIndex(st => Math.abs((dir > 0 ? st.s : CFG.LEN - st.s) + CFG.PLAT / 2 + 6 - q.t) < 1); q.open = q.exit < 0 || !picks.includes(order[q.exit]); q.hold = false; }
  trip.line = LINES[line]; trip.k *= trip.line.pay * (trip.line.express && n === 2 ? trip.line.express : 1);
  if (!learn && !m && Math.random() < .7) { const c = S.filter(q => q.exit < 0 && q.t > list[1].stop && q.t < list[n - 1].c); if (c.length) { trip.red = c[Math.floor(Math.random() * c.length)]; trip.red.hold = true; } }
  if (m && m.reds) { const c = S.filter(q => q.exit < 0 && q.t > list[0].stop + 900 && q.t < list[n - 1].c - 600), a = c[Math.floor(c.length * .25)], b = c[Math.floor(c.length * .75)]; trip.reds = [a, b].filter((q, i, A) => q && A.indexOf(q) === i); for (const q of trip.reds) q.hold = true; trip.red = trip.reds.shift(); for (const q of list.slice(1)) { q.arr += 80; q.dep += 80; } }
  if (m) taskProps();
  spawnCrowd(0); train.setBoard(list[n - 1].st.name); train.setLoad(0); train.setSalon(!night, E.night); lights(E.night || era === 'e08' || era === 'e94'); UI.setMode('drive'); UI.setEra(era); UI.strip(list, list[0].stop, list[n - 1].stop); filter(); camMode = 0; look.yaw = look.pitch = 0; setCam(); signals(); WORLD.fill(WORLD.toS(trip.t)); WORLD.place(train, trip.t); UI.modal('');
  if (cargo) { trip.opened = true; trip.outT = 5; } else SND.say('to' + sid(list[n - 1].st)); initTraffic();
  if (m) { UI.toast(`${m.name}. Цель: ${low(m.goal)}`); if (m.tow) { const c = STOCK.attach(null, consist(m)); scene.add(c.root); tow = { tr: c, tail: m.tow }; WORLD.place(c, m.tow + c.len, dir); } if (m.elk) nextElk(); }
}
const sid = st => st.v, consist = m => m.wagons[0] === 'mix' ? STOCK.mix(m.wagons[1], 77) : Array.from({ length: m.wagons[1] }, (_, i) => [m.wagons[0], i % 2]);
/* Миссия открыта, когда её поезд куплен. Пройденные раньше остаются открытыми */
const needOf = m => m.loco ? CFG.LOCOS.vl10 : TRAINS[m.train], missOpen = id => { const m = CFG.MISSIONS[id]; return save.free || !!save.miss[id] || realOwned(needOf(m).id); };
function buyLoco() { const t = CFG.LOCOS.vl10; if (save.money < t.price || realOwned(t.id)) return; save.money -= t.price; save.own.push(t.id); store(); SND.coin(); UI.modal(''); UI.depot(); UI.toast('Локомотив куплен, обе миссии открыты', 'good'); }
function mission(id) { const m = CFG.MISSIONS[id]; if (!m) return; if (!missOpen(id)) { const t = needOf(m), lack = t.price - save.money; if (!m.loco) { UI.tab('train'); save.view = t.id; store(); showDepot(); UI.toast(`Для миссии «${m.name.replace(/[«»]/g, '')}» нужен ${t.name}. Сначала купите его`); return; } UI.modal(`<h2>Нужен грузовой локомотив</h2><p>Он открывает обе грузовые миссии: «Состав угля» и «Сцепка». Цена ${UI.rub(t.price)}.${lack > 0 ? ` Не хватает ${UI.rub(lack)}.` : ''}</p><div class="row">${lack > 0 ? '' : '<button data-act="loco">Купить локомотив</button>'}<button data-act="resume">${lack > 0 ? 'Понятно' : 'Не сейчас'}</button></div>`); return; } const era = m.era || TRAINS[m.train].era, last = save.era; save.era = era; store(); UI.modal(''); if (last !== era) UI.splash(last, era, () => start(false, id)); else start(false, id); }

/* ---------- Движение по соседнему пути ----------
   p — место головы поезда в метрах по ходу игрока; встречные едут к уменьшению p. */
const EMU = { e57: ['sr3'], e75: ['er2', 'sr3'], e94: ['er2t', 'er2'], e08: ['ed4m', 'er2t'], e24: ['ivolga', 'es2g', 'ep2d'] };
function clearTraffic() { if (props) { scene.remove(props); KIT.dispose(props); props = null; } for (const x of pool) { scene.remove(x.tr.root); x.tr.dispose(); } pool = []; traffic = []; if (tow) { scene.remove(tow.tr.root); tow.tr.dispose(); tow = null; } if (elk) { scene.remove(elk.g); KIT.dispose(elk.g); elk = null; } SND.pass(0); }
function initTraffic() {
  const q = trip, night = !!q.E.night, opt = { lite: true, night }, add = (kind, tr) => { tr.setSalon(true, night); tr.setLights(true); tr.root.visible = false; scene.add(tr.root); const x = { kind, tr, busy: false }; pool.push(x); return x; };
  (q.line.fast ? [q.era === 'e94' ? 'er200' : 'sapsan', q.era === 'e24' ? 'es2g' : 'er200'] : q.line.aero ? q.era === 'e24' ? ['esh2', 'esh2'] : ['ed4mkm', 'ed4ma'] : EMU[q.era]).slice(0, 2).forEach((id, i) => { const lv = TRAINS[id].liveries, tr = TRAIN.build(id, lv[(i + 1 + Math.floor(Math.random() * lv.length)) % lv.length], { lite: true, cars: q.m && q.m.stops.includes('field') ? 6 : Math.min(4, TRAINS[id].cars) }); tr.setBoard(STATIONS[q.dir > 0 ? 0 : STATIONS.length - 1].name); add('emu', tr); });
  if (q.m && q.m.stops.includes('field')) { const x = pool[0], S = CFG.FIELD.s, p = q.dir > 0 ? S : CFG.LEN - S; x.busy = true; x.tr.root.visible = true; traffic.push(Object.assign(x, { p: p - 25, v: 0, dead: true })); WORLD.place(x.tr, CFG.LEN - x.p, -q.dir); x.tr.setLights(false); return; }
  add('cargo', STOCK.freight(q.era, 14, opt)); add('cargo', STOCK.freight(q.era, 11, opt)); add('pass', STOCK.express(q.era, 7, opt));
  const c = q.list[0].c; if (!q.cargo) launch(pool[0], c - CFG.PLAT / 2 + 6, 9); launch(pool[2], q.t + 620);
}
function launch(x, p, hold = 0) { x.busy = true; x.p = p; x.hold = hold; x.v = hold ? 0 : x.kind === 'pass' ? 22 : x.kind === 'emu' ? 18 : 15; x.max = x.kind === 'pass' ? 24 : x.kind === 'emu' ? 20 : 16.5; x.met = false; if (trip.line.fast && x.kind === 'emu' && !hold) { x.v = x.max = 45; } x.stops = x.kind === 'emu' && !trip.line.fast ? STATIONS.map(s => (trip.dir > 0 ? s.s : CFG.LEN - s.s) - CFG.PLAT / 2 + 6).filter(s => s < p - 1).sort((a, b) => b - a) : []; x.tr.root.visible = true; if (x.kind !== 'emu') x.tr.setLights(true); traffic.push(x); WORLD.place(x.tr, CFG.LEN - p, -trip.dir); }
function runTraffic(dt) {
  const q = trip; let loud = 0; if (!(q.m && q.m.stops.includes('field'))) { q.onc -= dt; if (q.onc <= 0) { const p = q.t + 1130, tail = traffic.reduce((a, x) => Math.max(a, x.p + x.tr.len), -1e9), free = pool.filter(x => !x.busy); if (free.length && tail < p - 160 && p < CFG.LEN + 250) { launch(free[Math.floor(Math.random() * free.length)], p); q.onc = 14 + Math.random() * 22; } else q.onc = 3; } }
  traffic.forEach((x, i) => { if (!x.dead) { let want = x.max; const s = x.stops[0]; if (x.hold > 0) { x.hold -= dt; want = 0; } else if (s !== undefined) { const d = x.p - s; want = Math.min(want, Math.sqrt(1.3 * Math.max(0, d)) + .15); if (d < .4) { x.stops.shift(); x.hold = 13; } } for (const y of traffic) if (y !== x && y.p < x.p) want = Math.min(want, Math.sqrt(1.1 * Math.max(0, x.p - y.p - y.tr.len - 40))); x.v += clamp(want - x.v, -1.1 * dt, .45 * dt); x.v = Math.max(0, x.v); x.p -= x.v * dt; WORLD.place(x.tr, CFG.LEN - x.p, -q.dir); if (!x.met && x.p - q.t < 260 && x.p > q.t) { x.met = true; if (x.v > 8) SND.whistle(); } }
    if (x.p < q.t + 25 && x.p + x.tr.len > q.t - 15) loud = Math.max(loud, clamp((x.v + q.v) / 45, 0, 1) * (x.kind === 'cargo' ? .3 : .2) * (x.v > .5 || q.v > 3 ? 1 : 0)); });
  traffic = traffic.filter(x => { if (x.dead || x.p + x.tr.len > q.t - 420) return true; x.busy = false; x.tr.root.visible = false; return false; }); SND.pass(loud);
}

/* ---------- Лось ---------- */
function nextElk() { const t = trip.m.elk[trip.elkN = (trip.elkN === undefined ? 0 : trip.elkN + 1)]; if (!t) return; const b = new Batch(), c = '#6b4c34', d = '#5a3f2b'; b.box(.62, .8, 1.7, 0, 1.75, 0, c); b.box(.5, .75, .55, 0, 2.1, .95, d); b.box(.32, .36, .75, 0, 2.35, 1.45, c); for (const x of [-.2, .2]) for (const z of [-.65, .65]) b.box(.14, 1.4, .16, x, .7, z, '#8a7560'); for (const s of [1, -1]) { b.box(.7, .06, .3, s * .5, 2.72, 1.2, '#c9b28a'); for (const k of [0, 1, 2]) b.box(.06, .34, .06, s * (.35 + k * .24), 2.9, 1.2, '#c9b28a'); } const g = new T.Group(); g.add(b.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true)); g.scale.setScalar(1.05); scene.add(g); elk = { g, t, u: 0, run: 0, scare: 0, told: false, close: 1e9 }; }
function runElk(dt) {
  if (!elk) return; const q = trip, d = elk.t - q.t; if (d < 650 && !elk.told) { elk.told = true; UI.toast('Впереди на путях лось! Тормозите и дайте гудок', 'bad'); SND.bad(); }
  if (!elk.run && d < 420 && elk.scare > 0) { elk.scare -= dt; if (elk.scare <= 0) { elk.run = 1; elk.close = d; UI.toast('Лось уходит в лес', 'good'); } } if (!elk.run && d < 15) { elk.run = 1.8; elk.close = Math.max(0, d); q.safe -= 30; emergency('Лось отпрыгнул в последний момент'); } if (elk.run) elk.u += 4.4 * elk.run * dt;
  const S = WORLD.toS(elk.t), w = WORLD.pt(S, WORLD.trackU(S) + q.dir * elk.u); elk.g.position.set(w.x, elk.u > 3 ? -.7 : Math.sin(elk.u * 5) * .06, w.z); elk.g.rotation.y = w.h + (q.dir > 0 ? 0 : Math.PI) - Math.PI / 2 * 1; if (elk.u > 45) { q.elks = (q.elks || []).concat(elk.close); scene.remove(elk.g); KIT.dispose(elk.g); elk = null; nextElk(); }
}

/* ---------- Сцепка ---------- */
function runTow() {
  if (!tow) return; const q = trip, d = tow.tail - q.t; if (d > .15) return; const k = q.v * 3.6; q.hit = k; q.v = 0; q.h = 0; q.eff = 0; SND.thud(.6); if (k > 5.4) { q.safe -= 25; UI.toast(`Жёсткая сцепка: ${Math.round(k)} км/ч`, 'bad'); if (k > 12) q.fines += 500; } else UI.toast('Мягкая сцепка, состав прицеплен', 'good');
  const front = tow.tail + tow.tr.len; scene.remove(tow.tr.root); tow.tr.dispose(); tow = null; STOCK.attach(train, consist(q.m)); q.t = front + 34; q.towed = true; UI.toast('Локомотив переставили в голову состава. Везите вагоны на Дачную'); signals(); shotAt = null;
}

/* ---------- Объявления с кнопок ---------- */
function announce(n) {
  const q = trip; if (!q || q.cargo) return; if (SND.talking && q.time - q.said < 2.5) return; q.said = q.time; SND.say({ 1: 'seat', 2: 'away', 3: 'jam', 4: 'bags' }[n] + (Math.random() < .5 ? 1 : 2), true);
  if ((n === 2 || n === 3) && q.jam && q.jam.free > 1e8) { q.jam.free = q.time + (n === 3 ? 2.6 : 4); UI.toast('Пассажиры освобождают двери', 'good'); if (q.jam.p) { q.jam.p.to = q.jam.to; q.jam.p.end = true; } }
  if (n === 1 && q.need) { q.need = null; q.soft = Math.min(100, q.soft + 3); q.pay += 60; q.gave = (q.gave || 0) + 1; UI.toast('Пожилому пассажиру уступили место, +60 ₽', 'good'); }
  if (n === 4 && q.m && q.m.bags) { const s = q.list[q.i]; if (q.i && door.open && !s.bag) { s.bag = true; UI.toast('Чемоданы забрали', 'good'); SND.coin(); if (q.phase === 'end') q.end = Math.min(q.end, 3); } return; }
  if (n === 4 && q.i === q.list.length - 1 && !q.bags) { q.bags = true; q.pay += 60; UI.toast('Никто ничего не забыл, +60 ₽', 'good'); }
}
function go(learn) { const era = TRAINS[save.view].era, last = save.era; save.era = era; store(); if (last !== era) UI.splash(last, era, () => start(learn)); else start(learn); }
let lightsOn = false; function lights(v) { lightsOn = !!v; train.setLights(lightsOn); beam.visible = lightsOn && mode === 'drive' && !!(trip && trip.E.night); }
function salon(v) { train.setSalon(v, !!(trip && trip.E.night)); }

/* Пассажиры. Край своей платформы и её глубина зависят от вида станции */
const edge = q => { if (q.st.field) return { u: -trip.dir * 2.1, k: trip.dir * .1 }; const g = WORLD.gap(q.st.s), p = q.st.island ? -1 : 1; return { u: trip.dir * (g + p * 1.85), k: p * trip.dir }; };
function spawnCrowd(i) { if (trip.spawned >= i || trip.cargo) return; trip.spawned = i; const q = trip.list[i]; if (i === trip.list.length - 1) return; const e = edge(q), deep = q.st.island ? 3 : 3.8; for (let k = 0; k < Math.round(q.st.pax * (trip.m && trip.m.pax || 1)); k++) trip.wait.push(WORLD.person({ S: q.st.s + (Math.random() - .5) * 112, u: e.u + e.k * (1.3 + Math.random() * (deep - 1.3)), h: e.k * Math.PI / 2 + (Math.random() - .5), st: i })); }
function openDoors(side) {
  if (!trip || trip.cargo) return; if (door.open) return; const q = trip.list[trip.i]; if (trip.v > .05) { UI.toast('Двери открываются только после полной остановки', 'bad'); SND.bad(); return; }
  if (!q || trip.phase === 'end') return; const err = q.stop - trip.t; if (err < -12 || err > CFG.PLAT - train.len - 2) { UI.toast(err > 0 ? 'Поезд не доехал: хвост ещё не у платформы' : 'Здесь нет платформы', 'bad'); SND.bad(); return; }
  if (side !== q.side) { trip.safe -= 10; UI.toast(`Платформа ${q.side === 'L' ? 'слева' : 'справа'}! Двери с другой стороны открывать нельзя`, 'bad'); SND.bad(); return; }
  door.open = side; SND.door(); if (trip.phase === 'run') arrive(q, Math.abs(err)); if (!trip.opened) { trip.opened = true; board(q); }
}
function arrive(q, err) {
  trip.phase = 'stop'; q.err = err; q.late = trip.time - q.arr; q.state = 'ok'; if (trip.soft > 0 && trip.jerk) { trip.soft -= 8; UI.toast('Резковато: пассажиры покачнулись', 'bad'); }
  const acc = clamp(1 - Math.max(0, err - .8) / 11, 0, 1), pay = Math.round(CFG.PAY_STOP * trip.k * (.55 + .45 * acc) / 10) * 10; q.acc = acc; trip.pay += pay; if (save.stat.best === null || err < save.stat.best) save.stat.best = err; SND.coin(); UI.toast(`${err < 1 ? 'Точно у знака!' : `До знака ${err.toFixed(1).replace('.', ',')} м.`} +${UI.rub(pay)}`, acc > .6 ? 'good' : '');
}
function board(q) {
  const last = trip.i === trip.list.length - 1, out = trip.i === 0 ? 0 : last ? trip.onboard : Math.min(trip.onboard, Math.round(trip.onboard * (.25 + Math.random() * .25))), e = edge(q), ds = train.doorOffsets.map(o => WORLD.toS(trip.t - o)), inU = WORLD.trackU(q.st.s); let when = trip.time + 1.3;
  const show = Math.min(out, 60); for (let k = 0; k < show; k++) { const S = ds[k % ds.length]; trip.jobs.push({ at: when + Math.floor(k / ds.length) * .75, f() { WORLD.person({ S, u: inU, to: { S, u: e.u + e.k * 1.2 }, path: [{ S: S + (Math.random() - .5) * 26, u: e.u + e.k * (2 + Math.random()) }, { S: q.st.s + (Math.random() < .5 ? -1 : 1) * 70, u: e.u + e.k * 2.6 }], end: true }); } }); } trip.onboard -= out; trip.carried += out; save.stat.pax += out; when += Math.ceil(show / ds.length) * .75 + (show ? .8 : 0); trip.outT = when;
  const cnt = {}; for (const p of trip.wait.filter(p => p.st === trip.i)) { let b = 0; ds.forEach((S, k) => { if (Math.abs(S - p.S) < Math.abs(ds[b] - p.S)) b = k; }); cnt[b] = (cnt[b] || 0) + 1; const S = ds[b], w = p; w.go = true; trip.jobs.push({ at: when + (cnt[b] - 1) * .7, f() { if (!door.open) return; w.sp = 2.3; w.path = [{ S, u: inU }]; w.to = { S, u: e.u + e.k * .6 }; w.end = true; w.done = () => { trip.wait.splice(trip.wait.indexOf(w), 1); trip.onboard++; train.setLoad(trip.onboard / 70); }; } }); }
  train.setLoad(trip.onboard / 70);
}
const waiting = () => trip.wait.filter(p => p.st === trip.i).length;
function closeDoors() {
  if (!trip || !door.open) return; const q = trip.list[trip.i]; if (trip.phase === 'end') return; const nx = trip.list[trip.i + 1];
  if (trip.jam) { if (trip.time < trip.jam.free) { UI.toast(trip.jam.free > 1e8 ? 'Двери держат. Сделайте объявление: 2 или 3' : 'Подождите, двери освобождают', 'bad'); SND.bad(); return; } trip.jam = null; }
  else if (nx && !trip.learn && !q.st.field && !trip.jams[trip.i] && !waiting() && trip.time >= trip.outT && ((trip.m && trip.m.jam) || Math.random() < .22)) { trip.jams[trip.i] = true; const S = WORLD.toS(trip.t - train.doorOffsets[1]), u = WORLD.trackU(q.st.s), e = edge(q); trip.jam = { free: 1e9, t: trip.time, to: { S, u }, p: WORLD.person({ S, u: u + (e.u - u) * .82, h: e.k * Math.PI / 2, y: 1.2 }) }; SND.door(); SND.bad(); UI.toast('Двери не закрываются: в проёме стоят люди', 'bad'); return; }
  door.open = null; SND.door(); if (nx) SND.say(q.st.field ? 'field2' : nx.st.field ? 'field1' : (trip.m && trip.m.horn ? 'hop' : 'next') + sid(nx.st), true); const left = waiting(); trip.miss += left; trip.jobs = [];
  if (left) { trip.soft -= Math.min(20, left * 2); UI.toast(`Не успели сесть: ${left}`, 'bad'); for (const p of trip.wait) if (p.st === trip.i) { p.to = null; p.st = -1; } }
  depart(q); if (nx && !trip.learn && trip.onboard > 8 && ((trip.m && trip.m.care) || Math.random() < .35)) { trip.need = trip.time + 40; UI.toast('Вошёл пожилой пассажир, а места заняты. Объявление: 1'); }
}
function depart(q) {
  const s = WORLD.sigs.find(x => x.exit >= 0 && Math.abs(x.t - q.c - CFG.PLAT / 2 - 6) < 1); if (s) s.open = true; const early = q.dep - trip.time; if (early > 0) for (const x of trip.list) if (x.arr > trip.time) { x.arr -= early; x.dep -= early; } // ушли раньше — график сдвигается, запас не копится
  trip.i++; trip.phase = 'run'; trip.opened = false; trip.near = false; signals();
}
function finish() {
  const L = trip.list.slice(1), avg = f => Math.round(L.reduce((a, q) => a + f(q), 0) / L.length * 100), acc = avg(q => q.acc || 0), tm = avg(q => q.state === 'miss' ? 0 : clamp(1 - Math.max(0, q.late - 10) / 70, 0, 1)), safe = Math.round(clamp(trip.safe, 0, 100)), soft = Math.round(clamp(trip.soft, 0, 100)), all = (acc + tm + safe + soft) / 4, mark = safe < 50 ? 2 : all >= 88 ? 5 : all >= 72 ? 4 : all >= 50 ? 3 : 2;
  const bonus = trip.m ? (goalOk(all) ? Math.round(trip.m.pay * (.5 + all / 200) / 10) * 10 : 0) : trip.learn ? (save.learned ? 0 : CFG.LEARN_PAY) : Math.round(CFG.PAY_BONUS * trip.k * L.length / 3 * Math.max(0, all - 50) / 50 / 10) * 10, pay = Math.max(0, trip.pay + bonus - trip.fines); save.money += pay; const goal = trip.m ? goalOk(all) : null; if (trip.m) { if (goal) save.miss[trip.mid] = Math.max(save.miss[trip.mid] || 0, mark); save.stat.pax += 0; } else if (trip.learn) save.learned = true; else { save.stat.shifts++; if (mark === 5) save.stat.fives++; save.dir *= -1; } save.stat.m += trip.dist; store(); paused = true;
  const rows = L.map(q => [q.st.name, q.state === 'miss' ? 'проехали' : `${q.err.toFixed(1).replace('.', ',')} м до знака, ${q.late > 10 ? 'опоздание ' + UI.time(q.late) : 'вовремя'}`]); rows.push(['За остановки', UI.rub(trip.pay)], [trip.m ? 'За миссию' : trip.learn ? 'За обучение' : 'Премия за оценки', UI.rub(bonus)]); if (trip.fines) rows.push(['Штраф', '−' + UI.rub(trip.fines)]);
  const worst = Object.entries({ 'Тормозите заранее и доводите поезд до знака на первой ступени.': acc, 'Чтобы успевать, разгоняйтесь на четвёртой позиции и катитесь без тяги.': tm, 'Следите за сигналом и разрешённой скоростью.': safe, 'Перед самой остановкой ослабьте тормоз, тогда не будет рывка.': soft }).sort((a, b) => a[1] - b[1])[0]; UI.results({ mark, learn: trip.learn, title: trip.m && (goal ? 'Миссия выполнена' : 'Цель не достигнута'), again: trip.m && 'Ещё раз', acc, time: tm, safe, soft, rows, pay, text: trip.m && !goal ? `Нужно было: ${low(trip.m.goal)}. ${worst[0]}` : worst[1] > 92 ? 'Отличная работа, машинист!' : worst[0] }); SND.era();
}

/* ---------- Правила миссий: у каждого поезда своё ---------- */
let props = null, patched = false;
function taskProps() {
  const q = trip, m = q.m; if (m.works) { q.zones = m.works.map(([a, b, v]) => ({ a, b, v, horn: false, bad: false })); for (const z of q.zones) for (let k = 0; k < 7; k++) { const S = z.a + 30 + k * (z.b - z.a - 60) / 6; WORLD.person({ S, u: WORLD.trackU(S) + 3.1 + (k % 3) * .5, y: -.25, h: Math.PI * (k % 2 ? .5 : -.4), c: new T.Color('#ff7a1a') }); } }
  if (m.neutral) { q.zones = m.neutral.map(([a, b]) => ({ a, b, bad: false })); props = new T.Group(); for (const z of q.zones) for (const [S, end] of [[z.a, 0], [z.b, 1]]) { const b = new Batch(), w = WORLD.pt(S, WORLD.trackU(S) + 3.3), g = new T.Group(); b.box(.14, 4, .14, 0, 1.2, 0, '#8a9196'); b.box(1.7, 1.7, .08, 0, 3.6, 0, '#1f56b0'); b.box(1.9, 1.9, .05, 0, 3.6, .05, '#f4f6f8'); if (end) b.box(.3, 1.2, .04, 0, 3.6, -.06, '#f4f6f8'); else for (const x of [-.42, .42]) b.box(.3, 1.2, .04, x, 3.6, -.06, '#f4f6f8'); g.add(b.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true)); g.position.set(w.x, 0, w.z); g.rotation.y = w.h; props.add(g); } scene.add(props); }
}
const inZone = () => trip.zones && trip.zones.find(z => trip.t >= z.a && trip.t - (trip.m.works ? train.len : 0) < z.b);
function runTask(dt) {
  const q = trip, m = q.m; if (!m) return; const k = q.v * 3.6;
  if (m.record && !q.recOk) { q.rec = k >= m.record ? (q.rec || 0) + dt : 0; if (q.rec >= m.hold) { q.recOk = true; UI.toast('Испытание пройдено, скорость подтверждена', 'good'); SND.coin(); } }
  if (m.kwh !== undefined) q.kwh = (q.kwh || 0) + (q.h > 0 ? Math.max(0, q.eff) : 0) * q.v * dt * train.cars.length * 55000 / 3.6e6;
  if (m.reds && q.phase === 'run' && !q.halt && q.v === 0 && q.list[q.i].stop - q.t > 30 && q.t - q.list[q.i - 1].stop > 40) { q.halt = true; UI.toast('Поезд встал между станциями', 'bad'); SND.bad(); }
  for (const z of q.zones || []) {
    const d = z.a - q.t; if (m.works) { if (!z.told && d < 4200) { z.told = true; UI.toast(`Диспетчер: впереди работают люди, не быстрее ${z.v} км/ч`); SND.chime(); } if (!z.horn && q.hornAt > z.a - 900 && q.hornAt < z.a) { z.horn = true; UI.toast('Путейцы отошли от рельсов', 'good'); } if (d <= 0 && q.t - train.len < z.b && !z.bad && (k > z.v + 3 || !z.horn)) { z.bad = true; UI.toast(z.horn ? 'Слишком быстро мимо людей' : 'Вы не дали гудок путейцам', 'bad'); SND.bad(); } if (!z.done && q.t - train.len >= z.b) { z.done = true; if (!z.bad) { UI.toast('Участок пройден правильно', 'good'); SND.coin(); } } }
    if (m.neutral) { if (d <= 0 && q.t < z.b && q.h > 0 && !z.bad) { z.bad = true; UI.toast('Тяга на участке без напряжения', 'bad'); SND.bad(); } if (!z.done && q.t >= z.b) { z.done = true; if (!z.bad) { UI.toast('Участок пройден, тягу можно вернуть', 'good'); SND.coin(); } } }
  }
}
/* Строка о ходе задания на экране */
function taskText() {
  const q = trip, m = q.m, L = q.list, done = L.slice(1).filter(x => x.err !== null), far = done.length ? Math.max(...done.map(x => x.err)).toFixed(1).replace('.', ',') : 0, z = (q.zones || []).find(z => !z.done), n = q.zones ? q.zones.filter(z => z.done && !z.bad).length : 0;
  if (m.ice || m.precise) { const r = m.ice ? 5 : m.precise; return done.length ? `Самая неточная остановка: ${far} м, можно до ${r} м` : `Можно ошибиться не больше чем на ${r} м`; }
  if (m.record) return q.recOk ? 'Скорость подтверждена, везите людей в Бологое' : q.rec ? `Держите: ${Math.floor(q.rec)} из ${m.hold} с` : `Разгонитесь до ${m.record} км/ч`;
  if (m.works || m.neutral) { if (q.zones.some(z => z.bad)) return 'Правило нарушено, попробуйте ещё раз'; if (!z) return 'Все участки пройдены'; const d = z.a - q.t; return m.works ? d > 0 ? `Бригада через ${UI.dist(d)}, до ${z.v} км/ч${d < 900 && !z.horn ? '. Дайте гудок: H' : ''}` : `Едем мимо людей, до ${z.v} км/ч` : d > 0 ? `Участок без тока через ${UI.dist(d)}. Пройдено ${n} из 3` : 'Нет напряжения, катимся без тяги'; }
  if (m.bags) return `Напомнили про вещи: ${L.slice(1).filter(x => x.bag).length} из ${L.length - 1}`;
  if (m.kwh !== undefined) return `Потрачено ${Math.round(q.kwh || 0)} из ${m.kwh} кВт·ч`;
  if (m.reds) return q.halt ? 'Поезд вставал, попробуйте ещё раз' : 'Пока без остановок в пути';
  if (m.horn) return `Гудок у станций: ${q.skip.filter(x => x.ok).length} из ${q.skip.length}`;
  if (m.care) return `Плавность ${Math.round(clamp(q.soft, 0, 100))}%, нужно не меньше 80%`;
  if (m.jam || m.stops.includes('field')) return q.miss ? `Не сели: ${q.miss}` : 'Пока забрали всех';
  if (m.elk) return elk && elk.told && !elk.run ? `Лось через ${UI.dist(Math.max(0, elk.t - q.t))}. Гудок и тормоз` : 'Следите за путями впереди'; return m.goal;
}

/* Выполнена ли цель миссии */
function goalOk() { const q = trip, L = q.list[q.list.length - 1], on = q.list.slice(1).every(x => x.state === 'ok'); return on && ({ express: () => L.late <= 10, late: () => L.late <= 10, dacha: () => q.miss === 0, elk: () => (q.elks || []).every(d => d >= 15) && !(elk && elk.run > 1.5), last: () => q.soft >= 80, cargo: () => q.fines === 0, couple: () => q.towed && q.hit <= 5.4, rescue: () => q.miss === 0 && L.late <= 60, ice: () => q.list.slice(1).every(x => x.err <= 5), precise: () => q.list.slice(1).every(x => x.err <= q.m.precise), record: () => !!q.recOk, works: () => q.zones.every(z => !z.bad), neutral: () => q.zones.every(z => !z.bad), bags: () => q.list.slice(1).every(x => x.bag), eco: () => q.kwh <= q.m.kwh && L.late <= 60, wave: () => !q.halt })[q.mid](); }

/* ---------- Сигналы ---------- */
function signals() { const S = WORLD.sigs; let ch = false; for (let i = S.length - 1; i >= 0; i--) { const q = S[i], red = q.hold || !q.open || (trip && trip.t > q.t + 1), a = red ? 'r' : S[i + 1] && S[i + 1].a === 'r' ? 'y' : 'g'; if (q.a !== a) { q.a = a; ch = true; } } if (ch) WORLD.paintSignals(); }
const nextSig = () => WORLD.sigs.find(q => q.t >= trip.t - .01);
function limitNow() { return Math.min(trip.spec.vmax, limNose(trip.t, train.len), trip.cap || 999); }
function emergency(why) { if (trip.eb) return; trip.eb = true; trip.h = -6; SND.air(); if (why) { UI.toast(why, 'bad'); SND.bad(); } }
function pass(q) {
  if (q.a !== 'r') { trip.cap = q.a === 'y' ? 60 : null; return; } trip.safe -= 40; trip.fines += 300; const st = trip.list[trip.i], miss = q.exit >= 0 && st && trip.phase === 'run' && Math.abs(st.c + CFG.PLAT / 2 + 6 - q.t) < 1; q.open = true; q.hold = false; emergency(miss ? `Проехали станцию ${st.st.name} и красный сигнал! Штраф 300 ₽` : 'Проезд красного сигнала! Штраф 300 ₽');
  if (miss) { st.state = 'miss'; st.acc = 0; if (trip.i === trip.list.length - 1) { trip.phase = 'end'; trip.end = 5; } else { trip.i++; trip.near = false; } } else if (trip.phase === 'stop' && !door.open) { trip.i++; trip.phase = 'run'; trip.opened = false; }
}

/* ---------- Ход ---------- */
function lever(h) { if (!trip || paused) return; if (trip.eb) { if (h > -6) UI.hint('Дождитесь полной остановки'); return; } h = clamp(Math.round(h), -6, 4); if (h === trip.h) return; if (h > 0 && door.open) { UI.toast('Сначала закройте двери', 'bad'); SND.bad(); return; } trip.h = h; SND.notch(); if (h === -6) { trip.soft -= 6; SND.air(); trip.eb = trip.v > 3; } }
function step(dt) {
  const q = trip, s = q.spec; q.time += dt; const tgt = q.h > 0 && !(q.m && q.m.neutral && inZone()) ? s.acc * q.h / 4 * Math.min(1, (s.vp || 9.5) / Math.max(1, q.v)) * (q.v * 3.6 > s.vmax ? 0 : 1) : q.h < 0 ? -s.brake * (q.h === -6 ? 1.35 : -q.h / 5) : 0; q.eff = damp(q.eff, tgt, q.h < 0 ? 1.7 : 1.3, dt); const res = q.v > 0 ? .012 + .00004 * q.v * q.v : 0, v0 = q.v;
  q.v = Math.max(0, q.v + (q.eff - res) * dt); if (q.eff <= 0 && q.v < .03) q.v = 0; if (q.v0run && q.v === 0 && v0 > 0) { q.jerk = -q.eff > s.brake * .72; if (q.eb) { q.eb = false; q.h = -5; } } if (q.v > 1) q.v0run = true; if (q.eb && q.v === 0) { q.eb = false; q.h = -5; }
  const t0 = q.t; q.t += q.v * dt; q.dist += q.v * dt; for (const g of WORLD.sigs) if (t0 < g.t && q.t >= g.t) pass(g); const ns = nextSig(); if (ns && ns.a === 'g') q.cap = null;
  // красный из-за поезда впереди открывается, когда игрок снизил скорость и подождал
  if (q.red && q.red.hold) { const d = q.red.t - q.t; if (d > 0 && d < 420 && q.v < 6) { if (!q.redT) { UI.toast('Впереди поезд. Ждём, пока он освободит путь'); } q.redT += dt; for (const x of q.list) if (x.arr > q.time) { x.arr += dt; x.dep += dt; } if (q.redT > 9) { q.red.hold = false; q.redT = 0; q.red = q.reds && q.reds.shift() || null; UI.toast('Путь свободен', 'good'); SND.chime(); } } }
  signals(); const kmh = q.v * 3.6, lim = limitNow(); if (kmh > lim + 3) { q.over += dt; q.safe -= dt * (kmh > lim + 12 ? 3 : 1.1); if (Math.floor(q.over * 1.4) !== Math.floor((q.over - dt) * 1.4)) SND.beep(); if (kmh > lim + 20) emergency('Превышение! Сработал автостоп'); } else q.over = 0;
  for (const j of q.jobs.slice()) if (q.time >= j.at) { q.jobs.splice(q.jobs.indexOf(j), 1); j.f(); }
  const st = q.list[q.i]; if (st && q.phase === 'run') { const d = st.stop - q.t; if (d < Math.max(900, q.v * 30)) spawnCrowd(q.i); if (d < Math.max(430, q.v * 24) && !q.near) { q.near = true; SND.chime(); if (!q.cargo && !st.st.field) SND.say((q.i === q.list.length - 1 ? 'end' : 'st') + sid(st.st), true); } }
  if (q.cargo && !tow) { if (q.phase === 'run' && q.v === 0 && st && st.stop - q.t > -12 && st.stop - q.t < 25) { arrive(st, Math.abs(st.stop - q.t)); q.opened = true; q.outT = q.time + 7; } else if (q.phase === 'stop' && q.time > q.outT && q.i < q.list.length - 1) { depart(q.list[q.i]); UI.toast('Состав осмотрен, можно ехать', 'good'); SND.chime(); } } else if (q.cargo && tow && q.phase === 'stop' && q.time > q.outT) depart(q.list[0]);
  if (q.jam && q.jam.free > 1e8 && q.time - q.jam.t > 25) { q.jam.free = q.time; q.soft -= 6; if (q.jam.p) { q.jam.p.to = q.jam.to; q.jam.p.end = true; } UI.toast('Двери освободили сами, но пассажиры недовольны', 'bad'); } if (q.need && q.time > q.need) { q.need = null; q.soft -= 3; UI.toast('Пожилому пассажиру никто не уступил', 'bad'); }
  for (const x of q.skip) if (!x.ok && q.hornAt > x.c - 480 && q.hornAt < x.c) { x.ok = true; q.pay += 120; UI.toast('Гудок перед платформой, +120 ₽', 'good'); }
  if (q.phase === 'stop' && q.i === q.list.length - 1 && q.opened) { q.phase = 'end'; q.end = q.outT - q.time + 3; if (q.m && q.m.bags) q.end = Math.max(q.end, 15); } if (q.phase === 'end' && q.v === 0) { q.end -= dt; if (q.end <= 0) finish(); }
  if (q.wait.length > 90) q.wait = q.wait.filter(p => p.st >= q.i);
  runTraffic(dt); runElk(dt); runTow(); runTask(dt);
  // ночью в тёмном салоне пассажиры недовольны
  if (q.night && !train.salon && q.onboard) { q.dim += dt; if (q.dim > 6) q.soft -= dt * .8; if (q.dim > 6 && q.dim - dt <= 6) { UI.toast('В салоне темно, пассажиры жалуются', 'bad'); SND.bad(); } } else q.dim = 0;
  if (q.learn) lessons();
}
/* ---------- Обучение ---------- */
const L_ = [
  ['Вы в кабине. Платформа справа. Откройте правые двери кнопкой или клавишей D.', () => door.open === 'R'],
  ['Пассажиры садятся. Когда все зайдут, закройте двери: F.', () => trip.i === 1],
  ['Выходной светофор загорелся зелёным, его цвет повторяет прибор слева внизу. Поднимите рукоятку вверх (W) до «Ход 2» или выше.', () => trip.h >= 2 || trip.v > 3],
  ['Разгонитесь до 40 км/ч. Число «Можно» показывает разрешённую скорость.', () => trip.v * 3.6 > 40],
  ['Теперь рукоятку в ноль: X. Тяги нет, но тяжёлый поезд катится сам.', () => trip.h === 0],
  ['Держите скорость ниже разрешённой. Скоро будет жёлтый: за ним ехать не быстрее 60, следующий сигнал красный.', () => trip.list[1].stop - trip.t < 330 || trip.i > 1],
  ['Пора тормозить. Опускайте рукоятку (S): ступени 2–3 хватит. Нужен знак «Остановка первого вагона», метры видны вверху слева.', () => trip.list[1].stop - trip.t < 35 || trip.i > 1 || trip.v === 0],
  ['Перед самой остановкой ослабьте тормоз до первой ступени, чтобы не дёрнуть. Если встали раньше, чуть подтянитесь. Затем откройте правые двери.', () => trip.i > 1 || (trip.i === 1 && door.open)],
  ['Готово! Дождитесь посадки, закройте двери и езжайте дальше. Клавиша C меняет камеру.', () => trip.i >= 2 && trip.v > 5],
  ['Следующая станция — островная: платформа между путями, двери откроются слева (A). Сторону подсказывает табличка вверху.', () => trip.phase === 'end'],
  ['Конечная. Пассажиры выходят, смена закрывается.', () => false]
];
function lessons() { while (trip.step < L_.length - 1 && L_[trip.step][1]()) { trip.step++; SND.chime(); } UI.lesson(trip.step + 1, L_.length, L_[trip.step][0]); }

/* ---------- Приборы ---------- */
function hud() {
  const q = trip, st = q.list[Math.min(q.i, q.list.length - 1)], d = st.stop - q.t, ns = nextSig(), lim = limitNow(), stop = q.phase !== 'run', left = stop ? waiting() : 0; let nx = '', sg = '';
  // чем быстрее едем, тем дальше смотрим: с 250 км/ч тормозить нужно километра за четыре
  const slow = to => Math.max(0, q.v * q.v - (to / 3.6) ** 2) / 2 / (q.spec.brake * .5) + q.v * 2, look = Math.max(700, slow(50) * 1.35); let nd = 1e9, nl = 0; if (ns) sg = `${{ g: 'Зелёный', y: 'Жёлтый', r: 'Красный' }[ns.a]} через ${UI.dist(ns.t - q.t)}`; const ys = WORLD.sigs.find(x => x.t >= q.t && x.t - q.t < look && x.a === 'y'); if (ys && lim > 60) { nd = ys.t - q.t; nl = 60; } for (let a = 10; a < Math.min(look, nd); a += 10) { const l = WORLD.limitAt(q.t + a); if (l < lim && (slow(l) * 1.35 > a || a < 800)) { nd = a; nl = l; break; } } if (nl) nx = `Дальше ${nl} через ${UI.dist(nd)}`; const early = nl && q.v * 3.6 > nl + 2 && nd < slow(nl) * 1.1;
  const df = stop ? st.dep - q.time : 0, pr = st.prof, eta = pr ? q.time + (pr.time - pr.cum[clamp(Math.round((q.t - pr.t0) / pr.D), 0, pr.cum.length - 1)]) * 1.1 - st.arr : 0; let hint = '', want = '';
  if (tow) hint = q.phase === 'stop' ? 'Готовим локомотив' : `До вагонов ${UI.dist(tow.tail - q.t)}. Подъезжайте не быстрее 5 км/ч`; else if (q.cargo && q.phase === 'stop') hint = 'Осматривают состав'; else if (q.jam) { hint = q.jam.free > 1e8 ? 'Двери держат: объявите, клавиша 2 или 3' : q.time < q.jam.free ? 'Двери освобождают' : 'Двери свободны, закрывайте'; want = q.time >= q.jam.free ? 'C' : ''; }
  else if (q.phase === 'stop') { if (!q.opened) { want = q.i === 0 ? st.side : ''; if (q.i === 0) hint = `Откройте двери ${st.side === 'L' ? 'слева' : 'справа'}`; } else if (q.time < q.outT || left) hint = left ? `Идёт посадка, осталось ${left}` : 'Идёт высадка'; else { hint = 'Все на местах, закрывайте двери'; want = 'C'; } }
  else if (q.phase === 'end') hint = 'Конечная станция'; else if (q.eb) hint = 'Экстренное торможение'; else if (q.v < .05) { if (d < -12) hint = ''; else if (Math.abs(d) < 12 || (d > 0 && d < CFG.PLAT - train.len - 2)) { hint = q.cargo ? `До знака ещё ${Math.round(d)} м. Подтянитесь` : d > 5 ? `До знака ещё ${Math.round(d)} м. Подтянитесь или откройте двери` : `Откройте двери ${st.side === 'L' ? 'слева' : 'справа'}`; want = q.cargo ? '' : st.side; } else if (ns && ns.a === 'r' && ns.t - q.t < 420) hint = 'Ждём разрешающего сигнала'; else if (q.h <= 0) hint = 'Можно ехать: рукоятку вверх'; }
  else { const need = q.v * q.v / 2 / (q.spec.brake * .55) + q.v * .8; if (tow) ; else if (d < need && d > 0 && q.h >= 0) hint = 'Тормозите!'; else if (early && q.h >= 0) hint = `Тормозите: дальше ${nl} км/ч`; else if (d < need * 1.35 && q.h > 0) hint = 'Скоро станция, уберите тягу'; }
  if (q.night && !train.salon && (!hint || q.phase === 'stop' && !q.opened)) { if (q.i || !hint) hint = 'Включите свет в салоне: K'; want = want || 'K'; }
  const bag = q.m && q.m.bags && q.i && door.open && !st.bag; if (bag) hint = 'Напомните про вещи: клавиша 4'; if (q.m && q.m.neutral && q.h > 0) { const z = q.zones.find(z => q.t < z.b); if (z && z.a - q.t < 260) hint = 'Уберите тягу: X'; } if (q.m) UI.task(q.m.name, taskText()); else if (!q.learn) UI.task();
  UI.hint(hint); UI.hud({ old: camMode === 0 && train.head.cab && /old|late/.test(train.head.cab.k), money: save.money + Math.max(0, q.pay - q.fines), ann: [q.need ? 1 : 0, q.jam && q.jam.free > 1e8 ? 2 : 0, q.jam && q.jam.free > 1e8 ? 3 : 0, bag ? 4 : 0], cargo: q.cargo, side: q.cargo ? 'груз' : `двери ${st.side === 'L' ? 'слева' : 'справа'}`, kind: stop ? 'Станция' : q.i === q.list.length - 1 ? 'Конечная станция' : 'Следующая станция', name: st.st.name, info: stop ? (q.phase === 'end' ? 'Приехали' : df > 0 ? `Отправление через ${UI.time(df)}` : `Пора ехать, задержка ${UI.time(df)}`) : (d >= 0 ? `До знака ${UI.dist(d)}` : `Проехали знак на ${UI.dist(-d)}`) + (eta > 10 ? `, опаздываем на ${UI.time(eta)}` : ', по графику'),
    kmh: q.v * 3.6, lim, next: nx, sig: sg, pax: q.cargo ? (train.wagons ? `Вагонов ${train.wagons}, ${train.mass} т` : 'Без вагонов') : `Пассажиров ${q.onboard}`, als: ns ? ns.a : 'r', h: q.h, want, lights: lightsOn, salon: train.salon, marks: q.list.map((x, i) => i === 0 || x.state === 'ok' ? 'ok' : x.state), prog: (q.t - q.list[0].stop) / (q.list[q.list.length - 1].stop - q.list[0].stop) }); const df2 = stop ? (q.phase === 'end' ? 'Приехали' : df > 0 ? `Отправление через ${UI.time(df)}` : 'Пора ехать') : `До знака ${UI.dist(Math.max(0, d))}`;
  panel = { k: q.v * 3.6, lim, als: ns ? ns.a : 'r', next: nx, sig: sg, info: df2, kind: stop ? 'Станция' : 'Следующая станция', name: st.st.name, pax: q.cargo ? (train.wagons ? `Вагонов ${train.wagons}, ${train.mass} т` : 'Без вагонов') : `Пассажиров ${q.onboard}`, clock: clockAt(q.E, q.time), h: q.h, eff: q.eff, time: q.time, cars: train.cars.length, door: door.open || '', lights: lightsOn, salon: train.salon, want, cargo: q.cargo, rows: q.list.map((x, i) => [x.st.name, i === 0 ? clockAt(q.E, x.dep) : clockAt(q.E, x.arr), i < q.i]) };
}
/* Всё, что показывает пульт в кабине; рисует его CAB */
let panel = null; const DEPOT = () => ({ k: 0, lim: 60, als: 'r', next: '', sig: '', info: 'Поезд в депо', kind: 'Электродепо', name: train.spec.name, pax: 'Пассажиров 0', clock: ERAS[train.spec.era].clock, h: 0, eff: 0, time: performance.now() / 1000, cars: train.spec.cars, door: door.tabs ? 'R' : '', lights: true, salon: true, want: '', cargo: false, rows: [] });
const clockAt = (E, t) => { const [h, m] = E.clock.split(':').map(Number), s = h * 3600 + m * 60 + t; return [s / 3600 % 24, s / 60 % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':'); };
function cabin(dt) {
  const C = train.head.cab, on = mode === 'drive' ? camMode === 0 : depotCab; if (!C || !on) return; const d = mode === 'drive' ? panel : DEPOT(); if (!d) return; CAB.update(C, d, dt, !!(trip && trip.E.weather)); const st = trip && trip.list[Math.min(trip.i, trip.list.length - 1)];
  CAB.monitor(C, train.head.group, st ? st.side : 'R', !!trip && !trip.cargo && (trip.phase !== 'run' || (st.stop - trip.t < CFG.PLAT + 60 && trip.v < 17)), ren, scene);
}

/* ---------- Камеры ---------- */
function setCam() { train.setCabin(mode === 'drive' ? camMode === 0 : depotCab); document.body.classList.toggle('incab', mode === 'drive' && camMode === 0); }
const P = V(0, 0, 0), Q = V(0, 0, 0), prev = V(0, 0, 0); let shotAt = null;
function camera(dt) {
  const hg = train.head.group; hg.updateMatrixWorld(true); const cab = mode === 'drive' ? camMode === 0 : depotCab; let fov = 58;
  if (cab) { P.copy(train.eye); const v = trip ? trip.v : 0, tm = trip ? trip.time : 0; P.y += Math.sin(tm * 9) * .0012 * Math.min(v, 20) / 5; P.applyMatrix4(hg.matrixWorld); const yaw = look.yaw, pt = look.pitch - .215; Q.set(train.eye.x - Math.sin(yaw) * 10, train.eye.y + Math.tan(pt) * 10, train.eye.z + Math.cos(yaw) * 10).applyMatrix4(hg.matrixWorld); fov = innerWidth < innerHeight ? 78 : 64; }
  else if (mode === 'depot') { const tall = innerWidth < innerHeight, r = orb.r * (tall ? 1.05 : 1), y = orb.yaw; Q.set(HALL.x + (innerWidth > 900 ? .4 : !tall && (innerHeight <= 400 || innerWidth <= 800 && innerHeight <= 520) ? innerWidth < 720 ? 4.2 : 2.4 : 0), 2.1, HALL.z + 2); P.set(clamp(Q.x + Math.sin(y) * Math.cos(orb.pitch) * r, HALL.x - 17.5, HALL.x + 17.5), Math.min(8.6, 2.1 + Math.sin(orb.pitch) * r), Math.min(HALL.z + 22.5, Q.z + Math.cos(y) * Math.cos(orb.pitch) * r)); if (tall) { Q.y = -.9; Q.z += 5; } fov = tall ? 62 : 42; }
  else if (camMode === 1) { const y = hg.rotation.y + Math.PI + look.yaw - .16, r = orb.r * 1.5; Q.set(0, 2.4, 6).applyMatrix4(hg.matrixWorld); P.set(Q.x + Math.sin(y) * Math.cos(look.pitch + .24) * r, Math.max(1.2, 2.4 + Math.sin(look.pitch + .24) * r), Q.z + Math.cos(y) * Math.cos(look.pitch + .24) * r); Q.y += 1.5; }
  else { if (!shotAt || trip.t > shotAt + 75 || trip.t < shotAt - 260) shotAt = trip.t + 130; const S = WORLD.toS(shotAt), p = WORLD.pt(S, trip.dir * (WORLD.gap(S) + 12)); P.set(p.x, 3.6, p.z); Q.set(0, 2.2, 0).applyMatrix4(hg.matrixWorld); fov = 44; }
  cam.position.copy(P); cam.lookAt(Q); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  return { x: clamp((P.x - prev.x) / Math.max(dt, .001), -40, 40), z: clamp((P.z - prev.z) / Math.max(dt, .001), -40, 40) };
}
function frame(dt) {
  for (const s of ['L', 'R']) { const o = door.open === s || (mode === 'depot' && door.tabs && s === 'R') ? 1 : 0, k = clamp(door[s] + Math.sign(o - door[s]) * dt / 1.3, 0, 1); if (k !== door[s]) { door[s] = Math.abs(o - k) < .01 ? o : k; train.setDoors(s, door[s]); } }
  let S = 1e6; if (mode === 'drive') { WORLD.place(train, trip.t); S = WORLD.toS(trip.t - 20); hud(); }
  const vel = camera(dt); if (mode === 'drive') WORLD.update(dt, S, cam, trip.v > .1 && !paused ? vel : { x: 0, z: 0 }); else depotUpdate(); prev.copy(cam.position); if (beam.visible) { const m = train.head.group.matrixWorld; beam.position.set(0, 3.6, train.head.zF + .5).applyMatrix4(m); beam.target.position.set(0, 0, train.head.zF + 60).applyMatrix4(m); beam.target.updateMatrixWorld(); }
  SND.run(trip && !paused ? trip.v : 0, trip ? trip.eff / trip.spec.acc : 0, dt, mode === 'drive' && !paused); cabin(dt); ren.render(scene, cam);
}
function depotUpdate() { WORLD.update(0, 1e6, cam, { x: 0, z: 0 }); WORLD.sunAt(HALL.x, HALL.z); }

/* ---------- Управление ---------- */
const ACT = {
  loco() { buyLoco(); },
  camera() { camMode = (camMode + 1) % 3; look.yaw = look.pitch = 0; shotAt = null; setCam(); }, sound() { UI.sound(SND.toggle()); }, pause() { if (mode !== 'drive' || UI.modalOpen) return; paused = true; SND.pauseVoice(true); SND.pass(0); UI.pause(); }, resume() { UI.modal(''); paused = false; SND.pauseVoice(false); }, toDepot() { showDepot(); }, again() { if (trip && trip.m) mission(trip.mid); else go(); },
  doorL() { openDoors('L'); }, doorR() { openDoors('R'); }, close() { closeDoors(); }, horn() { SND.horn(); if (trip) { trip.hornAt = trip.t; if (elk && !elk.scare && elk.t - trip.t < 420) elk.scare = 1.6; } }, ann1() { announce(1); }, ann2() { announce(2); }, ann3() { announce(3); }, ann4() { announce(4); }, salon() { salon(!train.salon); SND.notch(); }, full() { fullscreen(); }, cheats() { UI.cheats(); }, lights() { lights(!lightsOn); }, learn() { if (!owned(save.view)) { save.view = 'sr3'; } go(true); }, go() { if (owned(save.view) && lineOwned(save.line)) go(); }, tDoors() { door.tabs = !door.tabs; SND.door(); }, tCab() { depotCab = !depotCab; look.yaw = look.pitch = 0; setCam(); }, reset() { save = fresh(); GAME.save = save; store(); showDepot(); }
};
function act(a) { if (ACT[a] && !(paused && ['doorL', 'doorR', 'close', 'camera', 'ann1', 'ann2', 'ann3', 'ann4'].includes(a))) ACT[a](); }
/* Полный экран. Esc в нём сначала выходит из полного экрана, поэтому вместе с выходом ставим паузу */
const FS = () => document.fullscreenElement || document.webkitFullscreenElement;
function fullscreen() { const r = document.documentElement; try { const p = FS() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (r.requestFullscreen || r.webkitRequestFullscreen).call(r); if (p && p.catch) p.catch(() => UI.toast('Браузер не разрешил полный экран')); } catch (e) { UI.toast('На этом устройстве полный экран недоступен. Добавьте игру на экран «Домой»'); } }
const KEYS = { Digit1: 'ann1', Digit2: 'ann2', Digit3: 'ann3', Digit4: 'ann4', KeyK: 'salon', KeyU: 'full', KeyA: 'doorL', KeyD: 'doorR', KeyF: 'close', KeyH: 'horn', KeyL: 'lights', KeyC: 'camera', KeyM: 'sound' };
function input() {
  for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { UI.full(!!FS()); if (!FS()) ACT.pause(); });
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; SND.init(); const c = e.code; if (c === 'KeyP' || c === 'Escape') { if (e.repeat) return; if (c === 'KeyP' && mode !== 'drive') return; if (UI.modalOpen) { if (!(trip && document.querySelector('#box .mark'))) ACT.resume(); } else ACT.pause(); return; } if (mode !== 'drive' || UI.modalOpen) return; if (c === 'KeyW' || c === 'ArrowUp') { e.preventDefault(); lever(trip.h + 1); } else if (c === 'KeyS' || c === 'ArrowDown') { e.preventDefault(); if (trip.h > -5) lever(trip.h - 1); } else if (c === 'KeyX' || c === 'Digit0') lever(0); else if (c === 'Space') { e.preventDefault(); lever(-6); } else if (KEYS[c] && !e.repeat) act(KEYS[c]); });
  const el = ren.domElement, pts = new Map(); let pd = 0, tap = null; const ray = new T.Raycaster(), m2 = new T.Vector2(), key = e => { if (mode !== 'drive' || camMode !== 0 || paused || !train.head.cab) return null; m2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(m2, cam); return CAB.hit(train.head.cab, ray); };
  el.addEventListener('pointerup', e => { if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 7) { const a = key(e); if (a) { CAB.press(train.head.cab, a); act(a); } } tap = null; }); el.addEventListener('pointermove', e => { if (!pts.size) el.style.cursor = key(e) ? 'pointer' : ''; }); el.addEventListener('pointerdown', e => { SND.init(); if (e.isPrimary) pts.clear(); pts.set(e.pointerId, e); el.setPointerCapture(e.pointerId); pd = 0; tap = [e.clientX, e.clientY]; });
  el.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.clientX, dy = e.clientY - p.clientY; pts.set(e.pointerId, e); if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pd) orb.r = clamp(orb.r * pd / d, 9, 30); pd = d; return; } if (mode === 'depot' && !depotCab) { orb.yaw = clamp(orb.yaw - dx * .006, -2.5, 1.0); orb.pitch = clamp(orb.pitch + dy * .004, .02, .5); } else { const s = (mode === 'depot' ? depotCab : camMode === 0) ? 1 : -1; look.yaw = clamp(look.yaw + dx * .004 * s, s > 0 ? -1.5 : -9, s > 0 ? 1.5 : 9); look.pitch = clamp(look.pitch - dy * .003 * s, -.6, .9); } });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => pts.delete(e.pointerId)); el.addEventListener('wheel', e => { e.preventDefault(); orb.r = clamp(orb.r * (1 + Math.sign(e.deltaY) * .08), 9, 30); }, { passive: false });
  const size = resize = () => { ren.setPixelRatio(Math.min(devicePixelRatio || 1, sharp)); ren.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size(); document.addEventListener('visibilitychange', () => { if (document.hidden) ACT.pause(); });
}
/* Слабый телефон: если кадров меньше 28 в секунду, картинка по шагам теряет чёткость. 30 кадров — это режим экономии энергии, его не трогаем */
let resize = null, sharp = 1.75, slow = 0, frames = 0;
function pace(dt) { if (mode !== 'drive' || paused || dt > .5) { slow = frames = 0; return; } slow += dt; if (++frames < 60 || slow < 2) return; const f = slow / frames, top = Math.min(devicePixelRatio || 1, sharp); slow = frames = 0; if (f > .036 && top > 1) { sharp = Math.max(1, top - .35); resize(); } }
function init() {
  ren = new T.WebGLRenderer({ canvas: document.getElementById('view'), antialias: true, powerPreference: 'high-performance' }); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; scene = new T.Scene(); cam = new T.PerspectiveCamera(58, 1, .08, 1700); beam = new T.SpotLight('#fff1cf', 900, 130, .3, .6, 1.4); beam.visible = false; scene.add(beam, beam.target); WORLD.init(scene);
  WORLD.near = S => !!trip && [[trip.t, trip.dir, train.len], ...traffic.map(x => [CFG.LEN - x.p, -trip.dir, x.tr.len])].some(([t, d, l]) => { const c = d > 0 ? S : CFG.LEN - S; return t > c - 330 && t - l < c + 8; });
  UI.init(GAME); input(); showDepot(); UI.boot(); let last = performance.now(); ren.setAnimationLoop(now => { const raw = (now - last) / 1000, dt = Math.min(.1, raw); last = now; if (GAME.manual) return; pace(raw); if (mode === 'drive' && !paused) for (let r = dt; r > 0; r -= .034) { if (paused || !trip) break; step(Math.min(r, .034)); } if (mode === 'drive' && !trip) return; frame(dt); });
}
window.GAME = { init, cheat, mission, missOpen, needOf, announce, get traffic() { return traffic; }, get tow() { return tow; }, get elk() { return elk; }, save, store, setLine, lineOwned, owned, realOwned, livOwned, customLivery, doorKind, setDoorKind, buy, setLivery, repaint, preview, lever, act, view(id) { save.view = id; store(); showDepot(); }, get trip() { return trip; }, get mode() { return mode; }, get paused() { return paused; }, get door() { return door; }, get train() { return train; }, get ren() { return ren; }, step, frame, profile, limitNow, nextSig, setCamMode(m) { camMode = m; shotAt = null; setCam(); }, look, orb, get camMode() { return camMode; } };
})();
