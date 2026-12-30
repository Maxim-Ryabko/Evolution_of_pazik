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
  ed4m: { doorKinds: true, name: 'ЭД4М', era: 'e08', years: '1997–2016', pay: 2.2, price: 20000, cars: 5, vmax: 120, acc: .74, brake: 1.05, sound: 'er', cap: 600, note: 'Большое наклонное стекло, мягкие кресла и тёплый салон в любой мороз.', liveries: ['redgrey', 'exp08', 'reks', 'reksRed', 'rzd', 'mgt'],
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
  ed4ma: { doorKinds: true, name: 'Аэроэкспресс ЭД4М', era: 'e08', aero: true, home: 'aero', years: '2010–2016', pay: 2.4, price: 24000, cars: 5, vmax: 120, acc: .74, brake: 1.05, sound: 'er', cap: 560, note: 'Обычный ЭД4М в красной форме Аэроэкспресса: большая белая звезда у первой двери и новая маска с косыми фарами. Ходит только в аэропорт.', liveries: ['aeroRed'],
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
function useLine(id) { const q = LINES[id]; STATIONS.splice(0, 1e9, ...q.stations); Object.assign(CFG, { line: id, LEN: q.len, PLAT: q.plat, CURVES: q.curves, LIMITS: q.limits, LINE_LIMIT: q.limit, CROSSINGS: q.crossings, RIVER: q.river, LAKE: q.lake, SIDINGS: q.sidings, BIOMES: q.biomes, AIRPORT: q.airport || 0 }); SHIFTS.short.n = q.shifts[0]; SHIFTS.short.note = q.shifts[1]; SHIFTS.full.n = q.stations.length; SHIFTS.full.note = q.shifts[2]; }
/* Номер версии, который видно в меню. Сборка сайта сверяет его со своим */
const VERSION = '2.5.15';
window.CFG = { VERSION, ERAS, eraOf, NIGHT_PAY: 1.5, LOCOS, MISSIONS, FIELD, LIVERIES, TRAINS, LINES, STATIONS, SHIFTS, runs, useLine, PAY_STOP: 420, PAY_BONUS: 520, LEARN_PAY: 1000, LIVERY_PRICE: 300, REPAINT_PRICE: 500 };
useLine('north');
})();
