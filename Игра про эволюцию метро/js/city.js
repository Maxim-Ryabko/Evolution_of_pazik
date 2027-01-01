/* Поездка из игры про автобусы: она открывает метро в своём окне и передаёт в адресе год, ветку и станцию.
   Без этого адреса файл ничего не делает, и метро работает как отдельная игра. */
(function () {
'use strict';
const h = location.hash.match(/^#city=(.+)/); if (!h) return; let Q; try { Q = JSON.parse(decodeURIComponent(h[1])); } catch (e) { return; }
const { TRAINS, LINES, MISSIONS } = CFG, Y = +Q.y || 2024, OLD = Y < 2000, NORTH = ['vokzal', 'pobeda', 'park', 'orbita'];
/* Только поезда, которые уже ходили. Тип «А» к восьмидесятым сняли с линии, он остаётся ретропоездом */
for (const k in MISSIONS) delete MISSIONS[k]; for (const id in TRAINS) if (TRAINS[id].city) delete TRAINS[id]; /* питерские ходят по Балтийской и Приморской, а входов на них в городе пока нет */ const YT = Y >= 2020 ? Math.max(Y, 2026) : Y; /* последняя эпоха тянется до наших дней */ for (const id in TRAINS) if (TRAINS[id].year > YT) delete TRAINS[id]; if (Y > 1975) TRAINS.a.years = 'Ретропоезд, 1935 год';
const work = Object.keys(TRAINS).filter(k => k !== 'a').sort((a, b) => TRAINS[b].year - TRAINS[a].year), now = work.slice(0, 3), some = l => l[Math.floor(Math.random() * l.length)];
/* Кто приедет: чаще всего разные «Москвы», каждый третий — «Номерной», чаще покрашенный, иногда «Русич», «Ока» или «Яуза». Раскраски тоже разные, прошлый поезд подряд не приходит */
const painted = id => { const L = TRAINS[id].liveries, all = L.map((l, i) => i).filter(i => YT >= 2020 || !/20[12]\d|лет$/.test(L[i].name) && !['knit', 'card', 'new', 'retro', 'aqua', 'violet'].concat(YT < 2007 ? 'arrow' : []).includes(L[i].kind)); if (id === 'n' && YT >= 2020) return Math.random() < .25 ? 0 : some(all.filter(i => i && L[i].kind !== 'old')); return Math.random() < .55 ? 0 : some(all); };
const mate = (not = []) => { const g = [work.filter(k => k[0] === 'm'), work.filter(k => k === 'n'), work.filter(k => /^[yro]$/.test(k))].map(l => l.filter(k => !not.includes(k))), r = Math.random(), l = [g[r < .5 ? 0 : r < .8 ? 1 : 2], g[0], g[2], g[1], work, ['a']].find(l => l.length), id = some(l); return [id, painted(id)]; };
let was = ''; try { was = sessionStorage.getItem('metro-city-was') || ''; } catch (e) { /* без памяти */ } const mine = mate([was]); try { sessionStorage.setItem('metro-city-was', mine[0]); } catch (e) { /* без памяти */ }
/* Ветки в обе стороны. В Светлогорске и на юге станции открылись не раньше 2000 года, до него есть только начало Речной */
for (const l of LINES.slice()) if (l.real) LINES.splice(LINES.indexOf(l), 1); /* московская ветка в этот город не ходит */
const FULL = LINES.slice(), RING = LINES.find(l => l.k === 'd').STATIONS.map(s => s.id), copy = s => Object.assign({}, s, { year: NORTH.includes(s.id) || s.year >= 2000 && s.year <= Y ? s.year : 2000, known: s.known === undefined ? s.year <= Y : s.known }), src = LINES.splice(0).filter(l => !/[ef]/.test(l.k) && (l.from || 0) <= Y).map(l => Object.assign({}, l, { STATIONS: l.STATIONS.map(copy) })), base = OLD ? [Object.assign({}, src[0], { STATIONS: src[0].STATIONS.slice(0, 4), GAPS: src[0].GAPS.slice(0, 3), bridge: undefined })] : src;
const line = (l, S, G, B, idx, o) => Object.assign({}, l, { STATIONS: S.map(copy), GAPS: G.map(g => Object.assign({}, g, { a: undefined })), bridge: B, dest: l.dest, src: l, say: (t, i) => voice(l, t, idx[i], S[i]) }, o);
function voice(l, t, j, s) {
  if (t === 'fact') return j && s.known ? l.k + 'fact' + j : l.k + 'st' + j; if (t === 'st') return OLD && s.id === 'orbita' ? 'cst3x' : !OLD && Y < 2014 && RING.includes(s.id) ? l.k + 'st' + j + 'z' : l.k + 'st' + j; /* z — та же станция без слов о пересадке на Кольцевую */ return l.k === 'c' && !j ? 'dnext8' : l.k === 'd' && !j ? 'dnext9' : l.k + 'next' + j;
}
const back = G => G.map(g => ({ len: g.len, curves: g.curves.map(c => [g.len - c[0] - c[1], c[1], c[2], -c[3], c[4]]).reverse(), open: g.openEnd === undefined ? undefined : g.len - g.openEnd, openEnd: g.open === undefined ? undefined : g.len - g.open })).reverse();
const flip = l => { const n = l.STATIONS.length; return { S: l.STATIONS.slice().reverse(), G: back(l.GAPS), B: [].concat(l.bridge || []).map(b => n - 1 - b).sort((a, b) => a - b), I: l.STATIONS.map((_, i) => n - 1 - i) }; };
for (const l of base) { const n = LINES.length, f = flip(l); LINES.push(line(l, l.STATIONS, l.GAPS, [].concat(l.bridge || []), l.STATIONS.map((_, i) => i), { pair: n + 1 }), line(l, f.S, f.G, f.B, f.I, { pair: n, rev: true })); }
/* Кольцо начинается там, где садимся. С моста начать нельзя, тогда круг строится от станции перед ним */
function ring(n, id) {
  const l = LINES[n].src, rev = LINES[n].rev, f = rev ? flip(l) : { S: l.STATIONS, G: l.GAPS, B: [].concat(l.bridge), I: l.STATIONS.map((_, i) => i) }, m = f.S.length - 1; let k = f.S.findIndex(s => s.id === id), from = 0; if (k < 0) k = 0; if (f.B.includes(k % m)) { k = (k + m - 1) % m; from = 1; }
  const w = Array.from({ length: m + 1 }, (_, i) => (k + i) % m), S = w.map(i => f.S[i]), G = w.slice(0, m).map(i => f.G[i]), B = w.map((i, q) => f.B.includes(i) ? q : -1).filter(q => q > 0 && q < m); LINES[n] = line(l, S, G, B, w.map(i => f.I[i]), { pair: LINES[n].pair, rev, dest: 'Кольцевая' }); return from;
}
const enter = (n, id) => LINES[n].src.k === 'd' ? ring(n, id) : Math.max(0, LINES[n].STATIONS.findIndex(s => s.id === id));
CFG.change = (l, name) => { let r = null; for (const c of LINES) if (c.src !== (l.src || l)) { const i = c.STATIONS.findIndex(s => s.name === name); if (i < 0) continue; const q = { line: c, n: LINES.indexOf(c), i, go: c.src.k === 'd' || i < c.STATIONS.length - 1 }; if (!r || q.go && !r.go) r = q; } return r; };
const ends = l => l.src.k === 'd' ? l.rev ? 'по часовой стрелке' : 'против часовой стрелки' : l.STATIONS[0].name + ' → ' + l.STATIONS[l.STATIONS.length - 1].name;
const post = o => { try { parent.postMessage(Object.assign({ metro: 1 }, o), '*'); } catch (e) { /* окно уже закрыто */ } };
/* Рейс из сюжета: поезд, станция и число перегонов заданы главой, цели считаются как в миссиях */
const J = Q.job && TRAINS[Q.job.train] ? Object.assign({ pay: 0, goal: '' }, Q.job) : null;
window.CITY = { Q, Y, job: J, pass: !!Q.ride || !!(J && J.rider), LINES, base, FULL, NORTH, OLD, ends, enter, post, sum: 0, first: now[0] || 'a', mate, liv: TRAINS[Q.train] ? 0 : mine[1], train: J ? J.train : TRAINS[Q.train] ? Q.train : mine[0] };
document.documentElement.classList.add('city'); if (CITY.pass) document.documentElement.classList.add('pass'); if (J) document.documentElement.classList.add('job'); addEventListener('DOMContentLoaded', () => { document.querySelector('#depot h1').textContent = 'Депо метро'; });
})();
