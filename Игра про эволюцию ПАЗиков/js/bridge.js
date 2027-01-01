/* Мост на трассе над дорогой в Журавлёвку: плита, устои и опоры, насыпи с травой, обочины, ограждения, фонари, бордюры съездов.
   BRIDGE.build({ scene, mats, hw, ramps, asph, addCol, year, night, at0, abut, pier, shoulder })
     hw — ось трассы [{ x, z, y }], y — высота полотна; ramps — съезды [[{ x, z, y }…]…] или { R1: […] … }, asph — дорога под мостом [{ x, z }…];
     addCol(x, z, w, d, ry, уровень) — если передан, ставим столкновения: 'up' — только наверху, 'dn' — только внизу, '' — везде;
     at0 — середина моста в метрах по оси (без неё находим сами), abut и pier — устои и опоры в метрах от середины, shoulder: false — обочины рисует город.
   BRIDGE.setEra(год, ночь 0…1). Асфальт и разметку рисует city.js. Четыре сетки: бетон и металл, трава и обочины, лампы, пятна света. */
(function () {
'use strict';
const T = THREE, { Batch, tex, clamp, lerp } = KIT, PI = Math.PI, ROAD = 8, W = 11.3, SLAB = .52, SIDE = 1.5, G0 = .2;
const CON = '#a9a69c', CON2 = '#8f8c83', DARK = '#6f6d66', RAIL = '#c3c9cc', KERB = '#d0cec6', GRASS = '#6f8a4a', GRAVEL = '#a39d8b';
let C = null;

function track(P) {
  const q = [0]; for (let i = 1; i < P.length; i++) q.push(q[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z)); const L = q[q.length - 1];
  const seg = s => { let a = 0, b = q.length - 1; while (b - a > 1) { const m = a + b >> 1; if (q[m] <= s) a = m; else b = m; } return a; }, dir = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; return Math.atan2(b.x - a.x, b.z - a.z); };
  return { L, at(s, l = 0) { s = clamp(s, 0, L); const a = seg(s), A = P[a], B = P[a + 1], t = (s - q[a]) / Math.max(.001, q[a + 1] - q[a]), h0 = dir(a), d = dir(a + 1) - h0, h = h0 + Math.atan2(Math.sin(d), Math.cos(d)) * t; return { x: lerp(A.x, B.x, t) - Math.cos(h) * l, z: lerp(A.z, B.z, t) + Math.sin(h) * l, y: lerp(A.y || 0, B.y || 0, t), h }; } };
}
/* Четырёхугольники из точек [x, y, z]; up — развернуть лицом вверх, both — видно с двух сторон */
function quads(B, L, col, both) {
  const v = []; for (const [a, b, c, d] of L) for (const t of [[a, b, c], [a, c, d]]) { const ux = t[1][0] - t[0][0], uz = t[1][2] - t[0][2], wx = t[2][0] - t[0][0], wz = t[2][2] - t[0][2], f = uz * wx - ux * wz; if (both || f >= 0) v.push(...t[0], ...t[1], ...t[2]); if (both || f < 0) v.push(...t[0], ...t[2], ...t[1]); }
  if (!v.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); g.computeVertexNormals(); B.add(g, col);
}

function build(o) {
  dispose(); const t = track(o.hw), b = { solid: new Batch(), ground: new Batch(), lamp: new Batch(), pool: new Batch() }, { solid: S, ground: G } = b, Y = s => t.at(s).y, ab = o.abut || 13, pr = o.pier || 6, col = (...a) => o.addCol && o.addCol(...a);
  let M = o.at0; if (!M) { let a = 1e9, z = 0, top = 0; for (const p of o.hw) top = Math.max(top, p.y || 0); for (let s = 0; s < t.L; s += 5) if (Y(s) > top * .5) { a = Math.min(a, s); z = Math.max(z, s); } M = (a + z) / 2; }
  let s0 = M, s1 = M; while (s0 > 0 && Y(s0) > .02) s0 -= 2; while (s1 < t.L && Y(s1) > .02) s1 += 2; const P = (s, l, y) => { const p = t.at(s, l); return [p.x, y === undefined ? p.y : y, p.z]; };
  /* Брусок вдоль дороги: от s до e, вбок l, верх и низ относительно полотна; идёт с уклоном */
  const beam = (B, s, e, l, w, h, y, c) => { const p = t.at(s, l), q = t.at(e, l), dx = q.x - p.x, dz = q.z - p.z, dy = q.y - p.y, d = Math.hypot(dx, dz); B.add(new T.BoxGeometry(w, h, Math.hypot(d, dy) + .03), c, new T.Matrix4().makeRotationFromEuler(new T.Euler(-Math.atan2(dy, d), Math.atan2(dx, dz), 0, 'YXZ')).setPosition((p.x + q.x) / 2, (p.y + q.y) / 2 + y, (p.z + q.z) / 2)); };
  const box = (B, s, l, w, h, d, y, c) => { const p = t.at(s, l); B.box(w, h, d, p.x, y, p.z, c, 0, p.h, 0); return p; }, each = (a, z, st, f) => { const n = Math.max(1, Math.round((z - a) / st)); for (let i = 0; i < n; i++) f(lerp(a, z, i / n), lerp(a, z, (i + 1) / n)); };

  /* пролёт: плита из кусков, крайние балки, швы */
  each(M - ab - .5, M + ab + .5, 4.5, (s, e) => { beam(S, s, e, 0, W * 2, SLAB, -.07 - SLAB / 2, CON); for (const w of [1, -1]) { beam(S, s, e, w * (W + .1), .36, .86, -.3, CON2); for (const l of [3, 6, 9]) beam(S, s, e, w * l, .5, .1, -.1 - SLAB, CON2); } });
  for (const d of [-ab, ab]) box(S, M + d, 0, ROAD * 2, .05, .22, Y(M + d) + .012, '#2f3133'); for (const d of [-pr, pr]) box(S, M + d, 0, ROAD * 2, .05, .1, Y(M + d) + .008, '#3d3f41');
  /* опоры: ригель и четыре стойки, проезд между ними свободен */
  for (const d of [-pr, pr]) { const y = Y(M + d) - .07 - SLAB - .06; box(S, M + d, 0, 21, .7, 1, y - .35, CON2); for (const l of [-8.4, -2.8, 2.8, 8.4]) { const p = t.at(M + d, l); S.cyl(.38, .42, y - .6, p.x, (y - .6) / 2, p.z, CON, 10); S.cyl(.62, .7, .5, p.x, .4, p.z, CON2, 10); } const p = t.at(M + d); col(p.x, p.z, 18.4, 1.1, p.h, 'dn'); for (const w of [1, -1]) { const q = t.at(M + d, w * 10.5); S.box(.06, .9, 1.02, q.x, y - .35, q.z, '#e6c02e', 0, q.h, 0); } }
  /* устои, крылья и площадка под мостом */
  for (const w of [1, -1]) { const s = M + w * ab, y = Y(s) - .07, p = box(S, s + w * .4, 0, W * 2, y, .8, y / 2, CON); box(S, s - w * .25, 0, W * 2 - .6, .5, .7, y - SLAB - .32, CON2); for (const l of [-7.5, -2.5, 2.5, 7.5]) box(S, s - w * .02, l, .08, y - 1, .06, (y - 1) / 2, DARK); col(p.x, p.z, W * 2, .9, p.h, 'dn');
    for (const q of [1, -1]) { const h = y, e = 20.4 - W, k = [[s, W, 0], [s, W + e + .5, 0], [s, W + e + .5, .3], [s, W, h + .3]], A = k.map(([a, l, v]) => P(a, q * l, v)), B = k.map(([a, l, v]) => P(a + w * .5, q * l, v)); quads(S, [A, B, [A[2], A[3], B[3], B[2]], [A[1], A[2], B[2], B[1]]], CON, true); const c = t.at(s + w * .25, q * (W + e * .45)); col(c.x, c.z, e * .9, .7, c.h, 'dn'); }
    G.box(W * 2 + 8, .05, ab - 4.4, ...(v => [v.x, .21, v.z])(t.at(M + w * (4.3 + (ab - 4.4) / 2))), GRAVEL, 0, p.h, 0); each(-W - 3, W + 3, 7, (a, z) => { const u = t.at(M + w * 4.42, (a + z) / 2); S.box(z - a + .02, .2, .22, u.x, .32, u.z, KERB, 0, u.h, 0); }); }

  /* насыпи: трава от обочины до земли, обочина, бордюр. Подошва не дальше 20,9 м от оси трассы и не ближе 5 м к оси съезда */
  const RP = (Array.isArray(o.ramps) ? o.ramps : Object.values(o.ramps || {})).map(q => q.pts || q), toe = (s, w) => { let l = Math.min(20.9, W + .9 + Math.max(0, Y(s) - .05) * SIDE); const near = l => { const p = t.at(s, w * l); return RP.some(q => q.some((k, i) => { const n = q[i + 1]; if (!n || Math.abs(k.x - p.x) > 14 || Math.abs(k.z - p.z) > 14) return false; const dx = n.x - k.x, dz = n.z - k.z, u = clamp(((p.x - k.x) * dx + (p.z - k.z) * dz) / Math.max(.001, dx * dx + dz * dz), 0, 1); return Math.hypot(k.x + dx * u - p.x, k.z + dz * u - p.z) < 5.1; })); }; while (l > W && near(l)) l -= .2; return Math.max(W, l); };
  /* обочина начинается вровень с обочиной трассы и за 18 м расширяется до полной */
  let dn = 400; while (dn > ab && Math.max(Y(M - dn), Y(M + dn)) < .1) dn--; const wide = s => lerp(ROAD + 1.4, W - .05, clamp((dn + 2 - Math.abs(s - M)) / 18, 0, 1));
  for (const [a, z] of [[s0, M - ab], [M + ab, s1]]) for (const w of [1, -1]) {
    const A = [], E = [], K = []; each(a, z, 6, (s, e) => { const y = Y(s), v = Y(e), g = (q, l, h) => P(q, w * l, h); if (Math.max(y, v) > .1) { const k0 = toe(s, w), k1 = toe(e, w), m0 = Math.min(W + .9, k0), m1 = Math.min(W + .9, k1); A.push([g(s, wide(s) - .05, y + .13), g(e, wide(e) - .05, v + .13), g(e, m1, v + .06), g(s, m0, y + .06)], [g(s, m0, y + .06), g(e, m1, v + .06), g(e, k1, G0 - .02), g(s, k0, G0 - .02)]); } if (o.shoulder !== false && Math.min(y, v) > .1) { E.push([g(s, ROAD + .3, y + .14), g(e, ROAD + .3, v + .14), g(e, wide(e), v + .14), g(s, wide(s), y + .14)]); K.push([g(s, ROAD + .05, y + .15), g(e, ROAD + .05, v + .15), g(e, ROAD + .32, v + .15), g(s, ROAD + .32, y + .15)], [g(s, ROAD + .05, y - .05), g(e, ROAD + .05, v - .05), g(e, ROAD + .051, v + .15), g(s, ROAD + .051, y + .15)]); } });
    quads(G, A, GRASS); quads(G, E, '#a7a59b'); quads(G, K, KERB, true);
  }
  if (o.shoulder !== false) for (const w of [1, -1]) each(M - ab, M + ab, 6.5, (s, e) => beam(S, s, e, w * (ROAD + W) / 2, W - ROAD - .1, .2, .05, '#a7a59b'));

  /* на мосту и у его краёв — перила, дальше на подъёмах — отбойник */
  const B1 = ab + 12; for (const w of [1, -1]) {
    each(M - B1, M + B1, 5, (s, e) => { const l = w * (W - .05); beam(S, s, e, l, .3, .34, .3, KERB); beam(S, s, e, l, .1, .1, 1.3, RAIL); beam(S, s, e, l, .06, .06, .95, RAIL); beam(S, s, e, l, .06, .06, .66, RAIL); for (const k of [.17, .5, .83]) { const p = t.at(lerp(s, e, k), l); S.box(.09, .9, .09, p.x, p.y + .88, p.z, RAIL, 0, p.h, 0); } const m = t.at((s + e) / 2, l); col(m.x, m.z, .4, e - s, m.h, Math.abs((s + e) / 2 - M) < ab + 2.5 ? 'up' : ''); });
    for (const d of [1, -1]) { let far = B1; while (Y(M + d * far) > 1.1 && far < 400) far += 4; const [a, z] = d > 0 ? [M + B1, M + far] : [M - far, M - B1]; if (far > B1 + 4) each(a, z, 8, (s, e) => { const l = w * (W - .55); beam(S, s, e, l, .07, .32, .82, RAIL); beam(S, s, e, l - w * .05, .05, .07, .82, '#8d959a'); for (const k of [.25, .75]) { const p = t.at(lerp(s, e, k), l + w * .12); S.box(.1, .85, .14, p.x, p.y + .5, p.z, '#8d959a', 0, p.h, 0); } const m = t.at((s + e) / 2, l); col(m.x, m.z, .4, e - s, m.h, ''); }); if (!window.ROADSIDE) { const p = t.at(M + d * far, w * (W - .55)); S.box(.5, .5, .1, p.x, p.y + .82, p.z, '#c9382c', 0, p.h, 0); } }
  }

  /* фонари над трассой и светильники под плитой */
  const disc = new T.CircleGeometry(1, 18).rotateX(-PI / 2); for (const d of [-150, -110, -70, -32, 0, 32, 70, 110, 150]) { const w = Math.round(d / 30) % 2 ? 1 : -1, s = M + d, p = t.at(s, w * (W + .32)), q = t.at(s, w * (W - 2.1)), y = p.y, a = p.h + (w > 0 ? 1 : -1) * PI / 2; S.cyl(.08, .14, 8.4, p.x, y + 4, p.z, '#8d959b', 7); S.at(new T.BoxGeometry(.09, .09, 2.6), '#8d959b', (p.x + q.x) / 2, y + 8.15, (p.z + q.z) / 2, 0, a, 0); S.at(new T.BoxGeometry(.36, .16, .95), '#5f676d', q.x, y + 8.14, q.z, 0, a, 0); b.lamp.at(new T.BoxGeometry(.28, .05, .8), '#ffffff', q.x, y + 8.04, q.z, 0, a, 0); const e = t.at(s, w * 5), k = (Y(s + 2) - Y(s - 2)) / 4; b.pool.add(disc, '#ffffff', new T.Matrix4().makeRotationFromEuler(new T.Euler(-Math.atan(k), e.h, 0, 'YXZ')).scale(new T.Vector3(8, 1, 9)).setPosition(e.x, e.y + .07, e.z)); }
  for (const l of [-6, 6]) for (const d of [-4.6, 4.6]) { const p = t.at(M + d, l), y = Y(M + d) - .07 - SLAB - .12; S.box(.9, .1, .34, p.x, y, p.z, '#5f676d', 0, p.h, 0); b.lamp.box(.8, .05, .26, p.x, y - .07, p.z, '#ffffff', 0, p.h, 0); } for (const l of [-6, 6]) { const p = t.at(M, l); for (let k = 0; k < 2; k++) b.pool.add(disc, '#ffffff', new T.Matrix4().makeScale(9 - k * 3, 1, 9 - k * 3).setPosition(p.x, .34 + k * .01, p.z)); }

  /* съезды: бордюр и узкая обочина там, где съезд уже отошёл от трассы и ещё не влился в дорогу под мостом */
  const R = Array.isArray(o.ramps) ? o.ramps : Object.values(o.ramps || {}), hwd = (x, z) => { let d = 1e9; for (let s = Math.max(0, M - 560); s < M + 560; s += 6) { const p = t.at(s); d = Math.min(d, Math.hypot(p.x - x, p.z - z)); } return d; }, und = (x, z) => (o.asph || []).concat(C0(t, M)).reduce((d, p) => Math.min(d, Math.hypot(p.x - x, p.z - z)), 1e9), ry = p => p.y < .6 ? p.y : .26; // съезды идут по земле
  for (const q of R) { const r = track(q.pts || q), ok = (s, w) => { const p = r.at(s, w * 4.3); return hwd(p.x, p.z) > 13.6 && und(p.x, p.z) > 8.5 && !R.some(v => v !== q && (v.pts || v).some(k => Math.hypot(k.x - p.x, k.z - p.z) < 4.6)); }; for (const w of [1, -1]) { const K = [], E = []; each(0, r.L, 4, (s, e) => { if (!ok(s, w) || !ok(e, w)) return; const g = (a, l, y) => { const p = r.at(a, w * l); return [p.x, y, p.z]; }, y = ry(r.at(s)), v = ry(r.at(e)); K.push([g(s, 4.02, y + .14), g(e, 4.02, v + .14), g(e, 4.3, v + .14), g(s, 4.3, y + .14)], [g(s, 4.02, y - .05), g(e, 4.02, v - .05), g(e, 4.021, v + .14), g(s, 4.021, y + .14)]); E.push([g(s, 4.3, y + .12), g(e, 4.3, v + .12), g(e, 5.5, G0 + .02), g(s, 5.5, G0 + .02)]); }); quads(G, K, KERB, true); quads(G, E, GRASS); } }

  const g = new T.Group(), glow = new T.MeshBasicMaterial({ color: '#c9c9c0' }), pool = new T.MeshBasicMaterial({ map: tex(64, 64, c => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#000000'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }), color: '#ffd9a0', transparent: true, opacity: .42, blending: T.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  g.add(S.mesh(o.mats.solid, true, true), G.mesh(o.mats.ground, false, true), b.lamp.mesh(glow)); const pm = b.pool.mesh(pool); g.add(pm); o.scene.add(g); api.toe = toe; C = { g, glow, pool, pm, scene: o.scene, mid: t.at(M), M, tris: Object.values(b).reduce((n, q) => n + q.p.length / 9, 0), at: t.at };
  setEra(o.year || 1984, o.night || 0); return api;
}
/* Дорога под мостом между узлами: её в asph нет, поэтому добавляем прямую поперёк трассы */
function C0(t, M) { const L = []; for (let l = -46; l <= 46; l += 4) L.push(t.at(M, l)); return L; }
function setEra(year, night = 0) { if (!C) return; C.glow.color.set(night > .5 ? '#fff0d0' : '#c9c9c0'); C.pm.visible = night > .5; }
function dispose() { if (!C) return; C.scene.remove(C.g); C.g.children.forEach(m => m.geometry.dispose()); C.pool.map.dispose(); C.pool.dispose(); C.glow.dispose(); C = null; }
const api = window.BRIDGE = { build, setEra, dispose, get root() { return C && C.g; }, get tris() { return C ? C.tris : 0; }, get mid() { return C && C.mid; }, get at() { return C && C.at; }, toe: null, get M() { return C && C.M; } };
})();
