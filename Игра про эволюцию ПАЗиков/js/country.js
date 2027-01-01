/* Местность между городами: мост, знаки, деревня Журавлёвка и лес. Линии дорог, высоты и остановки берём у city.js: CITY.country(). */
(function () {
'use strict';
let on = false, weak = false;
const mods = () => [window.BRIDGE, window.RURAL, window.VILLAGE, window.FOREST, window.ROADSIDE, window.FARM, window.BERRY].filter(Boolean);
/* если дороги в деревню в городе нет, ничего не строим */
function init(scene) {
  if (on || !CITY.country) return; on = true;
  const d = CITY.country(), pts = d.ramps.map(q => q.pts || q), low = d.line.filter(p => !p.dirt), year = CFG.ERAS[CITY.era].year, night = CITY.dark ? 1 : 0;
  const o = { ...d, scene, mats: CITY.env.mats, colliders: CITY.colliders, year, night, weak };
  /* середина моста — там, где дорога в деревню пересекает ось трассы; считаем по самой ломаной, чтобы проём не уехал в сторону */
  let at0 = 0, best = 1e9, run = 0; d.hw.forEach((p, i) => { if (!i) return; const a = d.hw[i - 1], dx = p.x - a.x, dz = p.z - a.z, n = Math.hypot(dx, dz); for (const q of low) { const t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / (n * n))), r = Math.hypot(q.x - a.x - dx * t, q.z - a.z - dz * t); if (r < best) { best = r; at0 = run + n * t; } } run += n; });
  BRIDGE.build({ ...o, asph: low, at0 }); RURAL.build(o);
  let L = 0; d.dirt.forEach((p, i) => { if (i) L += Math.hypot(p.x - d.dirt[i - 1].x, p.z - d.dirt[i - 1].z); });
  VILLAGE.build({ ...o, line: d.dirt, width: 7, name: 'Журавлёвка', from: 30, to: L - 34, keep: [{ x: d.ring.x, z: d.ring.z, r: 25 }], stops: d.stops, streets: d.streets });
  if (window.ROADSIDE) ROADSIDE.build(o); // до леса: лес обходит ларьки и сажает отдельные деревья
  FOREST.build({ ...o, line: d.hw, ramps: pts, roads: [{ P: low, r: 15 }, { P: [low[0], low[low.length - 1]], r: 30 }, ...(d.streets || []).map(q => ({ P: q.pts, r: 46 }))], village: d.dirt });
  for (const m of [window.FARM, window.BERRY]) if (m) m.build(o); // отбойники и ларьки, техника в полях
}
window.COUNTRY = { init, get on() { return on; },
  setEra(year, night) { if (on) for (const m of mods()) if (m.setEra) m.setEra(year, night); },
  update(dt, pos) { if (on) for (const m of mods()) if (m.update) m.update(dt, pos); },
  lite() { if (on && !weak) { weak = true; for (const m of mods()) if (m.lite) m.lite(true); } } };
})();
