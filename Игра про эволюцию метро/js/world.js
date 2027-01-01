/* Линия: путь с кривыми и уклонами, тоннели, шесть станций, мост, светофоры, люди на платформах.
   Координаты: s — метры вдоль пути, x — вправо по ходу, y — от головки рельса. В группе станции z = −(s − начало). */
window.makeWorld = function (LN) {
'use strict';
const T = THREE, { Batch, tex, mat, rng, clamp, lerp, fitText } = KIT, { PLAT, HEAD, TAIL } = CFG, { STATIONS, GAPS } = LN, BRS = [].concat(LN.bridge || []), PI = Math.PI;
const FONT = '"PT Sans Narrow","Arial Narrow",Arial,sans-serif', PH = 1.1, PE = 1.47; // высота и край платформы
const ISL = LN.isl || 10, OPPI = -(PE * 2 + ISL), OPPS = -4; // ширина острова, ось соседнего пути на островных и береговых станциях

/* ---------- ПУТЬ ---------- */
const ST = [], CURVES = []; let pos = HEAD;
STATIONS.forEach((st, i) => { ST.push(Object.assign({ i, a: pos, b: pos + PLAT, stop: pos + PLAT - 2 }, st)); pos += PLAT; const g = GAPS[i]; if (g) { g.a = pos; for (const c of g.curves) CURVES.push({ a: pos + c[0], b: pos + c[0] + c[1], k: c[3] / c[2], lim: c[4] }); pos += g.len; } });
const LEN = pos + TAIL, END = ST.length - 1, OPENS = BRS.map(b => [GAPS[b - 1].a + GAPS[b - 1].open, GAPS[b].a + GAPS[b].openEnd, b]), openOf = b => OPENS.find(o => o[2] === b);
/* двухпутные участки: вокруг береговых станций и у моста; соседние сливаются */
const DBL = []; for (const t of ST) if (t.side === 'R') { const z = openOf(t.i) ? [openOf(t.i)[0] - 90, openOf(t.i)[1] + 90] : [t.a - 110, t.b + 90], l = DBL[DBL.length - 1]; if (l && t.i === l[2] + 1 && openOf(t.i)) { l[1] = z[1]; l[2] = t.i; } else DBL.push([z[0], z[1], t.i]); }
const inDbl = s => DBL.some(z => s > z[0] && s < z[1]);
const DS = 1, N = LEN + 200, px = new Float32Array(N + 1), pz = new Float32Array(N + 1), pw = new Float32Array(N + 1);
for (let i = 1; i <= N; i++) { const s = i - .5; let k = 0; for (const c of CURVES) if (s > c.a && s < c.b) k = c.k * Math.min(1, (s - c.a) / 50, (c.b - s) / 50); pw[i] = pw[i - 1] + k; const w = (pw[i] + pw[i - 1]) / 2; px[i] = px[i - 1] - Math.sin(w); pz[i] = pz[i - 1] - Math.cos(w); }
function yAt(s) { for (let i = 0; i < ST.length; i++) { if (s <= ST[i].b) { if (s >= ST[i].a || !i) return ST[i].y; let a = ST[i - 1].b + 15, b = ST[i].a - 15; if (openOf(i)) b = openOf(i)[0] - 15; if (openOf(i - 1)) a = openOf(i - 1)[1] + 15; const t = clamp((s - a) / (b - a), 0, 1); return lerp(ST[i - 1].y, ST[i].y, t * t * (3 - 2 * t)); } } return ST[END].y; }
const grade = s => (yAt(s + 5) - yAt(s - 5)) / 10;
function at(s, x = 0, y = 0, out) { const q = clamp(s, 0, N - 1.001), i = Math.floor(q), f = q - i, w = lerp(pw[i], pw[i + 1], f), X = lerp(px[i], px[i + 1], f) + Math.cos(w) * x, Z = lerp(pz[i], pz[i + 1], f) - Math.sin(w) * x, o = out || {}; o.x = X; o.y = yAt(s) + y; o.z = Z; o.w = w; return o; }
let temp = []; // временные ограничения из миссий
const limitAt = s => { for (const z of temp) if (s > z.a - 5 && s < z.b) return z.lim; return baseLimit(s); };
const baseLimit = s => { for (const c of CURVES) if (s > c.a - 5 && s < c.b + 5) return c.lim; for (const t of ST) if (s > t.a - 5 && s < t.b) return 60; return 80; };
const isOpen = (s, m = 0) => OPENS.some(o => s > o[0] - m && s < o[1] + m), stAt = s => ST.find(t => s > t.a - 2 && s < t.b + 2);
/* где виден соседний путь и на каком он расстоянии */
const oppX = s => inDbl(s) ? OPPS : (() => { const t = ST.find(t => s > t.a - 12 && s < t.b + 12); return t && t.side === 'L' || isOpen(s) ? OPPI : null; })();
const bright = s => { if (isOpen(s) && !(night.on && !stAt(s))) return night.on ? .8 : 1; if (isOpen(s)) return .3; let d = 1e9; for (const t of ST) d = Math.min(d, Math.max(t.a - s, s - t.b, 0)); return lerp(.13, .82, clamp(1 - d / 14, 0, 1)); };

/* ---------- ТЕКСТУРЫ ---------- */
const TX = {};
function textures() {
  const r = rng(5), spots = (c, w, h, n, a) => { for (let i = 0; i < n; i++) { c.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '0,0,0'},${r() * a})`; const q = 1 + r() * 5; c.fillRect(r() * w, r() * h, q, q); } };
  TX.tub = tex(256, 256, c => { c.fillStyle = '#8f8d86'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#6a6862'; c.fillRect(12, 12, 232, 232); const g = c.createLinearGradient(0, 12, 0, 244); g.addColorStop(0, '#4d4b47'); g.addColorStop(.2, '#73716a'); g.addColorStop(1, '#827f77'); c.fillStyle = g; c.fillRect(22, 22, 212, 212); for (let i = 0; i < 4; i++) for (const e of [6, 250]) { c.fillStyle = '#3e3c38'; c.beginPath(); c.arc(32 + i * 64, e, 5, 0, 7); c.fill(); c.beginPath(); c.arc(e, 32 + i * 64, 5, 0, 7); c.fill(); } spots(c, 256, 256, 500, .12); c.fillStyle = 'rgba(40,28,16,.22)'; for (let i = 0; i < 6; i++) c.fillRect(r() * 250, 0, 2 + r() * 8, 256); }, true);
  TX.conc = tex(256, 256, c => { c.fillStyle = '#8d8d88'; c.fillRect(0, 0, 256, 256); spots(c, 256, 256, 900, .1); c.fillStyle = '#5f5f5b'; c.fillRect(0, 0, 4, 256); c.fillRect(0, 126, 256, 2); c.fillStyle = 'rgba(30,24,18,.2)'; for (let i = 0; i < 7; i++) c.fillRect(r() * 250, 0, 2 + r() * 10, 90 + r() * 160); }, true);
  TX.bed = tex(256, 256, c => { c.fillStyle = '#5d5b57'; c.fillRect(0, 0, 256, 256); spots(c, 256, 256, 1200, .16); for (let i = 0; i < 4; i++) { c.fillStyle = '#3b332a'; c.fillRect(20, i * 64 + 16, 216, 26); c.fillStyle = '#2c2620'; c.fillRect(20, i * 64 + 38, 216, 4); } c.fillStyle = '#34322f'; c.fillRect(112, 0, 32, 256); }, true);
  const floor = (id, f) => { TX[id] = tex(512, 512, (c, w) => { f(c, w); spots(c, 512, 512, 700, .05); }, true); };
  floor('f_column', c => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#d8cdb8' : '#4a4642'; c.fillRect(i * 128, j * 128, 127, 127); } });
  floor('f_pylon', c => { c.fillStyle = '#8a5a4a'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#e4d8bf'; c.beginPath(); c.moveTo(256, 20); c.lineTo(492, 256); c.lineTo(256, 492); c.lineTo(20, 256); c.fill(); c.fillStyle = '#3e4a44'; c.beginPath(); c.moveTo(256, 130); c.lineTo(382, 256); c.lineTo(256, 382); c.lineTo(130, 256); c.fill(); });
  floor('f_tile', c => { c.fillStyle = '#85888a'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#6a6e71'; c.fillRect(0, 0, 512, 90); c.fillRect(0, 256, 512, 90); c.fillStyle = '#5a5d60'; c.fillRect(0, 0, 3, 512); c.fillRect(256, 0, 3, 512); });
  floor('f_cosmic', c => { c.fillStyle = '#3b4250'; c.fillRect(0, 0, 512, 512); c.strokeStyle = '#8c96a8'; c.lineWidth = 6; for (const q of [70, 140, 210]) { c.beginPath(); c.arc(256, 256, q, 0, 7); c.stroke(); } });
  floor('f_bridge', c => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = ['#b7bcc0', '#acb2b6', '#bec3c6'][(i * 3 + j) % 3]; c.fillRect(i * 128, j * 128, 126, 126); } });
  floor('f_garden', c => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#dfe3d2' : '#5f8468'; c.fillRect(i * 128, j * 128, 127, 127); } });
  floor('f_mosaic', c => { c.fillStyle = '#cfc4b2'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 8; i++) { c.fillStyle = ['#b8513c', '#2f7f8c', '#d9a53a', '#3f5f8c'][i % 4]; c.save(); c.translate(i % 4 * 128 + 64, i < 4 ? 128 : 384); c.rotate(PI / 4); c.fillRect(-26, -26, 52, 52); c.restore(); } });
  floor('f_brutal', c => { c.fillStyle = '#6f6d69'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#5b5955'; for (let i = 0; i < 4; i++) { c.fillRect(i * 128, 0, 4, 512); c.fillRect(0, i * 128, 512, 4); } });
  floor('f_amber', c => { c.fillStyle = '#3a332e'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#4b423b'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) c.fillRect(i * 128, j * 128, 126, 126); });
  floor('f_steel', c => { c.fillStyle = '#8b9094'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#7b8084'; for (let i = 0; i < 8; i++) c.fillRect(0, i * 64, 512, 5); c.fillStyle = '#d9a82a'; c.fillRect(0, 0, 512, 18); });
  floor('f_wave', c => { c.fillStyle = '#c6d0d6'; c.fillRect(0, 0, 512, 512); c.strokeStyle = '#9fb4c0'; c.lineWidth = 7; for (let k = 0; k < 8; k++) { c.beginPath(); for (let x = 0; x <= 512; x += 16) c.lineTo(x, k * 64 + 32 + Math.sin(x / 512 * PI * 4) * 14); c.stroke(); } });
  floor('f_neo', c => { c.fillStyle = '#26282c'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#1b1d20'; for (let i = 0; i < 2; i++) { c.fillRect(i * 256, 0, 3, 512); c.fillRect(0, i * 256, 512, 3); } c.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 260; i++) c.fillRect(r() * 512, r() * 512, 2, 2); });
  floor('f_lift', c => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = ['#a9aeb2', '#9ea3a8', '#b3b8bb'][(i + j * 2) % 3]; c.fillRect(i * 128, j * 128, 126, 126); } c.fillStyle = '#5d646a'; for (let i = 0; i < 4; i++) c.fillRect(0, i * 128 + 54, 512, 16); });
  TX.win = tex(256, 256, c => { c.fillStyle = '#c9cdcf'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = ['#5d7688', '#6d8798', '#45586a', '#8fb0c2'][Math.floor(r() * 4)]; c.fillRect(i * 32 + 6, j * 32 + 8, 20, 17); } }, true);
}
const sign = (text, bg, fg, w = 1024, h = 128) => tex(w, h, c => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, text.toUpperCase(), w / 2, h / 2 + 5, w - 60, h * .74, `700 $px ${FONT}`); });

/* ---------- ПРОТЯЖКА ПРОФИЛЯ ВДОЛЬ ПУТИ ---------- pts: [x, y] слева направо, если смотреть вперёд и поверхность видна сверху */
function sweep(B, s0, s1, step, pts, color, lit, U = 2, Vv = 2, off = 0) {
  const row = s => pts.map(p => { const o = at(s, p[0] + off, p[1]); return [o.x, o.y, o.z]; }); let A = row(s0), n = Math.max(1, Math.round((s1 - s0) / step));
  const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  for (let j = 0; j < n; j++) { const a = s0 + (s1 - s0) * j / n, b = s0 + (s1 - s0) * (j + 1) / n, Q = row(b);
    for (let i = 0; i < pts.length - 1; i++) { const L = lit ? [lit(a, pts[i]), lit(a, pts[i + 1]), lit(b, pts[i + 1]), lit(b, pts[i])] : 0, u0 = len[i] / U, u1 = len[i + 1] / U; B.face(A[i], A[i + 1], Q[i + 1], Q[i], color, L, [u0, a / Vv, u1, a / Vv, u1, b / Vv, u0, b / Vv]); }
    A = Q; }
}
const circle = (r, cy, a0, a1, n, cx = 0) => { const o = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); o.push([cx + Math.sin(a) * r, cy - Math.cos(a) * r]); } return o; };
const LAMP = 24;
const tunnelLit = (s, p) => { const k = Math.round(s / LAMP) * LAMP, d = Math.hypot(s - k, p[0] + 2.2, p[1] - 3); let l = .035 + .5 * Math.exp(-d * d / 14); for (const t of ST) { const q = Math.max(t.a - s, s - t.b); if (q > -1 && q < 40) l += .4 * Math.exp(-Math.max(q, 0) / 9); } for (const o of OPENS.flatMap(o => [o[0] - s, s - o[1]])) if (o > -1 && o < 60) l += .6 * Math.exp(-Math.max(o, 0) / 14); return l; };

const chunks = [], signals = []; let root, scene, M = {}, stG = []; const opens = [];
function track(B, BB, s0, s1, off, lit, third = 1) {
  sweep(BB, s0, s1, 4, [[-1.35, -.16], [1.35, -.16]], '#ffffff', lit, 2.7, 2.6, off);
  for (const x of [-.76, .76]) sweep(B, s0, s1, 4, [[x - .045, -.15], [x - .045, 0], [x + .045, 0], [x + .045, -.15]], '#9aa0a4', (s, p) => lit(s, p) * 1.2 + .03, 1, 1, off);
  if (third) sweep(B, s0, s1, 4, [[third * 1.42 - .12, .1], [third * 1.42 - .12, .3], [third * 1.42 + .12, .3], [third * 1.42 + .12, .1]], '#a58a3c', lit, 1, 1, off);
}
function tunnels() {
  const cuts = [[0, ST[0].a]]; for (let i = 0; i < GAPS.length; i++) cuts.push([ST[i].b, ST[i + 1].a]); cuts.push([ST[END].b, LEN]);
  const segs = []; for (const [a, b] of cuts) for (let s = a; s < b;) { let e = Math.min(b, s + 120); for (const q of [...DBL.flatMap(z => [z[0], z[1]]), ...OPENS.flatMap(o => [o[0], o[1]])]) if (q > s + .01 && q < e) e = q; segs.push([s, e]); s = e; }
  for (const [a, b] of segs) {
    const mid = (a + b) / 2, open = isOpen(mid), dbl = inDbl(mid), B = new Batch(), W = new Batch(), BB = new Batch(), g = new T.Group();
    if (open) { chunk(a, b, g); continue; } // мост строится отдельно
    track(B, BB, a, b, 0, tunnelLit, 1); if (dbl) track(B, BB, a, b, OPPS, tunnelLit, -1);
    if (dbl) { // прямоугольный тоннель на два пути
      sweep(W, a, b, 4, [[2.5, -.3], [2.5, 4.7], [-6.5, 4.7], [-6.5, -.3]], '#ffffff', tunnelLit, 4, 4); sweep(B, a, b, 4, [[-6.5, -.2], [2.5, -.2]], '#55534f', tunnelLit);
      for (let s = Math.ceil(a / 6) * 6; s < b; s += 6) post(B, s, -2, 2.2, .3, 4.8, .5, '#8b8a84', tunnelLit(s, [-2, 2]) + .03);
    } else { const c = []; for (let i = 0; i <= 14; i++) { const t = lerp(PI * .27, PI * 1.73, i / 14); c.push([Math.sin(t) * 2.62, 1.72 - Math.cos(t) * 2.62]); } sweep(W, a, b, 3, c, '#ffffff', tunnelLit, 1.5, 1.5); sweep(B, a, b, 4, [[-1.9, -.17], [1.9, -.17]], '#4f4d49', tunnelLit); }
    const wx = dbl ? 2.4 : 2.45; for (let i = 0; i < 4; i++) { const y = 1.5 + i * .22, x = dbl ? wx : Math.sqrt(2.5 * 2.5 - (y - 1.72) ** 2); sweep(B, a, b, 4, [[x, y], [x - .07, y + .05], [x, y + .1]], ['#2f3033', '#3a3a3c', '#5a3a2a', '#2f3033'][i], tunnelLit); }
    for (let s = Math.ceil(a / LAMP) * LAMP; s < b; s += LAMP) post(B, s, dbl ? -1.8 : -2.12, 3, .12, .16, .5, '#fff0cc', 1.25);
    g.add(W.mesh(dbl ? M.conc : M.tub), B.mesh(M.plain), BB.mesh(M.bed)); chunk(a, b, g);
  }
  // стенка на стыке одиночного тоннеля и двухпутного
  for (const [s, d] of DBL.flatMap(z => [[z[0], 1], [z[1], -1]])) { const B = new Batch(.12), sh = new T.Shape([[-6.6, -.4], [2.6, -.4], [2.6, 4.8], [-6.6, 4.8]].map(p => new T.Vector2(...p))), h = new T.Path(); h.absarc(0, 1.72, 2.6, 0, PI * 2); sh.holes.push(h); B.at(new T.ExtrudeGeometry(sh, { depth: .2, bevelEnabled: false }), '#77756f', 0, 0, -.1); B.at(new T.CircleGeometry(2, 20), '#050505', OPPS, 1.7, d * .14, 0, d > 0 ? PI : 0); const m = B.mesh(M.two); put(m, s); const g = new T.Group(); g.add(m); chunk(s - 5, s + 5, g); }
}
function post(B, s, x, y, w, h, d, color, l) { const o = at(s, x, y), k = B.lit; B.lit = l; B.box(w, h, d, o.x, o.y, o.z, color, 0, o.w, 0); B.lit = k; }
function put(m, s, x = 0, y = 0) { const o = at(s, x, y); m.position.set(o.x, o.y, o.z); m.rotation.y = o.w; return m; }
function chunk(a, b, g) { scene.add(g); chunks.push({ a, b, g }); }

/* ---------- СТАНЦИИ ---------- */
const sh = (pts, holes = []) => { const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))); s.holes = holes; return s; };
/* Въезд в тоннель: почти во весь тоннель, чтобы крыша проходила с запасом; со стороны стены станции (e) срезан */
const portal = (cx, e) => { const p = []; for (let i = 0; i < 40; i++) { const a = PI * 2 * i / 40, x = Math.cos(a) * 2.52; p.push(new T.Vector2(cx + (x * e > 2.06 ? 2.06 * e : x), 1.72 + Math.sin(a) * 2.52)); } return new T.Path(p); };
const ext = (s, d) => new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 });
function vault(B, cx, hw, y0, rise, z0, z1, color, n = 14, l) { for (let i = 0; i < n; i++) { const a = PI * i / n, b = PI * (i + 1) / n, p = [cx + Math.cos(a) * hw, y0 + Math.sin(a) * rise], q = [cx + Math.cos(b) * hw, y0 + Math.sin(b) * rise], c = typeof color === 'function' ? color(i) : color; if (c) B.face([p[0], p[1], z1], [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], c, l); } }
/* Ребро свода: бруски точно от точки до точки */
function rib(B, cx, hw, y0, rise, z, h, d, color, n = 16) { for (let i = 0; i < n; i++) { const a = PI * i / n, b = PI * (i + 1) / n, x0 = Math.cos(a) * hw, x1 = Math.cos(b) * hw, u = Math.sin(a) * rise, v = Math.sin(b) * rise; B.box(Math.hypot(x1 - x0, v - u) + .03, h, d, cx + (x0 + x1) / 2, y0 + (u + v) / 2, z, typeof color === 'function' ? color(i) : color, 0, 0, Math.atan2(v - u, x1 - x0)); } }
function floorQuad(B, x0, x1, z0, z1, y, U = 4) { B.face([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], '#ffffff', undefined, [x0 / U, -z0 / U, x1 / U, -z0 / U, x1 / U, -z1 / U, x0 / U, -z1 / U]); }
function names(g, st, list, bg, fg, w = 7, h = .85) { const B = new Batch(1.1); for (const [x, y, z, nx] of list) B.quad(x, y, z, nx, 0, w, h); g.add(B.mesh(mat({ map: sign(st.name, st.re && st.re[bg] || bg, st.re && st.re[fg] || fg) }))); }
function bench(B, x, z, col) { B.box(.5, .08, 2.2, x, PH + .46, z, col); for (const e of [-.8, .8]) B.box(.42, .44, .12, x, PH + .22, z + e, '#4a4a48'); }
/* Рисунок на стене: плоские фигуры из треугольников. e — куда смотрит стена, q — размер */
const ART = { bridge: [-1, 1].flatMap(e => [[[e * 1.5, .3], [e * .8, .3], [e * .8, .42], [e * 1.5, .42]], [[e * .8, .3], [e * .18, .95], [e * .24, 1.02], [e * .8, .44]], [[e * .86, 0], [e * .7, 0], [e * .7, .3], [e * .86, .3]], [[e * 1.5, 0], [e * 1.36, 0], [e * 1.36, .3], [e * 1.5, .3]]]).concat([[[-1.5, -.06], [1.5, -.06], [1.5, 0], [-1.5, 0]]]), wave: [0, 1, 2].flatMap(i => Array.from({ length: 12 }, (_, j) => { const y = u => .12 + i * .3 + Math.sin(u * 1.57 + i) * .09, a = -1.5 + j * .25, b = a + .25; return [[a, y(a)], [b, y(b)], [b, y(b) + .1], [a, y(a) + .1]]; })), pine: [-1, 0, 1].flatMap(i => { const h = i ? .7 : 1, x = i * .75; return [0, 1, 2].map(j => [[x - .36 * h + j * .08, .1 + j * .24 * h], [x + .36 * h - j * .08, .1 + j * .24 * h], [x, .48 * h + j * .24 * h]]).concat([[[x - .04, 0], [x + .04, 0], [x + .04, .12], [x - .04, .12]]]); }),
  bird: [[-.9, .1, .8], [0, .35, 1], [.95, .05, .8]].flatMap(([x, y, s]) => [[[x - .1 * s, y + .2 * s], [x + .12 * s, y + .2 * s], [x - .42 * s, y + .62 * s]], [[x - .1 * s, y + .2 * s], [x + .12 * s, y + .2 * s], [x + .34 * s, y + .56 * s]], [[x - .34 * s, y + .12 * s], [x + .2 * s, y + .17 * s], [x + .2 * s, y + .25 * s]], [[x + .14 * s, y + .17 * s], [x + .6 * s, y + .25 * s], [x + .14 * s, y + .25 * s]]]), plane: [[-.75, .05, .9], [.8, .3, .7]].flatMap(([x, y, s]) => [[[x - .6 * s, y + .3 * s], [x + .5 * s, y + .3 * s], [x + .66 * s, y + .38 * s], [x + .5 * s, y + .46 * s], [x - .6 * s, y + .42 * s]], [[x - .05 * s, y + .36 * s], [x + .2 * s, y + .36 * s], [x - .3 * s, y]], [[x - .05 * s, y + .4 * s], [x + .2 * s, y + .4 * s], [x - .3 * s, y + .76 * s]], [[x - .6 * s, y + .36 * s], [x - .42 * s, y + .36 * s], [x - .72 * s, y + .66 * s]]]) };
function frieze(B, id, x, y, z, e, c, q = 1) { for (const P of ART[id] || []) { const p = P.map(([u, v]) => [x + e * .02, y + v * q, z + u * q * e]); for (let i = 1; i < p.length - 1; i++) { const a = p[0], b = p[i], d = p[i + 1]; B.face(a, b, d, d, c); B.face(a, d, b, b, c); } } }
/* Стены с дверями по краю платформы. ds — где двери поезда, считая от его носа, поэтому проёмы всегда напротив дверей, какой бы поезд ни вышел на линию */
function gates(ds, dw) {
  for (const st of ST) { if (!st.gate) continue; if (st.gt) { st.g.remove(st.gt.g); KIT.dispose(st.gt.g); } const q = st.gate, isl = st.side === 'L', g = new T.Group(), S = new Batch(.95), Q = new Batch(1), G = new Batch(1.3), w = dw + .24, top = PH + 2.15, H = 4.6, zs = ds.map(d => -(st.stop - st.a - d)).sort((a, b) => b - a), lv = [new Batch(.9), new Batch(.9)], lq = [new Batch(1), new Batch(1)], sg = isl ? -1 : 1, mine = sg * 1.64, far = (isl ? OPPI : OPPS) - sg * 1.64;
    for (const x of [mine, far]) { const own = x === mine, B = q.glass ? Q : S, th = q.glass ? .05 : .16; let a = 0; for (const z of [...zs, null]) { const b = z === null ? -PLAT : z + w / 2; if (a - b > .05) { B.box(th, top - PH, a - b, x, (top + PH) / 2, (a + b) / 2, q.glass ? '#cfe6ef' : q.wall); if (q.glass) { S.box(.1, .12, a - b, x, PH + .06, (a + b) / 2, q.door); for (const e of [a - .05, b + .05]) S.box(.12, top - PH, .1, x, (top + PH) / 2, e, q.door); } else S.box(th + .02, .5, a - b, x, PH + .25, (a + b) / 2, q.door); } if (z !== null) a = z - w / 2; }
      S.box(.2, .26, PLAT, x, top + .13, -PLAT / 2, q.door); if (q.glass) { Q.box(.05, H - top - .26, PLAT, x, (H + top + .26) / 2, -PLAT / 2, '#cfe6ef'); } else S.box(.16, H - top - .26, PLAT, x, (H + top + .26) / 2, -PLAT / 2, q.wall);
      for (const e of [-1, 1]) for (let z = -4; z > -PLAT; z -= 8) frieze(S, st.art, x + e * .09, top + .38, z, e, q.art, .85); for (const z of zs) { for (const e of [-1, 1]) G.box(.03, .07, w * .8, x + e * .11, top + .13, z, '#eaf6ff'); for (const d of [0, 1]) { const n = d ? 1 : -1, V = own ? lv[d] : S, U = own ? lq[d] : Q, c = z + n * w / 4, h = top - PH; if (q.glass) { U.box(.04, h, w / 2 - .04, x, PH + h / 2, c, '#cfe6ef'); for (const k of [-1, 1]) V.box(.07, h, .05, x, PH + h / 2, c + k * (w / 4 - .04), q.door); } else { V.box(.07, h, w / 2 - .015, x, PH + h / 2, c, q.door); V.box(.09, 1.1, .07, x, PH + 1.1, z + n * .16, '#c9d2d8'); } } } }
    const gl = mat({ transparent: true, opacity: .26, depthWrite: false }); g.add(S.mesh(M.plain), G.mesh(M.plain)); if (!Q.empty) g.add(Q.mesh(gl)); const L = lv.map((B, i) => { const m = B.mesh(M.plain); if (!lq[i].empty) m.add(lq[i].mesh(gl)); g.add(m); return m; }); st.g.add(g); st.gt = { g, L, d: w / 2 - .06 }; }
}
/* k — насколько открыты двери поезда, 0…1 */
const gate = (i, k) => { const q = ST[i] && ST[i].gt; if (q) q.L.forEach((m, n) => { m.position.z = (n ? 1 : -1) * k * q.d; }); };
function station(st) {
  const re = B => { if (st.re) for (const m of ['at', 'ball', 'quad', 'face']) { const f = B[m]; B[m] = function (...a) { return f.apply(this, a.map(x => typeof x === 'string' && st.re[x] || x)); }; } return B; }, C = c => st.re && st.re[c] || c;
  const g = new T.Group(), S = re(new Batch(.95)), F = new Batch(1), BB = new Batch(.4), G = re(new Batch(1.25)), z0 = 0, z1 = -PLAT, mz = z1 / 2, L = PLAT, isl = st.side === 'L', opp = isl ? OPPI : OPPS, k = st.kind;
  const tr = (x, th) => { BB.face([x - 1.4, -.16, z0], [x + 1.4, -.16, z0], [x + 1.4, -.16, z1], [x - 1.4, -.16, z1], '#ffffff', undefined, [0, 0, 1, 0, 1, L / 2.6, 0, L / 2.6]); for (const e of [-.76, .76]) S.box(.09, .16, L, x + e, -.08, mz, '#b4babd'); S.box(.24, .2, L, x + th * 1.42, .2, mz, '#b39742'); };
  tr(0, isl ? 1 : k === 'bridge' ? -1 : -1); tr(opp, isl ? -1 : 1);
  const plat = (a, b) => { floorQuad(F, a, b, z0, z1, PH); for (const [x, d] of [[a, 1], [b, -1]]) { const edge = Math.abs(Math.abs(x) - PE) < .01 || Math.abs(x - opp - PE) < .01 || Math.abs(x - opp + PE) < .01; if (!edge) continue; S.box(.12, PH + .1, L, x + d * .06, PH / 2 - .06, mz, '#6d6a64'); S.box(.32, .02, L, x + d * .2, PH + .012, mz, '#e9e4d6'); S.box(.12, .022, L, x + d * .62, PH + .012, mz, '#e8b52a'); } };
  let X0, X1, H = 5.4; // ширина зала
  if (isl) { plat(-PE - ISL, -PE); X0 = opp - 2.1; X1 = 2.1; } else { X0 = -11; X1 = 7; plat(PE, X1); plat(X0, opp - PE); }
  const cx = (X0 + X1) / 2, iw = -PE - ISL / 2, cols = f => { for (let z = -5; z > z1 + 3; z -= 6.7) f(z); };
  const wall = (c, y0 = -.2, y1 = H) => { S.face([X1, y0, z0], [X1, y1, z0], [X1, y1, z1], [X1, y0, z1], c); S.face([X0, y0, z1], [X0, y1, z1], [X0, y1, z0], [X0, y0, z0], c); };
  const stripe = (y, h, c) => { S.box(.03, h, L, X1 - .01, y, mz, c); S.box(.03, h, L, X0 + .01, y, mz, c); };
  const ceil = (a, b, y, c) => S.face([a, y, z1], [b, y, z1], [b, y, z0], [a, y, z0], c);
  let FM = null; if (k === 'msk') FM = MOSCOW.build({ g, S, G, st, X0, X1, iw, L, opp, PH, sh, ext, bench, ceil, vault });
  else if (k === 'column') { // 1935: мрамор, плафоны, кессоны
    wall('#e6d9bd'); stripe(.9, 2.1, '#8c3f34'); stripe(2.02, .12, '#2f2b28'); stripe(4.9, .3, '#c9b68e'); ceil(X0, X1, H, '#f2ead6');
    cols(z => { for (const x of [iw - 2.4, iw + 2.4]) { S.cyl(.34, .38, 3.5, x, PH + 1.75, z, '#b9746a', 12); S.box(1, .3, 1, x, PH + .15, z, '#4a4642'); S.cyl(.62, .36, .4, x, PH + 3.45, z, '#f4ecd8', 12); } S.box(X1 - X0, .5, .7, cx, H - .25, z, '#e3d6b8'); G.ball(.3, iw, 4.3, z - 3.3, '#ffedc4', 2); S.cyl(.03, .03, 1, iw, 5, z - 3.3, '#b08a3a', 5); for (const x of [-3, iw * 2 + 3]) G.ball(.18, x, 4.9, z - 3.3, '#ffedc4', 1); });
    for (const x of [iw - 2.4, iw + 2.4]) S.box(.7, .55, L, x, H - .28, mz, '#e3d6b8'); for (let z = -12; z > z1 + 6; z -= 20) bench(S, iw, z, '#7a4a28');
    names(g, st, [-18, -52, -86].flatMap(z => [[X1 - .06, 3.2, z, -1], [X0 + .06, 3.2, z, 1]]), '#e6d9bd', '#7a2a22');
  } else if (k === 'pylon') { // 1952: пилоны, арки, люстры, золото
    H = 4.2; wall('#efe6cf', -.2, 3.6); stripe(.7, 1.8, '#5b2f2a'); stripe(1.66, .14, '#c99a35'); stripe(3.5, .22, '#c99a35');
    const pw2 = 1.95, w0 = iw - pw2, w1 = iw + pw2, arch = new T.Path(); arch.moveTo(-1.35, PH); arch.lineTo(-1.35, 2.7); arch.absarc(0, 2.7, 1.35, PI, 0, true); arch.lineTo(1.35, PH); arch.closePath();
    const pan = sh([[-3.35, PH - .1], [3.35, PH - .1], [3.35, 4.8], [-3.35, 4.8]], [arch]), geo = ext(pan, 1.1);
    for (const x of [w0, w1]) for (let z = -3.35; z > z1; z -= 6.7) { S.at(geo, '#f0e7d2', x - .55, 0, z, 0, PI / 2); for (const e of [-.57, .57]) { S.box(.05, .1, 2.7, x + e, 3.55, z - 3.35, '#c99a35'); S.box(.04, .9, 2.5, x + e, 1.6, z - 3.35, '#7a4a40'); G.box(.12, .5, .22, x + e * 1.12, 2.7, z - 3.35, '#ffe2a0'); } }
    S.face([w1 - .55, 3.9, z1], [w1 - .55, 3.9, z0], [w1 - .55, 3.92, z0], [w1 - .55, 3.92, z1], '#c99a35');
    vault(S, iw, w1 - iw + .1, 3.9, 2.3, z0, z1, i => i % 7 === 0 || i === 13 ? '#e8d3a0' : '#f7f1e2'); vault(S, (w1 + X1) / 2, (X1 - w1) / 2 + .05, 3.5, 1.5, z0, z1, '#f5eedd', 10); vault(S, (w0 + X0) / 2, (w0 - X0) / 2 + .05, 3.5, 1.5, z0, z1, '#f5eedd', 10);
    for (let z = -6.7; z > z1 + 3; z -= 13.4) { S.cyl(.04, .04, 1.4, iw, 5.4, z, '#c99a35', 6); S.cyl(1, .5, .16, iw, 4.65, z, '#d9ab45', 16); for (let i = 0; i < 10; i++) G.ball(.14, iw + Math.cos(i * PI / 5) * .95, 4.85, z + Math.sin(i * PI / 5) * .95, '#fff0c4', 1); G.ball(.24, iw, 4.45, z, '#fff0c4', 1); S.cyl(1.7, 1.7, .05, iw, 6.12, z, '#e3c98a', 20); }
    H = 6.2; names(g, st, [-18, -52, -86].flatMap(z => [[X1 - .05, 2.7, z, -1], [X0 + .05, 2.7, z, 1]]), '#efe6cf', '#8a5a14', 8.5);
  } else if (k === 'tile') { // 1965: кафель, тонкие колонны, люминесцентные лампы
    H = 4.6; wall('#dfe8df', -.2, H); for (let i = 0; i < 9; i++) stripe(.2 + i * .5, .03, '#b4c6ba'); stripe(1.7, .5, '#3f8a5c'); stripe(3.9, .22, '#e6c83a'); ceil(X0, X1, H, '#eef0ec');
    for (let z = -4; z > z1 + 2; z -= 4) { for (const x of [iw - 2.7, iw + 2.7]) { S.box(.46, H - PH, .46, x, (H + PH) / 2, z, '#c7d3cb'); S.box(.48, .5, .48, x, PH + .25, z, '#4f5a55'); } S.box(X1 - X0, .22, .28, cx, H - .11, z, '#d3d8d3'); }
    for (const x of [iw - 1.1, iw + 1.1, -3, iw * 2 + 3]) for (let z = -2; z > z1 + 1; z -= 4) G.box(.16, .07, 2.6, x, H - .16, z, '#f4fbff'); for (let z = -14; z > z1 + 6; z -= 20) bench(S, iw, z, '#a9743c');
    names(g, st, [-18, -52, -86].flatMap(z => [[X1 - .06, 2.75, z, -1], [X0 + .06, 2.75, z, 1]]), '#dfe8df', '#22503a');
  } else if (k === 'cosmic') { // 1979: боковые платформы, звёздный свод, алюминий
    H = 3; wall('#8f9bad', PH - .1, 3.1); vault(S, cx, (X1 - X0) / 2, 3, 3.6, z0, z1, i => ['#1c2a5e', '#182352', '#141d47', '#111940'][Math.min(i, 13 - i) >> 1], 14, .8); const q = rng(9);
    for (let i = 0; i < 520; i++) { const a = PI * (.06 + q() * .88), z = q() * z1; G.ball(.03 + q() * .05, cx + Math.cos(a) * 8.9, 3 + Math.sin(a) * 3.53, z, q() > .8 ? '#9fd0ff' : '#ffffff', 0); }
    for (let z = -4; z > z1; z -= 8) { rib(S, cx, 8.9, 3, 3.52, z, .12, .5, '#c4ccd8'); for (const x of [X1 - .15, X0 + .15]) { S.box(.3, 2, .5, x, 2.1, z, '#d5dce6'); G.box(.2, .1, 6, x, 3.05, z - 4, '#dff0ff'); } }
    for (let z = -12; z > z1; z -= 26.6) for (const [x, r] of [[X1 - .1, 1], [X0 + .1, -1]]) { S.cyl(.85, .85, .1, x, 2.05, z, '#e2b04a', 24, 0, 0, PI / 2); S.cyl(.3, .3, .16, x, 2.05, z, '#2a3a78', 16, 0, 0, PI / 2); S.at(new T.TorusGeometry(.62, .035, 6, 24), '#2a3a78', x - r * .08, 2.05, z, .5, PI / 2); } for (let z = -20; z > z1 + 6; z -= 26.6) { bench(S, X1 - .7, z, '#5b6880'); bench(S, X0 + .7, z, '#5b6880'); }
    H = 6.8; names(g, st, [-26, -52, -79].flatMap(z => [[X1 - .06, 2.45, z, -1], [X0 + .06, 2.45, z, 1]]), '#26345f', '#ffffff', 5.4, .66);
  } else if (k === 'bridge') { // 2002: стекло над рекой
    H = 6; const gl = new Batch(1); for (const x of [X0, X1]) { gl.box(.05, 3.2, L, x, PH + 1.9, mz, '#bfe4ee'); S.box(.1, .3, L, x, PH + .15, mz, '#7f8a90'); for (let z = 0; z >= z1; z -= 4) S.box(.14, 3.4, .14, x, PH + 1.7, z, '#e6ecef'); }
    const m = mat({ transparent: true, opacity: .16, depthWrite: false }); g.add(gl.mesh(m)); vault(S, cx, (X1 - X0) / 2 + .3, 4.4, 2.2, z0, z1, i => i > 3 && i < 10 ? null : '#f3f6f7', 14, .95);
    for (let z = 0; z >= z1; z -= 8) rib(S, cx, 9.1, 4.35, 2.15, z, .18, .22, '#5f7f8c', 14);
    S.box(X1 - X0 + 1, 1.2, L, cx, -1, mz, '#a9b0b3'); for (let z = -10; z > z1 + 5; z -= 16) { bench(S, X1 - .8, z, '#3f8fa8'); bench(S, X0 + .8, z, '#3f8fa8'); }
    names(g, st, [-22, -52, -82].flatMap(z => [[X1 - .12, 3.7, z, -1], [X0 + .12, 3.7, z, 1]]), '#1f7f9c', '#ffffff', 5.5, .6);
  } else if (k === 'yard') { // 2024: платформа под открытым небом, навесы стоят только над людьми
    H = 5; S.box(X1 - X0 + 1, 1.2, L, cx, -1, mz, '#a9b0b3'); for (const [x, e] of [[(PE + X1) / 2 + .5, 1], [(X0 + opp - PE) / 2 - .5, -1]]) { for (let z = -6; z > z1; z -= 9.2) { S.cyl(.12, .16, 3.1, x, PH + 1.55, z, '#5d6b75', 8); S.box(4.6, .12, .16, x - e * .2, PH + 3.08, z, '#5d6b75', 0, 0, e * .07); G.box(.16, .06, 2.4, x - e * .9, PH + 2.93, z - 4.6, '#fff3d6'); }
      S.box(4.9, .14, L - 4, x - e * .2, PH + 3.2, mz, '#f4f6f7', 0, 0, e * .07); S.box(.12, .34, L - 4, x - e * 2.6, PH + 3.05, mz, '#d6336c'); const w = e > 0 ? X1 : X0; for (let z = 0; z >= z1; z -= 4) S.box(.08, 1.2, .08, w, PH + .6, z, '#5d6b75'); for (const y of [.35, .75, 1.18]) S.box(.06, .07, L, w, PH + y, mz, '#5d6b75'); for (let z = -12; z > z1 + 5; z -= 18.4) bench(S, x + e * .9, z, '#d6336c'); for (let z = -21; z > z1 + 5; z -= 36.8) { S.cyl(.5, .4, .5, x + e * .9, PH + .25, z, '#c9b9a0', 10); S.ball(.5, x + e * .9, PH + .8, z, '#5a9a4c', 1); } }
    for (const [x, n] of [[X1 - .1, -1], [X0 + .1, 1]]) for (const z of [-22, -52, -82]) { S.box(.06, .7, 5.7, x - n * .05, PH + 1.75, z, '#5d6b75'); for (const d of [-2.4, 2.4]) S.box(.07, 1.7, .07, x - n * .05, PH + .85, z + d, '#5d6b75'); } names(g, st, [-22, -52, -82].flatMap(z => [[X1 - .12, PH + 1.75, z, -1], [X0 + .12, PH + 1.75, z, 1]]), '#d6336c', '#ffffff', 5.5, .6);
  } else if (k === 'garden') { // 1954: зелёный мрамор, колонны с широкой капителью, растения в кадках
    H = 5.2; wall('#e6ecdb'); stripe(.9, 2.1, '#4f7a5c'); stripe(2.02, .12, '#c9a24a'); stripe(4.8, .3, '#c9d6b8'); ceil(X0, X1, H, '#f3f5ea');
    cols(z => { for (const x of [iw - 2.4, iw + 2.4]) { S.cyl(.26, .34, 3.1, x, PH + 1.55, z, '#5f8a6c', 12); S.cyl(1.15, .27, .95, x, PH + 3.5, z, '#eef2e2', 14); S.cyl(.44, .44, .22, x, PH + .11, z, '#3f5f4a', 12); G.cyl(.7, .7, .05, x, H - .06, z, '#fff3cf', 14); } S.cyl(.03, .03, .8, iw, H - .4, z - 3.3, '#c9a24a', 5); for (let i = 0; i < 5; i++) G.ball(.17, iw + Math.cos(i * 1.257) * .5, H - .85, z - 3.3 + Math.sin(i * 1.257) * .5, '#fff0c8', 1); for (const x of [-3, iw * 2 + 3]) G.ball(.2, x, H - .3, z - 3.3, '#fff0c8', 1); });
    for (let z = -10; z > z1 + 6; z -= 13.4) { S.cyl(.62, .46, .7, iw, PH + .35, z, '#a9603c', 10); S.cyl(.05, .07, .9, iw, PH + 1.1, z, '#6b5138', 5); for (let i = 0; i < 7; i++) S.ball(.42, iw + Math.cos(i * .9) * .42, PH + 1.55 + i % 3 * .22, z + Math.sin(i * .9) * .42, ['#4f8f4a', '#6aa656', '#3f7a42'][i % 3], 1, [1, .7, 1]); }
    names(g, st, [-18, -52, -86].flatMap(z => [[X1 - .06, 3.2, z, -1], [X0 + .06, 3.2, z, 1]]), '#e6ecdb', '#2f5a3c');
  } else if (k === 'mosaic') { // 1958: гранёные колонны, цветные панно
    H = 5; wall('#eee6d6'); stripe(.6, 1.6, '#7a5f4c'); stripe(4.6, .5, '#d9cdb6'); ceil(X0, X1, H, '#f4efe4'); const q = rng(33), P = ['#b8513c', '#2f7f8c', '#d9a53a', '#3f5f8c', '#e8dcc0', '#6f9a5c'];
    for (let z = -8; z > z1 + 6; z -= 14.6) for (const [x, e] of [[X1 - .03, -1], [X0 + .03, 1]]) for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { const d = Math.hypot(i - 4, (j - 2) * 1.3); S.box(.05, .36, .42, x, 2.35 + j * .38, z - (i - 4) * .44, P[(Math.floor(d) + (q() > .8 ? 1 : 0) + Math.round(-z / 14)) % 6]); }
    cols(z => { for (const x of [iw - 2.4, iw + 2.4]) { S.cyl(.42, .42, H - PH, x, (H + PH) / 2, z, '#d8c9ae', 6); S.cyl(.45, .45, .3, x, PH + 2.5, z, '#b8513c', 6); S.cyl(.45, .45, .12, x, PH + 2.85, z, '#2f7f8c', 6); S.cyl(.47, .47, .3, x, PH + .15, z, '#7a5f4c', 6); } S.box(X1 - X0, .3, .5, cx, H - .15, z, '#e3d8c3'); G.box(3, .1, .5, iw, H - .12, z - 3.3, '#fff2d2'); for (const x of [-3, iw * 2 + 3]) G.box(1.2, .1, .5, x, H - .12, z - 3.3, '#fff2d2'); });
    for (let z = -12; z > z1 + 6; z -= 20) bench(S, iw, z, '#8a5a34'); names(g, st, [-15.3, -44.5, -73.7].flatMap(z => [[X1 - .06, 3.1, z, -1], [X0 + .06, 3.1, z, 1]]), '#eee6d6', '#8a3324', 6);
  } else if (k === 'brutal') { // 1973: бетонные рёбра, круглые лампы
    H = 5.3; wall('#a5a29b'); for (let z = -1; z > z1; z -= 2) for (const x of [X1 - .08, X0 + .08]) S.box(.16, H, .35, x, H / 2, z, '#8f8c85'); stripe(1.4, .5, '#c8452e'); ceil(X0, X1, H, '#8a8781');
    for (let z = -1.7; z > z1; z -= 3.35) S.box(X1 - X0, .6, .4, cx, H - .3, z, '#a09d96'); for (const x of [-3, iw - 1.6, iw + 1.6, iw * 2 + 3]) { S.box(.4, .6, L, x + 1.2, H - .3, mz, '#a09d96'); for (let z = -3.35; z > z1; z -= 3.35) G.cyl(.42, .42, .12, x, H - .35, z, '#ffe9c0', 14); }
    cols(z => { for (const x of [iw - 2.4, iw + 2.4]) { S.box(.7, H - PH - .5, .9, x, (H + PH - .5) / 2, z, '#aaa79f'); S.box(1.3, .5, 1.5, x, H - .72, z, '#aaa79f'); S.box(.74, .16, .94, x, PH + 1.6, z, '#c8452e'); } }); for (let z = -14; z > z1 + 6; z -= 20) bench(S, iw, z, '#c8452e');
    names(g, st, [-18, -52, -86].flatMap(z => [[X1 - .18, 2.9, z, -1], [X0 + .18, 2.9, z, 1]]), '#3a3936', '#ffffff');
  } else if (k === 'amber') { // 1986: светящиеся стены
    H = 5.2; wall('#4a2f1c'); ceil(X0, X1, H, '#5a3a22'); const q = rng(44); for (let z = -1.5; z > z1; z -= 3) for (const x of [X1 - .04, X0 + .04]) { for (let j = 0; j < 3; j++) G.box(.06, .82, 2.7, x, 1.35 + j * .95, z, ['#ffb03a', '#ff9420', '#ffc65e'][Math.floor(q() * 3)]); S.box(.14, 4.2, .16, x, 2.2, z - 1.5, '#c9973f'); }
    cols(z => { for (const x of [iw - 2.4, iw + 2.4]) { S.cyl(.36, .36, H - PH, x, (H + PH) / 2, z, '#3a2a20', 16); G.cyl(.385, .385, .12, x, PH + 2.9, z, '#ffc65e', 16); G.cyl(.385, .385, .12, x, PH + .5, z, '#ffc65e', 16); } S.box(X1 - X0, .24, .5, cx, H - .12, z, '#c9973f'); });
    for (const x of [-3, iw, iw * 2 + 3]) for (let z = -2.5; z > z1 + 1; z -= 5) G.box(x === iw ? 1.4 : .3, .08, 3.6, x, H - .14, z, '#ffd89a'); for (let z = -14; z > z1 + 6; z -= 20) bench(S, iw, z, '#a9743c');
    names(g, st, [-18, -52, -86].flatMap(z => [[X1 - .1, 4.35, z, -1], [X0 + .1, 4.35, z, 1]]), '#2b2019', '#ffffff', 6, .62);
  } else if (k === 'steel') { // 2008: стальной ребристый свод, жёлтые арки
    H = 3; wall('#a7aeb4', PH - .1, 3.1); vault(S, cx, (X1 - X0) / 2, 3, 3.6, z0, z1, i => i % 2 ? '#b9c1c7' : '#98a1a8', 20, .85); for (let z = -6; z > z1; z -= 12) { rib(S, cx, 8.9, 3, 3.5, z, .22, .7, '#e6b325', 18); for (const x of [X1 - .15, X0 + .15]) S.box(.3, 2, .7, x, 2.05, z, '#e6b325'); }
    for (const a of [.3, .5, .7]) G.box(.35, .08, L - 2, cx + Math.cos(PI * a) * 8.7, 3 + Math.sin(PI * a) * 3.38, mz, '#f4fbff'); for (const x of [X1 - .06, X0 + .06]) S.box(.06, .3, L, x, 1.7, mz, '#2f3f4a'); for (let z = -18; z > z1 + 6; z -= 24) { bench(S, X1 - .8, z, '#2f3f4a'); bench(S, X0 + .8, z, '#2f3f4a'); }
    H = 6.8; names(g, st, [-24, -48, -84].flatMap(z => [[X1 - .1, 2.5, z, -1], [X0 + .1, 2.5, z, 1]]), '#2f3f4a', '#ffffff', 5.4, .66);
  } else if (k === 'wave') { // 2021: белые волны под потолком
    H = 6.2; wall('#dfe8ed'); stripe(1.1, 1.9, '#3f7f9c'); stripe(2.12, .1, '#ffffff'); ceil(X0, X1, H, '#5f8296');
    for (let z = -.8; z > z1; z -= 1.3) for (let i = 0; i < 12; i++) { const w = (X1 - X0) / 12, x = X0 + w * (i + .5), y = u => 5.35 + Math.sin(u * .55 + z * .09) * .42, a = y(x - w / 2), b = y(x + w / 2); S.box(w + .06, .32, .12, x, (a + b) / 2, z, '#f6fafc', 0, 0, Math.atan2(b - a, w)); }
    for (const x of [-3.2, iw, iw * 2 + 3.2]) G.box(.22, .06, L - 2, x, H - .06, mz, '#bfeaff'); cols(z => { if (Math.round(-z / 6.7) % 2) for (const x of [iw - 2.4, iw + 2.4]) { S.cyl(.2, .5, 4.6, x, PH + 2.3, z, '#f6fafc', 14); G.cyl(.54, .54, .06, x, PH + .05, z, '#7fd8ff', 14); } });
    for (let z = -12; z > z1 + 6; z -= 16) { S.box(1.1, .46, 3.2, iw, PH + .23, z, '#f2f6f8'); G.box(1.14, .05, 3.24, iw, PH + .05, z, '#7fd8ff'); }
    names(g, st, [-18, -52, -86].flatMap(z => [[X1 - .06, 2.95, z, -1], [X0 + .06, 2.95, z, 1]]), '#dfe8ed', '#1f4f68');
  } else if (k === 'lift') { // 2025: «горизонтальный лифт», стены с дверями ставит gates()
    H = 4.6; wall('#dfe5ea', -.2, H); stripe(.95, 2, '#33506e'); stripe(2, .08, '#c5ced6'); ceil(X0, X1, H, '#f2f4f5'); const hall = isl ? [iw] : [(PE + X1) / 2, (X0 + opp - PE) / 2];
    for (const x of hall) { for (const e of [-1.3, 1.3]) G.box(.24, .06, L - 2, x + e, H - .05, mz, '#ffffff'); for (let z = -3; z > z1; z -= 6) S.box(isl ? 6.2 : 4.4, .16, .3, x, H - .08, z, '#c5ced6'); }
    for (const x of [0, opp]) G.box(.14, .06, L - 2, x + (x ? -1 : 1) * 1.1, H - .05, mz, '#dfeeff'); for (let z = -14; z > z1 + 6; z -= 18) if (isl) bench(S, iw, z, '#33506e'); else { bench(S, X1 - .7, z, '#33506e'); bench(S, X0 + .7, z, '#33506e'); }
    for (const [x, e] of [[X1 - .02, -1], [X0 + .02, 1]]) for (let z = -5; z > z1; z -= 9) frieze(S, st.art, x, 3.05, z, e, st.gate.art, 1.3); names(g, st, [-18, -52, -86].flatMap(z => [[X1 - .06, 2.45, z, -1], [X0 + .06, 2.45, z, 1]]), '#dfe5ea', '#1c2a38', 6, .7);
  } else { // 2024: линии света
    H = 6.6; wall('#e9ecee', -.2, 3.2); stripe(1.1, 1.9, '#2a2d31'); vault(S, cx, (X1 - X0) / 2, 3.2, 3.4, z0, z1, i => i % 2 ? '#f4f6f7' : '#e4e8ea', 16);
    for (let z = -3; z > z1; z -= 6) rib(G, cx, 8.42, 3.2, 3.34, z, .06, .16, i => i > 5 && i < 10 ? '#ffffff' : ['#7ff0d0', '#ffcf7a', '#8fc8ff'][Math.round(-z / 6) % 3]);
    for (let z = -12; z > z1 + 6; z -= 16) { S.box(1.3, .5, 3.4, iw, PH + .25, z, '#f2f4f5'); G.box(1.34, .05, 3.44, iw, PH + .06, z, '#5fe0bc'); S.cyl(.42, .3, .5, iw, PH + .72, z, '#3f8a4c', 8); S.ball(.6, iw, PH + 1.2, z, '#58a85c', 1); }
    names(g, st, [-18, -52, -86].flatMap(z => [[X1 - .06, 2.65, z, -1], [X0 + .06, 2.65, z, 1]]), '#e9ecee', '#17191b');
  }
  // торцы: стена с отверстиями тоннелей, у береговых станций — общий проём
  if (k !== 'bridge' && k !== 'yard' && st.look !== 'river') for (const [z, d] of [[z0 + .02, -1], [z1 - .02, 1]]) {
    const hs = []; if (isl) { hs.push(portal(0, 1), portal(opp, -1)); if (k === 'msk') hs.push(MOSCOW.hole(T, st, iw, PH)); } else hs.push(new T.Path([[-6.3, -.3], [2.3, -.3], [2.3, 4.5], [-6.3, 4.5]].map(p => new T.Vector2(...p))));
    const col = { column: '#cbbb98', pylon: '#d9c79d', tile: '#a9bdb0', cosmic: '#55627e', neo: '#34383d', garden: '#a9bb9d', mosaic: '#c9bca6', brutal: '#7d7a74', amber: '#4a2f1c', steel: '#767d83', wave: '#b7c6cf', lift: '#b9c2c9', msk: st.sport ? '#eef0ec' : '#d3d1c8' }[k], P = new Batch(.7); P.at(ext(sh([[X0 - .5, -.4], [X1 + .5, -.4], [X1 + .5, 7.2], [X0 - .5, 7.2]], hs), .25), C(col), 0, 0, d > 0 ? z - .25 : z); g.add(P.mesh(M.two));
    if (isl) { S.at(new T.CircleGeometry(2.6, 28), '#030303', opp, 1.72, z - d * .6 , 0, d > 0 ? 0 : PI, 0); if (k !== 'msk' && (d < 0 || k === 'neo' || k === 'column')) { S.box(5, 3, .3, iw, PH + 1.5, z + d * .1, '#5b5751'); for (let i = 0; i < 8; i++) S.box(3.6, .16, .3, iw, PH + .1 + i * .34, z + d * (.3 + i * .02) , '#8b8f92'); G.box(3.4, .5, .1, iw, PH + 3.3, z + d * .3, '#cfe9ff'); } }
  }
  // указатель остановки первого вагона
  const sx = isl ? -PE - .5 : PE + .5; for (let i = 0; i < 6; i++) S.box(.08, .25, .08, sx, PH + .12 + i * .25, -(st.stop - st.a), i % 2 ? '#ffffff' : '#c8261e'); S.box(.06, .4, .5, sx, PH + 1.7, -(st.stop - st.a), '#e8b52a');
  g.add(S.mesh(M.plain), F.mesh(mat({ map: FM || TX['f_' + (k === 'yard' ? 'bridge' : k)] })), BB.mesh(M.bed), G.mesh(M.plain)); put(g, st.a); chunk(st.a, st.b, g); st.g = g; st.iw = iw; st.X1 = X1;
}

/* ---------- МОСТ, РЕКА, ГОРОД ---------- */
/* Ночь над рекой: те же дома, вода и берега, но темнее; горят окна, фонари на мосту и луна */
let deckG = null;
function night(on, wet) { night.on = on; rainOn = !!wet; for (const g of opens.map(o => o.g).concat(deckG || [])) { const u = g.userData, sky = u.sky; for (const [m, c] of u.tint) m.color.set(on ? c : wet ? '#8f9aa6' : '#ffffff'); u.win.map = on ? TX.winN : TX.win; u.win.needsUpdate = true; sky.material.map = on ? TX.skyN : TX.sky; sky.material.needsUpdate = true; u.lamps.visible = on; sky.material.color.set(wet ? '#8a919a' : '#ffffff'); } }
/* Ливень над мостом: штрихи вокруг камеры */
let rainOn = false, rainM = null;
function rain(cam, dt, v) { const on = rainOn && (isOpen(rain.s) || !!deckG && deckG.visible); if (!rainM) { if (!on) return; const P = []; for (let i = 0; i < 700; i++) { const x = (Math.random() - .5) * 30, y = Math.random() * 16, z = (Math.random() - .5) * 44; if (Math.abs(x) < 2 && Math.abs(z) < 3) continue; P.push(x, y, z, x + .04, y + .55, z); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); rainM = new T.LineSegments(g, new T.LineBasicMaterial({ color: '#cfdde8', transparent: true, opacity: .5, fog: false })); rainM.frustumCulled = false; scene.add(rainM); rainM.t = 0; } rainM.visible = on; if (!on) return; rainM.t = (rainM.t + dt * 14) % 4; const p = cam.position; rainM.position.set(p.x, p.y - 5 - rainM.t, p.z); }
/* Острова у моста: деревья, маяк и парусники */
function islands(O, r, L, wy, b0, b1) {
  for (const [x, z, q] of [[46, .3, 15], [-62, .45, 20], [95, .62, 26], [-34, .78, 11], [-130, .25, 24], [150, .4, 18], [38, .85, 10]]) { const Z = -lerp(b0 + 25, b1 - 25, z); O.cyl(q * .86, q, 3, x, wy + 1, Z, '#d9c99a', 16); O.cyl(q * .74, q * .86, 1, x, wy + 2.9, Z, '#7fae5c', 16); for (let i = 0; i < q; i++) { const a = r() * 7, d = Math.sqrt(r()) * q * .62, k = 1.6 + r() * 2; O.cyl(.16, .24, 2.4, x + Math.cos(a) * d, wy + 4.4, Z + Math.sin(a) * d, '#6b5138', 5); O.ball(k, x + Math.cos(a) * d, wy + 5.6 + k * .7, Z + Math.sin(a) * d, ['#4f8a3f', '#6a9f45', '#3f7a42'][i % 3], 1); } }
  const X = 46, Z = -lerp(b0 + 25, b1 - 25, .3); for (let i = 0; i < 6; i++) O.cyl(1.7 - i * .14, 1.84 - i * .14, 3, X, wy + 4.6 + i * 3, Z, i % 2 ? '#d8402c' : '#f6f7f7', 14); O.cyl(1.5, 1.5, .3, X, wy + 21.3, Z, '#3a4046', 14); O.cyl(.8, .8, 1.6, X, wy + 22.2, Z, '#ffe9a8', 10); O.cyl(.1, 1.1, 1, X, wy + 23.5, Z, '#d8402c', 12);
  for (const [x, z, c] of [[22, .5, '#ffffff'], [-24, .2, '#ffe2b0'], [70, .8, '#ffffff'], [-85, .7, '#ffd0d8']]) { const q = -lerp(b0 + 20, b1 - 20, z); O.box(1.6, .7, 5, x, wy + .4, q, '#8a4a2c'); O.cyl(.07, .07, 8, x, wy + 4.6, q, '#d9dde0', 5); O.at(ext(sh([[0, 0], [3, 0], [0, 6.6]]), .06), c, x, wy + 1.5, q - .1, 0, PI / 2); O.at(ext(sh([[0, 0], [1.9, 0], [0, 5.4]]), .06), c, x, wy + 1.5, q + .1, 0, -PI / 2); }
}
/* Что вокруг открытых станций вдали от реки. Земля чуть ниже пути; move двигает то, что движется */
const GY = -1.35, tree = (O, x, z, k, c) => { O.cyl(.2, .3, 3, x, GY + 1.5, z, '#6b5138', 5); O.ball(k, x, GY + 2.5 + k * .8, z, c, 1); }, GREEN = ['#4f8a3f', '#6a9f45', '#3f7a42'];
const hills = (O, L) => { for (const [z, d] of [[14, 1], [-L - 14, -1]]) for (const [x, q, s] of [[-2, 62, .2], [-70, 50, .17], [64, 54, .16]]) O.ball(q, x, GY - 2, z + d * q * .55, '#79a957', 2, [1, s + .08, .55]); };
const house = (O, x, z, c, q, ry = 0) => { O.box(8 * q, 4 * q, 7 * q, x, GY + 2 * q, z, c, 0, ry, 0); O.at(ext(sh([[-4.8 * q, 0], [4.8 * q, 0], [0, 3.4 * q]]), 7.6 * q), '#a3503a', x - Math.sin(ry) * 3.8 * q, GY + 4 * q, z - Math.cos(ry) * 3.8 * q, 0, ry); for (const e of [-2, 2]) O.box(1.3 * q, 1.4 * q, 7.1 * q, x + Math.cos(ry) * e * q, GY + 2.2 * q, z - Math.sin(ry) * e * q, '#54748a', 0, ry, 0); };
const GROUND = {
  field({ g, O, L, r, U }) {
    O.box(1900, 1, L + 900, 0, GY - .5, -L / 2, '#86b25e'); hills(O, L); const C = ['#e3c64a', '#d9b95f', '#9cc067', '#c9a94e', '#7aa653', '#ead77a'];
    for (let i = 0; i < 34; i++) { const e = i % 2 ? 1 : -1, x = e * (70 + Math.floor(i / 2) % 4 * 92), z = 20 - Math.floor(i / 8) * 190 - r() * 8, c = C[Math.floor(r() * 6)]; O.box(84, .12, 92, x, GY + .05 + i * .002, z, c); for (let k = 0; k < 10; k++) O.box(84, .1, 1.1, x, GY + .12, z - 41 + k * 9, '#8f9a48'); }
    for (let i = 0; i < 46; i++) { const e = r() > .5 ? 1 : -1, x = e * (22 + r() * 260), z = 20 - r() * (L + 60); if (r() > .45) tree(O, x, z, 2 + r() * 2.4, GREEN[i % 3]); else O.cyl(1.3, 1.3, 1.9, x, GY + 1.3, z, '#d9b25a', 12, 0, 0, PI / 2); }
    for (let i = 0; i < 9; i++) house(O, -120 - r() * 70, -430 - i * 30 + r() * 8, ['#e9dcc0', '#cfdde2', '#d9b98f', '#f2eee2'][i % 4], .9 + r() * .3, r() * .6);
    const B = new Batch(1); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; B.box(.9, 17, .25, -Math.sin(a) * 9, Math.cos(a) * 9, 0, '#f6f8f9', 0, 0, a); } B.ball(1.1, 0, 0, .1, '#dfe4e7', 1); const geo = B.geo(), m = mat({ fog: false }), rot = []; U.mats = [m];
    for (const [x, z] of [[62, -90], [-66, -190], [120, -260], [58, -400], [-58, -440], [95, -520], [-110, -560], [52, -610], [-60, -655], [130, -690], [-150, -330], [170, -430]]) { const H = 34 + r() * 10; O.cyl(.7, 1.4, H, x, GY + H / 2, z, '#eef1f3', 10); O.box(1.6, 1.7, 5, x, GY + H + .4, z - .4, '#e3e8eb'); const q = new T.Mesh(geo, m); q.position.set(x, GY + H + .4, z + 2.5); q.userData.k = .7 + r() * .5; q.userData.a = r() * 6; g.add(q); rot.push(q); }
    U.move = t => { for (const q of rot) q.rotation.z = q.userData.a - t * q.userData.k; };
  },
  air({ g, O, W, L, r, U, a }) {
    O.box(1900, 1, L + 900, 0, GY - .5, -L / 2, '#8db566'); const RX = 84; O.box(46, .1, L + 800, RX, GY + .04, -L / 2, '#6b7075'); for (let z = 320; z > -L - 380; z -= 26) O.box(.9, .06, 13, RX, GY + .12, z, '#f2f4f4'); for (const e of [-21, 21]) O.box(.7, .06, L + 800, RX + e, GY + .12, -L / 2, '#f2f4f4'); for (let z = 300; z > -L - 360; z -= 22) for (const e of [-24.5, 24.5]) O.box(.5, .6, .5, RX + e, GY + .35, z, '#ffe08a');
    O.box(100, .1, 250, -80, GY + .04, -a - 35, '#8b9095'); const jet = (B, x, y, z, ry, c) => { const s = Math.sin(ry), k = Math.cos(ry), P = (u, v) => [x + u * k + v * s, z - u * s + v * k], put3 = (w, h, d, u, yy, v, col) => { const [X, Z] = P(u, v); B.box(w, h, d, X, y + yy, Z, col, 0, ry, 0); }; { B.cyl(1.9, 1.9, 24, x, y + 3.4, z, '#f4f6f8', 14, PI / 2, 0, -ry); } let q = P(0, -12); B.ball(1.9, q[0], y + 3.4, q[1], '#f4f6f8', 2, [1, 1, 1.5]); q = P(0, 12); B.ball(1.9, q[0], y + 3.7, q[1], '#f4f6f8', 2, [.85, .85, 2.2]); put3(28, .35, 3.6, 0, 2.7, .6, '#d5dbe0'); put3(10, .28, 2.2, 0, 4.4, 14, '#d5dbe0'); put3(.35, 5.4, 3.2, 0, 7, 14, c); put3(3.86, .5, 18, 0, 3.7, 0, '#4a6478'); put3(3.9, .5, 24, 0, 2.6, 0, c); for (const e of [-5, 5]) { const [X, Z] = P(e, -.6); B.cyl(.9, .8, 3.2, X, y + 1.7, Z, '#8f999f', 12, PI / 2, 0, -ry); } for (const [u, v] of [[0, -9], [-2, 2], [2, 2]]) put3(.35, 1.7, .9, u, .8, v, '#3a3f44'); };
    [['#2f6fd0', -60], ['#d6336c', -105], ['#e0782a', -150], ['#1f9d7a', -195]].forEach(([c, z]) => jet(O, -62, GY, z - a + 90, -PI / 2, c));
    const tz = -a - 35, X = -122; for (const [nx, nz, q] of [[1, 0, 190], [-1, 0, 190], [0, 1, 34], [0, -1, 34]]) W.quad(X + nx * 17, GY + 8, tz + nz * 95, nx, nz, q, 16, [0, 0, q / 16, 1], '#d9e6ee'); O.box(40, 1.2, 198, X, GY + 16.6, tz, '#f0f3f5'); O.box(41, .8, 199, X, GY + 15.6, tz, '#2f6fd0'); O.cyl(2.6, 3.4, 34, -92, GY + 17, -a + 125, '#e6eaed', 12); O.cyl(5.4, 3.8, 4.4, -92, GY + 36, -a + 125, '#4a6a80', 12); O.cyl(5.8, 5.8, .8, -92, GY + 38.6, -a + 125, '#f0f3f5', 12); O.cyl(.12, .12, 6, -92, GY + 42, -a + 125, '#d8402c', 5);
    for (let i = 0; i < 40; i++) { const e = i % 3 ? 1 : -1, x = e > 0 ? 135 + r() * 200 : -150 - r() * 120, z = 20 - r() * (L + 60); tree(O, x, z, 1.8 + r() * 2, GREEN[i % 3]); } for (let z = 10; z > -L; z -= 5) for (const x of [34]) O.box(.1, 2, .1, x, GY + 1, z, '#aab2b7'); for (const y of [.8, 1.9]) O.box(.05, .06, L, 34, GY + y, -L / 2, '#aab2b7');
    const B = new Batch(1); jet(B, 0, 0, 0, 0, '#d6336c'); const m = mat({ fog: false }), p = new T.Mesh(B.geo(), m); U.mats = [m]; g.add(p); U.move = t => { const u = t % 26, run = Math.min(u, 11), d = run * run * 2.3 + Math.max(0, u - 11) * 50.6, h = Math.max(0, u - 9.5); p.position.set(RX, GY + h * h * 1.05, -a + 160 - d); p.rotation.x = Math.min(.24, h * .12); p.visible = d < 950; };
  }
};
function openWorld(OPEN) {
  const BR = OPEN[2], g = new T.Group(), O = new Batch(1), BB = new Batch(.95), W = new Batch(1), L = OPEN[1] - OPEN[0], r = rng(21), a = ST[BR].a - OPEN[0], day = o => mat(Object.assign({ fog: false }, o)); put(g, OPEN[0]);
  const bank0 = 70, bank1 = L - 45, wy = -19, land = ST[BR].land || 'river', river = land === 'river', U = g.userData, isl = ST[BR].side === 'L', OX = isl ? OPPI : OPPS, mx = OX / 2, xl = OX - 2.7;
  for (const x of [0, OX]) for (const [p, q] of [[0, a], [a + PLAT, L]]) { const z = -(p + q) / 2, d = q - p; BB.face([x - 1.4, -.16, -p], [x + 1.4, -.16, -p], [x + 1.4, -.16, -q], [x - 1.4, -.16, -q], '#ffffff', undefined, [0, 0, 1, 0, 1, d / 2.6, 0, d / 2.6]); for (const e of [-.76, .76]) O.box(.09, .16, d, x + e, -.08, z, '#b4babd'); O.box(.24, .2, d, x + (x ? -1.42 : 1.42), .2, z, '#b39742'); }
  O.box(5.6 - OX, 1, L, mx, -.7, -L / 2, '#9aa3a7'); for (const x of [2.7, xl]) { O.box(.12, .1, L, x, 1, -L / 2, '#dfe6e8'); for (let z = 0; z > -L; z -= 3) O.box(.08, 1.2, .08, x, .4, z, '#dfe6e8'); }
  if (river) { for (let z = -bank0 - 10; z > -bank1; z -= 55) { O.box(2 - OX, 18, 3, mx, -10, z, '#b9beb9'); O.box(5 - OX, 1.4, 4, mx, -1.9, z, '#a7ada9'); }
  for (let z = -bank0; z > -bank1 - 1; z -= 8) for (const x of [3.1, OX - 3.1]) { const h = 5 * Math.sin(PI * (((-z - bank0) % 55) / 55)); O.box(.3, .3, 8.4, x, -2 - h * .5, z - 4, '#5f8f9f'); }
  // берега: зелёные склоны к воде и набережные
  for (const [e, d] of [[0, -1], [-L, 1]]) { const b = e ? L - bank1 : bank0; O.box(1400, 6, 26, 0, -4.2, e + d * 13, '#6f9a52'); O.face(...(d < 0 ? [[-700, wy + 1, e + d * b], [700, wy + 1, e + d * b], [700, -1.2, e + d * 26], [-700, -1.2, e + d * 26]].reverse() : [[-700, wy + 1, e + d * b], [700, wy + 1, e + d * b], [700, -1.2, e + d * 26], [-700, -1.2, e + d * 26]]), '#7fae5c', .95); O.box(1400, 3, 1.4, 0, wy + .6, e + d * b, '#c9c3b4');
    for (let i = 0; i < 90; i++) { const x = (r() - .5) * 700; if (Math.abs(x - mx) < (isl ? 22 : 14)) continue; const t = r(), z = e + d * lerp(6, b - 5, t), y = t * b < 26 ? -1.2 : lerp(-1.2, wy + 1, clamp((lerp(6, b - 5, t) - 26) / (b - 26), 0, 1)), k = 2.5 + r() * 3; O.cyl(.2, .3, 3, x, y + 1.4, z, '#6b5138', 5); O.ball(k, x, y + 2.4 + k * .8, z, ['#4f8a3f', '#6a9f45', '#3f7a42'][Math.floor(r() * 3)], 1); } }
  } else GROUND[land]({ g, O, W, L, r, U, a });
  // портальные стены
  for (const [z, d] of [[.1, 1], [-L - .1, -1]]) { const P = sh([[-90, -9], [90, -9], [90, 9], [40, 13], [-44, 13], [-90, 9]], isl ? [portal(0, 1), portal(OX, -1)] : [new T.Path([[-6.5, -.3], [2.5, -.3], [2.5, 4.7], [-6.5, 4.7]].map(p => new T.Vector2(...p)))]); if (isl) O.at(new T.CircleGeometry(2.6, 28), '#050505', OX, 1.72, z + d * .9); O.at(ext(P, .8), '#b3a992', 0, 0, d > 0 ? z : z - .8); O.box(100, 1, 1.4, -2, 13.2, z, '#d2c9b2'); }
  // дома по берегам
  if (river) for (let i = 0; i < 74; i++) { const sd = i % 2 ? 1 : -1, x = sd * (70 + r() * 560), far = r() > .5, z = far ? 60 + r() * 40 - 120 : -L - 20 + r() * 30, w = 16 + r() * 26, h = 18 + r() * r() * 90, d = 14 + r() * 14, zz = far ? 20 + r() * 6 : z; if (ST[BR].msk && (!far || x < -50)) continue; if (far && Math.abs(x) < 95 || !far && Math.abs(x) < 95) continue; const c = ['#f0e8da', '#dfe6ea', '#e8d3bf', '#cfdbe2', '#f5efe6'][i % 5]; for (const [nx, nz, q] of [[0, 1, w], [0, -1, w], [1, 0, d], [-1, 0, d]]) W.quad(x + nx * w / 2, h / 2 - 2, zz + nz * d / 2, nx, nz, q, h, [0, 0, Math.round(q / 8) / 2, Math.round(h / 8) / 2], c); O.box(w, .8, d, x, h - 1.8, zz, '#8d8f8f'); }
  if (ST[BR].msk) MOSCOW.banks(O, L, r, tree);
  let boat, water; if (river) { water = new T.Mesh(new T.PlaneGeometry(1400, bank1 - bank0, 1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: tex(512, 512, c => { c.fillStyle = '#4d8fb0'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${r() > .4 ? '210,238,248' : '30,80,110'},${r() * .3})`; c.fillRect(r() * 512, r() * 512, 10 + r() * 40, 2); } }, true), fog: false })); water.material.map.repeat.set(35, 8); water.position.set(0, wy, -(bank0 + bank1) / 2); g.add(water); g.userData.water = water;
  // теплоход
  const Bt = new Batch(1); Bt.box(5, 1.8, 26, 0, .8, 0, '#f4f6f7'); Bt.box(4, 1.7, 18, 0, 2.5, -1, '#ffffff'); Bt.box(4.1, .6, 16, 0, 2.7, -1, '#3f7f9c'); Bt.box(3, 1.4, 5, 0, 4, -5, '#ffffff'); Bt.box(5.1, .3, 26.1, 0, .5, 0, '#c8261e'); boat = Bt.mesh(day()); boat.rotation.y = PI / 2; boat.position.set(-60, wy, -(bank0 + bank1) / 2 - 40); g.add(boat); g.userData.boat = boat; if (ST[BR].land) islands(O, r, L, wy, bank0, bank1); }
  const sky = new T.Mesh(new T.SphereGeometry(1000, 24, 12), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, depthWrite: false, map: TX.sky = TX.sky || tex(16, 256, c => { const q = c.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#3f86c8'); q.addColorStop(.46, '#bfe0f0'); q.addColorStop(.5, '#f2f0e2'); q.addColorStop(1, '#8fb6c4'); c.fillStyle = q; c.fillRect(0, 0, 16, 256); }) })); sky.renderOrder = -10; g.add(sky); g.userData.sky = sky; opens.push({ g, a: OPEN[0], b: OPEN[1] });
  TX.skyN = TX.skyN || tex(1024, 512, c => { const q = c.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#060a1c'); q.addColorStop(.42, '#152347'); q.addColorStop(.5, '#3a3f66'); q.addColorStop(1, '#0a1020'); c.fillStyle = q; c.fillRect(0, 0, 1024, 512); for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(255,255,255,${.25 + r() * .7})`; const k = r() > .9 ? 2 : 1; c.fillRect(r() * 1024, r() * 235, k, k); } for (const x of [300, 812]) { c.fillStyle = '#f6efd2'; c.beginPath(); c.arc(x, 165, 9, 0, 7); c.fill(); } });
  TX.winN = TX.winN || tex(256, 256, c => { c.fillStyle = '#262c3c'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = r() > .55 ? ['#ffd98a', '#ffc766', '#ffe9b8', '#bfe0ff'][Math.floor(r() * 4)] : '#141a28'; c.fillRect(i * 32 + 6, j * 32 + 8, 20, 17); } }, true);
  const ln = new Batch(1.3); for (let z = -8; z > -L; z -= 24) { if (z < -a + 4 && z > -a - PLAT - 4) continue; for (const x of [2.7, xl]) { ln.box(.22, .22, .5, x, 3.9, z, '#ffe6b0'); ln.box(.07, 3.4, .07, x, 2.2, z, '#4a5058'); } } if (river) for (const [e, d] of [[0, -1], [-L, 1]]) for (let x = -420; x < 420; x += 28) ln.box(.7, .7, .7, x, wy + 5, e + d * (e ? L - bank1 : bank0) + d * -2, '#ffd79a');
  const mO = day({ side: T.DoubleSide }), mB = day({ map: TX.bed }), mW = day({ map: TX.win }), lm = ln.mesh(day()); lm.visible = false; Object.assign(g.userData, { win: mW, lamps: lm, tint: [[mO, '#39435e'], [mB, '#4a5268'], [mW, '#e8e4f0'], ...(river ? [[boat.material, '#8f98b4'], [water.material, '#26365c']] : (U.mats || []).map(m => [m, '#4a5470']))] });
  g.add(O.mesh(mO), BB.mesh(mB), W.mesh(mW), lm); scene.add(g);
}

/* Смотровая площадка над «Взлётной»: стоит отдельно, высоко над тоннелями, строится, когда на неё поднялись. Дороги туда нет, только метро */
const DECK = { x: 7, z0: -30, z1: -90, y: 1500, h: 7, hut: [-3.3, 3.3, -64, -56] };
function deck(go, dt) {
  if (!go) { if (deckG) deckG.visible = false; return; }
  if (!deckG) {
    const g = deckG = new T.Group(), O = new Batch(1), W = new Batch(1), U = g.userData, day = o => mat(Object.assign({ fog: false }, o)), r = rng(8), F = DECK.h, zc = (DECK.z0 + DECK.z1) / 2, D = DECK.z0 - DECK.z1; g.position.y = DECK.y; scene.add(g); GROUND.air({ g, O, W, L: 600, r, U, a: 60 });
    O.box(DECK.x * 2, .5, D, 0, F - .27, zc, '#8d969c'); for (let i = 0; i < 7; i++) for (let j = 0; j < 30; j++) O.box(1.94, .03, 1.94, -6 + i * 2, F, DECK.z0 - 1 - j * 2, (i + j) % 2 ? '#d9dee1' : '#c6cdd2'); for (let z = DECK.z0 - 4; z > DECK.z1; z -= 13) for (const x of [-5.4, 5.4]) O.cyl(.45, .55, F - GY, x, (F + GY) / 2 - .3, z, '#b9c1c6', 12);
    const rail = (w, d, x, z) => { for (const y of [.45, .8, 1.12]) O.box(w, .06, d, x, F + y, z, y > 1 ? '#2f6fd0' : '#aeb8be'); }; for (const x of [-DECK.x, DECK.x]) { rail(.07, D, x, zc); for (let z = DECK.z0; z >= DECK.z1; z -= 2) O.box(.08, 1.1, .08, x, F + .55, z, '#8b969d'); } for (const z of [DECK.z0, DECK.z1]) { rail(DECK.x * 2, .07, 0, z); for (let x = -6; x < 7; x += 2) O.box(.08, 1.1, .08, x, F + .55, z, '#8b969d'); }
    // павильон: выход из метро, стеклянный, с буквой «М»
    const [hx0, hx1, hz0, hz1] = DECK.hut, hz = (hz0 + hz1) / 2, gl = new Batch(1); O.box(7.4, .3, 8.8, 0, F + 3.3, hz, '#f2f5f7'); O.box(7.5, .22, 8.9, 0, F + 3.08, hz, '#2f6fd0'); for (const x of [hx0 + .15, hx1 - .15]) for (const z of [hz0 + .15, hz, hz1 - .15]) O.box(.2, 3, .2, x, F + 1.5, z, '#7f8b94'); O.box(.16, 2.8, 8, hx0 + .1, F + 1.45, hz, '#dfe7ec'); for (const z of [hz0 + .1, hz1 - .1]) gl.box(6.2, 2.7, .05, 0, F + 1.5, z, '#bfe0f0'); for (const d of [-2.6, 2.6]) gl.box(.05, 2.7, 2.4, hx1 - .1, F + 1.5, hz + d, '#bfe0f0'); O.box(4.6, .05, 2.4, -.2, F + .04, hz, '#2a3036'); for (const e of [-1.25, 1.25]) O.box(4.6, .9, .16, -.2, F + .5, hz + e, '#4d5860');
    const sign = (w, h, bg, t, x, y, z, ry) => { const m = new T.MeshBasicMaterial({ fog: false, map: tex(1024, Math.round(1024 * h / w), (c, W, H) => { H = Math.round(1024 * h / w); c.fillStyle = bg; c.fillRect(0, 0, 1024, H); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; KIT.fitText(c, t, 512, H * .53, 940, H * .66, 'bold $px "PT Sans Narrow","Arial Narrow",Arial'); }) }), q = new T.Mesh(new T.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.y = ry; g.add(q); };
    sign(5.6, .62, '#2f6fd0', 'МЕТРО «ВЗЛЁТНАЯ»', hx1 + .46, F + 2.72, hz, PI / 2); sign(6, .7, '#2f6fd0', 'СМОТРОВАЯ ПЛОЩАДКА', 0, F + 2.72, hz1 + .46, 0); sign(6, .7, '#2f6fd0', 'СМОТРОВАЯ ПЛОЩАДКА', 0, F + 2.72, hz0 - .46, PI); O.cyl(.08, .08, 1.2, 0, F + 4, hz, '#7f8b94', 8); for (const e of [-1, 1]) sign(1.5, 1.5, '#c8202c', 'М', 0, F + 5.2, hz + e * .06, e > 0 ? 0 : PI); O.box(1.6, 1.6, .1, 0, F + 5.2, hz, '#8a1620');
    // бинокли у перил, скамейки, вазоны и люди
    for (const z of [-38, -48, -72, -82]) { const x = 6.2; O.cyl(.06, .12, 1.15, x, F + .58, z, '#6d7880', 8); O.box(.5, .26, .34, x, F + 1.28, z, '#2f6fd0'); for (const e of [-.09, .09]) O.cyl(.07, .07, .2, x + .32, F + 1.3, z + e, '#1d2328', 8, 0, 0, PI / 2); }
    for (const z of [-36, -44, -76, -84]) { O.box(.6, .09, 2.4, -1, F + .48, z, '#b98a52'); O.box(.09, .5, 2.4, -1.28, F + .8, z, '#b98a52'); for (const e of [-.95, .95]) O.box(.5, .46, .1, -1, F + .23, z + e, '#5d6b75'); } for (const z of [-33, -40, -80, -87]) for (const x of [-5.8]) { O.cyl(.5, .38, .55, x, F + .28, z, '#c9b9a0', 10); O.ball(.52, x, F + .85, z, '#5a9a4c', 1); }
    const pr = rng(41); for (const [x, z] of [[5.6, -35], [5.7, -45.6], [5.5, -46.4], [5.8, -69], [5.6, -78], [-4.8, -50], [-5.2, -71], [1.6, -86]]) human(O, x, F, z, pr);
    const gm = mat({ transparent: true, opacity: .22, depthWrite: false, fog: false }); const gq = gl.mesh(gm); gq.renderOrder = 2; g.add(gq); const ln = new Batch(1.3); for (let z = DECK.z0 - 3; z > DECK.z1; z -= 9) for (const x of [-6.8, 6.8]) ln.box(.16, .16, .16, x, F + 1.25, z, '#ffe6b0'); for (let z = 300; z > -900; z -= 22) for (const e of [59.5, 108.5]) ln.box(.7, .8, .7, e, GY + .5, z, '#ffe08a');
    const sky = new T.Mesh(new T.SphereGeometry(1000, 24, 12), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, depthWrite: false, map: TX.sky })); sky.renderOrder = -10; sky.position.z = zc; g.add(sky); const mO = day({ side: T.DoubleSide }), mW = day({ map: TX.win }), lm = ln.mesh(day()); Object.assign(U, { sky, win: mW, lamps: lm, tint: [[mO, '#4a5470'], [mW, '#e8e4f0'], ...U.mats.map(m => [m, '#5a6480'])] }); g.add(O.mesh(mO), W.mesh(mW), lm); night(!!night.on, rainOn);
  }
  deckG.visible = true; boatT += dt; deckG.userData.move(boatT);
}

/* ---------- СВЕТОФОРЫ ---------- */
function buildSignals() {
  const list = []; ST.forEach((t, i) => { if (i === ST.length - 1) return; const a = t.b + 8, b = ST[i + 1].a - 14, n = Math.max(2, Math.round((b - a) / 230)); for (let k = 0; k <= n; k++) list.push(lerp(a, b, k / n)); }); list.push(ST[END].b + 8);
  const box = new Batch(.14); box.box(.3, .98, .2, 0, 0, -.12, '#202326'); box.box(.36, 1.04, .03, 0, 0, -.02, '#0e0f10'); const bg = box.geo(), bm = mat(), geo = new T.CircleGeometry(.1, 16);
  for (const s of list) { const g = new T.Group(); g.add(new T.Mesh(bg, bm)); const L = ['g', 'y', 'r'].map((c, i) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: '#222', fog: false })); m.position.set(0, .3 - i * .3, .01); g.add(m); return m; }); put(g, s, isOpen(s) ? 2.45 : 1.98, isOpen(s) ? 1.9 : 2.75); scene.add(g); signals.push({ s, g, L, st: '' }); }
}
const COL = { g: '#38ff82', y: '#ffc42e', r: '#ff3322' };
function setSignal(q, st) { if (q.st === st) return; q.st = st; ['g', 'y', 'r'].forEach((c, i) => q.L[i].material.color.set(c === st ? COL[c] : '#1c1f21')); }

