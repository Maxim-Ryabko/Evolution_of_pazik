/* Игровая логика: езда, камеры, маршруты, пассажиры, миссии, экономика, сохранение. */
(function () {
'use strict';
const T = THREE, { clamp, lerp, damp, wrap, Batch } = KIT, $ = id => document.getElementById(id);
const rub = n => Math.round(n).toLocaleString('ru-RU') + ' ₽';
const KEY = 'pazik-evolution-v1';
const save = Object.assign({ money: CFG.START_MONEY, owned: { paz672: 1 }, liv: {}, cur: 'paz672', route: '1', fuel: {}, cond: {}, free: false, pax: 0, trips: 0, seen: false, livOwn: {}, custom: {}, learned: false, night: false }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
if (!CFG.BUSES[save.cur]) save.cur = 'paz672'; if (!CFG.ROUTES[save.route]) save.route = '1';
// ливреи: первая в списке бесплатна, остальные покупаются для каждого автобуса отдельно
if (!save.livOwn.migrated) { for (const id in save.liv) { if (save.liv[id] === 'light_blue') save.liv[id] = 'mostrans'; save.livOwn[id] = [save.liv[id]]; } save.livOwn.migrated = true; }
/* Ливрея «Борт 07» — только после всего первого сюжета, даже в свободном режиме */
const liv07 = () => { const p = save.story && save.story.pages || []; return (save.livOwn.paz672 || []).includes('bort07') || STORY.sagas[0].list.every(k => p.includes(STORY.page(k))); };
const livOwned = (id, l) => { const b = CFG.BUSES[id]; if (l === 'bort07' && !b.liveryLocked) return liv07(); return l === 'custom' ? !!save.custom[id] : b.liveryLocked || l === b.liveries[0] || (save.livOwn[id] || []).includes(l); };
const lum = h => [.3, .59, .11].reduce((q, k, i) => q + k * parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) / 255, 0);
const customLivery = c => ({ name: 'Свой вариант', lower: c.lower, pillars: c.pillars, roof: c.roof, bumper: '#2f3133', stripes: c.pattern === 'line' ? [{ at: .6, h: .26, color: c.accent }] : c.pattern === 'double' ? [{ at: .66, h: .16, color: c.accent }, { at: .3, h: .08, color: c.accent }] : [], pattern: ['wave', 'pixels', 'swoosh'].includes(c.pattern) ? c.pattern : 'none', accent: c.accent, accent2: c.pillars === c.lower ? c.roof : c.pillars, text: c.text || '', textColor: lum(['line', 'double', 'wave'].includes(c.pattern) ? c.accent : c.lower) > .55 ? '#1b1c1d' : '#ffffff' });
const livOf = id => save.liv[id] === 'custom' && save.custom[id] ? customLivery(save.custom[id]) : save.liv[id];
/* Скорость поворота руля, её выбирает игрок в паузе: 1 — обычная */
const padOn = () => !!(window.PAD && PAD.on); // с геймпада руль, тормоз и возврат камеры отвечают быстрее
const steerK = () => clamp(+save.steerK || 1, .4, 2);
const store = () => { if (CARRY.frozen) return; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { CARRY.fail(); } };
const fuelOf = id => save.fuel[id] === undefined ? 100 : save.fuel[id], condOf = id => save.cond[id] === undefined ? 100 : save.cond[id];

let renderer, scene, cam, bus, mode = 'garage', task = null, camMode = 0, path = null, pathIdx = 0, pathT = 0, paused = false;
const st = { x: 0, z: 0, h: 0, v: 0, steer: 0, psi: 0, door: 0, doorOpen: false, turn: 0, hazard: false, salon: false, rev: 0, lights: false, pax: 0, y: 0, roll: 0, pitch: 0, acc: 0 };
const input = { up: 0, down: 0, left: 0, right: 0, hand: 0, run: 0 }, orbit = { yaw: 0, pitch: 0, drag: false, idle: 0 };
let arrows, zone, smoke = [], spot, camPos = new T.Vector3(), camH = 0, blink = 0, lastBlink = false, hitCd = 0, lastEdge = null, xray = 0, belts = 0, leftDepot = false, boardT = 0, seq = null, kids = [], comfortCd = 0, dark = false, pedCd = 0, locked2 = false;
const nightK = () => dark && st.salon ? CFG.NIGHT_PAY : 1;
/* Дворники: wip — что делают сейчас (0 — стоят), wsp — где стоит тумблер скорости: 1 внизу, с паузами, 2 посередине, 3 вверху, быстро */
const WIPS = ['Дворники выключены', 'Дворники: с паузой', 'Дворники: обычная скорость', 'Дворники: быстро'];
function setWip(n) { if (mode !== 'drive') return; st.wip = n; if (n) st.wsp = n; st.wt = 0; SND.tick(n); UI.hint(WIPS[n], 1.2); }
function setWsp(d) { if (mode !== 'drive') return; const n = Math.max(1, Math.min(3, (st.wsp || 2) + d)); st.wsp = n; if (st.wip) st.wip = n; st.wt = 0; SND.tick(d > 0); UI.hint(st.wip ? WIPS[n] : 'Скорость дворников: ' + ['с паузой', 'обычная', 'быстро'][n - 1], 1.2); }
/* С какой базой автобус поворачивает. У длинных с подруливающей задней осью (g.agile) — короче настоящей, и вращаются они вокруг точки чуть впереди ведущей оси */
const turnWb = () => bus.g && bus.g.agile ? bus.wb * bus.g.agile : bus.wb;
const stopsState = {}, stopOf = id => id === 'depot' && task && task.r && task.r.plat ? CFG.PLATS[task.r.plat - 1] : CFG.STOPS[id].park && parks() ? CFG.PLACES[CFG.STOPS[id].park] : CFG.STOPS[id], parks = () => !!bus && !!bus.spec.coach && !(task && task.type === 'route' && task.r.num === '102'), /* 102-й идёт со всеми остановками и на трассе не стоит */ voiceOf = id => CFG.STOPS[id] && CFG.STOPS[id].rest && !parks() ? id === 'rest1' ? 'ber' : 'rom' : CFG.STOPS[id] && CFG.STOPS[id].of || id;
st.doorSel = []; st.doorK = []; st.panto = 0;

/* ---------- Запуск ---------- */
function init() {
  renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.debug.checkShaderErrors = !!window.DEBUG;
  scene = new T.Scene(); cam = new T.PerspectiveCamera(55, 1, .3, 1400); CITY.init(scene); COUNTRY.init(scene); seeThrough(); CITY.soiled = CITY.soil(scene); WX.init(scene); WX.set(save.weather || 'auto', true);
  const ag = new T.Shape(); ag.moveTo(-.9, -.5); ag.lineTo(0, .5); ag.lineTo(.9, -.5); ag.lineTo(.9, .05); ag.lineTo(0, 1.05); ag.lineTo(-.9, .05);
  arrows = new T.InstancedMesh(new T.ShapeGeometry(ag).rotateX(Math.PI / 2).scale(1, 1, 1), new T.MeshBasicMaterial({ color: '#ffd23a', transparent: true, opacity: .85, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 }), 24); arrows.frustumCulled = false; scene.add(arrows);
  zone = new T.Group(); const zm = new T.MeshBasicMaterial({ color: '#ffd23a', transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 }), zf = zm.clone(); zf.opacity = .16; const pl = (w, l, x, z, m) => { const q = new T.Mesh(new T.PlaneGeometry(w, l).rotateX(-Math.PI / 2), m); q.position.set(x, .04, z); zone.add(q); }; pl(3.6, 20, 0, 0, zf); pl(.18, 20, -1.8, 0, zm); pl(.18, 20, 1.8, 0, zm); pl(3.6, .3, 0, 10, zm); pl(3.6, .18, 0, -10, zm);
  const pin = new T.Mesh(new T.OctahedronGeometry(.9, 0), new T.MeshBasicMaterial({ color: '#ffd23a' })); pin.position.y = 7; zone.add(pin); zone.pin = pin; scene.add(zone);
  for (let i = 0; i < 16; i++) { const m = new T.Mesh(new T.IcosahedronGeometry(.16, 0), new T.MeshBasicMaterial({ color: '#8b8b88', transparent: true, opacity: 0, depthWrite: false })); m.userData.t = 9; scene.add(m); smoke.push(m); }
  spot = new T.SpotLight('#ffeec8', 0, 60, .62, .6, 1.2); scene.add(spot, spot.target);
  for (const id in CFG.STOPS) { stopsState[id] = { wait: [], refill: 0 }; }
  const mb = { rushTip: () => UI.toast(RUSH_TIP, 'good'), cam: y => { if (camMode === 0 && !orbit.drag) { orbit.yaw = damp(orbit.yaw, y, 2.5, 1 / 60); orbit.idle = 0; } }, scene, st, bus: () => bus, waiter: (e, o) => waiter(e, o), getOn, letOff, stepOut, goIn: (p, cb) => goIn(p, cb), restStep, onHw, stopped, store, route: () => [path, pathIdx], path: () => { path = null; }, lock: () => { locked2 = true; }, board: v => { if (v > 0) boardT = v; else boardT += v; }, boardT: () => boardT, again: k => finishMission(k), earn: (n, why, quiet) => earn(n, why, quiet) }; CHAIN.bind(mb); WALK.bind(mb); RESCUE.bind(mb); STORY.bind(mb); EVENTS.bind(Object.assign({ fine }, mb));
  UI.init(); RIDE.init(); resize(); addEventListener('resize', resize); { const r = $('seat'); r.value = seatK() * 100; r.oninput = () => setSeat(r.value / 100, true); const y = $('seatY'); y.value = seatY() * 100; y.oninput = () => setSeatY(y.value / 100, true);
  { const r = document.getElementById('steerK'), t = document.getElementById('steerT'), show = () => { t.textContent = r.value + '%'; }; r.value = Math.round(steerK() * 100); show(); r.oninput = () => { save.steerK = r.value / 100; show(); store(); }; } drawLoad(); drawMir(); drawSize(); if (save.load !== undefined && save.load !== 1) CITY.setLoad(save.load, CFG.PLACES.depot.x, CFG.PLACES.depot.z); } bindInput(); openGarage(true); let last = performance.now();
  const loop = now => { requestAnimationFrame(loop); const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; pace(raw); frame(dt); }; requestAnimationFrame(loop);
}
/* Слабый телефон: если кадров меньше 28 в секунду, картинка по шагам теряет чёткость, а в самом конце тени. 30 кадров — это режим экономии энергии, его не трогаем */
let sharp = 1.75, slow = 0, slowN = 0; function pace(dt) { if (mode !== 'drive' || api.paused || METRO.on || dt > .5) { slow = slowN = 0; return; } slow += dt; if (++slowN < 60 || slow < 2) return; const f = slow / slowN; slow = slowN = 0; if (f < .036) return; COUNTRY.lite(); const top = Math.min(devicePixelRatio, sharp); if (top > 1) { sharp = Math.max(1, top - .35); renderer.setPixelRatio(sharp); resize(); } else if (f > .045) shade(); }
/* Тени гасим, не выключая их у солнца: иначе видеокарта заново собирает все раскраски, и игра замирает на секунду */
function shade() { const S = CITY.env.sun.shadow, C = S.camera; if (!S.autoUpdate) return; C.left = C.bottom = -.01; C.right = C.top = .01; C.updateProjectionMatrix(); S.autoUpdate = false; S.needsUpdate = true; }
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); UI.resize && UI.resize(w, h); }
function frame(dt) {
  if (METRO.on) return; // едем в метро: город ждёт
  if (mode === 'train') { RIDE.frame(dt); return; }
  if (mode === 'garage') { SND.siren(false); UI.renderGarage(renderer, dt); SND.engine(0, 0, false); return; }
  SND.siren(st.siren && !paused); if (!paused) step(dt); updateCamera(dt); STORY.view(cam); seeBus(); if (camMode === 1 && bus) cabin(dt); document.body.classList.toggle('incab', camMode === 1); { const c = camMode === 1 && mode === 'drive' && !!bus && !!bus.car && !WALK.on, L = document.body.classList; L.toggle('carcab', c); CARCAB.shift(cam, c); L.toggle('carscr', c && !!bus.cab.ctl && !!bus.cab.ctl.scr); } renderer.setViewport(0, 0, innerWidth, innerHeight); WX.update(paused ? 0 : dt, cam, bus, st); COUNTRY.update(paused ? 0 : dt, cam.position); SEASON.update(paused ? 0 : dt, cam, scene, bus, st); if (bus) { bus.wiping = !!st.wip; CAB.wetSides(bus, WX.rain, WX.snow, paused ? 0 : dt); } if (camMode === 1) CAB.mirrors(bus, cam, renderer, scene); renderer.render(scene, cam); if (camMode === 1 && bus && save.mir && !WALK.on) CAB.screenMirrors(bus, save.mir, renderer, scene, mirPlace); UI.hud(api, dt);
}
/* Приборы и зеркала, пока смотрим из кабины */
function cabin(dt) {
  const s = bus.spec, k = Math.abs(st.v) * 3.6, bl = performance.now() % 740 < 370, t = task, tg = t && target(), left = path && path[pathIdx] ? path[pathIdx].left : 0, C = CITY.E.clock || '', now = new Date();
  (bus.car ? bus.dash : d => CAB.update(bus, d, paused ? 0 : dt))({ k, lim: speedLim(), fuel: save.free || relax() ? 100 : fuelOf(s.id), thr: input.up ? 1 : 0, brake: !!(input.down || input.hand), door: st.doorOpen, lights: st.lights, salon: st.salon, hazard: st.hazard, beacon: st.beacon, wip: st.wip, wsp: st.wsp, garland: !save.noGarland, cab: st.cabl, fan: st.fan, rain: WX.rain, snow: WX.snow, cond: save.free ? 100 : condOf(s.id), hold: st.holdOpen, doors: bus.doorPts.map((_, i) => { const n = bus.doorOrder[i], v = st.doorK[n]; return { sel: st.doorSel[n], st: v > .95 ? 2 : v > .03 ? 1 : 0 }; }), turn: st.turn, L: (st.turn < 0 || st.hazard) && bl, R: (st.turn > 0 || st.hazard) && bl, acc: st.acc || 0, lat: (st.v * st.v * Math.tan(st.steer) / turnWb()) || 0, steer: st.steer, radio: save.radio < 0 ? '' : RADIO.name, need: document.getElementById('bDoors').classList.contains('need'), clock: C || [now.getHours(), now.getMinutes()].map(v => String(v).padStart(2, '0')).join(':'), kind: 'Следующая', name: tg && tg.name || 'В парк', dist: left > 12 ? Math.round(left / 10) * 10 + ' м' : 'на месте', pax: s.cap ? `В салоне ${st.pax} из ${s.cap}` : '' });
}
function step(dt) {
  const Q = CONTROL.on, w = WALK.on || Q ? Object.assign({}, input) : null; if (w) { for (const k in input) input[k] = 0; if (Q) CONTROL.pilot(input, dt); else input.hand = 1; } const pu = !w && task && (task.type === 'pupil' || task.ex) && !seq ? Object.assign({}, input) : null; if (pu) PUPIL.pilot(dt, input, pu); drive(dt); if (pu) { Object.assign(input, pu); st.auto = undefined; } if (Q) { Object.assign(input, w); CONTROL.walk(dt, w); } else if (w) { Object.assign(input, w); WALK.step(dt, w); obs = obs.concat({ x: WALK.pos.x, z: WALK.pos.z, y: WALK.pos.y }); }
  CITY.update(dt, WALK.on ? { x: WALK.pos.x, y: WALK.pos.y, z: WALK.pos.z, h: WALK.pos.h, v: 0, prio: EVENTS.prio() } : bus ? { x: st.x, y: st.y, z: st.z, h: st.h, v: st.v, prio: prio().concat(EVENTS.prio()) } : { x: 0, z: 0 }, obstacles().concat(park && CITY.isStreet(park.hit.x, park.hit.z) ? [-1, 1].map(k => ({ x: park.hit.x + park.hit.s * k * park.hit.d * .6, z: park.hit.z + park.hit.c * k * park.hit.d * .6, y: park.s.y })) : [], CHAIN.convoy(dt), STORY.follow(), EVENTS.obst(), TAXI.obst())); { const w = +st.wip || 0; st.wt = w === 1 ? ((st.wt || 0) + dt) % 3.6 : 0; const on = w > 1 || w === 1 && st.wt < .3, k = dt * (w === 3 ? 1.9 : 1); /* 1 — взмах с паузой, 2 — обычная скорость, 3 — быстрая */ if (bus.car) bus.wipe(on, k); else CAB.wipe(bus, on, k); } tasks(dt); EVENTS.tick(dt); effects(dt);
}

