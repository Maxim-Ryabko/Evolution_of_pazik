/* Учебные автобусы: знаки «У», окно и кабина наставника за спиной ученика, свои уроки.
   Кузов и кабина ученика — от обычных КАМАЗ-6282 и ЛиАЗ-5292, здесь только отличия. */
(function () {
'use strict';
const T = THREE, { clamp } = KIT, B = CFG.BUSES, SEAT = 1.3, BACK = .55; // кресло наставника за креслом ученика и перегородка за ним
Object.assign(CFG.LIVERIES, {
  teach_blue: Object.assign({}, CFG.LIVERIES.electro_blue, { name: 'Учебный электробус', roofText: 'Учебный электробус', locked: true }),
  ny_teach: Object.assign({}, CFG.LIVERIES.ny_lights, { name: 'Новогодняя с гирляндой', roofText: 'Учебный электробус' }),
  teach_green: { name: 'Белый с зелёной полосой', lower: '#f0f1ec', pillars: '#f0f1ec', roof: '#f0f1ec', bumper: '#4a4d4c', stripes: [{ at: .58, h: .24, color: '#1f8a45' }], locked: true }
});
const about = 'Ученик за рулём, наставник за его спиной на возвышении: у него свои педали и кнопка «Стоп». Клавиша C в кабине пересаживает вас на его место.';
const add = (id, from, kind, o, m) => {
  const b = Object.assign({}, B[from], { id, base: B[from].base || from, tab: 'missions', mission: kind, price: 0, badge: undefined, showDenied: undefined, liveryLocked: true, board: 'Учебный' }, o); b.g = Object.assign({}, b.g, { teach: true, glassCab: !!b.electric }); b.cap -= 4;
  const all = Object.entries(B); for (const [k] of all) delete B[k]; for (const [k, v] of all) { B[k] = v; if (k === from) B[id] = b; } // в списке стоит сразу за своей моделью
  CFG.MISSIONS[kind] = Object.assign({ bus: id, teach: true, pay: 800 }, m); DUR.MIN[kind] = 5;
};
add('liazlearn', 'liaz5292', 'learnl', { name: 'Учебный ЛиАЗ', years: 'ЛиАЗ-5292 автошколы, 2003–н. в.', liveries: ['teach_green'] }, { name: 'Обучение: большой автобус', text: 'Двенадцать метров, три двери и наставник за спиной. ' + about });
add('kamazlearn', 'kamaz6282', 'learnk', { name: 'Учебный КАМАЗ', years: 'КАМАЗ-6282 автошколы, 2018–н. в.', liveries: ['teach_blue', 'ny_teach'], liveryLocked: false }, { name: 'Обучение: электробус', text: 'Он разгоняется быстро и без звука, к этому надо привыкнуть. ' + about });
add('liazgen', 'liaz5292', 'genl', { name: 'ЛиАЗ, новое поколение', years: 'ЛиАЗ-5292 автошколы, вы наставник', liveries: ['teach_green'] }, { pupil: true, pay: 1600, comfortName: 'Уверенность', name: 'Новое поколение: Паша', text: 'Теперь за спиной ученика сидите вы. Паша только что сдал экзамен и уверен, что дальше будет легче…' });
add('kamazgen', 'kamaz6282', 'gene', { name: 'КАМАЗ, новое поколение', years: 'КАМАЗ-6282 автошколы, вы наставник', liveries: ['teach_blue', 'ny_teach'], liveryLocked: false }, { pupil: true, pay: 1800, comfortName: 'Уверенность', name: 'Новое поколение: Кира', text: 'Кира выучила теорию наизусть и садится за руль электробуса. Вы сзади, с педалью и кнопкой «Стоп»…' });

/* ---------- Кузов ---------- */
const seatZ = S => S.zF - S.front.edge(1.4) - 1.2;
const wall = S => seatZ(S) - SEAT - BACK; // перегородка между наставником и салоном
/* Левый борт: окно ученика, за ним отдельное окно наставника (низ не заходит на колёсную арку), дальше обычные окна салона */
function windows(S, a, b, y0, y1, r, rest, wheel) { const z = seatZ(S), w = wall(S), low = Math.max(y0 - .16, wheel * 2 + .11 + .08); return rest(a, w - .1).concat([{ z0: w, z1: z - .6, y0: Math.min(low, y0), y1, r }, { z0: z - .5, z1: b, y0, y1, r }]); }
const sign = () => KIT.tex(256, 256, c => { // белый треугольник с красной каймой и буквой «У»
  c.lineJoin = 'round'; const tri = (y0, x0, y1) => { c.beginPath(); c.moveTo(128, y0); c.lineTo(256 - x0, y1); c.lineTo(x0, y1); c.closePath(); };
  tri(18, 14, 232); c.fillStyle = c.strokeStyle = '#d3211d'; c.lineWidth = 16; c.fill(); c.stroke(); tri(64, 54, 208); c.fillStyle = '#ffffff'; c.fill();
  c.fillStyle = '#111111'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = 'bold 112px "PT Sans","Arial",sans-serif'; c.fillText('У', 128, 200); });
function build({ g, F, R, M, B: part, group, api, S, strip, V, body, legs, head, X0, K }) {
  const map = sign(), put = (cap, x0, y0) => { const m = new T.Mesh(strip(cap, x0, x0 + .36, y0, y0 + .36, .035, 6), new T.MeshLambertMaterial({ map, transparent: true, emissive: '#ffffff', emissiveIntensity: .18, emissiveMap: map, depthWrite: false })); m.renderOrder = 4; group.add(m); };
  put(F, -1.0, F.o.glass[0] + .16); put(R, -.8, R.o.glass[0] + (R.o.glass[1] - R.o.glass[0] - .36) / 2);
  const hw = g.w / 2, z1 = seatZ(S), z = z1 - SEAT, w = wall(S), eye = F.o.glass[0] + .5 + .42, b = part('inner'), t = part('trim'), rail = part('rail'), pod = eye - 1.17, front = z1 - .54, inn = -.08, out = hw - .08, mid = (inn + out) / 2, W = out - inn;
  // подиум со ступенькой: под ним колёсная арка
  b.box(W, pod - g.floor, front - w, mid, (pod + g.floor) / 2, (front + w) / 2, '#565c60'); b.box(W, .02, front - w, mid, pod + .01, (front + w) / 2, '#2f3437'); t.box(.05, .014, front - w, inn + .025, pod + .025, (front + w) / 2, '#e8b71a');
  b.box(.26, (pod - g.floor) / 2, .6, inn - .13, g.floor + (pod - g.floor) / 4, z + .25, '#6b7175'); t.box(.05, .014, .6, inn - .235, g.floor + (pod - g.floor) / 2 + .007, z + .25, '#e8b71a');
  // глухая перегородка в салон со смотровым окном и боковая стенка с проходом
  const cab = g.glassCab, top = g.top - .03, y0 = cab ? 1.22 : 1.5, y1 = cab ? top - .12 : 2.25; b.box(W, y0 - g.floor, .05, mid, (y0 + g.floor) / 2, w, '#c3c9cc'); b.box(W, top - y1, .05, mid, (top + y1) / 2, w, '#c3c9cc'); for (const x of [inn + .05, out - .05]) b.box(.1, y1 - y0, .05, x, (y0 + y1) / 2, w, '#c3c9cc');
  part('glass').box(W - .2, y1 - y0, .012, mid, (y0 + y1) / 2, w, '#ffffff');
  const zs = z - .12, ze = cab ? z1 + .72 : zs, side = zs => { b.box(.045, y0 - g.floor, zs - w, inn, (y0 + g.floor) / 2, (zs + w) / 2, '#c3c9cc'); b.box(.045, top - y1, zs - w, inn, (top + y1) / 2, (zs + w) / 2, '#c3c9cc'); part('glass').box(.012, y1 - y0, zs - w, inn, (y0 + y1) / 2, (zs + w) / 2, '#ffffff'); };
  side(ze);
  if (cab) { // КАМАЗ: сплошная перегородка из тёмного стекла отделяет ученика и наставника от салона, в ней дверь с ручкой
    for (const q of [w + .02, zs, z1 + .1, ze]) t.box(.06, top - g.floor, .045, inn, (top + g.floor) / 2, q, '#1d2124'); for (const y of [y0, y1]) t.box(.06, .04, ze - w, inn, y, (ze + w) / 2, '#1d2124');
    t.box(.09, .035, .16, inn, y0 - .12, zs + .2, '#aeb6ba'); for (const y of [y0 + .1, y1 - .1]) t.box(.075, .1, .03, inn, y, z1 + .06, '#8e979c');
  } else { rail.cyl(.018, .018, top - g.floor, inn, (top + g.floor) / 2, zs, '#e8b71a', 8); rail.cyl(.018, .018, front - zs, inn, pod + .82, (front + zs) / 2, '#e8b71a', 8, Math.PI / 2); rail.cyl(.018, .018, .82, inn, pod + .41, front - .02, '#e8b71a', 8); }
  if (cab) { // «Стажёр за рулём» сзади и по бортам
    const map = KIT.tex(1024, 400, (c, W2, H2) => { c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; const f = 'bold $px "PT Sans","Arial",sans-serif'; KIT.fitText(c, 'Стажёр', W2 / 2, H2 * .27, W2 * .96, 210, f); KIT.fitText(c, 'за рулём', W2 / 2, H2 * .75, W2 * .96, 210, f); }), mt = new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false, emissive: '#ffffff', emissiveIntensity: .25, emissiveMap: map }), sticker = m => { m.renderOrder = 4; group.add(m); };
    sticker(new T.Mesh(strip(R, -.6, .6, g.belt - .02, g.belt + .43, .02, 8), mt));
    for (const q of [1, -1]) { const X = S.axles.map(a => [a - g.wheel - .2, a + g.wheel + .2]).concat(q < 0 ? S.doors.map(d => [d.z - d.w / 2 - .08, d.z + d.w / 2 + .08]) : []).sort((m, n) => m[0] - n[0]); let best = [0, 0]; for (let i = 1; i < X.length; i++) if (X[i][0] - X[i - 1][1] > best[1] - best[0]) best = [X[i - 1][1], X[i][0]]; const wd = Math.min(1.35, best[1] - best[0] - .1), m = new T.Mesh(new T.PlaneGeometry(wd, wd * 400 / 1024), mt); m.rotation.y = q * Math.PI / 2; m.position.set(q * (hw + .014), g.belt - .36, best[1] - wd / 2 - .06); sticker(m); }
  }
  // кресло
  b.box(.52, .11, .5, X0, eye - .73, z, K.seat); b.box(.52, .74, .11, X0, eye - .37, z - .27, K.seat, -.1); b.box(.28, .18, .09, X0, eye + .08, z - .32, K.seat, -.1); b.box(.3, .3, .3, X0, pod + .16, z, '#26292b');
  // дублирующие педали: левее тормоз, правее газ
  for (const [x, wd, h] of [[X0 + .1, .11, .1], [X0 - .12, .075, .2]]) { t.box(.02, .16, .02, x, pod + .1, front - .07, '#8e979c', .5); t.box(wd, .02, h, x, pod + .12, front - .14, '#1b1d1f', -.75); for (const q of [-1, 0, 1]) t.box(wd - .02, .006, .012, x, pod + .134 + q * h * .23, front - .15 + q * h * .23, '#7d868b', -.75); }
  // пульт: «Стоп», сигнал, двери. Наклонён к наставнику, кнопки нажимаются мышью и пальцем (game.js)
  { const px = X0 - .315, py = eye - .33, pz = z + .66, pan = new T.Group(), box = new KIT.Batch(), hits = [], cap = {}; t.cyl(.022, .032, py - pod - .03, px, (py + pod - .03) / 2, pz, '#2a2e31', 10);
    pan.position.set(px, py, pz); pan.rotation.x = -.62; pan.scale.setScalar(.88); box.box(.25, .05, .27, 0, -.025, 0, '#24282b'); group.add(pan);
    const knob = (n, u, v, r, c, h, w, d) => { const g1 = new T.Group(), q = new KIT.Batch(), hit = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ visible: false, side: T.DoubleSide })); q.cyl(r, r * 1.04, h, 0, h / 2, 0, c, 20); g1.add(q.mesh(M.trim)); g1.position.set(u, .002, v); pan.add(g1); cap[n] = g1; hit.rotation.x = -Math.PI / 2; hit.position.set(u, h, v); hit.userData.a = n; pan.add(hit); hits.push(hit); };
    box.cyl(.062, .062, .006, 0, .003, .06, '#f2c31a', 20); pan.add(box.mesh(M.trim)); knob('stop', 0, .06, .047, '#d3211d', .036, .24, .14); knob('doors', .058, -.045, .027, '#2f9a4a', .02, .12, .12); knob('horn', -.058, -.045, .027, '#1b6fae', .02, .12, .12);
    const lab = (s, u, v, wd, h) => { const m = new T.Mesh(new T.PlaneGeometry(wd, h), new T.MeshBasicMaterial({ map: KIT.tex(256, Math.round(256 * h / wd), (c, w2, h2) => { c.fillStyle = '#24282b'; c.fillRect(0, 0, w2, h2); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; KIT.fitText(c, s, w2 / 2, h2 / 2, w2 * .94, h2 * .9, 'bold $px "PT Sans Narrow","Arial Narrow",sans-serif'); }) })); m.position.set(u, .004, v); m.rotation.set(-Math.PI / 2, 0, Math.PI); pan.add(m); };
    lab('СТОП', .092, .06, .056, .026); lab('ДВЕРИ', .058, -.095, .09, .027); lab('СИГНАЛ', -.058, -.095, .1, .027);
    api.pult = { hits, hit(ray) { const h = api.seat2 && ray.intersectObjects(hits, false)[0]; return h ? h.object.userData.a : null; }, down(n, on) { cap[n].position.y = on ? -.012 : .002; } }; }
  // сам наставник: оранжевый жилет, руки на коленях
  const man = new T.Group(); man.add(new T.Mesh(body, M.people), new T.Mesh(head, M.people), new T.Mesh(legs(.02, .12), new T.MeshLambertMaterial({ vertexColors: true, color: '#2b3340' }))); man.position.set(X0, eye - 1.05, z); group.add(man);
  const E1 = api.eye, E2 = V(X0, eye - .02, z - .05); api.mentor = man; api.seat2 = false; api.flipSeat = on => { api.seat2 = !!on; api.eye = on ? E2 : E1; };
}

