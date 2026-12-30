/* Кабина личных машин: всё, что нажимается. Старые — тумблеры и приёмник с ручками, машины 2000-х — клавиши и магнитола, новая «Волга» — большой экран с навигатором и ряд клавиш.
   Под рулём у всех рычажки поворотников и дворников, на руле сигнал. У машин ДПС ещё пульт спецсигналов.
   NIVA.kit.finish зовёт build(), щиток каждый кадр зовёт update(), нажатие идёт через hit() и press() в те же команды, что кнопки на экране */
(function () {
'use strict';
const T = THREE, { Batch, clamp, damp, rr, fitText } = KIT, DX = .36, F = '"PT Sans Narrow",Arial', $ = id => document.getElementById(id);
const plane = (w, h, px, py) => { const c = KIT.canvas(px, py, () => 0), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return { m: new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t })), c, x: c.getContext('2d'), t, w: px, h: py }; };
const NAME = { lights: 'ФАРЫ', salon: 'САЛОН', hazard: 'АВАР', wipers: 'ДВОРН', fan: 'ОБДУВ', doors: 'ДВЕРЬ', radio: 'РАДИО', phone: 'ТЕЛЕФОН', horn: 'СИГНАЛ', sound: 'ЗВУК', left: '◀', right: '▶', beacon: 'МАЯЧКИ', siren: 'СИРЕНА', quack: 'КРЯКАЛКА', cruise: 'КРУИЗ' };
const HUE = { hazard: '#ff5a48', siren: '#ff5a48', quack: '#ffc64a', beacon: '#4ea3ff', salon: '#ffd98a', left: '#59d36b', right: '#59d36b' };
const state = (a, d) => { const s = GAME.st; switch (a) { case 'left': return d.L ? 1 : 0; case 'right': return d.R ? 1 : 0; case 'hazard': return d.hazard ? d.L ? 1 : .5 : 0; case 'wipers': return +d.wip || 0; case 'doors': return d.door ? 1 : 0; case 'radio': return d.radio ? 1 : 0; case 'siren': return s.siren ? 1 : 0; case 'quack': return s.quack > 3 ? 1 : 0; case 'cruise': return s.cru ? 1 : 0; case 'sound': case 'phone': case 'horn': return 0; } return d[a] ? 1 : 0; };

