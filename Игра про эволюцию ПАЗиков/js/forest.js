/* Лес вдоль трассы: ели, сосны, берёзы, подлесок и опушка из кустов, с полями и просветами.
   FOREST.build({ scene, mats, line, colliders, ramps, roads, village, clear, open, pines, free, when, from, to, year, night, weak })
     line — ось трассы [{x, z}], s — метры вдоль неё, l — метры вбок (плюс справа по ходу);
     ramps — съезды [[{x, z}…]…], roads — другие дороги [{ P: [{x, z}…], r }] (r — сколько метров от оси оставить пустыми), village — линия дороги в деревне, clear — круги [{x, z, r}];
     open, pines, free, when можно не передавать: по умолчанию берутся OPEN, PINES и spots() ниже;
     open — поля и просветы [[s0, s1, сторона 1 | −1 | 0, l0, l1]], pines — [s0, s1], где почти одни сосны;
     free(x, z) — можно ли сажать, when(x, z) — 'old', если с 2000 года здесь Новый Город.
   FOREST.setEra(год, ночь 0…1), FOREST.update(dt, {x, z}), FOREST.lite(true) — меньше деревьев, FOREST.autumn(0…1) — осень, как у городских деревьев (SEASON): 0,45 — листва только начинает желтеть.
   Рисуется девятью сетками на весь лес: ближние деревья подробные, дальние — простые силуэты, за туманом — ничего. */
(function () {
'use strict';
const T = THREE, { Batch, rng, clamp, lerp } = KIT, PI = Math.PI, CH = 120, EDGE = 24, NEAR = 105, FAR = 470, SLOTS = 40;
let C = null, level = 0; // level — осень, помним и между постройками
/* Просветы на трассе: поля, заправки, дома Сосновки, фермы, остановки. Метры от Северного, сторона, от и до скольких метров от оси */
const OPEN = [[550, 770, 1, 0, 158], [410, 620, -1, 0, 138], [1080, 1250, -1, 0, 148], [1410, 1650, 1, 0, 158], [1490, 1730, -1, 0, 138], [880, 1125, 0, 0, 75], [1180, 1450, 0, 0, 58], [1680, 1800, 1, 0, 120], [1710, 1835, -1, 0, 125], [1300, 1360, 0, 0, 62], [1450, 1510, 0, 0, 62], [1770, 1830, 0, 0, 36], [2870, 2930, 0, 0, 36], [2090, 2200, 1, 0, 200], [2700, 2810, -1, 0, 200]], PINES = [1130, 1560];
/* Где сажать нельзя вообще и где можно только до 2000 года: берём у соседних модулей, если они есть */
function spots() {
  const W = window, K = ['RAILWAY', 'METRO', 'VOKZAL', 'BRANCH'].map(k => W[k]).filter(q => q && q.keep), N = W.NEWCITY, A = W.CITY, R = A ? A.RAIL || 261.5 : 261.5, thin = new Map(), key = (x, z) => Math.floor(x / 5) * 100003 + Math.floor(z / 5); for (const t of A && A.thin || []) { const k = key(t.x, t.z); if (!thin.has(k)) thin.set(k, []); thin.get(k).push(t); }
  const farm = (x, z) => x > 1555 && x < 2140 && z > 25 && z < 227 || x > 1895 && x < 2015 && z > -85 && z < 35 || x > 1920 && x < 2050 && z < -133 && z > -245, L = []; if (N && A) { for (const [a, b] of N.E) { const P = [], e = A.edge(a, b); for (let s = 0; s <= e.L; s += 12) P.push(A.at(a, b, Math.min(s, e.L))); L.push([P, 17]); } for (const q of A.rampsAll || []) L.push([q.pts, 15]); } const road = near(L);
  return { free: (x, z) => !(x > 480 && x < 560) && Math.abs(z - R) > 24 && !farm(x, z) && !K.some(q => q.keep(x, z)) && !(A && A.isStreet(x, z)) && ![-1, 0, 1].some(i => [-1, 0, 1].some(j => (thin.get(key(x + i * 5, z + j * 5)) || []).some(t => Math.hypot(t.x - x, t.z - z) < 3.2))), when: (x, z) => N && N.zone(x, z) || road(x, z) || Math.hypot(x - 995, z + 285) < 30 ? 'old' : '' };
}

function track(P) {
  const q = [0]; for (let i = 1; i < P.length; i++) q.push(q[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z));
  const L = q[q.length - 1], at = (s, l = 0) => { s = clamp(s, 0, L); let a = 0, b = q.length - 1; while (b - a > 1) { const m = a + b >> 1; if (q[m] <= s) a = m; else b = m; } const A = P[a], B = P[b], t = (s - q[a]) / Math.max(.001, q[b] - q[a]), h = Math.atan2(B.x - A.x, B.z - A.z); return { x: lerp(A.x, B.x, t) - Math.cos(h) * l, z: lerp(A.z, B.z, t) + Math.sin(h) * l, h }; };
  return { L, at };
}
/* Расстояние до ломаной: точки разложены по клеткам 40 м, поэтому проверка тысяч деревьев занимает миллисекунды */
function near(lines) {
  const H = new Map(), S = 40; for (const [P, r] of lines) for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], R = r + 2, x0 = Math.floor((Math.min(a.x, b.x) - R) / S), x1 = Math.floor((Math.max(a.x, b.x) + R) / S), z0 = Math.floor((Math.min(a.z, b.z) - R) / S), z1 = Math.floor((Math.max(a.z, b.z) + R) / S); for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x * 100003 + z; if (!H.has(k)) H.set(k, []); H.get(k).push([a, b, r]); } }
  return (x, z) => { const L = H.get(Math.floor(x / S) * 100003 + Math.floor(z / S)); return !!L && L.some(([a, b, r]) => { const dx = b.x - a.x, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / Math.max(.001, dx * dx + dz * dz), 0, 1); return Math.hypot(a.x + dx * t - x, a.z + dz * t - z) < r; }); };
}