/* ---------- Уроки: те же тринадцать шагов, что у ПАЗика, и ещё два про педаль наставника ---------- */
const kmh = () => Math.abs(GAME.st.v) * 3.6, still = () => Math.abs(GAME.st.v) < .12;
function lessons(base, electric) {
  const L = base.map(x => x.slice()); L[0] = ['Газ', electric ? 'Электробус трогается резко: нажмите газ коротко и разгонитесь (W или кнопка «Газ»)' : 'Он длиннее и тяжелее ПАЗика: разгоняйтесь плавно (W или кнопка «Газ»)', L[0][2]];
  L[2] = ['Место наставника', 'Пересядьте к наставнику: нажимайте C или «Камера», пока не увидите ученика со спины', () => GAME.camMode === 1 && GAME.bus.seat2]; L[12] = ['Можно ехать', 'Закройте двери: клавиша F. Впереди последний урок', L[12][2]];
  L.push(['Педаль наставника', 'Разгонитесь до 30 км/ч и ничего не бойтесь', (d, z, dt) => { const s = GAME.st, k = GAME.task; if (!k.dual && kmh() >= 29) { k.dual = 1; SND.bad(); UI.toast('Наставник: «Стоп!» Он нажал свою педаль тормоза', 'bad'); } if (k.dual) { s.v = Math.sign(s.v) * Math.max(0, Math.abs(s.v) - 5.5 * dt); if (still()) return true; } return false; }]);
  L.push(['Готово', 'Вот зачем вторая кабина: ошибку ученика всегда можно остановить. Отпустите педали', () => { const k = GAME.task; k.rest = (k.rest || 0) + (still() ? 1 : 0); return k.rest > 150; }]); return L;
}
window.TEACH = { build, windows, wall, lessons };
})();
