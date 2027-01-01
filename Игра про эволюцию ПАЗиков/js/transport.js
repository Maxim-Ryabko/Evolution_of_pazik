/* Приложение «Транспорт» в телефоне дяди Вани: метро, электрички и автобусы на карте, поиск по линии, номеру и станции.
   Линии метро берутся из metro.js, станции электричек из rail.js, маршруты из CFG.ROUTES, их путь считает CITY.plan. Есть только в смартфоне, то есть с 2011 года (phone.js) */
(() => {
'use strict';
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; return n; }, NS = 'http://www.w3.org/2000/svg', sv = (t, a, p) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); if (p) p.append(n); return n; };
const norm = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[«»"]/g, '').replace(/\s+/g, ' ').trim(), cap = s => s[0].toUpperCase() + s.slice(1).toLowerCase(), pts = p => p.map(a => a.join()).join(' '), FONT = '"PT Sans Narrow","Arial Narrow",Arial,sans-serif';
document.head.append(el('style', '', `.pbody.tp{padding:12px 14px 0;gap:8px;overflow:hidden}.tp h2{font-size:28px;line-height:1}
.tpf{position:relative;display:flex;gap:6px}.tpf input{flex:1;min-width:0}#taxi .tpf .tpback{position:static;flex:none;width:auto;padding:0 13px 0 9px;border-radius:9px;background:#234a3e;color:#fff;font:700 16px/1 var(--body,Arial)}.tpf input{padding-right:48px;appearance:none;-webkit-appearance:none}#taxi .tpf button{position:absolute;right:3px;top:3px;bottom:3px;width:42px;padding:0;background:none;border:0;box-shadow:none;font-size:22px;line-height:1;color:#1d2a26}#taxi .tpf button[hidden]{display:none}
.tpt{display:grid;grid-template-columns:.8fr 1.1fr 1fr;gap:6px}#taxi .tpt button{padding:10px 2px;border-radius:9px;background:#e0d8c2;color:#1d2a26;font:700 15px/1.2 var(--body,Arial)}#taxi .tpt button[aria-pressed=true]{background:#234a3e;color:#fff}#taxi .tpt button.none:not([aria-pressed=true]){opacity:.5}
.tpm{position:relative;flex:0 0 250px;margin:0 -14px;background:#fbf8ef;border:solid #cfc6ac;border-width:1px 0;overflow:hidden;touch-action:none;cursor:grab}.tpm svg{display:block;width:100%;height:100%}.tpm text{font-family:${FONT};font-weight:700;fill:#1d2a26;paint-order:stroke;stroke:#fbf8ef;stroke-linejoin:round;pointer-events:none;user-select:none;-webkit-user-select:none}.tpm .hit{cursor:pointer}
.tpz{position:absolute;right:6px;bottom:6px;display:flex;gap:5px}#taxi .tpz button{width:38px;height:34px;padding:0;border-radius:9px;background:#234a3e;color:#fff;font:700 22px/1 var(--body,Arial)}
.tpl{overflow-y:auto;flex:1;min-height:0;display:flex;flex-direction:column;gap:6px;padding:0 4px 8px 0;margin-right:-4px}
#taxi .tpl button{display:grid;grid-template-columns:44px 1fr;align-items:center;gap:10px;text-align:left;padding:7px 10px 7px 7px;background:#fffaf0;border-radius:10px;color:#1c1c1c;flex:none;width:100%;font:400 16px/1.15 var(--body,Arial)}.tpl i{font:700 17px/30px var(--head);height:30px;border-radius:7px;color:#fff;text-align:center}.tpl b{display:block}.tpl small{font-size:13.5px;color:#4c5551}
.tpl ul{list-style:none;margin:2px 0 0;padding:0 0 0 20px}.tpl li{position:relative;padding:5px 0 5px 18px;font-size:16px;line-height:1.2}.tpl li:before{content:"";position:absolute;left:-1px;top:0;bottom:0;width:5px;background:var(--c)}.tpl ul:not(.ring) li:first-child:before{top:50%}.tpl ul:not(.ring) li:last-child:before{bottom:50%}.tpl li:after{content:"";position:absolute;left:-5px;top:50%;width:13px;height:13px;margin-top:-6.5px;border-radius:50%;background:#fff;border:3px solid var(--c);box-sizing:border-box}.tpl li.on{font-weight:700}.tpl ul.soon li:before{background:repeating-linear-gradient(var(--c) 0 7px,#0000 7px 11px)}.pbody .tpl .tpn{flex:none;margin:2px 4px;font-size:15px;line-height:1.3;min-height:0}.tpm text.soon{fill:#5f6b70}.tpm circle:not(.spot){pointer-events:none}
@media(max-height:500px) and (orientation:landscape){.papps{grid-template-columns:repeat(6,1fr)}.pbody.tp{display:grid;grid-template-columns:292px 1fr;grid-template-rows:auto auto 1fr;gap:6px 10px;padding:8px 12px 0}.tp h2{display:none}.tpm{grid-column:1;grid-row:1/4;margin:0;border-width:1px;border-radius:8px;min-height:0}#taxi .tpt button{font-size:13px;padding:8px 0}.tpt{gap:4px}.tpf input{padding-right:44px}.tpl{min-height:0}}`));

/* ---------- Метро: схема, как на плакате в игре про метро ---------- */
const CX = 165, CY = 84, RR = 70, on = (g, r = RR) => [CX + (r + 16) * Math.cos(g * Math.PI / 180), CY + r * Math.sin(g * Math.PI / 180)], IN = RR - 5.5, arc = (a, b, r) => { const o = []; for (let i = 0; i <= 72; i++) o.push(on(a + (b - a) * i / 72, r).map(v => +v.toFixed(1))); return o; };
/* станция: угол на кольце или точка, где подпись */
const M = { gorod: [-145, 'ld'], most: [180, 'l'], orbita: [145, 'l'], zavod: [112, 'dl'], yantar: [68, 'in'], zvezda: [38, 'iu'], bereg: [5, 'l'], kniga: [-25, 'id'], sever: [-55, 'r'], park: [[26, 172], 'r'], pobeda: [[18, 198], 'r'], vokzal: [[18, 233], 'r'], mozaika: [[94, 192], 'r'], sad: [[94, 233], 'r'], stadion: [[176, 194], 'r'], parus: [[176, 234], 'r'], lab: [[256, 172], 'l'], polar: [[256, 217], 'l'],
  'Балтийская': [[290, 68], 'r'], 'Лесная': [[290, 86], 'r'], 'Журавлиная': [[290, 104], 'r'], 'Заречная': [[290, 122], 'r'], 'Аэропорт': [[290, 142], 'r'], 'Взлётная': [[290, 161], 'r'], 'Ветряная': [[290, 179], 'r'], 'Белые ночи': [[290, 197], 'r'], 'Острова': [[216, 263], 'up'] };
const SHAPE = { 'Речная': ['Р', [[18, 233], [18, 182], [26, 172], ...arc(145, 215, IN)]], 'Садовая': ['С', [[94, 233], [94, 182], ...arc(112, 68, IN), [176, 182], [176, 234]]], 'Северная': ['Сев', [...arc(-55, 38, IN), [256, 152], [256, 217]]], 'Кольцевая': ['К', arc(0, 360, RR)],
  'Балтийская': ['Б', [on(-145), [108, 51], [124, 54], [282, 54], [288, 56], [290, 62], [290, 142]]], 'Приморская': ['П', [[176, 234], [176, 255], [178, 261], [184, 263], [248, 263], [254, 261], [256, 255], [256, 217], [282, 217], [288, 215], [290, 209], [290, 142]]] };
/* Балтийская и Приморская открываются в 2024 году, до этого они на схеме пунктиром. В metro.js их нет: из города на них не спуститься. Появятся там, эти строки сами уступят место */
const NEW = [['Балтийская', '#8a3fb0', ['gorod', 'kniga', 'Балтийская', 'Лесная', 'Журавлиная', 'Заречная', 'Аэропорт'], [256, 46]], ['Приморская', '#d6336c', ['parus', 'Острова', 'polar', 'Белые ночи', 'Ветряная', 'Взлётная', 'Аэропорт'], [88, 268]]], SINCE = 2024, SOON = 'откроют в ' + SINCE, sname = id => METRO.S[id] ? METRO.S[id][0] : id;
const metro = () => { const mk = ([n, c, ids, ring], o) => ({ n: SHAPE[n][0], t: n + ' линия', q: n, c, ids, ring: !!ring, s: ids.map(sname), p: SHAPE[n][1], ...o }), L = METRO.LINES.filter(l => SHAPE[l[0]] && l[2].every(id => M[id] && METRO.isOpen(id))), soon = CFG.ERAS[CITY.era].year < SINCE;
  return L.map(l => mk(l)).concat(NEW.filter(l => !L.some(k => k[0] === l[0])).map(l => mk(l.slice(0, 3), { soon, tag: l[3], note: soon ? `Линию ещё строят, ${SOON} году.` : 'Поездить по этой линии можно в игре «Эволюция метро».' }))); };

/* ---------- Электрички ---------- */
let RS = {};
function rail() {
  const L = RAILWAY.list.map(s => [cap(s.name), RAILWAY.xOf(s)]).sort((a, b) => a[1] - b[1]), st = (226 - 22) / (L.length - 1); RS = {}; L.forEach(([n], i) => { RS[n] = [110, +(22 + st * i).toFixed(1)]; }); const names = L.map(l => l[0]), first = 'Северный вокзал', out = [{ n: 'Э', t: 'Северный — Заречный', q: 'Северный — Заречный', c: '#1f5fa8', s: names, ids: names, p: [RS[names[0]], RS[names[names.length - 1]]] }];
  if (BRANCH.open && RS[first]) { const i = L.findIndex(l => l[1] > BRANCH.J), y = RS[names[Math.max(1, i) - 1]][1] + 6; RS['Аэропорт'] = [236, Math.min(214, y + 46)]; out.push({ n: 'А', t: 'Аэроэкспресс', q: 'Аэроэкспресс', c: '#d8321f', s: [first, 'Аэропорт'], ids: [first, 'Аэропорт'], p: [[117, RS[first][1]], [117, y], RS['Аэропорт']] }); } return out;
}

/* ---------- Автобусы: настоящие пути, промежутки между городами сжаты ---------- */
const KN = [[-360, 0], [380, 740], [620, 840], [1290, 1510], [2450, 1700], [3090, 2060], [3170, 2110], [3490, 2430]], fx = x => { for (let i = 1; i < KN.length; i++) if (x <= KN[i][0] || i === KN.length - 1) { const [a, p] = KN[i - 1], [b, q] = KN[i]; return p + (x - a) * (q - p) / (b - a); } }, tr = (x, z) => [Math.round(fx(x)), Math.round(z + 470)];
const COL = { 1: '#d62828', 7: '#2f9e3f', 12: '#8a5a2b', 20: '#e0218a', 24: '#f28c00', 30: '#7b2cbf', 31: '#00a0a8', 32: '#7d9900', 101: '#2b2f36', 102: '#c0562a' }, MORE = ['#3557c4', '#a3324f', '#4b7a1f', '#9a6a00', '#5a4a9c'];
function simp(P, e) { /* убрать лишние точки */ if (P.length < 3) return P; const a = P[0], b = P[P.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let m = 0, k = 0; for (let i = 1; i < P.length - 1; i++) { const p = P[i], d = L > 1 ? Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / L : Math.hypot(p[0] - a[0], p[1] - a[1]); if (d > m) { m = d; k = i; } } return m > e ? simp(P.slice(0, k + 1), e).slice(0, -1).concat(simp(P.slice(k), e)) : [a, b]; }
let net = null, netOf = '';
function bus() {
  const year = CFG.ERAS[CITY.era].year, key = CITY.era + Object.keys(CFG.ROUTES); if (net && netOf === key) return net.L; netOf = key; let spare = 0; const T = id => CFG.STOPS[id], name = id => T(id).name || T(T(id).of).name;
  const L = Object.values(CFG.ROUTES).filter(r => !r.metro && (r.since || 0) <= year).map(r => {
    const S = new Map(), P = []; r.stops.forEach((id, i) => { const e = T(id), c = CITY.point(e, 0); if (!S.has(name(id))) S.set(name(id), tr(c.x, c.z)); const p = CITY.point(e, e.a[0] >= 30 ? 2 : 6), w = CITY.plan(p.x, p.z, p.h, T(r.stops[(i + 1) % r.stops.length])); if (w) for (const v of w) P.push(tr(v.x, v.z)); });
    return { n: r.num, t: r.name, q: r.num, c: COL[r.num] || MORE[spare++ % MORE.length], ring: true, s: [...S.keys()], xy: [...S].map(([n, p]) => [n, ...p]), p: simp(P, 3) };
  }).sort((a, b) => a.n - b.n);
  const V = CITY.village, roads = CITY.edges.map(([a, b]) => { const n = CITY.edge(a, b).L, o = []; for (let i = 0; i <= 24; i++) { const p = CITY.at(a, b, n * i / 24, 0); o.push(tr(p.x, p.z)); } return simp(o, 4); }); if (V && V.line) roads.push(simp(V.line.map(p => tr(p.x, p.z)), 4)); if (V && V.st2) roads.push(simp(V.st2.map(p => tr(p.x, p.z)), 4)); net = { L, roads }; return L;
}

/* ---------- Поиск: сначала номер или название линии, потом станции ---------- */
const MODES = { metro: ['Метро', metro], rail: ['Электрички', rail], bus: ['Автобусы', bus] };
let only = ''; // станция, на которую нажали: цветными остаются все её линии, на пересадке две и больше
function match(L, q) {
  if (only && q === norm(only)) { const a = L.filter(l => l.s.includes(only)), b = a.filter(l => !l.soon); if (a.length) return { L: b.length ? b : a, st: q }; }
  if (!q) return { L, st: '' }; let r = L.filter(l => /\d/.test(l.n) && norm(l.n) === q); if (!r.length) r = L.filter(l => norm(l.t).startsWith(q) || norm(l.q).startsWith(q)); if (r.length) return { L: r, st: '' };
  r = L.filter(l => !l.soon && l.s.some(s => norm(s).includes(q))); return r.length ? { L: r, st: q } : { L: L.filter(l => norm(l.t).includes(q)), st: '' };
}
let tab = 'metro', q = '', ui = null, view = null, data = null, moved = false;
const plural = (n, a) => `${n} ${a[n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 1 : 2]}`;
function set(v, keep, s = '') { only = s; q = v; ui.i.value = v; const n = norm(v); if (n && !keep && !match(data[tab], n).L.length) tab = Object.keys(MODES).find(k => match(data[k], n).L.length) || tab; draw(); }
/* «Назад»: к тому, что было до выбранной линии, потом ко всем линиям, потом на главный экран телефона */
let was = []; const pick = l => { if (only || norm(q) !== norm(l.q)) was.push([tab, q, only]); set(l.q, true); }, station = s => { if (only === s) return; was.push([tab, q, only]); set(s, true, s); }, spot = (s, x, y, r, t) => { sv('circle', { cx: x, cy: y, r, fill: '#000', 'fill-opacity': 0, class: 'hit spot' }, s).onclick = () => { if (!moved) station(t); }; };
function back() { const w = was.pop(); if (w) { tab = w[0]; set(w[1], true, w[2]); } else if (q) set('', true); else PHONE.open('home'); }
function draw() {
  const n = norm(q), r = match(data[tab], n), l = ui.l, solo = r.L.length === 1; ui.x.hidden = !q; for (const b of ui.t.children) { const k = b.dataset.k; b.setAttribute('aria-pressed', k === tab); b.classList.toggle('none', !!n && !match(data[k], n).L.length); } l.textContent = ''; l.scrollTop = 0;
  if (!r.L.length) l.append(el('p', '', q ? `«${q}»: ничего не нашлось. Нажмите крестик, чтобы увидеть все линии.` : 'Здесь пока нет линий.'));
  for (const o of r.L) {
    const b = el('button'), i = el('i', '', o.n), d = el('div'); i.style.background = o.c; d.append(el('b', '', o.t), el('small', '', o.soon ? SOON : plural(o.s.length, tab === 'bus' ? ['остановка', 'остановки', 'остановок'] : ['станция', 'станции', 'станций']) + (o.ring && tab === 'metro' ? ', кольцо' : ''))); b.append(i, d); b.onclick = () => pick(o); l.append(b); if (!solo && !r.st) continue;
    if (o.note && solo) l.append(el('p', 'tpn', o.note)); const u = el('ul', (o.ring ? 'ring' : '') + (o.soon ? ' soon' : '')); u.style.setProperty('--c', o.c); for (const s of o.s) { const hit = r.st && norm(s).includes(r.st); if (!solo && !hit && !only) continue; const li = el('li', hit ? 'on' : '', s), w = tab === 'bus' ? [] : data[tab].filter(e => e !== o && !e.soon && e.s.includes(s)); if (w.length) li.append(el('small', '', ', пересадка: ' + w.map(e => e.q).join(', '))); u.append(li); } if (u.children.length === 1) u.classList.remove('ring'); l.append(u);
  }
  map(r);
}
function label(s, t, x, y, an, fs, sw = 3) { const two = t.length > 13 && / /.test(t) && tab === 'metro' && !/вокзал/.test(t), e = sv('text', { x, y, 'text-anchor': an, 'font-size': fs, 'stroke-width': sw }, s); (two ? t.split(' ') : [t]).forEach((w, i) => { sv('tspan', { x, dy: i ? fs * .92 : two ? -fs * .42 : 0 }, e).textContent = w; }); }
function map(r) {
  const D = data[tab].filter(l => !r.L.includes(l)); // не выбранные линии остаются бледными, по ним тоже можно нажать
  const s = sv('svg', { role: 'img', 'aria-label': 'Карта: ' + r.L.map(l => l.t).join(', ') }), line = (l, w, o = 0) => sv('polyline', { points: pts(l.p), transform: `translate(${o} ${o})`, fill: 'none', stroke: l.c, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': l.soon ? 'butt' : 'round', ...(l.soon ? { 'stroke-dasharray': '9 5' } : {}) }, s), hit = (l, w) => { const h = sv('polyline', { points: pts(l.p), fill: 'none', stroke: '#000', 'stroke-opacity': 0, 'stroke-width': w, class: 'hit' }, s); h.onclick = () => { if (!moved) pick(l); }; }, is = t => only ? t === only : r.st && norm(t).includes(r.st), SP = [];
  if (tab !== 'bus') {
    const mt = tab === 'metro'; view = mt ? [0, 0, 372, 280] : [0, 0, 332, 250]; sv('path', { d: mt ? 'M-400 84H0C60 66 90 92 150 86S280 74 332 90H732V106H332C280 92 210 104 150 104S60 84 0 100H-400Z' : 'M-400 86H0C90 92 220 72 332 86H732V98H332C220 84 90 104 0 98H-400Z', fill: '#cbe3f0' }, s); for (const l of D) line(l, 5).setAttribute('stroke-opacity', .16); for (const l of r.L.slice().reverse()) line(l, 6); for (const l of D.concat(r.L)) hit(l, 18); if (r.L.length) { const on1 = new Set(r.L.flatMap(l => l.ids)); for (const l of D) for (const k of l.ids) if (!on1.has(k)) { on1.add(k); const a = mt ? M[k][0] : RS[k], P = mt && typeof a === 'number' ? on(a, l.ring || l.tag ? RR : IN) : a; sv('circle', { cx: P[0], cy: P[1], r: 3.5, fill: '#fff', stroke: l.c, 'stroke-width': 2, opacity: .28 }, s); SP.push([P[0], P[1], mt ? sname(k) : k]); } }
    const seen = new Map(); for (const l of r.L) for (const k of l.ids) seen.set(k, (seen.get(k) || []).concat(l));
    for (const [k, A] of seen) {
      const O = A.filter(e => !e.soon), L = O.length ? O : A, big = O.length > 1, t = mt ? sname(k) : k, h = is(t), P = mt ? typeof M[k][0] === 'number' ? on(M[k][0], big ? RR - 2.5 : L[0].ring || L[0].tag ? RR : IN) : M[k][0] : [RS[k][0] + (RS[k][0] !== 110 ? 0 : big ? 3.5 : L[0].n === 'А' ? 7 : 0), RS[k][1]]; sv('circle', { cx: P[0], cy: P[1], r: h ? 8 : big ? 6.5 : 5, fill: h ? '#ffd23a' : '#fff', stroke: big || h ? '#1d2a26' : L[0].c, 'stroke-width': big || h ? 2.5 : 3 }, s); SP.push([P[0], P[1], t]);
      if (!mt) { label(s, t, P[0] + 14, P[1] + 5, 'start', 16); continue; } const d = M[k][1], [x, y] = typeof M[k][0] === 'number' ? on(M[k][0]) : P, was = s.childNodes.length; if (d === 'iu' || d === 'id') label(s, t, x - 12, y + (d === 'iu' ? -5 : 17), 'end', 13); else if (d === 'up') label(s, t, x, y - 9, 'middle', 13); else if (d[0] === 'l') label(s, t, x - 11, y + (d === 'ld' ? 12 : 4), 'end', 13); else if (d === 'dl') label(s, t, x - 9, y + 11, 'end', 13); else if (d === 'in') label(s, t, x - 9, y - 13, 'middle', 13); else label(s, t, x + 11, y + 4, 'start', 13); if (!O.length && !METRO.S[k]) s.childNodes[was].setAttribute('class', 'soon');
    }
    for (const l of r.L) if (l.soon) { const e = sv('text', { x: l.tag[0], y: l.tag[1], 'font-size': 12, 'stroke-width': 3 }, s); e.style.fill = l.c; e.textContent = SOON; } for (const [x, y, t] of SP) spot(s, x, y, 10, t);
  } else {
    const X = [1e9, -1e9], Y = [1e9, -1e9], A = r.L.length ? r.L : data.bus; for (const l of A) for (const [x, y] of l.p) { X[0] = Math.min(X[0], x); X[1] = Math.max(X[1], x); Y[0] = Math.min(Y[0], y); Y[1] = Math.max(Y[1], y); } const k = Math.max((X[1] - X[0]) * 1.16 / 332, (Y[1] - Y[0]) * 1.3 / 250, 1.6); view = [(X[0] + X[1]) / 2 - 166 * k, (Y[0] + Y[1]) / 2 - 125 * k, 332 * k, 250 * k];
    sv('rect', { x: -6000, y: -6000, width: 15000, height: 15000, fill: '#eaf0dd' }, s); sv('rect', { x: fx(492), y: -6000, width: fx(545) - fx(492), height: 15000, fill: '#a9d3ea' }, s); for (const e of net.roads) sv('polyline', { points: pts(e), fill: 'none', stroke: '#fff', 'stroke-width': 3.4 * k, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, s); sv('path', { d: `M-6000 ${XING.rail + 470}H9000`, stroke: '#8b9091', 'stroke-width': 1.6 * k, 'stroke-dasharray': `${5 * k} ${3 * k}` }, s);
    for (const l of D) line(l, 2.4 * k).setAttribute('stroke-opacity', .2); for (const l of D) hit(l, 8 * k);
    r.L.forEach((l, i) => line(l, (r.L.length > 3 ? 2.1 : 4) * k, (i - (r.L.length - 1) / 2) * Math.min(1.9, 7 / r.L.length) * k)); for (const l of r.L) hit(l, 10 * k);
    if (r.L.length > 2 && !r.st) for (const [t, x, y] of [['Северный', 360, 210], ['Светлогорск', 1190, 390], ['Журавлёвка', 1990, 35], ['Заречный', 2270, 330]]) label(s, t, x, y, 'middle', 15 * k, 4 * k); else stops(s, r, k, is);
  }
  s.setAttribute('viewBox', view.join(' ')); const old = ui.m.querySelector('svg'); if (old) old.replaceWith(s); else ui.m.prepend(s);
}
/* Остановки автобуса: подпись ставится туда, где она никого не закрывает; кому места нет, тот остаётся точкой и стоит в списке */
function stops(s, r, k, is) {
  const B = [[view[0] + 240 * k, view[1] + 208 * k, view[0] + 332 * k, view[1] + 250 * k]], free = b => !B.some(c => b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1]), c = document.createElement('canvas').getContext('2d'), P = new Map(), ends = []; c.font = '700 13px ' + FONT; for (const l of r.L) { for (const [t, x, y] of l.xy) P.set(t, [t, x, y, l.c]); const z = l.xy.slice().sort((a, b) => a[1] - b[1]); ends.push(z[0][0], z[z.length - 1][0]); }
  const pr = t => is(t) ? 0 : ends.includes(t) || t === 'Журавлёвка' ? 1 : 2, L = [...P.values()].sort((a, b) => pr(a[0]) - pr(b[0])); for (const [, x, y] of L) B.push([x - 5 * k, y - 5 * k, x + 5 * k, y + 5 * k]);
  for (const [t, x, y, cl] of L) {
    const h = is(t); sv('circle', { cx: x, cy: y, r: (h ? 7 : 4) * k, fill: h ? '#ffd23a' : '#fff', stroke: h ? '#1d2a26' : cl, 'stroke-width': 2.4 * k }, s); spot(s, x, y, 10 * k, t); const w = c.measureText(t).width * k;
    for (const [dx, dy, a] of [[8, 4.5, 'start'], [-8, 4.5, 'end'], [0, -9, 'middle'], [0, 18, 'middle'], [6, -8, 'start'], [-6, -8, 'end'], [6, 17, 'start'], [-6, 17, 'end']]) { const X = x + dx * k, Y = y + dy * k, x0 = a === 'start' ? X : a === 'end' ? X - w : X - w / 2, b = [x0 - k, Y - 10 * k, x0 + w + k, Y + 3 * k]; if (free(b) && b[0] > view[0] + 2 * k && b[2] < view[0] + view[2] - 2 * k && b[1] > view[1] && b[3] < view[1] + view[3]) { B.push(b); label(s, t, X, Y, a, 13 * k, 3.2 * k); break; } }
  }
}
/* ---------- Карту можно тащить, приближать кнопками, колесом и двумя пальцами ---------- */
const put = () => ui.m.querySelector('svg').setAttribute('viewBox', view.join(' ')), scale = () => Math.max(view[2] / ui.m.clientWidth, view[3] / ui.m.clientHeight);
function zoom(f) { const [x, y, w, h] = view, W = Math.max(90, Math.min(6000, w * f)), H = h * W / w; view = [x + (w - W) / 2, y + (h - H) / 2, W, H]; put(); }
function drag(m) {
  const F = new Map(), gap = () => { const [a, b] = [...F.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }; let far = 0;
  m.onpointerdown = e => { if (e.target.closest('button')) return; if (!F.size) { moved = false; far = 0; } F.set(e.pointerId, [e.clientX, e.clientY]); };
  m.onpointermove = e => { const p = F.get(e.pointerId); if (!p) return; if (!e.buttons) { F.delete(e.pointerId); return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (!moved && F.size < 2 && (far = Math.hypot(dx, dy)) < 6) return; if (!moved) { moved = true; } if (!m.hasPointerCapture(e.pointerId)) m.setPointerCapture(e.pointerId); const g = F.size === 2 ? gap() : 0, k = scale() / F.size; F.set(e.pointerId, [e.clientX, e.clientY]); view[0] -= dx * k; view[1] -= dy * k; if (g > 10) zoom(g / Math.max(10, gap())); else put(); };
  m.onpointerup = m.onpointercancel = e => F.delete(e.pointerId); m.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15); }, { passive: false });
}
function page(n) {
  data = { metro: metro(), rail: rail(), bus: bus() }; n.classList.add('tp'); const f = el('div', 'tpf'), i = el('input', 'tfind'), x = el('button', '', '✕'), t = el('div', 'tpt'), m = el('div', 'tpm'), z = el('div', 'tpz'), l = el('div', 'tpl'); i.type = 'text'; i.enterKeyHint = 'search'; i.autocomplete = 'off'; i.placeholder = 'Линия, номер или станция'; i.setAttribute('aria-label', 'Найти линию, номер автобуса или станцию'); x.setAttribute('aria-label', 'Очистить и показать все линии'); ui = { i, x, t, m, l }; q = ''; tab = 'metro';
  /* буквы не должны доходить до игры */ i.onkeydown = i.onkeyup = e => { if (e.key !== 'Escape') e.stopPropagation(); if (e.type === 'keydown' && e.key === 'Enter') { e.preventDefault(); i.blur(); } }; i.oninput = () => { was = []; set(i.value); }; x.onclick = () => { was = []; set(''); }; was = []; const bk = el('button', 'tpback', '‹ Назад'); bk.onclick = back;
  for (const k in MODES) { const b = el('button', '', MODES[k][0]); b.dataset.k = k; b.onclick = () => { if (tab === k) return; if (was.length) { was = []; q = i.value = ''; } tab = k; draw(); }; t.append(b); } for (const [s, k, a] of [['−', 1.4, 'Отдалить'], ['+', 1 / 1.4, 'Приблизить']]) { const b = el('button', '', s); b.setAttribute('aria-label', a); b.onclick = () => zoom(k); z.append(b); }
  f.append(bk, i, x); m.append(z); n.append(el('h2', '', 'Транспорт'), f, t, m, l); drag(m); draw();
}
/* Вся схема для кнопочного телефона: y — год, когда линию откроют, если она ещё не открыта */
function scheme() {
  const Y = CFG.ERAS[CITY.era].year, L = METRO.LINES.slice(), add = (l, y) => { if (!L.some(k => k[0] === l[0])) L.push([...l.slice(0, 3), l[3] === true, y]); }; add(['Кольцевая', '#8a5a3c', ['gorod', 'most', 'orbita', 'zavod', 'yantar', 'zvezda', 'bereg', 'kniga', 'sever'], true], 2014); for (const l of NEW) add(l, SINCE);
  return L.filter(l => SHAPE[l[0]]).map(([n, c, ids, ring, y]) => ({ n, c, ring: !!ring, y: y > Y ? y : 0, s: ids.map(sname), p: SHAPE[n][1], d: ids.map(id => typeof M[id][0] === 'number' ? on(M[id][0], ring ? RR : IN) : M[id][0]) }));
}
window.TRANSPORT = { page, scheme, icon: ['Транспорт', '#2b6ea8', '<path d="M10 37V14l14 13 14-13v23" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><circle cx="10" cy="14" r="5" fill="#ffd23a"/><circle cx="24" cy="27" r="5" fill="#ff8a5c"/><circle cx="38" cy="14" r="5" fill="#7fe0b4"/>'] };
})();