/* ---------- ЛЮДИ ---------- */
const SKIN = ['#e6b893', '#d9a27a', '#f0c9a8', '#b97f58'], CLOTH = ['#2f3f5c', '#7a3b35', '#4c5b45', '#8a6a42', '#5a4668', '#b0543c', '#3f6f7a', '#c9b58a', '#333538', '#a83f52'], HAIR = ['#2b211a', '#5a3b22', '#8a6a3c', '#1b1b1d', '#a9a49a'];
function human(B, x, y, z, r, sit, col) { const c = col || CLOTH[Math.floor(r() * 10)], leg = ['#26282d', '#3b3f4a', '#4a3f35'][Math.floor(r() * 3)], sk = SKIN[Math.floor(r() * 4)], hr = HAIR[Math.floor(r() * 5)], h = .93 + r() * .14, s = sit || 0;
  const Y = sit ? y - .38 : y; for (const e of [-.1, .1]) if (sit) { B.box(.42, .15, .15, x + s * .28, y + .53, z + e, leg); B.box(.13, .5, .13, x + s * .45, y + .26, z + e, leg); } else B.box(.16, .84 * h, .15, x, Y + .42 * h, z + e, leg);
  B.cyl(.19, .23, .64 * h, x, Y + 1.13 * h, z, c, 8); B.ball(.2, x, Y + 1.38 * h, z, c, 1, [1, .5, 1.15]); for (const e of [-.27, .27]) B.box(.11, .6 * h, .11, x + s * .06, Y + 1.12 * h, z + e, c); B.ball(.125, x, Y + 1.6 * h, z, sk, 1, [1, 1.15, 1]); B.ball(.135, x - s * .03, Y + 1.66 * h, z, hr, 1, [1, .8, 1]); }