/* ---------- Детали ---------- */
function build(api, kn, inn, M) {
  const C = { kn, hits: [], sw: [], pads: [], tr: { m: 0, t: 0, top: 0 }, page: 'map', zones: [], next: 0, at: 0 }, neo = kn === 'c50', old = kn === 'old' || kn === 'vaz2106' || kn === 'gaz24', V = (x, y, z) => new T.Vector3(x, y, z);
  const side = (x, y, z, up, turn) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.set(-up, Math.PI + turn, 0, 'YXZ'); inn.add(g); return g; };
  const zone = (g, a, x, y, w, h, z = .03) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ visible: false, side: T.DoubleSide })); m.position.set(x, y, z); m.userData.a = a; g.add(m); C.hits.push(m); return m; };
  /* Тумблер: гайка, рычажок, лампочка и подпись */
  const tumblers = (g, L, w, h) => {
    const p = plane(w, h, 1024, Math.round(1024 * h / w)), b = new Batch(), n = L.length, cw = w / n; b.box(w + .016, h + .016, .024, 0, 0, -.0135, '#15181a'); p.x.fillStyle = old ? '#2f3336' : '#22272b'; p.x.fillRect(0, 0, p.w, p.h); p.x.strokeStyle = '#8b9296'; p.x.lineWidth = 6; p.x.strokeRect(6, 6, p.w - 12, p.h - 12); p.x.textAlign = 'center'; p.x.textBaseline = 'middle'; p.x.fillStyle = '#f0ead6'; L.forEach((a, i) => fitText(p.x, NAME[a], (i + .5) * p.w / n, p.h * .84, p.w / n - 14, 50, 'bold $px ' + F)); p.t.needsUpdate = true; g.add(p.m);
    L.forEach((a, i) => { const x = -w / 2 + (i + .5) * cw, l = new T.Group(), c = new Batch(), lamp = new T.Mesh(new T.CircleGeometry(.0052, 14), new T.MeshBasicMaterial({ color: '#2a2f32' })); b.cyl(.0105, .0105, .008, x, h * .05, .004, '#b9c0c3', 6, Math.PI / 2); c.cyl(.0062, .0042, .034, 0, .017, 0, '#d5dadc', 8); c.ball(.0078, 0, .036, 0, '#e8ecee', 1); l.add(c.mesh(M.trim)); l.position.set(x, h * .05, .006); g.add(l); lamp.position.set(x, h * .36, .0015); g.add(lamp); C.sw.push({ a, l, lamp, k: 0 }); zone(g, a, x, 0, cw, h + .02, .045); }); g.add(b.mesh(M.trim));
  };
  /* Клавиши: каждая утапливается, картинка меняется только вместе с состоянием */
  const keys = (g, L, cols, w, h) => { const rows = Math.ceil(L.length / cols), b = new Batch(); b.box(cols * w + .014, rows * h + .014, .024, 0, 0, -.018, '#0d1012'); g.add(b.mesh(M.trim)); L.forEach((a, i) => { const p = plane(w * .93, h * .9, 160, Math.round(160 * h * .9 / (w * .93))), k = new T.Group(), q = new Batch(), x = (i % cols - (cols - 1) / 2) * w, y = ((rows - 1) / 2 - Math.floor(i / cols)) * h; q.box(w * .93, h * .9, .014, 0, 0, -.0075, '#2a3136'); k.add(q.mesh(M.trim), p.m); k.position.set(x, y, 0); g.add(k); C.pads.push({ a, p, k, was: '' }); zone(g, a, x, y, w, h, .012); }); };
  /* Приёмник: шкала или табло и две ручки */
  const radio = (g, w, h) => { const p = plane(w - .09, h, 640, Math.round(640 * h / (w - .09))), b = new Batch(), kn2 = []; b.box(w, h + .014, .03, 0, 0, -.017, old ? '#8f9699' : '#15181a'); g.add(p.m); for (const s of [-1, 1]) { const q = new T.Group(), c = new Batch(); c.cyl(.017, .019, .02, 0, 0, .01, old ? '#e8e2cf' : '#3a4146', 18, Math.PI / 2); c.box(.003, .013, .004, 0, .008, .021, old ? '#5a2a24' : '#e8ecee'); q.add(c.mesh(M.trim)); q.position.set(s * (w / 2 - .022), 0, 0); g.add(q); kn2.push(q); } g.add(b.mesh(M.trim)); C.rad = { p, kn: kn2, was: '' }; zone(g, 'radioOn', -w / 2 + .022, 0, .044, h + .02); zone(g, 'radioNext', w / 2 - .022, 0, .044, h + .02); zone(g, 'radioPrev', -(w - .09) / 4, 0, (w - .09) / 2, h); zone(g, 'radioNext', (w - .09) / 4, 0, (w - .09) / 2, h); };

  if (neo) {
    const g = side(-.135, 1.128, 1.262, .2, .3), p = plane(.44, .25, 1056, 600), b = new Batch(); b.box(.462, .272, .016, 0, 0, -.0095, '#0b0d0f'); b.box(.05, .1, .06, 0, -.1, -.045, '#15181a'); g.add(b.mesh(M.trim), p.m); C.scr = p; C.touch = p.m; p.m.userData.a = 'screen'; C.hits.push(p.m);
    keys(side(-.135, .93, 1.235, .62, .3), ['left', 'hazard', 'right', 'horn', 'doors', 'lights', 'salon', 'wipers', 'fan', 'radio'], 5, .084, .05);
  } else if (old) { tumblers(side(-.14, .957, 1.238, .3, .3), ['lights', 'salon', 'hazard', 'wipers', 'fan', 'doors'], .46, .078); radio(side(-.13, .868, 1.24, .42, .3), .3, .05); }
  else { keys(side(-.14, .962, 1.235, .3, .3), ['lights', 'salon', 'hazard', 'wipers', 'fan', 'doors'], 6, .076, .058); radio(side(-.135, .87, 1.232, .42, .3), .33, .062); }

  /* Рычажки под рулём и сигнал на руле */
  C.stalk = [1, -1].map(s => { const g = new T.Group(), b = new Batch(); b.cyl(.0058, .0075, .17, s * .15, 0, 0, '#1b1e20', 8, 0, 0, Math.PI / 2); b.box(.055, .017, .015, s * .245, 0, 0, old ? '#ded8c6' : '#33393d'); g.add(b.mesh(M.trim)); g.position.set(DX, .975, 1.185); inn.add(g); const f = new T.Group(); f.position.copy(g.position); f.rotation.y = Math.PI; inn.add(f); if (s > 0) { zone(f, 'right', -.24, .045, .1, .075, .02); zone(f, 'left', -.24, -.035, .1, .075, .02); } else zone(f, 'wipers', .24, 0, .1, .13, .02); return g; });
  { const f = new T.Group(); f.position.set(DX, .93, 1.13); f.rotation.set(-.42, Math.PI, 0, 'YXZ'); inn.add(f); const m = new T.Mesh(new T.CircleGeometry(.062, 18), new T.MeshBasicMaterial({ visible: false })); m.position.z = .03; m.userData.a = 'horn'; f.add(m); C.hits.push(m); }
  /* Пульт спецсигналов появляется, когда машина становится патрульной */
  C.duty = () => { const on = !!api.dps, L = api.hasQuack ? ['beacon', 'siren', 'quack'] : ['beacon', 'siren']; if (on === !!C.dg) return; if (!on) { inn.remove(C.dg); KIT.dispose(C.dg); C.hits = C.hits.filter(h => h.userData.g !== C.dg); C.sw = C.sw.filter(q => !q.duty); C.pads = C.pads.filter(q => !q.duty); C.dg = null; return; } const n = [C.hits.length, C.sw.length, C.pads.length], g = side(-.12, neo ? .815 : .79, neo ? 1.2 : 1.215, .62, .3); C.dg = g; if (old) tumblers(g, L, .2, .07); else keys(g, L, L.length, .1, .056); for (const h of C.hits.slice(n[0])) h.userData.g = g; for (const q of C.sw.slice(n[1])) q.duty = 1; for (const q of C.pads.slice(n[2])) q.duty = 1; };
  api.cab.ctl = C; void V; return C;
}

