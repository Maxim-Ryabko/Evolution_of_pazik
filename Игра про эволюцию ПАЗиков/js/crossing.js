/* Железнодорожные переезды: настил, полушлагбаумы, красные огни, звонок. Закрываются перед каждым поездом. */
(function () {
'use strict';
const T = THREE, { Batch, clamp } = KIT, TOP = .44, STOP = 11.5;
const LIST = [{ a: [0, 3], b: [0, 4] }, { a: [4, 3], b: [4, 4] }, { a: [5, 2], b: [5, 3] }, { a: [6, 2], b: [6, 3] }], by = {}; let R, t = 0, bell = 0;
const sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
/* Насыпь переезда: дорога плавно поднимается к рельсам */
const hump = d => TOP * (1 - sm((Math.abs(d) - 6.5) / 15));
function lift(x, z) { if (R === undefined || Math.abs(z - R) > 22) return 0; for (const c of LIST) if (Math.abs(x - c.x - (z - R) * c.k) < 13.5) return hump(z - R); return 0; }
function build(o) {
  R = o.RAIL; const { ground: G, solid: S, scene, at, edge, mats } = o, K = (c, w0, w1, col, dy, y0) => { // полоса настила вдоль дороги
    const P = [], s0 = c.s - 22, n = 22; for (let i = 0; i < n; i++) { const q = [i, i + 1].map(k => { const s = s0 + k * 2, m = at(c.a, c.b, s, 0), y = Math.max(y0, hump(m.z - R)) + dy; return [at(c.a, c.b, s, w0), at(c.a, c.b, s, w1), y]; }), [A, B] = q; for (const [p, y] of [[A[0], A[2]], [B[1], B[2]], [A[1], A[2]], [A[0], A[2]], [B[0], B[2]], [B[1], B[2]]]) P.push(p.x, y, p.z); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < P.length; i += 9) for (let k = 0; k < 3; k++) { const v = P[i + 3 + k]; P[i + 3 + k] = P[i + 6 + k]; P[i + 6 + k] = v; } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); } g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); G.add(g, col); };
  for (const c of LIST) {
    const e = edge(c.a, c.b); c.s = (R - e.z) / e.dz; const m = at(c.a, c.b, c.s, 0); c.x = m.x; c.k = e.dx / e.dz; c.p = 0; c.on = false; c.L = e.L; by[c.a + '|' + c.b] = { c, s: c.s }; by[c.b + '|' + c.a] = { c, s: e.L - c.s };
    K(c, -8.05, 8.05, '#55585a', .012, 0); K(c, 8, 13.2, '#a7a59b', .014, .15); K(c, -13.2, -8, '#a7a59b', .014, .15);
    for (const o2 of [-.16, .16]) K(c, o2 - .06, o2 + .06, '#dcdcd4', .02, 0);
    for (const u of [-2.6, 2.6]) for (const q of [-1.7, 0, 1.7]) { const p = at(c.a, c.b, c.s + (u + q) / Math.cos(Math.atan(c.k)), 0); G.box(26, .1, q ? .5 : 1.2, p.x, TOP - .02, R + u + q, '#6f6a62'); } // резиновые плиты между рельсами
    c.lamp = [0, 1].map(() => new T.MeshBasicMaterial({ color: '#4a1210' })); c.white = new T.MeshBasicMaterial({ color: '#5a6068' }); const LB = [new Batch(), new Batch()], WB = new Batch(); c.arms = [];
    for (const [a, b, s] of [[c.a, c.b, c.s], [c.b, c.a, e.L - c.s]]) {
      const p = at(a, b, s - STOP + 1.3, 9.1), h = p.h, w = (l, f) => [p.x + Math.cos(h) * l + Math.sin(h) * f, p.z - Math.sin(h) * l + Math.cos(h) * f], y0 = hump(p.z - R), bx = (B, W, H, D, l, y, f, col, rz = 0) => { const q = w(l, f); B.at(new T.BoxGeometry(W, H, D), col, q[0], y, q[1], 0, h, rz); };
      { const q = at(a, b, s - STOP - .4, 4); G.box(7.6, .02, .45, q.x, hump(q.z - R) + .03, q.z, '#dcdcd4', 0, q.h); }
      bx(S, .16, 4.9, .16, 0, 2.5, 0, '#e8e8e4'); bx(S, 1.3, .55, .16, 0, 3.05, -.06, '#17191b'); for (const k of [-.36, .36]) { const q = w(k, -.17); LB[k < 0 ? 0 : 1].at(new T.CylinderGeometry(.19, .19, .08, 14).rotateX(Math.PI / 2), '#ffffff', q[0], 3.05, q[1], 0, h, 0); } { const q = w(0, -.17); bx(S, .4, .4, .14, 0, 2.5, -.06, '#17191b'); WB.at(new T.CylinderGeometry(.13, .13, .08, 12).rotateX(Math.PI / 2), '#ffffff', q[0], 2.5, q[1], 0, h, 0); }
      for (const z of [.62, -.62]) { bx(S, 1.7, .2, .05, 0, 4.6, -.08, '#ffffff', z); bx(S, 1.2, .07, .06, 0, 4.6, -.1, '#c8261e', z); const k = -Math.sign(z); bx(S, .95, .2, .05, k * .37, 3.87, -.08, '#ffffff', z); bx(S, .62, .07, .06, k * .39, 3.86, -.1, '#c8261e', z); } /* 1.3.2: путей два, поэтому под крестом ещё одна «галочка» */ bx(S, .7, 1.1, .7, 0, .6 + y0, .7, '#d9d9d2'); bx(S, .72, .3, .72, 0, .9 + y0, .7, '#c8261e');
      const arm = new T.Group(), A = new Batch(), n = 7; for (let i = 0; i < n; i++) A.box(1.03, .13, .1, .7 + i * 1.03, 0, 0, i % 2 ? '#ffffff' : '#d8261c'); A.box(1, .3, .3, -.5, 0, 0, '#6b7276'); arm.add(A.mesh(mats.solid, true)); const q = w(0, .7); arm.position.set(q[0], 1.2 + y0, q[1]); arm.rotation.order = 'YXZ'; arm.rotation.y = h; arm.rotation.z = 1.42; scene.add(arm); c.arms.push(arm); Object.assign(arm.userData, { h, x: q[0], z: q[1], y: 1.2 + y0, up: 0, out: 0, dir: 0, t: 0 });
      // щит «Переезд со шлагбаумом» заранее
      { const f = at(a, b, s - 44, 9.6), d = [-f.d.dx, -f.d.dz]; if (s > 52) { S.cyl(.045, .045, 3, f.x, 1.5, f.z, '#8a9094', 5); const g = new T.CylinderGeometry(.62, .62, .05, 3).rotateX(Math.PI / 2).rotateZ(Math.PI); S.at(g, '#d02a20', f.x, 2.7, f.z, 0, Math.atan2(d[0], d[1]), 0); S.at(new T.CylinderGeometry(.44, .44, .06, 3).rotateX(Math.PI / 2).rotateZ(Math.PI), '#ffffff', f.x + d[0] * .02, 2.72, f.z + d[1] * .02, 0, Math.atan2(d[0], d[1]), 0); for (const k of [-.16, 0, .16]) S.box(.05, .26, .02, f.x + d[0] * .06 + d[1] * k, 2.72, f.z + d[1] * .06 - d[0] * k, '#17191b', 0, Math.atan2(d[0], d[1]), 0); } }
      // «Приближение к железнодорожному переезду»: три, две и одна полоса, наклон к дороге
      for (const [m, n] of [[44, 3], [33, 2], [22, 1]]) { const f = at(a, b, s - m, 9.6), d = [-f.d.dx, -f.d.dz], ry = Math.atan2(d[0], d[1]), y = hump(f.z - R) + 1.45; if (n < 3) S.cyl(.045, .045, y + .6, f.x, (y + .6) / 2, f.z, '#8a9094', 5); S.box(.46, 1.3, .04, f.x + d[0] * .06, y, f.z + d[1] * .06, '#ffffff', 0, ry, 0); for (let k = 0; k < n; k++) { const v = (k - (n - 1) / 2) * .4, q = new T.Shape(); q.moveTo(-.23, v - .17); q.lineTo(.23, v + .03); q.lineTo(.23, v + .17); q.lineTo(-.23, v - .03); S.at(new T.ShapeGeometry(q), '#d02a20', f.x + d[0] * .09, y, f.z + d[1] * .09, 0, ry, 0); } }
    }
    scene.add(LB[0].mesh(c.lamp[0]), LB[1].mesh(c.lamp[1]), WB.mesh(c.white));
  }
}
/* Стрела на срезном болте: автобус её не ломает, а откидывает вбок по ходу движения. Через несколько секунд она встаёт на место.
   up — ниже не опускаться: под стрелой крыша, out — насколько откинута */
