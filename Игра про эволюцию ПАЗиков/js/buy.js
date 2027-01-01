/* Покупка клубники у ларька: Ваня пешком подходит к открытому окну, Enter или кнопка — стаканчик в руке и слово продавщицы. На прохождение не влияет */
(function () {
'use strict';
const SAY = ['Сладкая, утром собирали!', 'С грядки. Мойте перед едой!', 'Берите, не пожалеете!', 'Вам с горкой, водителям скидка: улыбка бесплатно.', 'Кушайте на здоровье!'];
const year = () => CFG.ERAS[CITY.era].year || 2000, price = () => { const y = year(); return y < 2000 ? 40 : y < 2010 ? 60 : y < 2020 ? 120 : 250; };
let cd = 0, spot = null, n = 0, left = 0, cup = null;
const b = document.createElement('button'); b.type = 'button'; b.id = 'bBerry'; b.className = 'wide'; b.hidden = true; document.getElementById('bMetro').after(b);
function find() { if (!WALK.on || TAXI.busy || !window.BERRY) return null; let r = null, d = 1.5; for (const s of BERRY.spots) { const q = Math.hypot(s.x - WALK.pos.x, s.z - WALK.pos.z); if (q < d) { d = q; r = s; } } return r; }
function buy() {
  if (!spot || !spot.open || left > 0) return !!spot; const p = price(), S = GAME.save;
  if (!S.free) { if (S.money < p) { UI.hint(`Не хватает: клубника стоит ${GAME.rub(p)}`, 1.8); return true; } S.money -= p; GAME.store(); }
  SND.coin(); UI.toast(`Продавщица: «${SAY[n++ % SAY.length]}»${S.free ? '' : ` −${GAME.rub(p)}`}`, 'good');
  if (BERRY.cup && WALK.hold) { left = 20; cup = BERRY.cup(); WALK.hold(cup); } else left = 1.5; return true;
}
const drop = () => { left = 0; if (cup) { WALK.hold(null); KIT.dispose(cup); cup = null; } };
const hint0 = METRO.hint, enter0 = METRO.enter;
METRO.hint = dt => { hint0(dt); if (left > 0 && (left -= dt) <= 0) drop();
  if ((cd -= dt) > 0) return; cd = .3; spot = find(); b.hidden = !(spot && spot.open); if (!spot) return;
  if (!spot.open) { UI.hint('Ларёк спит. Клубника бывает летом, днём', .5); return; } const t = `Купить клубнику, ${GAME.rub(price())} `; if (b.dataset.t !== t) { b.dataset.t = t; b.innerHTML = ''; b.append(t, Object.assign(document.createElement('kbd'), { textContent: 'Enter' })); } UI.hint(left > 0 ? 'Приятного аппетита!' : 'Enter — купить клубнику', .5); };
METRO.enter = () => { spot = find(); return spot && spot.open ? buy() : enter0(); };
b.onclick = () => { if (!GAME.paused) METRO.enter(); };
window.BUY = { drop, price, get spot() { return spot; }, get cup() { return cup; } };
})();