/* Спецсигнал: с маячками уступают вблизи, с сиреной издалека */
const special = () => !!(bus && bus.spec.signal && st.beacon), prio = () => { const k = st.quack > 0; if (!special() && !k) return []; const r = Math.max(special() ? st.siren ? 75 : 32 : 0, k ? 48 : 0), l = CHAIN.lead(), q = [{ x: st.x, z: st.z, h: st.h, r, q: k }]; if (l) q.push({ x: l.x, z: l.z, h: l.h, r }); return q; };
/* Год на улице: автобус не выедет раньше, чем его сделали. В более поздние годы можно, миссии всегда в своей эпохе */
/* Каждый автобус ездит в своём времени */ const eraFor = id => CFG.BUSES[id].car ? NIVA.eraOf(id, save.walkEra || 'y2020') : CFG.BUSES[id].city || CFG.BUSES[id].era; let lineEra = null; const eraNow = () => lineEra || bus.spec.era;
/* ---------- Гараж ↔ улица ---------- */
/* Прогулка: без маршрута, штрафов, расхода и ремонта */
const relax = () => !!(task && task.type === 'free'), R0 = () => bus.rad || 1.2;
/* Вторая машина стоит рядом и ждёт. Пересел — машины меняются ролями */
let park = null;
function unpark() { if (!park) return; const i = CITY.colliders.indexOf(park.hit); if (i >= 0) CITY.colliders.splice(i, 1); scene.remove(park.bus.root); park.bus.dispose(); park = null; }
function settle() { const b = park.bus, s = park.s, m = b.zF - b.fullLen / 2, h = park.hit; Object.assign(h, { x: s.x + Math.sin(s.h) * m, z: s.z + Math.cos(s.h) * m, w: b.w / 2, d: b.fullLen / 2, c: Math.cos(s.h), s: Math.sin(s.h), r: Math.hypot(b.w, b.fullLen) / 2, lvl: s.y > 2.5 ? 'up' : 'down' }); b.root.position.set(s.x, s.y, s.z); b.root.rotation.order = 'YXZ'; b.root.rotation.y = s.h; }
function swap() {
  if (!park) return; const o = park.bus, s = park.s; st.doorOpen = st.holdOpen = false; st.door = st.hold = 0; st.doorK = st.doorK.map(() => 0); st.v = 0; st.turn = 0; st.hazard = false; bus.setDoors(st.doorK); bus.setHold(0); bus.setBrake(false); bus.setTurn(false, false); bus.setReverse(false); if (bus.hasBeacon) bus.setBeacon(false, false); st.beacon = st.siren = st.revOn = false;
  park.bus = bus; park.s = Object.assign({}, st); Object.assign(st, s); bus = o; settle(); path = null; lastEdge = onRail = 0; camH = st.h; camV = camS = 0; camPos.set(1e4, 0, 0); SND.setKind(bus.spec.engine); UI.car(); WALK.paint();
}
/* Место у тротуара: point(ребро, смещение) → координаты задней оси */
const kerb = (e, b) => { const p = CITY.point(e, CITY.curb(e) + 1.35), m = (b.zF + b.zR) / 2, x = p.x - Math.sin(p.h) * m, z = p.z - Math.cos(p.h) * m; return { x, z, h: p.h, psi: p.h, v: 0, steer: 0, sv: 0, y: CITY.lift(x, z, p.y || 0) + .13, yb: .13, roll: 0, pitch: 0 }; };
/* Машины дяди Вани: «Нива», «Калина» и «Гранта» открываются за миссии, «Жигули» за четыре сюжета, «Волга» за шесть. Кто открыл раньше, у того остаются */
const CARN = { zhiguli: 4, volga: 6 }, CARM = { niva: 'crew', kalina: 'school', granta: 'wedding' }; if (!save.cars) save.cars = save.car || save.walkEra ? { niva: 1, zhiguli: 1, volga: 1 } : {};
const sagasDone = () => { const p = save.story && save.story.pages || []; return STORY.sagas.filter(g => !g.side && g.list.every(k => p.includes(STORY.page(k)))).length; };
function carOpen(id) { if (save.free || save.cars[id]) return true; if (CARM[id] ? !(save.marks || {})[CARM[id]] : sagasDone() < CARN[id]) return false; save.cars[id] = 1; store(); return true; }
function addCar(id) { NIVA.now = eraNow(); const b = BUS.build(id, livOf(id)); scene.add(b.root); b.driver.visible = false; b.setLights(false); park = { bus: b, hit: {}, s: Object.assign({}, st, kerb(CITY.shift(CFG.PLACES.depot, bus.fullLen / 2 + 7), b), { doorSel: [true], doorK: [0], doorOpen: false, holdOpen: false, lights: st.lights, salon: false, pax: 0, wip: false }) }; b.setLights(park.s.lights); CITY.colliders.push(park.hit); settle(); }
/* Ваня далеко ушёл: друг подгоняет личную машину к ближайшей обочине */
function callCar(metro) {
  if (seq) return; const c = bus.car ? bus : park && park.bus.car ? park.bus : null; if (!c) { if (!metro) UI.hint('Личной машины сейчас нет', 1.5); return; } const P = WALK.pos; let best = null;
  for (const [a, b] of CITY.edges) for (const [q, w] of [[a, b], [b, a]]) { if (CITY.isHw(q, w)) continue; const L = CITY.edge(q, w).L; for (let s = 24; s < L - 24; s += 6) { const e = { a: q, b: w, t: s / L }, p = CITY.point(e, CITY.curb(e) + 1.35), d = Math.hypot(p.x - P.x, p.z - P.z); if (d < 4 || best && d >= best.d || CITY.colliders.some(k => !k.off && k !== (park && park.hit) && CITY.inBox(k, p.x, p.z, 2.3))) continue; best = { d, e }; } }
  if (metro) { const o = c === bus ? st : park.s; if (Math.hypot(o.x - P.x, o.z - P.z) < 45) return; } // машина и так рядом
  if (!best) return; const k = kerb(best.e, c); CITY.clearAround(k.x, k.z, 9); if (c === bus) { Object.assign(st, k, { doorOpen: false }); lastEdge = null; } else { Object.assign(park.s, k); settle(); } if (metro) return `${c.spec.name} ждёт ${best.d > 12 ? 'в ' + Math.round(best.d / 5) * 5 + ' метрах' : 'рядом'}, жёлтая точка на карте`; SND.horn(); UI.toast(`${c.spec.name} подогнали: она ${best.d > 12 ? 'в ' + Math.round(best.d / 5) * 5 + ' метрах, жёлтая точка на карте' : 'рядом'}`, 'good');
}
function setBus(id) {
  unpark(); if (bus) { scene.remove(bus.root); bus.dispose(); } if (CFG.BUSES[id].car) NIVA.now = eraNow(); bus = BUS.build(id, livOf(id)); if (!bus.car) STORY.deco(bus); st.beacon = st.siren = false; st.thr = 0; scene.add(bus.root); SND.setKind(bus.spec.engine); SND.setVoice(eraNow() === 'ussr' ? 'old' : 'new'); SND.hush(); st.pax = 0; st.bags = st.bagV = st.grab = 0; st.doorOpen = false; st.door = 0; st.doorSel = bus.doorPts.map(() => true); st.doorK = bus.doorPts.map(() => 0); st.panto = 0; st.fix = st.atSto = st.plug = false; YARDS.hose(false); st.holdOpen = false; st.hold = 0; st.turn = 0; st.hazard = false; st.rev = 0; CHAIN.reset(); st.lights = CFG.eraOf(eraNow(), dark).night > .5; st.salon = !dark && st.lights; bus.setSalon(st.salon, st.lights); bus.setLights(st.lights); bus.setCabin(camMode === 1); WALK.off(); WALK.paint();
  const n = CFG.eraOf(eraNow(), dark).night; if (n > .5) for (const m of bus.M.walls) { m.emissive.set(m.map ? '#ffffff' : m.color); m.emissiveMap = m.map; m.emissiveIntensity = dark ? .3 : .55; m.needsUpdate = true; } // чтобы фирменный цвет читался в сумерках
}
/* Пересесть на электричку: автобус убираем, город остаётся */
function enterTrain() { WALK.off(); unpark(); SND.hush(); RADIO.stop(); SND.engine(0, 0, false); SND.siren(false); if (task) clearPeople(); if (bus) bus.root.visible = false; task = null; seq = null; path = null; run = null; zone.visible = false; arrows.count = 0; for (const s of smoke) s.visible = false; mode = 'train'; paused = false; document.body.dataset.mode = 'train'; store(); }
function openGarage(first) { if (cam) CARCAB.shift(cam, false); TAXI.clear(); WALK.off(); unpark(); document.body.classList.remove('stroll'); if (mode === 'train') { RIDE.drop(); cam.near = 0; for (const s of smoke) s.visible = true; } SND.hush(); RADIO.stop(); if (mode === 'drive') station(0, true); if (mode === 'drive') { clearPeople(); store(); } mode = 'garage'; task = null; seq = null; document.body.dataset.mode = 'garage'; UI.openGarage(first); }
function spawn(place) { const p = CITY.point(place, CITY.laneOf(place)), back = (bus.zF + bus.zR) / 2; Object.assign(st, { x: p.x - Math.sin(p.h) * back, z: p.z - Math.cos(p.h) * back, h: p.h, psi: p.h, v: 0, steer: 0, sv: 0, y: CITY.HE(place.a || [0, 0], place.b || [0, 1], place.a ? place.t * CITY.edge(place.a, place.b).L : 0) }); CITY.clearAround(p.x, p.z); camV = camS = 0; camH = st.h; camPos.set(st.x - Math.sin(st.h) * 18, 7, st.z - Math.cos(st.h) * 18); orbit.yaw = orbit.pitch = 0; lastEdge = null; path = null; }
/* Спецмашины недолго продавались отдельно: у кого есть обычный автобус этой модели, тому возвращаем деньги */
{ const was = { pazcrew: 5000, pazpost: 5000, pazritual: 6000, pazmed: 7000, pazwork: 7000, pazschool: 8000, pazfire: 12000, pazmchs: 14000, pazpolice: 16000, pazwed: 18000, paztour: 20000, pazconvoy: 22000, ikarusinter: 34000, aerobus: 60000, rzdbus: 85000 }; let back = 0; for (const id in was) if (save.owned[id] && save.owned[CFG.BUSES[id].base]) { delete save.owned[id]; back += was[id]; } if (back) { save.money += back; store(); setTimeout(() => UI.toast('Вернули за автобусы для миссий: ' + rub(back), 'good'), 1500); } }
/* Машина своя: куплена она или обычный автобус той же модели, свободный режим, учебная или её миссию уже проходили раньше */
function owns(id) { if (CFG.BUSES[id].car) return true; const m = CFG.BUSES[id].mission; if (m && CFG.MISSIONS[m].story) return STORY.unlocked(m); return !!(save.free || save.owned[id] || save.owned[CFG.BUSES[id].base] || m && (m === 'learn' || CFG.MISSIONS[m].teach || (save.marks || {})[m])); }
/* Раскраски готовим под заставкой: иначе первый въезд в лес или в город останавливает игру на секунду */
function warm() { renderer.compile(scene, cam); setTimeout(() => { for (const p of renderer.info.programs) p.getUniforms(); }, 500); }
function startLine(id, mission, how) {
  if (!mission && !how && (save.stroll || CFG.BUSES[id].car)) how = 'ride'; if (mission) how = '';
  if (!owns(id)) { if (/^story/.test(mission)) return; UI.toast(`Сначала купите ${CFG.BUSES[CFG.BUSES[id].base || id].name}`, 'bad'); return; }
  TAXI.clear(); SND.init(); const spec = CFG.BUSES[id], from = CITY.era, was = CITY.dark, first = !bus; dark = mission ? !!CFG.MISSIONS[mission].night : !!save.night; if (!mission) save.cur = id; const era = lineEra = mission && CFG.MISSIONS[mission].era || eraFor(id); setBus(id); CITY.bayEra(era); WX.set(mission === 'learn' || mission && CFG.MISSIONS[mission].teach || mission && CFG.MISSIONS[mission].story ? 'clear' : save.weather || 'auto', true); SEASON.start(mission); st.wip = st.fan = false; run = null; spawn(CFG.PLACES.depot); leftDepot = false; clearPeople();
  const go = () => { CITY.setEra(era, dark); COUNTRY.setEra(CFG.ERAS[era].year, dark ? 1 : 0); RAILWAY.works(!!(mission && CFG.MISSIONS[mission].works), CITY.trains); CITY.clearAround(st.x, st.z); UI.theme(era, dark); if (mission) startMission(mission); else if (how) startFree(how); else startRoute(); warm(); };
  mode = 'drive'; paused = false; RADIO.start(save.radio === undefined ? 0 : save.radio); document.body.dataset.mode = 'drive'; UI.closeGarage(); store();
  void spec; if (first || from !== era || was !== dark) UI.eraSplash(first ? null : from, era, go, how && 'Выходим на прогулку', mission && CFG.MISSIONS[mission].year); else go();
}
function startFree(how) {
  task = { type: 'free', t: 0, near: '', cd: 0 }; run = null; document.body.classList.add('stroll'); path = null; const H = window.HOME && HOME.start(bus); if (H) { Object.assign(st, H); CITY.clearAround(st.x, st.z, 14); camV = camS = 0; camH = st.h; camPos.set(st.x - Math.sin(st.h) * 18, 7, st.z - Math.cos(st.h) * 18); orbit.yaw = orbit.pitch = 0; lastEdge = null; } for (const id in CFG.STOPS) fillStop(id, false); st.pax = 0; bus.setRiders(0); if (!bus.car) { bus.setBoard('', 'Не в рейсе'); const mine = ['volga', 'zhiguli', 'niva'].filter(carOpen), id = mine.includes(save.car) ? save.car : mine[0]; if (id) { addCar(id); if (H) { Object.assign(park.s, HOME.start(park.bus, 1)); settle(); } } } else save.car = bus.spec.id;
  UI.car(); if (how === 'foot') WALK.toggle(); UI.toast(how === 'foot' ? 'Гуляйте где хотите. Enter у машины — сесть за руль' : `Едьте куда хотите: ни заданий, ни штрафов.${bus.car ? '' : ' Личная машина стоит ' + (H ? 'рядом' : 'у обочины')}`);
}
let spots = null; function nearStop(x, z) { if (!spots || spots.open !== CITY.open) { spots = []; spots.open = CITY.open; for (const id in CFG.STOPS) { const e = CFG.STOPS[id]; if (e.neu && !CITY.open || e.rest) continue; try { const p = CITY.point(e, CITY.laneOf(e)); spots.push({ n: e.name, x: p.x, z: p.z }); } catch (q) { void q; } } } let b = null; for (const s of spots) { const d = Math.hypot(s.x - x, s.z - z); if (!b || d < b.d) b = { d, n: s.n }; } return b; }
function startRoute() {
  if (bus.livery.aero && save.route !== '20') { save.route = '20'; UI.toast('Автобусы «Аэроэкспресс» ходят только в аэропорт: маршрут № 20'); }
  if ((CFG.ROUTES[save.route].since || 0) > CFG.ERAS[CITY.era].year) { save.route0 = save.route; save.route = '1'; UI.toast('Маршрут № ' + save.route0 + ' открывается с 2000 года, пока едем по кольцевому № 1'); }
  const r = CFG.ROUTES[save.route]; task = { type: 'route', r, i: 0, earned: 0, done: 0 };
  for (const id in CFG.STOPS) fillStop(id, r.stops.includes(id)); const e = CITY.edgeAt(st.x, st.z, st.h); let best = 1e9; r.stops.forEach((s, i) => { const p = CITY.plan(st.x, st.z, st.h, stopOf(s)); if (p && p[0].left < best) { best = p[0].left; task.i = i; } }); void e;
  task.start = task.i; board(); path = null; setTimeout(() => { if (task && task.r === r) SND.say('r' + r.num); }, 1500); UI.toast(`Маршрут № ${r.num} «${r.name}». Следуйте по стрелкам к остановке «${target().name}»`); if (dark) setTimeout(() => UI.toast('Ночной рейс: билет в полтора раза дороже, если в салоне горит свет. Клавиша K', 'good'), 2600);
}
function board() { if (task.type !== 'route') return; const e = CFG.STOPS[endOf(task.r, task.i)]; bus.setBoard(task.r.num, e.end || e.name); }
// конечная, к которой едем: до неё табло не меняется, после неё — обратное направление
function endOf(r, i) { const s = r.stops; for (let k = 0; k < s.length; k++) if (r.ends.includes(s[(i + k) % s.length])) return s[(i + k) % s.length]; return s[i]; }
function fillStop(id, on) {
  const s = stopsState[id]; for (const p of s.wait) p.dead = true; s.wait = []; const way = CFG.STOPS[id].rest; if (!on || way && parks()) return; const e = stopOf(id), n = way ? 1 + Math.floor(Math.random() * 3) : (dark ? 3 : 4) + Math.floor(Math.random() * (dark ? 5 : 6));
  for (let i = 0; i < n; i++) { const p = CITY.point(CITY.shift(e, (Math.random() - .35) * 8), CITY.curb(e) + 1.1 + Math.random() * 2.2); s.wait.push(CITY.person({ st: 'wait', y: padY(e), x: p.x, z: p.z, h: Math.atan2(-p.d.rx, -p.d.rz) + (Math.random() - .5), bag: save.route === '101' && Math.random() < .65 })); }
}
function clearPeople() { if (task && task.type === 'chain') CHAIN.drop(task); if (task && task.type === 'rescue') RESCUE.drop(task); if (task && task.type === 'story') STORY.drop(task); for (const id in stopsState) { for (const p of stopsState[id].wait) p.dead = true; stopsState[id].wait = []; } for (const k of kids) for (const p of k.wait) p.dead = true; kids = []; for (const p of CITY.crowd) if (p.st === 'go') p.dead = true; }

