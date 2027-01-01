/* Покупка клубники у ларька: Ваня пешком подходит к открытому окну, Enter или кнопка — стаканчик в руке и слово продавщицы. На прохождение не влияет */
(function () {
'use strict';
const SAY = ['Сладкая, утром собирали!', 'С грядки. Мойте перед едой!', 'Берите, не пожалеете!', 'Вам с горкой, водителям скидка: улыбка бесплатно.', 'Кушайте на здоровье!'];
const year = () => CFG.ERAS[CITY.era].year || 2000, price = () => { const y = year(); return y < 2000 ? 40 : y < 2010 ? 60 : y < 2020 ? 120 : 250; };
const FULL = 20; let mug = null; // стакан в машине: { bus, n, g }
let cd = 0, spot = null, n = 0, left = 0, cup = null;
const b = document.createElement('button'); b.type = 'button'; b.id = 'bBerry'; b.className = 'wide'; b.hidden = true; document.getElementById('bMetro').after(b);
function find() { if (!WALK.on || TAXI.busy || !window.BERRY) return null; let r = null, d = 1.5; for (const s of BERRY.spots) { const q = Math.hypot(s.x - WALK.pos.x, s.z - WALK.pos.z); if (q < d) { d = q; r = s; } } return r; }
function buy() {
  if (!spot || !spot.open || left > 0) return !!spot; const p = price(), S = GAME.save;
  if (!S.free) { if (S.money < p) { UI.hint(`Не хватает: клубника стоит ${GAME.rub(p)}`, 1.8); return true; } S.money -= p; GAME.store(); }
  SND.coin(); UI.toast(`Продавщица: «${SAY[n++ % SAY.length]}»${S.free ? '' : ` −${GAME.rub(p)}`}`, 'good');
  if (BERRY.cup && WALK.hold) { left = 20; cup = BERRY.cup(); WALK.hold(cup); } else left = 1.5; S.berry = FULL; unmug(); GAME.store(); return true;
}
const drop = () => { left = 0; if (cup) { WALK.hold(null); KIT.dispose(cup); cup = null; } };
const hint0 = METRO.hint, enter0 = METRO.enter;
METRO.hint = dt => { hint0(dt); if (left > 0 && (left -= dt) <= 0) drop();
  if ((cd -= dt) > 0) return; cd = .3; spot = find(); b.hidden = !(spot && spot.open); if (!spot) return;
  if (!spot.open) { UI.hint('Ларёк спит. Клубника бывает летом, днём', .5); return; } const t = `Купить клубнику, ${GAME.rub(price())} `; if (b.dataset.t !== t) { b.dataset.t = t; b.innerHTML = ''; b.append(t, Object.assign(document.createElement('kbd'), { textContent: 'Enter' })); } UI.hint(left > 0 ? 'Приятного аппетита!' : 'Enter — купить клубнику', .5); };
METRO.enter = () => { spot = find(); return spot && spot.open ? buy() : enter0(); };
b.onclick = () => { if (!GAME.paused) METRO.enter(); };
/* Стакан едет в машине: стоит на панели, на каждом светофоре Ваня съедает одну ягоду (light зовёт game.js у стоп-линии) */
const spotOf = new WeakMap(), V = THREE.Vector3;
function place(bus) { // ровное место на панели справа от руля: лучи сверху вниз, как рукой пощупать
  if (spotOf.has(bus)) return spotOf.get(bus); const eye = bus.eye, B = bus.body, ray = new THREE.Raycaster(), dir = new V(0, -1, 0), q = Math.sign(eye.x) || 1, M = []; B.updateWorldMatrix(true, true); const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  B.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.name !== 'mug' && seen(o) && o.material && o.material.visible !== false && !(o.material.transparent && o.material.opacity < .9)) M.push(o); }); dir.transformDirection(B.matrixWorld);
  const hit = (x, z) => { ray.set(new V(x, eye.y - .05, z).applyMatrix4(B.matrixWorld), dir); ray.far = .95; const h = ray.intersectObjects(M, false)[0]; return h ? eye.y - .05 - h.distance : null; }; let best = null;
  const free = (x, y, z) => { let bad = 0; const k = GAME.seat ? GAME.seat() : [0, 0], e = new V(eye.x, eye.y + k[1], eye.z + k[0]).applyMatrix4(B.matrixWorld); for (const [h, w] of [[.03, -.055], [.03, .055], [.12, -.055], [.12, .055]]) { const t = new V(x + w, y + h, z).applyMatrix4(B.matrixWorld), d = t.distanceTo(e); ray.set(e, t.sub(e).normalize()); ray.far = 3; if (bus.car ? CARCAB.hit(bus, ray) : bus.cab && CAB.hit(bus.cab, ray)) bad += .6; ray.far = d - .07; if (ray.intersectObjects(M, false).length) bad += .8; } return bad; }; // не закрывает кнопки и сам виден с места водителя
  for (let dx = .3; dx <= 1.2; dx += .065) for (let dz = .45; dz <= 1.5; dz += .07) { const x = eye.x - q * dx, z = eye.z + dz, y = hit(x, z); if (y === null || y > eye.y - .2) continue; if (![[.055, 0], [-.055, 0], [0, .055], [0, -.055]].every(d => { const k = hit(x + d[0], z + d[1]); return k !== null && Math.abs(k - y) < .012; })) continue; const c = Math.abs(dx - .5) + Math.abs(dz - .8) * .6 + (eye.y - y) * .9 + free(x, y, z); if (!best || c < best.c) best = { c, x, y, z }; }
  if (!best) best = { x: eye.x - q * .5, y: eye.y - .5, z: eye.z + .75, held: true }; spotOf.set(bus, best); return best; // ровного места нет: подстаканник
}
function unmug() { if (!mug) return; if (mug.g.parent) mug.g.parent.remove(mug.g); KIT.dispose(mug.g); mug = null; }
function seat() {
  const n = GAME.save.berry, bus = GAME.bus; if (mug && (!mug.g.parent || !bus)) mug = null; if (!bus || !bus.eye || !bus.body || GAME.mode !== 'drive' || WALK.on && !mug || n === undefined || n === null) { if (mug && GAME.mode !== 'drive') unmug(); return; }
  if (WALK.on || mug && mug.bus === bus && mug.n === n) return; if (!n && !(mug && mug.bus === bus)) { unmug(); return; } if (GAME.camMode !== 1 && !spotOf.has(bus)) return; /* место ищем из кабины: снаружи пульт спрятан */ const p = place(bus); unmug(); drop(); const g = BERRY.cup(n), s = new THREE.Group(); s.name = 'mug'; g.traverse(o => { if (o.isMesh) o.name = 'mug'; }); s.add(g);
  if (p.held) { const k = new KIT.Batch(); k.cyl(.05, .045, .04, 0, .018, 0, '#1b1e20', 14); k.box(.03, .2, .03, 0, -.1, .05, '#1b1e20'); s.add(k.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }))); } s.position.set(p.x, p.y + .002, p.z); bus.body.add(s); mug = { bus, n, g: s };
}
function light() { const S = GAME.save; if (!(S.berry > 0) || WALK.on || left > 0 && cup) return; S.berry--; GAME.store(); seat(); UI.hint(S.berry ? `Светофор, клубничка! Осталось ${S.berry}` : 'Последняя клубничка. Стакан пустой', 1.6); }
setInterval(() => { try { seat(); } catch (e) { console.error(e); } }, 400);
window.BUY = { light, place, get mug() { return mug; }, drop, price, get spot() { return spot; }, get cup() { return cup; } };
})();
