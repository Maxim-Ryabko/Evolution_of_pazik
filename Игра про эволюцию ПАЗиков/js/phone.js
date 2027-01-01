/* Телефон дяди Вани: рабочий стол с обоями, «Еда», «Такси», «Транспорт», «Дом», «Звонок». С 2011 года, раньше был кнопочный.
   Обои рисует pet.js (пёс, когда он появился в сюжете), дом берётся из home.js */
(() => {
'use strict';
const $ = id => document.getElementById(id), el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; return n; };
const S = () => GAME.save, rub = n => GAME.rub(n), year = () => CFG.ERAS[CITY.era].year, free = () => GAME.mode === 'drive' && GAME.task && GAME.task.type === 'free' && !GAME.seq, me = () => WALK.on ? WALK.pos : GAME.st, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const km = m => m > 950 ? (m / 1000).toFixed(1).replace('.', ',') + ' км' : Math.round(m / 10) * 10 + ' м', pet = () => !!(window.PET && PET.known(S())), house = () => window.HOME && HOME.open ? HOME.place : null;
let food = null, goal = null, dlg = null, clock = 0;
const smart = () => year() >= 2011;

/* ---------- Экран ---------- */
function wall(cv) {
  const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(2, devicePixelRatio || 1); if (!w || !h) return; cv.width = w * k; cv.height = h * k; const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); if (pet()) { PET.draw(c, w, h); return; }
  /* Пока пса нет: вечерний город и автобус */
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#20465c'); g.addColorStop(.62, '#d98f55'); g.addColorStop(1, '#3a4a3c'); c.fillStyle = g; c.fillRect(0, 0, w, h); const y = h * .72; c.fillStyle = '#2b3b46'; for (let i = 0, x = 0; x < w; i++) { const b = 26 + i * 37 % 30, t = 40 + i * 53 % 90; c.fillRect(x, y - t, b - 3, t); c.fillStyle = '#f2c66b'; for (let q = 8; q < t - 8; q += 14) if ((q + i) % 3) c.fillRect(x + 6, y - t + q, 5, 6); c.fillStyle = '#2b3b46'; x += b; } c.fillStyle = '#33393b'; c.fillRect(0, y, w, h - y);
  const L = Math.min(190, w * .62), X = w / 2 - L / 2, Y = y - L * .3; c.fillStyle = '#e9ac1c'; c.beginPath(); c.roundRect ? c.roundRect(X, Y, L, L * .36, L * .06) : c.rect(X, Y, L, L * .36); c.fill(); c.fillStyle = '#22353d'; for (let i = 0; i < 5; i++) c.fillRect(X + L * (.06 + i * .18), Y + L * .06, L * .15, L * .11); c.fillStyle = '#15181a'; for (const q of [.22, .78]) { c.beginPath(); c.arc(X + L * q, Y + L * .36, L * .065, 0, 7); c.fill(); }
}
function open(page = 'home') {
  if (GAME.seq) return false; const d = dlg = $('taxi'); d.className = 'phone'; d.textContent = ''; const cv = el('canvas', 'pwall'), bar = el('div', 'pbar'), body = el('div', 'pbody'), nav = el('div', 'pnav'), t = new Date(); cv.setAttribute('aria-hidden', 'true');
  bar.append(el('b', '', String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0')), el('span', '', rub(S().money))); d.append(cv, bar, body, nav); const b1 = el('button', '', page === 'home' ? 'Убрать телефон' : 'На главный экран'); b1.onclick = () => page === 'home' ? d.close() : open('home'); nav.append(b1); if (page !== 'home') { const b2 = el('button', '', 'Убрать'); b2.onclick = () => d.close(); nav.append(b2); }
  d.classList.toggle('app', page !== 'home'); PAGES[page](body, d); if (!d.open) d.showModal(); wall(cv); return true;
}
const row = (n, t, s, f, o = {}) => { const b = el('button', 'prow' + (o.main ? ' main' : '')); b.append(el('b', '', t)); if (s) b.append(el('small', '', s)); if (o.off) b.disabled = true; b.onclick = () => { if (!o.stay) dlg.close(); f(); }; n.append(b); return b; };
const ICON = { maps: ['Карты', '#e8eee0', '<path d="M6 34L42 20M18 6l10 38" stroke="#9db6c9" stroke-width="6" fill="none"/><path d="M24 38c-7-9-11-13-11-19a11 11 0 0122 0c0 6-4 10-11 19z" fill="#d8321f"/><circle cx="24" cy="19" r="4" fill="#fff"/>'], food: ['Еда', '#ffd23a', '<path d="M9 17h30l-3 22H12z"/><path d="M17 17c0-10 14-10 14 0" fill="none" stroke="#1c1c1c" stroke-width="3"/>'], taxi: ['Такси', '#f4f4f2', '<path d="M8 28l5-11h22l5 11v10H8z" fill="#f7b500"/><path d="M15 20h18l3 8H12z" fill="#22353d"/><circle cx="15" cy="38" r="4"/><circle cx="33" cy="38" r="4"/><path d="M19 11h10v5H19z"/>'], home: ['Дом', '#4f8f63', '<path d="M8 25L24 10l16 15v15H8z" fill="#fff"/><path d="M20 28h8v12h-8z" fill="#4f8f63"/>'], call: ['Звонок', '#2d9d57', '<path d="M14 9l6 8-4 5c2 5 5 8 10 10l5-4 8 6c0 5-4 7-8 6C18 37 11 30 8 17c0-4 2-7 6-8z" fill="#fff"/>'] };
ICON.transport = TRANSPORT.icon;
const PAGES = {
  transport: n => TRANSPORT.page(n),
  home(n) {
    const w = el('div', 'pwid'), o = +S().odo || 0, left = 2000 - (+S().odoTaxi || 0) % 2000, onTaxi = !!TAXI.shift; w.append(el('small', '', 'Пробег за рулём'), el('b', '', (o / 1000).toFixed(1).replace('.', ',') + ' км'), el('small', '', onTaxi ? `Такси: ещё ${km(left)}, и придёт 10 ₽` : 'В такси за каждые 2 км платят 10 ₽')); const g = el('div', 'papps');
    for (const k of WALK.on ? ['food', 'taxi', 'transport', 'maps', 'home', 'call'] : ['maps', 'taxi', 'home', 'transport', 'food']) { if (k === 'home' && !house() || k === 'call' && !WALK.on) continue; const [t, col, svg] = ICON[k], b = el('button', 'papp'), i = el('i'); i.style.background = col; i.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${svg}</svg>`; b.append(i, el('span', '', t)); if (k === 'food' && food) b.append(el('em', '', '1')); b.onclick = () => { if (k === 'call') { dlg.close(); WALK.dial(); } else if (k === 'maps' && canNav()) TAXI.mapDlg(p => setGoal(p), true); else open(k === 'home' ? 'house' : k); }; g.append(b); } n.append(w, g);
  },
  food(n) {
    n.append(el('h2', '', 'Еда')); if (!free()) { n.append(el('p', '', 'Заказы работают в «Прогулке». На смене Ваня ест бутерброд.')); return; }
    if (TAXI.rov) { row(n, 'Выйти из ровера', TAXI.rov.n ? `Доставок: ${TAXI.rov.n}, заработано ${rub(TAXI.rov.sum)}` : 'Вернуться к дяде Ване', () => TAXI.leave(), { main: true }); return; }
    if (food) { n.append(el('p', '', food.st === 'go' ? `${food.name}: ${food.g ? 'ровер' : 'курьер'} едет, осталось ${km(Math.max(10, dist(food, WALK.on ? WALK.pos : GAME.st)))}` : `${food.name}: заказ ждёт вас на тротуаре`)); if (food.st === 'go') row(n, 'Отменить заказ', 'Деньги вернутся', () => { S().money += food.paid; GAME.store(); endFood(); UI.toast('Заказ отменён'); }); }
    else if (!WALK.on) n.append(el('p', '', 'Чтобы заказать еду, выйдите из машины: курьер ищет вас на тротуаре.'));
    else { const L = [['Шаверма', 190, 'в лаваше, острая'], ['Пельмени', 240, 'горячие, со сметаной'], ['Чай с лимоном', 60, 'в термостакане'], ['Пирожки', 120, 'с капустой, три штуки']]; if (pet()) L.push(['Корм для пса', 180, 'рыжий сотрудник ждёт']); const g = el('div', 'pgrid'); for (const [t, c, s] of L) row(g, `${t}, ${c} ₽`, s, () => order(t, c)); n.append(g); }
    if (WALK.on && year() >= 2020 && CITY.open && !(TAXI.ride && TAXI.ride.st !== 'bye')) row(n, 'Сесть за ровер', 'Развозить чужие заказы и получать деньги', () => TAXI.rover(), { main: true }); if (WALK.on && !(TAXI.ride && TAXI.ride.st !== 'bye')) row(n, 'Поработать курьером', 'Форма и транспорт, как выбрано в депо, в «Прогулке»', () => COURIER.start());
  },
  maps(n) { n.append(el('h2', '', 'Карты'), el('p', '', TAXI.shift && !WALK.on ? 'На смене такси дорогу показывает заказ. Закончите смену, и карта освободится.' : TAXI.rov ? 'Сначала выйдите из ровера: приложение «Еда».' : 'Навигатор работает в «Прогулке»: на рейсе дорогу показывает маршрут.')); },
  taxi(n) {
    n.append(el('h2', '', 'Такси')); if (!free()) { n.append(el('p', '', 'Такси работает в «Прогулке»: сейчас вы на смене.')); return; } const r = TAXI.ride, s = TAXI.shift;
    if (r && r.st === 'ride') { row(n, 'Сразу на место', 'Не смотреть дорогу до конца', () => TAXI.now(), { main: true }); return; }
    if (TAXI.rov) { n.append(el('p', '', 'Сначала выйдите из ровера: приложение «Еда».')); return; }
    if (WALK.on) {
      if (r && r.st !== 'bye') { n.append(el('p', '', `Машина ${r.st === 'wait' ? 'ждёт вас' : 'едет к вам'}: ${r.name}, ${rub(r.cost)}`)); row(n, 'Отменить поездку', 'Машина уедет', () => TAXI.cancel()); }
      else { row(n, 'Заказать поездку', 'Выберите точку на карте', () => TAXI.mapDlg(p => { TAXI.cancel(true); TAXI.order(p); }), { main: true }); if (house()) row(n, 'Поехать домой', house().name, () => { const k = TAXI.nearCurb(house()); TAXI.cancel(true); if (k) TAXI.order(k); }); }
      if (!s) row(n, 'Работать водителем', 'Жёлтая машина встанет рядом', () => TAXI.hire()); else row(n, 'Закончить смену', 'Машина снова станет личной', () => TAXI.stop());
    } else if (!GAME.bus.car) n.append(el('p', '', 'Заказы берут на машине. Выйдите из автобуса и нажмите «Работать водителем».'));
    else if (!s) row(n, 'Выйти на линию', 'Машина станет такси, начнут приходить заказы', () => TAXI.start(), { main: true });
    else { n.append(el('p', '', s.n ? `Поездок: ${s.n}, заработано ${rub(s.sum)}` : 'Заказов пока не было')); if (s.st === 'go') row(n, 'Отказаться от заказа', `${s.a.name} → ${s.b.name}`, () => TAXI.skip()); row(n, 'Закончить смену', 'Машина снова станет личной', () => TAXI.stop(), { main: true }); }
  },
};

/* ---------- Курьер: жёлтая форма и термосумка на лямках ---------- */
function courier() {
  const T = THREE, YE = '#ffcc12', BK = '#1b1d20', R = k => { const L = WALK.WEAR[k].list; return L[Math.floor(Math.random() * L.length)].id; }, m = WALK.figure({ any: true, jacket: 'rain', hat: 'base', pants: 'dark', shoes: 'white', skin: R('skin'), hair: R('hair'), over: { jacket: { id: 'courier', c: YE, a: BK, refl: true }, hat: { c: YE, a: BK } } });
  const b = new KIT.Batch(), W = .5, H = .54, D = .36, y = .27, z = -.125 - D / 2; b.box(W, H, D, 0, y, z, YE); b.box(W + .012, .05, D + .012, 0, y - H / 2 + .025, z, BK); b.box(W + .012, .03, D + .012, 0, y + H / 2 - .075, z, BK); b.box(W - .03, .02, D - .03, 0, y + H / 2 + .008, z, '#e6b400'); b.box(.16, .025, .035, 0, y + H / 2 + .03, z, BK); b.box(W + .008, .028, D + .008, 0, y - H / 2 + .09, z, '#e4e8e6');
  for (const s of [-1, 1]) { b.box(.055, .42, .018, s * .115, .315, .128, BK); b.box(.055, .02, .27, s * .115, .528, .005, BK); b.box(.05, .02, .28, s * .15, .1, .005, BK, 0, s * .12); } b.box(.2, .025, .016, 0, .33, .134, BK);
  const box = b.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true); m.chest.add(box);
  const art = (w, h, f) => KIT.tex(w, h, c => { c.clearRect(0, 0, w, h); f(c); }), word = (c, t, x, y, w, px) => { c.fillStyle = BK; c.textAlign = 'center'; c.textBaseline = 'middle'; KIT.fitText(c, t, x, y, w, px, 'bold $px "PT Sans",Arial'); };
  /* Знак «Еды»: миска с завитком пара */
  const swirl = (c, x, y, R) => KIT.bowl(c, x, y, R, BK);
  const line = (c, x, y, px) => { const F = ['bold', 'normal'].map(k => `${k} ${px}px "PT Sans Narrow","PT Sans",Arial`), T2 = ['Индекс', 'Еда'], w = T2.map((t, i) => { c.font = F[i]; return c.measureText(t).width; }), gap = px * .24; let q = x - (w[0] + w[1] + gap) / 2; c.fillStyle = BK; c.textAlign = 'left'; c.textBaseline = 'middle'; T2.forEach((t, i) => { c.font = F[i]; i ? c.fillText(t, q, y) : KIT.red1(c, t, q, y); q += w[i] + gap; }); };
  const face = art(512, 400, c => { swirl(c, 256, 142, 136); line(c, 256, 338, 104); }), one = art(256, 96, c => { swirl(c, 52, 48, 42); word(c, 'Еда', 172, 50, 150, 76); }), put = (map, w, h, x, yy, zz, r) => { const q = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map, transparent: true, alphaTest: .25 })); q.position.set(x, yy, zz); q.rotation.y = r; m.chest.add(q); };
  put(face, .43, .336, 0, y + .005, z - D / 2 - .004, Math.PI); for (const s of [-1, 1]) put(face, .32, .25, s * (W / 2 + .004), y + .005, z, s * Math.PI / 2); put(one, .13, .049, -.045 + .1, .245, .1215, 0);
  /* Пакет с заказом: появляется в руке, когда отдаёт */
  const pk = new KIT.Batch(); pk.box(.2, .24, .12, 0, -.16, .03, '#c99a62'); pk.box(.202, .03, .122, 0, -.1, .03, YE); const bag = m.pack = pk.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true); bag.visible = false; m.limbs.R.p.add(bag); return m;
}
function stride(m, f, dt) {
  const L = m.limbs, k = Math.min(1, f.v / 1.2), give = f.st === 'wait' ? f.lid : 0; f.ph = (f.ph || 0) + f.v * dt * 2.75; const s = Math.sin(f.ph), A = .52 * k; for (const [n, q] of [['L', 1], ['R', -1]]) { const a = L[n], w = s * q; a.l.rotation.x = -w * A; a.k.rotation.x = Math.max(0, Math.sin(f.ph + (q > 0 ? 0 : Math.PI) + 2.2)) * A * 1.25 + .02; a.f.rotation.x = -a.k.rotation.x * .25; const hold = q > 0; a.a.rotation.set(hold ? .1 + w * A * .12 : w * A * .8 - give * .95, 0, q * (hold ? .1 : .07)); a.e.rotation.set(hold ? -2.15 : -.16 - give * .5, 0, hold ? -.42 : 0); } // левая рука держит лямку
  m.pack.visible = give > .15; m.hips.position.y = .87 + Math.abs(Math.cos(f.ph)) * A * .045; m.chest.rotation.set(.05, s * A * .1, 0); m.head.rotation.set(-.04, -s * A * .08, 0);
}

/* ---------- Доставка еды: ровер, а до 2020 года курьер ---------- */
function order(name, cost) {
  const p = WALK.pos, k = TAXI.nearCurb(p); if (!k || k.d > 45) { UI.toast('Сюда не доедут. Подойдите ближе к улице', 'bad'); return; } const f = !!S().free; if (!f && S().money < cost) { UI.toast('Не хватает денег', 'bad'); return; }
  const E = CITY.edge(k.a, k.b), s1 = meet(k.a, k.b, k.t * E.L, E.L), back = s1 - 22 > E.L - 22 - s1, s0 = back ? Math.max(20, s1 - 75) : Math.min(E.L - 20, s1 + 75), rob = year() >= 2020 && CITY.open; if (!f) S().money -= cost; GAME.store();
  food = { name, paid: f ? 0 : cost, a: k.a, b: k.b, L: E.L, s: s0, s1, st: 'go', t: 0, spin: 0, lid: 0, v: 0 }; place(food); if (rob) { const q = food.g = ROVER.model('lavka'); ROVER.host(k.a, k.b); q.rotation.order = 'YXZ'; GAME.core.scene.add(q); } else { const m = food.m = courier(); GAME.core.scene.add(m.root); stride(m, food, 0); } place(food); SND.order(); UI.toast(`Заказ принят: ${name}. ${rob ? 'Ровер' : 'Курьер'} уже едет`, 'good');
}
/* Полоса на тротуаре, где с запасом свободно: у остановки с карманом тротуар узкий */
const WALKY = .1; function lane(e) { const c = CITY.curb(e); for (const d of [2.6, 3.4, 4.2, 5, 2, 1.4, .8]) { let ok = true; for (const q of [-.45, 0, .55]) { const p = CITY.point(e, c + d + q); if (WALK.ground(p.x, p.z, CITY.lift(p.x, p.z) + .5) - CITY.lift(p.x, p.z) < WALKY || WALK.blocked(p.x, p.z, WALK.ground(p.x, p.z, CITY.lift(p.x, p.z) + .5))) { ok = false; break; } } if (ok) return c + d; } return c + .8; }
/* Точка встречи не в кармане остановки: сдвигаем вдоль улицы */
function meet(a, b, s, L) { const at = q => ({ a, b, t: q / L }), min = Math.min(CITY.curb(at(24)), CITY.curb(at(L / 2)), CITY.curb(at(L - 24))); for (let d = 0; d < 60; d += 2) for (const q of [s + d, s - d]) if (q > 24 && q < L - 24 && CITY.curb(at(q)) <= min + .1 && CITY.curb(at(q + 18)) <= min + .1 && CITY.curb(at(q - 18)) <= min + .1) return q; return s; }
function place(f) { const e = { a: f.a, b: f.b, t: f.s / f.L }, w = Math.max(...[-3, 0, 3].map(q => lane({ a: f.a, b: f.b, t: (f.s + q) / f.L }))); f.l = f.l === undefined ? w : f.l + Math.max(-.08, Math.min(.08, w - f.l)); const p = CITY.point(e, f.l), dir = f.s1 >= f.s && f.st === 'go' || f.st === 'bye' && f.out > 0 ? 1 : -1; f.x = p.x; f.z = p.z; f.y = WALK.ground(p.x, p.z, CITY.lift(p.x, p.z) + .5); if (f.st !== 'wait') f.h = Math.atan2(p.d.dx * dir, p.d.dz * dir); if (f.m) { f.m.root.position.set(f.x, f.y, f.z); f.m.root.rotation.y = f.h; } if (f.g) { f.g.position.set(f.x, f.y, f.z); f.g.rotation.y = f.h; for (const w of f.g.userData.wheels || []) w.rotation.x = f.spin / .135; if (f.g.userData.lid) f.g.userData.lid(f.lid * f.lid * (3 - 2 * f.lid)); if (f.g.userData.lamps) f.g.userData.lamps(f.t, f.v < .1, false, false, true); } }
function endFood() { if (!food) return; if (food.g) { GAME.core.scene.remove(food.g); KIT.dispose(food.g); ROVER.host(null); } if (food.m) { GAME.core.scene.remove(food.m.root); food.m.dispose(); } food = null; }
const YUM = { 'Корм для пса': 'Пёс получил корм и сделал вид, что его не кормили неделю', 'Чай с лимоном': 'Чай горячий, лимон настоящий. Жить можно' };
function step(dt) {
  const f = food; if (!f) return; f.t += dt; const P = me(), d = dist(f, P); if (f.m) { stride(f.m, f, dt); if (f.st === 'wait' && d < 14) { const a = Math.atan2(P.x - f.x, P.z - f.z) - f.h; f.h += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 6); f.m.root.rotation.y = f.h; } }
  if (f.st === 'go') { const left = Math.abs(f.s1 - f.s), v = Math.min(f.g ? 2.8 : 1.9, .5 + left * .8); let stop = false; for (const c of CITY.crowd) if (c.on && dist(c, f) < 1.1) stop = true; f.hold = stop ? (f.hold || 0) + dt : 0; f.v = stop && f.hold < 2 ? 0 : v; const q = f.v * dt; if (left <= q + .05) { f.s = f.s1; f.st = 'wait'; f.t = 0; f.v = 0; SND.coin(); UI.toast(`${f.name}: заказ на тротуаре рядом`, 'good'); } else { f.s += Math.sign(f.s1 - f.s) * q; f.spin += q; } place(f); }
  else if (f.st === 'wait') { const near = WALK.on && d < 2.4; f.lid = Math.max(0, Math.min(1, f.lid + (near ? 1 : -1) * dt * 2)); if (near && !f.near) SND.door(); f.near = near; if (f.g) place(f); if (WALK.on && d < 14 && !near) UI.hint('Подойдите за заказом', .4); if (near) { f.got = (f.got || 0) + dt; if (f.got > 1.1) { S().food = (S().food || 0) + 1; GAME.store(); SND.coin(); UI.toast(YUM[f.name] || `${f.name}: съедено. Приятного аппетита`, 'good'); bye(f); } } else f.got = 0; if (f.t > 150) { UI.toast('Заказ никто не забрал, его увезли'); bye(f); } }
  else { f.lid = Math.max(0, f.lid - dt * 2); f.v = f.lid > 0 ? 0 : f.m ? 1.7 : 2.4; f.s += f.out * f.v * dt; f.spin += f.v * dt; if (f.s < 18 || f.s > f.L - 18 || f.t > 9 && d > 45 || f.t > 40) { endFood(); return; } place(f); }
}
function bye(f) { f.st = 'bye'; f.t = 0; f.out = f.s > f.L / 2 ? -1 : 1; }

/* ---------- Дорога домой ---------- */
function homePage(n) { const h = house(); n.append(el('h2', '', 'Дом')); if (!h) return; const d = dist(h, me()); n.append(el('p', '', `${h.name}. ${h.note || 'Пятый этаж, лифт обещают к зиме.'}`), el('p', '', d < 40 ? 'Вы уже дома.' : `Отсюда ${km(d)} по прямой.`)); if (!free()) { n.append(el('p', '', 'Домой можно съездить в «Прогулке».')); return; }
  if (goal) row(n, 'Убрать дорогу', 'Стрелки исчезнут', () => setGoal(null)); else if (d >= 40) row(n, 'Показать дорогу', WALK.on ? 'Точка на карте и стрелки, когда сядете за руль' : 'Стрелки на асфальте', () => setGoal(h), { main: true }); if (WALK.on && d >= 200 && !TAXI.rov && !(TAXI.ride && TAXI.ride.st !== 'bye')) row(n, 'Доехать на такси', h.name, () => { const k = TAXI.nearCurb(h); if (k) { TAXI.cancel(true); TAXI.order(k); } }); }
PAGES.house = homePage;

const canNav = () => free() && !TAXI.rov && !(TAXI.shift && !WALK.on), isHome = g => !!g && g === house();
function setGoal(p) { goal = p; turnT = 0; turnS = ''; GAME.repath(); if (!p) { TAXI.beam(null); UI.toast('Точка убрана'); return; } UI.toast(isHome(p) ? 'Дорога домой показана на карте' : `Едем: ${p.name}`, 'good'); }
/* Ближайший поворот по дороге: «через 120 м направо» */
let turnT = 0, turnS = '', legs = 0;
function turns() { const P = GAME.path, i = GAME.pathIdx; legs = 0; if (WALK.on) return ''; if (!P || !P[i]) { legs = dist(goal, GAME.st); return 'выезжайте на улицу'; } legs = P[i].left; const h = (a, b) => Math.atan2(b.x - a.x, b.z - a.z); let m = 0; for (let j = i + 1; j + 3 < P.length && m < 420; j++) { m += dist(P[j - 1], P[j]); const a = h(P[Math.max(0, j - 3)], P[j]), b = h(P[j], P[Math.min(P.length - 1, j + 3)]), t = Math.atan2(Math.sin(b - a), Math.cos(b - a)); if (Math.abs(t) > .55) return m < 25 ? t > 0 ? 'налево' : 'направо' : `через ${km(m)} ${t > 0 ? 'налево' : 'направо'}`; } return 'прямо'; }
function tick(dt) { step(dt); if (goal && !TAXI.rov) { if ((turnT -= dt) <= 0) { turnT = .3; turnS = turns(); } TAXI.beam(goal); } clock += dt; if (goal && (clock > .5)) { clock = 0; if (GOT()) { const h = isHome(goal); UI.toast(h ? 'Вы дома. Здесь живёт дядя Ваня' : `Приехали: ${goal.name}`, 'good'); SND.coin(); goal = null; GAME.repath(); TAXI.beam(null); } } }
const GOT = () => { const p = me(), d = Math.min(dist(goal, p), !WALK.on && goal.rx !== undefined ? dist({ x: goal.rx, z: goal.rz }, p) : 1e9); return Math.abs(p.v || 0) < 1 && d < (WALK.on ? 7 : isHome(goal) ? 22 : 13); };
function clear() { endFood(); if (goal) TAXI.beam(null); goal = null; }
const dots = () => { const L = []; const h = house(); if (h) L.push({ x: h.x, z: h.z, c: '#4fc27a' }); if (goal && goal !== h) L.push({ x: goal.x, z: goal.z, c: '#e8352a' }); if (food && food.st !== 'bye') L.push({ x: food.x, z: food.z, c: '#ffd23a' }); return L; };
const hud = () => goal ? { num: isHome(goal) ? '⌂' : '⚑', kind: isHome(goal) ? 'Едем домой' : WALK.on ? 'Идём к точке' : smart() ? 'Навигатор' : 'Дорога', name: goal.name, info: legs && !WALK.on ? `${km(legs)}, ${turnS}` : km(dist(goal, me())) } : null;
const nav = () => canNav() ? TAXI.mapDlg(p => setGoal(p), true) : open('maps');
window.PHONE = { nav, smart, setGoal, open, tick, clear, dots, hud, step, get goal() { return goal; }, get food() { return food; }, order };
})();