const padY = e => e.neu ? .39 : e.pad ? CFG.PADS[e.pad].kind === 'term' ? .43 : .26 : 0;
/* Круиз-контроль: у автобусов и машин, которые появились в 2000 году и позже */
function canCruise() { if (!bus) return false; const s = bus.spec, I = bus.car && window.NIVA && NIVA.info(s.id, NIVA.eraOf(s.id, save.walkEra || 'y2020')), m = /\b(?:19|20)\d\d\b/.exec(I && I.years || s.years || ''); return (m ? +m[0] : CFG.ERAS[s.era].year) >= 2000; }
/* ---------- Физика ---------- */
const onHw = () => { const e = CITY.edgeAt(st.x, st.z, st.h); return !!e && CITY.isHw(e.a, e.b); };
function samples() { const r = [], add = (x, z, h, a, b, tr) => { const E0 = bus.truck ? 1.02 : bus.car ? .82 : 1.15, n = Math.max(bus.car ? 3 : 2, Math.round((b - a) / 2.2)); for (let i = 0; i < n; i++) { const q = lerp(a + E0, b - E0, i / (n - 1)); r.push({ x: x + Math.sin(h) * q, z: z + Math.cos(h) * q, q, tr }); } }; add(st.x, st.z, st.h, bus.zR, bus.zF); if (bus.trailer) { const hx = st.x + Math.sin(st.h) * bus.trailer.zH, hz = st.z + Math.cos(st.h) * bus.trailer.zH; add(hx, hz, st.psi, bus.trailer.zR, -.6, true); } return r; }
/* Пробег считаем за рулём чего угодно, а 10 ₽ за каждые 2 км платят только таксисту на смене */
const KM2 = 2000; let odoS = 0; function odometer(m) { save.odo = (+save.odo || 0) + m; if (TAXI.shift && TAXI.shift.car === bus) { const was = +save.odoTaxi || 0; save.odoTaxi = was + m; if (Math.floor(save.odoTaxi / KM2) > Math.floor(was / KM2)) { save.money += 10; store(); SND.coin(); UI.toast(`Ещё 2 км в такси: +${rub(10)}`, 'good'); odoS = 0; return; } } if ((odoS += m) > 400) { odoS = 0; store(); } }
let obs = []; const obstacles = () => obs;
function drive(dt) {
  if (!bus) return; if (st.quack > 0) st.quack -= dt; const spec = bus.spec, id = spec.id, cond = relax() ? 100 : condOf(id), fuel = relax() ? 100 : fuelOf(id); if (bus.car && st.doorOpen && !WALK.on && ((st.dt = (st.dt || 0) + dt) > .9 || input.up)) { st.doorOpen = false; st.dt = 0; SND.door(); } let thr = Math.min(1, input.up), brk = Math.min(1, input.down);
  const locked = seq || belts > 0 || locked2 || st.panto > .04; locked2 = false; if (locked) { thr = 0; brk = 1; }
  if (st.panto > .04) { if (input.up && !(task && task.steps && st.plug)) st.unplug = true; if (input.up) UI.hint('Пантограф поднимается', .4); thr = 0; }
  if (thr && st.holdOpen) { thr = 0; UI.hint('Сначала закройте багажник: клавиша R', 1.2); }
  if (thr && st.doorOpen) { thr = 0; UI.hint('Сначала закройте двери — клавиша F', 1.2); }
  if (fuel <= 0) { thr = 0; }
  /* Круиз держит скорость сам. Газ прибавляет, и круиз запоминает новую; тормоз, ручник, двери и остановка выключают */
  if (st.cru) { if (brk || input.hand || st.doorOpen || st.holdOpen || fuel <= 0 || st.v < 4.5 || CONTROL.on || st.auto !== undefined || !canCruise()) { st.cru = 0; if (!locked) UI.hint('Круиз выключен', 1); } else if (thr) st.cru = Math.max(st.cru, st.v); else thr = clamp((st.cru - st.v) * .9, .001, 1) * (st.v > st.cru + .3 ? 0 : 1); }
  const soft = task && task.m && task.m.smooth; st.thr = soft ? clamp((st.thr || 0) + (thr ? dt * .42 : -dt * 1.2), 0, 1) : thr; if (soft && thr) thr = .25 + .75 * st.thr; // в спецконвое педаль газа набирает ход постепенно
  const vmax = spec.vmax / 3.6 * (cond < 30 ? .55 : 1), v0 = st.v; let a = 0;
  if (thr) a += st.v < -.2 ? 7 : thr * spec.acc * 1.45 * Math.min(1, WX.grip + .15) * Math.max(0, 1 - Math.pow(Math.max(0, st.v) / vmax, 1.7)) * (cond < 30 ? .7 : 1);
  if (!brk || locked || st.doorOpen || st.v > .15) st.rh = 0; else if (st.v > -.15) st.rh = (st.rh || 0) + dt; const back = st.rh >= 1 || st.v < -.15; // задний ход включается, если на стоянке держать тормоз секунду
  st.lat = Math.abs(st.v * st.v * Math.tan(st.steer) / turnWb()); st.brk = brk ? Math.min(1, padOn() && !soft ? Math.max(.6, st.brk || 0) + dt * 1.2 : (st.brk || 0) + dt * (soft ? .6 : 1.1)) : 0; if (brk) { if (st.v > .15) a -= (2.6 + 4.6 * st.brk) * brk * WX.grip; else if (back && !locked && !st.doorOpen && !st.holdOpen && fuel > 0) a -= st.v > -3.4 ? 1.6 : 0; }
  st.v += a * dt; if (locked && st.v < .2) st.v = Math.max(0, st.v - 7 * dt) * (st.v > 0 ? 1 : 0);
  /* Торможение мотором: газ отпущен, передача включена. Чем выше обороты, тем сильнее; электробус при этом заряжается */
  { const go = !thr && !brk && !input.hand && fuel > 0 && st.v > 1.6, g = st.v < 4 ? 0 : st.v < 8 ? 1 : st.v < 13 ? 2 : 3, lo = [0, 4, 8, 13][g], hi = [4, 8, 13, 28][g]; st.eb = damp(st.eb || 0, go ? (.4 + .45 * Math.min(1, (st.v - lo) / (hi - lo))) * (soft ? .4 : 1) : 0, go ? 2.6 : 9, dt); }
  const drag = input.hand ? 9.5 : (!thr && !brk ? .7 + st.eb : brk && !back && st.v < .16 ? 3 : .05); if (!thr || input.hand) st.v -= clamp(st.v, -drag * dt, drag * dt); if ((st.doorOpen || st.holdOpen) && Math.abs(st.v) < .6) st.v = 0;
  const off = !CITY.isRoad(st.x + Math.sin(st.h) * bus.wb * .5, st.z + Math.cos(st.h) * bus.wb * .5), cap = spec.awd ? 13 : 6.5; if (off && !st.wasOff) curbHit(); st.wasOff = off; if (off && Math.abs(st.v) > cap) st.v = damp(st.v, Math.sign(st.v) * cap, 2.5, dt);
  st.acc = (st.v - v0) / dt; ride(dt, brk && !locked);
  const sm = lerp(.8, .085, clamp(Math.abs(st.v) / 22, 0, 1) ** .74), V = Math.abs(st.v), KS = steerK(), top = Math.min(.8, sm * lerp(1, KS ** .8, clamp(V / 7, 0, 1)), Math.atan(5.2 * clamp(KS ** .6, .5, 1.35) * turnWb() / Math.max(1, V * V))), want = CONTROL.on ? CONTROL.steer : st.auto === undefined ? (input.left - input.right) * top : clamp(st.auto, -top, top); // st.auto — руль ученика в «Новом поколении»
  // руль отзывчивый: на перекрёстке полный угол примерно за полсекунды, на ходу чуть спокойнее; трогается и останавливается без рывка
  { const pad = padOn() && st.auto === undefined && !CONTROL.on ? 3 : 1, K = KS ** 1.3 * pad, R = K * lerp(2, .8, clamp(V / 18, 0, 1)) * (want * st.steer <= 0 ? 1.25 : 1), q = clamp((want - st.steer) * 7 * Math.min(1.8 * pad, K), -R, R); st.sv = (st.sv || 0) + (q - (st.sv || 0)) * (1 - Math.exp(-14 * Math.max(1, K) * dt)); st.steer += st.sv * dt; if (!want && Math.abs(st.steer) < .002 && Math.abs(st.sv) < .01) st.steer = st.sv = 0; }
  const dh = st.v * Math.tan(st.steer) / turnWb() * dt; { const p = bus.g && bus.g.agile ? bus.wb * .09 : 0; if (p) { st.x -= (Math.sin(st.h + dh) - Math.sin(st.h)) * p; st.z -= (Math.cos(st.h + dh) - Math.cos(st.h)) * p; } } st.h = wrap(st.h + dh); st.x += Math.sin(st.h) * st.v * dt; st.z += Math.cos(st.h) * st.v * dt; odometer(Math.abs(st.v) * dt);
  if (bus.trailer) { const t = bus.trailer; st.psi += Math.sin(wrap(st.h - st.psi)) * st.v / -t.axle * dt - dh * (-t.zH) / -t.axle * Math.cos(wrap(st.h - st.psi)); st.psi = st.h - clamp(wrap(st.h - st.psi), -.95, .95); }
  // топливо и износ
  if (!save.free && !relax()) { const use = Math.abs(st.v) * dt / CFG.FULL_RANGE * 100 * (.55 + thr * .75) * (onHw() ? .5 : 1); let f = fuel - use; if (spec.electric && st.v > 2 && (brk || st.eb > .1)) f += st.v * dt / CFG.FULL_RANGE * (brk ? 70 : 60 * st.eb); save.fuel[id] = clamp(f, 0, 100); save.cond[id] = clamp(cond - Math.abs(st.v) * dt * .0011, 0, 100); }
  if (!relax() && fuel > 0 && save.fuel[id] <= 0) { UI.toast(spec.electric ? 'Батарея разряжена. Вызовите эвакуатор — клавиша T' : 'Бак пуст. Вызовите эвакуатор — клавиша T', 'bad'); SND.bad(); }
  collide(dt); redLight(); crossing(dt); const rough = off && !CITY.padAt(st.x + Math.sin(st.h) * bus.wb * .5, st.z + Math.cos(st.h) * bus.wb * .5, 5);
  // положение модели
  const [l0, s0] = under(0), [l1, s1] = under(bus.wb); if (st.px === undefined || Math.hypot(st.x - st.px, st.z - st.pz) > 4 || st.yb0 !== st.yb) { st.yb = s0; st.yf = s1; } st.px = st.x; st.pz = st.z; st.yb = damp(st.yb, s0, 9, dt); st.yf = damp(st.yf, s1, 9, dt); st.yb0 = st.yb; st.y = st.yb + l0; bus.root.rotation.order = 'YXZ'; bus.root.rotation.x = -Math.atan2(l1 + st.yf - l0 - st.yb, bus.wb); st.roll = damp(st.roll, clamp(st.v * dh / Math.max(dt, .001) * .008, -.05, .05), 4, dt); st.pitch = damp(st.pitch, clamp(st.acc * .0045, -.035, .028), 5, dt);
  bus.root.position.set(st.x, st.y + (rough ? Math.sin(performance.now() * .02) * .012 * Math.min(1, Math.abs(st.v) / 5) : 0), st.z); bus.root.rotation.y = st.h; bus.body.rotation.set(-st.pitch, 0, -st.roll);
  for (const w of bus.wheels) { w.spin.rotation.x += st.v * dt / w.r; if (w.steer) { const q = bus.car ? st.steer : clamp(st.steer, -.6, .6); w.g.rotation.y = w.k === undefined ? q : Math.atan(Math.tan(q) * w.k); } /* у многоосных каждая ось встаёт по своей дуге, задняя в обратную сторону */ } bus.steerWheel.rotation.z = (bus.car ? 1 : -1) * st.steer * 5; /* у легковых и грузовых колесо руля смотрит на водителя, у автобусов от него */ if (bus.trailer) bus.trailer.set(wrap(st.psi - st.h));
  { let lo = 1, hi = 0; st.doorK.forEach((v, i) => { const on = st.doorOpen && st.doorSel[i]; v = st.doorK[i] = clamp(v + (on ? 1 : -1) * dt * 1.7, 0, 1); if (on) lo = Math.min(lo, v); hi = Math.max(hi, v); }); st.door = st.doorOpen ? lo : hi; bus.setDoors(st.doorK); } if (bus.hasHold) { st.hold = clamp(st.hold + (st.holdOpen ? 1 : -1) * dt * 1.5, 0, 1); bus.setHold(st.hold); } bus.setBrake(brk && st.v > -.1 || input.hand); { const r = st.v < -.15 || (brk && back && !locked && st.v < .16 && !st.doorOpen && fuel > 0); if (r !== st.revOn) { st.revOn = r; bus.setReverse(r); } st.rev = clamp((st.rev || 0) + (st.v < -.3 ? dt * 3 : st.v > .25 || !brk ? -dt * 1.1 : 0), 0, 1); if (r && st.v < -.3 && (st.beep = (st.beep || 0) - dt) <= 0) { st.beep = 1; SND.beep(); } }
  blink += dt; const on = blink % .74 < .37; if (on !== lastBlink) { lastBlink = on; if (st.turn || st.hazard) SND.tick(on); } const all = st.hazard || bus.spec.school && st.doorOpen; bus.setTurn(on && (st.turn < 0 || all), on && (st.turn > 0 || all)); if (bus.hasBeacon) { const f = blink % .5 < .25; bus.setBeacon(st.beacon && f, st.beacon && !f); }
  /* Поворотник гаснет сам: после поворота в свою сторону или перестроения, когда руль снова прямо. Считаем по курсу автобуса, а не по углу руля: стик крутит плавно */
  if (st.turn !== st.sigT) { st.sigT = st.turn; st.sigA = st.sigM = st.sigW = st.sigS = 0; }
  if (st.turn) { const k = -st.turn; st.sigA += dh * k; st.sigM = Math.max(st.sigM, st.sigA); st.sigS += st.v * dt * Math.sin(st.sigA); st.sigW = Math.abs(st.steer) < .05 ? st.sigW + dt : 0; if (st.steer * k > .3 && st.v > .5) st.sigM = Math.max(st.sigM, .6); if (st.sigW > .25 && (st.sigM >= .6 || st.sigS > 1.8 && st.sigM > .07 && Math.abs(st.sigA) < .05)) st.turn = st.sigT = 0; }
  SND.engine(st.v, thr, fuel > 0, st.eb || 0); { const on = st.eb > .25; if (on !== st.ebOn) { st.ebOn = on; $('lE').classList.toggle('on', on); } } obs = samples(); for (const o of obs) o.y = st.y;
  if (xray > 0) { xray -= dt; if (xray <= 0) bus.setXray(false); }
}
/* Высота дороги под осью. Берём не точку, а отрезок по 2,4 м вперёд и назад: край двора и бордюр получаются пологим съездом, а не ступенькой.
   lo — низкий уступ Нового Города (асфальт выше газона на 26 см): его сглаживаем вместе с бордюром, а мосты и переезды остаются как есть */
