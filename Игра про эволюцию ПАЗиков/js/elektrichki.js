/* Собрано автоматически: node tools/build-trains.mjs. Правьте поезда в игре про электрички, не здесь. */

/* ---- config.js ---- */
{
/* Данные игры: эпохи, поезда, ливреи, станции, ограничения. Меняйте числа здесь. */
(function () {
'use strict';
/* ---------- ЭПОХИ: у каждой своё время года, небо и облик линии ---------- */
const ERAS = {
  e57: { year: 1957, label: '1950-е', title: 'Первые электрички', season: 'spring', clock: '07:12', sky: ['#7fb2d6', '#f3e3c2'], sun: '#ffe2ad', sunI: 2.7, hemi: ['#dfeaf2', '#8a8a62', 1.5], sunDir: [-60, 55, 40], filter: 'saturate(.85) sepia(.12)', night: 0, sign: 'enamel', sleeper: '#4a3a2c', pole: 'wood', weather: '', grass: ['#8fa95a', '#7d9a4e'], leaf: ['#8fb84f', '#a5c65e', '#7fa848'] },
  e75: { year: 1975, label: '1970-е', title: 'Дачный сезон', season: 'summer', clock: '09:05', sky: ['#4f97d8', '#dcecf4'], sun: '#fff1d0', sunI: 2.9, hemi: ['#dcecff', '#7d8a55', 1.6], sunDir: [50, 70, 30], filter: 'saturate(1.02)', night: 0, sign: 'blue', sleeper: '#4a3a2c', pole: 'concrete', weather: '', grass: ['#6f9a45', '#5f8a3e'], leaf: ['#4f8a3a', '#5f9a40', '#457a35'] },
  e94: { year: 1994, label: '1990-е', title: 'Челноки и дождь', season: 'autumn', clock: '17:40', sky: ['#8b98a5', '#c9cdcc'], sun: '#e6e2d8', sunI: 1.2, hemi: ['#cfd6dc', '#77705c', 2.0], sunDir: [40, 60, -30], filter: 'saturate(.82) contrast(.98)', night: 0, sign: 'white', sleeper: '#7b7a74', pole: 'concrete', weather: 'rain', grass: ['#9a9152', '#8a8148'], leaf: ['#d08a2c', '#c4622a', '#dcb03c'] },
  e08: { year: 2008, label: '2000-е', title: 'Морозное утро', season: 'winter', clock: '08:20', sky: ['#9fc0de', '#eef2f6'], sun: '#fff0dc', sunI: 2.1, hemi: ['#e6f0fb', '#b4c0cf', 1.7], sunDir: [-70, 40, -30], filter: 'saturate(.95)', night: 0, sign: 'red', sleeper: '#8a8a86', pole: 'metal', weather: 'snow', grass: ['#e9eff5', '#dde6ef'], leaf: ['#e6edf3', '#d3dde7', '#c4d0dc'] },
  e24: { year: 2024, label: '2020-е', title: 'Вечерний диаметр', season: 'evening', clock: '20:46', sky: ['#33406f', '#f0906a'], sun: '#ffb088', sunI: 1.5, hemi: ['#9fabdf', '#5b5470', 1.9], sunDir: [-80, 30, 50], filter: 'saturate(1.1) contrast(1.04)', night: 1, sign: 'led', sleeper: '#8f908c', pole: 'metal', weather: '', grass: ['#4f6f4a', '#456343'], leaf: ['#3f6a48', '#4c7a50', '#365c40'] }
};

/* ---------- ЛИВРЕИ: полосы [от, до, цвет] в метрах от головки рельса ---------- */
const LIVERIES = {
  green57:  { name: 'Тёмно-зелёная', body: '#24513a', roof: '#4c5250', bands: [[2.0, 2.05, '#d9b34a'], [3.1, 3.14, '#d9b34a']], front: '#24513a' },
  blue57:   { name: 'Сине-кремовая', body: '#29507c', roof: '#565d62', bands: [[2.0, 3.2, '#ead9b0']], front: '#29507c' },
  green75:  { name: 'Зелёная с жёлтой полосой', body: '#1f6a43', roof: '#5a615f', bands: [[1.9, 1.99, '#e8b52a']], front: '#1f6a43', accent: '#c93a26' },
  redcream: { name: 'Красно-кремовая', body: '#a02c26', roof: '#5a5f60', bands: [[2.02, 3.2, '#efdfb8']], front: '#a02c26' },
  blue94:   { name: 'Сине-белая', body: '#e7e9e6', roof: '#7a8083', bands: [[.8, 1.95, '#2b5aa0'], [1.95, 2.03, '#d23b2c']], front: '#2b5aa0' },
  green94:  { name: 'Зелёная заводская', body: '#2a7350', roof: '#666d6b', bands: [[1.9, 1.99, '#e8d25a']], front: '#2a7350', accent: '#d8472a' },
  redgrey:  { name: 'Красно-серая', body: '#c9ced2', roof: '#8d9498', bands: [[.8, 1.75, '#5b646b'], [1.75, 2.05, '#c8261e'], [3.1, 3.45, '#c8261e']], front: '#c8261e' },
  exp08:    { name: 'Синий экспресс', body: '#f0f2f3', roof: '#9aa3a8', bands: [[.8, 1.5, '#1d4f8f'], [1.5, 1.62, '#e58a1f'], [3.1, 3.45, '#1d4f8f']], front: '#1d4f8f' },
  oriole:   { name: 'Диаметр', body: '#edf1f3', roof: '#d9382a', bands: [[.6, 1.12, '#1b55a5']], front: '#e23a28', ribbon: true, art: 'mcd', pal: { red: '#e23a28' } },
  // РЭКС, РЖД, Мосгортранс и «Ласточка»: рисунок на борту описан в js/art.js
  reks:     { name: 'РЭКС, синий экспресс', body: '#2036a6', roof: '#22349a', bands: [[.6, .9, '#2036a6'], [3.3, 3.42, '#2a45bd']], front: '#a3211f', frame: '#2036a6', skirt: '#ee4319', art: 'reks', pal: { letters: '#3f8fe6' }, logo: 'РЭКС' },
  reksRed:  { name: 'РЭКС, красно-серая', body: '#b9bfc3', roof: '#6d7479', bands: [[.6, 1.15, '#6d7479'], [3.12, 3.45, '#80888d']], front: '#cf2a24', frame: '#6d7479', skirt: '#ee6a1c', art: 'reksRed', pal: { red: '#cf2a24' }, logo: 'РЖД' },
  rzd:      { name: 'РЖД', body: '#d3d7d9', roof: '#8b9297', bands: [[.4, 1.12, '#767d83'], [1.12, 1.2, '#c8261e']], front: '#c8261e', skirt: '#4a5055', art: 'rzd', pal: { red: '#c8261e' }, logo: 'РЖД' },
  mgt:      { name: 'Мосгортранс с жёлтой полосой', body: '#b4babd', roof: '#878e92', bands: [[.4, 1.16, '#8f969a'], [1.16, 1.46, '#f3c318'], [3.14, 3.24, '#f3c318']], front: '#9aa1a5', skirt: '#4a5055', art: 'mgt', logo: 'Мосгортранс', logoCol: '#30363a' },
  lasto:    { name: '«Ласточка»', body: '#eceeef', roof: '#a7adb1', bands: [[.4, .95, '#5f676d'], [.95, 1.02, '#c8261e']], front: '#c8261e', skirt: '#3a4046', art: 'lasto', ribbon: true, pal: { red: '#c8261e' }, logo: 'РЖД' },
  ep2dBlue: { name: 'Сине-серая', body: '#dfe4e7', roof: '#8b9297', bands: [[.4, 1.2, '#23477f'], [1.2, 1.3, '#4fa3dc']], front: '#23477f', skirt: '#3a4046' },
  vlGreen:  { name: 'Локомотив, зелёный', body: '#2f6a4a', roof: '#4c5250', bands: [[1.05, 1.35, '#8a2f28'], [2.0, 2.12, '#d9b34a']], front: '#2f6a4a', num: 'ВЛ10-0417' },
  vlOld:    { name: 'Локомотив, тёмно-зелёный', body: '#264a38', roof: '#3f4543', bands: [[1.05, 1.3, '#8a2f28'], [2.0, 2.06, '#d9b34a']], front: '#264a38', num: 'ВЛ8-0032' },
  vlBlue:   { name: 'Локомотив, синий', body: '#2f6da0', roof: '#5a6166', bands: [[1.05, 1.35, '#c8261e'], [2.0, 2.2, '#e8ecee']], front: '#2f6da0', num: 'ВЛ10-1290' },
  vlRzd:    { name: 'Локомотив РЖД', body: '#c8261e', roof: '#6d7479', bands: [[1.05, 1.5, '#767d83'], [1.5, 1.62, '#e8ecee']], front: '#c8261e', num: '2ЭС6-0417' },
  er200:    { name: 'ЭР200, бело-синяя', body: '#e8eae6', roof: '#9aa1a4', bands: [[1.5, 1.6, '#d8472a'], [2.02, 3.02, '#4a86bd']], front: '#e8eae6', art: 'er200', pal: { red: '#d8472a' } },
  er200b:   { name: 'ЭР200, синяя полоса снизу', body: '#eceeec', roof: '#8d9498', bands: [[.8, 1.3, '#2f64a0'], [1.5, 1.58, '#d8472a'], [2.02, 3.02, '#3f79b3']], front: '#eceeec', art: 'er200', pal: { red: '#d8472a' } },
  et2mGreen:{ name: 'Зелёная с красным лбом', body: '#3f7a56', roof: '#666d6b', bands: [[1.9, 1.99, '#e8e2c4'], [3.1, 3.16, '#e8e2c4']], front: '#3f7a56', accent: '#d8472a' },
  sapsan:   { name: '«Сапсан»', body: '#f0f2f3', roof: '#d9dde0', bands: [[.3, 1.0, '#3a66b0'], [1.0, 1.06, '#e9ecee'], [1.42, 1.5, '#3a66b0'], [1.5, 1.56, '#e2412e']], front: '#f0f2f3', ribbon: true, art: 'sapsan', pal: { red: '#e2412e' } },
  strizh:   { name: '«Стриж»', body: '#eef0f1', roof: '#c3c9cc', bands: [[.3, .62, '#6d757b'], [1.0, 1.08, '#c8261e'], [3.6, 3.68, '#c8261e']], front: '#eef0f1', ribbon: true, art: 'strizh', pal: { red: '#c8261e' } },
  ep20:     { name: 'ЭП20', body: '#aeb4b8', roof: '#6d7479', bands: [[.8, 1.5, '#5b636a'], [3.0, 3.3, '#c8261e']], front: '#d8321f', art: 'ep20', pal: { red: '#d8321f' }, logo: 'РЖД' },
  aero:     { name: 'Аэроэкспресс', body: '#e2301f', roof: '#1b1e21', bands: [[.4, .8, '#33383c']], front: '#e2301f', art: 'aero', pal: { red: '#ffffff', band: '#8b9094' } },
  aeroStar: { name: 'Аэроэкспресс со звездой', body: '#cf2430', roof: '#8f3a3a', bands: [[.7, .96, '#3b4045']], front: '#cf2430', art: 'aeroStar', pal: { red: '#ffffff', num: 'АЭРО-0003' } },
  aeroRed:  { name: 'Аэроэкспресс, красная', body: '#d3232b', roof: '#9c2a2c', bands: [[.7, .98, '#3b4045']], front: '#d3232b', art: 'aeroRed', pal: { red: '#ffffff', num: '0407' } },
  aeroFirst:{ name: 'Первый Аэроэкспресс', body: '#dc3a28', roof: '#a8352a', bands: [[.7, .96, '#3b4045']], front: '#dc3a28', art: 'aeroFirst', pal: { red: '#ffffff', num: '0001' } },
  aeroWhite:{ name: 'Аэроэкспресс, бело-красная', body: '#eceeef', roof: '#1b1e21', bands: [[.4, .8, '#33383c'], [.8, 1.12, '#e2301f'], [3.76, 3.95, '#e2301f']], front: '#e2301f', art: 'aero', pal: { red: '#e2301f', band: '#b4b9bc' } },
  orioleRed:{ name: 'Красная линия', body: '#c9202b', roof: '#9b1a22', bands: [[.6, 1.2, '#2a2e33']], front: '#c9202b', ribbon: true }
};

/* ---------- ПОЕЗДА. Метры, y — от головки рельса, z вперёд ---------- */
const TRAINS = {
  sr3: { name: 'СР3', era: 'e57', years: '1952–1958', pay: 1, price: 0, cars: 3, vmax: 85, acc: .5, brake: .85, sound: 'old', cap: 330, note: 'С таких поездов начались пригороды. Тяжёлый, неспешный, с одним большим прожектором.', liveries: ['green57', 'blue57'],
    g: { w: 3.48, len: 19.6, floor: 1.3, skirt: .95, belt: 2.12, winTop: 2.92, top: 3.35, crown: .82, dw: 1.1, doors: [7.6, -7.6], headDoors: [5.7, -7.6], win: [.95, .36, .06], cab: 2.4, face: 'sr3', eye: .32, px: -.86, seat: '#7a5232', dash: '#4c5a4a', panto: 'big',
      plate: [.62, 1.2, 2.28, 2.41], front: { prof: [[.95, 0], [2.1, 0], [3.35, .04]], R: .2, bow: .05, dome: .05, glass: [2.18, 3.06], gw: 1.36 } } },
  er2: { name: 'ЭР2', era: 'e75', years: '1962–1984', pay: 1.3, price: 5000, cars: 4, vmax: 120, acc: .62, brake: .92, sound: 'er', cap: 440, note: 'Самая массовая электричка страны. Круглая кабина, деревянные диваны и запах дачи.', liveries: ['green75', 'redcream'],
    g: { w: 3.48, len: 19.6, floor: 1.32, skirt: .92, belt: 2.1, winTop: 2.95, top: 3.4, crown: .76, dw: 1.25, doors: [7.2, -7.2], headDoors: [5.2, -7.2], win: [1.18, .3, .12], cab: 2.8, face: 'er2', eye: .2, px: -.95, seat: '#b07a3c', dash: '#3f6f8a', panto: 'big',
      plate: [-.36, .36, 2.4, 2.53], front: { prof: [[.92, .06], [1.4, 0], [2.2, 0], [3.0, .2], [3.4, .3]], R: .95, bow: .3, dome: .5, glass: [2.3, 3.06], gw: 1.5 } } },
  er2t: { name: 'ЭР2Т', era: 'e94', years: '1988–2000-е', pay: 1.7, price: 11000, cars: 5, vmax: 120, acc: .7, brake: 1.0, sound: 'er', cap: 550, note: 'Рубленая кабина с гофрой и электрическое торможение. Возила челноков и рассаду.', liveries: ['blue94', 'green94', 'rzd'],
    g: { w: 3.48, len: 20.1, floor: 1.32, skirt: .9, belt: 2.08, winTop: 2.96, top: 3.42, crown: .72, dw: 1.25, doors: [7.4, -7.4], headDoors: [5.6, -7.4], win: [1.2, .3, .1], cab: 2.6, face: 'er2t', eye: .3, seat: '#8a4a34', dash: '#54616a', panto: 'big',
      plate: [.66, 1.28, 2.34, 2.47], front: { prof: [[.9, .06], [1.25, 0], [2.15, 0], [3.2, .22], [3.42, .27]], R: .24, bow: .08, dome: .26, glass: [2.22, 3.14], gw: 1.42 } } },
  ed4m: { name: 'ЭД4М', era: 'e08', years: '1997–2016', pay: 2.2, price: 20000, cars: 5, vmax: 120, acc: .74, brake: 1.05, sound: 'er', cap: 600, note: 'Большое наклонное стекло, мягкие кресла и тёплый салон в любой мороз.', liveries: ['redgrey', 'exp08', 'reks', 'reksRed', 'rzd', 'mgt'],
    g: { w: 3.5, len: 21.5, floor: 1.32, skirt: .88, belt: 2.02, winTop: 2.98, top: 3.45, crown: .68, dw: 1.25, doors: [7.9, -7.9], headDoors: [5.5, -7.9], win: [1.35, .26, .1], cab: 3.0, face: 'ed4m', seat: '#2f5f95', dash: '#3a4147', panto: 'half',
      plate: [.36, 1.0, 3.12, 3.25], front: { prof: [[.88, .1], [1.2, 0], [2.0, 0], [3.3, .55], [3.45, .63]], R: .46, bow: .18, dome: .36, glass: [2.04, 3.38], gw: 1.42 } } },
  ep2d: { name: 'ЭП2Д', era: 'e24', years: '2015–н. в.', pay: 2.6, price: 28000, cars: 5, vmax: 120, acc: .8, brake: 1.08, sound: 'new', cap: 800, note: 'Новая демиховская электричка на смену ЭД4М: кабина с большим стеклом и тихий привод.', liveries: ['rzd', 'ep2dBlue', 'mgt'],
    g: { w: 3.48, len: 21.8, floor: 1.28, skirt: .74, belt: 1.98, winTop: 2.98, top: 3.45, crown: .66, dw: 1.35, doors: [6.8, -6.8], headDoors: [4.9, -6.8], win: [1.45, .22, .1], cab: 3.3, face: 'ep2d', seat: '#3a5f8a', dash: '#2a3036', panto: 'half', led: '#ffb347', slide: true,
      plate: [-.62, .62, 3.06, 3.24], front: { prof: [[.74, .3], [1.05, .06], [1.6, 0], [2.05, .1], [3.3, .86], [3.45, 1.0]], R: .72, bow: .3, dome: .6, glass: [2.14, 3.38], gw: 1.2 } } },
  ivolga: { name: '«Иволга» ЭГ2Тв', era: 'e24', years: '2014–н. в.', pay: 3, price: 36000, cars: 5, vmax: 160, acc: .98, brake: 1.15, sound: 'new', cap: 900, note: 'Городской поезд: широкие двери, экраны вместо стрелок и быстрый разгон.', liveries: ['oriole', 'orioleRed', 'mgt'],
    g: { w: 3.48, len: 22, floor: 1.2, skirt: .6, belt: 1.95, winTop: 3.0, top: 3.45, crown: .66, dw: 1.5, doors: [5.4, -5.4], headDoors: [3.9, -5.4], win: [1.85, .14, .08], cab: 3.6, face: 'ivolga', seat: '#33506e', dash: '#23282d', panto: 'half', led: '#eaf7ff', slide: true,
      plate: [-.62, .62, 3.12, 3.32], front: { prof: [[.6, .3], [.95, .04], [1.4, 0], [2.0, .22], [3.2, 1.0], [3.45, 1.2]], R: .8, bow: .36, dome: .7, glass: [2.1, 3.44], gw: 1.18 } } },
  es2g: { name: '«Ласточка» ЭС2Г', era: 'e24', years: '2014–н. в.', pay: 3.4, price: 48000, cars: 5, vmax: 160, acc: 1.02, brake: 1.2, sound: 'new', cap: 1000, note: 'Скоростной городской поезд с длинным носом. Самый быстрый и самый дорогой в депо.', liveries: ['lasto', 'rzd', 'mgt'],
    g: { w: 3.48, len: 23, floor: 1.2, skirt: .55, belt: 1.92, winTop: 2.98, top: 3.42, crown: .68, dw: 1.45, doors: [6.1, -6.1], headDoors: [4.4, -6.1], win: [1.7, .16, .1], cab: 4.0, face: 'es2g', seat: '#8f2f33', dash: '#23282d', panto: 'half', led: '#ffb347', slide: true,
      plate: [-.62, .62, 3.02, 3.2], front: { prof: [[.55, .3], [.9, .06], [1.4, 0], [2.0, .16], [3.2, .92], [3.42, 1.1]], R: .9, bow: .38, dome: .7, glass: [2.08, 3.34], gw: 1.12 } } },
  et2m: { name: 'ЭТ2М', era: 'e08', years: '1999–2010', pay: 2, price: 16000, cars: 5, vmax: 120, acc: .72, brake: 1.02, sound: 'er', cap: 580, note: 'Торжокская электричка: гофрированный кузов, большой прожектор и оранжевая решётка внизу.', liveries: ['rzd', 'et2mGreen'],
    g: { w: 3.48, len: 20.1, floor: 1.32, skirt: .88, belt: 2.06, winTop: 2.96, top: 3.42, crown: .72, dw: 1.25, doors: [7.4, -7.4], headDoors: [5.6, -7.4], win: [1.3, .28, .08], cab: 2.6, face: 'et2m', eye: .3, seat: '#3a5f8a', dash: '#4a565e', panto: 'big',
      plate: [-.36, .36, 3.13, 3.26], front: { prof: [[.88, .05], [1.25, 0], [2.1, 0], [3.2, .14], [3.42, .18]], R: .3, bow: .07, dome: .22, glass: [2.2, 3.1], gw: 1.42 } } },
  er200: { name: 'ЭР200', era: 'e94', years: '1984–2009', fast: true, home: 'msk', pay: 3.2, price: 34000, cars: 5, vmax: 200, acc: .72, vp: 32, brake: 1.12, sound: 'er', cap: 420, note: 'Первый советский скоростной поезд. Лёгкий кузов, самолётные кресла и 200 км/ч между Москвой и Ленинградом.', liveries: ['er200', 'er200b'],
    g: { w: 3.13, len: 26, floor: 1.3, skirt: .72, belt: 2.12, winTop: 2.9, top: 3.4, crown: .72, dw: .95, doors: [11.2, -11.2], headDoors: [6.6, -11.2], win: [1.5, .34, .14], cab: 5.2, face: 'er200', eye: .35, px: -.7, seat: '#8a3a34', dash: '#4a5a62', panto: 'half',
      plate: [-.4, .4, 3.16, 3.28], front: { prof: [[.72, .25], [1.1, .04], [1.75, 0], [2.0, .2], [2.4, 1.25], [2.56, 1.75], [3.2, 2.55], [3.4, 2.95]], R: 1.4, kz: 1.35, bow: .16, dome: .8, glass: [2.44, 3.28], gw: 1.3 } } },
  sapsan: { name: '«Сапсан»', era: 'e08', years: '2009–н. в.', fast: true, home: 'msk', pay: 4.6, price: 80000, cars: 6, vmax: 250, acc: .95, vp: 42, brake: 1.25, sound: 'new', cap: 600, note: 'Самый быстрый поезд страны: до 250 км/ч между Москвой и Петербургом. Тормозить начинайте километра за четыре.', liveries: ['sapsan'],
    g: { w: 3.265, len: 24.4, floor: 1.3, skirt: .5, belt: 2.0, winTop: 2.78, top: 3.3, crown: .72, dw: .95, doors: [10.6, -10.6], headDoors: [4.6, -10.6], win: [1.7, .16, .1], cab: 6.0, face: 'sapsan', eye: .3, px: 0, seat: '#3a4a66', dash: '#23282d', panto: 'half', led: '#ffb347', slide: true, oneLeaf: true,
      plate: [-.01, .01, 1.5, 1.51], front: { prof: [[.5, .35], [.8, .06], [1.15, 0], [1.6, .35], [2.0, 1.1], [2.35, 1.95], [2.8, 2.85], [3.3, 3.85]], R: 1.55, kz: 1.5, bow: .2, dome: 1.5, glass: [2.3, 3.24], gw: 1.12 } } },
  strizh: { name: '«Стриж» с ЭП20', era: 'e24', years: '2015–н. в.', fast: true, home: 'nizh', pay: 3.9, price: 62000, cars: 9, vmax: 200, acc: .85, vp: 34, brake: 1.15, sound: 'new', cap: 640, note: 'Электровоз ЭП20 и девять вагонов. В этой игре они двухэтажные, вровень с локомотивом. Кабина у локомотива, двери у вагонов.', liveries: ['strizh'], tow: 'ep20',
    g: { w: 3.08, len: 13.1, floor: 1.14, skirt: .5, belt: 1.56, winTop: 2.16, belt2: 2.88, winTop2: 3.42, deck: 2.55, doorTop: 2.44, top: 3.72, crown: .46, dw: .9, doors: [5.1], headDoors: [5.1], win: [1.5, .18, .1], cab: 1, face: 'ep20', seat: '#5a3f5f', dash: '#23282d', panto: 'half', led: '#ffb347', slide: true, plate: [0, 0, 0, 0], front: { prof: [[.5, 0], [3.72, 0]], R: .1, bow: 0, dome: 0, glass: [2, 3], gw: 1 } } },
  esh2: { name: 'Аэроэкспресс ЭШ2, двухэтажный', era: 'e24', aero: true, home: 'aero', years: '2017–н. в.', pay: 3.2, price: 42000, cars: 4, vmax: 160, acc: .96, vp: 12, brake: 1.15, sound: 'new', cap: 700, note: 'Двухэтажный поезд «Штадлер»: чёрная крыша, два ряда окон, до 160 км/ч и очень много мест. Ходит только в аэропорт.', liveries: ['aero', 'aeroWhite'],
    g: { w: 3.4, len: 22.6, floor: 1.2, skirt: .5, belt: 1.62, winTop: 2.24, belt2: 3.04, winTop2: 3.62, deck: 2.66, doorTop: 2.6, top: 3.95, crown: .6, dw: 1.5, doors: [6.6, -6.6], headDoors: [4.4, -6.6], win: [1.7, .2, .12], cab: 3.9, face: 'esh2', eye: .3, seat: '#7a2a30', dash: '#23282d', panto: 'half', led: '#ffb347', slide: true,
      plate: [-.5, .5, 3.26, 3.42], front: { prof: [[.5, .25], [.85, .04], [1.45, 0], [1.95, .2], [2.7, .72], [3.4, 1.35], [3.95, 2.1]], R: .95, bow: .32, dome: 1.2, glass: [2.04, 3.6], gw: 1.24 } } },
  ed4mkm: { name: 'Аэроэкспресс ЭД4МКМ', era: 'e08', aero: true, home: 'aero', years: '2007–2009', pay: 2.5, price: 26000, cars: 5, vmax: 120, acc: .78, brake: 1.08, sound: 'er', cap: 560, note: 'Одноэтажный Аэроэкспресс. В 2007–2009 годах построили семь таких поездов для линий к аэропортам: наклонное стекло и фары каплями. Ходит только в аэропорт.', liveries: ['aeroStar', 'aeroFirst'],
    g: { w: 3.5, len: 21.5, floor: 1.3, skirt: .74, belt: 2.02, winTop: 2.9, top: 3.45, crown: .66, dw: 1.25, doors: [7.9, -7.9], headDoors: [5.3, -7.9], win: [1.6, .16, .1], cab: 3.4, face: 'ed4mkm', eye: .3, seat: '#8a2a30', dash: '#3a4147', panto: 'half', led: '#ffc23a', slide: true,
      plate: [-.62, .62, 3.2, 3.34], front: { prof: [[.74, .24], [1.05, .05], [1.5, 0], [2.0, .16], [3.36, 1.02], [3.45, 1.1]], R: .52, bow: .26, dome: .6, glass: [2.08, 3.4], gw: 1.36 } } },
  ed4ma: { name: 'Аэроэкспресс ЭД4М', era: 'e08', aero: true, home: 'aero', years: '2010–2016', pay: 2.4, price: 24000, cars: 5, vmax: 120, acc: .74, brake: 1.05, sound: 'er', cap: 560, note: 'Обычный ЭД4М в красной форме Аэроэкспресса: большая белая звезда у первой двери и новая маска с косыми фарами. Ходит только в аэропорт.', liveries: ['aeroRed'],
    g: { w: 3.5, len: 21.5, floor: 1.32, skirt: .88, belt: 2.02, winTop: 2.98, top: 3.45, crown: .68, dw: 1.25, doors: [7.9, -7.9], headDoors: [5.5, -7.9], win: [1.35, .26, .1], cab: 3.0, face: 'ed4a', seat: '#8a2a30', dash: '#3a4147', panto: 'half', led: '#7dff6a',
      plate: [-.84, .84, 3.2, 3.38], front: { prof: [[.88, .08], [1.2, 0], [2.2, 0], [3.3, .3], [3.45, .38]], R: .46, bow: .18, dome: .36, glass: [2.34, 3.2], gw: 1.36 } } }
};
for (const id in TRAINS) TRAINS[id].id = id;
/* Грузовой локомотив из двух секций: в депо не продаётся, выдаётся в миссиях и водит составы по линии */
const LOCOS = { vl10: { id: 'vl10', name: 'Грузовой локомотив', era: 'e75', years: '', pay: 2.4, price: 15000, cars: 2, vmax: 80, acc: .34, brake: .62, sound: 'er', cap: 0, liveries: ['vlGreen', 'vlOld', 'vlBlue', 'vlRzd'], byEra: { e57: 'vlOld', e75: 'vlGreen', e94: 'vlGreen', e08: 'vlBlue', e24: 'vlRzd' },
  g: { w: 3.16, len: 15.2, floor: 1.55, skirt: 1.05, belt: 2.35, winTop: 3.08, top: 3.6, crown: .5, dw: 1, doors: [], headDoors: [], win: [1, .3, .1], cab: 2.3, face: 'vl10', seat: '#4a5054', dash: '#5a6f62', panto: 'big', nowin: true,
    plate: [.4, .9, 2.5, 2.6], front: { prof: [[1.05, .1], [1.5, 0], [2.3, 0], [3.6, .32]], R: .34, bow: .08, dome: .26, glass: [2.38, 3.28], gw: 1.28 } } },
  ep20: { id: 'ep20', name: 'ЭП20', era: 'e24', years: '', pay: 1, price: 0, cars: 1, vmax: 200, acc: .85, brake: 1.15, sound: 'new', cap: 0, liveries: ['ep20'],
    g: { w: 3.1, len: 22.5, floor: 1.5, skirt: .8, belt: 2.2, winTop: 2.95, top: 3.5, crown: .55, dw: 1, doors: [], headDoors: [], win: [1, .3, .1], cab: 2.8, face: 'ep20', seat: '#33383d', dash: '#2a3036', panto: 'half', nowin: true, slide: true, led: '#ffb347',
      plate: [-.5, .5, 3.26, 3.4], front: { prof: [[.8, .3], [1.1, .06], [1.5, 0], [2.0, .05], [3.5, .8]], R: .4, bow: .16, dome: .4, glass: [2.12, 3.3], gw: 1.24 } } } };
/* ---------- МИССИИ. stops — номера станций по ходу; поезд выдаётся на время миссии ---------- */
const MISSIONS = {
  express: { name: 'Без остановок', train: 'ed4m', livery: 'reks', stops: [0, 3, 7], pay: 2200, text: 'Экспресс идёт мимо платформ. Перед каждой пропущенной станцией дайте гудок и приезжайте вовремя.', goal: 'Приехать на конечную без опоздания', horn: true },
  late: { name: 'Догнать график', train: 'er2t', stops: [0, 1, 2, 3], late: 45, pay: 1800, text: 'Поезд задержали на 45 секунд. Нагоните расписание к Дачной, но без превышений.', goal: 'Прибыть на Дачную вовремя' },
  dacha: { name: 'Дачный десант', train: 'er2', stops: [0, 1, 2, 3], pax: 1.9, jam: true, pay: 1700, text: 'Толпа с рассадой держит двери на каждой станции. Помогут объявления информатора: клавиши 2 и 3.', goal: 'Забрать всех до единого' },
  elk: { name: 'Лось на путях', train: 'sr3', stops: [3, 4, 5, 6], elk: [4260, 6660], pay: 1900, text: 'В лесу на рельсы выходят лоси. Тормозите и гудите, пока зверь не уйдёт.', goal: 'Не доехать до лося ближе 15 метров' },
  last: { name: 'Последняя электричка', train: 'ep2d', stops: [0, 1, 2, 3, 4], night: true, dir: -1, care: true, pay: 2300, text: 'Ночной рейс от Озёрной. Свет в салоне нужен всю дорогу, а пожилым пассажирам нужны места: клавиша 1.', goal: 'Плавность не ниже 80%' },
  cargo: { name: 'Состав угля', loco: 'e08', era: 'e08', wagons: ['gondola', 11], stops: [1, 4, 7], pay: 2600, text: 'Локомотив и одиннадцать гружёных вагонов. Разгоняется медленно, тормозит ещё медленнее.', goal: 'Довезти без штрафов' },
  couple: { name: 'Сцепка', loco: 'e75', era: 'e75', wagons: ['mix', 9], stops: [0, 3], tow: 985, pay: 2400, text: 'Вагоны стоят на пути перед Заводской. Подъезжайте не быстрее 5 км/ч, прицепите их и отвезите на Дачную.', goal: 'Мягкая сцепка, до 5 км/ч' },
  rescue: { name: 'Пересадка в пути', train: 'es2g', stops: [1, 'field', 3], pay: 2500, text: 'Встречный поезд сломался за Липовой Рощей. Встаньте рядом с ним, откройте левые двери и заберите пассажиров.', goal: 'Забрать всех и не опоздать больше чем на минуту' },
  ice: { name: 'Гололёд', train: 'et2m', stops: [2, 3, 4, 5, 6], ice: .55, pay: 2100, text: 'Рельсы обледенели: поезд хуже разгоняется, а тормозит почти вдвое дольше. Начинайте торможение раньше обычного.', goal: 'Каждая остановка не дальше 5 метров от знака' },
  precise: { name: 'Точно к разметке', train: 'ivolga', stops: [0, 1, 2, 3, 4], pax: 1.7, precise: 2, pay: 2600, text: 'Час пик. Пассажиры стоят у отметок на платформе, поэтому двери должны встать прямо напротив них.', goal: 'Каждая остановка не дальше 2 метров от знака' },
  record: { name: 'Испытание скорости', train: 'er200', line: 'msk', stops: [0, 2], record: 185, hold: 40, pay: 4200, text: 'Инженеры проверяют поезд на полном ходу. Разгонитесь до 185 км/ч и не сбавляйте 40 секунд подряд.', goal: 'Держать не меньше 185 км/ч 40 секунд подряд' },
  works: { name: 'Путейцы на линии', train: 'sapsan', line: 'msk', stops: [0, 2], works: [[4700, 5000, 80], [10500, 10800, 100]], pay: 4600, text: 'На двух участках бригады чинят путь. С 250 км/ч тормозить нужно за несколько километров, а перед людьми дать гудок.', goal: 'Гудок и разрешённая скорость у обеих бригад' },
  neutral: { name: 'Смена тока', train: 'strizh', line: 'nizh', stops: [0, 2], neutral: [[3400, 3620], [5000, 5200], [8900, 9120]], pay: 4000, text: 'ЭП20 переходит с одного тока на другой. Участки без напряжения отмечены синими щитами: перед ними уберите тягу и катитесь.', goal: 'Пройти все три участка без тяги' },
  bags: { name: 'Забытые чемоданы', train: 'esh2', line: 'aero', stops: [0, 1, 2, 3], bags: true, pay: 3000, text: 'Пассажиры спешат на рейс и забывают багаж. На каждой остановке, пока двери открыты, напомните про вещи: клавиша 4.', goal: 'Напомнить про вещи на каждой остановке' },
  eco: { name: 'Экономный рейс', train: 'ed4mkm', line: 'aero', stops: [0, 1, 2, 3], kwh: 84, pay: 2900, text: 'Счётчик считает электричество. Разгоняйтесь, убирайте тягу и катитесь: лишний разгон стоит дорого.', goal: 'Уложиться в запас энергии и не опоздать больше чем на минуту' },
  wave: { name: 'Поезд впереди', train: 'ed4ma', line: 'aero', stops: [0, 3], reds: 2, pay: 2800, text: 'Впереди идёт другой поезд, и сигналы закрываются. Подъезжайте к красному медленно, до 20 км/ч: он откроется, если не торопиться.', goal: 'Ни разу не встать между станциями' }
};
const FIELD = { s: 2790, name: 'Сломанный поезд', island: true, pax: 34, field: true };

/* Ночная смена: та же эпоха и то же время года, но другое небо и свет */
const NIGHT = { sky: ['#070c1f', '#1d2647'], sun: '#a9bcf0', sunI: .6, hemi: ['#7485ba', '#2c2f3d', 1.05], sunDir: [-50, 70, 30], filter: 'saturate(1) contrast(1.04)', night: 1, dark: 1, clock: '23:24' };
const eraOf = (id, night) => night ? Object.assign({}, ERAS[id], NIGHT) : ERAS[id];
/* ---------- ЛИНИИ ----------
   Названия настоящие, расстояния сжаты. s — метры от начала, v — ключ записи информатора.
   fast: скоростная линия, на ней ходят поезда с пометкой fast и «Ласточка».
   island: платформа между путями — двери слева.
   curves: [с, по, кривизна], у станций прямые. biomes: [до какого метра, что вокруг]. */
const LINES = {
  north: { name: 'Северный — Озёрная', note: 'Пригородная линия, с которой всё началось', price: 0, len: 9000, plat: 150, limit: 100, pay: 1,
    curves: [[620, 1050, 1 / 1100], [1600, 2150, -1 / 900], [2850, 3300, 1 / 950], [3950, 4350, -1 / 1000], [5550, 5700, 1 / 1200], [6150, 6700, 1 / 1000], [7300, 7900, -1 / 950]],
    stations: [{ s: 360, v: '0', name: 'Северный вокзал', big: true, pax: 26 }, { s: 1350, v: '1', name: 'Заводская', pax: 14 }, { s: 2500, v: '2', name: 'Липовая Роща', island: true, pax: 12 }, { s: 3620, v: '3', name: 'Дачная', pax: 16 },
      { s: 4720, v: '4', name: '5-й километр', pax: 6 }, { s: 5880, v: '5', name: 'Речная', island: true, pax: 12 }, { s: 7020, v: '6', name: 'Сосновый Бор', pax: 10 }, { s: 8420, v: '7', name: 'Озёрная', big: true, pax: 18 }],
    limits: [[0, 800, 60], [2850, 3300, 80], [5150, 5450, 60], [7300, 7900, 80], [8100, 9000, 50]], crossings: [1930, 6460], river: 5300, lake: { s: 7750, u: -270, rs: 260, ru: 170 }, sidings: [[935, 1205, 11.2], [7960, 8240, -11.2]],
    biomes: [[900, 'city'], [1850, 'works'], [3000, 'suburb'], [4300, 'dacha'], [5700, 'forest'], [6500, 'dacha'], [7900, 'forest'], [1e9, 'town']], shifts: [4, '4 станции, около 7 минут', '8 станций, около 16 минут'] },
  baltic: { name: 'Петербург: Балтийский — Ораниенбаум', note: 'Пригород Петербурга мимо Стрельны и Петергофа', price: 8000, len: 7700, plat: 150, limit: 100, pay: 1.2,
    curves: [[700, 1200, -1 / 900], [2450, 2900, 1 / 1000], [4500, 4900, -1 / 1100], [5900, 6400, 1 / 950]],
    stations: [{ s: 360, v: '_bal', name: 'Балтийский вокзал', big: true, pax: 28, wall: '#d9b98f' }, { s: 2050, v: '_lig', name: 'Лигово', island: true, pax: 16 }, { s: 3650, v: '_str', name: 'Стрельна', pax: 12 }, { s: 5400, v: '_pet', name: 'Новый Петергоф', big: true, pax: 20, wall: '#c98f6a' }, { s: 7120, v: '_ora', name: 'Ораниенбаум', big: true, pax: 18, wall: '#e6d3a4' }],
    limits: [[0, 800, 60], [4500, 4900, 80], [6750, 7700, 50]], crossings: [2980, 6150], river: 4250, lake: null, sidings: [[1000, 1240, 11.2]],
    biomes: [[1000, 'city'], [1700, 'works'], [2700, 'city'], [3300, 'suburb'], [4700, 'dacha'], [5900, 'town'], [6600, 'forest'], [1e9, 'town']], shifts: [3, '3 станции, около 6 минут', '5 станций, около 11 минут'] },
  sestro: { name: 'Петербург: Финляндский — Сестрорецк', note: 'Вдоль Финского залива через Лахту и Разлив', price: 10000, len: 8900, plat: 150, limit: 100, pay: 1.3,
    curves: [[750, 1250, 1 / 950], [2400, 2800, -1 / 900], [3950, 4350, 1 / 1100], [7400, 7800, -1 / 1000]],
    stations: [{ s: 360, v: '_fin', name: 'Финляндский вокзал', big: true, pax: 28, wall: '#d5d8d6' }, { s: 1900, v: '_lan', name: 'Ланская', pax: 14 }, { s: 3350, v: '_sde', name: 'Старая Деревня', island: true, pax: 16 }, { s: 4950, v: '_lah', name: 'Лахта', pax: 12 }, { s: 6950, v: '_raz', name: 'Разлив', pax: 12 }, { s: 8330, v: '_ses', name: 'Сестрорецк', big: true, pax: 18, wall: '#e2d6bd' }],
    limits: [[0, 800, 60], [2400, 2800, 80], [7950, 8900, 50]], crossings: [2950, 7250], river: 4250, lake: { s: 5950, u: -400, rs: 720, ru: 320 }, sidings: [[1050, 1290, 11.2]],
    biomes: [[2300, 'city'], [3900, 'town'], [4500, 'suburb'], [5300, 'dacha'], [6500, 'forest'], [7800, 'dacha'], [1e9, 'town']], shifts: [4, '4 станции, около 8 минут', '6 станций, около 11 минут'] },
  aero: { name: 'Белорусский вокзал — Шереметьево', note: 'Линия в аэропорт, только для Аэроэкспрессов', price: 0, aero: true, express: 1.6, len: 9900, plat: 150, limit: 140, pay: 1.5,
    curves: [[720, 1180, 1 / 1100], [2250, 2750, -1 / 1200], [3900, 4400, 1 / 1500], [6500, 7300, -1 / 1800]],
    stations: [{ s: 360, v: '_bel', name: 'Белорусский вокзал', big: true, pax: 28, wall: '#b9d3c4' }, { s: 1700, v: '_sav', name: 'Савёловский вокзал', pax: 14 }, { s: 3300, v: '_okr', name: 'Окружная', pax: 14 }, { s: 9250, v: '_she', name: 'Аэропорт Шереметьево', big: true, pax: 30, wall: '#cfd9df' }],
    limits: [[0, 800, 60], [800, 2200, 100], [8650, 9900, 60]], crossings: [], river: 5100, lake: null, sidings: [[1000, 1240, 11.2]], airport: 8250,
    biomes: [[2700, 'city'], [4200, 'town'], [4900, 'suburb'], [7500, 'forest'], [8250, 'field'], [1e9, 'airport']], shifts: [2, 'без остановок, около 7 минут', '4 станции, около 9 минут'], names: ['Экспресс', 'С остановками'] },
  nizh: { name: 'Москва — Нижний Новгород', note: 'Скоростная линия до 200 км/ч, расстояния сжаты', price: 25000, fast: true, len: 23400, plat: 200, limit: 200, pay: 2.4,
    curves: [[1700, 2900, 1 / 3200], [4200, 5000, -1 / 3400], [7600, 9000, -1 / 3200], [13400, 14800, 1 / 3200], [18600, 20200, -1 / 3300]],
    stations: [{ s: 400, v: '_kur', name: 'Курский вокзал', big: true, pax: 30, wall: '#cfd6d8' }, { s: 6300, v: '_vlad', name: 'Владимир', big: true, pax: 18, wall: '#e8dcc0' }, { s: 11800, v: '_kov', name: 'Ковров', pax: 12 }, { s: 17200, v: '_dze', name: 'Дзержинск', pax: 14 }, { s: 22880, v: '_niz', name: 'Нижний Новгород', big: true, pax: 26, wall: '#dfe2df' }],
    limits: [[0, 900, 80], [900, 1900, 140], [21500, 22600, 140], [22600, 23400, 60]], crossings: [], river: 12700, lake: null, sidings: [[1050, 1400, 11.2]],
    biomes: [[1500, 'city'], [2400, 'suburb'], [3600, 'forest'], [5600, 'field'], [7100, 'town'], [8600, 'field'], [11200, 'forest'], [12400, 'town'], [14200, 'field'], [16500, 'forest'], [17900, 'works'], [20300, 'field'], [21500, 'suburb'], [1e9, 'city']], shifts: [3, '3 станции, около 9 минут', '5 станций, около 16 минут'] },
  msk: { name: 'Москва — Санкт-Петербург', note: 'Главная скоростная линия, до 250 км/ч, расстояния сжаты', price: 40000, fast: true, len: 27800, plat: 200, limit: 250, pay: 3,
    curves: [[2200, 3800, 1 / 4500], [8800, 10400, -1 / 4300], [11200, 12400, 1 / 4600], [15600, 17400, 1 / 4400], [22200, 24000, -1 / 4400]],
    stations: [{ s: 400, v: '_len', name: 'Ленинградский вокзал', big: true, pax: 32, wall: '#e6c98f' }, { s: 7100, v: '_tver', name: 'Тверь', big: true, pax: 16, wall: '#d8d2c0' }, { s: 13900, v: '_bol', name: 'Бологое', pax: 10 }, { s: 20600, v: '_chud', name: 'Чудово', pax: 10 }, { s: 27280, v: '_mos', name: 'Московский вокзал', big: true, pax: 30, wall: '#e6c98f' }],
    limits: [[0, 900, 80], [900, 2000, 160], [25800, 26950, 160], [26950, 27800, 60]], crossings: [], river: 6000, lake: { s: 15000, u: -330, rs: 420, ru: 210 }, sidings: [[1050, 1400, 11.2]],
    biomes: [[1600, 'city'], [2500, 'suburb'], [3900, 'forest'], [5500, 'field'], [6400, 'suburb'], [7900, 'town'], [10200, 'field'], [13300, 'forest'], [14400, 'town'], [16800, 'forest'], [19900, 'field'], [21100, 'town'], [24400, 'forest'], [25700, 'suburb'], [1e9, 'city']], shifts: [3, '3 станции, около 9 минут', '5 станций, около 17 минут'] }
};
for (const id in LINES) LINES[id].id = id;
const STATIONS = [], SHIFTS = { short: { name: 'Короткая смена' }, full: { name: 'Вся линия' } };
/* Какие поезда ходят по линии */
const runs = (line, id) => LINES[line].aero || TRAINS[id].aero ? !!LINES[line].aero && !!TRAINS[id].aero : LINES[line].fast ? !!TRAINS[id].fast || id === 'es2g' : !TRAINS[id].fast;
/* Сделать линию текущей: все размеры и станции берутся отсюда */
function useLine(id) { const q = LINES[id]; STATIONS.splice(0, 1e9, ...q.stations); Object.assign(EL_CFG, { line: id, LEN: q.len, PLAT: q.plat, CURVES: q.curves, LIMITS: q.limits, LINE_LIMIT: q.limit, CROSSINGS: q.crossings, RIVER: q.river, LAKE: q.lake, SIDINGS: q.sidings, BIOMES: q.biomes, AIRPORT: q.airport || 0 }); SHIFTS.short.n = q.shifts[0]; SHIFTS.short.note = q.shifts[1]; SHIFTS.full.n = q.stations.length; SHIFTS.full.note = q.shifts[2]; }
window.EL_CFG = { ERAS, eraOf, NIGHT_PAY: 1.5, LOCOS, MISSIONS, FIELD, LIVERIES, TRAINS, LINES, STATIONS, SHIFTS, runs, useLine, PAY_STOP: 420, PAY_BONUS: 520, LEARN_PAY: 1000, LIVERY_PRICE: 300, REPAINT_PRICE: 500 };
useLine('north');
})();

}