/* ---------- Каждый кадр из кабины ---------- */
function update(api, d) {
  const C = api.cab.ctl; if (!C) return; C.duty(); const now = performance.now(), dt = clamp((now - C.at) / 1000, 0, .1); C.at = now; C.d = d; const v = Math.abs(GAME.st.v); if (!GAME.paused && v > .2) { C.tr.m += v * dt; C.tr.t += dt; C.tr.top = Math.max(C.tr.top, v); }
  for (const q of C.sw) { const s = state(q.a, d); q.k = damp(q.k, s ? 1 : 0, 16, dt); q.l.rotation.x = Math.PI / 2 + .5 - q.k; q.lamp.material.color.set(s >= 1 ? HUE[q.a] || '#59d36b' : '#2a2f32'); }
  for (const q of C.pads) { const s = state(q.a, d); q.k.position.z = q.t && now - q.t < 150 ? -.007 : 0; if (s === q.was) continue; q.was = s; face(q.p, q.a, s); }
  C.stalk[0].rotation.z = damp(C.stalk[0].rotation.z, GAME.st.turn * .2, 14, dt); C.stalk[1].rotation.z = damp(C.stalk[1].rotation.z, (+d.wip || 0) * .09, 14, dt);
  if (C.rad) { const s = d.radio || '', w = GAME.save.radio; C.rad.kn[0].rotation.z = s ? -.9 : .9; C.rad.kn[1].rotation.z = -(w < 0 ? 0 : w) * .8; if (s + w !== C.rad.was) { C.rad.was = s + w; tuner(C, s, w); } }
  if (C.scr && now > C.next) { C.next = now + (C.page === 'map' ? 110 : 250); screen(C, d); }
}
function face(p, a, s) {
  const x = p.x, on = s >= 1, c = HUE[a] || '#7cc7f2', W = p.w, H = p.h; x.fillStyle = on ? '#3b464d' : '#272e33'; x.fillRect(0, 0, W, H); x.strokeStyle = '#4c575e'; x.lineWidth = 5; x.strokeRect(3, 3, W - 6, H - 6); x.fillStyle = on ? c : s ? '#6b5230' : '#12171a'; x.fillRect(W * .25, H - 20, W * .5, 9); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = on ? c : '#e8ecee'; const wide = a === 'left' || a === 'right'; fitText(x, a === 'wipers' && s ? NAME[a] + ' ' + s : NAME[a], W / 2, H * .43, W - 18, wide ? 62 : 44, 'bold $px ' + F); p.t.needsUpdate = true;
}
function tuner(C, s, w) {
  const p = C.rad.p, x = p.x, W = p.w, H = p.h, old = C.kn === 'old' || C.kn === 'vaz2106' || C.kn === 'gaz24', n = RADIO.WAVES.length; x.textAlign = 'center'; x.textBaseline = 'middle'; if (old) { x.fillStyle = s ? '#f0dfa8' : '#8f8668'; x.fillRect(0, 0, W, H); x.fillStyle = '#3a3222'; for (let i = 0; i <= 40; i++) x.fillRect(20 + i * (W - 40) / 40, 8, 3, i % 5 ? 14 : 28); fitText(x, s || 'приёмник выключен', W / 2, H * .66, W - 40, 56, 'bold $px ' + F); if (s) { x.fillStyle = '#c23a30'; x.fillRect(40 + (W - 80) * (w + .5) / n, 0, 6, H); } }
  else { x.fillStyle = '#0a1512'; x.fillRect(0, 0, W, H); x.fillStyle = s ? '#5dffb0' : '#26463a'; fitText(x, s || 'РАДИО ВЫКЛ', W / 2, H * .52, W - 40, 74, 'bold $px ' + F); } p.t.needsUpdate = true;
}