const SPAN = [1, 2, 3, 4, 3, 2, 1];
function under(o) {
  const fx = Math.sin(st.h), fz = Math.cos(st.h); let l = 0, q = 0; SPAN.forEach((w, i) => { const d = o + (i - 3) * .8, x = st.x + fx * d, z = st.z + fz * d, g = CITY.lift(x, z, st.y || 0), lo = CITY.open ? clamp(Math.min(g, NEWCITY.RY) - XING.lift(x, z), 0, NEWCITY.RY) : 0; l += w * (g - lo); q += w * (lo + (CITY.isStreet(x, z) ? 0 : CITY.padAt(x, z) ? CITY.padH ? CITY.padH(x, z) : CITY.PADY : .15)); }); return [l / 16, q / 16];
}
function collide() {
  hitCd -= 1 / 60; const S = samples(), R = R0(), RC = R + .85; for (const s of S) {
    const push = (px, pz, hard, car) => { st.x += px; st.z += pz; const lx = Math.cos(st.h), lz = -Math.sin(st.h); if (!s.tr) st.h += (px * lx + pz * lz) * s.q / (bus.wb * bus.wb + 6) * .8; const l = Math.hypot(px, pz) || 1, im = Math.abs((px * Math.sin(st.h) + pz * Math.cos(st.h)) / l) * Math.abs(st.v); if (hitCd <= 0 && Math.abs(st.v) > 1.5) { const d = clamp(im * im * .16 + Math.abs(st.v) * .15, .5, 24); damage(d); hitCd = .8; if (car && performance.now() - (car.hitAt || -1e9) > 5000) { car.hitAt = performance.now(); fine(120, 'Столкновение с автомобилем'); } } st.v *= hard ? lerp(1, .15, clamp(im / 3, .1, 1)) : lerp(.985, .6, clamp(im / 3, 0, 1)); };
    for (const c of CITY.colliders) { if (c.off || c.lvl && (c.lvl === 'up') !== st.y > 2.5) continue; const X = s.x - c.x, Z = s.z - c.z; if (Math.abs(X) > c.r + R || Math.abs(Z) > c.r + R) continue; const u = X * c.c - Z * c.s, v = X * c.s + Z * c.c, dx = u - clamp(u, -c.w, c.w), dz = v - clamp(v, -c.d, c.d), d = Math.hypot(dx, dz); if (d >= R) continue; let pu, pv; if (d > .001) { pu = dx / d * (R - d); pv = dz / d * (R - d); } else if (c.w - Math.abs(u) < c.d - Math.abs(v)) { pu = Math.sign(u) * (c.w - Math.abs(u) + R); pv = 0; } else { pu = 0; pv = Math.sign(v) * (c.d - Math.abs(v) + R); } push(pu * c.c + pv * c.s, -pu * c.s + pv * c.c, true); }
    for (const c of CITY.cars) { const p = c.g.position; if (c.ghost > 0 || Math.abs(p.y - st.y) > 2.8 || Math.abs(p.x - s.x) > 10 || Math.abs(p.z - s.z) > 10) continue; for (const q of c.bus ? [-.38, -.13, .13, .38].map(k => k * c.L) : [-c.L * .27, c.L * .27]) { const cx = p.x + Math.sin(c.h) * q, cz = p.z + Math.cos(c.h) * q, dx = s.x - cx, dz = s.z - cz, d = Math.hypot(dx, dz); if (d < RC && d > .01) { if (Math.abs(st.v) < .6) { c.touch = (c.touch || 0) + 1 / 60; c.v = Math.min(c.v, 1.5); if (c.touch > 1.2) { c.touch = 0; c.ghost = 5; } continue; } c.stun = 3; push(dx / d * (RC - d) * .8, dz / d * (RC - d) * .8, false, Math.abs(st.v) > 1.5 && c); } } }
    if (Math.abs(st.v) > .8) for (const o of CITY.thin) if (!o.ta && !o.off && Math.abs(o.x - s.x) < 1.4 && Math.abs(o.z - s.z) < 1.4 && Math.hypot(o.x - s.x, o.z - s.z) < R - .05 + o.r) { const g = Math.sign(st.v); CITY.knock(o, Math.sin(st.h) * g, Math.cos(st.h) * g); damage(o.kind === 'lamp' ? 4 : 3); st.v *= .72; }
  }
  st.x = clamp(st.x, -380, 1190 + CITY.DX); st.z = clamp(st.z, -470 /* за кольцом в Журавлёвке */, CITY.open ? 690 : 400); pedCd -= 1 / 60;
  // пешеходы на зебре: отскакивают, а водителю — штраф
  if (Math.abs(st.v) > 1.2) for (const p of CITY.crowd) if (p.on) { const dx = p.x - st.x, dz = p.z - st.z, al = dx * Math.sin(st.h) + dz * Math.cos(st.h), la = dx * Math.cos(st.h) - dz * Math.sin(st.h); if (al > bus.zR - 1 && al < bus.zF + 1 + Math.abs(st.v) * .25 && Math.abs(la) < bus.w / 2 + .7) { p.hop = .5; p.hopTo = p.l + (la > 0 ? 1 : -1) * ((-Math.cos(CITY.at(p.a, p.b, p.s).h) * Math.cos(st.h) - Math.sin(CITY.at(p.a, p.b, p.s).h) * Math.sin(st.h)) > 0 ? 1 : -1) * 3; if (pedCd <= 0 && !(special() && st.siren)) { pedCd = 4; fine(200, 'Не пропустили пешехода'); } } }
}
function damage(d) { if (CONTROL.on) return; if (run) run.hit++; SND.crash(); st.shake = Math.min(1, d / 10); if (task && task.comfort !== undefined) task.comfort = Math.max(0, task.comfort - d * 1.5); if (save.free || relax()) return; const id = bus.spec.id, b = condOf(id); save.cond[id] = clamp(b - d, 0, 100); if (b >= 30 && save.cond[id] < 30) UI.toast('Автобус сильно повреждён и едет вполсилы. Загляните на ремонт в депо или на СТО', 'bad'); }
/* Пассажиры просят гнать: rush у миссии в config.js или у шага главы. На красный можно: штраф на 100 ₽ меньше и оценка за правила не страдает, на бордюрах никто не ворчит */
const RED = 150, RUSH_RED = RED - 100, RUSH_TIP = `Спешим! На красный можно: штраф ${RUSH_RED} ₽ вместо ${RED} ₽`;
const hurry = () => { if (!task || !task.m) return false; if (task.type !== 'story') return !!task.m.rush; const s = task.steps[task.i]; return !!(s && s.rush); };
function fine(n, why) { if (CONTROL.on) return; if (EXAM.on) { if (run && /красн|стрелк/.test(why)) run.red++; return; } if (task && task.type === 'pupil') { UI.hint(why + '. За ученика платит автошкола', 1.8); return; } if (relax()) { UI.hint(why + '. На прогулке без штрафа, но осторожнее', 1.8); return; } if (run) { run.fines += save.free || task && task.type === 'learn' ? 0 : n; if (/красн|стрелк/.test(why)) { if (hurry()) run.rush++; else run.red++; } if (/пешеход/.test(why)) run.ped++; } if (task && task.type === 'learn') { UI.toast(why + '. В обучении штрафа нет, но в рейсе это стоит ' + rub(n), 'bad'); SND.bad(); return; } if (!save.free) save.money = Math.max(0, save.money - n); UI.toast(`${why}: −${rub(n)}`, 'bad'); SND.bad(); }
/* Переезд: штраф только за стоянку на рельсах при закрытом переезде, шлагбаум откидывается, удар поезда */
let onRail = 0, hitT = 0; function crossing(dt) {
  if (Math.abs(st.z - XING.rail) < 50 && st.y < 3 && XING.hit(samples(), R0(), bus.spec.g && bus.spec.g.top || (bus.car ? 1.5 : 2.8), Math.sin(st.h) * st.v, Math.cos(st.h) * st.v)) { SND.crash(); st.shake = .25; st.v *= .92; }
  hitT -= dt; const fx = st.x + Math.sin(st.h) * bus.zF, fz = st.z + Math.cos(st.h) * bus.zF, d = Math.abs(fz - XING.rail), c = d < 26 && XING.LIST.find(q => Math.abs(fx - q.x) < 26);
  const shut = c && XING.shut(c), rail = shut && samples().some(s => Math.abs(s.z - XING.rail) < 4.6);
  if (c) { const inside = d < XING.STOP - 1.5, toward = (XING.rail - fz) * Math.cos(st.h) * Math.sign(st.v || 1) > 0; if (!inside && toward && st.v > .5 && c.on && d < 24) UI.hint('Переезд закрыт, ждите у стоп-линии', .5); }
  if (!rail) onRail = 0; else if (Math.abs(st.v) < .5) { if (!special() && !CONTROL.on) { if (onRail < 2) UI.hint('Уезжайте с рельсов, идёт поезд', .5); if (onRail < 2 && onRail + dt >= 2) fine(500, 'Выезд на закрытый переезд'); } onRail += dt; }
  if (hitT > 0 || Math.abs(st.z - XING.rail) > 26 || st.y > 3) return; for (const q of CITY.trains) { if (q.off || q.v < .5 || BRANCH.on(q)) continue; const z = XING.rail + q.d * TRAFFIC.OFF; if (samples().some(s => Math.abs(s.z - z) < 2.5 && (q.x - s.x) * q.d > -1.6 && (q.x - s.x) * q.d < q.len + 1)) { hitT = 6; q.v *= .5; damage(38); fine(1000, 'Столкновение с электричкой'); const e = Math.sign(st.z - z) || 1; st.v = 0; const p = CITY.edgeAt(st.x, st.z, st.h), w = p && XING.at(p.a, p.b); if (w) { const k = CITY.at(p.a, p.b, w.s - XING.STOP - bus.zF - 2, 6); st.x = k.x; st.z = k.z; st.h = st.psi = k.h; } else st.z += e * 9; path = null; UI.toast('Автобус отбросило от путей', 'bad'); break; } }
}
function redLight() { // проезд стоп-линии передним бампером
  const fx = st.x + Math.sin(st.h) * bus.zF, fz = st.z + Math.cos(st.h) * bus.zF, e = CITY.edgeAt(fx, fz, st.h); if (!e || e.c < .8) { lastEdge = null; return; }
  const S = e.L - CITY.SL + .6; if (!special() && lastEdge && lastEdge.k === e.a + '|' + e.b && lastEdge.s < S && e.s >= S && e.l > -8 && CITY.hasSig(e.b)) { const main = CITY.light(e.b, e.axis) === 'r', left = CITY.light(e.b, e.axis, true) === 'r', right = st.turn > 0 && CITY.rightArrow(e) && CITY.light(e.b, e.axis, 'r') !== 'r'; if (e.bus || e.l <= 0 ? main && left : e.l < 3.9 ? left : main && !right) fine(hurry() ? RUSH_RED : RED, !e.bus && e.l < 3.9 && !main ? 'Из левой полосы — только по стрелке' : 'Проезд на красный'); } lastEdge = { k: e.a + '|' + e.b, s: e.s };
  { const to = S - e.s; if (!special() && !CONTROL.on && !EXAM.on && e.l > 0 && to > 0 && to < Math.max(30, st.v * 1.6 + st.v * st.v / (9 * WX.grip)) && st.v > 1 && CITY.stopSign(e)) UI.hint('Знак «Стоп»: остановитесь у стоп-линии', .5); }
}

/* ---------- Задания ---------- */
function target() {
  if (!task) return null; if (task.type === 'free') return TAXI.target(); if (task.type === 'pupil') return PUPIL.target(task); if (task.type === 'chain') return CHAIN.target(task); if (task.type === 'rescue') return RESCUE.target(task); if (task.type === 'story') return STORY.target(task);
  if (task.type === 'route') return stopOf(task.r.stops[task.i]); if (task.type === 'learn') return CFG.STOPS[task.i < 10 ? 'market' : 'gagarin'];
  if (task.type === 'crew') return CFG.PLACES[task.list[task.i]]; if (task.type === 'tour') return CFG.PLACES[task.phase === 'show' ? task.list[task.i] : task.m.start];
  if (task.type === 'post') return CFG.PLACES[task.phase === 'load' ? task.m.from : task.list[task.i]];
  return CFG.PLACES[task.phase === 'pick' ? task.list[task.i] : task.m.to];
}
function inZone(e) { const p = CITY.point(e, CITY.laneOf(e)), mid = (bus.zF + bus.zR) / 2, dx = st.x + Math.sin(st.h) * mid - p.x, dz = st.z + Math.cos(st.h) * mid - p.z, al = dx * p.d.dx + dz * p.d.dz, la = dx * p.d.rx + dz * p.d.rz; const k = bus.fullLen > 13 ? 11 : 9; return al < k && al > -k - (e.back || 0) && Math.abs(la) < 2.8 && Math.cos(st.h - p.h) > .88; }
/* Предел скорости на этом месте: его знает город, у въезда он меняется у знака */
const speedLim = () => CITY.limitAt && CITY.limitAt(st.x, st.z, st.h) || (onHw() ? CFG.HW_LIMIT : CFG.SPEED_LIMIT);
const stopped = () => Math.abs(st.v) < .35;
/* Встали рядом с жёлтой зоной, но мимо: говорим, куда и сколько ещё проехать */
function zoneHint(e) {
  const p = CITY.point(e, CITY.laneOf(e)), mid = (bus.zF + bus.zR) / 2, dx = st.x + Math.sin(st.h) * mid - p.x, dz = st.z + Math.cos(st.h) * mid - p.z, al = dx * p.d.dx + dz * p.d.dz, la = dx * p.d.rx + dz * p.d.rz, c = Math.cos(st.h - p.h), A = bus.fullLen > 13 ? 11 : 9; if (Math.abs(al) > A + 16 || Math.abs(la) > 13) return '';
  if (c < -.3) return 'Жёлтая зона по другую сторону дороги: подъедьте по стрелкам'; const w = [], far = Math.ceil(Math.abs(al) - A + 1), side = Math.ceil(Math.abs(la) - 1.8); if (Math.abs(al) >= A) w.push(far + ' м ' + (al < 0 ? 'вперёд' : 'назад')); if (Math.abs(la) >= 2.8) w.push(side + ' м ' + (la < 0 ? 'правее' : 'левее'));
  return w.length ? 'Встаньте в жёлтую зону: ещё ' + w.join(' и ') : c <= .88 ? 'Встаньте в жёлтой зоне ровно, вдоль дороги' : '';
}
/* Негромкие подсказки в пути: машина сбоку, встречная полоса, скорый поворот. Показываем, только когда других подсказок нет */
let wrongT = 0; const blind = { l: false, r: false };
function notice(dt, t) {
  blind.l = blind.r = false; if (WALK.on || Math.abs(st.v) < 1) { wrongT = 0; return; } const sn = Math.sin(st.h), cs = Math.cos(st.h);
  for (const c of CITY.cars) { const p = c.g.position, dx = p.x - st.x, dz = p.z - st.z; if (c.ghost > 0 || Math.abs(dx) > 30 || Math.abs(dz) > 30 || Math.abs(p.y - st.y) > 2.8 || Math.cos(c.h - st.h) < .8) continue; const f = dx * sn + dz * cs, s = dx * cs - dz * sn, a = Math.abs(s) - bus.w / 2; if (f > bus.zR - 11 && f < bus.zF && a > 0 && a < 4.4) blind[s > 0 ? 'l' : 'r'] = true; }
  const go = st.turn || (Math.abs(st.steer) > .06 ? -Math.sign(st.steer) : 0); if (st.v > 3 && (go < 0 && blind.l || go > 0 && blind.r)) { UI.hint(go < 0 ? 'Слева машина, пропустите её' : 'Справа машина, пропустите её', .4); return; }
  if (special() || STORY.blind()) return; const e = CITY.edgeAt(st.x, st.z, st.h); wrongT = e && !e.pad && e.c > .95 && e.l < -1.6 && e.l > -9 && e.s > 14 && e.s < e.L - 24 && st.v > 4 ? wrongT + dt : 0; if (wrongT > 1.6) { UI.hint('Вы на встречной полосе. Вернитесь правее', .4); return; }
  if (!path || !path[pathIdx] || st.v < 5) return; let d = 0, i = pathIdx; const h0 = st.h, lim = Math.max(35, st.v * 4.5); while (i < path.length - 2 && d < lim) { const a = path[i], b = path[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z); d += l; i++; if (l < .2) continue; const k = KIT.wrap(Math.atan2(b.x - a.x, b.z - a.z) - h0); if (Math.abs(k) > .75 && Math.abs(k) < 2.4) { if (d > 14) UI.hint(`Через ${Math.max(10, Math.round(d / 10) * 10)} м ${k > 0 ? 'налево' : 'направо'}`, .3); return; } }
}
function earn(n, why, quiet) { save.money += n; if (run) run.pay += n; if (task) task.earned = (task.earned || 0) + n; if (!quiet) SND.coin(); if (why) UI.toast(`${why}: +${rub(n)}`, 'good'); }
function tasks(dt) {
  if (!task || !bus || task.over) return; if (camMode === 1 && !WALK.on) { const w = WX.rain + WX.snow, n = +st.wip || 0; if (w > .5 && !n) UI.hint('Стекло заливает. Дворники: клавиша O', .3); else if (n && WX.rain > .85 && n < 3) UI.hint('Прибавьте дворники: O', .3); else if (n === 3 && w < .3) { st.dry = (st.dry || 0) + dt; if (st.dry > 4 && st.dry < 9) UI.hint('Щётки скрипят. Убавьте дворники: O', .3); } else st.dry = 0; } const t = target(), z = !!t && inZone(t), spec = bus.spec, era = CFG.ERAS[spec.era]; let hint = '';
  // заправки и депо
  for (const id in CFG.PLACES) { const p = CFG.PLACES[id]; if (id === 'depot') { const q = CITY.point(p, CITY.laneOf(p)), far = Math.hypot(q.x - st.x, q.z - st.z); if (far > 40) leftDepot = true; else if (leftDepot && inZone(p) && stopped() && !z) hint = 'Вы у депо: нажмите G, чтобы заехать в гараж'; continue; }
  }
  hint = station(dt) || hint;
  if (belts > 0) { belts -= dt; hint = 'Пристёгиваем ремни…'; if (belts <= 0) UI.toast('Все дети пристёгнуты. Поехали!', 'good'); }
  if (seq) { seq.t += dt; seq.f(seq.t); UI.hint(hint, .1); return; }
  announce(t);
  if (task.type === 'route') hint = routeStep(dt, t, z, era) || hint; else if (task.type !== 'school') hint = STEPS[task.type](dt, t, z) || hint; else hint = schoolStep(dt, t, z) || hint;
  for (const id in stopsState) { const s = stopsState[id]; if (s.refill > 0 && (s.refill -= dt) <= 0) fillStop(id, true); }
  if (task.comfort !== undefined) { comfortCd -= dt; const sharp = task.m && task.m.smooth && st.pax && comfortCd <= 0 && (st.acc < -4.6 && st.v > 1.5 ? 'Мягче тормозите: отпускайте педаль' : st.acc > 2.15 ? 'Мягче газуйте: отпускайте педаль' : st.lat > 5.6 ? 'Поворачивайте медленнее' : ''); if (sharp) { task.comfort = Math.max(0, task.comfort - 5); comfortCd = 1; UI.hint(sharp, 1.5); } else if (st.acc < -6 && st.v > 3 && comfortCd <= 0 && st.pax) { task.comfort = Math.max(0, task.comfort - 6); comfortCd = 1; UI.hint(task.type === 'tour' ? 'Плавнее: туристы держатся за поручни' : task.type === 'chain' ? 'Плавнее, без рывков' : 'Плавнее: в салоне дети', 1.5); } }
  if (!hint && t && !z && !task.busy && !WALK.on && stopped() && (st.nearT = (st.nearT || 0) + dt) > .8) hint = zoneHint(t); else if (!stopped()) st.nearT = 0; if (hint) UI.hint(hint, .15); else notice(dt, t); gossip(dt);
}
/* Пассажиры переговариваются: обычный рейс, автобус едет, в салоне хотя бы двое и сейчас ничего не объявляют */
const GOSSIP = [["Вы на следующей выходите?", "Нет, проходите, пожалуйста."], ["Опять на рынок собрались?", "За яблоками. Там сегодня свежие."], ["Смотри, какой дом построили!", "Ого! Раньше тут пустырь был."], ["Не подскажете, далеко до вокзала?", "Несколько остановок, я скажу."], ["Внучка вчера пятёрку принесла.", "Молодец! По математике?"], ["Ты билет купил?", "Купил, в кармане лежит."], ["Хорошо едем, без пробок.", "Водитель сегодня аккуратный."], ["Вечером на футбол идёшь?", "Конечно! Место мне займи."]]; let gosT = 22, gosN = Math.floor(Math.random() * GOSSIP.length), gos = null;
function gossip(dt) {
  const n = $('paxsay'); if (gos) { gos.t += dt; if (gos.i === 0 && gos.t > gos.wait) { gos.i = 1; gos.t = 0; } if (task.type !== 'route' || gos.t > (gos.i ? gos.last : 9)) { gos = null; n.hidden = true; return; } n.hidden = false; const s = '— ' + GOSSIP[gos.k][gos.i]; if (n.textContent !== s) { n.textContent = s; if (!SND.talking || gos.i) SND.say('pax' + (gos.k + 1) + 'ab'[gos.i]); } return; }
  if (task.type !== 'route' || st.pax < 2 || bus.car || bus.spec.school || st.v < 4 || st.doorOpen) return; if ((gosT -= dt) > 0 || SND.talking || $('scene').open) return;
  const k = gosN++ % GOSSIP.length; gos = { k, i: 0, t: 0, wait: 2.9, last: 3.6 }; gosT = 45 + Math.random() * 35;
}
/* АЗС: у колонок шланг, на дальней полосе пантограф для электробуса и ремонт на СТО */
let mech = null, fixT = 0;
function station(dt, leave) {
  const P = leave ? null : CITY.padAt(st.x, st.z), az = P && P.kind === 'fuel' ? P.id : '', id = bus && bus.spec.id, el = bus && bus.spec.electric; let hint = '', want = 0, hose = false; const n = az.slice(2);
  const inF = az && stopped() && inZone(CFG.PLACES['az' + n]), inS = az && stopped() && inZone(CFG.PLACES['sto' + n]); if (az) st.az = az;
  if (inF && el) hint = 'Электробусу на дальнюю полосу: зарядка под пантографом у СТО';
  if (inF && !el && !save.free && fuelOf(id) < 99.5) { const d = Math.min(100 - fuelOf(id), 16 * dt), c = d * CFG.FUEL_PRICE; if (save.money >= c) { save.fuel[id] = fuelOf(id) + d; save.money -= c; hose = true; hint = `Идёт заправка… ${Math.round(fuelOf(id))}%`; if (save.fuel[id] >= 99.5) { UI.toast('Полный бак', 'good'); SND.coin(); store(); } } else hint = 'Не хватает денег на топливо'; }
  if (!inS) st.unplug = false;
  if (inS && el) { const job = task && task.steps && st.plug, need = !save.free && fuelOf(id) < 99.5; if (job || need && !st.unplug) { want = 1; if (st.panto < .98) hint = 'Пантограф опускается на крышу'; else if (need) { const d = Math.min(100 - fuelOf(id), 14 * dt), c = d * 5; if (save.money >= c) { save.fuel[id] = fuelOf(id) + d; save.money -= c; } hint = `Идёт зарядка… ${Math.round(fuelOf(id))}%`; if (save.fuel[id] >= 99.5) { UI.toast('Батарея заряжена', 'good'); SND.coin(); store(); } if (save.money < c && !job) { want = 0; hint = 'Не хватает денег на зарядку'; } } } }
  else if (inS && !(st.fix) && fuelOf(id) < 25 && !save.free) hint = 'Топливо у колонок под козырьком';
  const p0 = st.panto; st.panto = clamp(p0 + (want ? 1 : -1) * dt * .7, 0, 1); if (p0 === 0 && st.panto > 0 || p0 === 1 && st.panto < 1) SND.door();
  if (st.az && (st.panto || p0)) { const o = CFG.PADS[st.az], c = CITY.at(o.a, o.b, o.s, 33), z = bus.pantoZ, x = st.x + Math.sin(st.h) * z, w = st.z + Math.cos(st.h) * z; YARDS.panto(st.az, st.panto * st.panto * (3 - 2 * st.panto), (x - c.x) * c.d.dx + (w - c.z) * c.d.dz, st.y + bus.height + .24); }
  YARDS.hose(hose, st.az, bus);
  st.atSto = !!inS && !save.free && condOf(id) < 99.5; if (!st.atSto) st.fix = false;
  if (st.fix) { const d = Math.min(100 - condOf(id), 9 * dt), c = d * CFG.STO_PRICE; if (save.money >= c) { save.cond[id] = condOf(id) + d; save.money -= c; hint = `Ремонт на СТО… ${Math.round(condOf(id))}%`; if ((fixT -= dt) <= 0) { fixT = .55; SND.clank(); } if (save.cond[id] >= 99.5) { UI.toast('Автобус отремонтирован', 'good'); SND.coin(); store(); } } else { st.fix = false; UI.toast('Не хватает денег на ремонт', 'bad'); } }
  else if (st.atSto && !hint) hint = `СТО: ремонт ${CFG.STO_PRICE} ₽ за 1%, в депо ${CFG.REPAIR_PRICE} ₽. Нажмите Y`;
  if (st.fix && !mech) { const q = YARDS.door(st.az); mech = [0, 1].map(k => { const w = bus.root.localToWorld(new T.Vector3(-bus.w / 2 - .7, 0, k ? bus.zF - 1 : bus.zR + 2)); return CITY.person({ st: 'go', x: q.x + k, z: q.z, y: .26, tx: w.x, tz: w.z, sp: 4, col: '#2f5d9a', leg: '#24477a', done: p => { p.h = Math.atan2(st.x - p.x, st.z - p.z); } }); }); }
  if (!st.fix && mech) { const q = st.az && YARDS.door(st.az); for (const p of mech) Object.assign(p, { st: 'go', tx: q.x, tz: q.z, end: true, done: null }); mech = null; }
  return hint;
}
const openDoors = () => { const l = bus.doorPts.filter((d, i) => st.doorSel[i]); return l.length ? l : bus.doorPts; };
/* Выбор двери: закрытую отмечает для F, на стоянке с открытыми дверями открывает или закрывает сразу */
/* Радио в кабине: тумблер включает и выключает, кнопки листают станции по кругу */
function tune(i) { save.radio = i; if (i >= 0) save.wave = i; store(); RADIO.start(i); SND.tick(i >= 0); UI.toast(i < 0 ? 'Радио выключено' : RADIO.name + ': ' + RADIO.kind); }
function wave(k) { if (mode !== 'drive') return; if (save.radio < 0) { UI.hint('Сначала включите радио тумблером', 1.6); return; } const n = RADIO.WAVES.length; tune(((save.radio || 0) + k + n) % n); }
function pickDoor(i) { if (EXAM.on || !bus || mode !== 'drive' || seq) return; const d = bus.doorOrder[i]; if (d === undefined) return; if (bus.doorPts.length < 2) { UI.hint('У этого автобуса одна дверь', 1.4); return; } const n = st.doorSel.filter(Boolean).length; if (st.doorSel[d] && n === 1) { if (st.doorOpen) { st.doorOpen = false; SND.door(); } else UI.hint('Хотя бы одна дверь должна быть выбрана', 1.4); return; } st.doorSel[d] = !st.doorSel[d]; if (st.doorOpen) SND.door(); else { SND.tick(st.doorSel[d]); UI.hint('F откроет двери: ' + bus.doorOrder.map((q, k) => st.doorSel[q] ? k + 1 : 0).filter(Boolean).join(', '), 1.6); } }
function nearestDoor(x, z) { let best = null; for (const d of openDoors()) { const p = d.group.localToWorld(new T.Vector3(-bus.w / 2 - .45, 0, d.z)), q = Math.hypot(p.x - x, p.z - z); if (!best || q < best.q) best = { p, q }; } return best.p; }
/* Вышедший идёт по тротуару дальше, как обычный прохожий. С чемоданом: сначала к люку за вещами */
function letOff(sc) { const p = stepOut(sc), e = CITY.edgeAt(st.x, st.z, st.h);
  if (e && e.pad) { const rx = -Math.cos(st.h), rz = Math.sin(st.h), T0 = e.pad.kind === 'term', k = T0 ? 2.4 + Math.random() : 7.5, s = (Math.random() - .5) * (T0 ? 14 : 9); Object.assign(p, { y: T0 ? .43 : .26, tx: p.x + rx * k + Math.sin(st.h) * s, tz: p.z + rz * k + Math.cos(st.h) * s }); }
  if (e && !e.pad && !CITY.isHw(e.a, e.b) && CITY.road(e.a, e.b) && CITY.crowd.length < 215) { const s = clamp(e.s + (Math.random() - .3) * 16, 20, e.L - 20), q = CITY.at(e.a, e.b, s, 13.6 + (CITY.inBay({ a: e.a, b: e.b, t: s / e.L }) ? 3.4 : 0)); p.tx = q.x; p.tz = q.z; p.end = false; p.done = w => { Object.assign(w, { st: 'walk', a: e.a, b: e.b, s, l: undefined, dir: Math.random() < .5 ? 1 : -1, v: 1.2 + Math.random() * .5, ttl: 45, cd: 0 }); }; }
  if (bus.hasHold && st.bags > 0 && Math.random() < st.bags / (st.pax + 1)) { st.bags--; st.grab++; const go = { tx: p.tx, tz: p.tz, end: p.end, done: p.done }, h = holdAt(); Object.assign(p, { tx: h.x, tz: h.z, end: false, done: w => { st.grab--; st.bagV--; bus.setBags(st.bagV); Object.assign(w, go, { st: 'go', bag: true }); } }); }
  return p; }