/* ---------- породы: [подробная, силуэт] ---------- */
function shapes() {
  const top = (...L) => L.forEach(B => { B.crown = B.p.length / 3; }), cone = (B, r, h, y, c, k) => { const g = new T.ConeGeometry(r, h, k, 1, true); B.at(g, c, 0, y, 0, 0, y); }, out = [];
  { const a = new Batch(), b = new Batch(); a.cyl(.12, .2, 1.6, 0, .8, 0, '#5b4632', 5); top(a, b); for (const [r, h, y, c] of [[2, 2.7, 2.2, '#d9e6d6'], [1.6, 2.6, 3.8, '#e8f2e4'], [1.15, 2.4, 5.4, '#f4faf0'], [.68, 2.2, 7, '#ffffff']]) cone(a, r, h, y, c, 7); cone(b, 1.75, 4.6, 3.1, '#dfeadb', 5); cone(b, 1.05, 4, 6.1, '#f4faf0', 5); out.push([a, b]); }
  { const a = new Batch(), b = new Batch(); a.cyl(.15, .24, 3.6, 0, 1.8, 0, '#6b4f3c', 6); a.cyl(.1, .15, 4.4, 0, 5.7, 0, '#b8713f', 5); a.box(.07, .07, 1.5, .1, 6, .6, '#a8683c', .5); a.box(1.4, .07, .07, -.6, 6.6, 0, '#a8683c', 0, 0, -.5); top(a); for (const [r, x, y, z, c] of [[1.5, 0, 8.6, 0, '#ffffff'], [1.15, 1.1, 7.7, .5, '#e3eede'], [1.1, -1, 7.5, -.5, '#dbe8d6'], [.95, .1, 7.1, 1.1, '#d3e2ce']]) a.ball(r, x, y, z, c, 0, [1.1, .62, 1.1]); b.cyl(.13, .2, 7, 0, 3.5, 0, '#95613d', 3); top(b); b.add(new T.OctahedronGeometry(1.9, 0), '#eaf3e6', new T.Matrix4().makeScale(1, .7, 1).setPosition(0, 7.9, 0)); out.push([a, b]); }
  { const a = new Batch(), b = new Batch(); a.cyl(.07, .15, 6.6, 0, 3.3, 0, '#eceae2', 5); for (const [y, t] of [[.7, 0], [1.7, 2], [2.6, 4], [3.5, 1]]) a.box(.26, .11, .2, 0, y, 0, '#3a3a38', 0, t); top(a); for (const [r, x, y, z, c] of [[1.35, .1, 4.2, .1, '#dfe9cf'], [1.25, -.45, 5.4, .3, '#eef5df'], [1.05, .4, 6.3, -.3, '#f6faea'], [.75, 0, 7.5, 0, '#ffffff']]) a.ball(r, x, y, z, c, 0, [.95, 1.2, .95]); b.cyl(.09, .14, 3.6, 0, 1.8, 0, '#eceae2', 3); top(b); b.add(new T.OctahedronGeometry(1.6, 0), '#eff5e2', new T.Matrix4().makeScale(.9, 1.7, .9).setPosition(0, 5.5, 0)); out.push([a, b]); }
  { const a = new Batch(); top(a); a.ball(.95, 0, .62, 0, '#ffffff', 0, [1.15, .85, 1]); a.ball(.7, .8, .48, .3, '#e2ecd6', 0, [1, .9, 1]); a.ball(.6, -.7, .42, -.35, '#eaf2de', 0, [1, .9, 1]); out.push([a]); }
  return out;
}
/* Цвет дерева ложится только на крону, ствол остаётся своим. Осенью крона уходит в свой осенний цвет (те же цвета и яркость, что у города), ели и сосны не меняются.
   Снег белит только то, что смотрит вверх; сила берётся из того же свечения, которым погода белит землю */
