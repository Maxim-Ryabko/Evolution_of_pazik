/* Патруль ДПС за рулём: свободное дежурство и шесть миссий. Машины и раскраска в dps.js, нарушители — обычные машины из потока (c.rush, c.pull, c.flee в city.js).
   Подключается к прогулке снаружи, как курьер: подменяет у TAXI tick, target, hud, menu, dots, obst, clear и start.
   save.patrol = { car, mode, gig, stops, honest, bribes }, лучшие оценки миссий в save.pgigs = { id: 2…5 } */
(() => {
'use strict';
const { clamp } = KIT, S = () => GAME.save, P = () => S().patrol || (S().patrol = {}), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rnd = (a, b) => a + Math.random() * (b - a), any = L => L[Math.floor(Math.random() * L.length)], touch = () => matchMedia('(pointer: coarse)').matches;
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; return n; }, $ = id => document.getElementById(id), km = m => m > 950 ? (m / 1000).toFixed(1).replace('.', ',') + ' км' : Math.round(m / 10) * 10 + ' м', ms = t => { t = Math.max(0, Math.ceil(t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const CARS5 = ['volga', 'zhiguli', 'niva', 'kalina', 'granta'], BEST = { ussr: 'volga', n90: 'zhiguli', y2000: 'volga', y2010: 'kalina', y2020: 'granta' }, fits = (id, era) => NIVA.eraOf(id, era) === era;
const carFor = era => { const c = P().car; return c && fits(c, era) ? c : fits(BEST[era], era) ? BEST[era] : CARS5.find(k => fits(k, era)) || 'volga'; };
const MODEL = { kopeyka: '«копейка»', shesterka: '«шестёрка»', semerka: '«семёрка»', moskvich: '«Москвич»', volga: '«Волга»', volga2: '«Волга»', niva: '«Нива»', devyatka: '«девятка»', desyatka: '«десятка»', pyatnashka: '«пятнашка»', priora: '«Приора»', kalina: '«Калина»', granta: '«Гранта»', vesta: '«Веста»', largus: '«Ларгус»' }, modelOf = c => MODEL[c.kind] || 'легковая машина';

/* ---------- Нарушения и водители ---------- */
const FAULT = [ // grave — серьёзное: предупреждением не отделаться
  { t: 'Превышение на 45 км/ч', g: 1, say: ['Командир, я на поезд опаздываю! Поезд, правда, завтра.', 'Да у меня спидометр с прошлого года отдыхает.', 'Это не я быстро еду, это город медленно стоит.'] },
  { t: 'Проезд на красный', g: 1, say: ['Он был розовый! Почти зелёный!', 'Я дальтоник только по понедельникам.', 'Так там же камеры нет… Или есть?'] },
  { t: 'Опасное вождение', g: 1, say: ['Меня жена с борщом ждёт, он стынет!', 'Это я от пчелы уворачивался. От большой пчелы.'] },
  { t: 'Превышение на 12 км/ч', g: 0, say: ['Ой, засмотрелся на ПАЗик. Красивый же!', 'Простите, песня хорошая заиграла, нога сама.'] },
  { t: 'Не горит одна фара', g: 0, say: ['Утром ещё горела, честное слово!', 'Она стесняется. Сегодня же поменяю.'] },
  { t: 'Не пристёгнут ремень', g: 0, say: ['Я пристёгнут! Просто не этим ремнём.', 'Только от магазина отъехал. Уже пристёгиваюсь!'] }];
const OFFER = ['Командир, может, договоримся? Вот тут у меня в правах закладочка…', 'Начальник, давайте без бумажек. Кофе себе купите. Много кофе.', 'А если штраф на месте, но без квитанции? Россия же…', 'Ой, у вас купюра упала. Точно ваша, я видел!'];

/* ---------- Миссии ---------- */
const L = {
  raid: { name: 'Рейд ГАИ', era: 'ussr', kind: 'speed', n: 3, lim: 480, pay: 900, c: '#e6b422', text: 'Лихачи гоняют по улицам на глазах у всего города. Остановите троих и решите, кого штрафовать, а кому хватит строгого разговора.', tip: 'Догоните лихача с сиреной, он прижмётся к обочине' },
  theft: { name: 'Угон во дворе', era: 'n90', kind: 'stolen', n: 1, lim: 330, pay: 1100, c: '#a34a3c', text: 'У соседа дяди Вани угнали машину, а в ней рассада и удочки. Держитесь за угонщиком с сиреной, пока он не сдастся. На красный он не смотрит, а вы смотрите в оба.', tip: 'Держитесь ближе 45 метров с сиреной' },
  honest: { name: 'Честный экипаж', era: 'y2000', kind: 'speed', n: 4, lim: 600, bribe: 1, pay: 1300, c: '#169b46', text: 'Четыре остановки, и каждый водитель хочет «договориться». Деньги лёгкие, но служба собственной безопасности тоже не спит. Решать вам.', tip: 'Каждому решению своя цена' },
  crash: { name: 'Три аварии', era: 'y2010', kind: 'crash', n: 3, lim: 540, pay: 1300, c: '#2f7fc4', text: 'Три аварии за смену, и все в разных концах города. Приезжайте быстро, включайте маячки и закрывайте собой место аварии.', tip: 'Дорога до аварии на стрелках. С сиреной вам уступают' },
  race: { name: 'Гонщики', era: 'y2020', kind: 'stolen', racer: 1, n: 2, lim: 540, pay: 1500, c: '#c23a30', text: 'Двое решили, что проспект это гоночная трасса. Докажите, что нет. Уходят они быстро, но устают раньше вас.', tip: 'Гонщик отмечен на карте красным' },
  night: { name: 'Ночной обход', era: 'y2020', kind: 'point', night: true, n: 6, lim: 540, pay: 1200, c: '#33427c', text: 'Ночь, пустые улицы, шесть точек. Проезжайте их не быстрее 45 км/ч и с маячками, чтобы город видел: дежурный не спит.', tip: 'Маячки включены, скорость до 45' }
}, IDS = Object.keys(L);
const PAY = { speed: 160, crash: 320, stolen: 420, point: 60 };

let J = null, later = [];
const free = () => GAME.mode === 'drive' && !!GAME.task && GAME.task.type === 'free', driving = () => !WALK.on && !!GAME.bus && !!GAME.bus.car, mine = () => !!J && driving() && GAME.bus === J.car;
const key = (k, t) => touch() ? t : `${t}: клавиша ${k}`;

function start() {
  const b = GAME.bus; if (!b || !b.car || b.truck || J) return false; if (b.taxi) b.taxi.off(); if (!b.dps) DPS.deco(b); const M = L[PATROL.gig] || null, id = PATROL.gig; PATROL.gig = ''; J = { car: b, st: 'roam', wait: M ? 4 : 9, t: 0, tt: 0, sum: 0, n: 0, bribe: 0, took: 0, honest: 0, soft: 0, bump: 0, m: 0, last: '', M, id: M ? id : '' };
  UI.toast(M ? `Миссия «${M.name}». ${M.tip}` : `Вы на дежурстве, ${DPS.style(NIVA.now).a}. Патрулируйте улицы, дежурный сообщит о нарушителях`, 'good'); SND.order(); WALK.paint(); return true;
}
function drop() { if (!J) return; const k = J.task; J.task = null; J.st = 'roam'; TAXI.beam(null); if (!k) return; if (k.c) { k.c.rush = k.c.flee = 0; if (k.c.pull) later.push(k); } if (k.solid) later.push(k); GAME.repath(); }
function stop(quiet) {
  if (!J) return; const j = J; drop(); J = null; tidy(true); for (const b of [GAME.bus, GAME.other && GAME.other.bus]) if (b && b.dps && GAME.carOpen(b.id)) { GAME.st.beacon = GAME.st.siren = false; b.dps.off(); } WALK.paint(); if (!quiet) UI.toast(j.n ? `Дежурство окончено. Вызовов: ${j.n}, премия ${GAME.rub(j.sum)}` : 'Дежурство окончено', 'good');
}
/* Отпущенные машины и разбитые убираются, когда игрок отъехал */
function tidy(all) { later = later.filter(k => { const p = k.c ? k.c.g.position : k.at; if (!all && dist(p, GAME.st) < 80 && !(k.c && k.go)) return true; if (k.c) k.c.pull = 0; if (k.solid) { for (const g of k.groups) { GAME.core.scene.remove(g); KIT.dispose(g); } for (const q of k.solid) { const i = CITY.colliders.indexOf(q); if (i >= 0) CITY.colliders.splice(i, 1); } for (const m of k.men) m.dead = true; } return false; }); }

/* ---------- Вызовы ---------- */
function violator(far) {
  const st = GAME.st, fx = Math.sin(st.h), fz = Math.cos(st.h); let b = null, w = 1e9;
  for (const c of CITY.cars) { if (c.bus || c.dps || c.heavy || c.pull || c.rush || c.ramp || c.state !== 'road' || c.L > 5 || CITY.isHw(c.a, c.b) || later.some(k => k.c === c)) continue; const p = c.g.position, d = dist(p, st); if (d < 38 || d > far) continue; const f = ((p.x - st.x) * fx + (p.z - st.z) * fz) / d, q = Math.abs(d - 95) - f * 60 + (MODEL[c.kind] ? 0 : 90); if (q < w) { w = q; b = c; } } return b;
}
const lenOf = e => CITY.edge(e.a, e.b).L, spots = (lo, hi, from = GAME.st) => TAXI.curbs().filter(k => { const l = lenOf(k), s = k.t * l, d = dist(k, from); return d > lo && d < hi && s > 45 && l - s > 40 && !CITY.isHw(k.a, k.b); });
function call(kind) {
  if (kind === 'speed' || kind === 'stolen') {
    const c = violator(220); if (!c) return false; const hard = kind === 'stolen', r = J.M && J.M.racer; c.rush = hard ? r ? 1.85 : 1.7 : 1.5; c.flee = hard ? 1 : 0; J.task = { kind, c, hold: 0, need: hard ? r ? 11 : 13 : 1.6, t: 0, x: c.g.position.x, z: c.g.position.z, F: hard ? null : any(FAULT) }; UI.toast(hard ? r ? `Гонщик на проспекте: ${modelOf(c)}` : `В розыске ${modelOf(c)}. Угонщик уходит!` : `Лихач впереди: ${modelOf(c)}. Включите сирену и догоните`, 'good');
  } else if (kind === 'crash') {
    const e = any(spots(170, 700)) || any(spots(80, 1200)); if (!e) return false; const l = lenOf(e), s = e.t * l, k = { kind, t: 0, work: 0, groups: [], solid: [], men: [] };
    const kinds = CFG.ERAS[CITY.era].cars.filter(q => MODEL[q]), put = (m, off, a) => { const p = CITY.at(e.a, e.b, m, off), g = DPS.plain(any(kinds.length ? kinds : ['shesterka']), any(['#8d2a22', '#3f6f8f', '#d8d5c8', '#4a6b4c'])), h = p.h + a; g.position.set(p.x, CITY.lift(p.x, p.z), p.z); g.rotation.y = h; GAME.core.scene.add(g); k.groups.push(g); const q = { x: p.x, z: p.z, w: .85, d: g.L / 2, c: Math.cos(h), s: Math.sin(h), r: 2.6, lvl: 'down' }; k.solid.push(q); CITY.colliders.push(q); };
    put(s, 6.3, .25); put(s + 4.6, 7, -.85); const pt = CITY.at(e.a, e.b, s, 6.5); k.at = { x: pt.x, z: pt.z }; for (const d of [-1, 1.2]) { const p = CITY.at(e.a, e.b, s + d, CITY.curb(e) + 1.4); k.men.push(CITY.person({ st: 'wait', x: p.x, z: p.z, y: CITY.lift(p.x, p.z) + .13, h: p.h - Math.PI / 2 })); }
    k.e = { a: e.a, b: e.b, t: (s - 15) / l, name: near(k.at) }; J.task = k; UI.toast(`Авария: ${k.e.name}. Вас ждут`, 'good');
  } else { let at = GAME.st; const l = []; for (let i = 0; i < (J.M ? J.M.n : 3); i++) { const q = any(spots(130, 420, at).filter(k => l.every(o => dist(o, k) > 110))) || any(spots(80, 800, at)); if (!q) break; l.push({ a: q.a, b: q.b, t: q.t, x: q.x, z: q.z, name: near(q) }); at = q; } if (!l.length) return false; J.task = { kind, list: l, i: 0, t: 0 }; UI.toast(`Объезд, точек: ${l.length}. Маячки включены, не быстрее 45 км/ч`, 'good'); }
  SND.order(); GAME.repath(); return true;
}
const near = p => { let b = null, d = 1e9; for (const id in CFG.STOPS) { const s = CFG.STOPS[id]; if (s.rest || s.neu && !CITY.open) continue; const q = CITY.point(s, 6), k = dist(q, p); if (k < d) { d = k; b = s; } } return b ? b.name : 'Город'; };

/* Вызов закрыт */
function done(why, pay, kind = J.task && J.task.kind) { J.n++; J.sum += J.M ? 0 : pay; if (!J.M && pay) { S().money += pay; SND.coin(); } P().stops = (P().stops || 0) + 1; if (P().stops === 5) UI.toast('В гардеробе новая форма: полицейский и милиционер', 'good'); GAME.store(); UI.toast(why + (!J.M && pay ? `. Премия ${GAME.rub(pay)}` : ''), 'good'); J.last = kind; drop(); J.wait = J.M ? 5 : rnd(12, 26); }
function lost(why) { UI.toast(why, 'bad'); SND.bad(); drop(); J.wait = J.M ? 5 : rnd(10, 18); }

function dialog(title, text, rows) {
  const d = $('taxi'); if (d.open) d.close(); d.textContent = ''; d.className = 'menu tmenu'; d.append(el('h2', '', title)); for (const t of [].concat(text)) d.append(el('p', '', t)); let pick = rows[0][2]; const esc = e => e.preventDefault(); d.addEventListener('cancel', esc);
  for (const [a, b, f] of rows) { const q = el('button'); q.append(el('b', '', a), el('small', '', b)); q.onclick = () => { pick = f; d.close(); }; d.append(q); }
  GAME.paused = true; for (const k in GAME.input) GAME.input[k] = 0; d.addEventListener('close', () => { d.removeEventListener('cancel', esc); GAME.paused = false; if (J) pick(); }, { once: true }); d.showModal();
}
function talk() {
  const k = J.task, c = k.c, F = k.F; GAME.st.siren = false; k.go = 1;
  if (k.kind === 'stolen') { J.t = 0; const r = J.M && J.M.racer; done(r ? 'Гонщик остановлен, машина едет на штрафстоянку' : 'Угонщик задержан, машину вернут хозяину', PAY.stolen); return; }
  const off = J.M && J.M.bribe || Math.random() < .5, sum = Math.round(rnd(3, 9)) * 100, B = P(), rows = [['Выписать штраф', off ? 'Отказаться от денег и оформить по закону' : F.g ? 'По закону за такое положен штраф' : 'Можно, хотя нарушение мелкое', () => { if (off) { B.honest = (B.honest || 0) + 1; J.honest++; } done(off ? 'Вы отказались от взятки. Честная служба' : 'Штраф выписан', PAY.speed + (off ? 80 : 0)); }], ['Предупредить и отпустить', F.g ? 'Нарушение серьёзное, начальство не поймёт' : 'Мелочь, водитель всё понял', () => { if (F.g) J.soft++; done(F.g ? 'Лихач уехал с улыбкой. Зря' : 'Водитель поблагодарил и поехал аккуратно', F.g ? 0 : PAY.speed); }]];
  if (off) rows.push([`Взять ${GAME.rub(sum)}`, 'Деньги сразу, но может прийти проверка', () => { S().money += sum; J.bribe += sum; J.took++; B.bribes = (B.bribes || 0) + 1; SND.coin(); if (Math.random() < .2 + J.took * .2) J.check = rnd(7, 15); done(`Взяли ${GAME.rub(sum)}. Никто не видел. Наверное`, 0); }]);
  dialog(F.t, [`Машина: ${modelOf(c)}. Водитель: «${any(F.say)}»`].concat(off ? [`И тише: «${any(OFFER)}»`] : []), rows);
}
/* Служба собственной безопасности забирает только то, что было взято */
function inspect() {
  J.check = 0; const n = Math.min(J.bribe, S().money), m = !!J.M; dialog('Проверка!', ['Сзади тихо подъехала служба собственной безопасности. Купюры были меченые.', `Взятки изъяты: ${GAME.rub(J.bribe)}. Жетон на стол, дежурство окончено.`], [['Сдать жетон', m ? 'Миссия провалена, можно пройти ещё раз' : 'И больше так не делать', () => { S().money -= n; GAME.store(); SND.bad(); if (m) finish(true); else stop(true); }]]);
}

/* ---------- Ход дежурства ---------- */
let shake = 0;
function step(dt) {
  if (J && !free()) { stop(true); return; } if (PATROL.auto && free() && driving() && !GAME.seq) { PATROL.auto = false; start(); } if (later.length) tidy(false); if (!J || J.over) return; if (!J.car.root.parent) { stop(true); return; } if (!mine() || GAME.seq || GAME.paused) return;
  const st = GAME.st, j = J; j.tt += dt; j.m += Math.abs(st.v) * dt; if ((st.shake || 0) > shake + .3) j.bump++; shake = st.shake || 0;
  if (j.check > 0 && !(j.task && j.task.c && j.task.c.pull) && (j.check -= dt) <= 0) { inspect(); return; }
  if (!j.task) { if (j.M && j.n >= (j.M.kind === 'point' ? 1 : j.M.n)) { if (!j.check && j.wait < 3.5) { finish(); return; } j.wait -= dt; return; } if ((j.wait -= dt) <= 0) { const k = j.M ? j.M.kind : any(['speed', 'speed', 'speed', 'crash', 'stolen', 'point'].filter(q => q === 'speed' || q !== j.last)); if (!call(k)) j.wait = 1.5; } return; }
  const k = j.task; k.t += dt; if (k.c) chase(k, st, dt); else if (k.kind === 'crash') crash(k, st, dt); else points(k, st);
}
function chase(k, st, dt) {
  const c = k.c, p = c.g.position, d = dist(p, st), jump = Math.hypot(p.x - k.x, p.z - k.z); k.x = p.x; k.z = p.z; if (jump > 30 || !CITY.cars.includes(c)) { k.c = null; c.rush = c.flee = c.pull = 0; lost('Машина скрылась. Ждём новый вызов'); return; }
  if (c.flee) { k.jam = c.v < 1.5 ? (k.jam || 0) + dt : 0; if (k.jam > .9) { c.ghost = 2.5; k.jam = 0; } } // беглец не стоит в заторе
  TAXI.beam(p, d > 16); if (d > 480 || !c.pull && k.t > 200) { lost('Нарушитель ушёл. Ждём новый вызов'); return; }
  if (c.pull) { const E = CITY.edge(c.a, c.b); if (c.pull === 1 && c.state === 'road' && c.off > 8.3 && c.s > 14 && E.L - c.s > 24) c.pull = 2; if (c.pull === 2 && c.v < .15) { if (d < 17 && Math.abs(st.v) < .35) { talk(); return; } UI.hint(d < 17 ? 'Остановитесь' : 'Он остановился. Встаньте рядом', .3); } else UI.hint('Прижимается к обочине. Держитесь сзади', .3); return; }
  const R = k.kind === 'stolen' ? 45 : 32; if (d < R && (st.siren || st.quack > 0)) { k.hold += dt * (st.quack > 0 ? k.kind === 'stolen' ? 1.4 : 3 : 1); if (k.hold >= k.need) { c.pull = 1; c.rush = c.flee = 0; SND.tick(true); UI.toast(k.kind === 'stolen' ? 'Сдаётся! Прижимается к обочине' : 'Водитель вас заметил и останавливается', 'good'); } else if (k.kind === 'stolen') UI.hint(`Не отставайте: ${Math.round(k.hold / k.need * 100)}%`, .3); }
  else { if (k.kind === 'stolen') k.hold = Math.max(0, k.hold - dt * .35); if (d < 70 && !st.siren) UI.hint(d < R && GAME.bus.hasQuack ? touch() ? 'Сирена или «крякалка»' : 'Сирена: клавиша V, «крякалка»: клавиша 1' : key('V', 'Включите сирену'), .3); }
}
function crash(k, st, dt) {
  if (dist(k.at, st) > 60 || !GAME.inZone(k.e)) return; if (Math.abs(st.v) > .35) { UI.hint('Остановитесь перед аварией', .3); return; } if (!st.beacon) { UI.hint(key('B', 'Включите маячки'), .3); return; } st.siren = false; k.work += dt; if (k.work < 9) { UI.hint(['Осматриваем место аварии…', 'Составляем схему…', 'Водители помирились и подписывают…'][Math.min(2, Math.floor(k.work / 3))], .3); return; } done('Авария оформлена', PAY.crash);
}
function points(k, st) {
  const p = k.list[k.i], d = dist(p, st); if (d < 60 && !st.beacon) UI.hint(key('B', 'Включите маячки'), .3); else if (d < 40 && Math.abs(st.v) > 12.6) UI.hint('Помедленнее: до 45 км/ч', .3); if (d > 14 || !st.beacon || Math.abs(st.v) > 12.6) return; k.i++; SND.coin(); GAME.repath(); if (k.i >= k.list.length) { k.i--; done('Объезд закончен, всё спокойно', PAY.point * k.list.length); } else UI.toast(`Точка ${k.i} из ${k.list.length}. Дальше: ${k.list[k.i].name}`, 'good');
}
const target = () => mine() && J.task && !J.over ? J.task.e || J.task.list && J.task.list[J.task.i] || null : null;

/* ---------- Итог миссии ---------- */
function finish(bad) {
  const j = J, M = j.M, s = S(), late = Math.max(0, j.tt - M.lim), time = clamp(100 - late / M.lim * 200, 0, 100), care = clamp(100 - j.bump * 12, 0, 100), B = [['Время', time], ['Аккуратность', care]]; drop(); j.over = true; if (M.kind === 'speed') B.push(['Честность', bad ? 0 : clamp(100 - j.took * 40 - j.soft * 20, 0, 100)]);
  const bars = B.map(([a, v]) => [a, Math.round(v)]), all = bars.reduce((a, x) => a + x[1], 0) / bars.length, mark = bad ? 2 : Math.min(j.took ? 4 : 5, all >= 88 ? 5 : all >= 72 ? 4 : all >= 50 ? 3 : 2), pay = bad ? 0 : Math.round(M.pay * (.4 + .6 * all / 100) / 10) * 10, G = s.pgigs = s.pgigs || {}, best = G[j.id] || 0; if (!bad) G[j.id] = Math.max(best, mark); s.money += pay; GAME.store();
  const text = bad ? 'Меченые купюры, понятые, протокол. В следующий раз лучше выписать штраф.' : j.took ? 'Начальство довольно, но бумажник подозрительно толстый. На пятёрку честный экипаж денег не берёт.' : j.soft ? 'Работа сделана, но серьёзных нарушителей лучше не отпускать.' : care < 70 ? 'Служебную машину придётся рихтовать. Тормозите заранее.' : late ? 'Справились, но диспетчер уже звонил дважды.' : 'Отличная служба! Город спит спокойно, лихачи тоже дома.';
  GAME.paused = true; for (const k in GAME.input) GAME.input[k] = 0; GAME.st.siren = false; if (!bad) SND.era(); const rows = [['Время', ms(j.tt)], ['Проехали', (j.m / 1000).toFixed(1).replace('.', ',') + ' км'], ['Удары', j.bump]]; if (j.honest) rows.push(['Отказались от взяток', j.honest]); if (j.took) rows.push(['Взяток', j.took]);
  UI.result({ mark, best, done: bad ? 'Миссия провалена' : '', name: `Миссия «${M.name}»`, text, bars, rows, pay, plain: true, again: () => { GAME.paused = false; const id = j.id; stop(true); PATROL.gig = id; start(); }, depot: () => { GAME.paused = false; stop(true); GAME.openGarage(); } });
}

/* ---------- Табличка, меню, карта ---------- */
function hud() {
  if (!mine()) return null; const k = J.task, st = GAME.st, M = J.M, more = M ? ` · ${ms(Math.max(0, M.lim - J.tt))}` : '', num = CITY.era === 'ussr' || CITY.era === 'n90' ? 'Г' : 'Д'; if (!k) return { num, kind: M ? M.name : 'Дежурство', name: M ? M.kind === 'point' ? J.n ? 'Обход закончен' : 'Скоро первая точка' : `Готово ${Math.min(J.n, M.n)} из ${M.n}` : GAME.task.near || 'Патрулируем улицы', info: more ? more.slice(3) : '' };
  if (k.c) return { num, kind: k.c.pull ? 'Остановка' : k.kind === 'stolen' ? 'Погоня' : 'Лихач', name: modelOf(k.c).replace(/^./, x => x.toUpperCase()), info: km(dist(k.c.g.position, st)) + more }; const t = target(), R = GAME.path, i = GAME.pathIdx; return { num, kind: k.kind === 'crash' ? 'Едем на аварию' : `Точка ${k.i + 1} из ${k.list.length}`, name: t ? t.name : '', info: (R && R[i] ? km(R[i].left) : 'выезжайте на дорогу') + more };
}
function menu() {
  if (Math.abs(GAME.st.v) > .5) { UI.hint('Сначала остановитесь', 1.4); return true; } const rows = [['Продолжить', J ? 'Вернуться за руль' : 'Просто покататься', () => {}]], d = $('taxi');
  if (!J) { rows.unshift(['Заступить на дежурство', 'Нарушители, аварии и объезды', () => {}]); rows.splice(1, 0, ['Построить маршрут', 'Найти улицу и дом на карте', () => TAXI.where()]); } else { if (J.task && !J.M) rows.push(['Пропустить вызов', 'Дежурный передаст его другому экипажу', () => { drop(); J.wait = 5; }]); rows.push([J.M ? 'Закончить миссию' : 'Закончить дежурство', J.n ? `Вызовов: ${J.n}` : 'Вызовов пока не было', () => stop()]); }
  if (J) { dialog(J.M ? J.M.name : 'Дежурство', [], rows); return true; } d.textContent = ''; d.className = 'menu tmenu'; d.append(el('h2', '', 'Патруль')); rows.forEach(([a, b], i) => { const q = el('button'); q.append(el('b', '', a), el('small', '', b)); q.onclick = () => { d.close(); if (!i) start(); else if (i === 1) TAXI.where(); }; d.append(q); }); d.showModal(); return true;
}
{
  const A = window.TAXI, o = { tick: A.tick, target: A.target, hud: A.hud, menu: A.menu, dots: A.dots, obst: A.obst, clear: A.clear, start: A.start };
  A.tick = dt => { o.tick(dt); step(dt); }; A.target = () => target() || (mine() ? null : o.target()); A.hud = () => hud() || o.hud(); A.menu = () => free() && driving() && (J || GAME.bus.dps) ? menu() : o.menu();
  A.dots = () => { const l = o.dots(); if (J && J.task) { const k = J.task; if (k.c) l.push({ x: k.c.g.position.x, z: k.c.g.position.z, c: '#e8352a' }); else if (k.list) for (let i = k.i + 1; i < k.list.length; i++) l.push({ x: k.list[i].x, z: k.list[i].z, c: '#7fb2ff' }); } return l; };
  A.obst = () => { const l = o.obst(); for (const k of [J && J.task].concat(later)) if (k && k.solid) for (const q of k.solid) for (const s of [-1.3, 1.3]) l.push({ x: q.x + q.s * s, z: q.z + q.c * s, y: CITY.lift(q.x, q.z) }); return l; };
  A.clear = () => { stop(true); tidy(true); o.clear(); }; A.start = () => { if (GAME.bus && GAME.bus.dps) { stop(true); if (GAME.bus.dps) GAME.bus.dps.off(); } return o.start(); };
}

/* ---------- Карточка в депо ---------- */
const eraNow = () => P().mode === 'gigs' ? L[sel()].era : S().walkEra || 'y2020', sel = () => L[P().gig] ? P().gig : IDS.find(k => !(S().pgigs || {})[k]) || IDS[0];
function run(id) { const s = S(), M = L[id], night = s.night, era = M ? M.era : s.walkEra || 'y2020'; s.walkEra = era; PATROL.auto = true; PATROL.gig = M ? id : ''; if (M) s.night = !!M.night; try { GAME.startLine(carFor(era), undefined, 'ride'); } finally { s.night = night; GAME.store(); } }
function pickRow(n, title, L0, now, set, cls = 'yrs') { const l = el('div', 'livs'), r = el('div', cls); l.append(el('h3', '', title)); for (const [k, t] of L0) { const q = el('button', '', t); q.setAttribute('aria-pressed', k === now); q.onclick = () => set(k); r.append(q); } l.append(r); n.append(l); }
function card(n, draw) {
  const s = S(), B = P(), gigs = B.mode === 'gigs', era = eraNow(), st = DPS.style(era), hd = el('div'), dl = el('dl'), row = (a, c) => dl.append(el('dt', '', a), el('dd', '', c)), c = el('div', 'cta'), go = el('button', 'go', gigs ? 'Начать миссию' : 'Заступить на дежурство'); c.append(go);
  hd.append(el('h2', '', 'Патруль ДПС'), el('p', 'sub', `${st.a}, ${DPS.nameOf(era)}, ${CFG.ERAS[era].year} год`)); n.append(hd); pickRow(n, 'Режим', [['', 'Дежурство'], ['gigs', 'Миссии']], gigs ? 'gigs' : '', k => { B.mode = k; GAME.store(); draw(); }, 'yrs duo2');
  if (gigs) { const id = sel(), M = L[id], G = s.pgigs || {}; row('Оплата', 'до ' + GAME.rub(M.pay)); const l = el('div', 'livs gigs'); l.append(el('h3', '', `Миссии, пройдено ${IDS.filter(k => G[k]).length} из ${IDS.length}`)); for (const k of IDS) { const o = L[k], b = el('button'), i = el('i', '', String(CFG.ERAS[o.era].year)), t = el('span'); i.style.background = o.c; t.append(el('b', '', o.name), el('small', '', G[k] ? 'пройдена' + (MARKS.on ? ', оценка ' + G[k] : '') : 'ещё не пройдена')); b.append(i, t); b.setAttribute('aria-pressed', k === id); b.onclick = () => { B.gig = k; GAME.store(); draw(); }; l.append(b); } n.append(l, el('p', '', M.text), dl); go.onclick = () => run(id); }
  else { row('Вызовов', String(B.stops || 0)); if ((B.stops || 0) < 5) row('До формы в гардеробе', 'ещё ' + (5 - (B.stops || 0))); row('Отказов от взяток', String(B.honest || 0)); if (B.bribes) row('Взяток', String(B.bribes)); n.append(el('p', '', 'Ездите по городу с маячками и сиреной. Дежурный сообщает о лихачах, угонах и авариях. Кого штрафовать, а кого отпустить, решаете вы. Если предложат деньги, тоже вы.'), dl); pickRow(n, 'Год на улице', Object.keys(CFG.ERAS).map(k => [k, String(CFG.ERAS[k].year)]), era, k => { s.walkEra = k; GAME.store(); draw(); }); go.onclick = () => run(''); }
  pickRow(n, 'Служебная машина', CARS5.filter(k => fits(k, era)).map(k => [k, CFG.BUSES[k].name]), carFor(era), k => { B.car = k; GAME.store(); draw(); }, 'yrs duo2'); n.append(c);
}
{ const C = COURIER, o = { card: C.card, key: C.key, stage: C.stage }; C.rows.push(['patrol', 'Патруль ДПС', 'дежурство и шесть миссий']); C.card = (k, n, draw) => k === 'patrol' ? card(n, draw) : o.card(k, n, draw); C.key = k => k === 'patrol' ? 'patrol' + eraNow() + carFor(eraNow()) : o.key(k); C.stage = k => { if (k !== 'patrol') return o.stage(k); NIVA.now = eraNow(); const b = BUS.build(carFor(NIVA.now), null); DPS.deco(b); b.root.position.z = -(b.zF - b.fullLen / 2); return b; }; }
window.PATROL = { auto: false, gig: '', L, IDS, start, stop, step, call, run, menu, get on() { return !!J || !!(GAME.bus && GAME.bus.dps); }, get job() { return J; } };
})();