const peopleG = []; let pool = [];
function people() { const r = rng(77); for (let i = 0; i < 14; i++) { const B = new Batch(.85); human(B, 0, 0, 0, r); peopleG.push(B.geo()); } for (let i = 0; i < 90; i++) { const m = new T.Mesh(peopleG[i % 14], M.plain); m.visible = false; scene.add(m); pool.push({ m, st: 'off' }); } }

/* ---------- СБОРКА ---------- */
function init(sc) {
  root = sc; scene = new T.Group(); sc.add(scene); textures(); Object.assign(M, { plain: mat(), two: mat({ side: T.DoubleSide }), tub: mat({ map: TX.tub }), conc: mat({ map: TX.conc }), bed: mat({ map: TX.bed }) });
  tunnels(); ST.forEach(station); OPENS.forEach(openWorld); buildSignals(); people();
}
let boatT = 0;
function update(s, dt) {
  for (const c of chunks) c.g.visible = c.b > s - 160 && c.a < s + 420; for (const q of signals) q.g.visible = q.s > s - 30 && q.s < s + 420;
  for (const { g, a, b } of opens) { const o = g.visible = s > a - 260 && s < b + 130; if (!o) continue; boatT += dt; if (g.userData.move) g.userData.move(boatT); if (g.userData.boat) { g.userData.boat.position.x = -220 + (boatT * 3) % 440; g.userData.water.material.map.offset.x += dt * .01; } }
}
/* Фигура для миссий: рабочий в жилете с фонарём или пассажир у края */
function man(vest) { const B = new Batch(vest ? .95 : .9); human(B, 0, 0, 0, rng(vest ? 5 : 31)); if (vest) { B.box(.5, .52, .5, 0, 1.12, 0, '#ff7a1a'); B.box(.52, .07, .52, 0, 1.05, 0, '#f4f6d0'); B.box(.52, .07, .52, 0, 1.25, 0, '#f4f6d0'); B.ball(.16, 0, 1.72, 0, '#ffd23a', 1, [1, .8, 1]); B.box(.12, .16, .12, .3, .95, .3, '#fff6cf'); } else B.box(.05, .2, .12, -.25, 1.3, 0, '#9fd8ff'); const m = new T.Mesh(B.geo(), M.plain); scene.add(m); return m; }
/* Убрать ветку целиком, чтобы построить другую */
function dispose() { root.remove(scene); KIT.dispose(scene); for (const k in TX) TX[k].dispose(); }
return { line: LN, GAPS, deck, DECK, dispose, init, man, rain, set temp(v) { temp = v; }, night, get dark() { return !!night.on; }, get wet() { return rainOn; }, update, at, put, yAt, grade, limitAt, isOpen, oppX, bright, gates, gate, stAt, setSignal, human, ST, CURVES, LEN, OPENS, DBL, PH, PE, signals, pool, M };
};