const holdAt = () => { const z = bus.holdZ[Math.floor(Math.random() * bus.holdZ.length)], p = bus.root.localToWorld(new T.Vector3(-bus.w / 2 - .7, 0, z + (Math.random() - .5) * .8)); return p; };
function stepOut(sc) { const O = openDoors(), d = O[Math.floor(Math.random() * O.length)], p = d.group.localToWorld(new T.Vector3(-bus.w / 2 - .3, 0, d.z)), rx = -Math.cos(st.h), rz = Math.sin(st.h), k = 5 + Math.random() * 3, s = (Math.random() - .5) * 12; return CITY.person({ st: 'go', y: CITY.padAt(p.x, p.z) ? .26 : 0, x: p.x, z: p.z, tx: p.x + rx * k + Math.sin(st.h) * s, tz: p.z + rz * k + Math.cos(st.h) * s, end: true, sc: sc || 1 }); }
function getOn(p, cb) { if (!p.bag || !bus.hasHold) { goIn(p, cb); return; } const h = holdAt(); st.grab++; Object.assign(p, { st: 'go', tx: h.x, tz: h.z, sp: 3.4, end: false, done: () => { st.grab--; st.bags++; st.bagV++; bus.setBags(st.bagV); p.bag = false; goIn(p, cb); } }); }
/* Стоянка на трассе: только открыть двери. Полминуты игры — это пять минут по расписанию */
function restStep(dt, q) {
  if (q.done) return st.doorOpen ? 'Стоянка окончена. Закройте двери — F' : st.door > .1 ? '' : true;
  if (st.door < .95) return st.doorOpen ? '' : q.t ? 'Пассажиры ещё гуляют. Откройте двери — F' : 'Стоянка. Откройте двери — F';
  if (!q.t) { q.t = 0; q.list = []; q.shop = shopAt(); q.n = Math.min(9, Math.ceil(st.pax * .5)); q.out = 0; q.w = 0; } q.t += dt; q.w -= dt;
  if (q.n > 0 && q.w <= 0) { q.n--; q.out++; q.w = .5; const p = stepOut(), rx = -Math.cos(st.h), rz = Math.sin(st.h), k = 4 + Math.random() * 3.5, s = (Math.random() - .5) * 15; Object.assign(p, { tx: p.x + rx * k + Math.sin(st.h) * s, tz: p.z + rz * k + Math.cos(st.h) * s, end: false, sp: 1.7 }); if (q.shop && q.n % 3) goShop(p, q.shop); q.list.push(p); bus.setRiders(st.pax - q.out); }
  if (q.t > (q.shop ? 20 : 23) && q.list.length && q.w <= 0) { q.w = .4; const p = q.list.shift(), back = () => goIn(p, () => { q.out--; bus.setRiders(st.pax - q.out); }); if (p.shop) { p.hide = p.shop = false; Object.assign(p, { st: 'go', tx: q.shop.wx, tz: q.shop.wz, sp: 2.6, end: false, done: back }); } else back(); }
  if (q.t >= 30 && !q.out) { q.done = true; SND.say('restend', true); return ''; }
  const left = Math.max(0, Math.round((30 - q.t) * 10)); return left ? `Стоянка: ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}. ${q.shop ? 'Люди ушли в магазин' : 'Можно размяться'}` : 'Пассажиры возвращаются…';
}
/* Площадка заправки: дверь магазина и место на тротуаре перед ней */
function shopAt() { const P = CITY.padAt(st.x, st.z); if (!P || P.kind !== 'fuel') return null; const o = CITY.at(P.a, P.b, P.s, 0), at = (s, l) => [o.x + o.d.dx * s + o.d.rx * l, o.z + o.d.dz * s + o.d.rz * l], [x, z] = at(19, 41.9), [wx, wz] = at(18.6, 39.6); return { x, z, wx, wz }; }
function goShop(p, S) { Object.assign(p, { tx: S.wx + Math.random() - .5, tz: S.wz + Math.random() - .5, sp: 2.1, done: () => Object.assign(p, { st: 'go', tx: S.x, tz: S.z, done: () => { p.hide = p.shop = true; } }) }); } // внутри магазина человека не видно
function goIn(p, cb) { const d = nearestDoor(p.x, p.z); Object.assign(p, { st: 'go', tx: d.x, tz: d.z, sp: 3.6, end: true, done: cb }); }
function routeStep(dt, t, z, era) {
  const id = task.r.stops[task.i], S = stopsState[id]; if (task.said !== task.done && !task.srv && entering(stopOf(id))) { task.said = task.done; SND.say('st_' + voiceOf(id), true); }
  if (CFG.STOPS[id].rest && parks() && z) { if (!stopped()) return 'Тормозите: стоянка в жёлтой зоне'; const q = task.rst = task.rst || {}, h = restStep(dt, q); if (h !== true) return h; task.rst = null; task.srv = { sum: 0, n: 0 }; finishStop(id); return ''; }
  const k = bus.spec.cap >= 100 ? 3 : bus.spec.cap >= 60 ? 2 : 1, rate = .55 / Math.min(4, openDoors().length);
  if (!z) { if (task.srv && !st.doorOpen) finishStop(id); return path && path[pathIdx] && path[pathIdx].left < 40 ? '' + (t.pad ? CFG.PADS[t.pad].kind === 'term' ? 'Заезжайте к платформе и остановитесь в жёлтой зоне' : t.park ? 'Паркуйтесь на площадке у заправки, в жёлтой зоне' : 'Заезжайте на площадь и остановитесь в жёлтой зоне' : t.back ? 'Проезжайте в начало кармана: сзади встанут другие автобусы' : CITY.inBay(t) ? 'Заезжайте в карман и остановитесь в жёлтой зоне' : 'Прижмитесь вправо и остановитесь в жёлтой зоне') : dark && !st.salon && st.pax ? 'В салоне темно. Включите свет: K' : ''; }
  if (!stopped()) return task.srv ? '' : 'Тормозите: остановка в жёлтой зоне';
  if (!task.srv) { if (st.door < .95) return st.doorOpen ? '' : 'Откройте двери — F'; task.srv = { off: Math.min(st.pax, Math.round(st.pax * (.25 + Math.random() * .35) / k) * k), going: 0, n: 0, sum: 0 }; }
  const q = task.srv; if (bus.hasHold && st.hold < .9 && (st.grab || S.wait.some(p => p.bag) || q.off > 0 && st.bags > 0)) return st.holdOpen ? '' : 'Откройте багажник: R. Пассажиры с чемоданами';
  if (st.door > .9) { boardT -= dt; if (boardT <= 0) { boardT = rate;
    if (q.off > 0) { q.off -= k; st.pax = Math.max(0, st.pax - k); const w = letOff(); if (!bus.hasHold && save.route === '101') w.bag = Math.random() < .5; bus.setRiders(st.pax); }
    else if (S.wait.length && st.pax + q.going * k < bus.spec.cap) { const p = S.wait.pop(); q.going++; getOn(p, () => { q.going--; const add = Math.min(k, bus.spec.cap - st.pax); st.pax += add; save.pax += add; q.n += add; const m = Math.round(add * era.fare * nightK() * (task.r.k || 1) * (bus.spec.coach && task.r.num === '101' ? 1.25 : 1)); q.sum += m; save.money += m; task.earned += m; bus.setRiders(st.pax); }); } else if (!q.going && !st.grab) q.ready = true; } }
  if (!st.doorOpen && !q.going && st.door < .1) { finishStop(id); return ''; }
  if (q.ready && st.holdOpen) return 'Закройте багажник: R'; return q.ready ? 'Посадка окончена. Закройте двери — F' : 'Идёт посадка…';
}
/* Объявление остановки звучит, только когда автобус уже заезжает в карман (или притормаживает у остановки без кармана). Проехали мимо — молчим.
   Говорим на маршрутах и в миссиях с пассажирами. В сюжете и на занятиях объявлений нет: там главные герои */