/* ---- kit.js ---- */
{
/* Мелкие помощники: сборщик геометрии, текстуры, случайные числа. */
(function () {
'use strict';
const T = THREE;
const _v = new T.Vector3(), _n = new T.Vector3(), _c = new T.Color(), _nm = new T.Matrix3();

/* Batch складывает много деталей в один меш с цветами в вершинах. */
class Batch {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  add(geo, color, m) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color;
    _c.set(color || '#ffffff'); if (m) _nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i); _n.fromBufferAttribute(N, i);
      if (m) { _v.applyMatrix4(m); _n.applyMatrix3(_nm).normalize(); }
      this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z);
      if (C && !color) this.c.push(C.getX(i), C.getY(i), C.getZ(i)); else this.c.push(_c.r, _c.g, _c.b);
      if (U) this.u.push(U.getX(i), U.getY(i)); else this.u.push(0, 0);
    }
    return this;
  }
  at(geo, color, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) {
    const sc = typeof s === 'number' ? new T.Vector3(s, s, s) : new T.Vector3(s[0], s[1], s[2]);
    return this.add(geo, color, new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), sc));
  }
  box(w, h, d, x, y, z, color, rx, ry, rz) { return this.at(new T.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz); }
  cyl(r1, r2, h, x, y, z, color, seg = 8, rx, ry, rz) { return this.at(new T.CylinderGeometry(r1, r2, h, seg), color, x, y, z, rx, ry, rz); }
  ball(r, x, y, z, color, det = 1, s = 1) { return this.at(new T.IcosahedronGeometry(r, det), color, x, y, z, 0, 0, 0, s); }
  /* Вертикальный прямоугольник лицом по нормали (nx, nz), uv = [u0, v0, u1, v1] */
  quad(cx, cy, cz, nx, nz, w, h, uv = [0, 0, 1, 1], color = '#ffffff') {
    const rx = nz * w / 2, rz = -nx * w / 2, y0 = cy - h / 2, y1 = cy + h / 2, [a, b, c, d] = uv;
    const P = [[cx - rx, y0, cz - rz, a, b], [cx + rx, y0, cz + rz, c, b], [cx + rx, y1, cz + rz, c, d], [cx - rx, y1, cz - rz, a, d]];
    _c.set(color);
    for (const k of [0, 1, 2, 0, 2, 3]) { const q = P[k]; this.p.push(q[0], q[1], q[2]); this.n.push(nx, 0, nz); this.c.push(_c.r, _c.g, _c.b); this.u.push(q[3], q[4]); }
    return this;
  }
  flat(cx, y, cz, w, d, color, ry = 0) { return this.at(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), color, cx, y, cz, 0, ry, 0); }
  get empty() { return !this.p.length; }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    return g;
  }
  mesh(mat, cast = false, recv = false) { const m = new T.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
}

