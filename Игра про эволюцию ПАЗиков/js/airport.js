/* Аэропорт Заречный: терминал, вышка, перрон, полоса и самолёт, который взлетает и садится */
(function () {
'use strict';
const T = THREE, { Batch, tex, fitText, clamp } = KIT; let fly = null, C = null, t = 0, turn = 0, park = [];
function build({ ground, solid, scene, sideLoc, house, addCol, carGeo, mats }) {
  const c = C = sideLoc([5, 3], [6, 3], 46), GL = '#3b6f86', RED = '#e5311c', m4 = (x, y, z) => { const p = c.P(x, z); return new T.Matrix4().makeRotationY(c.ry).setPosition(p.x, y, p.z); };
  // площадь, перрон, рулёжка, полоса
  c.box(ground, 150, .16, 23, 0, .17, -21, '#7b7e80'); c.box(ground, 210, .16, 62, 0, .17, 46, '#8b8f90'); c.box(ground, 20, .16, 50, 80, .165, 95, '#6a6c6b'); c.box(ground, 20, .16, 50, -80, .165, 95, '#6a6c6b'); c.box(ground, 760, .16, 34, 0, .175, 132, '#4f5254');
  for (let x = -360; x <= 360; x += 24) c.box(ground, 12, .03, .6, x, .28, 132, '#e9e9e4'); for (const w of [-15, 15]) c.box(ground, 750, .03, .4, 0, .28, 132 + w, '#e9e9e4'); for (const w of [-1, 1]) for (let k = -5; k <= 5; k++) c.box(ground, 16, .03, 1.2, w * 362, .28, 132 + k * 2.6, '#e9e9e4'); for (const x of [-60, -12, 36, 80]) c.box(ground, .4, .03, 46, x, .28, 44, '#e2b93a');
  // терминал: стекло, дуга крыши, наклонные опоры и козырёк, как у больших аэропортов
  const h = c.P(0, 0); house(h.x, h.z, 104, 20, 9, 'glass', '#dcecf4', { ry: c.ry, shops: false });
  { const s = new T.Shape(); s.moveTo(-17, 8.2); for (let i = 0; i <= 14; i++) { const a = i / 14; s.lineTo(-17 + a * 31, 9.3 + Math.sin(Math.PI * (.12 + a * .8)) * 4.4); } s.lineTo(14, 8.6); s.lineTo(-17, 8.2); const g = new T.ExtrudeGeometry(s, { depth: 110, bevelEnabled: false }); g.rotateY(-Math.PI / 2).translate(55, 0, 0); solid.add(g, '#cfd6da', m4(0, 0, 0)); }
  for (let x = -48; x <= 48; x += 16) for (const q of [-1, 1]) { const g = new T.CylinderGeometry(.22, .28, 11.4, 8); g.rotateZ(q * .42).translate(x + q * 2.2, 5.1, -13.4); solid.add(g, '#3a4146', m4(0, 0, 0)); }
  for (const x of [-30, 0, 30]) { c.box(solid, 9, 3.2, 1.6, x, 1.8, -10.6, GL); c.box(solid, 11, .35, 5, x, 3.6, -12, RED); c.box(solid, .12, 2.9, .1, x, 1.7, -11.45, '#dfe6ea'); }
  for (const x of [-36, -12, 12, 36]) { c.box(solid, 3, .14, .8, x, .75, -14.4, '#8a5f3a'); c.box(solid, 1.1, .9, 1.1, x + 4, .6, -14.4, '#a9a59a'); const p = c.P(x + 4, -14.4); solid.ball(.75, p.x, 1.5, p.z, '#4d8a45'); }
  // вышка
  { const p = c.P(66, 6); solid.cyl(2, 2.8, 24, p.x, 12, p.z, '#e4e1d8', 12); solid.cyl(4.6, 3.2, 3.4, p.x, 25.4, p.z, '#24434f', 12); solid.cyl(4.9, 4.9, .6, p.x, 27.4, p.z, '#e4e1d8', 12); solid.cyl(.1, .1, 5, p.x, 30, p.z, RED, 5); addCol(p.x, p.z, 5.4, 5.4, c.ry); }
  // стоянка: такси и машины встречающих
  [['taxi', -66], ['taxi', -60], ['solaris', -54], ['crossover', 56], ['gazel', 63]].forEach(([k, x], i) => { const g = carGeo(k), p = c.P(x, -20), M = new T.Matrix4().makeRotationY(c.ry).setPosition(p.x, .22, p.z); solid.add(g.p, ['#f2c31a', '#f2c31a', '#f1f1ee', '#22406b', '#e9e9e4'][i], M); solid.add(g.d, '', M); solid.add(g.g, '', M); addCol(p.x, p.z, g.W, g.L, c.ry); });
  // самолёты у терминала и телетрапы
  park = [-60, -12, 36].map(x => { const g = new T.Group(), p = c.P(x, 42); g.position.set(p.x, .25, p.z); g.rotation.y = c.ry + Math.PI; scene.add(g); return g; }); [-60, -12, 36].forEach(x => { c.box(solid, 2.6, 2.8, 20, x + 3.4, 4.6, 19, '#b9c2c6'); c.box(solid, .7, 3.2, .7, x + 3.4, 1.8, 26, '#6d767b'); });
  // вывески
  const S = tex(1024, 512, g => { g.fillStyle = '#17212b'; g.fillRect(0, 0, 1024, 512); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; fitText(g, 'АЭРОПОРТ ЗАРЕЧНЫЙ', 512, 84, 960, 116, 'bold $px "PT Sans Narrow",Arial'); g.fillStyle = RED; g.fillRect(0, 170, 1024, 170); g.fillStyle = '#ffffff'; fitText(g, 'аэроэкспресс · маршрут 20', 512, 256, 940, 104, 'bold $px "PT Sans Narrow",Arial'); g.fillStyle = '#1f5a96'; g.fillRect(0, 340, 1024, 172); g.fillStyle = '#ffffff'; fitText(g, 'ВЫЛЕТ   ·   ПРИЛЁТ', 512, 428, 940, 104, 'bold $px "PT Sans Narrow",Arial'); }), b = new Batch(), n = [-Math.sin(c.ry), -Math.cos(c.ry)], sg = (x, y, z, w, hh, v0, v1) => { const p = c.P(x, z); b.quad(p.x, y, p.z, n[0], n[1], w, hh, [0, v0, 1, v1]); };
  c.box(solid, 37, 6.4, .5, 0, 15.4, -8, '#17212b'); sg(0, 15.4, -8.3, 36, 6, 2 / 3, 1); sg(-30, 4.6, -14.6, 10, 1.6, 0, 1 / 3); sg(30, 4.6, -14.6, 10, 1.6, 0, 1 / 3); sg(0, 4.6, -14.6, 10, 1.6, 1 / 3, 2 / 3); scene.add(b.mesh(new T.MeshBasicMaterial({ map: S })));
  fly = new T.Group(); scene.add(fly);
}
/* Самолёты своей эпохи: у терминала стоят первые три, взлетают и садятся все по очереди */
function setEra(year) {
  if (!fly) return; const F = PLANES.fleet(year); park.forEach((g, i) => { g.clear(); g.add(PLANES.make(F[(i + 1) % F.length])); });
  fly.clear(); for (const id of F) { const m = PLANES.make(id); m.rotation.y = Math.PI / 2; fly.add(m); } turn = 0; show();
}
const show = () => fly.children.forEach((m, i) => { m.visible = i === turn % fly.children.length; });
/* Круг 80 секунд: разбег и взлёт на восток, пауза, посадка с запада */
function update(dt) {
  if (!fly) return; const was = t; t = (t + dt) % 80; if (t < was || (was < 30 && t >= 30)) { turn++; show(); } let x, y = 0, p = 0; fly.visible = true;
  if (t < 24) { const v = t * t * 1.9; x = -340 + v; const a = Math.max(0, x - 40); y = a * a / 2600; p = clamp(a / 300, 0, .3); if (y > 260) fly.visible = false; }
  else if (t < 40) fly.visible = false;
  else if (t < 72) { const k = (t - 40) / 32; x = -1150 + (1 - (1 - k) ** 1.7) * 1410; y = Math.max(0, (-230 - x) * .16); p = y > 0 ? .06 : 0; } else fly.visible = false;
  if (!fly.visible) return; const q = C.P(x, 132); fly.position.set(q.x, y + .25, q.z); fly.rotation.set(0, C.ry, p, 'YXZ');
}
window.AIRPORT = { build, update, setEra };
})();
