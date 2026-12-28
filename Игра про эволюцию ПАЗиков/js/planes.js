/* Самолёты по фотографиям: Аэрофлот, S7, «Победа», «Россия», «Уральские авиалинии» и советский Ту-154.
   Нос смотрит в +z, колёса стоят на y = 0. Файл одинаковый в играх про автобусы и электрички. */
(function () {
'use strict';
const T = THREE, { Batch, rng } = KIT, Q = Math.PI / 2, cache = {};
/* ---------- Окраска: один холст, сверху борт с носом вправо, снизу с носом влево ---------- */
const W = 2048, H = 1024, HH = H / 2, Z = 21, YT = 12.8, KX = W / (2 * Z), KY = HH / YT;
const uv = (z, y, left) => [(left ? Z - z : z + Z) / (2 * Z), 1 - (YT - y) / YT / 2 - (left ? .5 : 0)];
const F = '"Arial Black", Arial, sans-serif', DARK = '#1c2730';
function side(c, left) {
  const X = z => (left ? Z - z : z + Z) * KX, Y = y => (YT - y) * KY + (left ? HH : 0);
  const S = {
    poly(col, p) { c.fillStyle = col; c.beginPath(); p.forEach(([z, y], i) => i ? c.lineTo(X(z), Y(y)) : c.moveTo(X(z), Y(y))); c.closePath(); c.fill(); },
    rect(col, z0, y0, z1, y1) { c.fillStyle = col; c.fillRect(Math.min(X(z0), X(z1)), Y(y1), Math.abs(z1 - z0) * KX, (y1 - y0) * KY); },
    /* волна от хвоста к носу: список [z, низ, верх] */
    band(col, p) { c.fillStyle = col; c.beginPath(); c.moveTo(X(p[0][0]), Y(p[0][2])); const run = (a, k) => { for (let i = 1; i < a.length; i++) { const m = (a[i - 1][0] + a[i][0]) / 2; c.bezierCurveTo(X(m), Y(a[i - 1][k]), X(m), Y(a[i][k]), X(a[i][0]), Y(a[i][k])); } }; run(p, 2); const r = p.slice().reverse(); c.lineTo(X(r[0][0]), Y(r[0][1])); run(r, 1); c.closePath(); c.fill(); },
    disc(col, z, y, r) { c.fillStyle = col; c.beginPath(); c.ellipse(X(z), Y(y), r * KX, r * KY, 0, 0, 7); c.fill(); },
    /* надпись: z — середина, h — высота букв, w — длина в метрах */
    text(s, z, y, h, w, col, st = 'bold') { c.save(); c.translate(X(z), Y(y)); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${st} 100px ${F}`; const m = c.measureText(s).width; c.scale(w * KX / m, h * KY / 72); c.fillText(s, 0, 4); c.restore(); },
    dots(col, n, f, seed) { const r = rng(seed); c.fillStyle = col; for (let i = 0; i < n; i++) { const q = f(r); if (!q) continue; const a = q[2] * KX, b = q[2] * KY; c.beginPath(); c.moveTo(X(q[0]), Y(q[1]) - b); c.lineTo(X(q[0]) + a, Y(q[1])); c.lineTo(X(q[0]), Y(q[1]) + b); c.lineTo(X(q[0]) - a, Y(q[1])); c.fill(); } }
  };
  return S;
}
const flag = (s, z, y, w, h) => { s.rect('#ffffff', z - w / 2, y + h / 6, z + w / 2, y + h / 2); s.rect('#1f4fa3', z - w / 2, y - h / 6, z + w / 2, y + h / 6); s.rect('#d1281f', z - w / 2, y - h / 2, z + w / 2, y - h / 6); };
const NAVY = '#14264f', RED = '#d8232a', URAL = '#1b3f8f', POB = '#0a63b8', LIME = '#b9d41e', LEAF = '#4fa62f';
const tu = rus => ({ kind: 'tu', body: '#eef0ee', wing: '#c3c9cc', engine: '#eceeed', tip: '#c3c9cc',
  paint(s) {
    s.rect('#c3c9cc', -Z, 0, Z, 3.05); s.rect('#1d4c9c', -17, 3.95, 17.2, 4.55); s.poly('#1d4c9c', [[17, 4.55], [17, 3.95], [19.2, 3.75]]); s.rect('#1d4c9c', -17, 3.62, 16.8, 3.74);
    s.text('АЭРОФЛОТ', 8.4, 5.02, .55, 6.2, '#1d4c9c', 'italic bold'); s.rect('#1d4c9c', 11.9, 4.98, 13.4, 5.06);
    if (rus) flag(s, -17.2, 9.6, 1.9, 1.15); else { s.rect('#cf2a20', -18.2, 9, -16.2, 10.2); s.rect('#f2c230', -17.9, 9.75, -17.65, 10); } s.text(rus ? 'RA-85639' : 'СССР-85639', -16.2, 7.6, .5, 2.6, '#1d2c48');
  } });
const SET = {
  aeroflot: { body: '#c9ced3', wing: '#b4bbc1', engine: '#c3c9ce', tip: '#e2571e',
    paint(s) {
      s.poly(NAVY, [[-Z, 0], [-Z, 6.1], [-14, 3.3], [-9, 2.72], [15, 2.62], [18.6, 3], [Z, 3], [Z, 0]]); s.band('#e2571e', [[-18, 4.9, 5.1], [-11, 2.95, 3.12], [0, 2.7, 2.83], [14.5, 2.62, 2.72]]);
      s.rect(NAVY, -Z, 6.05, -9.5, YT); s.band('#f2f4f6', [[-19.4, 8.9, 10.1], [-16.6, 8.15, 9.5], [-13, 7.6, 8.3]]); s.band('#2f6bc0', [[-19.4, 7.9, 8.9], [-16.6, 7.15, 8.17], [-12.4, 6.9, 7.6]]); s.band('#d8332a', [[-19.4, 6.9, 7.9], [-16.6, 6.2, 7.17], [-11.6, 6.1, 6.9]]);
      s.text('АЭРОФЛОТ', 8.6, 5.12, .56, 5.6, NAVY); s.text('Russian Airlines', 8.6, 4.76, .19, 3, NAVY); flag(s, 14.3, 5.1, .8, .42);
    } },
  s7: { body: LIME, wing: '#c9cfc9', engine: LEAF, lip: '#d9dee0', tip: LIME,
    paint(s) {
      s.band(LEAF, [[-Z, 0, 4.4], [-13, 0, 3.7], [0, 0, 3.1], [12, 0, 2.7], [18.6, 0, 3.1]]); s.rect(LIME, -Z, 6.05, -9.5, YT);
      for (let i = 0; i < 9; i++) { const z = -13.4 + i * 1.32, h = 1.5 + (i * 7 % 4) * .12, y = 3.1; s.disc(LEAF, z, y + h + .16, .17); s.poly(LEAF, [[z - .32, y + h - .1], [z + .32, y + h - .1], [z + .2, y + .8], [z + .3, y], [z - .3, y], [z - .2, y + .8]]); s.poly(LEAF, [[z + .3, y + h - .1], [z + .66, y + h - .75 + (i % 3) * .5], [z + .54, y + h - .85 + (i % 3) * .5], [z + .2, y + h - .35]]); }
      s.disc(RED, -16.4, 9.3, 1.3); s.text('S7', -16.4, 9.25, 1.15, 1.7, '#ffffff', 'italic bold'); s.disc(RED, 11.6, 4.0, .78); s.text('S7', 11.6, 3.97, .66, 1, '#ffffff', 'italic bold'); s.text('S7 Airlines', 8.4, 3.75, .42, 3.7, RED);
    } },
  pobeda: { body: '#f4f6f8', wing: '#c3c9cd', engine: POB, tip: '#1c86cf',
    paint(s) {
      s.rect('#dfe5ea', -Z, 0, Z, 2.35); s.rect(POB, -Z, 6.05, -9.5, YT); s.poly(POB, [[-19.6, 6.1], [-10.6, 6.1], [-12.4, 5.3], [-15.2, 4.2], [-19.6, 4.6]]);
      s.disc('rgba(70,170,235,.75)', -17.3, 7.2, 1.5); s.disc('rgba(120,200,245,.6)', -14.6, 6.4, 1.35); s.disc('rgba(40,140,215,.8)', -12.2, 5.7, 1);
      s.text('победа', 8.9, 5.1, .66, 4.4, POB); for (let i = 0; i < 3; i++) s.disc(['#0a63b8', '#1c86cf', '#58b4e8'][i], 11.65 + i * .5 * 1, 5.04, .2);
    }, left(s) { s.rect('#f4f6f8', 4, 4.72, 14, 5.5); s.text('победа', 10.4, 5.1, .66, 4.4, POB); for (let i = 0; i < 3; i++) s.disc(['#0a63b8', '#1c86cf', '#58b4e8'][i], 7.7 - i * .5, 5.04, .2); } },
  rossiya: { body: '#f3f4f5', wing: '#c3c9cd', engine: '#d9202e', tip: '#d9202e',
    paint(s) {
      const R = '#d9202e'; s.poly(R, [[-Z, 0], [-Z, 6.4], [-9, 6.4], [-8, 4.4], [-1, 2.9], [7, 2.2], [8, 0]]); s.rect('#f3f4f5', -Z, 6.05, -9.5, YT); s.poly(R, [[-20, 6], [-20, 8.1], [-15, 8.1], [-10, 6]]);
      s.dots(R, 1500, r => { const z = -9 + r() * 15, y = 2.2 + r() * 3.7, k = (z + 9) / 15 + (y - 2.2) / 9; return r() > k * 1.05 ? [z, y, .1 + .12 * (1 - Math.min(1, k))] : null; }, 5); s.dots(R, 1100, r => { const y = 8 + r() * 4, k = (y - 8) / 4; return r() > k * .9 ? [-20 + r() * 8, y, .12 + .12 * (1 - k)] : null; }, 9); s.dots('#ffffff', 420, r => { const z = -16 + r() * 13, y = 3 + r() * 4; return [z, y, .07]; }, 3);
      s.rect('#f3f4f5', 5.8, 4.72, 13.4, 5.5); s.text('РОССИЯ', 9.6, 5.1, .6, 4.6, R);
    } },
  ural: { body: '#f5f7f9', wing: '#c3c9cd', engine: '#e9edf0', tip: URAL,
    paint(s) {
      s.band(URAL, [[-Z, 0, 6.6], [-15, 0, 5], [-10, 0, 2.9], [0, 0, 2.35], [14, 0, 2.2]]); s.poly(URAL, [[-20, 6], [-20, 8.4], [-10, 6]]); s.band(URAL, [[-20, 10.6, 13], [-16, 10.9, 13], [-13, 11.6, 13]]);
      s.band(RED, [[-19.4, 8.5, 9], [-17, 8.9, 9.8], [-14.6, 8.2, 8.7]]); s.band('#3f86d6', [[-19.4, 9.3, 9.7], [-17, 10, 10.5], [-14.4, 9.1, 9.5]]);
      s.text('УРАЛЬСКИЕ АВИАЛИНИИ', 5.2, 5.1, .5, 8.2, URAL); s.band(RED, [[10.6, 4.95, 5.1], [11.7, 5.1, 5.4], [12.8, 4.95, 5.05]]); s.band('#3f86d6', [[10.6, 4.72, 4.84], [11.7, 4.78, 5.02], [12.8, 4.7, 4.8]]);
    } },
  sssr: tu(false), rus: tu(true)
};
function texture(L) {
  const t = KIT.tex(W, H, c => {
    c.fillStyle = L.body; c.fillRect(0, 0, W, H);
    for (const left of [false, true]) {
      const s = side(c, left), tu = L.kind === 'tu'; c.save(); c.beginPath(); c.rect(0, left ? HH : 0, W, HH); c.clip(); L.paint(s); if (left && L.left) L.left(s);
      // окна, двери, стёкла кабины
      const y = 4.25, doors = tu ? [13.6, 3.2] : [14.1, -11.9], ink = L.body === LIME ? '#4c7a22' : '#8d979d';
      for (let z = tu ? -9.5 : -10.9; z < 13; z += .62) if (doors.every(d => Math.abs(z - d) > .8) && !(L.body === LIME && Math.abs(z - 11.6) < .95)) { c.fillStyle = DARK; KIT.rr(c, (left ? Z - z : z + Z) * KX - 6, (YT - y) * KY - 7 + (left ? HH : 0), 12, 15, 5); c.fill(); }
      c.strokeStyle = ink; c.lineWidth = 2.5; for (const z of doors) { KIT.rr(c, (left ? Z - z : z + Z) * KX - 20, (YT - 4.95) * KY + (left ? HH : 0), 40, 74, 7); c.stroke(); }
      s.poly(DARK, tu ? [[16.1, 4.95], [17, 4.72], [17.35, 4.32], [15.9, 4.4]] : [[15.75, 5.05], [16.75, 4.78], [17.3, 4.25], [15.5, 4.3]]); s.rect(L.body, 16.42, 4.2, 16.5, 5); s.rect(L.body, 15.98, 4.2, 16.04, 5.1);
      c.restore(); c.fillStyle = '#ffffff'; c.fillRect(1500, 0, 260, 90);
    }
  }); t.anisotropy = 8; return t;
}
/* ---------- Форма ---------- */
const WHITE = [1630 / W, 1 - 45 / H];
function build(L) {
  const b = new Batch(), tuT = L.kind === 'tu', c = new T.Color(), white = '#ffffff';
  const vert = (p, n, u, col) => { b.p.push(...p); b.n.push(...n); c.set(col); b.c.push(c.r, c.g, c.b); b.u.push(...u); };
  /* крашеная деталь: треугольник с окраской борта */
  const tri = (P, n, left) => { const [a, d, e] = P, cx = (d[1] - a[1]) * (e[2] - a[2]) - (d[2] - a[2]) * (e[1] - a[1]), cy = (d[2] - a[2]) * (e[0] - a[0]) - (d[0] - a[0]) * (e[2] - a[2]), cz = (d[0] - a[0]) * (e[1] - a[1]) - (d[1] - a[1]) * (e[0] - a[0]), N = n(a); const o = cx * N[0] + cy * N[1] + cz * N[2] < 0 ? [0, 2, 1] : [0, 1, 2]; for (const i of o) vert(P[i], n(P[i]), uv(P[i][2], P[i][1], left), white); };
  /* всё остальное красится цветом, а холст там белый */
  const part = (g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const n = b.u.length; b.at(g, col, x, y, z, rx, ry, rz); for (let i = n; i < b.u.length; i += 2) { b.u[i] = WHITE[0]; b.u[i + 1] = WHITE[1]; } };
  // фюзеляж: сечения [z, радиус, высота середины]
  const R = tuT ? [[20.2, .03, 3.5], [19.8, .32, 3.52], [18.8, .75, 3.58], [17.6, 1.2, 3.7], [16.2, 1.6, 3.82], [14.6, 1.86, 3.9], [13, 1.95, 3.9], [-9, 1.95, 3.9], [-12, 1.85, 4], [-15, 1.5, 4.35], [-17.5, 1, 4.85], [-19.3, .62, 5.2], [-19.5, .03, 5.2]]
    : [[18.7, .03, 3.5], [18.5, .42, 3.52], [18, .85, 3.57], [17.2, 1.22, 3.65], [16.1, 1.58, 3.77], [14.7, 1.84, 3.87], [13, 1.95, 3.9], [-8, 1.95, 3.9], [-11, 1.82, 4.04], [-14, 1.42, 4.42], [-16.8, .85, 4.92], [-18.7, .38, 5.25], [-18.9, .03, 5.27]];
  const N = 12; for (const s of [1, -1]) for (let i = 0; i < R.length - 1; i++) {
    const slope = k => { const a = R[Math.max(0, k - 1)], d = R[Math.min(R.length - 1, k + 1)]; return (a[1] - d[1]) / (d[0] - a[0]); }, at = (k, j) => { const a = -Q + Math.PI * j / N, [z, r, y] = R[k]; return { p: [s * Math.cos(a) * r, y + Math.sin(a) * r, z], n: new T.Vector3(s * Math.cos(a), Math.sin(a), slope(k) * (k === 0 || k === R.length - 1 ? 3 : 1)).normalize().toArray() }; };
    for (let j = 0; j < N; j++) { const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], left = s > 0; for (const o of s < 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) vert(q[o].p, q[o].n, uv(q[o].p[2], q[o].p[1], left), white); }
  }
  // киль и другие плоские вертикальные детали
  const slab = (P, w) => { for (const s of [1, -1]) for (const t of T.ShapeUtils.triangulateShape(P.map(q => new T.Vector2(...q)), [])) tri(t.map(i => [s * w, P[i][1], P[i][0]]), () => [s, 0, 0], s > 0); for (let i = 0; i < P.length; i++) { const a = P[i], d = P[(i + 1) % P.length], nz = d[1] - a[1], ny = a[0] - d[0], l = Math.hypot(nz, ny) || 1, area = P.reduce((v, q, k) => { const e = P[(k + 1) % P.length]; return v + q[0] * e[1] - e[0] * q[1]; }, 0), g = area > 0 ? 1 : -1, n = () => [0, ny / l * g, nz / l * g]; tri([[w, a[1], a[0]], [w, d[1], d[0]], [-w, d[1], d[0]]], n, true); tri([[w, a[1], a[0]], [-w, d[1], d[0]], [-w, a[1], a[0]]], n, true); } };
  slab(tuT ? [[-10.8, 5.6], [-13.6, 6.6], [-17, 11.2], [-19.9, 11.3], [-19.2, 5.2]] : [[-10.2, 5.65], [-12.4, 6.5], [-16.4, 12], [-18.7, 12], [-18.2, 5.3]], .17);
  /* крыло: корень и конец [перед, зад, высота, вынос, толщина] */
  const wing = (s, a, d, col) => { const g = new T.BoxGeometry(1, 1, 1, 1, 1, 1).toNonIndexed(), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const e = P.getX(i) * s > 0 ? d : a; P.setXYZ(i, s * e[3], e[2] + P.getY(i) * e[4], P.getZ(i) > 0 ? e[0] : e[1]); } g.computeVertexNormals(); part(g, col); };
  const nac = (x, y, z, r, l, col) => { part(new T.CylinderGeometry(r, r * .74, l, 18), col, x, y, z, Q); part(new T.TorusGeometry(r * .93, r * .12, 6, 18), L.lip || '#dde1e4', x, y, z + l / 2); part(new T.CircleGeometry(r * .9, 18), '#15181a', x, y, z + l / 2 + .03); part(new T.ConeGeometry(r * .3, r * .5, 10), '#8d959a', x, y, z + l / 2 + .16, Q); part(new T.CylinderGeometry(r * .6, r * .42, l * .3, 14), '#5b6165', x, y, z - l * .62, Q); };
  const wheel = (x, z, r, w) => { part(new T.CylinderGeometry(r, r, w, 14), '#17191b', x, r, z, 0, 0, Q); part(new T.CylinderGeometry(r * .5, r * .5, w + .04, 10), '#b9bfc3', x, r, z, 0, 0, Q); }, leg = (x, z, y) => part(new T.BoxGeometry(.2, y, .24), '#9aa2a7', x, y / 2 + .3, z);
  for (const s of [1, -1]) {
    if (tuT) {
      wing(s, [2.5, -7.5, 2.9, 1.2, .62], [-3.4, -8.2, 2.75, 6.5, .36], L.wing); wing(s, [-3.4, -8.2, 2.75, 6.5, .36], [-9.6, -11.6, 2.3, 17.4, .14], L.wing); part(new T.CylinderGeometry(.5, .16, 6.4, 10), L.wing, s * 6.1, 2.45, -8.4, -Q);
      wing(s, [-16.6, -20.2, 11.35, 0, .3], [-19.4, -21, 11.05, 6.2, .1], L.wing); nac(s * 2.75, 4.75, -12.6, .92, 5, L.engine); part(new T.BoxGeometry(1.3, .3, 3), L.engine, s * 1.9, 4.7, -12.8);
      for (const z of [-5.3, -6.3, -7.3]) for (const q of [-.3, .3]) wheel(s * 5.7 + q, z, .46, .28); leg(s * 5.7, -6.3, 2.1); part(new T.BoxGeometry(.3, .24, 2.4), '#9aa2a7', s * 5.7, .5, -6.3);
    } else {
      wing(s, [4.4, -3.2, 2.85, 1.2, .72], [.9, -3.3, 3.1, 6, .42], L.wing); wing(s, [.9, -3.3, 3.1, 6, .42], [-5.2, -6.8, 3.9, 16.8, .14], L.wing); wing(s, [-5.3, -6.8, 3.9, 16.75, .12], [-6.4, -7.1, 5.5, 17.2, .07], L.tip);
      wing(s, [-14.9, -18, 5.15, .5, .32], [-17.4, -18.8, 5.6, 6.2, .1], L.wing); nac(s * 5.7, 1.95, 3, 1.12, 3.5, L.engine); part(new T.BoxGeometry(.28, .7, 3.4), L.wing, s * 5.7, 2.95, 1.7);
      for (const q of [-.42, .42]) wheel(s * 3.4 + q, -2.2, .58, .36); leg(s * 3.4, -2.2, 2.4); for (const x of [8.6, 11.8]) part(new T.BoxGeometry(.26, .3, 2), L.wing, s * x, 3.1 + (x - 6) * .073 - .2, -4 - (x - 6) * .28);
    }
    wheel(s * .24, 13.2, .4, .22);
  }
  leg(0, 13.2, 1.9); if (!tuT) part(new T.SphereGeometry(1, 14, 8).scale(1.75, .8, 5), L.kind ? L.wing : L.body === LIME ? LEAF : { '#c9ced3': NAVY, '#f3f4f5': '#d9202e', '#f5f7f9': URAL }[L.body] || '#dfe5ea', 0, 2.35, .3);
  if (tuT) { part(new T.CylinderGeometry(.78, .95, 3.4, 16), L.engine, 0, 6.45, -13.3, Q); part(new T.CircleGeometry(.68, 16), '#15181a', 0, 6.45, -11.58); part(new T.CylinderGeometry(.55, .55, .5, 14), '#5b6165', 0, 5.2, -19.5, Q); part(new T.BoxGeometry(.1, .5, .1), '#d5dadd', 0, 6, 6); }
  else { part(new T.CylinderGeometry(.24, .3, .5, 10), '#4c5256', 0, 5.3, -18.9, Q); for (const z of [7, -4]) part(new T.BoxGeometry(.06, .4, .5), '#e8ebed', 0, 6, z); }
  return b.geo();
}
/* Меш одной окраски: форма и холст делаются один раз и дальше общие */
function make(id) { let q = cache[id]; if (!q) { const L = SET[id], g = build(L); g.userData.shared = true; q = cache[id] = { g, m: new T.MeshLambertMaterial({ vertexColors: true, map: texture(L) }) }; } const m = new T.Mesh(q.g, q.m); m.castShadow = true; m.name = 'plane:' + id; return m; }
/* Кто летал в этом году */
const fleet = y => y < 1992 ? ['sssr'] : y < 2003 ? ['rus', 'sssr'] : y < 2010 ? ['aeroflot', 's7', 'ural', 'rus'] : ['aeroflot', 's7', 'pobeda', 'rossiya', 'ural'];
window.PLANES = { make, fleet, SET };
})();