function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function tex(w, h, draw, repeat) {
  const t = new T.CanvasTexture(canvas(w, h, draw)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
function rr(ctx, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function fitText(ctx, s, x, y, maxW, size, font) { do { ctx.font = font.replace('$', size); size -= 2; } while (ctx.measureText(s).width > maxW && size > 8); ctx.fillText(s, x, y); }
/* Текст матрицей светодиодов */
function led(ctx, W, H, text, color, bg = '#0b0c0d', rows = 18) {
  const p = H / rows, cols = Math.floor(W / p);
  const o = canvas(cols, rows, c => { c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, text, cols / 2, rows / 2 + 1, cols - 2, Math.round(rows * .92), 'bold $px "Arial Narrow", Arial, sans-serif'); });
  const d = o.getContext('2d').getImageData(0, 0, cols, rows).data;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    ctx.fillStyle = d[(y * cols + x) * 4 + 3] > 95 ? color : 'rgba(255,255,255,.05)';
    ctx.beginPath(); ctx.arc((x + .5) * p, (y + .5) * p, p * .42, 0, 7); ctx.fill();
  }
}
function dispose(o) { o.traverse(m => { if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose(); const l = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : []; for (const x of l) { if (x.map) x.map.dispose(); x.dispose(); } }); }

window.EL_KIT = { Batch, canvas, tex, rng, clamp, lerp, damp, wrap, rr, fitText, led, dispose };
})();

}

