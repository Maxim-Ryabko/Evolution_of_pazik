/* Автобусы вместо метро: ливрея цветов метро, маршруты М1–М4 вдоль линий от станции к станции и миссия «Метро стоит».
   Ливрею получают модели, у которых есть «Московский транспорт». В ней автобус ходит только по линиям метро, как «Аэроэкспресс» только в аэропорт.
   Грузится после newcity.js (остановки Нового Города уже есть) и до city.js (он считает карманы) */
(function () {
'use strict';
const S = CFG.STOPS, B = CFG.BUSES, open = () => !window.CITY || CITY.open !== false;
CFG.LIVERIES.metro = { name: 'Метро', lower: '#2a62ad', pillars: '#7db6de', roof: '#e4eaee', bumper: '#1d4680', stripes: [{ at: .97, h: .07, color: '#f4f6f7' }], text: 'МЕТРО', textColor: '#ffffff', textH: .34, metro: true };
for (const b of Object.values(B)) if (!b.mission && !b.coach && !b.car && b.liveries && b.liveries.some(l => /^(mostrans|electro_blue|mos_a5)$/.test(l))) { const L = b.liveries.slice(), i = L.findIndex(l => /^ny_|^newyear/.test(l)); L.splice(i < 1 ? L.length : i, 0, 'metro'); b.liveries = L; }
/* У «Лаборатории» и «Полярной» остановок не было: ставим напротив павильонов */
S.nlab = { name: 'Метро «Лаборатория»', a: [8, 5], b: [8, 4], t: .5, neu: true }; S.npolar = { name: 'Метро «Полярная»', a: [12, 4], b: [12, 5], t: .5, neu: true };
/* Сторона улицы выбрана по самому короткому пути. names — станция у этой остановки */
const N = { station: 'Вокзальная', victory: 'Площадь Мастеров', post: 'Лесопарк', memor: 'Орбита', nmost: 'Речной мост', ncenter: 'Новый Город', gagarin: 'Ботанический сад', byt: 'Мозаичная', market: 'Заводская', syant: 'Янтарная', mstad: 'Стадион', mparus: 'Парусная', nbib: 'Библиотека', nemb: 'Набережная', sobs: 'Обсерватория', nlab: 'Лаборатория', npolar: 'Полярная' };
const line = (n, name, note, stops, ends, o) => { const names = {}; for (const id of stops) names[id] = N[S[id].of || id]; Object.assign(names, o && o.names); CFG.ROUTES['M' + n] = Object.assign({ num: 'М' + n, name, note, metro: true, k: 1.3, prize: 2200, stops, ends }, o, { names }); };
const full = ['station', 'victory2', 'post', 'memor', 'nmost', 'ncenter2', 'nmost2', 'memor2', 'post2', 'victory2'], old = ['station', 'victory2', 'post', 'memor2', 'post2', 'victory2'];
line(1, 'Речная линия', 'Вокзальная — Новый Город', full, []);
Object.defineProperties(CFG.ROUTES.M1, { stops: { get: () => open() ? full : old, enumerable: true }, ends: { get: () => open() ? ['ncenter2', 'station'] : ['memor2', 'station'], enumerable: true } });
line(2, 'Садовая линия', 'с 2000 года, Ботанический сад — Парусная', ['gagarin2', 'byt', 'market', 'syant', 'mstad2', 'mparus2', 'mstad2', 'syant', 'market', 'byt'], ['mparus2', 'gagarin2'], { since: 2000 });
line(3, 'Северная линия', 'с 2000 года, Северный вокзал — Полярная', ['station', 'nbib2', 'nemb2', 'sobs', 'nlab', 'npolar', 'nlab', 'sobs', 'nemb', 'nbib'], ['npolar', 'station'], { since: 2000, names: { station: 'Северный вокзал' } });
line(4, 'Кольцевая линия', 'с 2014 года, девять станций по кругу', ['ncenter2', 'nmost2', 'memor2', 'market', 'syant', 'sobs', 'nemb', 'nbib', 'station'], ['market', 'ncenter2'], { since: 2014, names: { station: 'Северный вокзал' } });
/* Миссия: поезда встали, пассажиров Речной линии везёт автобус */
const at = (k, id) => { CFG.PLACES['mb_' + k] = Object.assign({}, S[id], { name: 'Метро «' + N[S[id].of || id] + '»' }); return 'mb_' + k; };
const b = Object.assign({}, B.liaz5292n, { id: 'metrobus', base: B.liaz5292n.base || 'liaz5292n', name: 'ЛиАЗ «Вместо метро»', years: 'замена поездов', tab: 'missions', mission: 'metrobus', price: 0, badge: undefined, showDenied: undefined, liveries: ['metro'], liveryLocked: true, board: 'Вместо метро', note: 'Выходит на линию, когда поезда стоят.' });
B.metrobus = b;
CFG.MISSIONS.metrobus = { bus: 'metrobus', name: 'Метро стоит', letter: 'М', text: 'Поезда на Речной линии встали, а люди едут на работу. Соберите пассажиров у станций, отвезите их за реку и вернитесь за новыми. Чем меньше люди ждут, тем больше премия.', pay: 1500, bonus: 1800, bar: 'time', time: 700, rush: 'Поезда стоят, одна надежда на вас!',
  steps: [{ at: at('vokzal', 'station'), do: 'on', n: 10, kind: 'Вместо поезда', load: 'Пассажиры выходят из метро…' }, { at: at('master', 'victory2'), do: 'on', n: 7, kind: 'Вместо поезда' }, { at: at('park', 'post'), do: 'on', n: 7, kind: 'Вместо поезда' }, { at: at('orbita', 'memor'), do: 'on', n: 6, kind: 'Вместо поезда' }, { at: at('gorod', 'ncenter2'), do: 'off', kind: 'Через реку' }, { at: at('gorod', 'ncenter2'), do: 'on', n: 9, kind: 'Обратный рейс' }, { at: at('orbita2', 'memor2'), do: 'off', kind: 'Поезда пошли' }], done: 'Поезда снова ходят' };
if (window.DUR) DUR.MIN.metrobus = 10;
})();