function leaf(snow, fall) { const m = new T.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => { s.uniforms.uSnow = snow; s.uniforms.uFall = fall; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;\nattribute float crown;\nattribute vec3 fallColor;\nuniform float uFall;').replace('#include <begin_vertex>', `#include <begin_vertex>
vUp = smoothstep(.2, .95, normal.y);
#if defined(USE_COLOR) && defined(USE_INSTANCING)
  if (crown < .5) vColor.rgb = color.rgb; else if (fallColor.r > 0.) vColor.rgb = mix(vColor.rgb, fallColor * (.55 + .5 * dot(color.rgb, vec3(.3, .59, .11))), uFall);
#endif`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;\nuniform float uSnow;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, .94), vUp * uSnow);'); }; return m; }
/* Осенний цвет (линейный): k — порода, a — случайное число дерева. Берёзы почти все жёлтые, кусты пёстрые */
function tint(k, a, A, i) { if (k < 2) return A.set([-1, 0, 0], i); const [y, o, r] = k === 2 ? [.82, .9, .93] : [.34, .68, .86], t = a / y; A.set(a < y ? [lerp(.62, .72, t), lerp(.36, .46, t), lerp(.035, .06, t)] : a < o ? [.56, .2, .03] : a < r ? [.36, .07, .03] : [.27, .3, .05], i); }

/* ---------- где и что растёт ---------- */
function plant(o) {
  const r = rng(3107), F = [[], [], [], []], ramp = near((o.ramps || []).map(P => [P, 14.5]).concat((o.roads || []).map(q => [q.P, q.r || 14]), o.village ? [[o.village, 62]] : [])), clear = o.clear || [], open = o.open || [], [p0, p1] = o.pines || [-1, -1];
  const wave = (s, k) => Math.sin(s / 97 + k * 2.1) + .7 * Math.sin(s / 41 + k * 5.3) + .5 * Math.sin(s / 213 + k), cell = new Map(), key = (x, z) => Math.floor(x / 4) * 100003 + Math.floor(z / 4), crowd = (x, z, d) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of cell.get(key(x + i * 4, z + j * 4)) || []) if (Math.hypot(q[0] - x, q[1] - z) < d) return true; return false; };
  const solid = (o.colliders || []).filter(c => c.r < 300 && Math.abs(c.x) < 1e5), G = new Map(); for (const c of solid) for (let x = Math.floor((c.x - c.r - 5) / 40); x <= Math.floor((c.x + c.r + 5) / 40); x++) for (let z = Math.floor((c.z - c.r - 5) / 40); z <= Math.floor((c.z + c.r + 5) / 40); z++) { const k = x * 100003 + z; if (!G.has(k)) G.set(k, []); G.get(k).push(c); }
  const wall = (x, z) => (G.get(Math.floor(x / 40) * 100003 + Math.floor(z / 40)) || []).some(c => { const dx = x - c.x, dz = z - c.z; return Math.abs(dx * c.c - dz * c.s) < c.w + 4 && Math.abs(dx * c.s + dz * c.c) < c.d + 4; });
  const put = (k, s, l, size, gap) => {
    const w = Math.sign(l), d = Math.abs(l); if (open.some(([a, b, q, l0, l1]) => s > a && s < b && (!q || q === w) && d > l0 && d < l1)) return; const p = C.at(s, l); if (ramp(p.x, p.z) || clear.some(q => Math.hypot(q.x - p.x, q.z - p.z) < q.r) || o.free && !o.free(p.x, p.z) || wall(p.x, p.z) || crowd(p.x, p.z, gap)) return;
    /* на крутом повороте соседний участок трассы ближе, чем свой */ for (let e = -80; e <= 80; e += 20) { const q = C.at(s + e); if (Math.hypot(q.x - p.x, q.z - p.z) < EDGE - 1.2) return; }
    const c = key(p.x, p.z); if (!cell.has(c)) cell.set(c, []); cell.get(c).push([p.x, p.z]); F[k].push({ x: p.x, z: p.z, l: d, s, y: r() * 6.28, z1: size, old: !!(o.when && o.when(p.x, p.z) === 'old'), q: r(), t: r() });
  };
  for (const w of [1, -1]) for (let s = C.from; s < C.to; s += 5) {
    const m = wave(s, w), end = Math.min(s - C.from, C.to - s), thick = clamp((m + 1.2) * 1.5, 0, 1) * clamp(end / 60, .2, 1), deep = 58 + 50 * clamp(m * .5 + .5, 0, 1), l0 = EDGE + 2 + 3.5 * (1 + Math.sin(s / 23 + w)); if (thick <= .02) { if (r() < .12) put(2, s + r() * 5, w * (l0 + r() * 30), .8 + r() * .5, 4); continue; }
    const pine = s > p0 && s < p1 ? .85 : clamp(.28 + .3 * Math.sin(s / 131 + w * 2), .04, .6), birch = s > p0 && s < p1 ? .08 : clamp(.3 + .26 * Math.sin(s / 77 - w), .08, .6);
    for (let l = l0; l < deep; l += l < 46 ? 4 : 5.5) { const a = (l < 46 ? .86 : .78) * thick; if (r() > a) continue; const b = r(), front = l < l0 + 5, k = b < birch + (front ? .22 : 0) ? 2 : b < birch + pine + (front ? .1 : 0) ? 1 : 0; put(k, s + r() * 5, w * (l + r() * 3.5), (k === 1 ? 1.1 : 1) + r() * .65, 2.8); if (!front && r() < .16) put(3, s + r() * 5, w * (l + 2 + r() * 2), .6 + r() * .5, 1.6); }
    for (let n = 0; n < 2; n++) if (r() < .62 * thick) put(3, s + r() * 5, w * (l0 - 2 + r() * 4), .7 + r() * .75, 1.5); if (r() < .3 * thick) put(0, s + r() * 5, w * (l0 + r() * 3), .28 + r() * .25, 2);
  }
  return F;
}

