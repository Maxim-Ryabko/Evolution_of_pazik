/* Электрички на городских путях. Модели те же, что в игре про электрички, у каждой эпохи свои. */
(function () {
'use strict';
const { clamp } = KIT, UP = .48, OFF = 2.6;
/* Поезда по годам: первый в списке — основной */
const FLEET = { ussr: [['er2', 'green75'], ['sr3', 'green57'], ['er2', 'redcream'], ['sr3', 'blue57']], n90: [['er2t', 'green94'], ['er2', 'green75'], ['er2t', 'blue94'], ['er200', 'er200']], y2000: [['ed4m', 'redgrey'], ['et2m', 'et2mGreen'], ['er2t', 'rzd'], ['ed4m', 'exp08']], y2010: [['ed4m', 'rzd'], ['sapsan', 'sapsan'], ['et2m', 'rzd'], ['es2g', 'lasto'], ['ed4ma', 'aeroRed']], y2020: [['ivolga', 'oriole'], ['es2g', 'lasto'], ['ep2d', 'rzd'], ['sapsan', 'sapsan'], ['esh2', 'aero']] };
/* В 2014 году в аэропорт ходит ЭД4М в красной ливрее Аэроэкспресса: лицо поздних выпусков, снято с фотографий */
const FAST = { er200: 1, sapsan: 1 }, CARS = 4; let scene, list = [], X0 = -900, X1 = 0, stops = [], player = null, night = false, eraNow = '', DX = 0;
const city = x => x < 330 || x > 750 + DX, limit = (x, br) => br && x > BRANCH.J - 15 ? 60 : city(x) ? 60 : 100, AERO = 65;
function put(q) {
  const r = q.m.root; if (!q.br) { r.position.set(q.x, UP, XING.rail + q.d * OFF); return; } const n = BRANCH.at(q.x, q.d), th = q.d * Math.PI / 2; r.position.set(n.x, UP, n.z);
  // на кривой каждый вагон стоит на своих тележках
  for (const c of q.m.cars) { const o = c.at, a = BRANCH.at(q.x - (o - c.half) * q.d, q.d), b = BRANCH.at(q.x - (o + c.half) * q.d, q.d), x = (a.x + b.x) / 2 - n.x, z = (a.z + b.z) / 2 - n.z; c.group.position.set(-z * q.d, 0, x * q.d); c.group.rotation.y = Math.atan2(a.x - b.x, a.z - b.z) - th + (c.flip ? Math.PI : 0); }
}
/* Поезд целиком: нос в нуле группы, вагоны тянутся назад */
function make(id, liv, d, o = {}) {
  const m = EL_TRAIN.build(id, liv, { lite: !o.full, cars: o.cars || CARS }), g = m.spec.g; m.cars.forEach((c, i) => { const off = c.off || g.len / 2 + i * m.pitch; c.at = off; c.half = (c.len || g.len) * .34; c.group.position.set(0, 0, -off); c.group.rotation.y = c.flip ? Math.PI : 0; }); m.root.rotation.y = d * Math.PI / 2; scene.add(m.root); m.setLights(true); m.setSalon(true, !!o.night); m.root.traverse(q => { if (q.isMesh) q.castShadow = !o.shadowless; });
  return { m, id, d, x: 0, v: 0, len: m.len, spec: m.spec };
}
function clear() { for (const q of list) { scene.remove(q.m.root); q.m.dispose(); } list = []; }
function set(sc, era, dark, st, dx) {
  scene = sc; stops = st; DX = dx; X1 = 1800 + dx; if (eraNow === era && night === dark && list.length) return; clear(); eraNow = era; night = dark; const E = CFG.eraOf(era, dark), n = E.night > .5;
  FLEET[era].forEach(([id, liv], i) => { const d = i % 2 ? -1 : 1, q = Object.assign(make(id, liv, d, { night: n, shadowless: false }), { v: 14, stop: 0, door: 0, express: !!FAST[id], i, br: !!EL_CFG.TRAINS[id].aero }); q.x = [40, 960 + dx, 1250, 640, 1180][i]; if (q.br) dock(q); else q.m.setBoard(FAST[id] ? 'Экспресс' : d > 0 ? 'Заречный' : 'Северный'); list.push(q); put(q); });
}
/* Аэроэкспресс ждёт пассажиров в аэропорту */
function dock(q) { q.d = -1; q.m.root.rotation.y = -Math.PI / 2; q.x = BRANCH.US - Math.min(q.len / 2, 57); q.v = 0; q.stop = 18; q.door = 0; q.m.setDoors('R', 0); q.m.setBoard('Северный'); }
function turn(q) { q.x -= q.len * q.d; q.d *= -1; q.m.root.rotation.y = q.d * Math.PI / 2; q.m.setBoard(q.d > 0 ? 'Аэропорт' : 'Северный'); }
/* Съезд пересекает путь на восток: кто-то один ждёт */
const inJ = q => q.br && q.d < 0 && q.x < BRANCH.J + 72 && q.x + q.len > BRANCH.J - 12;
/* Где встать: середина поезда напротив середины платформы */
const mark = (s, q) => s + q.d * Math.min(q.len / 2, 57);
const apart = (a, b) => a.d > 0 && !!a.br !== !!b.br && (a.br ? a.x : b.x) > BRANCH.J && (a.br ? b.x : a.x) > BRANCH.J;
function step(q, dt, bus) {
  if (q.stop > 0) { q.stop -= dt; const k = clamp(q.door + (q.stop > 3.2 && q.stop < 17 ? 1 : -1) * dt / 1.4, 0, 1); if (k !== q.door) { q.door = k; q.m.setDoors('R', k); } q.stay = q.stop > 9; q.v = 0; if (q.stop > 0) return; q.stay = false; if (q.br && q.d > 0 && q.x > BRANCH.US) { turn(q); q.stop = 24; return; } }
  const next = q.express ? undefined : (q.br ? [AERO, BRANCH.US] : stops).map(s => (mark(s, q) - q.x) * q.d).filter(d => d > .5).sort((a, b) => a - b)[0]; let lim = (q.express ? limit(q.x) * 1.35 : limit(q.x, q.br)) / 3.6; const brake = d => Math.sqrt(2 * .75 * Math.max(0, d)); if (next !== undefined) lim = Math.min(lim, brake(next - .25) + .12);
  for (const o of list) if (o !== q && o.d === q.d && !o.off && !apart(o, q)) { const g = (o.x - q.x) * q.d - o.len; if (g > -o.len) lim = Math.min(lim, brake(g - 45)); } if (player && player.d === q.d && !apart(player, q)) { const g = (player.x - q.x) * q.d - player.len; if (g > -player.len) lim = Math.min(lim, brake(g - 60)); }
  // стрелка ветки
  const all = player ? list.concat(player) : list; if (q.br && q.d < 0) { const g = q.x - (BRANCH.J + 76); if (g > -1 && all.some(o => o.d > 0 && !o.off && !o.br && o.x > BRANCH.J - 700 && o.x - o.len < BRANCH.J + 80)) lim = Math.min(lim, brake(g)); }
  if (!q.br && q.d > 0) { const g = BRANCH.J - 22 - q.x; if (g > -1 && all.some(o => !o.off && (inJ(o) || o === player && o.br && o.d < 0 && o.x > BRANCH.J && o.x < BRANCH.J + 420))) lim = Math.min(lim, brake(g)); }
  if (bus && !BRANCH.on(q)) { const g = (bus.x - q.x) * q.d - 5; if (g > -4 && g < 260) { lim = Math.min(lim, brake(g - 3) * 1.25); if (g < 200 && q.v > 4 && (q.horn = (q.horn || 0) - dt) <= 0) { q.horn = 2.2; EL_SND.horn(); } } }
  q.v = Math.max(0, q.v + clamp(lim - q.v, -1.5 * dt, .8 * dt)); q.x += q.v * q.d * dt; if (next !== undefined && next < .8 && q.v < 1.4) { q.v = 0; q.x += next * q.d; q.stop = 20; }
  if (q.br) { if (q.x + q.len < X0) { if (!list.some(o => o !== q && o.d > 0 && Math.abs(o.x - X0) < 420)) { q.d = -1; q.x = X0 - q.len; turn(q); q.x = X0; q.v = 14; } else q.v = 0; } return; }
  if ((q.d > 0 ? q.x - q.len > X1 : q.x + q.len < X0)) { const st = q.d > 0 ? X0 : X1; if (!list.some(o => o !== q && o.d === q.d && Math.abs(o.x - st) < 420)) { q.x = st; q.v = 14; } else q.v = 0; }
}
function update(dt, px, pz, bus) {
  const on = RAILWAY.on; for (const q of list) { if (!on && !q.off) step(q, dt, bus); put(q); const wx = q.m.root.position.x; q.m.root.visible = !q.off && Math.min(Math.abs(wx - px), Math.abs(wx - q.d * q.len - px)) < 640; }
  XING.update(dt, on ? [] : list.concat(player ? [player] : []), px, pz);
}
window.TRAFFIC = { set, update, make, put, mark, FLEET, FAST, limit, UP, OFF, get list() { return list; }, get player() { return player; }, set player(p) { player = p; for (const q of list) if (!q.br) q.off = !!p && p.d === q.d; else if (p) { q.off = !!p.br; dock(q); q.stop = 1e9; } else { q.off = false; if (q.stop > 60) q.stop = 18; } },
  /* Ремонт путей: поезда стоят у крайних станций */
  park(st) { list.forEach((q, i) => { q.v = 0; q.stop = 3; q.off = i > 1; if (i < 2) { q.x = mark(st[i ? 3 : 0], q); } put(q); }); } };
})();