const ARM = 7.4;
function swing(a, z, dt) {
  const u = a.userData; if (u.dir) { u.t -= dt; if (u.t > 0) u.out = Math.min(1, u.out + dt * 5); else { u.out = Math.max(0, u.out - dt * .7); if (!u.out) u.dir = 0; } }
  a.rotation.z = Math.max(z, u.up, a.rotation.z - dt * .9); a.rotation.y = u.h - u.dir * 1.5 * sm(u.out); u.up = 0;
}
/* Автобус у стрелы: pts — точки кузова, r — полуширина, top — высота крыши, vx и vz — скорость. Вернёт true, когда стрелу только что откинули */
function hit(pts, r, top, vx, vz) {
  let ok = false; for (const c of LIST) { if (!pts.some(p => Math.abs(p.x - c.x) < 34 && Math.abs(p.z - R) < 34)) continue; for (const a of c.arms) {
    const u = a.userData, C = Math.cos(u.h), S = Math.sin(u.h), z = a.rotation.z; let near = false; for (const p of pts) {
      const X = p.x - u.x, Z = p.z - u.z, l = X * C - Z * S, f = X * S + Z * C; if (Math.abs(f) < 9 && l > -2 && l < ARM + 2) near = true; if (u.dir || Math.abs(f) > r || l < 0 || l - r > ARM * Math.cos(z)) continue;
      const need = Math.min(1.42, Math.atan2(top - u.y, Math.max(.6, l - r))); if (u.y + Math.max(.3, l - r) * Math.tan(z) > top) continue; // стрела выше крыши
      const v = vx * S + vz * C, still = Math.abs(v) < .4; if (still || need - z < .14) { u.up = Math.max(u.up, still ? z : need); continue; } // легла на крышу: ждёт, пока автобус уедет
      u.dir = Math.sign(v) || 1; u.t = 6; ok = true; break;
    }
    if (u.dir && near) u.t = Math.max(u.t, 3); // пока автобус рядом, стрела не возвращается
  } } return ok;
}
/* Поезд подходит: закрываем за 13 секунд до него и открываем, когда прошёл хвост */
const near = (c, q) => { if (q.br && c.x > BRANCH.J) return false; /* поезд свернул к аэропорту */ const d = (c.x - q.x) * q.d; return !q.off && d > -(q.len + 9) && d < 24 + (q.stay ? -1e9 : q.v * 13 + (q.v > .2 ? 14 : 0)); };
function update(dt, trains, x, z) {
  t += dt; bell -= dt; const f = t % 1 < .5; for (const c of LIST) {
    c.on = trains.some(q => near(c, q)); c.wait = c.on ? (c.wait || 0) + dt : 0; c.p = clamp(c.p + (c.on && c.wait > 2.2 ? dt / 3.2 : c.on ? 0 : -dt / 3), 0, 1); c.arms.forEach(a => swing(a, 1.42 * (1 - sm(c.p)), dt));
    const l = c.on || c.p > .25; c.lamp[0].color.set(l && f ? '#ff2a1c' : '#4a1210'); c.lamp[1].color.set(l && !f ? '#ff2a1c' : '#4a1210'); c.white.color.set(!l && t % 1.6 < .8 ? '#ffffff' : '#5a6068');
    if (l && x !== undefined && bell <= 0) { const d = Math.hypot(c.x - x, R - z); if (d < 130) { bell = .42; SND.bell((1 - d / 130) ** 2); } }
  }
}
const shut = c => c.on || c.p > .35;
window.XING = { build, update, hit, lift, LIST, STOP, near, shut, get rail() { return R; },
  /* Для машин: сколько ехать до стоп-линии, если переезд впереди. gap — сколько места за путями */
  ahead(a, b, s) { const q = by[a + '|' + b]; if (!q) return null; const d = q.s - STOP - s; return d > -1.5 ? { d, c: q.c, past: q.s + STOP } : null; },
  at: (a, b) => by[a + '|' + b], all: () => LIST };
})();