/* ---------- Экран новой «Волги» ---------- */
const TABS = [['map', 'Карта'], ['radio', 'Радио'], ['car', 'Машина']], TW = 170, near = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function turnOf(P, i) { if (!P || !P[i]) return null; const g = k => Math.atan2(P[k + 1].x - P[k].x, P[k + 1].z - P[k].z); let m = 0; const h0 = i + 1 < P.length ? g(i) : 0; for (let k = i + 1; k < P.length - 1; k++) { m += Math.hypot(P[k].x - P[k - 1].x, P[k].z - P[k - 1].z); let e = k, s = 0; while (e < P.length - 1 && s < 16) { s += Math.hypot(P[e + 1].x - P[e].x, P[e + 1].z - P[e].z); e++; } const q = near(g(Math.max(k, e - 1)), g(k - 1)); if (Math.abs(q) > .7) return { m, s: q > 0 ? 'налево' : 'направо', q: q > 0 ? -1 : 1 }; if (m > 900) break; } void h0; return { m: P[i].left || m, s: '', q: 0 }; }
const km = m => m > 950 ? (m / 1000).toFixed(1).replace('.', ',') + ' км' : Math.max(10, Math.round(m / 10) * 10) + ' м';
let lines = null, linesN = 0;
function roads() { if (lines && linesN === CITY.edges.length) return lines; linesN = CITY.edges.length; return lines = CITY.edges.map(([a, b]) => { const L = CITY.edge(a, b).L, hw = CITY.isHw(a, b), n = Math.max(6, Math.round(L / 14)), p = []; let r = 0; for (let i = 0; i <= n; i++) p.push(CITY.at(a, b, L * i / n)); const c = p[n >> 1]; for (const q of p) r = Math.max(r, Math.hypot(q.x - c.x, q.z - c.z)); return { p, c, r, hw }; }); }
function button(C, X, Y, w, h, s, a, on) { const x = C.scr.x; rr(x, X, Y, w, h, 18); x.fillStyle = on ? '#e9ac1c' : '#24415a'; x.fill(); x.fillStyle = on ? '#1a1e20' : '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; fitText(x, s, X + w / 2, Y + h / 2 + 3, w - 24, 46, 'bold $px ' + F); C.zones.push([X, Y, w, h, a]); }
function screen(C, d) {
  const { x, w: W, h: H } = C.scr, th = H / 3; C.zones.length = 0; x.fillStyle = '#0d151c'; x.fillRect(0, 0, W, H); if (C.page === 'map') map(C, d, TW, 0, W - TW, H); x.fillStyle = '#0d151c'; x.fillRect(0, 0, TW, H);
  TABS.forEach(([k, n], i) => { const on = C.page === k; x.fillStyle = on ? '#e9ac1c' : '#1c2a35'; rr(x, 8, i * th + 8, TW - 18, th - 16, 16); x.fill(); x.fillStyle = on ? '#1a1e20' : '#e8eef2'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 44px ' + F; x.fillText(n, TW / 2 - 1, i * th + th / 2 + 3); C.zones.push([0, i * th, TW, th, 'page:' + k]); });
  const X = TW + 24, A = W - TW - 48;
  if (C.page === 'radio') { x.textAlign = 'left'; x.fillStyle = '#9fb3c1'; x.font = '40px ' + F; x.fillText('Радио', X, 60); x.fillStyle = '#fff'; fitText(x, d.radio || 'Выключено', X, 150, A, 92, 'bold $px ' + F); const n = RADIO.WAVES, b = (A - 16) / 2; n.slice(0, 4).forEach((q, i) => button(C, X + (i % 2) * (b + 16), 225 + (i >> 1) * 106, b, 90, q.name, 'wave:' + i, GAME.save.radio === i)); const c = (A - 32) / 3; button(C, X, H - 116, c, 92, '◀', 'radioPrev'); button(C, X + c + 16, H - 116, c, 92, d.radio ? 'Выключить' : 'Включить', 'radioOn', !d.radio); button(C, X + (c + 16) * 2, H - 116, c, 92, '▶', 'radioNext'); }
  if (C.page === 'car') { const t = C.tr; [['Поездка', (t.m / 1000).toFixed(1).replace('.', ',') + ' км'], ['Средняя скорость', Math.round(t.t > 1 ? t.m / t.t * 3.6 : 0) + ' км/ч'], ['Наибольшая', Math.round(t.top * 3.6) + ' км/ч']].forEach(([a, b], i) => { const y = 52 + i * 68; x.textAlign = 'left'; x.fillStyle = '#9fb3c1'; x.font = '42px ' + F; x.fillText(a, X, y); x.textAlign = 'right'; x.fillStyle = '#fff'; x.font = 'bold 52px ' + F; x.fillText(b, W - 24, y); }); const c = (A - 32) / 3; [['Фары', 'lights'], ['Салон', 'salon'], ['Дворники', 'wipers'], ['Обдув', 'fan'], ['Круиз', 'cruise'], ['Обнулить', 'zero']].forEach(([s, a], i) => button(C, X + (i % 3) * (c + 16), 250 + (i / 3 | 0) * 112, c, 96, s, a, a !== 'zero' && state(a, d) > 0)); x.textAlign = 'left'; x.fillStyle = '#9fb3c1'; x.font = '40px ' + F; x.fillText(d.clock, X, H - 62); x.textAlign = 'right'; x.fillText('До ' + d.lim + ' км/ч', W - 24, H - 62); }
  C.scr.t.needsUpdate = true;
}
function map(C, d, X, Y, A, H) {
  const x = C.scr.x, st = GAME.st, z = Math.abs(st.v) > 17 ? 1.15 : 1.75, cx = X + A / 2, cy = H * .66, s = Math.sin(st.h), c = Math.cos(st.h), far = 620 / z, P = GAME.path, I = GAME.pathIdx; x.save(); x.beginPath(); x.rect(X, Y, A, H); x.clip(); x.fillStyle = '#18242e'; x.fillRect(X, Y, A, H); x.translate(cx, cy); /* вперёд — вверх, направо — вправо */ const q = p => { const a = p.x - st.x, b = p.z - st.z; return [(-a * c + b * s) * z, -(a * s + b * c) * z]; }, draw = (L, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); L.forEach((p, i) => { const [a, b] = q(p); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.stroke(); }; x.lineCap = x.lineJoin = 'round';
  const R = roads().filter(r => Math.hypot(r.c.x - st.x, r.c.z - st.z) < far + r.r); for (const r of R) draw(r.p, '#0c1319', r.hw ? 42 : 36); for (const r of R) draw(r.p, r.hw ? '#7a6a3a' : '#4d6172', r.hw ? 34 : 28); if (P && P[I]) draw(P.slice(I), '#ffd23a', 13);
  const dot = (p, col, r) => { const [a, b] = q(p); x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 4; x.strokeStyle = '#0c1319'; x.stroke(); }; for (const p of TAXI.dots()) dot(p, p.c, 15); const t = GAME.target(); if (t) { const p = CITY.point(t, CITY.laneOf(t)); dot(p, '#ffd23a', 17); }
  x.fillStyle = '#fff'; x.strokeStyle = '#0c1319'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, -30); x.lineTo(22, 22); x.lineTo(0, 10); x.lineTo(-22, 22); x.closePath(); x.fill(); x.stroke(); x.restore();
  x.textBaseline = 'middle'; if (t && P && P[I]) { const n = turnOf(P, I); x.fillStyle = '#1f6b46ee'; rr(x, X + 12, 12, A - 24, 96, 18); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'left'; const f = n && n.s; x.font = 'bold 74px ' + F; x.fillText(f ? n.q > 0 ? '↱' : '↰' : '↑', X + 34, 62); fitText(x, f ? `Через ${km(n.m)} ${n.s}` : 'Прямо до места', X + 116, 62, A - 150, 56, 'bold $px ' + F); }
  x.fillStyle = '#0d151ce8'; x.fillRect(X, H - 92, A, 92); x.textAlign = 'left'; x.fillStyle = '#fff'; const I2 = GAME.hudInfo(), bw = 200; fitText(x, t ? t.name || 'Точка на карте' : I2 && I2.name && I2.name !== '…' ? I2.name : 'Свободная поездка', X + 22, H - 60, A - bw - 60, 44, 'bold $px ' + F); x.fillStyle = '#9fb3c1'; x.font = '34px ' + F; x.fillText(t && P && P[I] ? 'Осталось ' + km(P[I].left) : d.clock, X + 22, H - 22); button(C, W0(C) - bw - 14, H - 82, bw, 72, GAME.bus.dps ? 'Смена' : 'Куда?', 'phone');
}
const W0 = C => C.scr.w;

/* ---------- Нажатия ---------- */
function hit(bus, ray) { const C = bus.cab && bus.cab.ctl; if (!C) return null; const h = ray.intersectObjects(C.hits, false)[0]; if (!h) return null; if (h.object !== C.touch) return h.object.userData.a; const X = h.uv.x * C.scr.w, Y = (1 - h.uv.y) * C.scr.h, z = C.zones.find(q => X >= q[0] && X <= q[0] + q[2] && Y >= q[1] && Y <= q[1] + q[3]); return z ? z[4] : null; }
function press(bus, a) {
  const C = bus.cab.ctl, A = GAME.act; if (!C || !a) return; for (const q of C.pads) if (q.a === a) q.t = performance.now(); C.next = 0; if (a.startsWith('page:')) { C.page = a.slice(5); SND.tick(true); return; } if (a === 'zero') { C.tr = { m: 0, t: 0, top: 0 }; SND.tick(true); return; }
  if (a.startsWith('wave:')) { const n = +a.slice(5); if (GAME.save.radio < 0) A.radioOn(); for (let i = 0; i < RADIO.WAVES.length && GAME.save.radio !== n; i++) A.radioNext(); return; } if (A[a]) { A[a](); if (!/^(horn|quack|doors|phone|beacon|wipers|fan)$/.test(a)) SND.tick(true); }
}
window.CARCAB = { build, update, hit, press }; void $;
})();
