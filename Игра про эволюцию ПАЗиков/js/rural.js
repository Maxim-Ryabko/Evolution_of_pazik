/* Дорога в Журавлёвку: указатели на трассе, знаки въезда и выезда, грунтовое покрытие с колеями и лужами, кольцо с островком.
   RURAL.build({ scene, mats, at, edge, HE, X, line, ramps, ring, addCol, slip, year, night }) — at, edge, HE, slip из city.js, X — метры от Северного до моста,
   line — ось дороги в деревню от моста [{ x, z, dirt }], ramps — съезды { name, pts }, ring: { x, z, outer, island, y }.
   Сами дороги, граф и высоту для колёс делает city.js, здесь только вид. setEra(год, ночь) — блеск знаков в темноте, dispose() всё убирает. */
(function () {
'use strict';
const T = THREE, { Batch, tex, rng, clamp, lerp, fitText } = KIT, BLUE = '#1d5fae', F = '"PT Sans Narrow","Arial Narrow",Arial,sans-serif';
let root = null;
function track(P) {
  const q = [0]; for (let i = 1; i < P.length; i++) q.push(q[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z)); const L = q[q.length - 1];
  const at = (s, off = 0) => { s = clamp(s, 0, L); let i = 1; while (i < q.length - 1 && q[i] < s) i++; const a = P[i - 1], b = P[i], t = (s - q[i - 1]) / Math.max(.001, q[i] - q[i - 1]), h = Math.atan2(b.x - a.x, b.z - a.z); return { x: lerp(a.x, b.x, t) - Math.cos(h) * off, z: lerp(a.z, b.z, t) + Math.sin(h) * off, y: lerp(a.y || 0, b.y || 0, t), h, s }; };
  /* ближайшее место на линии: s — метры от начала, l — метры вправо по ходу */
  const find = (x, z) => { let b = { d: 1e9 }; for (let i = 1; i < P.length; i++) { const a = P[i - 1], c = P[i], dx = c.x - a.x, dz = c.z - a.z, m = dx * dx + dz * dz || 1, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / m, 0, 1), ex = x - a.x - dx * t, ez = z - a.z - dz * t, d = Math.hypot(ex, ez); if (d < b.d) b = { d, s: q[i - 1] + t * (q[i] - q[i - 1]), l: (dx * ez - dz * ex) / Math.sqrt(m) }; } return b; };
  return { L, at, find };
}
/* ---------- рисунки знаков: один лист 1024 × 1024, строки по 256 или 128 ---------- */
const FACE = {};
function sheet(name) {
  const S = 1024, face = (k, x, y, w, h) => { FACE[k] = { uv: [x / S, 1 - (y + h) / S, (x + w) / S, 1 - y / S], k: w / h }; return [x, y, w, h]; };
  return tex(S, S, c => {
    const plate = ([x, y, w, h], bg, edge) => { c.fillStyle = edge; c.fillRect(x, y, w, h); c.fillStyle = bg; KIT.rr(c, x + 7, y + 7, w - 14, h - 14, 16); c.fill(); }, text = (s, x, y, w, size, col, al = 'center') => { c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; fitText(c, s, x, y, w, size, 'bold $px ' + F); };
    const arrow = (x, y, r, a) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#fff'; c.beginPath(); for (const [u, v] of [[0, -1], [.72, -.18], [.27, -.18], [.27, 1], [-.27, 1], [-.27, -.18], [-.72, -.18]]) c.lineTo(u * r, v * r); c.fill(); c.restore(); };
    { const r = face('ahead', 0, 0, 640, 256); plate(r, BLUE, '#fff'); text(name, 270, 88, 480, 104, '#fff'); text('400 м', 270, 190, 300, 82, '#fff'); arrow(570, 128, 70, .7); }
    { const r = face('ahead2', 640, 0, 384, 154); plate(r, BLUE, '#fff'); text(name, 790, 52, 270, 62, '#fff'); text('150 м', 790, 113, 180, 50, '#fff'); arrow(976, 77, 40, .7); }
    { const r = face('exit', 0, 256, 640, 160); plate(r, BLUE, '#fff'); text(name, 270, 340, 470, 110, '#fff'); arrow(570, 336, 54, .9); }
    { const r = face('fork', 0, 416, 640, 288); plate(r, BLUE, '#fff'); arrow(80, 488, 50, 0); text('Заречный', 160, 492, 440, 100, '#fff', 'left'); c.fillStyle = '#fff'; c.fillRect(24, 556, 592, 6); text('Северный', 40, 632, 440, 100, '#fff', 'left'); arrow(560, 628, 50, Math.PI / 2); }
    { const r = face('left', 0, 704, 640, 160); plate(r, BLUE, '#fff'); arrow(80, 784, 50, -Math.PI / 2); text('Заречный', 160, 788, 440, 108, '#fff', 'left'); }
    for (const [k, y] of [['in', 864], ['out', 864]]) { const x = k === 'in' ? 0 : 512, r = face(k, x, y, 512, 160); plate(r, '#f6f7f4', '#17191b'); c.fillStyle = '#f6f7f4'; text(name, x + 256, y + 84, 440, 104, '#17191b'); if (k === 'out') { c.strokeStyle = '#d02a20'; c.lineWidth = 15; c.beginPath(); c.moveTo(x + 24, y + 138); c.lineTo(x + 488, y + 22); c.stroke(); } }
  });
}
/* Щит на двух стойках лицом к тому, кто едет с курсом h. base — высота земли, low — от земли до нижнего края */
function board(S, PL, key, p, w, low, addCol, base) {
  const f = FACE[key], h = w / f.k, c = Math.cos(p.h), n = Math.sin(p.h), y = base + low + h / 2, rx = -c, rz = n;
  for (const q of [-w * .32, w * .32]) { const x = p.x + rx * q + n * .09, z = p.z + rz * q + c * .09; S.cyl(.055, .055, low + h + .7, x, base + (low + h) / 2 - .35, z, '#8a9094', 6); S.cyl(.16, .2, .25, x, base + .05, z, '#9a9a92', 6); addCol && addCol(x, z, .3, .3, p.h); }
  S.box(w, h, .05, p.x + n * .035, y, p.z + c * .035, '#8a9094', 0, p.h, 0); PL.quad(p.x, y, p.z, -n, -c, w, h, f.uv);
}
/* ---------- грунт ---------- */
const DIRT = ['#a58a63', '#8f7550', '#6f5a3d'];
/* 7 м поперёк, 14 м вдоль: колеи двух полос, посередине и по краям светлее и с травой, мелкие камни */
const dirtTex = () => tex(512, 1024, c => {
  const R = rng(77), M = 512 / 7; c.fillStyle = DIRT[0]; c.fillRect(0, 0, 512, 1024);
  const wrapY = (y, f) => { f(y); if (y < 60) f(y + 1024); if (y > 964) f(y - 1024); };
  for (let k = 0; k < 900; k++) { const x = R() * 512, y = R() * 1024, r = 6 + R() * 26, l = R() < .5; c.globalAlpha = .05 + R() * .07; c.fillStyle = l ? '#c0a57b' : '#7a623f'; wrapY(y, v => { c.beginPath(); c.ellipse(x, v, r, r * (1 + R()), 0, 0, 7); c.fill(); }); }
  for (const m of [.68, 2.34, 4.66, 6.32]) for (const [w, a, col] of [[.62, .2, DIRT[1]], [.44, .3, DIRT[1]], [.26, .38, DIRT[2]]]) { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w * M; c.beginPath(); for (let y = -20; y <= 1044; y += 16) c.lineTo((m + .07 * Math.sin(y / 1024 * Math.PI * 4 + m)) * M, y); c.stroke(); }
  c.globalAlpha = .22; c.strokeStyle = '#4f3f2a'; c.lineWidth = 3; for (const m of [.68, 2.34, 4.66, 6.32]) for (let y = 0; y < 1024; y += 16) { c.beginPath(); c.moveTo((m - .1) * M, y); c.lineTo((m + .02) * M, y + 7); c.lineTo((m + .14) * M, y); c.stroke(); }
  for (let k = 0; k < 700; k++) { c.globalAlpha = .5 + R() * .4; c.fillStyle = ['#c9bda3', '#8a8272', '#6d6454', '#b3a68a'][k % 4]; const r = 1 + R() * 2.6; c.fillRect(R() * 512, R() * 1024, r, r); }
  for (let k = 0; k < 420; k++) { const e = R(), x = e < .4 ? 3.5 + (R() - .5) * .8 : e < .7 ? R() * .22 : 7 - R() * .22; c.globalAlpha = .55; c.strokeStyle = ['#6f8a4a', '#7f9455', '#5f7a3e'][k % 3]; c.lineWidth = 2; const y = R() * 1024; c.beginPath(); c.moveTo(x * M, y); c.lineTo(x * M + (R() - .5) * 8, y - 5 - R() * 8); c.stroke(); } c.globalAlpha = 1;
}, true);
function geo(p, u, ix) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }
/* лента с неровным краем; на асфальт в начале заходит языками */
function strip(K, L, y) {
  const R = rng(4102), p = [], u = [], ix = [], C = [-1, -.5, 0, .5, 1], n = Math.round(L / 2); let a = 0, b = 0;
  for (let i = 0; i <= n; i++) { a = lerp(a, R() * .55 - .05, .7); b = lerp(b, R() * .55 - .05, .7); const s = L * i / n; C.forEach((v, j) => { const w = v * 3.5 + (j ? j === 4 ? b : 0 : -a), q = K.at(s, w), t = i ? 0 : [.4, 1.7, .5, 2, .2][j]; p.push(q.x - Math.sin(q.h) * t, y, q.z - Math.cos(q.h) * t); u.push((w + 3.5) / 7, (s - t) / 14); }); if (i) for (let j = 0; j < 4; j++) { const e = (i - 1) * 5 + j; ix.push(e, e + 1, e + 5, e + 1, e + 6, e + 5); } }
  return geo(p, u, ix);
}
/* кольцо: те же колеи, свёрнутые в круг */
function annulus(o, y) {
  const R = rng(915), N = 72, p = [], u = [], ix = [], J = [...Array(N)].map(() => [R() * .3, R() * .5]), V = [0, .25, .5, .75, 1];
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, [e, f] = J[i % N]; for (const v of V) { const r = lerp(o.r0 - e, o.r1 + f, v); p.push(o.x + Math.cos(a) * r, y, o.z + Math.sin(a) * r); u.push(v, i / N * 6); } if (i) for (let j = 0; j < 4; j++) { const q = (i - 1) * 5 + j; ix.push(q, q + 5, q + 1, q + 1, q + 5, q + 6); } }
  return geo(p, u, ix);
}
/* лужа: неровный овал вдоль колеи */
function pool(B, x, z, h, w, l, y, col, r) { const s = new T.Shape(), N = 14; for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, m = .82 + r() * .3; s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * w * m, Math.sin(a) * l * m); } B.at(new T.ShapeGeometry(s).rotateX(-Math.PI / 2), col, x, y, z, 0, h, 0); }

