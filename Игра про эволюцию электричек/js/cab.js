/* Кабина машиниста: пульт своей эпохи, живые приборы, кнопки, дворники и мониторы бокового обзора.
   Вид задаёт kind(): old — пятидесятые и семидесятые, late — девяностые, mid — двухтысячные, neo — экраны. */
(function () {
'use strict';
const T = THREE, { Batch, clamp, lerp, damp } = KIT, V = (x, y, z) => new T.Vector3(x, y, z), F = '"PT Sans Narrow","Arial Narrow",Arial', W = 1536, H = 420, KW = 1536, KH = 132, PW = 1.0;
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
  const pn = new T.Group(), cv = KIT.canvas(W, H, () => 0), PH = PW * H / W, face = plane(PW, PH, cv); pn.position.set(cx, dash + .145, back + .28); pn.rotation.set(-.55, Math.PI, 0, 'YXZ'); const turn = met ? 0 : Math.atan2(cx - px, .93); if (!met) pn.rotation.set(-Math.atan2(.415, Math.hypot(.93, cx - px)), Math.PI + turn, 0, 'YXZ'); // с двухтысячных пульт смотрит прямо на машиниста
  const bx = new T.Mesh(new T.BoxGeometry(PW + .05, PH + .05, .1), new T.MeshLambertMaterial({ color: met ? col : S.edge })); bx.position.z = -.056; pn.add(bx, face); group.add(pn);
  const lip = new T.Mesh(new T.BoxGeometry(PW + .09, .02, .15), bx.material); lip.position.set(0, PH / 2 + .03, .02); pn.add(lip);
  // ряд кнопок под рукой
  const kc = KIT.canvas(KW, KH, () => 0), keys = plane(PW, PW * KH / KW, kc); keys.position.set(cx, dash + .04, back + .095); keys.rotation.set(met ? -1.08 : -.86, Math.PI + turn, 0, 'YXZ'); group.add(keys); b.box(PW + .04, .03, .13, cx, dash + .012, back + .1, S.edge);
  // монитор бокового обзора: поверх правого экрана, картинку даёт game.js
  let side = null; if (neo) { side = new T.Mesh(new T.PlaneGeometry(.322 * PW, .84 * PH), new T.MeshBasicMaterial({ color: '#ffffff' })); side.position.set(PW * .334, 0, .003); side.visible = false; pn.add(side); }
  // расписание на зажиме
  let sheet = null; if (!neo) { sheet = plane(.2, .27, KIT.canvas(300, 405, () => 0)); const sx = Math.min(cx + PW / 2 + .15, dw - .12); sheet.position.set(sx, dash + .17, back + .3); sheet.rotation.set(-.4, Math.PI - .22, 0, 'YXZ'); group.add(sheet); b.box(.23, .3, .015, sx, dash + .165, back + .312, S.edge, .4, -.22); }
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
const box = (x, a, b, w, h, r, c) => { KIT.rr(x, a, b, w, h, r); x.fillStyle = c; x.fill(); };
const fit = (x, s, a, b, w, size, c, bold = 1) => { x.fillStyle = c; KIT.fitText(x, s, a, b, w, size, (bold ? 'bold ' : '') + '$px ' + F); };
/* Стрелочные часы и ряд лампочек: у машин старше 2000 года электронных табло нет */
function clock(x, cx, cy, r, t, S) { x.beginPath(); x.arc(cx, cy, r + 6, 0, 7); x.fillStyle = S.ring; x.fill(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = S.dial; x.fill(); x.strokeStyle = S.ink; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.lineWidth = i % 3 ? 3 : 6; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * .9, cy + Math.sin(a) * r * .9); x.lineTo(cx + Math.cos(a) * r * .74, cy + Math.sin(a) * r * .74); x.stroke(); } const [h, m] = String(t).split(':').map(Number); x.lineCap = 'round'; for (const [v, l, w] of [[(h % 12 + m / 60) / 12, .5, 8], [m / 60, .74, 5]]) { const a = v * Math.PI * 2 - Math.PI / 2; x.lineWidth = w; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * r * l, cy + Math.sin(a) * r * l); x.stroke(); } x.lineCap = 'butt'; x.beginPath(); x.arc(cx, cy, 6, 0, 7); x.fillStyle = S.ink; x.fill(); }
function bulb(x, cx, cy, r, c, on) { x.beginPath(); x.arc(cx, cy, r + 4, 0, 7); x.fillStyle = '#8e979c'; x.fill(); x.save(); if (on) { x.shadowColor = c; x.shadowBlur = 16; } x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = c; x.globalAlpha = on ? 1 : .22; if (!on) { x.fillStyle = '#15181a'; x.globalAlpha = 1; x.fill(); x.fillStyle = c; x.globalAlpha = .22; } x.fill(); x.restore(); }
/* Неподвижная часть доски рисуется один раз */
function base(C, max) {
  const c = KIT.canvas(W, H, (x) => { const S = C.S; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = S.sheet; x.fillRect(0, 0, W, H);
    if (C.k === 'neo') { for (const a of [16, 520, 1024]) { box(x, a, 14, 496, H - 28, 16, '#05080b'); x.lineWidth = 4; x.strokeStyle = '#39444c'; x.stroke(); } return; }
    if (C.k !== 'mid') { x.globalAlpha = .1; for (let i = 0; i < 900; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#000000'; x.fillRect((i * 197.3) % W, (i * 91.7) % H, 5, 2); } x.globalAlpha = 1; } x.lineWidth = 5; x.strokeStyle = S.edge; KIT.rr(x, 8, 8, W - 16, H - 16, 14); x.stroke(); for (const [a, b] of [[28, 28], [W - 28, 28], [28, H - 28], [W - 28, H - 28]]) { x.beginPath(); x.arc(a, b, 9, 0, 7); x.fillStyle = '#a8b0b4'; x.fill(); x.strokeStyle = '#3a4145'; x.lineWidth = 3; x.beginPath(); x.moveTo(a - 5, b - 5); x.lineTo(a + 5, b + 5); x.stroke(); }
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
window.CAB = { build, update, hit, press, monitor, kind, free(C) { if (C && C.side) C.side.material.map = null; } };
})();