function entering(e) {
  const p = CITY.point(e, CITY.laneOf(e)), mid = (bus.zF + bus.zR) / 2, dx = st.x + Math.sin(st.h) * mid - p.x, dz = st.z + Math.cos(st.h) * mid - p.z, al = dx * p.d.dx + dz * p.d.dz, la = dx * p.d.rx + dz * p.d.rz;
  return al > -24 - (e.back || 0) && al < 9 && Math.abs(la) < 2.3 && Math.cos(st.h - p.h) > .8 && st.v > -.5 && st.v < (CITY.inBay(e) ? 9 : 6);
}
const HALT = new Map(Object.keys(CFG.STOPS).map(id => [CFG.STOPS[id], id])); let ann = null;
function announce(t) {
  if (!t || task.type !== 'chain' || bus.car || bus.spec.truck) return; const id = HALT.get(t), s = task.steps[task.i]; if (!id || CFG.STOPS[id].rest || !s || !/^(on|off)$/.test(s.do) || ann === s || st.siren || SND.talking) return;
  if (entering(t)) { ann = s; SND.say('st_' + voiceOf(id), true); }
}
function finishStop(id) {
  const q = task.srv; task.srv = null; if (q.sum) { SND.coin(); UI.toast(`Оплатили проезд: ${q.n} чел., +${rub(q.sum)}`, 'good'); } stopsState[id].refill = 30; task.done++; task.i = (task.i + 1) % task.r.stops.length; path = null; task.polite = 6; SND.say('next_' + voiceOf(task.r.stops[task.i]), true); if (!CFG.STOPS[task.r.stops[task.i]].rest && Math.random() < .35) SND.say(['seat1', 'seat2', 'bags1'][Math.floor(Math.random() * 3)]);
  if (task.i === task.start) { save.trips++; earn(Math.round((task.r.prize || 400) * CFG.ERAS[bus.spec.era].fare / 30 * nightK()), dark ? 'Ночной круг завершён, премия' : 'Круг завершён, премия'); } board(); store();
}
/* ---------- Итог миссии: оценка и показатели поездки ---------- */
let run = null; const newRun = () => ({ t: 0, m: 0, max: 0, over: 0, hard: 0, turn: 0, hit: 0, red: 0, rush: 0, ped: 0, fines: 0, pay: 0, cd: 0 });
function ride(dt, brk) {
  if (task && task.type === 'chain' && task.m.rush && !task.asked && st.pax && !st.doorOpen && st.v > 1) { task.asked = true; UI.toast('Пассажиры: «' + task.m.rush + '»'); }
  if (!run || task && task.over) return; const v = Math.abs(st.v); run.t += dt; run.m += v * dt; run.max = Math.max(run.max, v * 3.6); if (v * 3.6 > speedLim() + 4) run.over += dt; run.cd -= dt;
  if (run.cd <= 0 && v > 2 && brk && st.acc < -5.6) { run.hard++; run.cd = 1.5; } if (run.cd <= 0 && v > 3 && Math.abs(st.v * st.v * Math.tan(st.steer) / turnWb()) > 5.6) { run.turn++; run.cd = 1.5; }
}
function finishMission(kind) {
  const q = run || newRun(), m = CFG.MISSIONS[kind] || {}, T0 = task || {}, soft = Math.round(clamp(100 - q.hard * 6 - q.turn * 5 - q.hit * 8, 0, 100)), rules = Math.round(clamp(100 - q.red * 22 - q.ped * 30 - q.over * 1.6, 0, 100)), safe = Math.round(clamp(100 - q.hit * 18 - q.ped * 20, 0, 100)), timed = m.bar === 'time' && m.time, limit = { crew: 420, post: 360 }[kind], tm = timed ? clamp(1.6 - T0.t / m.time, 0, 1) : limit ? clamp(1.5 - T0.t / limit, 0, 1) : T0.type === 'rescue' ? clamp(1.45 - T0.t / T0.limit, 0, 1) : null, third = tm !== null ? ['Время', Math.round(tm * 100)] : T0.comfort !== undefined ? [m.comfortName || 'Комфорт', Math.round(T0.comfort)] : null;
  const ctl = CONTROL.on, exm = !!T0.ex, L = ctl ? CONTROL.bars() : exm ? EXAM.bars(T0) : [['Плавность', soft], ['Правила', rules], ['Безопасность', safe]].concat(third ? [third] : []), all = L.reduce((a, x) => a + x[1], 0) / L.length, mark = !ctl && !exm && safe < 40 ? 2 : all >= 88 ? 5 : all >= 72 ? 4 : all >= 50 ? 3 : 2, worst = L.slice().sort((a, b) => a[1] - b[1])[0], gift = WALK.gift(kind), won = Object.keys(CARM).find(id => CARM[id] === kind && !carOpen(id)), best = (save.marks = save.marks || {})[kind] || 0; save.marks[kind] = Math.max(best, mark); if (save.skip) delete save.skip[kind]; /* пройдено честно: чит эту оценку больше не снимет */ store(); if (task) task.over = true; zone.visible = false; path = null; api.paused = true; for (const k in input) input[k] = 0; SND.era();
  const TIP = { 'Плавность': 'Тормозите заранее и сбрасывайте скорость перед поворотом.', 'Правила': 'Следите за светофорами и ограничением скорости.', 'Безопасность': 'Держите дистанцию: удары портят автобус.', 'Время': 'Чтобы успеть, держите разрешённую скорость и не проезжайте остановки.' };
  UI.result({ mark, best, done: m.story ? 'Глава пройдена' : '', sum: q.fines ? 'Итого' : '', name: m.name, text: worst[1] > 88 ? exm ? 'Отличная работа, экзаменатор!' : ctl ? 'Отличная работа, контролёр!' : task && task.type === 'pupil' ? 'Отличная работа, наставник!' : 'Отличная работа, водитель!' : TIP[worst[0]] || CONTROL.TIPS[worst[0]] || EXAM.TIPS[worst[0]] || 'Пассажирам нужны мягкие старты, повороты и остановки.', bars: L, rows: [['Время в пути', `${Math.floor(q.t / 60)}:${String(Math.floor(q.t % 60)).padStart(2, '0')}`], ['Проехали', (q.m / 1000).toFixed(1).replace('.', ',') + ' км']].concat(ctl ? CONTROL.rows() : exm ? EXAM.rows(T0) : [['Средняя скорость', Math.round(q.m / Math.max(1, q.t) * 3.6) + ' км/ч'], ['Наибольшая скорость', Math.round(q.max) + ' км/ч'], ['Резкие торможения', q.hard], ['Резкие повороты', q.turn], ['Удары', q.hit], ['Проезды на красный', q.red]]).concat(q.rush ? [['На красный, потому что спешили', q.rush]] : [], gift ? [['Подарок, лежит в гардеробе', 'куртка ' + gift]] : [], won ? [['Новая личная машина', CFG.BUSES[won].name]] : [], q.ped ? [['Не пропустили пешеходов', q.ped]] : [], q.fines ? [['Награда', rub(q.pay)], ['Штрафы', '−' + rub(q.fines)]] : []), pay: q.pay - q.fines, again: () => { api.paused = false; startMission(kind); }, depot: () => { paused = false; st.v = 0; seq = null; openGarage(); } });
}
function startMission(kind) {
  run = newRun();
  const m = CFG.MISSIONS[kind]; st.bags = st.bagV = st.grab = 0; bus.setBags(0); const pick = l => l.slice().sort(() => Math.random() - .5).slice(0, m.count); st.pax = 0; bus.setRiders(0); path = null;
  if (m.story) { task = STORY.start(kind, m); return; }
  if (m.steps) { task = CHAIN.start(kind, m); UI.toast('Первая точка: ' + CFG.low(target().name)); if (m.bar === 'time') UI.toast('Время пойдёт с первой точки. Опоздаем: премия меньше'); if (m.rush) UI.toast(RUSH_TIP, 'good'); return; }
  if (kind === 'gas' || kind === 'fire') { task = RESCUE.start(kind, m); return; }
  if (m.pupil) { task = PUPIL.start(kind, m); return; }
  if (kind === 'learn' || m.teach) { for (const id in CFG.STOPS) fillStop(id, id === 'market'); task = { type: 'learn', kind, L: m.teach ? TEACH.lessons(LESSONS, bus.spec.electric) : LESSONS, m, i: 0, t: 0, did: {}, earned: 0 }; return; }
  if (kind === 'crew') { st.pax = 6; bus.setRiders(6); task = { type: 'crew', m, phase: 'go', list: pick(m.from), i: 0, t: 0, earned: 0, out: 0, back: 0 }; UI.toast('Авария! Бригада в салоне. Включите маячки — клавиша B'); return; }
  if (kind === 'tour') { task = { type: 'tour', m, phase: 'pick', list: pick(m.from), i: 0, t: 0, earned: 0, comfort: 100 }; kids = [{ id: m.start, wait: Array.from({ length: 10 }, (_, i) => waiter(CFG.PLACES[m.start], (i - 4) * 1.1)) }]; UI.toast('Туристы ждут на автостанции'); return; }
  if (kind === 'post') { task = { type: 'post', m, phase: 'load', list: pick(m.to), i: 0, earned: 0, t: 0 }; kids = task.list.map(id => ({ id, wait: [waiter(CFG.PLACES[id], 1.5)] })); if (bus.cargo) bus.cargo.visible = false; UI.toast('Кузов пуст. Подъезжайте к отделению «Почта страны»'); }
  else { task = { type: 'school', m, phase: 'pick', list: pick(m.from), i: 0, earned: 0, t: 0, comfort: 100 }; kids = task.list.map(id => { const e = CFG.PLACES[id], wait = []; for (let i = 0; i < 5; i++) { const p = CITY.point(CITY.shift(e, (i - 1) * 1.1), CITY.curb(e) + 1.2 + Math.random()); wait.push(CITY.person({ st: 'wait', y: padY(e), x: p.x, z: p.z, h: Math.atan2(-p.d.rx, -p.d.rz), sc: .68 + Math.random() * .1 })); } return { id, wait }; }); UI.toast('Заберите детей на трёх точках и привезите к школе № 7'); }
  path = null;
}
const waiter = (e, off) => { const p = CITY.point(CITY.shift(e, off), CITY.curb(e) + 1.2 + Math.random()); return CITY.person({ st: 'wait', y: padY(e), x: p.x, z: p.z, h: Math.atan2(-p.d.rx, -p.d.rz) }); };
/* Обучение: каждый урок — заголовок, подсказка и условие, при котором он засчитан */
const LESSONS = [
  ['Газ', 'Разгонитесь: W, стрелка вверх или кнопка «Газ»', () => st.v > 4.2], ['Тормоз', 'Теперь остановитесь: S, стрелка вниз или кнопка «Тормоз»', () => stopped() && !input.up],
  ['Камеры', 'Посмотрите из кабины и сверху: клавиша C или кнопка «Камера»', d => { d['v' + camMode] = 1; return d.camera && d.v1 && d.v2; }], ['Поворотники', 'Перед манёвром включите поворотник: Q — левый, E — правый', d => d.left || d.right],
  ['Фары', 'Включите фары: клавиша L', d => d.lights], ['Сигнал', 'Посигнальте: клавиша H', d => d.horn],
  ['Первая остановка', 'Езжайте по стрелкам на зелёный свет и остановитесь в жёлтой зоне у «Рынка»', (d, z) => z && stopped()], ['Двери', 'Откройте двери: клавиша F', () => st.door > .95],
  ['Посадка', 'Подождите: пассажиры входят', () => task.ready], ['Отправление', 'Закройте двери: клавиша F. С открытыми автобус не поедет', () => !st.doorOpen && st.door < .1],
  ['Поворот направо', 'Снизьте скорость до 20 км/ч перед углом и доедьте до «Улицы Гагарина»', (d, z) => z && stopped()], ['Высадка', 'Откройте двери и выпустите пассажиров', () => st.pax === 0 && st.door > .95],
  ['Готово', 'Закройте двери — и обучение пройдено', () => !st.doorOpen && st.door < .1]
];
function learnStep(dt, t, z) {
  const L = task.L[task.i]; boardT -= dt; if (!stopped() && z && (task.i === 6 || task.i === 10)) return 'Тормозите: остановка в жёлтой зоне';
  if (task.i === 8) { const w = stopsState.market.wait; if (boardT <= 0 && st.door > .9) { boardT = .5; if (w.length && (task.n || 0) < 6) { task.n = (task.n || 0) + 1; task.going = (task.going || 0) + 1; getOn(w.pop(), () => { task.going--; st.pax++; bus.setRiders(st.pax); }); } else if (!task.going) task.ready = true; } }
  if (task.i === 11 && st.pax > 0 && st.door > .9 && boardT <= 0) { boardT = .4; st.pax--; bus.setRiders(st.pax); letOff(); }
  if ((task.i === 7 || task.i === 8 || task.i === 9 || task.i === 11 || task.i === 12) && !z) return 'Вернитесь в жёлтую зону у остановки';
  if (L[2](task.did, z, dt)) { task.i++; task.did = {}; SND.coin();
    if (task.i === 10) { path = null; }
    if (task.i >= task.L.length) { task.i = task.L.length - 1; const kind = task.kind, first = kind === 'learn' ? !save.learned : !(save.marks || {})[kind]; if (kind === 'learn') save.learned = save.seen = true; if (first) earn(task.m.pay, 'Обучение пройдено, премия'); else UI.toast('Обучение пройдено', 'good'); store(); seq = { t: 0, f: s => { UI.hint(kind === 'learn' ? 'Вы готовы к первой смене. Возвращаемся в депо' : 'Урок окончен. Возвращаемся в депо', .1); if (s > 2.4) UI.fade(clamp((s - 2.4) / .6, 0, 1), ''); if (s > 3.1) { seq = null; UI.fade(0); finishMission(kind); } } }; } return ''; }
  return L[1];
}
function crewStep(dt, t, z) {
  task.t += dt; if (st.beacon) task.lit = (task.lit || 0) + dt; const place = CITY.point(t, 9.4);
  if (task.phase === 'go') { if (!z) return st.beacon ? '' : 'Включите маячки: клавиша B'; if (!stopped()) return 'Остановитесь у места аварии'; if (st.door < .95) return st.doorOpen ? '' : 'Откройте двери — F, бригада выйдет'; task.phase = 'out'; }
  if (!z && task.phase !== 'go') return 'Вернитесь: бригада осталась на месте';
  boardT -= dt; if (task.phase === 'out') { if (st.pax > 0) { if (boardT <= 0 && st.door > .9) { boardT = .4; st.pax--; bus.setRiders(st.pax); letOff().hat = true; } return 'Бригада выходит…'; } task.phase = 'work'; task.work = 5; }
  if (task.phase === 'work') { task.work -= dt; if (task.work > 0) return `Бригада ${task.m.jobs[task.i]}… ${Math.ceil(task.work)}`; task.phase = 'back'; kids = [{ id: '', wait: Array.from({ length: 6 }, (_, i) => waiter(t, (i - 2) * 1.2)) }]; for (const p of kids[0].wait) p.hat = true; }
  const K = kids[0]; if (task.phase === 'back') { if (K.wait.length && boardT <= 0 && st.door > .9) { boardT = .4; K.going = (K.going || 0) + 1; getOn(K.wait.pop(), () => { K.going--; st.pax++; bus.setRiders(st.pax); }); } if (K.wait.length || K.going) return st.doorOpen ? 'Бригада возвращается…' : 'Откройте двери — F, бригада ждёт'; if (st.doorOpen) return 'Все на месте. Закройте двери — F'; if (st.door > .1) return '';
    kids = []; path = null; earn(task.m.pay / task.m.count, 'Авария устранена'); if (task.i === task.list.length - 1) { const lit = clamp((task.lit || 0) / task.t, 0, 1), b = Math.round(task.m.bonus * clamp(1.5 - task.t / 420, .2, 1) * (.6 + .4 * lit)); earn(b, `Все аварии устранены за ${Math.round(task.t)} с, бонус`); store(); finishMission('crew'); } else { task.i++; task.phase = 'go'; UI.toast('Следующая авария: ' + target().name); } store(); }
  return '';
}
function tourStep(dt, t, z) {
  task.t += dt; if (st.pax && Math.abs(st.v) * 3.6 > task.m.limit) { task.comfort = Math.max(0, task.comfort - dt * 3); UI.hint(`Не спешите: до ${task.m.limit} км/ч туристы успевают всё рассмотреть`, .6); }
  if (!z) return ''; if (!stopped()) return 'Остановитесь в жёлтой зоне'; boardT -= dt;
  if (task.phase === 'pick') { const K = kids[0]; if (st.door < .95 && !task.busy) return st.doorOpen ? '' : 'Откройте двери — F'; task.busy = true; if (K.wait.length && boardT <= 0 && st.door > .9) { boardT = .4; K.going = (K.going || 0) + 1; getOn(K.wait.pop(), () => { K.going--; st.pax += 2; bus.setRiders(st.pax); }); } if (K.wait.length || K.going) return 'Туристы садятся…'; if (st.doorOpen) return 'Все в салоне. Закройте двери — F'; if (st.door > .1) return ''; task.busy = false; task.phase = 'show'; path = null; SND.say('tour'); UI.toast('Первая достопримечательность: ' + target().name); return ''; }
  if (task.phase === 'show') { if (!task.look) { task.look = 6; UI.toast(t.tale); SND.say(task.list[task.i], true); } task.look -= dt; if (Math.random() < dt * 3) UI.flash(); if (task.look > 0) return 'Туристы фотографируют… ' + Math.ceil(task.look); task.look = 0; task.i++; path = null; if (task.i >= task.list.length) { task.phase = 'home'; UI.toast('Экскурсия окончена. Возвращаемся на автостанцию'); } else UI.toast('Дальше: ' + target().name); return ''; }
  if (st.door < .95 && !task.busy) return st.doorOpen ? '' : 'Автостанция. Откройте двери — F'; task.busy = true; if (st.pax > 0) { if (boardT <= 0 && st.door > .9) { boardT = .4; st.pax = Math.max(0, st.pax - 2); bus.setRiders(st.pax); letOff(); } return 'Туристы выходят…'; } if (st.doorOpen) return 'Закройте двери — F'; if (st.door > .1) return '';
  const c = Math.round(task.comfort); earn(task.m.pay, 'Экскурсия'); earn(Math.round(task.m.bonus * c / 100), `Впечатления ${c}%, чаевые`); store(); finishMission('tour'); return '';
}
/* Строки HUD для новых миссий */
function hudInfo() {
  if (!task) return null; if (task.type === 'free') { const q = TAXI.hud(); if (q) return Object.assign({ free: true, bar: '', v: 0, n: '', noDoor: true }, q); } if (task.type === 'free') return { free: true, num: bus.car && !WALK.on ? '⛭' : '☼', kind: WALK.on ? 'Прогулка пешком' : 'Прогулка', name: task.near || '…', info: '', bar: '', v: 0, n: '', noDoor: true }; if (task.type === 'chain') return CHAIN.hud(task); if (task.type === 'rescue') return RESCUE.hud(task); if (task.type === 'story') return STORY.hud(task); const n = task.list ? task.list.length : 0;
  if (task.type === 'pupil') return PUPIL.hud(task);
  if (task.type === 'learn') return { num: 'У', kind: `Урок ${task.i + 1} из ${task.L.length}`, name: task.L[task.i][0], bar: 'Пассажиры', v: st.pax / bus.spec.cap, n: st.pax + '/' + bus.spec.cap };
  if (task.type === 'crew') return { num: 'А', kind: `Авария ${task.i + 1} из ${n}`, name: target().name, info: `, ${Math.round(task.t)} с`, bar: 'Бригада', v: st.pax / 6, n: st.pax + '/6' };
  if (task.type === 'tour') return { num: 'Э', kind: task.phase === 'show' ? `Место ${task.i + 1} из ${n}` : task.phase === 'pick' ? 'Посадка туристов' : 'Возвращение', name: target().name, bar: 'Впечатления', v: task.comfort / 100, n: Math.round(task.comfort) + '%', noDoor: task.phase === 'show' };
  return null;
}
function postStep(dt, t, z) {
  if (task.phase !== 'load') task.t += dt; if (!z) return ''; if (!stopped()) return 'Остановитесь в жёлтой зоне';
  if (task.phase === 'load') { SND.door(); let done = false;
    seq = { t: 0, f: s => { UI.fade(s < .5 ? s / .5 : s < 1.55 ? 1 : Math.max(0, 1 - (s - 1.55) / .5), 'Загрузка посылок...'); if (s > .9 && !done) { done = true; bus.cargo.visible = true; bus.setXray(true); xray = 4.6; orbit.yaw = 1.15; orbit.pitch = .1; orbit.idle = -3; if (camMode) camMode = 0; } if (s > 2.05) { UI.fade(0); seq = null; task.phase = 'deliver'; task.i = 0; path = null; UI.toast(`Кузов загружен. Первый адрес: ${target().name}`, 'good'); } } }; return ''; }
  // получатель ждёт у обочины: заходит за посылкой и уходит с коробкой в руках
  const K = kids.find(k => k.id === task.list[task.i]), man = K && K.wait.pop(); let paid = false, asked = false, got = false, end = 0, hand = 0, s2 = 0; st.doorOpen = true; SND.door(); const last = task.i === task.list.length - 1;
  seq = { t: 0, f: s => { UI.hint(got ? 'Посылка вручена' : 'Получатель забирает посылку…', .1); if (s > .7 && !asked) { asked = true; if (man) { const d = nearestDoor(man.x, man.z); Object.assign(man, { st: 'go', tx: d.x, tz: d.z, sp: 2, done: () => { hand = s2; } }); } else got = true; } s2 = s; if (hand && !got && s > hand + .9) { man.box = true; got = true; end = s; const p = CITY.point(CITY.shift(t, -4), CITY.curb(t) + (t.pad ? 4 : 9)); Object.assign(man, { st: 'go', tx: p.x, tz: p.z, sp: 1.5, end: true }); } if (s > 14 && !got) { got = true; end = s; } if (got && !paid && s > end + 1.4) { paid = true; st.doorOpen = false; SND.door(); } if (paid && st.door < .1) { seq = null; earn(CFG.MISSIONS.post.pay / 3 | 0, 'Доставлено: ' + t.name); path = null; if (last) { const b = Math.round(task.m.bonus * clamp(1.5 - task.t / 360, .2, 1)); bus.cargo.visible = false; earn(b, `Рейс закрыт за ${Math.round(task.t)} с, бонус`); finishMission('post'); } else { task.i++; UI.toast('Следующий адрес: ' + target().name); } store(); } } }; return '';
}
function schoolStep(dt, t, z) {
  task.t += dt; if (!z) return ''; if (!stopped()) return 'Остановитесь у детей'; if (st.door < .95 && !task.busy) return st.doorOpen ? '' : task.phase === 'pick' ? 'Откройте двери — F' : 'Школа! Откройте двери — F';
  boardT -= dt; task.busy = true;
  if (task.phase === 'pick') { const K = kids.find(k => k.id === task.list[task.i]); if (K.wait.length && boardT <= 0 && st.door > .9) { boardT = .55; K.going = (K.going || 0) + 1; getOn(K.wait.pop(), () => { K.going--; st.pax++; bus.setRiders(st.pax); }); } if (K.wait.length || K.going) return 'Дети садятся…'; if (st.doorOpen) return 'Все в салоне. Закройте двери — F'; if (st.door > .1) return ''; task.busy = false; belts = 2.2; task.i++; path = null; if (task.i >= task.list.length) { task.phase = 'school'; UI.toast('Все в сборе. Везём к школе № 7'); } else UI.toast('Следующая точка: ' + target().name); return ''; }
  if (st.pax > 0) { if (boardT <= 0 && st.door > .9) { boardT = .4; st.pax--; bus.setRiders(st.pax); letOff(.72); } return 'Дети выходят…'; } if (st.doorOpen) return 'Закройте двери — F'; if (st.door > .1) return ''; task.busy = false; const c = Math.round(task.comfort); earn(task.m.pay, 'Школьный рейс'); earn(Math.round(task.m.bonus * c / 100), `Комфорт ${c}%, бонус`); store(); finishMission('school'); return '';
}