function build(o) {
  dispose(); o = Object.assign({ open: OPEN, pines: PINES }, spots(), o); const t = track(o.line); C = Object.assign({ from: o.from === undefined ? 300 : o.from, to: o.to === undefined ? t.L - 170 : o.to, scene: o.scene, ground: o.mats.ground, snow: { value: 0 }, fall: { value: 0 }, low: !!o.weak, px: 1e9, pz: 1e9, old: false, night: 0 }, t); const F = plant(o); for (const q of o.single || window.ROADSIDE && ROADSIDE.trees || []) { const a = Math.sin(q.x * 12.9 + q.z * 78.2) * 43758.5, t = a - Math.floor(a); F[q.k].push({ x: q.x, z: q.z, l: q.l, s: q.s, y: t * 6.28, z1: q.size, old: false, q: t * .55, t }); } /* отдельные деревья у обочины */ const c = new T.Color(), m = new T.Matrix4(), q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0);
  C.mat = leaf(C.snow, C.fall); C.root = new T.Group(); C.scene.add(C.root); C.kinds = F.map((L, k) => {
    const n = L.length, M = new Float32Array(n * 16), K = new Float32Array(n * 3), A = new Float32Array(n * 3); L.sort((a, b) => a.s - b.s); L.forEach((p, i) => { m.compose(new T.Vector3(p.x, .08, p.z), q.setFromAxisAngle(Y, p.y), new T.Vector3(p.z1, p.z1 * (.9 + p.t * .25), p.z1)); m.toArray(M, i * 16); if (k === 0) c.setHSL(.37 + p.t * .03, .36, .17 + p.q * .05); else if (k === 1) c.setHSL(.31 + p.t * .04, .34, .24 + p.q * .05); else if (k === 2) c.setHSL(.24 + p.t * .05, .46, .36 + p.q * .09); else c.setHSL(.25 + p.t * .07, .4, .24 + p.q * .09); c.toArray(K, i * 3); tint(k, p.t, A, i * 3); });
    const parts = {}; L.forEach((p, i) => { const id = Math.floor(p.s / CH); (parts[id] = parts[id] || { i0: i, i1: i, x: 0, z: 0 }).i1 = i + 1; }); return { L, M, K, A, parts: Object.values(parts).map(z => { const a = L[z.i0], b = L[z.i1 - 1], e = a.s < 9e4 ? C.at((a.s + b.s) / 2) : { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }; /* у дороги в деревню центр куска — по самим деревьям */ return Object.assign(z, { x: e.x, z: e.z }); }) };
  });
  C.mesh = shapes().map((S, k) => S.map((B, j) => { const n = Math.max(1, j ? Math.min(C.kinds[k].L.length, 2600) : Math.min(C.kinds[k].L.length, 700)), g = B.geo(), N = g.attributes.position.count, e = new T.InstancedMesh(g, C.mat, n), F = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('crown', new T.BufferAttribute(new Float32Array(N).map((_, i) => i < B.crown ? 0 : 1), 1)); F.setUsage(T.DynamicDrawUsage); g.setAttribute('fallColor', F); e.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); e.instanceMatrix.setUsage(T.DynamicDrawUsage); e.instanceColor.setUsage(T.DynamicDrawUsage); e.frustumCulled = false; e.castShadow = !j && k < 3; e.count = 0; e.userData = { max: n, tri: (g.index ? g.index.count : g.attributes.position.count) / 3 }; C.root.add(e); return e; }));
  C.trunks = C.kinds.slice(0, 3).flatMap(k => k.L.filter(p => p.l < 40 && p.z1 > .6)); C.slots = []; if (o.addCol && o.colliders) for (let i = 0; i < SLOTS; i++) { o.addCol(1e6, 1e6, .6, .6, 0); C.slots.push(o.colliders[o.colliders.length - 1]); }
  setEra(o.year || 1984, o.night || 0); return api;
}
function setEra(year, night = 0) { if (!C) return; C.old = year < 2000; C.night = night; C.px = 1e9; }
const ok = p => (C.old || !p.old) && (!C.low || p.q < (p.l < 40 ? .6 : .4));
/* Раз в 15 метров пути перебираем только ближние куски и заново заполняем сетки */
function fill(x, z) {
  const far = C.low ? 300 : FAR, nr = C.low ? 60 : NEAR; C.tris = 0; C.kinds.forEach((K, k) => { const [a, b] = C.mesh[k], n = [0, 0], out = [a, b], D = k === 3 ? 130 : far; for (const q of K.parts) { if (Math.hypot(q.x - x, q.z - z) > D + 130) continue; for (let i = q.i0; i < q.i1; i++) { const p = K.L[i], d = Math.hypot(p.x - x, p.z - z); if (d > D || !ok(p)) continue; const j = k === 3 || d < nr && (p.l < 46 || d < 50) ? 0 : 1, e = out[j]; if (n[j] >= e.userData.max) continue; e.instanceMatrix.array.set(K.M.subarray(i * 16, i * 16 + 16), n[j] * 16); e.instanceColor.array.set(K.K.subarray(i * 3, i * 3 + 3), n[j] * 3); e.geometry.attributes.fallColor.array.set(K.A.subarray(i * 3, i * 3 + 3), n[j] * 3); n[j]++; } }
    out.forEach((e, j) => { if (!e) return; e.count = n[j]; e.visible = n[j] > 0; e.instanceMatrix.updateRange.count = n[j] * 16; e.instanceColor.updateRange.count = n[j] * 3; const f = e.geometry.attributes.fallColor; f.updateRange.count = n[j] * 3; e.instanceMatrix.needsUpdate = e.instanceColor.needsUpdate = f.needsUpdate = true; C.tris += n[j] * e.userData.tri; }); });
}
function update(dt, pos) {
  if (!C) return; const e = C.ground.emissive, w = e ? clamp(e.g / .2, 0, 1) : 0; /* ночью погода светит землёй слабее, а снег на ветках тот же */ C.snow.value = clamp(w * (C.night > .5 ? 3.3 : 1), 0, 1) * .9; C.fall.value = level * (1 - .6 * (window.WX ? WX.snow || 0 : 0)); // под снегом краски бледнее, как в городе
  if (Math.hypot(pos.x - C.px, pos.z - C.pz) < 15) return; C.px = pos.x; C.pz = pos.z; fill(pos.x, pos.z);
  if (C.slots.length) { const L = C.trunks.filter(p => Math.abs(p.x - pos.x) < 45 && Math.abs(p.z - pos.z) < 45 && ok(p)).map(p => [Math.hypot(p.x - pos.x, p.z - pos.z), p]).sort((a, b) => a[0] - b[0]); C.slots.forEach((c, i) => { c.x = L[i] ? L[i][1].x : 1e6; c.z = L[i] ? L[i][1].z : 1e6; }); }
}
function dispose() { if (!C) return; C.scene.remove(C.root); C.mesh.flat().forEach(m => { m.geometry.dispose(); m.dispose(); }); C.mat.dispose(); for (const c of C.slots) c.x = c.z = 1e6; C = null; }
const api = window.FOREST = { build, setEra, update, dispose, lite(v) { if (C && C.low !== !!v) { C.low = !!v; C.px = 1e9; } }, autumn(v) { level = clamp(+v || 0, 0, 1); }, get fall() { return C ? C.fall.value : 0; }, get tris() { return C ? C.tris : 0; }, get root() { return C && C.root; }, get list() { return C ? C.kinds.map(k => k.L) : []; }, get at() { return C && C.at; } };
})();