/* ---- art.js ---- */
{
/* Рисунки на бортах: буквы, собачка, пунктир вокруг дверей, логотипы.
   Борт рисуется целиком на холсте; у левого и правого борта холсты свои, чтобы надписи читались верно. */
(function () {
'use strict';
const { tex, lerp, rr, fitText } = EL_KIT, HEAD = '"PT Sans Narrow","Arial Narrow",Arial,sans-serif', CAP = '"PT Sans Caption","PT Sans",Arial,sans-serif';
/* Бегущая собачка: большая голова с длинным носом, уши и лапы летят назад. x 0..1 от хвоста к носу, y 0..1 снизу вверх */
function dog(c, X, Y, body, collar) {
  const p = (a, b) => [X(a), Y(b)], M = (a, b) => c.moveTo(...p(a, b)), B = (a, b, d, e, f, g) => c.bezierCurveTo(...p(a, b), ...p(d, e), ...p(f, g)), fill = f => { c.beginPath(); f(); c.fill(); };
  c.fillStyle = body;
  fill(() => { M(.13, .42); B(.2, .5, .34, .46, .44, .56); B(.5, .52, .54, .44, .52, .34); B(.46, .22, .26, .22, .17, .26); B(.1, .29, .1, .37, .13, .42); });      // туловище
  fill(() => { M(.17, .43); B(.1, .47, .05, .58, .02, .66); B(-.01, .6, .04, .4, .15, .32); });                                                                   // хвост
  fill(() => { M(.46, .36); B(.54, .3, .62, .27, .72, .27); B(.75, .27, .75, .2, .71, .19); B(.6, .17, .5, .2, .42, .28); });                                     // передние лапы
  fill(() => { M(.42, .32); B(.5, .2, .56, .12, .64, .09); B(.67, .07, .64, .01, .61, .02); B(.5, .05, .42, .14, .36, .27); });
  fill(() => { M(.24, .32); B(.16, .22, .09, .15, .02, .12); B(-.01, .1, .01, .04, .05, .04); B(.15, .06, .25, .14, .32, .27); });                                 // задние лапы
  fill(() => { M(.28, .3); B(.24, .18, .19, .08, .13, .03); B(.12, 0, .15, -.02, .18, 0); B(.27, .05, .34, .15, .37, .27); });
  fill(() => { M(.4, .52); B(.4, .66, .44, .78, .52, .8); B(.6, .8, .64, .68, .62, .56); B(.58, .46, .48, .4, .42, .44); });                                       // шея
  fill(() => { M(.45, .72); B(.46, .9, .58, .96, .68, .86); B(.76, .78, .86, .74, .94, .745); B(1.01, .76, 1.02, .65, .95, .63); B(.86, .6, .8, .55, .74, .53); B(.7, .51, .7, .46, .66, .47); B(.56, .49, .46, .56, .45, .72); }); // голова
  fill(() => { M(.56, .88); B(.48, 1.0, .32, 1.03, .24, .95); B(.21, .86, .34, .78, .5, .78); }); fill(() => { M(.52, .74); B(.42, .77, .28, .72, .23, .62); B(.23, .52, .38, .54, .52, .64); });       // уши
  c.strokeStyle = collar; c.lineWidth = Math.abs(Y(0) - Y(.06)); c.beginPath(); M(.41, .52); B(.47, .44, .54, .42, .62, .47); c.stroke();
  c.fillStyle = '#16306f'; for (const a of [.665, .71]) { c.beginPath(); c.ellipse(X(a), Y(.755), Math.abs(X(.013) - X(0)), Math.abs(Y(0) - Y(.035)), 0, 0, 7); c.fill(); }
}
function rzdLogo(c, x, y, h, kx, col) { // «РЖД» крупно, со сквозной нижней линией
  c.save(); c.translate(x, y); c.scale(kx, 1); c.fillStyle = col; c.font = `bold ${h}px ${CAP}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.transform(1, 0, -.18, 1, 0, 0); c.fillText('РЖД', 0, 0); c.fillRect(-h * 1.02, h * .47, h * 2.02, h * .11); c.restore();
}
/* Звезда Аэроэкспресса: пять белых уголков с просветами, внутри красная звёздочка */
function star(c, x, y, kx, ky, a, b, inner) {
  const p = (r, t) => [x + Math.sin(t) * r * kx, y - Math.cos(t) * r * ky], Q = Math.PI / 5;
  for (let i = 0; i < 5; i++) { const t = i * 2 * Q, poly = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach((q, k) => c[k ? 'lineTo' : 'moveTo'](...p(...q))); c.closePath(); c.fill(); };
    for (const s of [1, -1]) poly([[1, t + s * .03], [.95, t + s * .2], [.52, t + s * Q * .93], [.3, t + s * Q * .7], [.6, t + s * .07]], s > 0 ? a : b); }
  if (inner) { c.fillStyle = inner; c.beginPath(); for (let i = 0; i < 10; i++) c[i ? 'lineTo' : 'moveTo'](...p(i % 2 ? .15 : .34, i * Q)); c.closePath(); c.fill(); }
}
const starTex = L => tex(512, 512, c => star(c, 256, 262, 250, 250, '#f4f5f5', '#c3c7ca'));
/* o: side (+1 левый борт), head, dog, doorsZ, zF, zR, cabEnd, doorTop */
function side(g, L, HT, o, bandsOn) {
  return tex(3072, 640, (c, W, H) => {
    const len = o.zF - o.zR, k = W / len, ky = H / HT, f = z => o.side > 0 ? (o.zF - z) * k : (z - o.zR) * k, { Y } = bandsOn(c, W, H, HT, g, L), P = L.pal || {};
    const zone = (a, b, y0, y1, col) => { c.fillStyle = col; const p = f(a), q = f(b); c.fillRect(Math.min(p, q), Y(y1), Math.abs(p - q), Y(y0) - Y(y1)); };
    const text = (s, z, y, h, col, maxM, font = HEAD, al = 'center') => { c.save(); c.translate(f(z), Y(y)); c.scale(k / ky, 1); c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; fitText(c, s, 0, 0, maxM * ky, h * ky, `bold $px ${font}`); c.restore(); };
    const big = (z0, z1, y0, y1, col, dot, s = 'РЭКС') => { // буквы растянуты точно в заданный прямоугольник
      const a = Math.min(f(z0), f(z1)), w = Math.abs(f(z0) - f(z1)), h = Y(y0) - Y(y1); c.save(); c.font = `bold 400px ${HEAD}`; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; const m = c.measureText(s), th = m.actualBoundingBoxAscent; c.translate(a, Y(y0)); c.scale(w * .93 / m.width, h / th); c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); if (dot) { c.fillStyle = dot; c.beginPath(); c.arc(a + w * .975, Y(y0 + .2), .24 * k, 0, 7); c.fill(); } };
    const dash = col => { c.strokeStyle = col; c.lineWidth = .11 * ky; for (const z of o.doorsZ) { const a = Math.min(f(z - g.dw / 2 - .13), f(z + g.dw / 2 + .13)), w = (g.dw + .26) * k, t = Y(Math.min(g.top - .06, o.doorTop + .1)); c.setLineDash([.24 * k, .17 * k]); c.beginPath(); c.moveTo(a, t); c.lineTo(a + w, t); c.stroke(); c.lineWidth = .11 * k; c.setLineDash([.24 * ky, .17 * ky]); for (const x of [a, a + w]) { c.beginPath(); c.moveTo(x, t); c.lineTo(x, H); c.stroke(); } c.lineWidth = .11 * ky; } c.setLineDash([]); };
    const back = Math.min(...o.doorsZ), front = Math.max(...o.doorsZ);
    if (L.art === 'reks') { big(front - 8.6, front + .75, g.skirt + .16, 3.12, P.letters, '#ff3b1f'); dash('#ffffff'); if (o.head) { const z = (o.cabEnd + o.zF) / 2 + .1; text('РЭКС', z, 1.72, .32, '#ffffff', 1.4, CAP); text('регион-экспресс', z, 1.47, .13, '#ffffff', 1.4, CAP); } else text('РЭКС регион-экспресс', back + 6, 1.86, .17, '#ffffff', 2.6, CAP); }
    if (L.art === 'reksRed') { for (const z of o.doorsZ) zone(z - g.dw / 2 - .75, z + g.dw / 2 + .75, 0, g.top - .03, P.red); if (o.head) zone(front - .3, o.zF, 0, g.top - .03, P.red); big(front - 6.6, front - 1.6, g.skirt + .2, 2.0, '#f4f5f5', P.red); dash('#ffffff'); }
    if (L.art === 'mcd') { // волна под крышей, синие двери и огромные буквы МЦД на головном вагоне
      c.strokeStyle = '#5b7fc0'; c.lineWidth = .05 * ky; for (const u of [0, .09]) { c.beginPath(); for (let z = o.zR; z <= o.zF; z += .08) c.lineTo(f(z), Y(3.27 + u * .9 + Math.sin(z * 5) * .045)); c.stroke(); }
      for (const z of o.doorsZ) zone(z - g.dw / 2, z + g.dw / 2, 1.12, o.doorTop, '#2458b0'); if (o.head) { zone(o.cabEnd + 1.6, o.zF, 1.12, g.top - .03, '#edf1f3');} }
    if (L.art === 'rzd') { for (const z of o.doorsZ) zone(z - g.dw / 2 - .1, z + g.dw / 2 + .1, 0, g.top - .03, P.red); if (o.head) { zone(o.cabEnd - .1, o.zF, 0, g.top - .03, P.red); rzdLogo(c, f(o.cabEnd + .95 + (g.slide ? .4 : 0)), Y(1.6), .42 * ky, k / ky, '#ffffff'); } rzdLogo(c, f(0), Y(1.42), .5 * ky, k / ky, P.red); }
    if (L.art === 'mgt') { text('Мосгортранс', 0, 1.72, .36, '#30363a', 4.6, CAP); if (o.head) text('Мосгортранс', (o.cabEnd + o.zF) / 2 - .4, 1.28, .2, '#30363a', 1.6, CAP); }
    if (L.art === 'lasto') { // красная волна от кабины к хвосту и ласточка
      if (o.head) { c.fillStyle = P.red; c.beginPath(); c.moveTo(f(o.zF), Y(0)); c.lineTo(f(o.zF), Y(g.top - .03)); c.lineTo(f(o.cabEnd + .3), Y(g.top - .03)); c.bezierCurveTo(f(o.cabEnd - 1.4), Y(2.1), f(o.cabEnd - 3), Y(1.0), f(o.cabEnd - 7.5), Y(1.0)); c.lineTo(f(o.cabEnd - 5.2), Y(g.skirt - .05)); c.fill(); }
      text('Ласточка', back + (o.side > 0 ? 2.7 : 4.6), 1.62, .42, P.red, 3.4, CAP); const z = back + (o.side > 0 ? 5.3 : 2.0), y = 1.66, S = (a, b) => [f(z + a), Y(y + b)]; c.fillStyle = P.red; c.beginPath(); c.moveTo(...S(.75, .02)); c.quadraticCurveTo(...S(.3, .16), ...S(-.05, .36)); c.quadraticCurveTo(...S(.1, .14), ...S(.02, .06)); c.lineTo(...S(-.8, .16)); c.lineTo(...S(-.3, -.02)); c.lineTo(...S(-.8, -.2)); c.lineTo(...S(.05, -.08)); c.quadraticCurveTo(...S(-.02, -.22), ...S(-.25, -.36)); c.quadraticCurveTo(...S(.3, -.24), ...S(.75, .02)); c.fill(); }
    if (L.ribbon && !['reks'].includes(L.art)) { if (g.belt2) zone(o.zR + .3, o.zF - .3, g.belt2 - .1, g.winTop2 + .1, '#14181b'); c.fillStyle = '#14181b'; const a = o.zR + .25, b = o.head ? o.cabEnd - .2 : o.zF - .25; for (const [p, q] of o.doorsZ.slice().sort((x, y) => x - y).concat([1e3]).reduce((r, z) => { r.out.push([r.p, Math.min(b, z - g.dw / 2 - .1)]); r.p = z + g.dw / 2 + .1; return r; }, { p: a, out: [] }).out) if (q > p) zone(p, q, g.belt - .12, g.winTop + .14, '#14181b'); }
    if (L.art === 'mcd' && o.head) big(front - 6.6, front - .9, 1.16, 3.12, P.red, null, 'МЦД');
    if (L.art === 'sapsan') { for (const z of o.doorsZ) { c.strokeStyle = '#2b3033'; c.lineWidth = 5; const p = f(z - g.dw / 2), q = f(z + g.dw / 2); c.strokeRect(Math.min(p, q), Y(o.doorTop), Math.abs(p - q), Y(1.2) - Y(o.doorTop)); } if (o.head) { const z = front - g.dw / 2 - 2.6, d = 1; text('САПСАН', z, 1.72, .4, P.red, 2.4, CAP); const w = z + d * 1.9, S = (a, b) => [f(w + a), Y(1.74 + b)]; c.fillStyle = P.red; for (const k of [0, 1, 2]) { c.beginPath(); c.moveTo(...S(.55 - k * .12, .34 - k * .16)); c.quadraticCurveTo(...S(-.1, .2 - k * .15), ...S(-.42, -.06 - k * .1)); c.quadraticCurveTo(...S(.05, .04 - k * .13), ...S(.45 - k * .1, .2 - k * .16)); c.fill(); } } else text('САПСАН', 0, 1.72, .26, P.red, 2, CAP); }
    if (L.art === 'er200') { if (o.head) { text('ЭР200', front - 2.2, 1.8, .3, P.red, 2, CAP); c.fillStyle = L.roof; } for (const z of o.doorsZ) { c.strokeStyle = '#8d9498'; c.lineWidth = 3; const p = f(z - g.dw / 2), q = f(z + g.dw / 2); c.strokeRect(Math.min(p, q), Y(o.doorTop), Math.abs(p - q), Y(1.1) - Y(o.doorTop)); } }
    if (L.art === 'strizh') { for (const z of o.doorsZ) zone(z - g.dw / 2, z + g.dw / 2, .9, o.doorTop, P.red); text('СТРИЖ', -2, 2.53, .32, P.red, 2.4, CAP); rzdLogo(c, f(2.4), Y(2.53), .28 * ky, k / ky, P.red); }
    if (L.art === 'ep20') { zone(o.zF - 3.6, o.zF, 1.5, g.top - .03, P.red); rzdLogo(c, f(0), Y(2.3), .8 * ky, k / ky, '#f2f4f5'); text('ЭП20-015', -6, 1.25, .22, '#ffffff', 2.4, CAP); }
    if (L.art === 'aero') { // серая полоса между этажами, скошенная белая у двери
      const u0 = o.zR + .3, u1 = o.head ? o.cabEnd - .1 : o.zF - .3, y0 = g.winTop + .1, y1 = g.belt2 - .1; zone(u0, u1, g.belt2 - .1, g.winTop2 + .1, '#14181b'); let p = u0; for (const z of o.doorsZ.slice().sort((x, y) => x - y).concat([1e3])) { const q = Math.min(u1, z - g.dw / 2 - .14); if (q > p) zone(p, q, g.belt - .1, g.winTop + .1, '#14181b'); p = z + g.dw / 2 + .14; }
      zone(o.zR, front + g.dw / 2 + .2, y0, y1, P.band); c.fillStyle = '#f2f3f3'; const e = front + g.dw / 2; c.beginPath(); for (const [k, [a, b]] of [[e + .2, y0], [e + 1.1, y0], [e + .7, y1], [e + .2, y1]].entries()) c[k ? 'lineTo' : 'moveTo'](f(a), Y(b)); c.fill(); text('аэроэкспресс  aeroexpress', back + 3.6, (y0 + y1) / 2, .34, '#ffffff', 5, CAP);
      for (const z of o.doorsZ) { zone(z - g.dw / 2 - .05, z + g.dw / 2 + .05, y0 - .2, o.doorTop + .05, L.front); c.strokeStyle = '#14181b'; c.lineWidth = 7; const a = f(z - g.dw / 2 - .05), b = f(z + g.dw / 2 + .05); c.strokeRect(Math.min(a, b), Y(o.doorTop + .05), Math.abs(a - b), Y(1.1) - Y(o.doorTop + .05)); } }
    if (L.art === 'aeroStar' || L.art === 'aeroFirst') { // чёрная лента окон, звезда на дверях или белые косые полосы у кабины
      let p = o.zR + .5; const u1 = o.head ? o.cabEnd - .5 : o.zF - .5; for (const z of o.doorsZ.slice().sort((x, y) => x - y).concat([1e3])) { const q = Math.min(u1, z - g.dw / 2 - .3); if (q > p) zone(p, q, g.belt - .12, g.winTop + .12, '#14181b'); p = z + g.dw / 2 + .3; }
      if (L.art === 'aeroStar') { star(c, f(front), Y(2.12), 1.3 * k, 1.3 * ky, '#f2f3f3', '#f0a08a', '#cf2430'); text('аэроэкспресс', front - 3.6, 1.6, .34, '#ffffff', 3.6, CAP); text('aeroexpress', front - 6.7, 1.6, .3, '#f0a08a', 3, CAP); }
      else { text('аэроэкспресс', front - 3.4, 1.6, .34, '#ffffff', 3.6, CAP); if (o.head) { const z = o.cabEnd + .15, S = (a, b) => [f(z + a), Y(b)]; c.fillStyle = '#ffffff'; for (const q of [0, .3, .6]) { c.beginPath(); c.moveTo(...S(-.42, 1.3 + q * .9)); c.lineTo(...S(.05 + q * .3, 1.3 + q * .9)); c.lineTo(...S(.42, 1.52 + q * .9)); c.lineTo(...S(-.15, 1.52 + q * .9)); c.fill(); } } } }
    if (L.art === 'aeroRed') { for (const z of o.doorsZ) { c.strokeStyle = 'rgba(70,14,18,.8)'; c.lineWidth = 5; const p = f(z - g.dw / 2), q = f(z + g.dw / 2); c.strokeRect(Math.min(p, q), Y(o.doorTop), Math.abs(p - q), Y(1.1) - Y(o.doorTop)); } if (o.head) star(c, f(front - .1), Y(2.14), 1.75 * k, 1.36 * ky, '#ffffff', '#f3a58c', '#ffffff'); else star(c, f(front), Y(2.14), 1.3 * k, 1.3 * ky, '#ffffff', '#f3a58c'); text('аэроэкспресс', front - 4.1, 1.58, .42, '#ffffff', 3.9, CAP); text('aeroexpress', front - 8.1, 1.58, .36, '#f3a58c', 3.2, CAP); }
    const gr = c.createLinearGradient(0, Y(g.skirt + .5), 0, Y(g.skirt)); gr.addColorStop(0, 'rgba(40,34,26,0)'); gr.addColorStop(1, 'rgba(40,34,26,.3)'); c.fillStyle = gr; c.fillRect(0, Y(g.skirt + .5), W, H); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, Y(g.top - .03), W, 3); c.fillStyle = '#d8d1bb'; c.fillRect(0, H - 9, W, 9);
  });
}
/* Собачка — плёнка поверх борта и стёкол, как на настоящем поезде */
const dogTex = (L, s) => tex(1024, 512, (c, W, H) => dog(c, a => (s > 0 ? 1 - (.03 + a * .94) : .03 + a * .94) * W, b => H * (.96 - b * .92), '#f7f8f8', L.art === 'reks' ? '#e0342a' : L.pal.red));
window.EL_ART = { side, dogTex, starTex, rzdLogo };
})();

}

/* ---- faces.js ---- */
{
/* Лица поездов. Размеры сняты на глаз с фотографий: x — от оси, y — от головки рельса, метры.
   panes — стёкла (вырезаются в краске), paint — рисунок краской, draw — навесные детали,
   plow — путеочиститель. Правую половину рисуем, левая получается зеркально. */
(function () {
'use strict';
const BLACK = '#14181b', CHROME = '#c9d0d3', CORAL = '#ee5524', m = p => p.map(q => [-q[0], q[1]]).reverse(), both = p => [p, m(p)], sym = p => p.concat(m(p));
function round(c, P, r) { const n = P.length; c.beginPath(); for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], d = P[(i + 1) % n], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lb = Math.hypot(d[0] - b[0], d[1] - b[1]), k = Math.min(r, la / 2, lb / 2), p = [b[0] + (a[0] - b[0]) / la * k, b[1] + (a[1] - b[1]) / la * k], q = [b[0] + (d[0] - b[0]) / lb * k, b[1] + (d[1] - b[1]) / lb * k]; if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); c.quadraticCurveTo(b[0], b[1], q[0], q[1]); } c.closePath(); }
/* Кисть в метрах */
function pen(c, W, H, g) { const HT = g.top + g.crown, X = x => W / 2 + x / g.w * W, Y = y => H - y / HT * H; return {
  rect(x0, x1, y0, y1, col) { c.fillStyle = col; c.fillRect(X(x0), Y(y1), X(x1) - X(x0), Y(y0) - Y(y1)); },
  poly(P, col, r = .05) { round(c, P.map(p => [X(p[0]), Y(p[1])]), r * W / g.w); c.fillStyle = col; c.fill(); },
  line(P, col, w, r = .05) { round(c, P.map(p => [X(p[0]), Y(p[1])]), r * W / g.w); c.strokeStyle = col; c.lineWidth = w * W / g.w; c.stroke(); },
  text(s, x, y, h, col, font = 'bold') { c.save(); c.translate(X(x), Y(y)); c.scale(W / g.w / (H / HT), 1); c.font = `${font} ${h * H / HT}px "PT Sans Narrow","Arial Narrow",Arial`; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 0); c.restore(); },
  star(x, y, r, col) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, k = i % 2 ? r * .42 : r; c[i ? 'lineTo' : 'moveTo'](X(x + Math.sin(a) * k), Y(y + Math.cos(a) * k)); } c.closePath(); c.fillStyle = col; c.fill(); } }; }
const accent = L => L.accent || (L.art === 'rzd' || L.art === 'reksRed' ? CORAL : L.bands[0][2]);

const EL_FACE = {
  /* СР3: плоский лоб, три отдельных стекла, круглый прожектор в арке крыши, «крылья» со звездой */
  sr3: { panes: [[[-.27, 2.28], [.27, 2.28], [.27, 2.98], [-.27, 2.98]], ...both([[.52, 2.24], [1.3, 2.24], [1.3, 3.0], [.52, 3.0]])], r: .07,
    paint(q, g, L) { const y = L.bands[0][2]; q.rect(-2, 2, 0, g.top + .02, L.front); q.rect(-2, 2, 2.04, 2.13, y); for (let i = 0; i < 3; i++) for (const s of [1, -1]) q.poly([[s * .2, 1.86 - i * .11], [s * (.92 - i * .15), 1.86 - i * .11], [s * (.86 - i * .15), 1.8 - i * .11], [s * .2, 1.8 - i * .11]], y, .01); q.star(0, 1.75, .2, '#d8b23a'); q.star(0, 1.75, .15, '#c0322a'); q.text('Ср3-1524', .92, 3.17, .13, '#e9ecdf'); },
    draw(a, g) { a.one('chrome', '#8f979a', 0, g.top + .36, .27, .27, .02, .1); a.one('lamp', '#ffffff', 0, g.top + .36, .22, .22, .08, .03); a.disc('trim', '#1b1e20', 1.0, 1.5, .12, .12, .05, .14); a.disc('lamp', '#ffffff', 1.0, 1.5, .085, .085, .125); a.disc('tail', '#ffffff', 1.42, 3.12, .06, .06, .05); a.s('trim', '#1b1e20', -.95, .95, 2.15, 2.175, .05, 8); for (const x of [-1.42, 1.42]) a.rod([x, 1.2, .05], [x, 1.95, .05], .03, '#d6d9d2'); a.s('trim', '#26302b', -1.5, 1.5, .98, 1.04, .03, 10); },
    plow: a => a.grille(.28, .82, 2.5, 2.2, .02, .3, 2, 13, '#b8342a') },
  /* ЭР2 ранних выпусков: круглая кабина, три гнутых стекла, «усы» с фарами и светлая юбка */
  er2: { panes: [[[-.44, 2.36], [.44, 2.36], [.42, 3.0], [-.42, 3.0]], ...both([[.55, 2.36], [1.42, 2.44], [1.4, 2.94], [.53, 3.0]])], r: .09,
    paint(q, g, L) { const f = L.front, r = accent(L); q.rect(-2, 2, 0, g.top - .06, f); q.rect(-2, 2, 2.14, 2.24, r); q.rect(-1.12, 1.12, 1.62, 1.88, r); q.rect(-2, 2, 1.06, 1.24, r); q.text('ЭР2-581', 0, 1.42, .23, '#e9c23a'); q.text('RVR', 0, 2.03, .13, '#f0efe4'); },
    draw(a, g, L) { a.one('chrome', '#8f979a', 0, g.top + .42, .31, .31, .02, .5); a.one('lamp', '#ffffff', 0, g.top + .42, .25, .25, .28, .03);
      for (const s of [1, -1]) { a.blob(s * 1.17, 1.98, .46, .13, .3, L.front); a.one('chrome', CHROME, s * 1.02, 1.98, .11, .1, .24, .12); a.one('lamp', '#ffffff', s * 1.02, 1.98, .085, .08, .31, .02); a.one('tail', '#ffffff', s * 1.32, 1.98, .06, .06, .2, .1); }
      a.s('trim', '#d9dbd4', -1.62, 1.62, .4, 1.04, .03, 18); for (const x of [.5, .7, .9, 1.1]) a.p('trim', BLACK, x, x + .06, .56, .78, .05); a.s('trim', accent(L), -1.55, 1.55, .34, .42, .05, 16); a.s('trim', BLACK, -.3, .3, .82, 1.04, .05); },
    plow: () => 0 },
  /* ЭР2Т: гранёный лоб, два больших стекла, фары в прямоугольных блоках, решётка-путеочиститель */
  er2t: { panes: both([[.09, 2.3], [1.36, 2.28], [1.3, 3.04], [.09, 3.08]]), r: .07,
    paint(q, g, L) { const f = L.front, r = accent(L), z = L.art === 'rzd'; q.rect(-2, 2, 0, g.top - .02, f); if (L.bands[0][0] < 1 && !L.art) q.rect(-2, 2, 2.14, g.top - .02, L.body); if (z) { q.rect(-1.3, 1.3, 1.68, 1.98, r); q.rect(-2, 2, 1.32, 1.66, '#5f676c'); } else { q.rect(-2, 2, 2.1, 2.19, r); q.rect(-1.0, 1.0, 1.4, 1.62, r); q.rect(-2, 2, 1.1, 1.2, r); } q.text(z ? 'ЭР2Т-7192' : 'ЭР2Т-7166', 0, z ? 1.49 : 1.78, .2, z ? '#ffffff' : '#f0d25a'); },
    draw(a, g, L) { a.one('chrome', '#8f979a', 0, g.top + .3, .25, .25, .02, .24); a.one('lamp', '#ffffff', 0, g.top + .3, .2, .2, .15, .03); a.p('trim', '#1b1d1f', 1.0, 1.5, 1.7, 1.96, .05); a.p('lamp', '#ffffff', 1.05, 1.24, 1.74, 1.92, .08); a.p('tail', '#ffffff', 1.29, 1.45, 1.74, 1.92, .08); if (L.art === 'rzd') a.logo(-.3, .3, 2.0, 2.2, L.front); a.s('trim', '#2a2f32', -1.35, 1.35, 3.12, 3.15, .05, 8); },
    plow: (a, L) => a.grille(.3, 1.02, 2.8, 2.35, .1, .42, 5, 5, L.art ? CORAL : '#c03a2a') },
  /* ЭД4М: «очки» — два скруглённых стекла, прожектор клином между ними, оранжевая полоса фар и клюв */
  ed4m: { panes: both([[.075, 2.12], [1.12, 2.1], [1.36, 2.36], [1.33, 2.96], [1.02, 3.32], [.3, 3.32], [.075, 3.0]]), r: .11,
    paint(q, g, L) { const reks = L.art === 'reks', f = L.front, hood = (reks ? f : L.art === 'mgt' ? '#5f666b' : '#6f767b'), r = L.art === 'mgt' ? '#f3c318' : reks ? '#c22a22' : L.name === 'Синий экспресс' ? '#e58a1f' : CORAL;
      q.rect(-2, 2, 0, g.top + 1, L.frame || f); q.rect(-2, 2, g.top + .06, g.top + 1, L.roof); q.poly(sym([[1.6, .8], [1.6, 2.6], [1.44, 3.1], [1.1, 3.46]]), f, .14); q.poly(sym([[1.2, 2.0], [1.46, 2.3], [1.43, 3.02], [1.1, 3.44]]), hood, .2); q.rect(-1.44, 1.44, 1.66, 1.93, r); q.rect(-2, 2, 0, 1.6, reks ? '#4a1a22' : '#50585d'); q.text('ЭД4М', -1.12, 1.47, .15, '#ffffff'); q.text(reks ? '0091' : '0245', 1.12, 1.47, .15, '#ffffff'); },
    draw(a, g, L) { a.poly('trim', '#3a4043', [[-.24, 3.44], [.24, 3.44], [.09, 3.18], [-.09, 3.18]], .02); a.poly('lamp', '#ffffff', [[-.17, 3.41], [.17, 3.41], [.06, 3.23], [-.06, 3.23]], .05); a.p('trim', BLACK, .86, 1.42, 1.68, 1.9, .04); a.p('lamp', '#ffffff', 1.12, 1.37, 1.71, 1.87, .07); a.p('tail', '#ffffff', .91, 1.07, 1.71, 1.87, .07); if (L.logo) a.logo(-.32, .32, 1.95, 2.1, L.front); },
    plow: (a, L) => { const c = L.art === 'mgt' ? '#4a5055' : L.name === 'Синий экспресс' ? '#1d4f8f' : L.skirt && L.art !== 'rzd' ? L.skirt : CORAL; for (const s of [1, -1]) a.poly('trim', c, (s > 0 ? p => p : m)([[.5, .92], [.64, 1.2], [1.6, 1.24], [1.52, .82], [1.14, .36], [.5, .36]]), .05); a.s('trim', c, -.52, .52, .36, .74, .05, 6); } },
  /* ЭП2Д: одно большое стекло в сером «шлеме», улыбка цвета кузова, косые овальные фары */
  ep2d: { panes: [sym([[1.12, 2.2], [1.08, 2.9], [.9, 3.32]])], r: .14,
    paint(q, g, L) { const f = L.front, h = '#6b7278'; q.rect(-2, 2, 0, g.top + 1, f); q.poly(sym([[.5, 1.98], [1.0, 2.04], [1.3, 2.4], [1.36, 3.2], [1.5, g.top + .9]]), h, .1); q.poly(sym([[.7, 1.36], [1.3, 1.5], [1.9, 1.98], [1.9, 0]]), h, .06); q.poly(sym([[1.18, 2.14], [1.15, 2.92], [.94, 3.4]]), BLACK, .16); q.poly(sym([[.55, .96], [.6, 1.3]]), BLACK, .08); q.text('ЭП2Д', -1.0, 1.72, .12, '#22282c'); q.text('0102', 1.0, 1.72, .12, '#22282c'); },
    draw(a, g, L) { a.sym('trim', BLACK, [[.84, 1.42], [1.42, 1.54], [1.48, 1.74], [.98, 1.62]], .02); a.sym('lamp', '#ffffff', [[1.0, 1.49], [1.2, 1.53], [1.24, 1.64], [1.05, 1.6]], .05); a.sym('lamp', '#ffffff', [[1.25, 1.54], [1.4, 1.57], [1.44, 1.69], [1.29, 1.655]], .05); a.sym('tail', '#ffffff', [[.88, 1.46], [.96, 1.475], [1.0, 1.585], [.94, 1.57]], .05); a.s('lamp', '#ffffff', -.3, .3, 3.44, 3.54, .04, 4); if (L.logo) a.logo(-.32, .32, 1.6, 1.82, L.front); },
    plow: a => { a.s('trim', '#4a5055', -1.5, 1.5, .62, .8, .02, 14); a.poly('trim', '#dd3524', sym([[1.0, .3], [1.36, .62]]), .08); } },
  /* «Иволга»: чёрный овал на весь лоб в красной рамке, узкие фары по краям, гладкий бампер */
  ivolga: { panes: [sym([[.98, 2.16], [1.12, 2.5], [1.04, 3.2], [.78, 3.42]])], r: .16,
    paint(q, g, L) { q.rect(-2, 2, 0, g.top + 1, L.front); q.poly(sym([[.84, 1.16], [1.15, 1.52], [1.29, 2.3], [1.25, 3.08], [.97, 3.68]]), BLACK, .24); q.poly(sym([[.7, 1.24], [.96, 1.5], [1.0, 2.02]]), '#2b3136', .1); for (const [r, c] of [[.15, '#e9edef'], [.11, '#2b3136'], [.07, '#e9edef'], [.035, '#2b3136']]) q.poly(Array.from({ length: 12 }, (_, i) => [Math.cos(i / 6 * Math.PI) * r, 1.74 + Math.sin(i / 6 * Math.PI) * r]), c, .03); q.text('013', -1.25, 1.0, .1, '#ffffff'); },
    draw(a, g, L) { a.sym('lamp', '#ffffff', [[1.0, 1.52], [1.09, 1.56], [1.2, 1.98], [1.12, 1.98]], .04); a.sym('tail', '#ffffff', [[1.13, 2.03], [1.21, 2.03], [1.235, 2.2], [1.17, 2.2]], .04); a.s('lamp', '#ffffff', -.26, .26, 3.52, 3.6, .04, 4); a.s('trim', L.front, -1.5, 1.5, .46, .9, .03, 16); a.s('trim', '#23282c', -1.3, 1.3, .36, .47, .02, 14); a.s('trim', '#a81f1a', -1.42, 1.42, .9, .915, .035, 14); }, plow: () => 0, coupler: false },
  /* «Ласточка»: трапеция стекла, серый капот с фарами-щёлками, проём автосцепки, оранжевый низ */
  es2g: { panes: [sym([[1.0, 2.14], [1.06, 2.9], [.86, 3.3]])], r: .14,
    paint(q, g, L) { const low = L.art === 'mgt' ? '#f3c318' : '#ec4a22', h = L.art === 'mgt' ? '#6b7278' : '#8b9399'; q.rect(-2, 2, 0, g.top + 1, L.front); q.poly(sym([[.8, 1.56], [1.2, 1.7], [1.9, 1.9], [1.9, 0]]), low, .1); q.poly(sym([[.92, 1.6], [1.16, 1.95], [1.18, 2.4]]), h, .1); q.poly(sym([[1.06, 2.05], [1.14, 2.92], [1.0, 3.5]]), BLACK, .14); q.poly(sym([[1.02, 3.5], [1.2, g.top + .9]]), h, .1); q.poly(sym([[.5, .98], [.58, 1.46]]), BLACK, .1); },
    draw(a, g, L) { const h = L.art === 'mgt' ? '#6b7278' : '#8b9399'; a.sym('trim', BLACK, [[.86, 1.68], [1.4, 1.86], [1.44, 2.0], [.98, 1.88]], .02); a.sym('lamp', '#ffffff', [[.96, 1.735], [1.22, 1.82], [1.24, 1.9], [1.03, 1.84]], .05); a.sym('tail', '#ffffff', [[1.26, 1.835], [1.38, 1.875], [1.4, 1.955], [1.28, 1.915]], .05); a.s('lamp', '#ffffff', -.2, .2, 3.36, 3.44, .04, 4); a.logo(-.3, .3, 1.7, 1.94, h); a.s('trim', L.art === 'mgt' ? '#d8ac10' : '#d8401c', -1.45, 1.45, .44, .68, .02, 16); a.s('trim', '#23282c', -1.3, 1.3, .34, .45, .01, 14); }, plow: () => 0 },
  /* ЭТ2М: плоский лоб, два прямоугольных стекла, оранжевая полоса фар, прожектор над стёклами */
  et2m: { panes: both([[.08, 2.28], [1.38, 2.28], [1.34, 3.02], [.08, 3.04]]), r: .06,
    paint(q, g, L) { const f = L.front, z = L.art === 'rzd'; q.rect(-2, 2, 0, g.top - .02, f); q.rect(-1.5, 1.5, 1.62, 1.92, CORAL); q.rect(-2, 2, 1.28, 1.6, z ? '#5f676c' : f); q.text('ЭТ2М', -1.05, 1.44, .19, '#ffffff'); q.text(z ? '067' : '054', 1.05, 1.44, .19, '#ffffff'); },
    draw(a, g, L) { a.one('chrome', '#8f979a', 0, g.top + .3, .28, .28, .02, .3); a.one('lamp', '#ffffff', 0, g.top + .3, .23, .23, .18, .03); a.p('trim', '#1b1d1f', .86, 1.42, 1.64, 1.9, .05); a.p('lamp', '#ffffff', .91, 1.12, 1.68, 1.86, .08); a.p('tail', '#ffffff', 1.18, 1.36, 1.68, 1.86, .08); if (L.art === 'rzd') a.logo(-.36, .36, 1.98, 2.2, L.front); a.s('trim', '#2a2f32', -1.4, 1.4, 3.07, 3.1, .05, 8); },
    plow: a => a.grille(.3, 1.02, 2.9, 2.5, .08, .4, 5, 7, CORAL) },
  /* ЭР200: длинный каплевидный нос, синий капот, две круглые фары в юбке и красный низ */
  er200: { panes: both([[.05, 2.56], [1.14, 2.58], [.98, 3.12], [.05, 3.16]]), r: .06,
    paint(q, g, L) { const r = L.pal.red, bl = L.bands[L.bands.length - 1][2]; q.rect(-2, 2, 0, g.top + 1, L.front); q.rect(-2, 2, 2.02, 2.5, bl); q.rect(-2, 2, 3.3, g.top + 1, L.roof); q.rect(-2, 2, 1.94, 2.02, r); q.rect(-2, 2, 0, 1.12, '#c8321f'); q.text('ЭР200', 0, 1.56, .2, r); },
    draw(a, g, L) { for (const s of [1, -1]) { a.one('chrome', CHROME, s * .82, 1.52, .17, .17, .0, .12); a.one('lamp', '#ffffff', s * .82, 1.52, .13, .13, .07, .02); a.one('chrome', CHROME, s * 1.12, 1.5, .12, .12, .0, .12); a.one('tail', '#ffffff', s * 1.12, 1.5, .09, .09, .07, .02); } a.one('chrome', '#8f979a', 0, 3.32, .2, .14, .02, .2); a.one('lamp', '#ffffff', 0, 3.32, .16, .11, .13, .02); for (const x of [.42, .62, .82, 1.02]) a.p('trim', BLACK, x, x + .07, .8, 1.04, .02); a.s('trim', BLACK, -.3, .3, .84, 1.1, .03, 6); },
    plow: a => a.s('trim', '#c8321f', -1.3, 1.3, .3, .76, -.02, 16) },
  /* «Сапсан»: покатый нос, чёрная капля стекла, красный клин между фарами, синий низ */
  sapsan: { panes: [sym([[.5, 2.36], [.86, 2.5], [.98, 2.76], [.86, 3.02], [.5, 3.2]])], r: .22,
    paint(q, g, L) { q.rect(-2, 2, 0, g.top + 1, L.front); q.rect(-2, 2, 0, 1.0, '#3a66b0'); q.poly(sym([[.34, 1.36], [.7, 1.62], [.92, 2.1], [1.12, 2.5], [1.04, 2.7]]), L.pal.red, .1); q.poly(sym([[.52, 2.28], [.94, 2.44], [1.08, 2.76], [.94, 3.08], [.52, 3.28]]), BLACK, .22); q.line(sym([[.02, .82], [.02, 1.3]]), '#c9ced0', .015, .01); },
    draw(a) { a.sym('trim', BLACK, [[.62, 1.52], [1.02, 1.66], [1.16, 2.0], [.9, 1.86]], .012); a.sym('lamp', '#ffffff', [[.72, 1.59], [.96, 1.67], [1.04, 1.86], [.88, 1.78]], .03); a.sym('tail', '#ffffff', [[1.0, 1.7], [1.06, 1.76], [1.12, 1.94], [1.06, 1.88]], .03); a.poly('trim', '#c9ced0', sym([[.09, 1.7], [.12, 1.8]]), .02); a.poly('lamp', '#ffffff', sym([[.07, 1.72], [.09, 1.79]]), .035); },
    plow: a => { a.s('trim', '#e2412e', -1.2, 1.2, .3, .54, .04, 18); a.s('trim', '#23282c', -1.1, 1.1, .2, .32, -.1, 14); }, coupler: false },
  /* ЭП20: наклонное стекло, красно-оранжевая маска, фары в тёмных блоках */
  ep20: { panes: [sym([[1.1, 2.2], [1.1, 2.7], [.94, 3.2]])], r: .1,
    paint(q, g, L) { q.rect(-2, 2, 0, g.top + 1, L.front); q.poly(sym([[1.1, 1.62], [1.18, 2.14]]), CORAL, .06); q.poly(sym([[1.16, 2.14], [1.17, 2.72], [1.0, 3.28]]), BLACK, .1); q.rect(-2, 2, 0, 1.52, '#4a5157'); q.poly(sym([[1.02, 3.3], [1.2, g.top + .9]]), '#8d9498', .06); q.text('ЭП20', -.82, 1.36, .2, '#ffffff'); q.text('015', .82, 1.36, .2, '#ffffff'); },
    draw(a, g, L) { a.sym('trim', BLACK, [[.8, 1.6], [1.4, 1.62], [1.42, 1.94], [.92, 1.94]], .03); a.disc('lamp', '#ffffff', 1.02, 1.77, .1, .1, .07); a.disc('tail', '#ffffff', 1.27, 1.77, .07, .07, .07); a.logo(-.36, .36, 1.74, 2.0, CORAL); a.s('lamp', '#ffffff', -.24, .24, 3.42, 3.5, .04, 4); for (const x of [-.45, .3]) a.rod([x, 2.16, .05], [x + .3, 2.8, .05], .03, '#17191b'); a.s('trim', '#23282c', -.5, .5, .84, 1.16, .03, 6); },
    plow: a => a.grille(.28, .72, 2.7, 2.3, .06, .3, 4, 5, CORAL) },
  /* ЭШ2: чёрная крыша стекает в стекло, под ним оранжевая панель со звездой, фары низко по бокам */
  esh2: { panes: [sym([[1.02, 2.14], [1.12, 2.7], [.92, 3.2]])], r: .16,
    paint(q, g, L) { q.rect(-2, 2, 0, g.top + 1, L.front); q.rect(-2, 2, 3.62, g.top + 1, L.roof); q.poly(sym([[1.0, 2.02], [1.26, 2.12], [1.38, 2.7], [1.6, 3.5], [1.9, 3.8]]), BLACK, .14); q.poly(sym([[.96, 1.56], [1.12, 1.96]]), '#ee6a20', .06); q.poly(sym([[.72, .3], [.72, 1.3], [.6, 1.42]]), '#23282c', .08); q.star(0, 1.76, .19, '#ffffff'); q.star(0, 1.76, .1, '#e2301f'); },
    draw(a) { a.sym('trim', BLACK, [[.86, 1.24], [1.42, 1.3], [1.46, 1.56], [.92, 1.46]], .02); a.sym('lamp', '#ffffff', [[.92, 1.29], [1.2, 1.32], [1.22, 1.47], [.96, 1.42]], .05); a.sym('tail', '#ffffff', [[1.24, 1.325], [1.37, 1.34], [1.4, 1.5], [1.26, 1.475]], .05); a.s('lamp', '#ffffff', -.17, .17, 3.5, 3.57, .03, 4); },
    plow: a => a.s('trim', '#33383c', -1.4, 1.4, .3, .52, -.02, 14) },
  /* ЭД4МКМ-АЭРО: одно наклонное стекло, фары-капли, прожектор на лбу и оранжево-красный низ */
  ed4mkm: { panes: [sym([[1.2, 2.16], [1.3, 2.36], [1.16, 3.16]])], r: .12,
    paint(q, g, L) { const w = '#ffffff', st = L.art === 'aeroStar'; q.rect(-2, 2, 0, g.top + 1, L.front); q.poly(sym([[1.22, 2.08], [1.38, 2.3], [1.24, 3.38]]), BLACK, .14); q.rect(-2, 2, 0, .92, '#ee4a1c'); if (st) { q.star(0, 1.8, .2, w); q.star(0, 1.8, .12, L.front); q.text('аэроэкспресс', 0, 1.52, .13, w); } else { q.poly([[-.24, 1.72], [.06, 1.72], [.26, 1.9], [-.02, 1.9]], w, .02); q.poly([[-.12, 1.6], [.1, 1.6], [.2, 1.68], [-.02, 1.68]], w, .02); } q.text(st ? 'ЭД4МКМ' : 'ЭД4МКМ-АЭРО', st ? -1.12 : -1.02, 1.22, st ? .17 : .15, w); q.text(L.pal.num, 1.12, 1.22, .17, w); },
    draw(a, g, L) { a.blob(0, g.top + .2, .42, .24, .5, L.front); a.one('chrome', '#8f979a', 0, g.top + .24, .25, .15, .3, .16); a.one('lamp', '#ffffff', 0, g.top + .24, .2, .11, .39, .02); const drop = [[.98, 1.52], [1.18, 1.5], [1.27, 1.66], [1.22, 1.88], [1.06, 1.99], [.98, 1.84]], k = (s, dy) => drop.map(p => [1.11 + (p[0] - 1.11) * s, 1.74 + dy + (p[1] - 1.74) * s]); a.sym('trim', BLACK, drop, .02); a.sym('chrome', CHROME, k(.8, 0), .035); a.disc('lamp', '#ffffff', 1.12, 1.66, .075, .075, .075); a.disc('tail', '#ffffff', 1.11, 1.84, .05, .05, .075); },
    plow: a => { a.s('trim', '#ee4a1c', -1.45, 1.45, .36, .72, -.02, 14); } },
  /* ЭД4М поздних выпусков, как у Аэроэкспресса: два прямых стекла в чёрной рамке, табло над ними, косые фары по углам */
  ed4a: { panes: both([[.05, 2.4], [1.24, 2.4], [1.29, 2.56], [1.25, 3.14], [.05, 3.14]]), r: .07,
    paint(q, g, L) { const w = '#ffffff'; q.rect(-2, 2, 0, g.top + 1, L.front); q.poly(sym([[1.24, 2.3], [1.42, 2.5], [1.36, 3.42]]), BLACK, .09); q.rect(-.5, .5, .5, 1.42, '#2a2c2f'); q.star(0, 2.06, .19, w); q.star(0, 2.06, .1, L.front); q.star(0, 2.06, .05, w); q.text('аэроэкспресс', 0, 1.79, .13, w); q.text('ЭД4М', -1.12, 1.26, .15, w); q.text((L.pal || {}).num || '0407', 1.12, 1.26, .15, w); },
    draw(a, g, L) { a.blob(0, g.top + .24, .34, .2, .4, L.front); a.one('chrome', '#8f979a', 0, g.top + .27, .22, .15, .36, .16); a.one('lamp', '#ffffff', 0, g.top + .27, .17, .11, .45, .02); a.sym('trim', BLACK, [[.92, 1.74], [1.28, 1.76], [1.52, 2.2], [1.42, 2.24]], .02); a.sym('lamp', '#ffffff', [[1.0, 1.78], [1.17, 1.79], [1.24, 1.93], [1.12, 1.92]], .05); a.sym('tail', '#ffffff', [[1.21, 1.82], [1.27, 1.83], [1.37, 2.02], [1.31, 2.0]], .05); a.s('trim', '#7d2226', -1.3, 1.3, 1.52, 1.56, .02, 8); },
    plow: a => { const c = '#ee3a1c'; for (const s of [1, -1]) a.poly('trim', c, (s > 0 ? p => p : m)([[.5, .92], [.62, 1.06], [1.6, 1.08], [1.52, .78], [1.14, .36], [.5, .36]]), .05); a.s('trim', c, -.52, .52, .36, .7, .05, 6); for (const s of [-1, 1]) a.p('trim', BLACK, s > 0 ? .78 : -1.06, s > 0 ? 1.06 : -.78, .5, .6, .08); } },
  /* ВЛ10: два стекла, прожектор на крыше, круглые фары, решётка снизу */
  vl10: { panes: both([[.1, 2.46], [1.2, 2.44], [1.16, 3.2], [.1, 3.22]]), r: .08,
    paint(q, g, L) { q.rect(-2, 2, 0, g.top - .02, L.front); for (const b of L.bands) q.rect(-2, 2, b[0], b[1], b[2]); q.text(L.num || 'ВЛ10', 0, 1.74, .24, '#f1ecd9'); },
    draw(a, g) { a.one('chrome', '#8f979a', 0, g.top + .24, .3, .27, .02, .22); a.one('lamp', '#ffffff', 0, g.top + .24, .24, .22, .14, .03); a.disc('chrome', CHROME, 1.12, 1.74, .15, .15, .02, .08); a.disc('lamp', '#ffffff', 1.12, 1.74, .11, .11, .07); a.disc('tail', '#ffffff', 1.12, 1.46, .08, .08, .04); a.s('chrome', CHROME, -1.2, 1.2, 2.26, 2.29, .06, 8); },
    plow: a => a.grille(.26, .86, 2.7, 2.4, .05, .32, 5, 5, '#a8322a') }
};
window.EL_FACE = { EL_FACE, pen, round };
})();

}

/* ---- cab.js ---- */
{
/* Кабина машиниста: пульт своей эпохи, живые приборы, кнопки, дворники и мониторы бокового обзора.
   Вид задаёт kind(): old — пятидесятые и семидесятые, late — девяностые, mid — двухтысячные, neo — экраны. */
(function () {
'use strict';
const T = THREE, { Batch, clamp, lerp, damp } = EL_KIT, V = (x, y, z) => new T.Vector3(x, y, z), F = '"PT Sans Narrow","Arial Narrow",Arial', W = 1536, H = 420, KW = 1536, KH = 132, PW = 1.0;
const kind = g => ({ sr3: 'old', er2: 'old', vl10: 'old', er2t: 'late', er200: 'late', et2m: 'late', ed4m: 'mid', ed4mkm: 'mid', ed4a: 'mid' })[g.face] || 'neo';
const SKIN = {
  old: { sheet: '#5d6b58', edge: '#39443a', dial: '#f1ead4', ink: '#1d1c18', ring: '#a59a78', hand: '#1d1c18', hand2: '#b3261e', key: '#e9e2cb', keyInk: '#25231c', wall: '#cfd3bd' },
  late: { sheet: '#59636a', edge: '#333b41', dial: '#14171a', ink: '#f1f4ee', ring: '#7f8a91', hand: '#f7f7f2', hand2: '#ff5a3a', key: '#d9dcd6', keyInk: '#20262a', wall: '#c9cec6' },
  mid: { sheet: '#2f363c', edge: '#171b1e', dial: '#0f1214', ink: '#eef4f7', ring: '#59646c', hand: '#ffffff', hand2: '#ff7a2a', key: '#454e55', keyInk: '#f2f6f8', wall: '#c9ced2' },
  neo: { sheet: '#1b2025', edge: '#0c0f12', dial: '#0a1420', ink: '#eaf4fb', ring: '#2f8fc4', hand: '#ffffff', hand2: '#ff7a2a', key: '#2c353d', keyInk: '#eaf4fb', wall: '#c4cbd0' } };
const KEYS = [['doorL', 'Двери слева'], ['doorR', 'Двери справа'], ['close', 'Закрыть'], ['lights', 'Прожектор'], ['salon', 'Салон'], ['horn', 'Гудок'], ['ann2', '«Отойдите»'], ['ann4', '«Не забывайте»']];
const plane = (w, h, c, basic = true) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.Mesh(new T.PlaneGeometry(w, h), basic ? new T.MeshBasicMaterial({ map: t }) : new T.MeshLambertMaterial({ map: t })); m.userData.c = c; m.userData.t = t; return m; };

function build(spec, g, cap, M, B, group, api, zF, cabEnd, strip) {
  const k = kind(g), S = SKIN[k], b = B('cab'), t = B('trim'), G = cap.o.glass, hw = g.w / 2, dash = G[0] - .06, long = !!g.front.kz, dw = long ? hw * .74 : hw - .12, col = g.dash, neo = k === 'neo', met = k === 'old' || k === 'late';
  const back = long ? zF - cap.prof(G[0]) - 1.45 : Math.min(zF - cap.edge(G[0]) - .35, zF - .95) - (g.slide ? 0 : .05), px = g.px === undefined ? -.62 : g.px, cx = clamp(px + .08, -dw + PW / 2 + .03, dw - PW / 2 - .03);
  // столешница по форме стекла, передняя стенка и задняя перегородка
  { const sh = new T.Shape(), n = 16; sh.moveTo(-dw, -back); for (let i = 0; i <= n; i++) { const x = lerp(-dw, dw, i / n); sh.lineTo(x, -Math.max(back + .05, cap.at(x, dash).z - .08)); } sh.lineTo(dw, -back); b.add(new T.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, dash - .3, 0), col); }
  b.box(dw * 2 - .06, dash - g.floor - .2, .1, 0, (dash - .2 + g.floor) / 2, back + .08, col); b.box(dw * 2, .035, .03, 0, dash - .01, back - .005, S.edge);
  b.box(g.w - .16, g.top - g.floor, .06, 0, (g.top + g.floor) / 2, cabEnd, S.wall);
  if (g.top - G[1] > .16) b.add(strip(cap, -cap.o.gw, cap.o.gw, G[1] + .05, g.top - .06, -.08, 12), met ? '#aeb49f' : '#6b7378');
  { const z = cabEnd + .04, h = g.top - g.floor; b.box(.7, h - .25, .03, 0, g.floor + (h - .25) / 2, z, met ? '#b5b99f' : '#aab2b8'); b.box(.4, .5, .02, 0, g.top - .62, z + .02, '#5b7380'); t.box(.04, .14, .05, .27, g.floor + 1, z + .03, '#c9d0d3'); b.box(.62, h * .72, .16, -hw + .5, g.floor + h * .4, z + .08, met ? '#8f9a86' : '#8b959c'); t.box(.5, .02, .01, -hw + .5, g.floor + h * .55, z + .165, '#3a4145'); t.cyl(.075, .075, .42, hw - .3, g.floor + .5, z + .12, '#c8261e', 12); t.cyl(.02, .035, .1, hw - .3, g.floor + .76, z + .12, '#17191b', 8); }
  // кресла машиниста и помощника
  for (const [x, z] of [[px, back - .62], [Math.abs(px) < .2 ? null : -px + .05, back - .7]]) if (x !== null) { b.box(.52, .11, .5, x, g.floor + .55, z, g.seat); b.box(.52, .72, .1, x, g.floor + .95, z - .27, g.seat); t.cyl(.05, .05, .5, x, g.floor + .27, z, '#3a4145', 8); }
  // приборная доска
  const pn = new T.Group(), cv = EL_KIT.canvas(W, H, () => 0), PH = PW * H / W, face = plane(PW, PH, cv); pn.position.set(cx, dash + .145, back + .28); pn.rotation.set(-.55, Math.PI, 0, 'YXZ'); const turn = met ? 0 : Math.atan2(cx - px, .93); if (!met) pn.rotation.set(-Math.atan2(.415, Math.hypot(.93, cx - px)), Math.PI + turn, 0, 'YXZ'); // с двухтысячных пульт смотрит прямо на машиниста
  const bx = new T.Mesh(new T.BoxGeometry(PW + .05, PH + .05, .1), new T.MeshLambertMaterial({ color: met ? col : S.edge })); bx.position.z = -.056; pn.add(bx, face); group.add(pn);
  const lip = new T.Mesh(new T.BoxGeometry(PW + .09, .02, .15), bx.material); lip.position.set(0, PH / 2 + .03, .02); pn.add(lip);
  // ряд кнопок под рукой
  const kc = EL_KIT.canvas(KW, KH, () => 0), keys = plane(PW, PW * KH / KW, kc); keys.position.set(cx, dash + .04, back + .095); keys.rotation.set(met ? -1.08 : -.86, Math.PI + turn, 0, 'YXZ'); group.add(keys); b.box(PW + .04, .03, .13, cx, dash + .012, back + .1, S.edge);
  // монитор бокового обзора: поверх правого экрана, картинку даёт game.js
  let side = null; if (neo) { side = new T.Mesh(new T.PlaneGeometry(.322 * PW, .84 * PH), new T.MeshBasicMaterial({ color: '#ffffff' })); side.position.set(PW * .334, 0, .003); side.visible = false; pn.add(side); }
  // расписание на зажиме
  let sheet = null; if (!neo) { sheet = plane(.2, .27, EL_KIT.canvas(300, 405, () => 0)); const sx = Math.min(cx + PW / 2 + .15, dw - .12); sheet.position.set(sx, dash + .17, back + .3); sheet.rotation.set(-.4, Math.PI - .22, 0, 'YXZ'); group.add(sheet); b.box(.23, .3, .015, sx, dash + .165, back + .312, S.edge, .4, -.22); }
  // контроллер слева, кран машиниста справа; на новых поездах одна рукоятка
  const L = new T.Group(), R = new T.Group(), lb = new Batch(), rb = new Batch(), lx = Math.min(cx + PW / 2 + .12, dw - .1), rx = Math.max(cx - PW / 2 - .1, -dw + .1), z = back + .13;
  if (neo) { lb.box(.035, .13, .035, 0, .065, 0, '#8f999f'); lb.box(.09, .05, .05, 0, .145, 0, '#15181a'); lb.box(.03, .012, .03, 0, .175, 0, '#c8261e'); b.box(.15, .02, .24, lx, dash + .01, z, '#0f1214'); }
  else { t.cyl(.075, .085, .07, lx, dash + .035, z, met ? '#20262a' : '#17191b', 16); lb.cyl(.03, .03, .05, 0, .09, 0, '#c9ced0', 10); lb.box(.03, .022, .15, 0, .105, .07, '#c9ced0'); lb.ball(.032, 0, .125, .14, '#17191b', 2);
    t.cyl(.055, .07, .09, rx, dash + .045, z, '#a5843c', 14); t.cyl(.02, .02, .3, rx - .02, dash - .12, z + .05, '#8a6f35', 8); rb.cyl(.022, .022, .05, 0, .11, 0, '#c2a050', 10); rb.box(.024, .02, .15, 0, .13, .06, '#c2a050'); rb.ball(.028, 0, .14, .13, '#7a2a1c', 2); }
  L.add(lb.mesh(M.trim)); L.position.set(lx, dash + .01, z); R.add(rb.mesh(M.trim)); R.position.set(rx, dash, z); group.add(L, R);
  // мелочи на столе
  let fan = null; const ox = Math.min(-px, dw - .3); if (Math.abs(px) > .3) { if (met) { fan = new T.Group(); const fb = new Batch(); for (let i = 0; i < 3; i++) fb.box(.045, .15, .008, Math.sin(i * 2.094) * .06, Math.cos(i * 2.094) * .06, 0, '#d9dcd6', 0, 0, -i * 2.094); fb.cyl(.022, .022, .04, 0, 0, 0, '#2a2e30', 10, Math.PI / 2); fan.add(fb.mesh(M.trim)); fan.position.set(ox - .25, dash + .27, back + .3); group.add(fan); t.at(new T.TorusGeometry(.145, .007, 5, 20), '#39424a', ox - .25, dash + .27, back + .3); t.cyl(.012, .05, .14, ox - .25, dash + .06, back + .3, '#39424a', 10);
      t.cyl(.036, .032, .085, ox + .1, dash + .045, back + .16, '#a9602c', 12); t.cyl(.04, .04, .045, ox + .1, dash + .028, back + .16, '#c3c9cc', 12); t.box(.012, .04, .03, ox + .145, dash + .035, back + .16, '#c3c9cc'); }
    else { b.box(.5, .02, .3, ox, dash + .01, back + .2, S.edge); t.cyl(.034, .028, .1, ox + .2, dash + .06, back + .15, '#e8e6e0', 12); t.cyl(.036, .036, .012, ox + .2, dash + .115, back + .15, '#3a2a20', 12); }
    t.box(.07, .2, .06, ox - .5 < cx + PW / 2 + .3 ? dw - .1 : ox - .5, dash + .1, back + .2, '#17191b', -.3); }
  // козырёк от солнца
  if (G[1] - G[0] > .89) { const y = G[1] - .01, p = cap.at(px, y); t.box(.62, .11, .012, px, y, p.z - .13, neo ? '#20282e' : met ? '#4f7a5e' : '#3a444b', .35); }
  // дворники на своих осях
  const wip = []; for (const x of long ? [px + .1] : [-.85, .45]) { const P = cap.at(x, G[0] + .02).addScaledVector(cap.normal(x, G[0] + .02), .035), Q = cap.at(x + .3, G[0] + .6).addScaledVector(cap.normal(x + .3, G[0] + .6), .035), w = new T.Group(), up = cap.at(x, G[0] + .6).sub(cap.at(x, G[0] + .02)).normalize(), n = cap.normal(x, G[0] + .3), bb = new Batch(); bb.box(.018, .6, .014, 0, .3, 0, '#151719'); bb.cyl(.03, .03, .04, 0, 0, 0, '#22282b', 10, Math.PI / 2); w.add(bb.mesh(M.trim)); w.position.copy(P); const X = up.clone().cross(n).normalize(); w.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, up, X.clone().cross(up))); const pin = w.children[0], d = Q.sub(P); pin.rotation.z = -Math.atan2(d.dot(X), d.dot(up)); group.add(w); wip.push({ m: pin, rest: pin.rotation.z }); }
  api.eye = V(px, G[0] + .56, back - (g.eye ? .62 : .68)); api.gauge = true;
  api.cab = { k, S, g, spec, face, keys, side, sheet, L, R, fan, wip, hw, top: g.top, zF, cabLen: g.cab, wt: 0, v: { tm: 5, gr: 8, tc: 0, kv: 3.1, a: 0, k: 0 }, last: 0, ks: '', ss: '' };
  return { px, back };
}

/* ---------- Рисование ---------- */
const A0 = Math.PI * .75, A1 = Math.PI * 1.5;
function dial(x, S, cx, cy, r, max, step, label, unit) {
  x.beginPath(); x.arc(cx, cy, r + 9, 0, 7); x.fillStyle = S.edge; x.fill(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = S.dial; x.fill(); x.lineWidth = 7; x.strokeStyle = S.ring; x.stroke(); x.fillStyle = x.strokeStyle = S.ink; const n = Math.round(max / step), big = r > 130;
  for (let i = 0; i <= n * 2; i++) { const q = A0 + i / n / 2 * A1, m = i % 2; x.lineWidth = m ? 2 : 5; x.beginPath(); x.moveTo(cx + Math.cos(q) * (r - 9), cy + Math.sin(q) * (r - 9)); x.lineTo(cx + Math.cos(q) * (r - (m ? 18 : 26)), cy + Math.sin(q) * (r - (m ? 18 : 26))); x.stroke(); if (!m && (n < 9 || i % 4 === 0)) { x.font = `bold ${big ? 30 : 25}px ${F}`; x.fillText(+(i / 2 * step).toFixed(1), cx + Math.cos(q) * (r - (big ? 50 : 43)), cy + Math.sin(q) * (r - (big ? 50 : 43))); } }
  x.font = `bold ${big ? 30 : 25}px ${F}`; x.fillText(label, cx, cy + r * .62); if (unit) { x.font = `22px ${F}`; x.globalAlpha = .75; x.fillText(unit, cx, cy + r * .86); x.globalAlpha = 1; }
}
function hand(x, cx, cy, r, v, max, c, w = 7) { const q = A0 + clamp(v / max, 0, 1) * A1; x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 6; x.shadowOffsetY = 4; x.strokeStyle = c; x.lineCap = 'round'; x.lineWidth = w; x.beginPath(); x.moveTo(cx - Math.cos(q) * r * .16, cy - Math.sin(q) * r * .16); x.lineTo(cx + Math.cos(q) * r * .76, cy + Math.sin(q) * r * .76); x.stroke(); x.restore(); x.beginPath(); x.arc(cx, cy, w * 1.7, 0, 7); x.fillStyle = c; x.fill(); }
const ALS = { g: '#2fe36a', y: '#ffd23a', r: '#ff3524' };
function als(x, cx, cy, r, a, step) { ['g', 'y', 'r'].forEach((q, i) => { const y = cy + (i - 1) * step; x.beginPath(); x.arc(cx, y, r, 0, 7); x.fillStyle = a === q ? ALS[q] : '#2b3135'; x.fill(); if (q === 'r' && a === 'r') { x.beginPath(); x.arc(cx, y, r, Math.PI / 2, Math.PI * 1.5); x.fillStyle = ALS.y; x.fill(); } }); }
const box = (x, a, b, w, h, r, c) => { EL_KIT.rr(x, a, b, w, h, r); x.fillStyle = c; x.fill(); };
const fit = (x, s, a, b, w, size, c, bold = 1) => { x.fillStyle = c; EL_KIT.fitText(x, s, a, b, w, size, (bold ? 'bold ' : '') + '$px ' + F); };
/* Стрелочные часы и ряд лампочек: у машин старше 2000 года электронных табло нет */
function clock(x, cx, cy, r, t, S) { x.beginPath(); x.arc(cx, cy, r + 6, 0, 7); x.fillStyle = S.ring; x.fill(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = S.dial; x.fill(); x.strokeStyle = S.ink; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.lineWidth = i % 3 ? 3 : 6; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * .9, cy + Math.sin(a) * r * .9); x.lineTo(cx + Math.cos(a) * r * .74, cy + Math.sin(a) * r * .74); x.stroke(); } const [h, m] = String(t).split(':').map(Number); x.lineCap = 'round'; for (const [v, l, w] of [[(h % 12 + m / 60) / 12, .5, 8], [m / 60, .74, 5]]) { const a = v * Math.PI * 2 - Math.PI / 2; x.lineWidth = w; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * r * l, cy + Math.sin(a) * r * l); x.stroke(); } x.lineCap = 'butt'; x.beginPath(); x.arc(cx, cy, 6, 0, 7); x.fillStyle = S.ink; x.fill(); }
function bulb(x, cx, cy, r, c, on) { x.beginPath(); x.arc(cx, cy, r + 4, 0, 7); x.fillStyle = '#8e979c'; x.fill(); x.save(); if (on) { x.shadowColor = c; x.shadowBlur = 16; } x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = c; x.globalAlpha = on ? 1 : .22; if (!on) { x.fillStyle = '#15181a'; x.globalAlpha = 1; x.fill(); x.fillStyle = c; x.globalAlpha = .22; } x.fill(); x.restore(); }
/* Неподвижная часть доски рисуется один раз */
function base(C, max) {
  const c = EL_KIT.canvas(W, H, (x) => { const S = C.S; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = S.sheet; x.fillRect(0, 0, W, H);
    if (C.k === 'neo') { for (const a of [16, 520, 1024]) { box(x, a, 14, 496, H - 28, 16, '#05080b'); x.lineWidth = 4; x.strokeStyle = '#39444c'; x.stroke(); } return; }
    if (C.k !== 'mid') { x.globalAlpha = .1; for (let i = 0; i < 900; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#000000'; x.fillRect((i * 197.3) % W, (i * 91.7) % H, 5, 2); } x.globalAlpha = 1; } x.lineWidth = 5; x.strokeStyle = S.edge; EL_KIT.rr(x, 8, 8, W - 16, H - 16, 14); x.stroke(); for (const [a, b] of [[28, 28], [W - 28, 28], [28, H - 28], [W - 28, H - 28]]) { x.beginPath(); x.arc(a, b, 9, 0, 7); x.fillStyle = '#a8b0b4'; x.fill(); x.strokeStyle = '#3a4145'; x.lineWidth = 3; x.beginPath(); x.moveTo(a - 5, b - 5); x.lineTo(a + 5, b + 5); x.stroke(); }
    dial(x, S, 162, 200, 126, 10, 1, 'Магистраль', 'кгс/см²'); dial(x, S, 438, 200, 126, 6, 1, 'Цилиндры', 'кгс/см²'); dial(x, S, 772, 210, 180, max, max > 200 ? 20 : 10, 'км/ч'); box(x, 984, 34, 92, 304, 16, '#101315'); dial(x, S, 1166, 112, 80, 4, 1, 'кВ'); dial(x, S, 1166, 304, 80, 6, 2, '×100 А'); });
  return c;
}
function draw(C, d, dt) {
  const v = C.v, S = C.S, x = C.face.userData.c.getContext('2d'), u = Math.min(1, dt * 4), max = C.spec.vmax > 160 ? 280 : 160; if (!C.base) C.base = base(C, max);
  const br = d.h < 0 ? (d.h === -6 ? 1 : -d.h / 5) : 0; v.tm += ((d.h === -6 ? .4 : 5 - br * 1.6) - v.tm) * u; v.tc += (br * 4.2 - v.tc) * u; v.gr += (8.4 - br * .9 + Math.sin(d.time * .05) * .4 - v.gr) * u * .3; v.a += (Math.max(0, d.eff) / C.spec.acc * 4.6 - v.a) * u; v.kv = 3.15 - v.a * .05 + Math.sin(d.time * 1.7) * .02;
  x.drawImage(C.base, 0, 0); x.textAlign = 'center'; x.textBaseline = 'middle';
  if (C.k === 'neo') neo(C, d, x, max); else {
    hand(x, 162, 200, 126, v.gr, 10, '#c8261e', 5); hand(x, 162, 200, 126, v.tm, 10, S.hand, 6); hand(x, 438, 200, 126, v.tc, 6, S.hand);
    x.beginPath(); x.arc(772, 210, 168, A0 + clamp(d.lim / max, 0, 1) * A1, A0 + A1); x.lineWidth = 9; x.strokeStyle = '#e0301e'; x.stroke(); hand(x, 772, 210, 180, d.k, max, S.hand2, 8);
    als(x, 1030, 186, 38, d.als, 96); hand(x, 1166, 112, 80, v.kv, 4, S.hand, 5); hand(x, 1166, 304, 80, v.a, 6, S.hand, 5); if (C.k === 'mid') box(x, 700, 340, 144, 48, 6, '#0b0d0e'); if (C.k === 'mid') fit(x, String(Math.round(d.k)), 772, 366, 130, 46, d.k > d.lim + 1 ? '#ff5a3a' : '#ffd9a0');
    const X = 1270, Q = W - 26 - X, m = X + Q / 2;
    if (C.k === 'mid') { box(x, X, 26, Q, H - 52, 12, '#07100b'); const c = '#5cf08a'; fit(x, 'Можно ' + d.lim, m, 74, Q - 20, 56, d.k > d.lim + 1 ? '#ff5a3a' : c); fit(x, d.next || 'Дальше без изменений', m, 134, Q - 20, 32, '#ffd23a'); fit(x, d.sig || 'Светофоров нет', m, 180, Q - 20, 32, c); fit(x, d.info, m, 226, Q - 20, 32, c); fit(x, d.pax, m, 272, Q - 20, 32, c); fit(x, d.clock, m, 340, Q - 20, 60, c); }
    else { clock(x, m, 116, 80, d.clock, S); const lab = C.k === 'old' ? '#f1ead4' : '#f1f4ee'; [['Двери', '#ffb020', !!d.door], ['Тормоз', '#ff7a2a', d.h < 0], ['Быстро', '#ff3524', d.k > d.lim + 1], ['Снизить', '#ffd23a', !!d.next && !/без изм/.test(d.next)]].forEach(([n, c, on], i) => { const a = X + Q * (i % 2 ? .75 : .25), b = 238 + (i > 1 ? 76 : 0); bulb(x, a, b, 16, c, on); fit(x, n, a, b + 36, Q / 2 - 12, 28, lab); }); }
  }
  C.face.userData.t.needsUpdate = true;
}
function neo(C, d, x, max) {
  const v = C.v, c1 = '#8fb3c9', w = '#eef6fb'; let X = 264;
  fit(x, d.kind, X, 48, 460, 28, c1, 0); fit(x, d.name, X, 92, 460, 48, w); fit(x, d.info, X, 142, 460, 32, '#9fe0ff');
  { const n = d.cars, cw = Math.min(64, 440 / n), a = X - n * cw / 2; for (let i = 0; i < n; i++) { box(x, a + i * cw + 3, 196, cw - 6, 46, i === 0 || i === n - 1 ? 12 : 5, '#33424d'); for (const [on, y] of [[d.door === 'L', 186], [d.door === 'R', 243]]) { x.fillStyle = on ? '#ffd23a' : '#4d6472'; for (const k of [.28, .68]) x.fillRect(a + i * cw + cw * k - 6, y, 12, 9); } } fit(x, d.door ? `Открыты двери ${d.door === 'L' ? 'слева' : 'справа'}` : 'Двери закрыты', X, 286, 460, 30, d.door ? '#ffd23a' : '#7fe0a0'); }
  fit(x, d.pax, X - 110, 350, 220, 30, w); fit(x, d.clock, X + 120, 350, 210, 48, w);
  X = 700; const cy = 214, r = 164; x.lineWidth = 24; x.strokeStyle = '#1d2b36'; x.beginPath(); x.arc(X, cy, r, A0, A0 + A1); x.stroke(); const L = A0 + clamp(d.lim / max, 0, 1) * A1; x.strokeStyle = '#7a1f18'; x.beginPath(); x.arc(X, cy, r, L, A0 + A1); x.stroke(); const over = d.k > d.lim + 1; if (d.k > .5) { x.strokeStyle = over ? '#ff4a30' : '#35b6ff'; x.beginPath(); x.arc(X, cy, r, A0, A0 + clamp(d.k / max, 0, 1) * A1); x.stroke(); }
  x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.beginPath(); x.moveTo(X + Math.cos(L) * (r - 20), cy + Math.sin(L) * (r - 20)); x.lineTo(X + Math.cos(L) * (r + 18), cy + Math.sin(L) * (r + 18)); x.stroke(); x.fillStyle = c1; x.font = `22px ${F}`; for (let i = 0; i <= max; i += 40) { const q = A0 + i / max * A1; x.fillText(i, X + Math.cos(q) * (r - 34), cy + Math.sin(q) * (r - 34)); }
  fit(x, String(Math.round(d.k)), X, cy - 6, 190, 112, over ? '#ff6a50' : w); fit(x, 'км/ч', X, cy + 62, 100, 28, c1, 0); fit(x, 'Можно ' + d.lim, X, 352, 200, 38, '#ffb46b');
  als(x, 952, 120, 32, d.als, 76); if (d.next) fit(x, d.next.replace('Дальше', 'Далее').replace(' через', ''), 925, 290, 172, 28, '#ffd23a'); if (d.sig) fit(x, d.sig.split(' через ')[1] || '', 952, 246, 120, 28, w);
  X = 1272; if (C.side.visible) return; fit(x, 'Тяга и тормоза', X, 48, 460, 28, c1, 0);
  const bar = (y, n, k, t, c) => { x.textAlign = 'left'; fit(x, n, 1052, y, 170, 30, w); x.textAlign = 'center'; box(x, 1230, y - 15, 190, 30, 6, '#1d2b36'); if (k > .02) box(x, 1230, y - 15, 190 * clamp(k, 0, 1), 30, 6, c); fit(x, t, 1465, y, 84, 30, w); };
  bar(104, 'Тяга', v.a / 4.6, Math.round(v.a / 4.6 * 100) + '%', '#35d07a'); bar(154, 'Тормоз', v.tc / 4.2, Math.round(v.tc / 4.2 * 100) + '%', '#ff7a2a'); bar(204, 'Магистраль', v.tm / 6, v.tm.toFixed(1).replace('.', ','), '#35b6ff'); bar(254, 'Резервуары', v.gr / 10, v.gr.toFixed(1).replace('.', ','), '#35b6ff'); bar(304, 'Сеть, кВ', v.kv / 4, v.kv.toFixed(1).replace('.', ','), '#b58cff');
  fit(x, d.h > 0 ? 'Ход ' + d.h : d.h === -6 ? 'Экстренное торможение' : d.h < 0 ? 'Торможение ' + -d.h : 'Выбег', X, 360, 440, 36, d.h > 0 ? '#7fe0a0' : d.h < 0 ? '#ffb46b' : w);
}
function drawKeys(C, d) {
  const on = [d.door === 'L', d.door === 'R', false, d.lights, d.salon, false, false, false], bl = d.want && Math.floor(performance.now() / 350) % 2, want = { L: 0, R: 1, C: 2, K: 4 }[d.want], s = on.join() + (bl ? want : '') + (C.press || '') + d.cargo; if (s === C.ks) return; C.ks = s; const x = C.keys.userData.c.getContext('2d'), S = C.S, w = KW / 8;
  x.fillStyle = S.edge; x.fillRect(0, 0, KW, KH); x.textAlign = 'center'; x.textBaseline = 'middle';
  KEYS.forEach(([a, n], i) => { const X = i * w + 7, dn = C.press === a ? 5 : 0, lit = bl && want === i, off = d.cargo && (i < 3 || i === 4 || i > 5); box(x, X, 12, w - 14, KH - 20, 12, '#000000'); box(x, X + 2, 9 + dn, w - 18, KH - 28, 11, lit ? '#ffd23a' : S.key); x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(X + 12, 13 + dn, w - 38, 5); box(x, X + w / 2 - 43, 24 + dn, 72, 14, 7, on[i] ? '#ffb020' : i === 5 ? '#c8261e' : 'rgba(0,0,0,.35)'); x.globalAlpha = off ? .3 : 1; fit(x, n, X + w / 2 - 7, 72 + dn, w - 30, 33, lit ? '#1c1c1c' : S.keyInk); x.globalAlpha = 1; });
  C.keys.userData.t.needsUpdate = true;
}
function drawSheet(C, d) {
  if (!C.sheet) return; const s = d.rows.map(r => r.join()).join(); if (s === C.ss) return; C.ss = s; const x = C.sheet.userData.c.getContext('2d'); x.fillStyle = '#f6f1df'; x.fillRect(0, 0, 300, 405); x.fillStyle = '#8c8f92'; x.fillRect(110, 0, 80, 20); x.textBaseline = 'middle'; x.textAlign = 'center'; fit(x, 'Расписание', 150, 46, 270, 34, '#1d1c18'); const n = Math.max(d.rows.length, 6), st = 330 / n;
  d.rows.forEach(([a, b, done], i) => { const y = 82 + i * st + st / 2 - 6; x.globalAlpha = done ? .45 : 1; x.textAlign = 'left'; fit(x, a, 14, y, 190, 27, '#1d1c18', !done); x.textAlign = 'right'; fit(x, b, 288, y, 84, 27, '#8a1f18'); x.globalAlpha = 1; x.fillStyle = '#c9c1a4'; x.fillRect(12, y + st / 2 - 2, 276, 2); }); C.sheet.userData.t.needsUpdate = true;
}
/* Каждый кадр в кабине: рукоятки, вентилятор и дворники плавно, приборы раз в 70 мс */
function update(C, d, dt, wet) {
  if (C.k === 'neo') C.L.rotation.x = damp(C.L.rotation.x, d.h * .11, 14, dt); else { C.L.rotation.y = damp(C.L.rotation.y, .9 - Math.max(0, d.h) * .42, 12, dt); C.R.rotation.y = damp(C.R.rotation.y, -.9 - Math.min(0, d.h) * .3, 12, dt); }
  if (C.fan) C.fan.rotation.z += dt * 14; C.wt = wet ? (C.wt + dt * 2.1) % (Math.PI * 2) : C.wt && C.wt + dt * 2.1 < Math.PI * 2 ? C.wt + dt * 2.1 : 0; for (const w of C.wip) w.m.rotation.z = w.rest + (1 - Math.cos(C.wt)) * .52;
  const now = performance.now(); if (now - C.last < 70) return; const q = Math.min(.3, (now - C.last) / 1000); C.last = now; draw(C, d, q); drawKeys(C, d); drawSheet(C, d);
}
/* Кнопка под указателем: ray — луч от камеры */
function hit(C, ray) { const h = ray.intersectObject(C.keys, false)[0]; return h ? KEYS[clamp(Math.floor(h.uv.x * 8), 0, 7)][0] : null; }
function press(C, a) { C.press = a; C.ks = ''; setTimeout(() => { C.press = ''; C.ks = ''; }, 160); }

/* Боковая камера: смотрит вдоль состава на платформу */
let rt = null, cam = null, n = 0;
function monitor(C, head, side, on, ren, scene) {
  if (!C.side) return; C.side.visible = on; if (!on || n++ % 3) return;
  if (!rt) { rt = new T.WebGLRenderTarget(480, 360, { type: T.HalfFloatType }); cam = new T.PerspectiveCamera(44, 480 / 360, .1, 260); } if (C.side.material.map !== rt.texture) { C.side.material.map = rt.texture; C.side.material.needsUpdate = true; }
  const s = side === 'L' ? 1 : -1, z = C.zF - C.cabLen - .2; cam.position.set(s * (C.hw + .42), C.top - .1, z).applyMatrix4(head.matrixWorld); cam.lookAt(V(s * (C.hw + .75), 1.5, z - 22).applyMatrix4(head.matrixWorld)); const sh = ren.shadowMap.autoUpdate; ren.shadowMap.autoUpdate = false; ren.setRenderTarget(rt); ren.render(scene, cam); ren.setRenderTarget(null); ren.shadowMap.autoUpdate = sh;
}
window.EL_CAB = { build, update, hit, press, monitor, kind, free(C) { if (C && C.side) C.side.material.map = null; } };
})();

}

/* ---- train.js ---- */
{
/* Конструктор поездов: вагон = борта с проёмами + крыша + лоб кабины или торец,
   дальше двери, окна, салон, тележки, оборудование. +z вперёд, −x правый борт, y от головки рельса. */
(function () {
'use strict';
const T = THREE, { Batch, tex, clamp, lerp, rng, fitText } = EL_KIT;
const DS2 = THREE.DoubleSide, V = (x, y, z) => new T.Vector3(x, y, z), Z = V(0, 0, 1);
const FONT = '"PT Sans Caption","PT Sans",Arial,sans-serif', BLACK = '#14181b', CHROME = '#c9d0d3';

/* ---------- Торцевая маска ---------- */
function makeCap(o, W, top, zEnd, dir) {
  const hw = W / 2, pw = 2.4, kz = o.kz || 1; // kz вытягивает скругление боков: у скоростных поездов нос длиннее, чем шире
  const prof = y => { const p = o.prof; if (y <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (y <= p[i][0]) return lerp(p[i - 1][1], p[i][1], (y - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return p[p.length - 1][1]; };
  const corner = x => { const a = Math.min(hw, Math.abs(x)); let d = o.bow * (a / hw) ** 2; const c = a - (hw - o.R); if (c > 0) d += (o.R - Math.sqrt(Math.max(0, o.R * o.R - c * c))) * kz; return d; };
  const roofY = x => top.y + top.crown * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / hw), pw)), 1 / pw);
  const at = (x, y) => {
    let d = prof(Math.min(y, top.y)) + corner(x);
    if (y > top.y) { const s = clamp((y - top.y) / Math.max(.001, roofY(x) - top.y), 0, 1); d += o.dome * (1 - Math.cos(s * Math.PI / 2)); }
    return V(x, y, zEnd - dir * d);
  };
  const normal = (x, y) => { const e = .02; x = clamp(x, -hw + .05, hw - .05); y = Math.min(y, top.y - e); const a = at(x + e, y).sub(at(x - e, y)), b = at(x, y + e).sub(at(x, y - e)); return a.cross(b).multiplyScalar(dir).normalize(); };
  return { o, W, hw, top, zEnd, dir, prof, corner, roofY, at, normal, edge: y => prof(y) + o.R * kz + o.bow, roofZ: x => zEnd - dir * (prof(top.y) + corner(x) + o.dome) };
}
const openCap = (W, top, zEnd, dir) => { const c = makeCap({ prof: [[0, 0], [4, 0]], R: .001, bow: 0, dome: 0 }, W, top, zEnd, dir); c.open = true; return c; };

function capMeshes(cap, skirt) {
  const { o, hw, top } = cap, xs = [0];
  for (const s of [-1, 1]) { xs.push(s * (hw - o.R) / 2, s * (hw - o.R) / 4 * 3, s * o.gw); for (let k = 0; k <= 6; k++) xs.push(s * (hw - o.R + o.R * Math.sin(k * Math.PI / 12))); }
  xs.sort((a, b) => a - b); const X = xs.filter((x, i) => !i || x - xs[i - 1] > .004);
  let ys = [skirt, top.y, o.glass[0], o.glass[1]]; for (const p of o.prof) ys.push(p[0]);
  for (let k = 1; k < 7; k++) ys.push(lerp(skirt, top.y, k / 7));
  ys = ys.filter(y => y >= skirt && y <= top.y).sort((a, b) => a - b).filter((y, i, a) => !i || y - a[i - 1] > .008);
  const rows = ys.map(y => () => y).concat([.25, .5, .75, 1].map(s => x => lerp(top.y, cap.roofY(x), s)));
  const pos = [], uv = [], H = top.y + top.crown, n = X.length;
  rows.forEach((f, j) => { for (const x of X) { const p = cap.at(x, Math.min(f(x), top.y)), s = j < ys.length ? 0 : (j - ys.length + 1) / 4; p.y = f(x); p.z -= cap.dir * o.dome * (1 - Math.cos(s * Math.PI / 2)); pos.push(p.x, p.y, p.z); uv.push(.5 + cap.dir * x / cap.W, p.y / H); } });
  const A = [], B = [];
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1, ym = j < ys.length - 1 ? (ys[j] + ys[j + 1]) / 2 : 99, xm = (X[i] + X[i + 1]) / 2;
    const L = ym > o.glass[0] && ym < o.glass[1] && Math.abs(xm) < o.gw ? [A, B] : [A]; // краска идёт сплошь, стёкла в ней вырезает маска
    for (const q of L) if (cap.dir > 0) q.push(a, b, d, a, d, c); else q.push(a, d, b, a, c, d);
  }
  const mk = idx => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  return { paint: mk(A), glass: mk(B).translate(0, 0, -.035 * cap.dir) };
}
/* Накладка по форме маски: бамперы, решётки, панели фар, LED-полосы */
function strip(cap, x0, x1, y0, y1, off = .03, n = 10) {
  const lim = cap.hw - .012; x0 = clamp(x0, -lim, lim); x1 = clamp(x1, -lim, lim);
  const m = Math.max(1, Math.round((y1 - y0) / .15)), O = [], I = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), y = lerp(y0, y1, j / m), p = cap.at(x, y), N = cap.normal(x, y); O.push(p.clone().addScaledVector(N, off)); I.push(p.addScaledVector(N, off < 0 ? -.03 : .002)); }
  const P = [], U = [], k = (i, j) => j * (n + 1) + i;
  const tri = (a, b, c, ua, ub, uc) => { const q = cap.dir > 0 ? [[a, ua], [b, ub], [c, uc]] : [[a, ua], [c, uc], [b, ub]]; for (const [p, u] of q) { P.push(p.x, p.y, p.z); U.push(cap.dir > 0 ? u[0] : 1 - u[0], u[1]); } };
  const quad = (a, b, c, d, u) => { tri(a, b, c, u[0], u[1], u[2]); tri(a, c, d, u[0], u[2], u[3]); };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) quad(O[k(i, j)], O[k(i + 1, j)], O[k(i + 1, j + 1)], O[k(i, j + 1)], [[i / n, j / m], [(i + 1) / n, j / m], [(i + 1) / n, (j + 1) / m], [i / n, (j + 1) / m]]);
  const u0 = [[0, 0], [0, 0], [0, 0], [0, 0]];
  for (let i = 0; i < n; i++) { quad(I[k(i, 0)], I[k(i + 1, 0)], O[k(i + 1, 0)], O[k(i, 0)], u0); quad(O[k(i, m)], O[k(i + 1, m)], I[k(i + 1, m)], I[k(i, m)], u0); }
  for (let j = 0; j < m; j++) { quad(I[k(0, j)], O[k(0, j)], O[k(0, j + 1)], I[k(0, j + 1)], u0); quad(O[k(n, j)], I[k(n, j)], I[k(n, j + 1)], O[k(n, j + 1)], u0); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
}
function tubeLoop(cap, r = .022) {
  const { glass: [a, b], gw } = cap.o, pts = [], n = 12;
  for (let i = 0; i <= n; i++) pts.push([lerp(-gw, gw, i / n), a]); for (let i = 1; i < 5; i++) pts.push([gw, lerp(a, b, i / 5)]);
  for (let i = 0; i <= n; i++) pts.push([lerp(gw, -gw, i / n), b]); for (let i = 1; i < 5; i++) pts.push([-gw, lerp(b, a, i / 5)]);
  return new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => cap.at(p[0], p[1]).addScaledVector(cap.normal(p[0], p[1]), .006)), true, 'catmullrom', .1), 70, r, 5, true);
}

const personBody = (() => { const b = new Batch(); b.box(.34, .52, .24, 0, .62, 0, '#ffffff'); b.box(.1, .46, .12, -.23, .64, 0, '#e8e8e8'); b.box(.1, .46, .12, .23, .64, 0, '#e8e8e8'); return b.geo(); })();
const personHead = (() => { const b = new Batch(); b.ball(.14, 0, 1.06, 0, '#e2b592', 1); b.ball(.145, 0, 1.1, -.03, '#4a3526', 1); return b.geo(); })();
personBody.userData.shared = personHead.userData.shared = true;
/* Сидящий человек: руки на коленях, бёдра вперёд, голени вниз. floor — где пол, wheel — руки на руле (водитель) */
const handGeo = wheel => { const b = new Batch(); b.ball(.14, 0, 1.06, 0, '#e2b592', 1); b.ball(.145, 0, 1.1, -.03, '#4a3526', 1); for (const s of [1, -1]) if (wheel) b.box(.075, .085, .09, s * .2, .5, .63, '#e2b592'); else b.box(.075, .06, .09, s * .15, .575, .31, '#e2b592'); return b.geo(); };
const sitGeo = (vest, wheel) => { const b = new Batch(), W = vest ? '#ff7a14' : '#ffffff', A = vest ? '#3d5266' : '#e8e8e8'; b.box(.34, .46, .22, 0, .67, -.02, W); if (vest) { for (const y of [.55, .72]) b.box(.35, .05, .23, 0, y, -.02, '#ffffff'); for (const x of [-.1, .1]) b.box(.05, .47, .23, x, .67, -.02, '#ffffff'); }
  for (const s of [1, -1]) if (wheel) { b.box(.1, .34, .12, s * .225, .72, .08, A, -.75); b.box(.085, .09, .36, s * .215, .55, .42, A, .2); } else { b.box(.1, .32, .12, s * .225, .72, .02, A, -.22); b.box(.09, .09, .27, s * .2, .59, .16, A, .12, -s * .25); } return b.geo(); };
const legGeo = (floor, open) => { const b = new Batch(); for (const s of [1, -1]) { const x = s * (open || .09), top = .555; b.box(.145, .13, .44, x, top - .065, .13, '#ffffff'); b.box(.125, top - .05 - floor, .125, x, (top - .05 + floor) / 2 + .02, .3, '#f2f2f2'); b.box(.12, .08, .19, x, floor + .04, .32, '#2a2422'); } return b.geo(); };
const TROUSERS = ['#2b3340', '#3b4a5e', '#4a4038', '#26282b', '#55585c', '#5a4a3a'];
const sitHead = handGeo(), sitBody = sitGeo(), sitLegs = legGeo(.0); for (const g of [sitHead, sitBody, sitLegs]) g.userData.shared = true;


/* ---------- Окраска: одна вертикальная развёртка на борта, двери и лоб ---------- */
function bandsOn(c, W, H, HT, g, L) {
  const Y = y => H - y / HT * H, band = (a, b, col) => { c.fillStyle = col; c.fillRect(0, Y(b), W, Y(a) - Y(b)); };
  band(0, HT, L.body); band(g.top - .03, HT, L.roof); for (const b of L.bands) band(b[0], Math.min(b[1], g.top), b[2]);
  if (L.ribbon) { band(g.belt - .12, g.winTop + .14, BLACK); if (g.belt2) band(g.belt2 - .1, g.winTop2 + .1, BLACK); }
  return { Y, band };
}
const sideTex = (g, L, HT) => tex(64, 1024, (c, W, H) => { const { Y } = bandsOn(c, W, H, HT, g, L); const gr = c.createLinearGradient(0, Y(g.skirt + .5), 0, Y(g.skirt)); gr.addColorStop(0, 'rgba(40,34,26,0)'); gr.addColorStop(1, 'rgba(40,34,26,.35)'); c.fillStyle = gr; c.fillRect(0, Y(g.skirt + .5), W, H); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, Y(g.top - .03), W, 3); c.fillStyle = '#d8d1bb'; c.fillRect(0, H - 14, W, 14); });
const FACES = window.EL_FACE.EL_FACE;
const frontTex = (g, L, HT) => tex(1024, 1024, (c, W, H) => { bandsOn(c, W, H, HT, g, L); const q = window.EL_FACE.pen(c, W, H, g), F = FACES[g.face]; F.paint(q, g, L); for (const p of F.panes) q.line(p, '#15181a', .075, F.r); const y = v => H - v / HT * H, gr = c.createLinearGradient(0, y(1.35), 0, y(g.skirt)); gr.addColorStop(0, 'rgba(40,34,26,0)'); gr.addColorStop(1, 'rgba(40,34,26,.28)'); c.fillStyle = gr; c.fillRect(0, y(1.35), W, H); });
const paneMask = (g, HT) => tex(1024, 1024, (c, W, H) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); const q = window.EL_FACE.pen(c, W, H, g), F = FACES[g.face]; for (const p of F.panes) q.poly(p, '#000000', F.r); });

/* ---------- Вагон ---------- */
function buildCar(spec, L, M, o) { // o: head, motor, lite, seed
  const g = spec.g, zF = g.len / 2, zR = -zF, hw = g.w / 2, HT = g.top + g.crown, top = { y: g.top, crown: g.crown }, group = new T.Group(), parts = {}, B = n => parts[n] || (parts[n] = new Batch());
  const F = o.head ? makeCap(g.front, g.w, top, zF, 1) : openCap(g.w, top, zF, 1), R = openCap(g.w, top, zR, -1), doorsZ = o.head ? g.headDoors : g.doors, doorTop = g.doorTop || Math.min(3.2, g.top - .12);
  const add = (geo, mat, cast = true, order) => { const m = new T.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; if (order) m.renderOrder = order; group.add(m); return m; };
  const api = { group, spec, doors: { L: [], R: [] }, doorsZ, zF, zR };
  const uvSide = (geo, side) => { const P = geo.attributes.position, U = []; for (let i = 0; i < P.count; i++) U.push(.5, side && geo.attributes.normal.getX(i) * side < -.5 ? .005 : P.getY(i) / HT); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return geo; };
  const rect = (z0, y0, z1, y1, r, C = T.Path) => { const p = new C(); p.moveTo(z0 + r, y0); p.lineTo(z1 - r, y0); p.quadraticCurveTo(z1, y0, z1, y0 + r); p.lineTo(z1, y1 - r); p.quadraticCurveTo(z1, y1, z1 - r, y1); p.lineTo(z0 + r, y1); p.quadraticCurveTo(z0, y1, z0, y1 - r); p.lineTo(z0, y0 + r); p.quadraticCurveTo(z0, y0, z0 + r, y0); return p; };
  const toWall = (geo, x) => geo.rotateY(-Math.PI / 2).translate(x, 0, 0);
  // окна между дверями; кабинное окно отдельно
  const [ww, gap, r] = g.win, cabEnd = o.head ? zF - g.cab : zF, wins = [], solid = [[zR, zR + .45]].concat(doorsZ.map(z => [z - g.dw / 2 - .18, z + g.dw / 2 + .18])).concat([[cabEnd - .25, zF]]).sort((a, b) => a[0] - b[0]);
  if (!g.nowin) for (let i = 0; i < solid.length - 1; i++) { const p = solid[i][1], q = solid[i + 1][0], l = q - p; if (l < .5) continue; const n = Math.max(1, Math.round((l + gap) / (ww + gap))), w = (l - (n - 1) * gap) / n; for (let k = 0; k < n; k++) wins.push([p + k * (w + gap), p + k * (w + gap) + w]); }
  if (o.head) { const e = Math.min(cabEnd + 2.1, zF - Math.max(F.edge(g.belt + .1), F.edge(g.winTop)) - .12), s = Math.max(cabEnd + (g.front.kz ? .3 : .75), e - 1.3); if (e - s > .35) wins.push([s, e, true]); }
  const wins2 = []; if (g.belt2) { const a = zR + .5, b = cabEnd - .3, n = Math.round((b - a + gap) / (ww + gap)), w = (b - a - (n - 1) * gap) / n; for (let k = 0; k < n; k++) wins2.push([a + k * (w + gap), a + k * (w + gap) + w]); }
  const interior = !o.lite, arts = {}, artMat = s => { if (!L.art) return 'side'; const key = 'art' + (s > 0 ? 'L' : 'R') + (o.head ? 'h' : 'm') + (o.dog ? 'd' : ''); if (!M[key]) { M[key] = M.side.clone(); M[key].map = EL_ART.side(g, L, HT, { side: s, head: o.head, dog: o.dog, doorsZ, zF, zR, cabEnd, doorTop }, bandsOn); } return key; };
  const uvArt = (geo, side) => { if (!L.art) return uvSide(geo, side); const P = geo.attributes.position, U = []; for (let i = 0; i < P.count; i++) { const z = P.getZ(i); U.push(side > 0 ? (zF - z) / g.len : (z - zR) / g.len, geo.attributes.normal.getX(i) * side < -.5 ? .005 : P.getY(i) / HT); } geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return geo; };
  for (const side of [1, -1]) {
    const sh = new T.Shape(); sh.moveTo(zR, g.skirt); for (const z of doorsZ.slice().sort((a, b) => a - b)) { sh.lineTo(z - g.dw / 2, g.skirt); sh.lineTo(z - g.dw / 2, doorTop); sh.lineTo(z + g.dw / 2, doorTop); sh.lineTo(z + g.dw / 2, g.skirt); }
    const nk = g.front.kz ? 40 : 8; for (let k = 0; k <= nk; k++) { const y = lerp(g.skirt, g.top, k / nk); sh.lineTo(zF - (F.open ? 0 : F.edge(y)), y); } sh.lineTo(zR, g.top);
    for (const w of wins) sh.holes.push(rect(w[0], g.belt, w[1], g.winTop, r)); for (const w of wins2) { sh.holes.push(rect(w[0], g.belt2, w[1], g.winTop2, r)); B('glass').add(toWall(new T.ShapeGeometry(rect(w[0], g.belt2, w[1], g.winTop2, r, T.Shape), 3), side * (hw - .035)), '#ffffff'); }
    B(artMat(side)).add(uvArt(toWall(new T.ExtrudeGeometry(sh, { depth: .07, bevelEnabled: false, curveSegments: 3 }), side > 0 ? hw : -hw + .07), side), '#ffffff');
    for (const w of wins) { B('glass').add(toWall(new T.ShapeGeometry(rect(w[0], g.belt, w[1], g.winTop, r, T.Shape), 3), side * (hw - .035)), '#ffffff'); if (!g.slide && !w[2]) B('trim').box(.03, .035, w[1] - w[0], side * (hw - .03), g.winTop - .28, (w[0] + w[1]) / 2, '#6b7174'); }
    // гофра старых вагонов и подоконный молдинг
    if (!g.slide) for (const y of [1.18, 1.34, 1.5]) { let p = zR + .1; for (const z of doorsZ.slice().sort((a, b) => a - b).concat([zF])) { const q = z === zF ? zF - (F.open ? .1 : F.edge(y) + .1) : z - g.dw / 2 - .05; if (q > p) B(artMat(side)).add(uvArt(new T.BoxGeometry(.022, .035, q - p).translate(side * (hw + .008), y, (p + q) / 2), side), '#ffffff'); p = z + g.dw / 2 + .05; } }
    if (o.head) { const z = cabEnd + .38; for (const q of [-.3, .3]) B('trim').box(.015, 2.0, .02, side * (hw + .005), 2.25, z + q, '#22282b'); B('chrome').box(.03, .5, .03, side * (hw + .05), 1.9, z + .42, CHROME); }
    if (o.dog && (L.art === 'reks' || L.art === 'reksRed')) { const key = 'hound' + side; if (!M[key]) M[key] = new T.MeshLambertMaterial({ map: EL_ART.dogTex(L, side), transparent: true, alphaTest: .3, side: DS2 }); const z = Math.min(...doorsZ) + g.dw / 2 + 2.45, m = new T.Mesh(new T.PlaneGeometry(4.3, 2.15).rotateY(side * Math.PI / 2).translate(side * (hw + .028), g.skirt + 1.32, z), M[key]); m.renderOrder = 3; group.add(m); }
    if (L.art === 'aero') { const key = 'star' + side; if (!M[key]) M[key] = new T.MeshLambertMaterial({ map: EL_ART.starTex(L), transparent: true, alphaTest: .3, side: DS2 }); const z = Math.max(...doorsZ) - g.dw / 2 - 2.3, m = new T.Mesh(new T.PlaneGeometry(2.9, 2.9).rotateY(side * Math.PI / 2).translate(side * (hw + .028), 2.36, z), M[key]); m.renderOrder = 3; group.add(m); }
    // двери: створки каждой стороны едут вместе, поэтому на сторону две сетки
    if (g.nowin) { for (let z = zR + 1.4; z < cabEnd - .8; z += 1.9) { B('trim').box(.04, .62, 1.5, side * (hw + .015), 3.0, z, '#39413f'); for (let k = 0; k < 5; k++) B('trim').box(.05, .04, 1.46, side * (hw + .03), 2.76 + k * .12, z, '#7d8683'); } B('trim').box(.05, .05, zF - zR - 1.2, side * (hw + .05), 1.62, -.2, '#c9ced0'); }
    for (const u of doorsZ.length ? [1, -1] : []) { const d = new Batch(), gl = new Batch(), O = g.oneLeaf, Zs = O ? doorsZ.filter(z => z > 0 === u < 0) : doorsZ; if (!Zs.length) continue; const hole = (a, b, C) => O ? rect(a + .2, 1.78, b - .2, doorTop - .24, (b - a - .4) * .48, C) : rect(a + .1, g.slide ? 1.6 : g.belt + .05, b - .1, doorTop - .18, .07, C); for (const z of Zs) { const a = O || u < 0 ? z - g.dw / 2 + .01 : z + .008, b = O || u > 0 ? z + g.dw / 2 - .01 : z - .008, y0 = O ? g.skirt + .03 : g.floor - .1, sp = rect(a, y0, b, doorTop - .02, O ? .08 : .02, T.Shape); sp.holes.push(hole(a, b)); d.add(uvArt(toWall(new T.ExtrudeGeometry(sp, { depth: .035, bevelEnabled: false, curveSegments: O ? 8 : 2 }), side * (hw - .055) + .0175), side), L.art ? '#f2f2f2' : g.slide ? '#9fb4c4' : '#e4e4e4'); gl.add(toWall(new T.ShapeGeometry(hole(a, b, T.Shape), O ? 8 : 2), side * (hw - .055)), '#ffffff'); }
      const grp = new T.Group(), m = d.mesh(M[artMat(side)], false, true), m2 = gl.mesh(M.glass); m2.renderOrder = 2; grp.add(m, m2); group.add(grp); api.doors[side > 0 ? 'L' : 'R'].push(t => { const plug = g.slide ? clamp(t / .2, 0, 1) * .1 : 0, k = g.slide ? clamp((t - .15) / .85, 0, 1) : t; grp.position.set(side * plug, 0, u * k * k * (3 - 2 * k) * (O ? g.dw - .02 : g.dw / 2 - .05)); }); }
    for (const z of doorsZ) { B('trim').box(.12, .05, g.dw, side * (hw - .02), g.floor - .12, z, '#3b4043'); B('trim').box(.16, .03, g.dw, side * (hw - .04), g.skirt + .06, z, '#50565a'); }
  }
  // крыша
  { const n = 14, pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) { const x = -Math.cos(Math.PI * i / n) * hw, y = i === 0 || i === n ? g.top : F.roofY(x); for (const c of [R, F]) { pos.push(x, y, c.open ? c.zEnd : c.roofZ(x)); uv.push(.5, .999); } } for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); add(geo, M.roof); }
  // торцы и переход
  for (const [z, q] of o.head ? [[zR, -1]] : [[zR, -1], [zF, 1]]) { const sh = new T.Shape(); sh.moveTo(-hw, g.skirt); sh.lineTo(hw, g.skirt); sh.lineTo(hw, g.top); for (let i = 1; i < 12; i++) { const x = Math.cos(Math.PI * i / 12) * hw; sh.lineTo(x, F.roofY(x)); } sh.lineTo(-hw, g.top); B('side').add(uvSide(new T.ShapeGeometry(sh).translate(0, 0, z)), '#d8d8d8'); B('trim').box(1.35, 2.3, .34, 0, 2.35, z + q * .14, '#26292b'); B('trim').box(.3, .3, .5, 0, 1.02, z + q * .2, '#2a2d2f'); }
  // лоб
  if (o.head) {
    const cm = capMeshes(F, g.skirt); add(cm.paint, M.front); if (interior) add(cm.paint.clone(), M.lining, false); add(cm.glass, M.wind, false, 2); 
    const put = (m, c, geo) => B(m).add(geo, c), poly = (pts, off) => { const geo = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))), { depth: 1, bevelEnabled: false }), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), p = F.at(x, y).addScaledVector(F.normal(x, y), P.getZ(i) > .5 ? off + .02 : .002); P.setXYZ(i, p.x, p.y, p.z); } geo.computeVertexNormals(); return geo; };
    const a = { L, front: L.front, logo: (x0, x1, y0, y1, bg = L.front) => group.add(new T.Mesh(strip(F, x0, x1, y0, y1, .03, 8), new T.MeshLambertMaterial({ map: tex(512, Math.round(512 * (y1 - y0) / (x1 - x0)), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); if (L.logo === 'РЖД') EL_ART.rzdLogo(c, W / 2, H * .46, H * .74, 1, '#ffffff'); else { c.fillStyle = L.logoCol || '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; const two = L.logo === 'РЭКС'; fitText(c, L.logo, W / 2, two ? H * .36 : H / 2, W * .94, two ? H * .7 : H * .8, `bold $px ${FONT}`); if (two) fitText(c, 'регион-экспресс', W / 2, H * .84, W * .9, H * .28, `$px ${FONT}`); } }) }))), poly: (m, c, pts, off) => put(m, c, poly(pts, off)),
      blob: (x, y, rx, ry, rz, c) => { const p = F.at(x, y); put('trim', c, new T.SphereGeometry(1, 14, 9).scale(rx, ry, rz).rotateY(Math.atan2(F.normal(x, y).x, F.normal(x, y).z) * .8).translate(p.x * .97, p.y, p.z)); },
      rod: (p, q, w, c) => { const a = F.at(p[0], p[1]).add(V(0, 0, p[2])), b = F.at(q[0], q[1]).add(V(0, 0, q[2])), d = b.clone().sub(a); put('trim', c, new T.BoxGeometry(w, d.length(), w).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)); },
      // решётка: сверху вниз сужается и выдаётся вперёд
      grille: (y0, y1, w1, w0, z1, z0, nh, nv, c) => { const z = zF - .1, bar = (a, b, w) => { const d = b.clone().sub(a); put('trim', c, new T.BoxGeometry(w, d.length(), .06).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)); }; for (let i = 0; i < nh; i++) { const t = i / (nh - 1); B('trim').box(lerp(w0, w1, t), .07, .08, 0, lerp(y0, y1, t), z + lerp(z0, z1, t), c); } for (let i = 0; i < nv; i++) { const t = i / (nv - 1) - .5; bar(V(t * (w0 - .05), y0, z + z0), V(t * (w1 - .05), y1, z + z1), .06); } },
      s: (m, c, x0, x1, y0, y1, off, n) => put(m, c, strip(F, x0, x1, y0, y1, off, n)), p: (m, c, x0, x1, y0, y1, off) => { put(m, c, strip(F, x0, x1, y0, y1, off, 3)); put(m, c, strip(F, -x1, -x0, y0, y1, off, 3)); }, sym: (m, c, pts, off) => { put(m, c, poly(pts, off)); put(m, c, poly(pts.map(p => [-p[0], p[1]]).reverse(), off)); },
      one: (m, c, x, y, rx, ry, off, h = .05) => { const yy = Math.min(y, g.top - .03), n = y > g.top ? V(0, .12, 1).normalize() : F.normal(x, yy), p = F.at(x, y).addScaledVector(n, off); put(m, c, new T.CylinderGeometry(1, 1, h, 18).rotateX(Math.PI / 2).scale(rx, ry, 1).applyQuaternion(new T.Quaternion().setFromUnitVectors(Z, n)).translate(p.x, p.y, p.z)); },
      disc: (m, c, x, y, rx, ry, off, h) => { a.one(m, c, x, y, rx, ry, off, h); a.one(m, c, -x, y, rx, ry, off, h); },
      text: (str, x0, x1, y0, y1, col, bg, off) => group.add(new T.Mesh(strip(F, x0, x1, y0, y1, off, 8), new T.MeshLambertMaterial({ map: tex(512, Math.round(512 * (y1 - y0) / (x1 - x0)), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, str, W / 2, H / 2 + 3, W * .94, H * .92, `bold $px ${FONT}`); }) }))) };
    const FC = FACES[g.face]; FC.draw(a, g, L); FC.plow(a, L);
    // путеочиститель, автосцепка, буфера
    if (FC.coupler !== false) { B('trim').box(.36, .36, .7, 0, 1.02, zF + .05, '#2a2d2f'); B('trim').box(.5, .26, .16, .06, 1.02, zF + .38, '#34383a'); }
    // маршрутное табло
    const by = g.plate; if (interior) { const bm = new T.Mesh(strip(F, by[0], by[1], by[2], by[3], .015, 6), M.board); group.add(bm); }
    if (interior) cabin(spec, g, F, M, B, group, api, zF, cabEnd);
  }
  // пол, рама, тележки, подвагонное оборудование
  const zf = o.head ? zF - F.edge(1.4) * .7 : zF; B('inner').box(g.w - .16, .08, zf - zR, 0, g.floor - .04, (zf + zR) / 2, '#6c6a62'); B('trim').box(g.w - .4, .22, g.len - 1.2, 0, g.skirt + .05, -.2, '#24282a');
  for (const q of [1, -1]) { const zb = q * g.len * .345; B('trim').box(2.3, .28, 3.5, 0, .72, zb, '#2b2f31'); for (const s of [1, -1]) { B('trim').box(.16, .3, 3.3, s * 1.08, .6, zb, '#343a3d'); B('trim').cyl(.13, .13, .4, s * 1.1, .72, zb, '#4a5054', 8); for (const a of [-1.25, 1.25]) { B('trim').cyl(.47, .47, .13, s * .76, .47, zb + a, '#50575b', 16, 0, 0, Math.PI / 2); B('trim').box(.2, .26, .3, s * 1.12, .5, zb + a, '#2a2e30'); } } for (const a of [-1.25, 1.25]) B('trim').cyl(.08, .08, 1.5, 0, .47, zb + a, '#3a3f42', 6, 0, 0, Math.PI / 2); }
  { const rr = rng(o.seed || 3); for (let z = -3.2; z < 3.4; z += 1.3) for (const s of [1, -1]) B('trim').box(.8, .42 + rr() * .2, 1.0, s * .95, .72, z, ['#2f3436', '#3a4043', '#262a2c'][Math.floor(rr() * 3)]); }
  // крышевое
  const ry = HT; for (let z = zR + 1.4; z < (o.head ? cabEnd - .5 : zF - 1); z += 2.6) { if (o.motor && z > zF - (o.head ? g.cab + 5 : 5)) break; B('trim').box(g.slide ? 1.9 : .5, g.slide ? .3 : .26, g.slide ? 2.2 : .5, 0, ry + (g.slide ? .02 : .06), z, g.slide ? '#b9c2c7' : L.roof); }
  if (o.motor) { const z = zF - (o.head ? g.cab + 2.2 : 2.6), t = B('trim'), rod = (x0, y0, z0, x1, y1, z1, w = .04, c = '#b4492f') => { const a = V(x0, y0, z0), b = V(x1, y1, z1), d = b.clone().sub(a); t.add(new T.BoxGeometry(w, d.length(), w).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), c); };
    for (const x of [-.6, .6]) for (const q of [-.8, .8]) t.cyl(.06, .08, .3, x, ry + .05, z + q, '#8a5a3a', 8); t.box(1.5, .06, 1.9, 0, ry + .2, z, '#4a5054'); const yt = 5.72, ym = (ry + yt) / 2 + .1; if (g.panto === 'big') for (const q of [1, -1]) { for (const x of [-.55, .55]) { rod(x, ry + .22, z + q * .4, x * .95, ym, z + q * 1.15); rod(x * .95, ym, z + q * 1.15, x * .6, yt, z + q * .12); } rod(-.52, ym, z + q * 1.15, .52, ym, z + q * 1.15); } else { rod(0, ry + .22, z - .7, 0, ym, z + .75, .08); for (const x of [-.1, .1]) rod(x, ym, z + .75, x * 4, yt, z - .1); } t.box(1.7, .05, .3, 0, yt, z, '#2a2d2f'); }
  // салон
  const seats = []; if (interior) { const b = B('inner'); const zc = o.head ? zF - F.edge(g.top) - .06 : zF; b.box(g.w - .16, .04, zc - zR - .1, 0, g.top + .02, (zc + zR) / 2, '#e4e0d4'); // потолок кончается там, где лоб кабины уходит назад B('glow').box(.22, .03, (o.head ? cabEnd : zF) - zR - 1.6, 0, g.top - .02, ((o.head ? cabEnd : zF) + zR) / 2, '#ffffff');
    if (g.belt2) b.box(g.w - .16, .1, cabEnd - zR - .2, 0, g.deck - .05, (cabEnd + zR) / 2, '#b9b4a8');
    const dz = doorsZ.slice().sort((a, b) => a - b); if (!g.slide) for (const z of dz) for (const q of [-1, 1]) { const w = z + q * (g.dw / 2 + .1); if (w > zR + .4 && w < cabEnd - .1) for (const s of [1, -1]) b.box(g.w / 2 - .5, g.top - g.floor, .04, s * (g.w / 4 + .2), (g.top + g.floor) / 2, w, '#d8cfb8'); }
    const sx = Math.min(1, (g.w / 2 - .1) / 1.66); const lim = g.nowin ? -99 : o.head ? cabEnd - .5 : zF - .5; for (let z = zR + .8; z < lim; z += 1.62) { if (dz.some(d => Math.abs(d - z) < g.dw / 2 + (g.slide ? .9 : 1.0))) continue; for (const s of [1, -1]) for (const q of [-.42, .42]) { b.box(1.05 * sx, .09, .42, s * 1.12 * sx, g.floor + .44, z + q, g.seat); b.box(1.05 * sx, .62, .07, s * 1.12 * sx, g.floor + .78, z + q + Math.sign(q) * .24, g.seat); b.box(.9 * sx, .4, .06, s * 1.12 * sx, g.floor + .2, z + q, '#4a4e50'); for (const x of [.9, 1.36]) seats.push([s * x * sx, g.floor + .02, z + q, q > 0 ? Math.PI : 0]); } if (g.slide) for (const x of [-.5, .5]) B('trim').cyl(.02, .02, g.top - g.floor, x, (g.top + g.floor) / 2, z + .8, '#e9b61c', 6); }
    if (g.belt2) for (let z = zR + .8; z < lim; z += 1.62) for (const s of [1, -1]) for (const q of [-.42, .42]) { b.box(1.05 * sx, .09, .42, s * 1.12 * sx, g.deck + .29, z + q, g.seat); b.box(1.05 * sx, .55, .07, s * 1.12 * sx, g.deck + .59, z + q + Math.sign(q) * .24, g.seat); for (const x of [.9, 1.36]) seats.push([s * x * sx, g.deck - .09, z + q, q > 0 ? Math.PI : 0]); }
    const rr = rng(17 + (o.seed || 0)); for (let i = seats.length - 1; i > 0; i--) { const j = Math.floor(rr() * (i + 1)); [seats[i], seats[j]] = [seats[j], seats[i]]; }
    if (seats.length) { const ib = new T.InstancedMesh(sitBody, M.people, seats.length), il = new T.InstancedMesh(sitLegs, M.people, seats.length), ih = new T.InstancedMesh(sitHead, M.people, seats.length), m = new T.Matrix4(), cl = COAT[spec.era]; seats.forEach((s, i) => { m.makeRotationY(s[3]).setPosition(s[0], s[1], s[2]); ib.setMatrixAt(i, m); ih.setMatrixAt(i, m); il.setMatrixAt(i, m); il.setColorAt(i, new T.Color(TROUSERS[(i * 5 + 1) % 6])); ib.setColorAt(i, new T.Color(cl[Math.floor(rr() * cl.length)])); }); ib.count = ih.count = il.count = 0; ib.frustumCulled = ih.frustumCulled = il.frustumCulled = false; group.add(ib, ih, il); api.seated = [ib, ih, il]; api.setLoad = k => { ib.count = ih.count = il.count = Math.round(seats.length * clamp(k, 0, 1)); }; } }
  for (const n in parts) if (!parts[n].empty) { const m = parts[n].mesh(M[n], n === 'side' || n === 'trim' || n.startsWith('art'), true); if (n === 'glass') m.renderOrder = 2; group.add(m); }
  return api;
}
const COAT = { e57: ['#5a4636', '#7a3b2e', '#39485a', '#b7a27a', '#6e6a4a'], e75: ['#e8dcc0', '#c4513a', '#3f6fa3', '#7fa36b', '#d99a3a', '#f0ede4'], e94: ['#7a2a7a', '#1f7a74', '#c23a4a', '#2c2f3a', '#d8c23a', '#3a4a8a'], e08: ['#2a2d33', '#8a2a32', '#4a5a72', '#d8d8da', '#6a5a4a'], e24: ['#e8e6e0', '#22252b', '#3e6a5e', '#c96f4a', '#7b86a8'] };

/* ---------- Кабина ---------- */
function cabin(spec, g, F, M, B, group, api, zF, cabEnd) {
  const { px, back } = EL_CAB.build(spec, g, F, M, B, group, api, zF, cabEnd, strip);
  const drv = new T.Group(); drv.add(new T.Mesh(sitBody, new T.MeshLambertMaterial({ color: '#2b3a55' })), new T.Mesh(sitHead, M.people), new T.Mesh(sitLegs, new T.MeshLambertMaterial({ vertexColors: true, color: '#26303d' }))); drv.position.set(px, g.floor + .25, back - .6); group.add(drv); api.driver = drv;
}

/* ---------- Поезд ---------- */
function build(id, livery, opt = {}) {
  const spec = EL_CFG.TRAINS[id] || EL_CFG.LOCOS[id]; if (spec.tow && !opt.slave) return towed(spec, livery, opt); const L = livery && typeof livery === 'object' ? livery : EL_CFG.LIVERIES[spec.liveries.includes(livery) ? livery : spec.liveries[0]], g = spec.g, HT = g.top + g.crown, DS = T.DoubleSide, vc = o => new T.MeshPhongMaterial(Object.assign({ vertexColors: true, specular: 0x222222, shininess: 30, side: DS }, o));
  const mask = paneMask(g, HT);
  const M = { side: vc({ map: sideTex(g, L, HT), specular: 0x333333, shininess: 50 }), lining: new T.MeshLambertMaterial({ alphaMap: mask, alphaTest: .5, color: g.slide ? '#8d979e' : '#c3c8b2', side: T.BackSide }), front: new T.MeshPhongMaterial({ alphaMap: mask, alphaTest: .5, map: frontTex(g, L, HT), side: opt.lite ? DS : T.FrontSide, specular: 0x333333, shininess: 50 }), roof: new T.MeshPhongMaterial({ color: L.roof, side: DS, shininess: 15 }), trim: vc({}), inner: new T.MeshLambertMaterial({ vertexColors: true, side: DS }), cab: new T.MeshLambertMaterial({ vertexColors: true, side: DS }), chrome: vc({ specular: 0xffffff, shininess: 90, emissive: 0x24272a }), glow: new T.MeshBasicMaterial({ color: '#fff3d6' }),
    glass: new T.MeshPhongMaterial({ color: '#20323a', transparent: true, opacity: .45, specular: 0xbfd6e0, shininess: 90, side: DS, depthWrite: false }), wind: new T.MeshPhongMaterial({ color: '#1c2b33', transparent: true, opacity: .6, specular: 0xd6e8f0, shininess: 100, side: DS, depthWrite: false }),
    lamp: new T.MeshPhongMaterial({ color: '#dfe6ea', emissive: '#fff2cf', emissiveIntensity: .1, side: DS }), tail: new T.MeshPhongMaterial({ color: '#8a1616', emissive: '#ff1a1a', emissiveIntensity: .05, side: DS }), people: new T.MeshLambertMaterial({ vertexColors: true }), board: new T.MeshBasicMaterial({ color: '#ffffff' }) };
  const MB = Object.assign({}, M, { lamp: M.lamp.clone(), tail: M.tail.clone() }), n = opt.cars || spec.cars, root = new T.Group(), cars = [], pitch = g.len + .62, slave = opt.slave;
  for (let i = 0; i < n; i++) { const head = !slave && (i === 0 || i === n - 1), c = buildCar(spec, L, i === n - 1 && n > 1 ? MB : M, { head, motor: slave ? false : n === 1 || (n < 4 ? i === 1 : !head && i % 2 === 1), lite: opt.lite, seed: i + 1, dog: i % 2 === 1 }); c.flip = !slave && i === n - 1 && n > 1; c.len = g.len; c.off = g.len / 2 + i * pitch; root.add(c.group); cars.push(c); }
  if (opt.lite) { M.glass.opacity = .8; }
  const api = { id, spec, L, root, cars, M, MB, pitch, len: n * g.len + (n - 1) * .62, head: cars[0], eye: cars[0].eye,
    doorOffsets: cars.flatMap((c, i) => c.doorsZ.map(z => g.len / 2 + i * pitch - (c.flip ? -z : z))), // расстояния дверей от носа
    setDoors(side, t) { for (const c of cars) for (const f of c.doors[c.flip ? (side === 'L' ? 'R' : 'L') : side]) f(t); },
    setLights(on) { M.lamp.emissiveIntensity = on ? 1.8 : .1; MB.tail.emissiveIntensity = 1.4; }, setLoad(k) { for (const c of cars) c.setLoad && c.setLoad(k); },
    /* Свет в салоне: лампы, тёплые стены и окна, которые видно снаружи в темноте */
    setSalon(on, dark) { api.salon = on; const k = on ? (dark ? .62 : .1) : 0; M.glow.color.set(on ? '#fff3d6' : '#8d8a80'); M.inner.emissive.set('#e8cf9e'); M.inner.emissiveIntensity = k * .55; M.people.emissive.set('#a98e66'); M.people.emissiveIntensity = k * .5; M.glass.color.set(on && dark ? '#ffdf9c' : '#20323a'); M.glass.emissive.set('#ffcf7a'); M.glass.emissiveIntensity = on && dark ? (opt.lite ? .95 : .4) : 0; M.glass.opacity = opt.lite ? .9 : on && dark ? .3 : .45; },
    setCabin(v) { M.wind.opacity = v ? .05 : .6; M.lining.emissive.set('#8c979d'); M.lining.emissiveIntensity = v ? .3 : 0; M.cab.emissive.set('#39424a'); M.cab.emissiveIntensity = v ? .35 : 0; if (cars[0].driver) cars[0].driver.visible = !v; }, setGlass(o) { M.glass.opacity = o; },
    setBoard(t) { if (api._b === t) return; api._b = t; if (M.board.map) M.board.map.dispose(); M.board.map = tex(768, 128, (c, W, H) => { if (spec.g.led || spec.era === 'e08') EL_KIT.led(c, W, H, t, spec.g.led ? '#eaf6ff' : '#ffa51f'); else { c.fillStyle = '#f3efe2'; c.fillRect(0, 0, W, H); c.fillStyle = '#1c1c1c'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, t, W / 2, H / 2 + 5, W * .94, 92, 'bold $px "PT Sans Narrow","Arial Narrow",Arial'); } }); M.board.needsUpdate = true; },
    dispose() { for (const c of cars) EL_CAB.free(c.cab); EL_KIT.dispose(root); } };
  api.setBoard('В депо'); api.setLights(false); api.setSalon(true, false); return api;
}
/* Локомотив и вагоны, которые он ведёт: «Стриж» */
function towed(spec, livery, opt) {
  const a = build(spec.tow, null, { lite: opt.lite, cars: 1 }), b = build(spec.id, livery, { lite: opt.lite, cars: opt.cars === 3 ? 4 : opt.cars || spec.cars, slave: true }), at = a.len + .7, both = f => (...q) => { a[f](...q); b[f](...q); };
  for (const c of b.cars) { c.off += at; a.root.add(c.group); } { const e = b.cars[b.cars.length - 1], q = new Batch(), z = -spec.g.len / 2 - .04; for (const x of [-1.05, 1.05]) q.box(.24, .16, .06, x, 2.8, z, '#ffffff'); b.MB.tail.emissiveIntensity = 1.4; e.group.add(new T.Mesh(q.geo(), b.MB.tail)); }
  return Object.assign({}, a, { id: spec.id, spec: Object.assign({}, spec, { g: Object.assign({}, a.spec.g, { len: a.spec.g.len }) }), L: b.L, cars: a.cars.concat(b.cars), len: at + b.len, doorOffsets: b.doorOffsets.map(d => d + at), salon: true, setDoors: both('setDoors'), setLights: both('setLights'), setLoad: both('setLoad'), setGlass: both('setGlass'), setBoard: both('setBoard'),
    setSalon(on, dark) { this.salon = on; a.setSalon(on, dark); b.setSalon(on, dark); }, dispose() { EL_KIT.dispose(a.root); EL_KIT.dispose(b.root); } });
}
window.EL_TRAIN = { build, personBody, personHead, COAT };
})();

}

/* ---- stock.js ---- */
{
/* Грузовые и пассажирские составы: вагоны собираются из простых деталей, один вагон — одна сетка. */
(function () {
'use strict';
const T = THREE, { Batch, rng } = EL_KIT, W = 3.1, cache = {};
/* Тележка: рама и четыре колеса */
function bogie(b, z) { b.box(2.2, .26, 2.7, 0, .72, z, '#2b2f31'); for (const s of [1, -1]) { b.box(.16, .3, 2.6, s * 1.06, .62, z, '#33383b'); for (const a of [-.92, .92]) b.cyl(.47, .47, .13, s * .76, .47, z + a, '#50575b', 14, 0, 0, Math.PI / 2); } }
function base(b, len, frame = '#33383b') { bogie(b, len * .33); bogie(b, -len * .33); b.box(.5, .3, len - .3, 0, 1.0, 0, frame); for (const q of [1, -1]) { b.box(2.7, .28, .22, 0, 1.08, q * (len / 2 - .15), frame); b.box(.3, .3, .8, 0, 1.03, q * (len / 2 + .1), '#26292b'); } }
const ladder = (b, x, z, y0, y1) => { for (const q of [-.2, .2]) b.box(.04, y1 - y0, .04, x, (y0 + y1) / 2, z + q, '#c9ced0'); for (let y = y0 + .15; y < y1; y += .32) b.box(.04, .04, .4, x, y, z, '#c9ced0'); };
const KINDS = {
  gondola: { len: 13.9, mass: 86, cols: ['#7a3b30', '#5f6b62', '#6b4a3a'], make(b, c, r) { const L = 13.2; base(b, 13.9); b.box(W, .12, L, 0, 1.25, 0, c); for (const s of [1, -1]) { b.box(.08, 2.0, L, s * W / 2, 2.25, 0, c); for (let z = -L / 2; z <= L / 2 + .1; z += L / 8) b.box(.14, 2.0, .16, s * (W / 2 + .06), 2.25, z, '#4a2b25'); b.box(.2, .16, L, s * (W / 2 + .03), 3.28, 0, c); b.box(W, 2.0, .1, 0, 2.25, s * L / 2, c); } const k = ['#2a2a2c', '#9a9486', '#b59a68'][Math.floor(r() * 3)]; b.box(W - .1, 1.6, L - .1, 0, 2.15, 0, k); for (let i = 0; i < 5; i++) b.at(new T.ConeGeometry(1.5, .75, 7), k, 0, 3.25, -5 + i * 2.5, 0, r() * 3, 0, [1, 1, 1.15]); } },
  tank: { len: 12, mass: 80, cols: ['#2f3336', '#c9cdd0', '#7a4a2c'], make(b, c) { base(b, 12); b.cyl(1.5, 1.5, 10.2, 0, 2.75, 0, c, 18, Math.PI / 2); for (const q of [1, -1]) b.at(new T.SphereGeometry(1.5, 16, 8), c, 0, 2.75, q * 5.1, 0, 0, 0, [1, 1, .28]); b.box(1.1, .5, 9.6, 0, 1.35, 0, '#33383b'); for (const z of [-3.4, 0, 3.4]) b.cyl(1.53, 1.53, .1, 0, 2.75, z, '#4a5054', 18, Math.PI / 2); b.cyl(.45, .45, .4, 0, 4.35, 0, c, 12); b.box(1.5, .05, 2.4, 0, 4.42, 0, '#8d9498'); ladder(b, 1.55, .9, 1.3, 4.3); ladder(b, -1.55, .9, 1.3, 4.3); } },
  box: { len: 14.7, mass: 74, cols: ['#8a3f30', '#7d4a32', '#4f6a58'], make(b, c) { const L = 13.9; base(b, 14.7); b.box(W, 2.7, L, 0, 2.6, 0, c); b.at(new T.CylinderGeometry(1.75, 1.75, L + .1, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), '#8d9296', 0, 3.75, 0, 0, 0, 0, [.9, .4, 1]); for (const s of [1, -1]) { for (let z = -L / 2 + .4; z < L / 2; z += .95) if (Math.abs(z) > 2) b.box(.07, 2.5, .1, s * (W / 2 + .03), 2.6, z, '#6b3127'); b.box(.1, 2.45, 3.4, s * (W / 2 + .05), 2.55, 0, '#9a5140'); b.box(.06, .06, 6.4, s * (W / 2 + .1), 3.82, 0, '#4a2b25'); b.box(.05, .5, .8, s * (W / 2 + .03), 3.3, 4.6, '#3a3f42'); } } },
  hopper: { len: 13.2, mass: 88, cols: ['#c3c8ca', '#4f7a8a', '#b9a06a'], make(b, c) { base(b, 13.2); const sh = new T.Shape(); sh.moveTo(-4.2, 1.5); sh.lineTo(4.2, 1.5); sh.lineTo(6.1, 2.6); sh.lineTo(6.1, 4.1); sh.lineTo(-6.1, 4.1); sh.lineTo(-6.1, 2.6); b.add(new T.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false }).translate(0, 0, -W / 2).rotateY(Math.PI / 2), c); b.box(W - .5, .3, 11.6, 0, 4.2, 0, '#8d9498'); for (const s of [1, -1]) for (let z = -5.6; z <= 5.7; z += 1.4) b.box(.1, 1.45, .12, s * (W / 2 + .04), 3.35, z, '#7f878b'); for (const z of [-4, 0, 4]) b.box(.8, .16, .8, 0, 4.42, z, '#5b646b'); for (const z of [-2.6, 2.6]) b.box(2, .7, 1.4, 0, 1.2, z, '#4a5054'); } },
  flat: { len: 14.6, mass: 60, cols: ['#2f5f95', '#b5382e', '#d9822b', '#3f7a5a'], make(b, c, r) { base(b, 14.6, '#5b4a3a'); b.box(W, .18, 13.8, 0, 1.28, 0, '#5b4a3a'); const cc = KINDS.flat.cols; for (const z of [-3.4, 3.4]) { const k = z < 0 ? c : cc[Math.floor(r() * 4)]; b.box(2.44, 2.6, 6.1, 0, 2.68, z, k); for (const s of [1, -1]) for (let a = -2.7; a <= 2.8; a += .6) b.box(.05, 2.3, .22, s * 1.24, 2.68, z + a, k); for (const s of [1, -1]) for (const e of [-3, 3]) b.box(.08, 2.6, .12, s * 1.23, 2.68, z + e, '#e6e8e8'); } } },
  timber: { len: 14.6, mass: 70, cols: ['#9a6b40'], make(b, c, r) { base(b, 14.6, '#4a5054'); b.box(W, .16, 13.8, 0, 1.27, 0, '#5b4a3a'); for (const s of [1, -1]) for (let z = -6; z <= 6.1; z += 2) b.box(.1, 2.3, .12, s * 1.45, 2.4, z, '#5b646b'); for (const z of [-3.4, 3.4]) for (let j = 0; j < 5; j++) for (let i = 0; i < 6 - j % 2; i++) b.cyl(.22, .22, 6.3, -1.15 + i * .46 + (j % 2) * .23, 1.6 + j * .4, z, r() < .5 ? c : '#b98a58', 7, Math.PI / 2); } },
  coach: { len: 24.5, mass: 60, cols: ['#2f5d45'], make(b, c, r, g) { const L = 23.9, st = c === '#2f5d45' ? '#d9b34a' : c === '#c3c8cb' ? '#c8261e' : '#eef1f2'; base(b, 24.5); b.box(3.06, 2.35, L, 0, 2.3, 0, c); b.box(3.08, .1, L, 0, 1.85, 0, st); b.box(3.08, .08, L, 0, 3.32, 0, st); b.at(new T.CylinderGeometry(1.75, 1.75, L, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), '#8d9498', 0, 3.45, 0, 0, 0, 0, [.88, .42, 1]); for (const s of [1, -1]) { for (let z = -9.2; z <= 9.3; z += 1.84) { b.box(.03, .92, 1.16, s * 1.535, 2.62, z, '#c9ced0'); g.box(.03, .8, 1.04, s * 1.55, 2.62, z, '#ffffff'); } for (const z of [-11.1, 11.1]) { b.box(.05, 2.1, .8, s * 1.54, 2.3, z, '#3f4a4a'); g.box(.03, .7, .5, s * 1.57, 2.75, z, '#ffffff'); } } for (const q of [1, -1]) b.box(1.3, 2.2, .5, 0, 2.3, q * (L / 2 + .12), '#26292b'); for (let z = -4; z < 4.1; z += 2) b.box(2, .5, 1.2, 0, .85, z, '#2b2f31'); } }
};
const FREIGHT = ['gondola', 'tank', 'box', 'hopper', 'flat', 'timber'];
function geo(kind, k = 0) { const key = kind + k; if (!cache[key]) { const K = KINDS[kind], b = new Batch(), g = new Batch(); K.make(b, K.cols[k % K.cols.length] || K.cols[0], rng(31 + k * 7 + kind.length), g); cache[key] = [b.geo(), g.empty ? null : g.geo()]; for (const x of cache[key]) if (x) x.userData.shared = true; } return cache[key]; }
KINDS.coach.cols = ['#2f5d45', '#2b4f86', '#c3c8cb'];
/* Список вагонов: товарный бывает смешанным или одинаковым (маршрут) */
function mix(n, seed = Math.random() * 1e4) { const r = rng(Math.floor(seed) + 1), solid = r() < .4 ? FREIGHT[Math.floor(r() * FREIGHT.length)] : null; let k = FREIGHT[Math.floor(r() * FREIGHT.length)]; return Array.from({ length: n }, () => { if (r() < .4) k = FREIGHT[Math.floor(r() * FREIGHT.length)]; const q = solid || k; return [q, Math.floor(r() * KINDS[q].cols.length)]; }); }
/* Прицепить вагоны к готовому поезду (или собрать состав без локомотива) */
function attach(tr, list, night) {
  const root = tr ? tr.root : new T.Group(), mat = new T.MeshLambertMaterial({ vertexColors: true }), gl = new T.MeshBasicMaterial({ color: night ? '#ffdf9c' : '#31434c' }), cars = tr ? tr.cars : []; let at = tr ? tr.len : 0, mass = 0; if (tr) tr.cars.forEach((c, i) => { c.len = tr.spec.g.len; c.off = tr.spec.g.len / 2 + i * tr.pitch; });
  for (const [kind, k] of list) { const K = KINDS[kind], g = geo(kind, k), group = new T.Group(), m = new T.Mesh(g[0], mat); m.castShadow = m.receiveShadow = true; group.add(m); if (g[1]) group.add(new T.Mesh(g[1], gl)); root.add(group); at += .5; cars.push({ group, len: K.len, off: at + K.len / 2, doors: { L: [], R: [] }, doorsZ: [], wagon: true }); at += K.len; mass += K.mass; }
  if (tr) { tr.len = at; tr.mass = mass; tr.wagons = list.length; return tr; } return { root, cars, len: at, mass, wagons: list.length, spec: { g: { len: 14 } }, pitch: 15, dispose() { EL_KIT.dispose(root); } };
}
function loco(era, o = {}) { const L = EL_CFG.LOCOS.vl10, tr = EL_TRAIN.build('vl10', o.livery || L.byEra[era], Object.assign({ cars: 2, era }, o)); tr.setLights(true); return tr; }
window.EL_STOCK = { attach, loco, mix, geo, KINDS, FREIGHT, freight(era, n, o) { return attach(loco(era, o), mix(n), o && o.night); }, express(era, n, o) { const k = { e57: 0, e75: 0, e94: 1, e08: 1, e24: 2 }[era]; return attach(loco(era, o), Array.from({ length: n }, () => ['coach', k]), o && o.night); } };
})();

}

/* ---- audio.js ---- */
{
/* Звук без файлов: тяга, стук колёс, тормоза, тифон, двери, объявления. */
(function () {
'use strict';
let ac, master, on = true, kind = 'er', e = {}, joint = 0;
let voice = 'new', queue = [], cur = null;
function stop() { queue = []; if (cur) { cur.onended = cur.onerror = null; cur.pause(); cur = null; } }
function play() { if (cur || !queue.length) return; const a = cur = new Audio((k => /^(st|next|end)S$/.test(k) ? `sound/${voice}/el_${k}.mp3` : `../%D0%98%D0%B3%D1%80%D0%B0%20%D0%BF%D1%80%D0%BE%20%D1%8D%D0%B2%D0%BE%D0%BB%D1%8E%D1%86%D0%B8%D1%8E%20%D1%8D%D0%BB%D0%B5%D0%BA%D1%82%D1%80%D0%B8%D1%87%D0%B5%D0%BA/sound/${voice}/${k}.mp3`)(queue.shift())), next = () => { if (cur === a) { cur = null; play(); } }; a.volume = on ? .95 : 0; a.onended = a.onerror = next; a.play().catch(next); }
function init() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); master = ac.createGain(); master.gain.value = on ? .5 : 0; master.connect(ac.destination);
  const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; e.noise = b;
  const loop = (type, f) => { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; q.type = type; q.frequency.value = f; g.gain.value = 0; s.connect(q); q.connect(g); g.connect(master); s.start(); return { q, g }; };
  e.roll = loop('lowpass', 200); e.hiss = loop('highpass', 3200); e.pass = loop('bandpass', 620); e.f = ac.createBiquadFilter(); e.f.type = 'lowpass'; e.g = ac.createGain(); e.g.gain.value = 0; e.f.connect(e.g); e.g.connect(master);
  e.o = [1, 2.02, .5].map((m, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = i ? 'triangle' : 'sawtooth'; g.gain.value = [.5, .3, .4][i]; o.connect(g); g.connect(e.f); o.start(); return { o, m }; });
}
/* v — м/с, h — доля тяги (+) или тормоза (−) */
function run(v, h, dt, active) {
  if (!ac) return; const t = ac.currentTime, set = (p, x, k = .08) => p.setTargetAtTime(x, t, k), load = Math.abs(h);
  let f = kind === 'new' ? (v < 6 ? 180 + Math.floor(v * 1.5) * 46 : 260 + Math.min(v, 42) * 26 + Math.max(0, v - 42) * 6) : (kind === 'old' ? 34 : 42) + v * (kind === 'old' ? 17 : 21); for (const o of e.o) set(o.o.frequency, f * o.m);
  set(e.f.frequency, kind === 'new' ? 1500 : 420 + v * 30); set(e.g.gain, active && v > .05 ? (.018 + load * .075) * Math.min(1, .3 + v / 8) : active ? .008 : 0, .15); set(e.roll.q.frequency, 120 + v * 16); set(e.roll.g.gain, active ? Math.min(.24, v * .011) : 0, .2); set(e.hiss.g.gain, active && h < 0 && v > .3 ? .015 + load * .02 : 0, .12);
  if (active && kind !== 'new') { joint += v * dt; if (joint > 25) { joint -= 25; for (const d of [0, 2.4]) setTimeout(() => { thud(.13); }, d / Math.max(3, v) * 1000); } }
}
function thud(vol) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(48, t + .07); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .1); o.connect(g); g.connect(master); o.start(t); o.stop(t + .11); }
function tone(f, d, vol = .2, type = 'square', to) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + d * .6); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(master); o.start(t); o.stop(t + d); }
function noise(d, f, vol) { if (!ac) return; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = e.noise; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q); q.connect(g); g.connect(master); s.start(t); s.stop(t + d); }
window.EL_SND = {
  init, run, thud, setKind(k) { kind = k; },
  horn() { for (const f of kind === 'old' ? [294, 370] : kind === 'new' ? [370, 466] : [311, 370, 466]) tone(f, 1.1, .1, 'sawtooth'); },
  whistle() { tone(1250, .5, .1, 'triangle'); },
  door() { noise(.7, 2400, .3); if (kind === 'new') for (let i = 0; i < 3; i++) setTimeout(() => tone(1320, .12, .07, 'sine'), i * 220); setTimeout(() => thud(.35), 700); },
  notch() { noise(.03, 1800, .3); }, beep() { tone(960, .12, .08); }, coin() { tone(880, .1, .1, 'sine'); setTimeout(() => tone(1320, .16, .1, 'sine'), 80); }, bad() { tone(220, .35, .13, 'square', 150); }, air() { noise(1.1, 3000, .4); },
  era() { [262, 330, 392, 523].forEach((f, i) => setTimeout(() => tone(f, .7, .1, 'triangle'), i * 130)); }, chime() { tone(784, .35, .1, 'sine'); setTimeout(() => tone(659, .5, .1, 'sine'), 180); },
  /* Информатор: готовые записи из sound/new (женский голос) и sound/old (мужской, для старых поездов) */
  setVoice(v) { voice = v; }, say(k, now) { if (now) { stop(); } if (queue.length < 2) queue.push(k); play(); }, hush() { stop(); }, get talking() { return !!cur; }, pauseVoice(p) { if (cur) p ? cur.pause() : cur.play().catch(() => {}); },
  pass(v) { if (ac && e.pass) e.pass.g.gain.setTargetAtTime(v, ac.currentTime, .12); },
  toggle() { on = !on; if (master) master.gain.value = on ? .5 : 0; if (cur) cur.volume = on ? .95 : 0; return on; }, get on() { return on; }
};
})();

}