const freeStep = dt => { task.t += dt; TAXI.tick(dt); if ((task.cd -= dt) <= 0) { task.cd = .5; const P = WALK.on ? WALK.pos : st, b = nearStop(P.x, P.z); task.near = b ? b.d < 220 ? b.n : 'Загородная дорога' : ''; } return ''; };
const STEPS = { free: freeStep, pupil: (dt, t, z) => PUPIL.step(dt, t, z, task), story: (dt, t, z) => STORY.step(dt, t, z, task), rescue: (dt, t, z) => RESCUE.step(dt, t, z, task), chain: (dt, t, z) => CHAIN.step(dt, t, z, task), post: postStep, learn: learnStep, crew: crewStep, tour: tourStep };

/* ---------- Указатели, дым, свет ---------- */
const M4 = new T.Matrix4(), Q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), P3 = new T.Vector3(), S3 = new T.Vector3(1, 1, 1); let smokeT = 0;
function effects(dt) {
  const t = target(); pathT -= dt; zone.visible = !!t; if (t) { const p = CITY.point(t, CITY.laneOf(t)); const back = t.back || 0, zk = 1 + back / 20; zone.position.set(p.x - Math.sin(p.h) * back / 2, t.neu ? .27 : t.pad ? CITY.PADY : 0, p.z - Math.cos(p.h) * back / 2); zone.rotation.y = p.h; zone.scale.z = zk; zone.pin.position.z = back / 2 / zk; zone.pin.scale.z = 1 / zk; // длинная остановка: зона тянется назад, метка висит у начала const n = performance.now() / 1000; zone.pin.position.y = 7 + Math.sin(n * 3) * .4; zone.pin.rotation.y = n * 2;
    if (path) { let b = pathIdx, bd = 1e9; for (let i = Math.max(0, pathIdx - 3); i < Math.min(path.length, pathIdx + 14); i++) { const d = Math.hypot(path[i].x - st.x - Math.sin(st.h) * bus.wb, path[i].z - st.z - Math.cos(st.h) * bus.wb); if (d < bd) { bd = d; b = i; } } pathIdx = b; if (bd > 13 && pathT <= 0) path = null; }
    if (!path && pathT <= 0) { path = EVENTS.bend(CITY.plan(st.x + Math.sin(st.h) * bus.wb, st.z + Math.cos(st.h) * bus.wb, st.h, t)); pathIdx = 0; pathT = .7; } }
  let n = 0; if (path && !STORY.blind()) for (let i = pathIdx + 3; i < path.length - 1 && n < 24; i += 2) { const a = path[i], b = path[i + 1], h = Math.atan2(b.x - a.x, b.z - a.z); if (a.x === b.x && a.z === b.z) continue; M4.compose(P3.set(a.x, .05 + (a.y || 0), a.z), Q.setFromAxisAngle(Y, h), S3); arrows.setMatrixAt(n++, M4); } arrows.count = n; arrows.instanceMatrix.needsUpdate = true;
  smokeT -= dt; const id = bus.spec.id; if (!bus.spec.electric && !bus.spec.clean && fuelOf(id) > 0 && smokeT <= 0) { smokeT = condOf(id) < 30 ? .08 : input.up ? .13 : .3; const s = smoke.find(q => q.userData.t > 1.2); if (s) { const w = bus.exhaustGroup.localToWorld(bus.exhaust.clone()); s.position.copy(w); s.userData.t = 0; s.material.color.set(condOf(id) < 30 ? '#3a3a3a' : '#9a9a96'); } }
  for (const s of smoke) { s.userData.t += dt; const k = s.userData.t; s.visible = k < 1.2; s.position.y += dt * .7; s.scale.setScalar(1 + k * 2.4); s.material.opacity = Math.max(0, .34 * (1 - k / 1.2)); }
  const f = st.lights ? 60 + CITY.E.night * 260 : 0; spot.intensity = f; if (f) { const fx = Math.sin(st.h), fz = Math.cos(st.h); spot.position.set(st.x + fx * (bus.zF + .2), 1.2 + st.y, st.z + fz * (bus.zF + .2)); spot.target.position.set(st.x + fx * (bus.zF + 18), st.y, st.z + fz * (bus.zF + 18)); }
  if (task && task.polite > 0) { task.polite -= dt; if (st.turn < 0 && st.v > 1.5) { task.polite = 0; earn(15, 'Отъехали с поворотником'); } }
}

/* ---------- Камеры ---------- */
const look = new T.Vector3(), want = new T.Vector3();
/* Камера идёт за автобусом на мягкой пружине: лёгкие подруливания почти не видны, в настоящем повороте она доворачивает плавно */
let camV = 0, camS = 0; function calm(dt) {
  dt = Math.min(dt, .05); const d = wrap(st.h - camH), w = 1.15 + 2.5 * Math.min(1, Math.abs(d) / .45); camV += (d * w * w - 2 * w * camV) * dt; camH = wrap(camH + camV * dt);
  const q = Math.abs(st.steer), t = Math.sign(st.steer) * Math.max(0, q - .07) * .3; camS += (t - camS) * (1 - Math.exp(-2 * dt)); // в кабине взгляд чуть уходит в поворот
}
function updateCamera(dt) {
  if (!bus) return; if (WALK.on) { WALK.camera(cam, dt); return; } if (CONTROL.on && CONTROL.camera(cam, dt)) return; if (bus.truck && CARGO.camera(cam, dt)) return; calm(dt); const fx = Math.sin(st.h), fz = Math.cos(st.h), L = bus.fullLen, c = (bus.zF + bus.zR) / 2 - (bus.trailer ? 3 : 0); orbit.idle += dt; if (!orbit.drag && orbit.idle > (padOn() ? .6 : 2) && (Math.abs(st.v) > 1 || orbit.idle > 5)) { orbit.yaw = damp(orbit.yaw, 0, 2, dt); orbit.pitch = damp(orbit.pitch, 0, 2, dt); }
  const sh = (st.shake = Math.max(0, (st.shake || 0) - dt * 2)) * .25, jx = (Math.random() - .5) * sh, jy = (Math.random() - .5) * sh; cam.up.set(0, 1, 0);
  if (camMode === 1) { if (cam.near !== .08) { cam.near = .08; cam.fov = 72; cam.updateProjectionMatrix(); } bus.body.updateWorldMatrix(true, false); cam.position.copy(bus.eye); cam.position.z += bus.car ? (seatK() - .2) * .5 : seatK(); cam.position.y += bus.car ? seatY() * .3 : seatY(); cam.position.applyMatrix4(bus.body.matrixWorld); cam.position.y += jy; const a = st.h + orbit.yaw + camS; look.set(cam.position.x + Math.sin(a) * 10, cam.position.y - 1.15 - orbit.pitch * 8, cam.position.z + Math.cos(a) * 10); cam.lookAt(look); return; }
  if (cam.near !== .3) { cam.near = .3; cam.fov = 55; cam.updateProjectionMatrix(); }
  if (camMode === 2) { cam.up.set(Math.sin(camH), 0, Math.cos(camH)); const h = 38 + L * 1.5; if (cam.near !== 3) { cam.near = 3; cam.updateProjectionMatrix(); } cam.position.set(st.x + fx * (c + 7), h, st.z + fz * (c + 7)); cam.lookAt(cam.position.x, 0, cam.position.z); return; }
  const rv = st.rev > .5; if (rv !== st.revCam) { st.revCam = rv; camPos.set(1e4, 0, 0); if (rv) UI.hint('Задний ход: вид спереди', 1.4); } const a = camH + orbit.yaw + (rv ? Math.PI : 0), D = bus.truck ? 11 : bus.car ? 6.6 : 7.5 + L * 1.02, H = bus.truck ? 4.6 + orbit.pitch * 10 : bus.car ? 2.5 + orbit.pitch * 8 : 3.4 + L * (rv ? .34 : .2) + orbit.pitch * 12, tx = st.x + fx * c, tz = st.z + fz * c; let k = 1;
  for (; k > .3; k -= .1) { const x = tx - Math.sin(a) * D * k, z = tz - Math.cos(a) * D * k; if (!CITY.colliders.some(q => CITY.inBox(q, x, z, .8))) break; }
  want.set(tx - Math.sin(a) * D * k + jx, Math.max(1.2, H + (1 - k) * 5) + jy + Math.max(0, st.y - .3), tz - Math.cos(a) * D * k); camPos.lerp(want, 1 - Math.exp(-(padOn() && orbit.idle < .4 ? 32 : 9) * dt)); if (camPos.distanceTo(want) > 60) camPos.copy(want); cam.position.copy(camPos); { const q = rv ? -3.5 : 3.5; look.set(tx + Math.sin(camH) * q, (bus.car && !bus.truck ? 1.15 : 1.9) + Math.max(0, st.y - .3), tz + Math.cos(camH) * q); } cam.lookAt(look);
}