let paint = null;
function dispose() { if (!root) return; root.parent && root.parent.remove(root); root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.own) { const m = o.material; m.map && m.map.dispose(); m.dispose(); } }); root = paint = null; }
function build(o) {
  dispose(); const { scene, addCol, at, X } = o, W = [4, 0], Z = [5, 0], L = o.edge(W, Z).L, y = o.ring.y, g0 = .2, ring = { x: o.ring.x, z: o.ring.z, r0: o.ring.island, r1: o.ring.outer }, k = o.line.findIndex(p => p.dirt);
  const A = track(o.line.slice(0, k)), K = track(o.line.slice(k).concat({ x: ring.x, z: ring.z })), RP = n => o.ramps.find(q => q.name === n), S = new Batch(), PL = new Batch(), name = 'Журавлёвка';
  root = new T.Group(); root.name = 'rural'; const own = (g, m, recv = true) => { const q = new T.Mesh(g, m); q.userData.own = true; q.receiveShadow = recv; root.add(q); return q; };
  const signs = [], map = sheet(name), put = (k, p, w, low, base = g0) => { signs.push({ k, x: p.x, z: p.z, h: p.h, w }); board(S, PL, k, p, w, low, addCol, base); };
  /* s — метры от Северного, w: 1 — едем к Заречному, −1 — к Северному, off — метры вправо от оси */
  const hw = (s, w, off) => w > 0 ? at(W, Z, s, off) : at(Z, W, L - s, off), hy = s => o.HE(W, Z, s), slip = (s, w) => o.slip ? w > 0 ? o.slip(W, Z, s) : o.slip(Z, W, L - s) : 0;
  /* ближе всего на трассе: s в city.js не длина по дуге, поэтому ищем перебором */
  const near = (x, z) => { let b = { l: 1e9, s: 0 }; for (let s = X - 460; s <= X + 460; s += 2) { const p = at(W, Z, s, 0), l = Math.hypot(p.x - x, p.z - z); if (l < b.l) b = { l, s }; } return b; };
  /* до съезда из города 400 м, со стороны Заречного столько нет — там 150 м. Сами съезды — знак на клине между трассой и съездом */
  put('ahead', hw(X - 836, 1, 13.4 + slip(X - 836, 1)), 4.2, 1.6); put('ahead2', hw(X + 614, -1, 13.4 + slip(X + 614, -1)), 4.2, 1.6);
  for (const [n, w] of [['из города', 1], ['из Заречного', -1]]) { const q = RP(n); if (q) for (const p of q.pts) { const e = near(p.x, p.z), l = e.l; if (l < 22) continue; put('exit', hw(e.s, w, (9 + l - 5.5) / 2 + .6), 3.2, 1.5, Math.max(g0, hy(e.s) * .5)); break; } }
  /* в деревне: справа по ходу, перед поворотом на грунт. Для тех, кто выезжает, — конец деревни */
  const back = (s, off) => { const p = A.at(s, -off); p.h += Math.PI; return p; };
  const gate = o.enter ? A.find(o.enter.x, o.enter.z).s : A.L - 50; /* со второй улицей въезд — до перекрёстка */ put('in', A.at(gate, 7), 2.6, 1.9); put('out', back(gate, 7), 2.6, 1.9);
  /* на выезде: перед съездом в город — куда какой город, за мостом в торце дороги — налево в Заречный */
  { const q = RP('в город'); if (q) put('fork', back(A.find(q.pts[0].x, q.pts[0].z).s + 42, 7.3), 3.2, 1.7); }
  if (RP('в Заречный')) { const p = A.at(0), x = p.x - Math.sin(p.h) * 7, z = p.z - Math.cos(p.h) * 7; put('left', { x, z, h: p.h + Math.PI }, 2.8, 1.5); }
  const solid = o.mats && o.mats.solid || new T.MeshLambertMaterial({ vertexColors: true });
  {
    const off = (f, m) => Object.assign(m, { polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f * 2 }), dm = off(-2, new T.MeshLambertMaterial({ map: dirtTex() })), d2 = off(-3, new T.MeshLambertMaterial({ map: dm.map }));
    own(strip(K, K.L - (ring.r0 + ring.r1) / 2, y + .012), dm); own(annulus(ring, y + .016), d2);
    /* вторая улица с переулком и карманы у остановок */
    const K2 = o.dirt2 && o.dirt2.length > 1 && track(o.dirt2); if (K2) own(strip(K2, K2.L - (ring.r0 + ring.r1) / 2 + 9, y + .012), dm);
    for (const t of o.stops || []) if (t.bay) { const p = [], u = [], ix = [], N = [[-23, 0], [-13, 1], [-4, 1], [4, 1], [13, 1], [23, 0]]; N.forEach(([m, k], i) => { for (const v of [0, 1]) { const q = K.at(t.s + m, t.side * (3.4 + (t.bay + .1) * k * v)); p.push(q.x, y + .014, q.z); u.push(k * v * .486, m / 14); } if (i) { const e = (i - 1) * 2; if (t.side > 0) ix.push(e, e + 1, e + 2, e + 1, e + 3, e + 2); else ix.push(e, e + 2, e + 1, e + 1, e + 2, e + 3); } }); own(geo(p, u, ix), d2); }
    /* лужи в колеях и тёмная грязь вокруг них */
    const r = rng(2026), mud = new Batch(), wet = new Batch(), W = [-2.82, -1.16, 1.16, 2.82]; if (K2) { const r2 = rng(2027); for (let s = 18; s < K2.L - 26; s += 19 + r2() * 22) { const p = K2.at(s, W[Math.floor(r2() * 4)]), w = .26 + r2() * .2, l = .9 + r2() * 1.5; pool(mud, p.x, p.z, p.h, w * 1.45, l * 1.25, y + .02, DIRT[2], r2); pool(wet, p.x, p.z, p.h, w, l, y + .026, '#7f93a0', r2); } } for (let s = 22; s < K.L - ring.r1 - 8; s += 17 + r() * 20) { const p = K.at(s, W[Math.floor(r() * 4)]), w = .26 + r() * .2, l = .9 + r() * 1.5; pool(mud, p.x, p.z, p.h, w * 1.45, l * 1.25, y + .02, DIRT[2], r); pool(wet, p.x, p.z, p.h, w, l, y + .026, '#7f93a0', r); }
    for (const a of [.7, 2.4, 4.4]) { const q = ring.r0 + 2.2 + r() * 5, x = ring.x + Math.cos(a) * q, z = ring.z + Math.sin(a) * q; pool(mud, x, z, -a, .75, 1.9, y + .024, DIRT[2], r); pool(wet, x, z, -a, .5, 1.45, y + .03, '#7f93a0', r); }
    own(mud.geo(), off(-4, new T.MeshLambertMaterial({ vertexColors: true }))); own(wet.geo(), off(-5, new T.MeshPhongMaterial({ vertexColors: true, specular: 0xbfd0da, shininess: 90 })));
    /* островок: травяной холмик, белёные камни по краю, берёза и клумба */
    const IR = ring.r0 - .45; S.at(new T.CylinderGeometry(IR - .9, IR, .3, 36), '#6f8a4a', ring.x, y + .1, ring.z); for (let k = 0; k < 30; k++) { const a = k / 30 * Math.PI * 2; S.ball(.2 + r() * .07, ring.x + Math.cos(a) * IR, y + .1, ring.z + Math.sin(a) * IR, k % 2 ? '#e9e8e0' : '#dcdad0', 1, [1, .8, 1]); }
    { const x = ring.x - 1.6, z = ring.z + .8; S.cyl(.11, .17, 5.2, x, y + 2.6, z, '#e6e4da', 7); for (const [h, t] of [[.9, .3], [1.7, 1.2], [2.5, 2.2], [3.3, .8]]) S.box(.2, .1, .12, x + Math.cos(t) * .07, y + h, z + Math.sin(t) * .07, '#2f2f2c', 0, t, 0); for (const [u, v, h, q] of [[0, 0, 5.6, 1.25], [.75, .3, 4.7, 1], [-.7, .35, 4.5, .95], [.1, -.8, 4.2, .9]]) S.ball(q, x + u, y + h, z + v, h > 5 ? '#7fa04c' : '#739445', 1, [1, 1.15, 1]); addCol && addCol(x, z, .5, .5, 0); }
    S.at(new T.CylinderGeometry(1.5, 1.6, .2, 18), '#5b4631', ring.x + 2, y + .3, ring.z - 1); for (let k = 0; k < 26; k++) { const a = r() * 7, q = r() * 1.35; S.ball(.13, ring.x + 2 + Math.cos(a) * q, y + .48, ring.z - 1 + Math.sin(a) * q, ['#d8453a', '#f0c231', '#f4f1e6', '#c65a9a'][k % 4], 0); }
  }
  const sm = new T.Mesh(S.geo(), solid); sm.castShadow = sm.receiveShadow = true; root.add(sm); paint = own(PL.geo(), new T.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map })).material; setEra(o.year, o.night || 0);
  scene.add(root); let tris = 0; root.traverse(q => { if (q.geometry) tris += (q.geometry.index ? q.geometry.index.count : q.geometry.attributes.position.count) / 3; }); return api.info = { signs, tris, meshes: root.children.length, ring };
}
/* щиты светоотражающие: ночью их видно в свете фар издалека */
function setEra(year, night = 0) { if (paint) paint.emissiveIntensity = .1 + .3 * night; }
const api = window.RURAL = { build, dispose, setEra, info: null, get root() { return root; } };
})();
