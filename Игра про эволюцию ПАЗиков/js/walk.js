/* Персонаж: водитель выходит из автобуса и гуляет по городу. Камера от третьего и от первого лица, телефон по эпохе, одежда на выбор. */
(function () {
'use strict';
const T = THREE, { Batch, tex, clamp, damp, wrap, fitText } = KIT, $ = id => document.getElementById(id);
/* ---------- Гардероб. need — миссия, за которую дарят куртку ---------- */
const WEAR = {
  jacket: { name: 'Куртка', list: [
    { id: 'form', name: 'Форма водителя', c: '#33506e', a: '#22384f' }, { id: 'red', name: 'Красная ветровка', c: '#c23a30', a: '#f1ede2' }, { id: 'green', name: 'Зелёная парка', c: '#55693f', a: '#3c4a2d' }, { id: 'black', name: 'Чёрная кожаная', c: '#25272b', a: '#4a4e55' }, { id: 'jean', name: 'Джинсовая', c: '#5b7fa8', a: '#d9b36a' }, { id: 'grey', name: 'Серая толстовка', c: '#9a9fa5', a: '#6d7278' }, { id: 'rain', name: 'Жёлтый дождевик', c: '#e8b820', a: '#b98d10' },
    { id: 'taxi', name: 'Форма таксиста', c: '#f7c117', a: '#1b1d20', arm: '#1b1d20', text: 'ТАКСИ', ink: '#1b1d20' }, { id: 'mostrans', name: '«Московский транспорт»', c: '#2f9fe6', a: '#ffffff', text: 'МОСКОВСКИЙ ТРАНСПОРТ', need: 'story24' }, { id: 'mgt', name: '«Мосгортранс»', c: '#a4abaf', a: '#f3c318', text: 'МОСГОРТРАНС', ink: '#2b3034', need: 'story43' }, { id: 'mta', name: '«Мострансавто»', c: '#f2f3f1', a: '#e4681c', text: 'МОСТРАНСАВТО', ink: '#1d4b8f', need: 'x_golazvoyage' },
    { id: 'b07', name: '«Борт 07»', c: '#e2b23a', a: '#f4ecd6', text: 'БОРТ 07', ink: '#7a1f1c', need: 'story7' }, { id: 'rzd', name: '«Железная дорога»', c: '#d5281f', a: '#8f959a', text: 'ЖЕЛЕЗНАЯ ДОРОГА', refl: true, need: 'rzd' }, { id: 'mchs', name: '«МЧС»', c: '#1f3a78', a: '#ee7a1c', text: 'МЧС', refl: true, need: 'fire' }, { id: 'post', name: '«Почта»', c: '#1f55a5', a: '#f1f1ee', text: 'ПОЧТА', need: 'post' }, { id: 'med', name: '«Медпомощь»', c: '#eef1f1', a: '#c8322b', text: 'МЕДПОМОЩЬ', ink: '#c8322b', refl: true, need: 'med' }, { id: 'aero', name: '«Аэропорт»', c: '#20262e', a: '#e6502a', text: 'АЭРОПОРТ', need: 'aero' }, { id: 'hockey', name: 'Хоккейная «Светлогорск»', c: '#1d6b57', a: '#f1f1ee', arm: '#f1f1ee', text: 'СВЕТЛОГОРСК', need: 'x_kamaz5299' }, { id: 'electro', name: '«Электробус»', c: '#f1f3f2', a: '#35b27a', arm: '#35b27a', text: 'ЭЛЕКТРОБУС', ink: '#1c7a52', need: 'x_kamaz6282' }, { id: 'metro', name: '«Московское метро»', c: '#1b2a4a', a: '#d8232a', text: 'МОСКОВСКОЕ МЕТРО', need: 'story67' }, { id: 'ctl', name: '«Контролёр»', c: '#2b3a55', a: '#d9a23a', text: 'КОНТРОЛЁР', ink: '#f3c318', need: 'story75' }, { id: 'police', name: 'Форма полицейского', c: '#1b2436', a: '#a3262c', text: 'ПОЛИЦИЯ', refl: true, need: 'police' }, { id: 'milit', name: 'Форма милиционера', c: '#56657a', a: '#a3262c', text: 'МИЛИЦИЯ', need: 'police' }] },
  hat: { name: 'Головной убор', list: [{ id: 'none', name: 'Без головного убора', c: 'linear-gradient(135deg,#f1ebda 46%,#b9502a 46% 54%,#f1ebda 54%)' }, { id: 'kolya', name: 'Кепка дяди Коли', c: '#3b3f42', a: '#2a2d30' },
    { id: 'base', name: 'Красная бейсболка', c: '#c23a30', a: '#f1ede2' }, { id: 'taxi', name: 'Кепка таксиста с шашечками', c: '#f7c117', a: '#1b1d20' }, { id: 'fura', name: 'Форменная фуражка', c: '#2b3f58', a: '#17212e' }, { id: 'knit', name: 'Вязаная шапка с помпоном', c: '#2f6fc0', a: '#f1f1ee' }, { id: 'ushanka', name: 'Ушанка', c: '#4a3a2c', a: '#8a6a48' }, { id: 'panama', name: 'Панама', c: '#cdbf97', a: '#6d7f52' }, { id: 'straw', name: 'Соломенная шляпа', c: '#e3c878', a: '#a8322a' }, { id: 'metro', name: 'Кепка с буквой «М»', c: '#26364f', a: '#17212e', need: 'story67' }, { id: 'police', name: 'Фуражка полицейского', c: '#1b2436', a: '#a3262c', need: 'police' }, { id: 'milit', name: 'Фуражка милиционера', c: '#56657a', a: '#a3262c', need: 'police' }] },
  pants: { name: 'Штаны и шорты', list: [{ id: 'dark', name: 'Тёмные брюки', c: '#2c3138' }, { id: 'jeans', name: 'Джинсы', c: '#3f5f8a' }, { id: 'khaki', name: 'Хаки', c: '#8a7a55' }, { id: 'grey', name: 'Серые спортивные', c: '#7d8288' }, { id: 'brown', name: 'Вельветовые', c: '#6b4a32' }, { id: 'white', name: 'Светлые', c: '#d8d2c4' },
    { id: 'sjean', name: 'Джинсовые шорты', c: '#4f78a8', a: '#d9b36a', short: true }, { id: 'ssport', name: 'Спортивные шорты', c: '#a8322a', a: '#f1f1ee', short: true }, { id: 'skhaki', name: 'Шорты хаки', c: '#8a7a55', a: '#6b5d3e', short: true }] },
  shoes: { name: 'Обувь', list: [{ id: 'black', name: 'Чёрные ботинки', c: '#1c1d20', a: '#0e0f10' }, { id: 'brown', name: 'Коричневые', c: '#6d4526', a: '#3a2413' }, { id: 'white', name: 'Белые кроссовки', c: '#f1f1ee', a: '#c9ccce' }, { id: 'red', name: 'Красные кеды', c: '#c63a30', a: '#f1f1ee' }, { id: 'blue', name: 'Синие кроссовки', c: '#2f6fc0', a: '#f1f1ee' },
    { id: 'berets', name: 'Высокие ботинки на шнурках', c: '#26282b', a: '#0e0f10', kind: 'boot', h: .2 }, { id: 'rubber', name: 'Жёлтые резиновые сапоги', c: '#e8b820', a: '#8a6a10', kind: 'boot', h: .29 }, { id: 'valenki', name: 'Валенки с калошами', c: '#8d8a86', a: '#1c1d20', kind: 'felt', h: .3 }, { id: 'sandal', name: 'Сандалии', c: '#7a4a28', a: '#4a2c17', kind: 'sandal' }, { id: 'sandal2', name: 'Сандалии с носками', c: '#7a4a28', a: '#4a2c17', kind: 'sandal', sock: '#f1f1ee' }, { id: 'slip', name: 'Клетчатые тапочки', c: '#a8322a', a: '#3a2413', kind: 'slip' }] },
  skin: { name: 'Цвет кожи', list: ['#f3d3b8', '#e2b592', '#c98f68', '#9a6643', '#6a4329'].map((c, i) => ({ id: 's' + i, name: ['Очень светлый', 'Светлый', 'Смуглый', 'Тёмный', 'Очень тёмный'][i], c })) },
  hair: { name: 'Цвет волос', list: [['Каштановые', '#4a3526'], ['Чёрные', '#1b1a1c'], ['Русые', '#8f6f47'], ['Светлые', '#d9bd7c'], ['Рыжие', '#b5562a'], ['Седые', '#b9bcbe'], ['Синие', '#3569c4']].map(([name, c], i) => ({ id: 'h' + i, name, c })) }
};
const DEF = { jacket: 'form', hat: 'none', pants: 'dark', shoes: 'black', skin: 's1', hair: 'h0' };
const COP = 5, calls = () => (save().patrol || {}).stops || 0; // форма дарится за пять вызовов в патруле
const save = () => GAME.save, open = w => !w.need || !!(save().marks || {})[w.need] || !!window.CARGO && CARGO.got(w.need) || w.need === 'police' && COP - calls() <= 0, how = w => w.need === 'police' ? `Осталось вызовов в патруле ДПС: ${Math.max(0, COP - calls())}` : window.CARGO && CARGO.why(w.need) || 'Сначала пройдите: ' + missionName(w.need), pick = (k, o = save().hero || {}) => { const L = WEAR[k].list, w = L.find(q => q.id === (o[k] || DEF[k])); return w && (o.any || open(w)) ? w : L.find(q => q.id === DEF[k]); };
const missionName = k => { const m = CFG.MISSIONS[k], g = window.STORY && STORY.sagas.find(s => s.list.includes(k)); return m ? (g ? `сюжет «${g.name}», ${m.name}` : `«${m.name}»`) : k; };

/* ---------- Фигура ---------- */
/* Головные уборы. y — низ околыша на лбу, z — середина головы. Макушка с волосами на .125 выше y, радиус .145: всё это должно быть внутри */
const cap = (b, r, h, y, z, c, k = 1) => b.at(new T.SphereGeometry(r, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), c, 0, y, z, 0, 0, 0, [1, h / r, k]);
/* Козырёк: полукруг, задний край спрятан под околышем */
const peak = (b, r, d, y, z, c, tilt, t = .014) => b.at(new T.CylinderGeometry(r, r, t, 18, 1, false, -Math.PI / 2, Math.PI), c, 0, y, z, tilt, 0, 0, [1, 1, d / r]);
const capOn = (b, w, y, z) => { b.cyl(.159, .157, .05, 0, y + .025, z, w.a, 20); b.cyl(.172, .159, .05, 0, y + .072, z, w.c, 20); cap(b, .172, .05, y + .096, z, w.c); peak(b, .13, .15, y + .008, z + .08, w.a, .22); };
const HATS = {
  /* Шлем: закрывает уши и затылок, лицо открыто */
  helmet(b, w, y, z) { b.ball(.176, 0, y - .06, z - .036, w.c, 3, [1, 1.02, .9]); cap(b, .178, .165, y - .012, z, w.c); b.cyl(.18, .18, .022, 0, y + .004, z, w.a, 22); peak(b, .13, .11, y + .01, z + .1, w.a, .2); b.box(.05, .012, .3, 0, y + .15, z, w.a); },
  /* Кепка машиниста: та же форма, что у дяди Коли, и красная «М» спереди */
  metro(b, w, y, z) { capOn(b, w, y, z); const f = z + .168, h = y + .062, R = '#e8302f'; for (const s of [-1, 1]) { b.box(.014, .06, .012, s * .032, h, f, R); b.box(.012, .05, .012, s * .015, h + .005, f + .001, R, 0, 0, -s * .6); } },
  taxi(b, w, y, z) { capOn(b, w, y, z); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; b.box(.02, .018, .008, Math.sin(a) * .161, y + (i % 2 ? .034 : .016), z + Math.cos(a) * .161, '#f7c117', 0, a); } },
  base(b, w, y, z) { cap(b, .158, .15, y, z, w.c, 1.02); peak(b, .125, .19, y + .012, z + .085, w.c, .16); b.ball(.014, 0, y + .15, z, w.a, 1); b.box(.075, .05, .012, 0, y + .062, z + .15, w.a, -.34); b.box(.09, .03, .012, 0, y + .018, z - .158, w.a); },
  fura(b, w, y, z) { b.cyl(.159, .158, .055, 0, y + .027, z, w.a, 24); b.cyl(.205, .16, .06, 0, y + .084, z, w.c, 24, -.05); cap(b, .204, .035, y + .112, z, w.c); b.cyl(.1605, .1605, .012, 0, y + .05, z, '#e6b422', 24); peak(b, .125, .15, y + .004, z + .085, '#0e0f10', .38); b.cyl(.022, .022, .014, 0, y + .06, z + .166, '#e6b422', 12, Math.PI / 2 - .3); },
  knit(b, w, y, z) { cap(b, .16, .165, y - .015, z - .004, w.c); b.cyl(.166, .17, .062, 0, y - .012, z - .004, w.a, 20, .1); b.ball(.046, 0, y + .175, z - .01, w.a, 2); },
  /* Ушанка: мех закрывает уши, затылок и все волосы, открыто только лицо */
  ushanka(b, w, y, z) { b.ball(.17, 0, y - .068, z - .034, w.a, 3, [1, 1.02, .9]); cap(b, .163, .14, y + .028, z - .004, w.c); b.cyl(.176, .174, .075, 0, y + .034, z - .002, w.a, 20, .04); for (const s of [-1, 1]) { b.ball(.075, s * .135, y - .11, z + .015, w.a, 2, [.55, 1.35, .95]); b.box(.012, .1, .012, s * .125, y - .235, z + .03, w.c, 0, 0, s * .12); } b.cyl(.02, .02, .012, 0, y + .04, z + .172, '#a8322a', 5, Math.PI / 2); },
  panama(b, w, y, z) { b.cyl(.13, .158, .1, 0, y + .06, z, w.c, 20); cap(b, .13, .028, y + .109, z, w.c); b.cyl(.1575, .16, .03, 0, y + .022, z, w.a, 20); b.cyl(.16, .245, .06, 0, y - .012, z, w.c, 22, .03); },
  straw(b, w, y, z) { b.cyl(.272, .278, .014, 0, y + .012, z, w.c, 26, .04); b.cyl(.14, .158, .115, 0, y + .068, z, w.c, 22); cap(b, .14, .022, y + .125, z, w.c); b.cyl(.158, .1615, .034, 0, y + .035, z, w.a, 22); }
}; HATS.police = HATS.milit = HATS.fura;
/* В патруле Ваня всегда в форме своих лет, даже если она ещё не подарена */
const duty = () => window.PATROL && PATROL.job ? Object.assign({}, save().hero, { any: true, jacket: DPS.old() ? 'milit' : 'police', hat: DPS.old() ? 'milit' : 'police', pants: 'dark', shoes: 'black' }) : undefined;
const hatOn = (b, w, y, z) => (HATS[w.id] || capOn)(b, w, y, z);
/* Ноги: длинные штаны или шорты, обувь разной формы. Высота голенища — h */
const BOOT = { boot: 1, felt: 1 };
function thigh(b, w, s) { const p = w.pants; if (!p.short) { b.box(.15, .44, .17, 0, -.2, 0, p.c); return; } b.box(.125, .42, .14, 0, -.21, 0, w.skin.c); b.box(.17, .33, .195, 0, -.13, 0, p.c); b.box(.174, .025, .199, 0, -.285, 0, p.a); if (p.id === 'ssport') b.box(.012, .3, .05, s * .084, -.13, 0, p.a); }
function shin(b, w) { const p = w.pants, q = w.shoes; if (p.short) { b.box(.11, .38, .125, 0, -.18, 0, w.skin.c); if (q.sock || !q.kind) b.box(.118, .11, .133, 0, -.315, 0, q.sock || '#f1f1ee'); } else b.box(.13, .38, .145, 0, -.18, 0, p.c); if (BOOT[q.kind]) { const y = -.375 + q.h / 2; b.box(.15, q.h, .17, 0, y, 0, q.c); if (q.id !== 'valenki') b.box(.156, .022, .176, 0, -.375 + q.h, 0, q.a); if (q.id === 'berets') for (let i = 0; i < 4; i++) b.box(.07, .01, .01, 0, -.35 + i * .045, .087, '#d8d2c4'); } }
function foot(b, w) {
  const q = w.shoes, c = q.c, a = q.a; if (q.kind === 'sandal') { b.box(.105, .055, .235, 0, .015, .045, q.sock || w.skin.c); b.box(.125, .022, .275, 0, -.022, .045, a); for (const z of [.12, .03]) b.box(.115, .062, .035, 0, .016, z, c); b.box(.115, .03, .02, 0, .03, -.075, c); return; }
  if (q.kind === 'slip') { b.box(.105, .05, .1, 0, .015, -.03, w.pants.short ? w.skin.c : '#d8d2c4'); b.box(.13, .07, .16, 0, .022, .1, c); for (const x of [-.03, .03]) b.box(.012, .072, .162, x, .0225, .1, '#f0d9a0'); for (const z of [.06, .12]) b.box(.132, .072, .012, 0, .0225, z, '#f0d9a0'); b.box(.13, .022, .28, 0, -.022, .04, a); return; }
  if (q.kind === 'felt') { b.box(.145, .09, .28, 0, .03, .045, c); b.box(.156, .05, .295, 0, -.01, .047, a); return; }
  const k = q.kind === 'boot'; b.box(k ? .14 : .125, k ? .09 : .075, .27, 0, k ? .03 : .025, .045, c); b.box(k ? .148 : .13, k ? .03 : .025, .285, 0, -.022, .045, a);
}
/* Причёска: без убора — объём с чёлкой набок, под убором — прижатые волосы, под ушанкой их не видно */
function hairOn(b, w) {
  const c = w.hair.c, h = w.hat.id; if (h === 'ushanka') return; if (h !== 'none') { b.ball(.142, 0, .2, -.024, c, 3, [1, .92, .99]); return; }
  b.ball(.144, 0, .212, -.024, c, 3, [1.02, 1.03, 1.03]); b.ball(.1, .034, .305, .034, c, 3, [1.12, .62, .98]); b.ball(.08, -.056, .3, .03, c, 3, [.95, .56, 1]); b.ball(.11, 0, .315, -.05, c, 3, [1.05, .55, 1.05]); for (const s of [-1, 1]) b.box(.018, .07, .04, s * .121, .185, .035, c);
}
function figure(o) {
  if (!o) o = duty();
  const w = {}; for (const k in WEAR) w[k] = pick(k, o); if (o && o.over) for (const k in o.over) w[k] = Object.assign({}, w[k], o.over[k]); const mat = new T.MeshLambertMaterial({ vertexColors: true }), root = new T.Group(), J = w.jacket, G = (parent, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; }, mesh = (g, f) => { const b = new Batch(); f(b); const m = b.mesh(mat, true, false); g.add(m); return m; };
  const hips = G(root, 0, .87, 0), chest = G(hips, 0, .04, 0), neck = G(chest, 0, .56, 0), limbs = {};
  mesh(hips, b => b.box(.33, .17, .21, 0, 0, 0, w.pants.c));
  mesh(chest, b => { b.box(.37, .5, .23, 0, .27, 0, J.c); b.box(.42, .1, .22, 0, .47, 0, J.c); b.box(.385, .06, .245, 0, .03, 0, J.a); b.box(.02, .44, .01, 0, .27, .118, J.a); b.box(.17, .05, .2, 0, .535, 0, J.a); for (const s of [-1, 1]) b.box(.1, .015, .012, s * .1, .14, .118, J.a); if (J.text) b.box(.374, .05, .236, 0, .34, 0, J.a); if (J.refl) b.box(.375, .03, .237, 0, .115, 0, '#e4e8e6'); if (J.id === 'form') { b.box(.1, .13, .012, 0, .455, .114, '#f1f1ec'); b.box(.035, .13, .014, 0, .45, .117, '#a8322a'); b.box(.07, .025, .014, -.11, .4, .118, '#e6b422'); } if (J.id === 'grey') b.box(.26, .12, .1, 0, .53, -.11, J.a); });
  if (J.text) { const t = tex(512, 192, c => { c.clearRect(0, 0, 512, 192); c.fillStyle = J.ink || '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; if (J.logo) { J.logo(c, 92, 96, 86); fitText(c, J.text, 345, 100, 310, 120, 'bold $px "PT Sans Narrow",Arial'); return; } const L = J.text.split(' '); L.forEach((s, i) => { const y = L.length > 1 ? 58 + i * 78 : 96; fitText(c, s, 256, y, 490, 84, 'bold $px "PT Sans Narrow",Arial'); if (s === 'ИНДЕКС') KIT.red1(c, s, 256, y); }); }), m = new T.MeshLambertMaterial({ map: t, transparent: true, alphaTest: .3 }), back = new T.Mesh(new T.PlaneGeometry(.35, .131), m), front = new T.Mesh(new T.PlaneGeometry(.13, .049), m); back.position.set(0, J.text.includes(' ') ? .235 : .25, -.121); back.rotation.y = Math.PI; front.position.set(.105, .27, .121); chest.add(back, front); }
  const head = G(neck, 0, 0, 0); mesh(neck, b => b.cyl(.055, .06, .1, 0, .02, 0, w.skin.c, 8)); mesh(head, b => { b.ball(.135, 0, .17, 0, w.skin.c, 3, [.95, 1.12, 1]); hairOn(b, w); if (w.hat.id !== 'ushanka') for (const s of [-1, 1]) b.ball(.03, s * .132, .165, 0, w.skin.c, 2, [.5, 1, .75]); });
  if (w.hat.id !== 'none') mesh(head, b => hatOn(b, w.hat, .232, -.012));
  for (const s of [-1, 1]) {
    const a = G(chest, s * .235, .47, 0), e = G(a, 0, -.27, 0), p = G(e, 0, -.25, 0); mesh(a, b => { b.box(.115, .3, .13, 0, -.13, 0, J.arm || J.c); if (J.refl) b.box(.119, .03, .134, 0, -.2, 0, '#e4e8e6'); }); mesh(e, b => { b.box(.105, .23, .115, 0, -.115, 0, J.arm || J.c); b.box(.112, .035, .122, 0, -.215, 0, J.a); }); mesh(p, b => { b.box(.075, .1, .05, 0, -.03, 0, w.skin.c); b.box(.028, .06, .03, -s * .045, -.01, .015, w.skin.c); });
    const l = G(hips, s * .09, -.04, 0), k = G(l, 0, -.41, 0), f = G(k, 0, -.38, 0); mesh(l, b => thigh(b, w, s)); mesh(k, b => shin(b, w)); mesh(f, b => foot(b, w));
    limbs[s < 0 ? 'R' : 'L'] = { a, e, p, l, k, f };
  }
  const phone = new T.Group(); limbs.R.p.add(phone); phone.position.set(0, -.07, .035); phone.visible = false;
  return { root, hips, chest, head, limbs, phone, wear: w, dispose() { KIT.dispose(root); } };
}
/* Телефон по году: в девяностых и двухтысячных кнопочный, потом смартфон, в двадцатых просто чёрный прямоугольник */
function handset(year) {
  const b = new Batch(), g = new Batch(); if (year < 2010) { const old = year < 2000, col = !old && window.KEYPHONE && KEYPHONE.kind() === 'color', c = old ? '#2b3036' : col ? '#8d959c' : '#27406e'; b.box(.062, .15, .03, 0, 0, 0, c); b.box(.054, .14, .034, 0, 0, 0, old ? '#3a4047' : col ? '#c3c9ce' : '#345795'); if (year < 2000) b.cyl(.007, .009, .05, -.022, .1, 0, '#17191b', 6); b.box(.044, .014, .036, 0, .062, 0, '#c9ced1'); g.box(.042, .04, .037, 0, .03, 0, col ? '#6bb2e2' : '#b9d36a'); for (let r = 0; r < 4; r++) for (let k = -1; k < 2; k++) b.box(.012, .009, .037, k * .015, -.014 - r * .015, 0, '#e8ebec'); }
  else if (year < 2020) { b.box(.074, .15, .012, 0, 0, 0, '#e9ebec'); b.box(.07, .146, .0125, 0, 0, .0005, '#15171a'); g.box(.062, .108, .001, 0, .004, .0072, '#8fc4ea'); b.cyl(.007, .007, .002, 0, -.062, .007, '#3a3f44', 12, Math.PI / 2); }
  else { b.box(.08, .168, .011, 0, 0, 0, '#08090a'); g.box(.074, .16, .001, 0, 0, .006, '#1b2a3d'); b.box(.034, .034, .004, -.018, .06, -.007, '#141618'); for (const [x, y] of [[-.026, .068], [-.01, .068], [-.018, .053]]) b.cyl(.0055, .0055, .003, x, y, -.0095, '#2f3338', 10, Math.PI / 2); }
  const r = new T.Group(); r.add(b.mesh(new T.MeshLambertMaterial({ vertexColors: true })), g.mesh(new T.MeshBasicMaterial({ vertexColors: true }))); return r;
}

/* ---------- Прогулка ---------- */
const pos = { x: 0, y: 0, z: 0, h: 0, v: 0, vy: 0 }; let on = false, me = null, view = 0, ph = 0, amp = 0, run = false, call = null, was = 0, cy = 0, cd = 0, G = null, dist = 0, look = 0, vx = 0, vz = 0, upWas = 0, upAt = 0, dash = false, mc = false;
const orbit = () => GAME.orbit, year = () => CFG.ERAS[CITY.era].year;
/* Пол под ногами: дорога, тротуар, платформа, лестница, мост */
const onF = (f, x, z) => x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1, yF = (f, x, z) => f.y0 + (f.y1 - f.y0) * (f.ax === 'x' ? (x - f.x0) / (f.x1 - f.x0) : (z - f.z0) / (f.z1 - f.z0)), live = f => f.st === undefined || (f.st ? VOKZAL.on : !VOKZAL.on);
function ground(x, z, y) {
  const l = CITY.lift(x, z, y), street = CITY.isStreet(x, z); let g = l + (street ? .01 : l > .12 ? .13 : .14); if (!street && CITY.padAt(x, z)) g = l + CITY.padH(x, z) + .01; for (const f of VOKZAL.FLOOR) if (live(f) && onF(f, x, z)) { const h = yF(f, x, z); if (h <= y + .55 && h > g) g = h; } return g;
}
function blocked(x, z, y) {
  const r = .32; for (const f of VOKZAL.FLOOR) if (live(f) && onF(f, x, z)) { const h = yF(f, x, z); if (h > y + .55 && (f.solid ? y > -1 : h - .3 < y + 1.75)) return 1; }
  for (const w of VOKZAL.WALL) if (live(w) && x > w.x0 - .25 && x < w.x1 + .25 && z > w.z0 - .25 && z < w.z1 + .25) { if (w.slope) { const [a, b, p, q] = w.slope, h = p + (q - p) * clamp((x - a) / (b - a), 0, 1); if (y > h - .7 && y < h + 1.2) return 1; } else if (y > w.y0 - .3 && y < w.y1) return 1; }
  for (const c of CITY.colliders) if (!c.off && Math.abs(x - c.x) < c.r + 1 && Math.abs(z - c.z) < c.r + 1 && !(c.lvl && (c.lvl === 'up') !== y > 2.5) && CITY.inBox(c, x, z, r)) return 1;
  for (const q of VOKZAL.trains) if (y < 5 && Math.abs(z - q.m.root.position.z) < 1.75 && (x - q.x) * q.d < .2 && (q.x - x) * q.d < q.len) return 2;
  for (const q of CITY.trains) if (!q.off && !(window.BRANCH && BRANCH.on(q)) && y < 5 && y > 1.2 && Math.abs(z - q.m.root.position.z) < 1.85 && (x - q.x) * q.d < .2 && (q.x - x) * q.d < q.len) return 2;
  return inBus(x, z, .3) ? 3 : 0;
}
/* Точка в координатах автобуса */
const local = (x, z) => { const s = GAME.st, dx = x - s.x, dz = z - s.z; return [dx * Math.cos(s.h) - dz * Math.sin(s.h), dx * Math.sin(s.h) + dz * Math.cos(s.h)]; };
const inBus = (x, z, m) => { const b = GAME.bus; if (!b || Math.abs(pos.y - GAME.st.y) > 3) return false; const [u, v] = local(x, z), tail = b.trailer ? b.zF - b.fullLen : b.zR; return Math.abs(u) < b.w / 2 + m && v > tail - m && v < b.zF + m; };
/* Сколько метров до борта машины; рядом может стоять и вторая */
const gap = (b, s) => { if (!b || Math.abs(pos.y - s.y) > 3) return 99; const dx = pos.x - s.x, dz = pos.z - s.z, u = dx * Math.cos(s.h) - dz * Math.sin(s.h), v = dx * Math.sin(s.h) + dz * Math.cos(s.h); return Math.hypot(Math.max(0, Math.abs(u) - b.w / 2), Math.max(0, v - b.zF, b.zF - b.fullLen - v)); };
const other = () => { const o = GAME.other; return o && gap(o.bus, o.s) < gap(GAME.bus, GAME.st) ? o : null; }, near = () => { const o = other(); return o ? gap(o.bus, o.s) < 3 : inBus(pos.x, pos.z, 3); }, toCar = () => { const o = other(), b = o ? o.bus : GAME.bus; return b.car ? 'в машину: ' + b.spec.name : 'в автобус'; };
function dress() { if (me) { G.scene.remove(me.root); me.dispose(); } me = figure(); me.root.visible = on; G.scene.add(me.root); me.root.rotation.order = 'YXZ'; paint(); }
/* Водитель за рулём одет так же */
function paint() { const b = GAME.bus; if (b && b.car) { b.sit(); return; } if (b && b.driver && b.driver.children[0].material.color) b.driver.children[0].material.color.set(pick('jacket', duty()).c); if (!b || !b.driver) return; const h = pick('hat', duty()), old = b.driver.userData.cap; if (old) { b.driver.remove(old); KIT.dispose(old); b.driver.userData.cap = null; } if (h.id !== 'none') { const q = new Batch(); hatOn(q, h, 1.128, -.024); b.driver.add(b.driver.userData.cap = q.mesh(new T.MeshLambertMaterial({ vertexColors: true }))); } }
function toggle() {
  const s = GAME.st, b = GAME.bus; if (GAME.mode !== 'drive' || !b || GAME.seq || GAME.paused) return; if (on && (TAXI.busy || TAXI.board())) return; if (on) { if (near()) { if (other()) GAME.swap(); back(); } else UI.hint(GAME.other || b.car ? 'Подойдите к машине' : 'Подойдите к автобусу', 1.6); return; }
  if (Math.abs(s.v) > .4) { UI.hint('Сначала остановитесь', 1.5); return; }
  const side = z => { for (const [q, d] of b.car ? [[1, .7], [1, 1.1], [-1, .7], [-1, 1.1]] : [[-1, 1.1], [-1, 1.6], [1, 1.1], [1, 1.6]]) for (const l of [z, z - 2, z - 4, 0]) { const u = q * (b.w / 2 + d), x = s.x + u * Math.cos(s.h) + l * Math.sin(s.h), w = s.z - u * Math.sin(s.h) + l * Math.cos(s.h), y = ground(x, w, s.y + .6); if (!blocked(x, w, y)) return { x, z: w, y }; } return null; };
  pos.y = s.y; const p = side((b.doorPts[b.doorOrder[0]] || { z: 0 }).z); if (!p) { UI.hint('Здесь не выйти: рядом стена', 1.6); return; }
  if (!s.doorOpen) { s.doorOpen = true; SND.door(); } Object.assign(pos, p, { h: s.h, v: 0, vy: 0 }); on = true; was = GAME.camMode; GAME.setCam(0); call = null; run = false; dress(); b.driver.visible = false; orbit().yaw = orbit().pitch = 0; view = save().walkMc === undefined ? matchMedia('(pointer: coarse)').matches ? 0 : 1 : save().walkMc; look = s.h; vx = vz = 0; cd = 0; cy = pos.h; hud(); UI.hint(matchMedia('(pointer: coarse)').matches ? 'Идти: стрелки и «Вперёд». Смотреть: ведите пальцем по картинке' : 'W A S D — идти, мышь — смотреть (щёлкните по картинке), Shift — бег, Z — телефон и такси', 5);
}
function off() { if (!on) return; on = false; if (window.BUY) BUY.drop(); call = null; if (me) me.root.visible = false; const c = $('call'); if (c) c.hidden = true; hud(); }
function back() { off(); GAME.setCam(was); if (was !== 1) GAME.bus.driver.visible = true; orbit().yaw = orbit().pitch = 0; if (GAME.bus.car) { GAME.st.doorOpen = true; GAME.st.dt = 0; SND.door(); } else if (GAME.st.doorOpen && !(GAME.task && (GAME.task.srv || GAME.task.busy))) UI.hint('Закройте двери: клавиша F', 2); }
function hud() { document.body.classList.toggle('onfoot', on); for (const [k, a, b] of [['up', 'Газ', 'Вперёд'], ['down', 'Тормоз', 'Назад']]) { const n = document.querySelector(`.pedals [data-hold=${k}]`); if (n) n.textContent = on ? b : a; } $('bRun').classList.toggle('on', run); }
/* Прыжок с пути, если рядом поезд */
const train = () => CITY.trains.some(q => !q.off && q.v > .5 && pos.y < 1.2 && Math.abs(pos.z - q.m.root.position.z) < 2.2 && (pos.x - q.x) * q.d < 1.5 && (q.x - pos.x) * q.d < q.len);
function step(dt, I) {
  if (!on) return; if (TAXI.walk(dt, I)) { vx = vz = 0; pose(dt, 0); return; }
  const lock = document.pointerLockElement === $('view'); mc = lock || !matchMedia('(pointer: coarse)').matches; if (mc) { mine(dt, I, lock); return; }
  const turn = (I.left - I.right), go = (I.up - I.down), fast = run || I.run, want = go > 0 ? fast ? 6.4 : 2.5 : go < 0 ? -1.6 : 0; pos.h = wrap(pos.h + turn * (view ? 1.9 : 2.5) * dt); if (view) { pos.h = wrap(pos.h + orbit().yaw); orbit().yaw = 0; } else if (go > 0 && Math.abs(orbit().yaw) > .02) { const d = orbit().yaw * Math.min(1, dt * 5); pos.h = wrap(pos.h + d); orbit().yaw -= d; } // третье лицо: шагаем туда, куда смотрит камера
  pos.v = damp(pos.v, want, 9, dt); const n = Math.max(1, Math.ceil(Math.abs(pos.v) * dt / .15)); let moved = 0; for (let i = 0; i < n; i++) { const dx = Math.sin(pos.h) * pos.v * dt / n, dz = Math.cos(pos.h) * pos.v * dt / n, stuck = blocked(pos.x, pos.z, pos.y); if (stuck || !blocked(pos.x + dx, pos.z, pos.y)) { pos.x += dx; moved += Math.abs(dx); } if (stuck || !blocked(pos.x, pos.z + dz, pos.y)) { pos.z += dz; moved += Math.abs(dz); } }
  after(dt, I, moved);
}
function after(dt, I, moved) {
  for (const c of CITY.cars) { const p = c.g.position, dx = pos.x - p.x, dz = pos.z - p.z; if (Math.abs(dx) > 5 || Math.abs(dz) > 5 || Math.abs(p.y - pos.y) > 2) continue; const v = dx * Math.sin(c.h) + dz * Math.cos(c.h), u = dx * Math.cos(c.h) - dz * Math.sin(c.h), W = c.W / 2 + .35; if (Math.abs(v) < c.L / 2 + .3 && Math.abs(u) < W) { const k = (u < 0 ? -1 : 1) * W - u; pos.x += Math.cos(c.h) * k; pos.z -= Math.sin(c.h) * k; } }
  pos.x = clamp(pos.x, -385, 1195 + CITY.DX); pos.z = clamp(pos.z, -385, CITY.open ? 695 : 405);
  const g = ground(pos.x, pos.z, pos.y); if (I.hand && pos.y <= g + .02) pos.vy = mc ? 5.3 : 4.1; pos.vy -= (mc ? 13 : 11) * dt; pos.y += pos.vy * dt; if (pos.y <= g) { if (g - pos.y > .02) pos.y = damp(pos.y, g, 16, dt); if (g - pos.y < .03 || pos.vy < -3) pos.y = g; pos.vy = 0; }
  if (train()) { SND.bad(); UI.toast('Осторожно, поезд! Ходите по мосту над путями', 'bad'); const s = GAME.st, b = GAME.bus, u = -(b.w / 2 + 1.1); pos.x = s.x + u * Math.cos(s.h); pos.z = s.z - u * Math.sin(s.h); pos.y = s.y + .2; pos.v = 0; }
  if (!near()) dist = 0; else if ((cd -= dt) < 0) { cd = .5; UI.hint('Enter — сесть ' + toCar(), .7); } $('bWalk2').classList.toggle('need', near()); METRO.hint(dt); pose(dt, moved / Math.max(dt, .001)); talk(dt);
}
/* Как в Майнкрафте: мышь смотрит, W S — вперёд и назад, A D — боком, пробел — прыжок, двойное W или Shift — бег */
function mine(dt, I, lock) {
  const O = orbit(); if (view || lock || O.drag || O.yaw) { look = wrap(look + O.yaw); O.yaw = 0; } if (I.up && !upWas) { const t = performance.now(); if (t - upAt < 320) dash = true; upAt = t; } if (!I.up) dash = false; upWas = I.up;
  const f = I.up - I.down, s = I.right - I.left, n = Math.min(1, Math.hypot(f, s)), fast = (run || I.run || dash) && f > 0, sp = n < .05 ? 0 : (fast ? 6.6 : f < 0 ? 2.6 : 3.7) * n, a = Math.atan2(-s, f), dir = look + a, k = pos.vy ? 3 : 12; vx = damp(vx, Math.sin(dir) * sp, k, dt); vz = damp(vz, Math.cos(dir) * sp, k, dt);
  if (view) pos.h = look; else if (sp) pos.h = wrap(pos.h + wrap(dir - pos.h) * (1 - Math.exp(-12 * dt))); cy = look; pos.v = Math.hypot(vx, vz) * (view && f < 0 ? -1 : 1); if (Math.abs(pos.v) < .03) pos.v = 0;
  const q = Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / .15)); let moved = 0; for (let i = 0; i < q; i++) { const dx = vx * dt / q, dz = vz * dt / q, stuck = blocked(pos.x, pos.z, pos.y); if (stuck || !blocked(pos.x + dx, pos.z, pos.y)) { pos.x += dx; moved += Math.abs(dx); } else vx = 0; if (stuck || !blocked(pos.x, pos.z + dz, pos.y)) { pos.z += dz; moved += Math.abs(dz); } else vz = 0; }
  after(dt, I, moved);
}
/* Мышь захватывается щелчком по картинке, Esc отпускает */
{ const v = document.getElementById('view'), held = () => document.pointerLockElement === v; v.addEventListener('pointerdown', e => { if (on && e.pointerType === 'mouse' && e.isTrusted && !held() && v.requestPointerLock) { const p = v.requestPointerLock(); if (p && p.catch) p.catch(() => 0); } });
  addEventListener('mousemove', e => { if (!held() || !on || GAME.paused) return; const O = orbit(); O.yaw -= clamp(e.movementX, -120, 120) * .0023; O.pitch = clamp(O.pitch + clamp(e.movementY, -120, 120) * .0021, -.98, 1); O.idle = 0; });
  setInterval(() => { if (held() && (!on || GAME.mode !== 'drive' || GAME.paused || UI.blocked())) document.exitPointerLock(); document.body.classList.toggle('aim', held() && on && !!view); }, 150); }
/* Поза: шаг, бег, телефон */
const PH = { pocket: [.12, -.05, -.3], look: [-.9, .3, -1.2], ear: [-1.5, -.12, -2.36] };
let held = null; function hold(o) { if (held && held.parent) held.parent.remove(held); held = o; }
function pose(dt, sp) {
  const L = me.limbs, back = pos.v < 0 ? -1 : 1, k = clamp(sp / 6.4, 0, 1), air = pos.vy !== 0; ph += sp * dt * (2.9 - k * 1.15) * back; amp = damp(amp, sp > .15 ? .5 + k * .45 : 0, 10, dt); const s = Math.sin(ph), t = performance.now() / 1000;
  for (const [n, q] of [['L', 1], ['R', -1]]) { const a = L[n], w = s * q; a.l.rotation.x = -w * amp; a.k.rotation.x = Math.max(0, Math.sin(ph * 1 + (q > 0 ? 0 : Math.PI) + 2.2)) * amp * (1.1 + k * .8) + .02; a.f.rotation.x = -a.k.rotation.x * .25; const bend = view ? -1.0 - k * .25 : -.12 - k * 1.25; a.a.rotation.set(w * amp * (view ? .3 : .8) - (view ? .84 : 0), 0, q * (.07 + (view ? -.05 : 0))); a.e.rotation.set(bend - amp * .15, 0, view ? -q * .22 : 0); a.p.rotation.set(0, 0, 0); }
  if (air) { L.L.l.rotation.x = -.5; L.L.k.rotation.x = .7; } me.hips.position.y = .87 + Math.abs(Math.cos(ph)) * amp * .045 + (amp < .05 ? Math.sin(t * 1.6) * .003 : 0); me.chest.rotation.set(k * .16, s * amp * .1, 0); me.head.rotation.set(-k * .1, -s * amp * .06, 0);
  if (call) { const c = call.t, S = [[0, PH.pocket], [.45, PH.pocket], [.95, PH.look], [2.1, PH.look], [2.7, PH.ear], [call.end - 1.3, PH.ear], [call.end - .8, PH.look], [call.end - .3, PH.pocket], [call.end, PH.pocket]]; let i = 0; while (i < S.length - 2 && c > S[i + 1][0]) i++; const u = clamp((c - S[i][0]) / Math.max(.01, S[i + 1][0] - S[i][0]), 0, 1), e = u * u * (3 - 2 * u), P = S[i][1].map((v, n) => v + (S[i + 1][1][n] - v) * e), m = clamp(Math.min(c / .3, (call.end - c) / .3), 0, 1), A = L.R; A.a.rotation.x += (P[0] - A.a.rotation.x) * m; A.a.rotation.z += (P[1] - A.a.rotation.z) * m; A.e.rotation.x += (P[2] - A.e.rotation.x) * m; A.e.rotation.z *= 1 - m; me.phone.visible = c > .42 && c < call.end - .3; const ear = clamp((c - 2.1) / .6, 0, 1) * clamp((call.end - .8 - c) / .5, 0, 1); me.phone.rotation.set(0, ear * 1.45, Math.PI); me.head.rotation.z = ear * .1; }
  if (held) { const A = L.L; if (held.parent !== A.p) { A.p.add(held); held.position.set(0, -.045, .03); } if (!view) { A.a.rotation.set(-.35, 0, -.12); A.e.rotation.set(-1.15, 0, -.25); } A.p.rotation.set(0, 0, 0); held.rotation.x = -(A.a.rotation.x + A.e.rotation.x); } // стаканчик в левой руке, правая для телефона
  me.root.position.set(pos.x, pos.y, pos.z); me.root.rotation.y = pos.h; me.head.visible = !view;
}
/* ---------- Телефон ---------- */
let lineN = 0;
function phone() {
  if (!on || call) return; const Y = year(); if (Y < 1990) { UI.toast(`На дворе ${Y} год: мобильных телефонов ещё нет`); return; }
  for (const c of me.phone.children.slice()) { me.phone.remove(c); KIT.dispose(c); } me.phone.add(handset(Y)); const s = GAME.st, d = Math.round(Math.hypot(s.x - pos.x, s.z - pos.z) / 10) * 10, tg = GAME.target(), t = GAME.task, w = WX.rain > .1 ? 'Дождь идёт, осторожнее на мокрой дороге.' : WX.snow > .1 ? 'Снег идёт, тормозите заранее.' : 'Погода хорошая, дороги сухие.';
  const L = [`Диспетчерская слушает. ${d > 25 ? `${GAME.bus.car ? 'Ваша машина' : 'Ваш автобус'} стоит в ${d} метрах от вас.` : `${GAME.bus.car ? 'Ваша машина' : 'Ваш автобус'} рядом с вами.`}${tg && tg.name ? ` Следующая точка: ${tg.name}.` : ''}`, `Диспетчерская. ${w}`, `Слушаю вас. ${t && t.type === 'route' ? `Маршрут ${t.r.num} без вас не уедет, но пассажиры ждут.` : t && t.type === 'free' ? 'Отдыхайте, сегодня у вас выходной.' : 'Отдыхайте, но про задание не забывайте.'}`]; call = { t: 0, end: 9.2, text: L[lineN++ % L.length], said: false };
}
function talk(dt) { const c = $('call'); if (!call) return; call.t += dt; if (call.t > .95 && !call.dial) { call.dial = 1; SND.tick(true); setTimeout(() => SND.tick(false), 160); setTimeout(() => SND.tick(true), 320); } if (call.t > 2.9 && !call.said) { call.said = true; $('callT').textContent = call.text; c.hidden = false; } if (call.t > call.end - 1.2) c.hidden = true; if (call.t >= call.end) { call = null; me.phone.visible = false; } }
/* ---------- Камера ---------- */
const eye = new T.Vector3(), to = new T.Vector3(), cp = new T.Vector3(); let fresh = true;
function camera(cam, dt) {
  if (TAXI.camera(cam, dt)) { fresh = true; return; } const O = orbit(); O.idle += dt; cam.up.set(0, 1, 0); if (view) { if (cam.near !== .05) { cam.near = .05; cam.fov = 74; cam.updateProjectionMatrix(); } const a = pos.h, d = .27 + O.pitch * 1.3, bob = Math.abs(Math.cos(ph)) * amp * .035; eye.set(pos.x + Math.sin(a) * .2, pos.y + 1.63 + bob, pos.z + Math.cos(a) * .2); cam.position.copy(eye); to.set(eye.x + Math.sin(a) * Math.cos(d), eye.y - Math.sin(d), eye.z + Math.cos(a) * Math.cos(d)); cam.lookAt(to); fresh = true; return; }
  if (cam.near !== .1) { cam.near = .1; cam.fov = 58; cam.updateProjectionMatrix(); } if (!mc && !O.drag && O.idle > 2.5 && pos.v > .5) O.pitch = damp(O.pitch, 0, 1.5, dt); if (!mc) cy = wrap(cy + wrap(pos.h - cy) * (1 - Math.exp(-6 * dt))); const a = cy + O.yaw, D = 4.3, H = 2.15 + O.pitch * 3.4; let k = .16; for (; k < 1; k += .08) { const x = pos.x - Math.sin(a) * D * k, z = pos.z - Math.cos(a) * D * k; if (CITY.colliders.some(q => !q.off && !(q.lvl && (q.lvl === 'up') !== pos.y > 2.5) && CITY.inBox(q, x, z, .3)) || inBus(x, z, .25)) break; } k = Math.max(.16, Math.min(1, k) - .04);
  cp.set(pos.x - Math.sin(a) * D * k, pos.y + Math.max(.35, 1.2 + (H - 1.2) * k + (1 - k) * .9), pos.z - Math.cos(a) * D * k); if (fresh || cam.position.distanceTo(cp) > 14) { cam.position.copy(cp); fresh = false; } else cam.position.lerp(cp, 1 - Math.exp(-12 * dt)); to.set(pos.x, pos.y + 1.35, pos.z); cam.lookAt(to);
}
const flip = () => { if (TAXI.flip()) return; view = 1 - view; save().walkMc = view; GAME.store(); orbit().yaw = orbit().pitch = 0; fresh = true; cy = pos.h; UI.hint(view ? 'Вид от первого лица' : 'Вид от третьего лица', 1.3); };

/* ---------- Гардероб: окно с живой фигурой ---------- */
let ren = null, sc, cm, doll = null, raf = 0, spin = .5;
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; return n; };
function wardrobe(page) {
  const d = $('hero'); if (!ren) { ren = new T.WebGLRenderer({ canvas: $('heroView'), antialias: true, alpha: true }); ren.setPixelRatio(Math.min(devicePixelRatio, 2)); sc = new T.Scene(); sc.add(new T.HemisphereLight('#ffffff', '#8a8474', 2.2)); const l = new T.DirectionalLight('#fff6e4', 2.2); l.position.set(2, 4, 3); sc.add(l); cm = new T.PerspectiveCamera(30, 1, .1, 20); cm.position.set(0, 1.15, 4.3); cm.lookAt(0, .88, 0); shots(); let x0 = null; const v = $('heroView'); v.onpointerdown = e => { x0 = e.clientX; v.setPointerCapture(e.pointerId); }; v.onpointermove = e => { if (x0 !== null) { spin += (e.clientX - x0) * .012; x0 = e.clientX; } }; v.onpointerup = v.onpointercancel = () => { x0 = null; }; d.addEventListener('close', () => { cancelAnimationFrame(raf); raf = 0; }); }
  draw(); if (!d.open) { if (page) d.show(); else d.showModal(); } const v = $('heroView'), w = v.clientWidth || 240, h = v.clientHeight || 380; ren.setSize(w, h, false); cm.aspect = w / h; cm.updateProjectionMatrix(); if (!raf) { const f = () => { raf = requestAnimationFrame(f); doll.root.rotation.y = spin; ren.render(sc, cm); }; f(); }
}
/* Картинки вещей: снимаем фигуру крупно один раз, на кнопках видно форму, а не только цвет */
const SHOT = {}, LOOK = { jacket: [1.2, .72, 0], hat: [1.74, .62, 0], pants: [.58, 1.02, 0], shoes: [.13, .5, .06] };
function shots() {
  const c = new T.PerspectiveCamera(20, 1, .1, 20); ren.setSize(72, 72, false); for (const k in LOOK) for (const w of WEAR[k].list) { if (w.id === 'none') continue; const f = figure(Object.assign({}, DEF, k === 'shoes' ? { pants: 'sjean' } : {}, { [k]: w.id, any: true })), [y, h, x] = LOOK[k], d = h / 2 / Math.tan(Math.PI / 18); f.root.rotation.y = k === 'shoes' ? 1 : w.need && k === 'jacket' ? Math.PI + .3 : .55; c.position.set(x, y + d * .2, d); c.lookAt(x, y, 0); sc.add(f.root); ren.render(sc, c); SHOT[k + w.id] = ren.domElement.toDataURL(); sc.remove(f.root); f.dispose(); }
}
function draw() {
  const o = Object.assign({}, DEF, save().hero || {}); if (doll) { sc.remove(doll.root); doll.dispose(); } doll = figure(o); for (const [n, q] of [['L', 1], ['R', -1]]) { doll.limbs[n].a.rotation.z = q * .1; doll.limbs[n].e.rotation.x = -.15; } sc.add(doll.root); const n = $('heroRows'), top = n.scrollTop; n.textContent = '';
  for (const k in WEAR) { const r = el('div', 'hrow'), now = pick(k, o); r.append(el('h3', '', WEAR[k].name)); const l = el('div', 'hsw'); for (const w of WEAR[k].list) { const b = el('button', w.need ? 'brand' : ''), ok = open(w), i = el('i'); i.style.background = SHOT[k + w.id] ? `center/100% 100% no-repeat url(${SHOT[k + w.id]}) #dfe3cf` : w.c; if (SHOT[k + w.id]) i.style.cssText += ';width:56px;height:56px'; b.append(i); b.title = w.name; b.setAttribute('aria-label', w.name + (ok ? '' : ', закрыта')); b.setAttribute('aria-pressed', now === w); if (w.need) { const t = el('span'); t.append(el('b', '', w.name), el('small', '', ok ? 'Получена' : how(w))); b.append(t); b.classList.toggle('lock', !ok); } b.onclick = () => { if (!ok) { $('heroNote').textContent = `${w.name}: это подарок. ${how(w)}.`; return; } $('heroNote').textContent = w.name; o[k] = w.id; save().hero = o; GAME.store(); if (w.need) spin = k === 'hat' ? .5 : Math.PI + .4; draw(); if (on) dress(); else paint(); }; l.append(b); } r.append(l); n.append(r); } if (window.KEYPHONE) KEYPHONE.row(n, draw); n.scrollTop = top;
}
/* Подарок за миссию: вызывается до записи оценки */
const gift = k => { const L = ['jacket', 'hat'].map(q => WEAR[q].list.find(w => w.need === k)).filter(w => w && !open(w)); return L.map((w, i) => i ? w.name[0].toLowerCase() + w.name.slice(1) : w.name).join(' и '); };
window.WALK = { hold, bind(g) { G = g; }, dial: phone, look(h) { look = cy = pos.h = h; vx = vz = 0; }, toggle, off, step, camera, phone, flip, wardrobe, gift, paint, figure, handset, WEAR, missionName, blocked, ground, pos, runKey(v) { run = v === undefined ? !run : v; hud(); }, get on() { return on; }, get view() { return view; }, get calling() { return call; }, get me() { return me; } };
})();