/* Деревья между камерой и автобусом: ветки, которые закрывают автобус, не рисуются */
const see = { uBus: { value: new T.Vector3() }, uSee: { value: 0 } };
function seeThrough() {
  for (const m of new Set(CITY.env.trees.map(t => t.material).concat(CITY.env.see || [], CITY.env.seeLamps || []))) { m.onBeforeCompile = s => { Object.assign(s.uniforms, see); if (m.isMeshBasicMaterial) { s.vertexShader = 'varying vec3 vViewPosition;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vViewPosition = -mvPosition.xyz;'); s.fragmentShader = 'varying vec3 vViewPosition;\n' + s.fragmentShader; } s.fragmentShader = 'uniform vec3 uBus; uniform float uSee;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
    if (uSee > .5) { vec3 P = -vViewPosition; float k = dot(P, uBus) / dot(uBus, uBus); if (k > 0. && k < .95) { float d = length(P - uBus * k); if (d < 2.6 || d < 3.8 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.) < .5) discard; } }`); }; m.needsUpdate = true; }
}
function seeBus() { see.uSee.value = mode === 'drive' && bus && camMode === 0 && !WALK.on ? 1 : 0; if (!see.uSee.value) return; const c = (bus.zF + bus.zR) / 2; cam.updateMatrixWorld(); see.uBus.value.set(st.x + Math.sin(st.h) * c, st.y + 1.8, st.z + Math.cos(st.h) * c).applyMatrix4(cam.matrixWorldInverse); }

/* ---------- Управление ---------- */
// посадка: на сколько метров кресло придвинуто к рулю
/* Высота кресла, метры от обычной; машины на дорогах, доля от обычного числа */
const seatY = () => save.seatY || 0, LOAD = [[0, 'Пусто'], [.45, 'Мало'], [1, 'Обычно'], [1.6, 'Много']]; function setSeatY(v, quiet) { save.seatY = clamp(Math.round(v * 100) / 100, -.15, .25); store(); const r = $('seatY'); if (r) r.value = save.seatY * 100; if (!quiet) UI.hint(save.seatY ? `Кресло ${save.seatY > 0 ? 'выше' : 'ниже'} на ${Math.round(Math.abs(save.seatY) * 100)} см` : 'Кресло на обычной высоте', 1); }
/* Влетели на бордюр быстрее 35 км/ч с людьми в салоне: пассажиры просят ехать плавнее. Медленный заезд они не замечают */
const CURB = ['Водитель, плавнее!', 'Эй, полегче! Не дрова везёте!', 'Ой, потише на бордюрах!', 'Можно поаккуратнее? Мы тут стоим.']; let curbN = 0, curbAt = -1e9;
/* Пожарные, спасатели, полиция и инкассаторы — экипаж, а не пассажиры: они не просят ехать плавнее */
const crew = () => !!bus.spec.signal || ['pazcash', 'pazconvoy'].includes(bus.id);
function curbHit() { if (Math.abs(st.v) * 3.6 <= 35 || !st.pax || bus.car || crew() || hurry() || performance.now() - curbAt < 6000) return; curbAt = performance.now(); const i = curbN++ % CURB.length; UI.toast('Пассажиры: «' + CURB[i].replace(/\.$/, '') + '»', 'bad'); SND.say('curb' + (i + 1)); }
/* Зеркала на экране: левое под табличкой остановки, правое слева от карты */
let mirBox = null, mirT = 0; function mirPlace(side) { if (!mirBox || performance.now() - mirT > 500) { mirT = performance.now(); const R = s => [...document.querySelectorAll(s)].map(e => e.getBoundingClientRect()).filter(q => q.width > 0), low = innerHeight < 500, w = low ? 72 : clamp(innerWidth * .125, 96, 210), h = w / .8, pl = R('.plate')[0], up = R('#map,.quick'), y = (pl ? pl.bottom : 70) + 14, col = innerWidth > innerHeight; mirBox = { '1': [col ? 18 : 12, y, w, h], '-1': [col ? Math.min(innerWidth - 20, ...up.map(q => q.left)) - w - 16 : innerWidth - w - 12, col && !low ? 18 : Math.max(y, col ? 0 : Math.max(0, ...up.map(q => q.bottom)) + 14), w, h] }; } return mirBox[side]; }
/* Размер кнопок и приборов на экране */
const SIZES = [['s', 'Меньше'], ['m', 'Обычный'], ['l', 'Крупнее'], ['xl', 'Максимум']];
function drawSize() {
  const now = SIZES.some(q => q[0] === save.ui) ? save.ui : 'm', i = SIZES.findIndex(q => q[0] === now), set = k => { save.ui = k; store(); drawSize(); fitSize(); }, wheel = v => { save.wheel = v; store(); drawSize(); fitSize(); };
  document.body.dataset.ui = now; document.body.classList.toggle('wheel', !!save.wheel);
  const row = (id, L, cur, f) => { const n = $(id); n.textContent = ''; for (const [k, t] of L) { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', k === cur); b.onclick = () => f(k); n.append(b); } }; row('uisize', SIZES, now, set); row('steerpick', [[false, 'Стрелки'], [true, 'Руль']], !!save.wheel, wheel);
  for (const id of ['tSize', 'mSize']) { const b = $(id); b.textContent = 'Кнопки: ' + SIZES[i][1].toLowerCase(); b.title = 'Размер кнопок здесь и в поездке'; b.onclick = () => set(SIZES[(i + 1) % SIZES.length][0]); } const w = $('mWheel'); w.textContent = save.wheel ? 'Рулить стрелками' : 'Рулить рулём'; w.onclick = () => wheel(!save.wheel);
}
/* Руль на экране: крутим пальцем по кругу, отпустили — возвращается сам */
function bindWheel() {
  const n = $('wheel'), pic = n.firstElementChild, MAX = 1.9; let id = null, a0 = 0, a = 0, raf = 0; const at = e => { const r = n.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); }, put = () => { const v = clamp(a / MAX, -1, 1); input.left = Math.max(0, -v); input.right = Math.max(0, v); pic.style.transform = `rotate(${a}rad)`; n.setAttribute('aria-valuenow', Math.round(v * 100)); };
  const back = () => { a = Math.abs(a) < .04 ? 0 : a * .8; put(); raf = a && id === null ? requestAnimationFrame(back) : 0; }, up = e => { if (e.pointerId !== id) return; id = null; cancelAnimationFrame(raf); back(); };
  n.addEventListener('pointerdown', e => { e.preventDefault(); if (id !== null) return; id = e.pointerId; n.setPointerCapture(id); cancelAnimationFrame(raf); a0 = at(e); SND.init(); }); n.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const q = at(e); a = clamp(a + Math.atan2(Math.sin(q - a0), Math.cos(q - a0)), -MAX, MAX); a0 = q; put(); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) n.addEventListener(k, up); n.addEventListener('contextmenu', e => e.preventDefault());
}
bindWheel();
/* Крупные кнопки не должны налезать друг на друга: если экрану тесно, убавляем понемногу */
let fitK = '', fitU = 1, fitB = ''; const UIK = { s: .84, m: 1, l: 1.16, xl: 1.24 };
function fitSize() {
  if (mode !== 'drive') return; const P = ['.plate', '.top', '.steer', '.controls', '.dash'].map(q => document.querySelector('#hud ' + q)), key = [save.ui, save.wheel, innerWidth, innerHeight, WALK.on, camMode === 1, WALK.on && (TAXI.rov || COURIER.on) ? 1 : 0].join(), css = u => document.body.style.setProperty('--ui', u); if (key !== fitK) { fitK = key; fitU = UIK[save.ui] || 1; css(fitU); }
  const hit = () => { const R = P.map(e => e.getBoundingClientRect()).filter(r => r.width); return R.some((a, i) => a.left < -1 || a.right > innerWidth + 1 || R.some((c, j) => j > i && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1)); };
  while (fitU > .72 && hit()) { fitU -= .03; css(fitU); }
  { const r = P[0].getBoundingClientRect(), v = r.height ? Math.round(r.bottom + 6) + 'px' : ''; if (v !== fitB) { fitB = v; document.body.style.setProperty('--pb', v || '66px'); } } // субтитры ниже таблички
}
setInterval(fitSize, 500);
function drawMir() { const n = $('mirs'); n.textContent = ''; [[0, 'Нет'], [1, 'Левое'], [2, 'Правое'], [3, 'Оба']].forEach(([k, t]) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', k === (save.mir || 0)); b.onclick = () => { save.mir = k; store(); drawMir(); }; n.append(b); }); }
function setLoad(k) { const p = RIDE.trip ? { x: RIDE.trip.x, z: CITY.RAIL } : st; save.load = k; store(); CITY.setLoad(k, p.x, p.z); drawLoad(); } function drawLoad() { const n = $('load'), now = save.load === undefined ? 1 : save.load; n.textContent = ''; for (const [k, t] of LOAD) { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', k === now); b.onclick = () => setLoad(k); n.append(b); } }
const seatK = () => save.seat === undefined ? .2 : save.seat; function setSeat(v, quiet) { save.seat = clamp(Math.round(v * 100) / 100, -.2, .45); store(); if (!quiet) UI.hint(`До руля ${Math.round((.8 - save.seat) * 100)} см`, 1); }
const act = {
  doors() { if (seq || mode !== 'drive') return; if (Math.abs(st.v) > .5) { UI.hint('Двери открываются только на стоянке', 1.5); return; } if (bus.setSide) { bus.sideOpen = !bus.sideOpen; SND.door(); return; } st.doorOpen = !st.doorOpen; SND.door(); },
  hold() { if (seq || mode !== 'drive' || !bus.hasHold) return; if (Math.abs(st.v) > .5) { UI.hint('Багажник открывается только на стоянке', 1.5); return; } st.holdOpen = !st.holdOpen; SND.door(); },
  left() { st.turn = st.turn < 0 ? 0 : -1; blink = 0; }, right() { st.turn = st.turn > 0 ? 0 : 1; blink = 0; },
  horn() { SND.horn(); for (const c of CITY.cars) { const dx = c.g.position.x - st.x, dz = c.g.position.z - st.z; if (Math.hypot(dx, dz) < 24 && c.stun > 0) c.stun = .1; } },
  lights() { st.lights = !st.lights; bus.setLights(st.lights); },
  hazard() { st.hazard = !st.hazard; blink = 0; SND.tick(st.hazard); }, salon() { st.salon = !st.salon; bus.setSalon(st.salon, CITY.E.night > .5); SND.tick(st.salon); },
  pause() { if (mode === 'drive') { SND.pauseVoice(true); RADIO.pause(true); UI.pause(); } }, full() { UI.fullscreen(); },
  siren() { if (!bus.spec.signal) return; st.siren = !st.siren; if (st.siren) st.beacon = true; },
  quack() { if (!bus.hasQuack || st.quack > 3) return; st.quack = 3.6; SND.quack(); }, // «крякалка»: попутные прижимаются к обочине
  garland() { if (!bus.hasGarland) return; save.noGarland = !save.noGarland; store(); bus.setGarland(!save.noGarland); SND.tick(!save.noGarland); UI.toast(save.noGarland ? 'Гирлянда выключена' : 'Гирлянда включена'); },
  beacon() { if (!bus.hasBeacon) return act.garland(); st.beacon = !st.beacon; if (!st.beacon) st.siren = false; bus.setBeacon(st.beacon, false); SND.tick(st.beacon); },
  walk() { if (task && task.type === 'pupil' && !task.over && !WALK.on) { UI.hint('Идёт занятие. Наставник остаётся в автобусе', 1.8); return; } if (!METRO.enter()) WALK.toggle(); }, metro() { METRO.enter(); }, phone() { if (!TAXI.menu()) WALK.phone(); }, run() { WALK.runKey(); }, wear() { if (COURIER.on) { UI.hint('Переодеться можно после смены', 1.6); return; } WALK.wardrobe(); },
  camera() { if (WALK.on) { WALK.flip(); return; } if (camMode === 1 && bus.flipSeat && !bus.seat2) { bus.flipSeat(true); bus.setCabin(true, st.cabl); orbit.yaw = orbit.pitch = 0; UI.hint('Место наставника', 1.2); return; } if (bus.flipSeat) bus.flipSeat(false); camMode = (camMode + 1) % 3; bus.setCabin(camMode === 1, st.cabl); orbit.yaw = orbit.pitch = 0; UI.hint(['Вид сзади', 'Вид из кабины', 'Вид сверху'][camMode], 1.2); },
  garage() { if (mode === 'drive' && !seq) { if (Math.abs(st.v) > 1.5) { UI.hint('Сначала остановитесь', 1.5); return; } openGarage(); } },
  higher() { if (mode === 'drive' && camMode === 1 || mode === 'train') setSeatY(seatY() + .03); }, lower() { if (mode === 'drive' && camMode === 1 || mode === 'train') setSeatY(seatY() - .03); },
  sound() { const on = SND.toggle(); UI.sound(on); }, weather() { if (mode !== 'drive') return; save.weather = WX.next(save.weather || 'auto'); store(); WX.set(save.weather); UI.toast('Погода: ' + WX.label(save.weather).toLowerCase()); }, fan() { st.fan = !st.fan; SND.tick(st.fan); if (camMode === 1) UI.hint(st.fan ? 'Обдув стекла включён' : 'Обдув выключен', 1); }, cablight() { st.cabl = !st.cabl; SND.tick(st.cabl); bus.setCabin(camMode === 1, st.cabl); }, closer() { if (mode === 'drive' && camMode === 1) setSeat(seatK() + .05); }, farther() { if (mode === 'drive' && camMode === 1) setSeat(seatK() - .05); }, wipers() { setWip(((+st.wip || 0) + 1) % 4); }, wipOn() { setWip(st.wip ? 0 : st.wsp || 2); }, wipUp() { setWsp(1); }, wipDown() { setWsp(-1); },
  cruise() { if (mode !== 'drive' || !bus) return; if (st.cru) { st.cru = 0; SND.tick(false); UI.hint('Круиз выключен', 1.2); return; } if (!canCruise()) { UI.hint('Круиз-контроль есть у машин с 2000 года', 1.6); return; } if (st.v < 5.6) { UI.hint('Круиз включается на ходу, от 20 км/ч', 1.6); return; } if (st.auto !== undefined || CONTROL.on || task && task.m && task.m.smooth) return; st.cru = st.v; SND.tick(true); UI.hint(`Круиз держит ${Math.round(st.v * 3.6)} км/ч. Тормоз выключает`, 2); }, radioOn() { if (mode !== 'drive') return; const off = save.radio < 0; if (!off) save.wave = save.radio || 0; tune(off ? save.wave || 0 : -1); }, radioPrev() { wave(-1); }, radioNext() { wave(1); }, radio() { if (mode !== 'drive') return; save.radio = RADIO.next(); store(); UI.toast(save.radio < 0 ? 'Радио выключено' : RADIO.name + ': ' + RADIO.kind); },
  fix() { if (mode !== 'drive' || !st.atSto) return; st.fix = !st.fix; SND.tick(st.fix); }, help() { UI.help(); },
  tow() { if (mode !== 'drive' || seq) return; if (WALK.on) { callCar(); return; } const e = CITY.edgeAt(st.x, st.z, st.h), id = bus.spec.id, empty = !relax() && fuelOf(id) < 1; const s = e ? { a: e.a, b: e.b, t: clamp(e.s, Math.min(15, e.L * .3), e.L - Math.min(15, e.L * .3)) / e.L } : CFG.PLACES.depot; const srv = task.srv; spawn(s); task.srv = srv && inZone(target()) ? srv : null; if (empty) { save.fuel[id] = 30; const n = Math.min(save.money, 350); save.money -= n; UI.toast(`Эвакуатор привёз ${bus.spec.electric ? 'мобильную зарядку' : 'канистру'}: −${rub(n)}`); } else UI.toast(`Эвакуатор поставил ${bus.car ? 'машину' : 'автобус'} на полосу`); }
};
const FOOT = ['walk', 'metro', 'phone', 'run', 'wear', 'camera', 'pause', 'full', 'garage', 'sound', 'weather', 'help']; // что можно без автобуса
for (const k in act) { const f = act[k]; act[k] = () => { if (CONTROL.act(k) || EXAM.act(k)) return; if (WALK.on && TAXI.sig(k)) return; if (WALK.on && !FOOT.includes(k) && !(k === 'tow' && relax())) { if (k !== 'horn') UI.hint('Сначала сядьте за руль', 1.2); return; } if (task && task.did) task.did[k] = 1; f(); }; }
function bindInput() {
  const hold = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'hand', ShiftLeft: 'run', ShiftRight: 'run' }, tap = { Enter: 'walk', NumpadEnter: 'walk', KeyZ: 'phone', KeyF: 'doors', KeyR: 'hold', KeyQ: 'left', KeyE: 'right', KeyH: 'horn', KeyL: 'lights', KeyB: 'beacon', KeyV: 'siren', KeyC: 'camera', KeyG: 'garage', KeyM: 'sound', KeyN: 'radio', KeyY: 'fix', KeyT: 'tow', KeyX: 'hazard', KeyK: 'salon', KeyU: 'full', KeyO: 'wipers', Digit0: 'cruise', Numpad0: 'cruise', KeyJ: 'weather', KeyI: 'fan', BracketRight: 'higher', BracketLeft: 'lower', Equal: 'closer', NumpadAdd: 'closer', Minus: 'farther', NumpadSubtract: 'farther', Escape: 'pause', KeyP: 'pause', F1: 'help', Slash: 'help' };
  let shutAt = -1e9; document.addEventListener('close', () => { shutAt = performance.now(); }, true); // лишний Enter после разговора не высаживает водителя
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Escape' && UI.escape()) return; if (e.code === 'KeyU' && !e.repeat && mode === 'garage' && !/INPUT|SELECT/.test(document.activeElement.tagName)) { UI.fullscreen(); return; } if (mode !== 'drive' || UI.blocked()) return; if (hold[e.code]) { input[hold[e.code]] = 1; e.preventDefault(); SND.init(); } else if (/^(Digit|Numpad)[1-5]$/.test(e.code) && !e.repeat) { SND.init(); if (!WALK.on && bus.hasQuack && /1$/.test(e.code)) act.quack(); else if (!WALK.on) pickDoor(+e.code.slice(-1) - 1); } else if (tap[e.code] && !e.repeat) { e.preventDefault(); if (tap[e.code] === 'walk' && performance.now() - shutAt < 1000) return; SND.init(); act[tap[e.code]](); } });
  addEventListener('keyup', e => { if (hold[e.code]) input[hold[e.code]] = 0; }); addEventListener('blur', () => { for (const k in input) input[k] = 0; });
  /* Кнопки, которые держат. Что нажато, решает список пальцев на экране: если телефон потерял «отпустил», кнопка всё равно отпустится */
  {
    const B = [...document.querySelectorAll('[data-hold]')], fing = new Map(), sync = () => { for (const b of B) { const on = [...fing.values()].includes(b); if (on === b.classList.contains('on')) continue; b.classList.toggle('on', on); input[b.dataset.hold] = on ? 1 : 0; } }, free = id => { if (fing.delete(id)) sync(); }, none = () => { if (fing.size) { fing.clear(); sync(); } };
    for (const b of B) { b.addEventListener('pointerdown', e => { e.preventDefault(); fing.set(e.pointerId, b); sync(); SND.init(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* палец уже убран */ } }); b.addEventListener('lostpointercapture', e => free(e.pointerId)); b.addEventListener('contextmenu', e => e.preventDefault()); }
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => free(e.pointerId), true);
    const touch = e => { if (!fing.size) return; const live = new Set([...e.touches].map(t => t.target.closest && t.target.closest('[data-hold]'))); let k = 0; for (const [id, b] of fing) if (!live.has(b)) { fing.delete(id); k = 1; } if (k) sync(); }; for (const n of ['touchstart', 'touchend', 'touchcancel']) addEventListener(n, touch, { capture: true, passive: true });
    addEventListener('blur', none); addEventListener('pagehide', none); document.addEventListener('visibilitychange', none); setInterval(() => { if (paused || api.paused || mode !== 'drive') none(); }, 200);
  }
  /* Пока один палец держит «Газ» или руль, браузер не шлёт click от второго: нажимаем кнопку сами */
  {
    const H = document.getElementById('hud'), T2 = new Map(), at = t => document.elementFromPoint(t.clientX, t.clientY);
    H.addEventListener('touchstart', e => { for (const t of e.changedTouches) { const b = t.target.closest && t.target.closest('button:not([data-hold])'); if (b) T2.set(t.identifier, { b, many: e.touches.length > 1 }); } }, { passive: true });
    H.addEventListener('touchend', e => { for (const t of e.changedTouches) { const q = T2.get(t.identifier); T2.delete(t.identifier); if (!q || !(q.many || e.touches.length)) continue; if (e.cancelable) e.preventDefault(); const n = at(t); if (n && q.b.contains(n) && !q.b.disabled) q.b.click(); } }, { passive: false });
    H.addEventListener('touchcancel', e => { for (const t of e.changedTouches) T2.delete(t.identifier); });
  }
  for (const b of document.querySelectorAll('[data-act]')) b.addEventListener('click', () => { SND.init(); if (mode === 'train') RIDE.act(b.dataset.act); else act[b.dataset.act](); b.blur(); });
  const v = $('view'); let lx, ly, tap0 = null; const ray = new T.Raycaster(), m2 = new T.Vector2(), key = e => { if (mode !== 'drive' || camMode !== 1 || paused || !bus) return null; m2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(m2, cam); return bus.car ? CARCAB.hit(bus, ray) : CAB.hit(bus.cab, ray); };
  /* Пульт наставника. «Стоп» тормозит, пока его держат, короткое касание держит полсекунды. С учеником это педаль наставника, в обычной поездке тормоз без заднего хода */
  let pult = null; const pultAt = e => { if (WALK.on || !bus || !bus.pult || key(e) === undefined || mode !== 'drive' || camMode !== 1 || paused) return null; return bus.pult.hit(ray); }, pultOff = now => { const p = pult; if (!p) return; pult = null; const off = () => { if (pult && pult.b === p.b && pult.a === p.a) return; p.b.pult.down(p.a, false); if (p.k) input[p.k] = 0; }; const left = now ? 0 : 500 - (performance.now() - p.t); if (p.k && left > 0) setTimeout(off, left); else off(); };
  const pultOn = e => { const a = pult ? null : pultAt(e); if (!a) return false; SND.init(); pult = { a, b: bus, id: e.pointerId, t: performance.now(), k: a === 'stop' ? task && (task.type === 'pupil' || task.ex) ? 'down' : 'hand' : '' }; bus.pult.down(a, true); if (pult.k) input[pult.k] = 1; else if (a === 'doors' && EXAM.on) UI.hint('Двери открывает Дима', 1.4); else act[a](); return true; };
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (pult && e.pointerId === pult.id) pultOff(); }, true); addEventListener('blur', () => pultOff(true));
  v.addEventListener('pointerup', e => { if (tap0 && Math.hypot(e.clientX - tap0[0], e.clientY - tap0[1]) < 7) { if (mode === 'train') { RIDE.tap(e); tap0 = null; return; } const a = key(e); if (a && bus.car) { SND.init(); CARCAB.press(bus, a); } else if (a) { SND.init(); CAB.press(bus.cab, a); if (a.startsWith('door:')) pickDoor(+a.slice(5)); else act[a](); } } tap0 = null; }); v.addEventListener('pointermove', e => { if (!orbit.drag) v.style.cursor = (mode === 'train' ? RIDE.key(e) : key(e) || pultAt(e)) ? 'pointer' : ''; });
  v.addEventListener('pointerdown', e => { if (pultOn(e)) { tap0 = null; v.setPointerCapture(e.pointerId); return; } tap0 = [e.clientX, e.clientY]; orbit.drag = true; lx = e.clientX; ly = e.clientY; v.setPointerCapture(e.pointerId); }); v.addEventListener('pointermove', e => { if (!orbit.drag) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; if (mode === 'garage') UI.orbit(dx, dy); else { orbit.yaw = (mode === 'train' ? RIDE.cam === 0 : camMode === 1) ? clamp(orbit.yaw + dx * .004, -2.4, 2.4) : orbit.yaw + dx * .006; orbit.pitch = clamp(orbit.pitch - dy * .004, -.25, .9); /* картинка идёт за курсором и за пальцем */ orbit.idle = 0; } }); for (const n of ['pointerup', 'pointercancel']) v.addEventListener(n, () => { orbit.drag = false; orbit.idle = 0; }); v.addEventListener('wheel', e => { if (mode === 'garage') UI.zoom(e.deltaY); else if (camMode === 1 && mode === 'drive') setSeat(seatK() - Math.sign(e.deltaY) * .02); }, { passive: true });
}
function cheat(n) { if (![5000, 25000, 100000].includes(n)) return; save.money += n; store(); SND.init(); SND.coin(); UI.refresh(); UI.toast('+' + rub(n), 'good'); }
const api = window.GAME = { liv07, addCar(id) { addCar(id, true); }, carOpen, carNeed: id => CARM[id], cars: () => ['niva', 'kalina', 'zhiguli', 'granta', 'volga'].filter(id => carOpen(id) && NIVA.eraOf(id, eraNow()) === eraNow()), swap, carTo: callCar, get limit() { return speedLim(); }, get other() { return park; }, init, cheat, setCam(k) { camMode = k; camPos.set(1e4, 0, 0); bus.setCabin(k === 1, st.cabl); }, owns, orbit, enterTrain, get core() { return { renderer, scene, cam, spot }; }, get dark() { return dark; }, get sharp() { return sharp; }, eraFor, finishMission, get run() { return run; }, save, store, st, input, act, startLine, pickDoor, openGarage, startMission, target, hudInfo, livOwned, livOf, canCruise, customLivery, fuelOf, condOf, rub, step, inZone, spawn, get bus() { return bus; }, get task() { return task; }, get path() { return path; }, repath() { path = null; pathT = 0; }, get pathIdx() { return pathIdx; }, get mode() { return mode; }, get camMode() { return camMode; }, get info() { return renderer.info; }, stops: stopsState, get kids() { return kids; }, onHw, set paused(v) { paused = v; RADIO.pause(v); if (!v) SND.pauseVoice(false); }, get paused() { return paused; }, get seq() { return seq; }, get hurry() { return hurry(); } };
})();
