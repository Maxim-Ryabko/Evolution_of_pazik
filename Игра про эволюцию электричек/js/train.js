/* Конструктор поездов: вагон = борта с проёмами + крыша + лоб кабины или торец,
   дальше двери, окна, салон, тележки, оборудование. +z вперёд, −x правый борт, y от головки рельса. */
(function () {
'use strict';
const T = THREE, { Batch, tex, clamp, lerp, rng, fitText } = KIT;
const DS2 = THREE.DoubleSide, V = (x, y, z) => new T.Vector3(x, y, z), Z = V(0, 0, 1);
const FONT = '"PT Sans Caption","PT Sans",Arial,sans-serif', BLACK = '#14181b', CHROME = '#c9d0d3';

/* ---------- Торцевая маска ---------- */
function makeCap(o, W, top, zEnd, dir) {
  const hw = W / 2, pw = 2.4, kz = o.kz || 1; // kz вытягивает скругление боков: у скоростных поездов нос длиннее, чем шире
  const prof = y => { const p = o.prof; if (y <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (y <= p[i][0]) return lerp(p[i - 1][1], p[i][1], (y - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return p[p.length - 1][1]; };
  const corner = x => { const a = Math.min(hw, Math.abs(x)); let d = o.bow * (a / hw) ** 2; const c = a - (hw - o.R); if (c > 0) d += (o.R - Math.sqrt(Math.max(0, o.R * o.R - c * c))) * kz; return d; };
  const roofY = x => top.y + top.crown * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / hw), pw)), 1 / pw);
  const at = (x, y) => {
    let d = prof(Math.min(y, top.y)) + corner(x);
    if (y > top.y) { const s = clamp((y - top.y) / Math.max(.001, roofY(x) - top.y), 0, 1); d += o.dome * (1 - Math.cos(s * Math.PI / 2)); }
    return V(x, y, zEnd - dir * d);
  };
  const normal = (x, y) => { const e = .02; x = clamp(x, -hw + .05, hw - .05); y = Math.min(y, top.y - e); const a = at(x + e, y).sub(at(x - e, y)), b = at(x, y + e).sub(at(x, y - e)); return a.cross(b).multiplyScalar(dir).normalize(); };
  return { o, W, hw, top, zEnd, dir, prof, corner, roofY, at, normal, edge: y => prof(y) + o.R * kz + o.bow, roofZ: x => zEnd - dir * (prof(top.y) + corner(x) + o.dome) };
}
const openCap = (W, top, zEnd, dir) => { const c = makeCap({ prof: [[0, 0], [4, 0]], R: .001, bow: 0, dome: 0 }, W, top, zEnd, dir); c.open = true; return c; };

function capMeshes(cap, skirt) {
  const { o, hw, top } = cap, xs = [0];
  for (const s of [-1, 1]) { xs.push(s * (hw - o.R) / 2, s * (hw - o.R) / 4 * 3, s * o.gw); for (let k = 0; k <= 6; k++) xs.push(s * (hw - o.R + o.R * Math.sin(k * Math.PI / 12))); }
  xs.sort((a, b) => a - b); const X = xs.filter((x, i) => !i || x - xs[i - 1] > .004);
  let ys = [skirt, top.y, o.glass[0], o.glass[1]]; for (const p of o.prof) ys.push(p[0]);
  for (let k = 1; k < 7; k++) ys.push(lerp(skirt, top.y, k / 7));
  ys = ys.filter(y => y >= skirt && y <= top.y).sort((a, b) => a - b).filter((y, i, a) => !i || y - a[i - 1] > .008);
  const rows = ys.map(y => () => y).concat([.25, .5, .75, 1].map(s => x => lerp(top.y, cap.roofY(x), s)));
  const pos = [], uv = [], H = top.y + top.crown, n = X.length;
  rows.forEach((f, j) => { for (const x of X) { const p = cap.at(x, Math.min(f(x), top.y)), s = j < ys.length ? 0 : (j - ys.length + 1) / 4; p.y = f(x); p.z -= cap.dir * o.dome * (1 - Math.cos(s * Math.PI / 2)); pos.push(p.x, p.y, p.z); uv.push(.5 + cap.dir * x / cap.W, p.y / H); } });
  const A = [], B = [];
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1, ym = j < ys.length - 1 ? (ys[j] + ys[j + 1]) / 2 : 99, xm = (X[i] + X[i + 1]) / 2;
    const L = ym > o.glass[0] && ym < o.glass[1] && Math.abs(xm) < o.gw ? [A, B] : [A]; // краска идёт сплошь, стёкла в ней вырезает маска
    for (const q of L) if (cap.dir > 0) q.push(a, b, d, a, d, c); else q.push(a, d, b, a, c, d);
  }
  const mk = idx => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  return { paint: mk(A), glass: mk(B).translate(0, 0, -.035 * cap.dir) };
}
/* Накладка по форме маски: бамперы, решётки, панели фар, LED-полосы */
function strip(cap, x0, x1, y0, y1, off = .03, n = 10) {
  const lim = cap.hw - .012; x0 = clamp(x0, -lim, lim); x1 = clamp(x1, -lim, lim);
  const m = Math.max(1, Math.round((y1 - y0) / .15)), O = [], I = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), y = lerp(y0, y1, j / m), p = cap.at(x, y), N = cap.normal(x, y); O.push(p.clone().addScaledVector(N, off)); I.push(p.addScaledVector(N, off < 0 ? -.03 : .002)); }
  const P = [], U = [], k = (i, j) => j * (n + 1) + i;
  const tri = (a, b, c, ua, ub, uc) => { const q = cap.dir > 0 ? [[a, ua], [b, ub], [c, uc]] : [[a, ua], [c, uc], [b, ub]]; for (const [p, u] of q) { P.push(p.x, p.y, p.z); U.push(cap.dir > 0 ? u[0] : 1 - u[0], u[1]); } };
  const quad = (a, b, c, d, u) => { tri(a, b, c, u[0], u[1], u[2]); tri(a, c, d, u[0], u[2], u[3]); };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) quad(O[k(i, j)], O[k(i + 1, j)], O[k(i + 1, j + 1)], O[k(i, j + 1)], [[i / n, j / m], [(i + 1) / n, j / m], [(i + 1) / n, (j + 1) / m], [i / n, (j + 1) / m]]);
  const u0 = [[0, 0], [0, 0], [0, 0], [0, 0]];
  for (let i = 0; i < n; i++) { quad(I[k(i, 0)], I[k(i + 1, 0)], O[k(i + 1, 0)], O[k(i, 0)], u0); quad(O[k(i, m)], O[k(i + 1, m)], I[k(i + 1, m)], I[k(i, m)], u0); }
  for (let j = 0; j < m; j++) { quad(I[k(0, j)], O[k(0, j)], O[k(0, j + 1)], I[k(0, j + 1)], u0); quad(O[k(n, j)], I[k(n, j)], I[k(n, j + 1)], O[k(n, j + 1)], u0); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
}
function tubeLoop(cap, r = .022) {
  const { glass: [a, b], gw } = cap.o, pts = [], n = 12;
  for (let i = 0; i <= n; i++) pts.push([lerp(-gw, gw, i / n), a]); for (let i = 1; i < 5; i++) pts.push([gw, lerp(a, b, i / 5)]);
  for (let i = 0; i <= n; i++) pts.push([lerp(gw, -gw, i / n), b]); for (let i = 1; i < 5; i++) pts.push([-gw, lerp(b, a, i / 5)]);
  return new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => cap.at(p[0], p[1]).addScaledVector(cap.normal(p[0], p[1]), .006)), true, 'catmullrom', .1), 70, r, 5, true);
}

const personBody = (() => { const b = new Batch(); b.box(.34, .52, .24, 0, .62, 0, '#ffffff'); b.box(.1, .46, .12, -.23, .64, 0, '#e8e8e8'); b.box(.1, .46, .12, .23, .64, 0, '#e8e8e8'); return b.geo(); })();
const personHead = (() => { const b = new Batch(); b.ball(.14, 0, 1.06, 0, '#e2b592', 1); b.ball(.145, 0, 1.1, -.03, '#4a3526', 1); return b.geo(); })();
personBody.userData.shared = personHead.userData.shared = true;
/* Сидящий человек: руки на коленях, бёдра вперёд, голени вниз. floor — где пол, wheel — руки на руле (водитель) */
const handGeo = wheel => { const b = new Batch(); b.ball(.14, 0, 1.06, 0, '#e2b592', 1); b.ball(.145, 0, 1.1, -.03, '#4a3526', 1); for (const s of [1, -1]) if (wheel) b.box(.075, .085, .09, s * .2, .5, .63, '#e2b592'); else b.box(.075, .06, .09, s * .15, .575, .31, '#e2b592'); return b.geo(); };
const sitGeo = (vest, wheel) => { const b = new Batch(), W = vest ? '#ff7a14' : '#ffffff', A = vest ? '#3d5266' : '#e8e8e8'; b.box(.34, .46, .22, 0, .67, -.02, W); if (vest) { for (const y of [.55, .72]) b.box(.35, .05, .23, 0, y, -.02, '#ffffff'); for (const x of [-.1, .1]) b.box(.05, .47, .23, x, .67, -.02, '#ffffff'); }
  for (const s of [1, -1]) if (wheel) { b.box(.1, .34, .12, s * .225, .72, .08, A, -.75); b.box(.085, .09, .36, s * .215, .55, .42, A, .2); } else { b.box(.1, .32, .12, s * .225, .72, .02, A, -.22); b.box(.09, .09, .27, s * .2, .59, .16, A, .12, -s * .25); } return b.geo(); };
const legGeo = (floor, open) => { const b = new Batch(); for (const s of [1, -1]) { const x = s * (open || .09), top = .555; b.box(.145, .13, .44, x, top - .065, .13, '#ffffff'); b.box(.125, top - .05 - floor, .125, x, (top - .05 + floor) / 2 + .02, .3, '#f2f2f2'); b.box(.12, .08, .19, x, floor + .04, .32, '#2a2422'); } return b.geo(); };
const TROUSERS = ['#2b3340', '#3b4a5e', '#4a4038', '#26282b', '#55585c', '#5a4a3a'];
const sitHead = handGeo(), sitBody = sitGeo(), sitLegs = legGeo(.0); for (const g of [sitHead, sitBody, sitLegs]) g.userData.shared = true;


/* ---------- Окраска: одна вертикальная развёртка на борта, двери и лоб ---------- */
function bandsOn(c, W, H, HT, g, L) {
  const Y = y => H - y / HT * H, band = (a, b, col) => { c.fillStyle = col; c.fillRect(0, Y(b), W, Y(a) - Y(b)); };
  band(0, HT, L.body); band(g.top - .03, HT, L.roof); for (const b of L.bands) band(b[0], Math.min(b[1], g.top), b[2]);
  if (L.ribbon) { band(g.belt - .12, g.winTop + .14, BLACK); if (g.belt2) band(g.belt2 - .1, g.winTop2 + .1, BLACK); }
  return { Y, band };
}
const sideTex = (g, L, HT) => tex(64, 1024, (c, W, H) => { const { Y } = bandsOn(c, W, H, HT, g, L); const gr = c.createLinearGradient(0, Y(g.skirt + .5), 0, Y(g.skirt)); gr.addColorStop(0, 'rgba(40,34,26,0)'); gr.addColorStop(1, 'rgba(40,34,26,.35)'); c.fillStyle = gr; c.fillRect(0, Y(g.skirt + .5), W, H); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, Y(g.top - .03), W, 3); c.fillStyle = '#d8d1bb'; c.fillRect(0, H - 14, W, 14); });
const FACES = window.FACE.FACE;
const frontTex = (g, L, HT) => tex(1024, 1024, (c, W, H) => { bandsOn(c, W, H, HT, g, L); const q = window.FACE.pen(c, W, H, g), F = FACES[g.face]; F.paint(q, g, L); for (const p of F.panes) q.line(p, '#15181a', .075, F.r); const y = v => H - v / HT * H, gr = c.createLinearGradient(0, y(1.35), 0, y(g.skirt)); gr.addColorStop(0, 'rgba(40,34,26,0)'); gr.addColorStop(1, 'rgba(40,34,26,.28)'); c.fillStyle = gr; c.fillRect(0, y(1.35), W, H); });
const paneMask = (g, HT) => tex(1024, 1024, (c, W, H) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); const q = window.FACE.pen(c, W, H, g), F = FACES[g.face]; for (const p of F.panes) q.poly(p, '#000000', F.r); });

/* Чёрный уплотнитель прислонно-сдвижной створки: по краю и вокруг стекла */
function seal(b, x, z0, z1, y0, y1, hole) { const K = '#17191b', w = .03, t = .014, fr = (a, c, p, q) => { for (const z of [a + w / 2, c - w / 2]) b.box(t, q - p, w, x, (p + q) / 2, z, K); for (const y of [p + w / 2, q - w / 2]) b.box(t, w, c - a, x, y, (a + c) / 2, K); }; const P = hole.getPoints(2), zs = P.map(p => p.x), ys = P.map(p => p.y); fr(z0, z1, y0, y1); fr(Math.min(...zs) - .02, Math.max(...zs) + .02, Math.min(...ys) - .02, Math.max(...ys) + .02); }

/* ---------- Вагон ---------- */
function buildCar(spec, L, M, o) { // o: head, motor, lite, seed
  const g = spec.g, zF = g.len / 2, zR = -zF, hw = g.w / 2, HT = g.top + g.crown, top = { y: g.top, crown: g.crown }, group = new T.Group(), parts = {}, B = n => parts[n] || (parts[n] = new Batch());
  const F = o.head ? makeCap(g.front, g.w, top, zF, 1) : openCap(g.w, top, zF, 1), R = openCap(g.w, top, zR, -1), doorsZ = o.head ? g.headDoors : g.doors, doorTop = g.doorTop || Math.min(3.2, g.top - .12);
  const add = (geo, mat, cast = true, order) => { const m = new T.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; if (order) m.renderOrder = order; group.add(m); return m; };
  const api = { group, spec, doors: { L: [], R: [] }, doorsZ, zF, zR };
  const uvSide = (geo, side) => { const P = geo.attributes.position, U = []; for (let i = 0; i < P.count; i++) U.push(.5, side && geo.attributes.normal.getX(i) * side < -.5 ? .005 : P.getY(i) / HT); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return geo; };
  const rect = (z0, y0, z1, y1, r, C = T.Path) => { const p = new C(); p.moveTo(z0 + r, y0); p.lineTo(z1 - r, y0); p.quadraticCurveTo(z1, y0, z1, y0 + r); p.lineTo(z1, y1 - r); p.quadraticCurveTo(z1, y1, z1 - r, y1); p.lineTo(z0 + r, y1); p.quadraticCurveTo(z0, y1, z0, y1 - r); p.lineTo(z0, y0 + r); p.quadraticCurveTo(z0, y0, z0 + r, y0); return p; };
  const toWall = (geo, x) => geo.rotateY(-Math.PI / 2).translate(x, 0, 0);
  // окна между дверями; кабинное окно отдельно
  const [ww, gap, r] = g.win, cabEnd = o.head ? zF - g.cab : zF, wins = [], solid = [[zR, zR + .45]].concat(doorsZ.map(z => [z - g.dw / 2 - .18, z + g.dw / 2 + .18])).concat([[cabEnd - .25, zF]]).sort((a, b) => a[0] - b[0]);
  if (!g.nowin) for (let i = 0; i < solid.length - 1; i++) { const p = solid[i][1], q = solid[i + 1][0], l = q - p; if (l < .5) continue; const n = Math.max(1, Math.round((l + gap) / (ww + gap))), w = (l - (n - 1) * gap) / n; for (let k = 0; k < n; k++) wins.push([p + k * (w + gap), p + k * (w + gap) + w]); }
  if (o.head) { const e = Math.min(cabEnd + 2.1, zF - Math.max(F.edge(g.belt + .1), F.edge(g.winTop)) - .12), s = Math.max(cabEnd + (g.front.kz ? .3 : .75), e - 1.3); if (e - s > .35) wins.push([s, e, true]); }
  const wins2 = []; if (g.belt2) { const a = zR + .5, b = cabEnd - .3, n = Math.round((b - a + gap) / (ww + gap)), w = (b - a - (n - 1) * gap) / n; for (let k = 0; k < n; k++) wins2.push([a + k * (w + gap), a + k * (w + gap) + w]); }
  const interior = !o.lite, arts = {}, artMat = s => { if (!L.art) return 'side'; const key = 'art' + (s > 0 ? 'L' : 'R') + (o.head ? 'h' : 'm') + (o.dog ? 'd' : ''); if (!M[key]) { M[key] = M.side.clone(); M[key].map = ART.side(g, L, HT, { side: s, head: o.head, dog: o.dog, doorsZ, zF, zR, cabEnd, doorTop }, bandsOn); } return key; };
  const uvArt = (geo, side) => { if (!L.art) return uvSide(geo, side); const P = geo.attributes.position, U = []; for (let i = 0; i < P.count; i++) { const z = P.getZ(i); U.push(side > 0 ? (zF - z) / g.len : (z - zR) / g.len, geo.attributes.normal.getX(i) * side < -.5 ? .005 : P.getY(i) / HT); } geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return geo; };
  for (const side of [1, -1]) {
    const sh = new T.Shape(); sh.moveTo(zR, g.skirt); for (const z of doorsZ.slice().sort((a, b) => a - b)) { sh.lineTo(z - g.dw / 2, g.skirt); sh.lineTo(z - g.dw / 2, doorTop); sh.lineTo(z + g.dw / 2, doorTop); sh.lineTo(z + g.dw / 2, g.skirt); }
    const nk = g.front.kz ? 40 : 8; for (let k = 0; k <= nk; k++) { const y = lerp(g.skirt, g.top, k / nk); sh.lineTo(zF - (F.open ? 0 : F.edge(y)), y); } sh.lineTo(zR, g.top);
    for (const w of wins) sh.holes.push(rect(w[0], g.belt, w[1], g.winTop, r)); for (const w of wins2) { sh.holes.push(rect(w[0], g.belt2, w[1], g.winTop2, r)); B('glass').add(toWall(new T.ShapeGeometry(rect(w[0], g.belt2, w[1], g.winTop2, r, T.Shape), 3), side * (hw - .035)), '#ffffff'); }
    B(artMat(side)).add(uvArt(toWall(new T.ExtrudeGeometry(sh, { depth: .07, bevelEnabled: false, curveSegments: 3 }), side > 0 ? hw : -hw + .07), side), '#ffffff');
    for (const w of wins) { B('glass').add(toWall(new T.ShapeGeometry(rect(w[0], g.belt, w[1], g.winTop, r, T.Shape), 3), side * (hw - .035)), '#ffffff'); if (!g.slide && !w[2]) B('trim').box(.03, .035, w[1] - w[0], side * (hw - .03), g.winTop - .28, (w[0] + w[1]) / 2, '#6b7174'); }
    // гофра старых вагонов и подоконный молдинг
    if (!g.slide) for (const y of [1.18, 1.34, 1.5]) { let p = zR + .1; for (const z of doorsZ.slice().sort((a, b) => a - b).concat([zF])) { const q = z === zF ? zF - (F.open ? .1 : F.edge(y) + .1) : z - g.dw / 2 - .05; if (q > p) B(artMat(side)).add(uvArt(new T.BoxGeometry(.022, .035, q - p).translate(side * (hw + .008), y, (p + q) / 2), side), '#ffffff'); p = z + g.dw / 2 + .05; } }
    if (o.head) { const z = cabEnd + .38; for (const q of [-.3, .3]) B('trim').box(.015, 2.0, .02, side * (hw + .005), 2.25, z + q, '#22282b'); B('chrome').box(.03, .5, .03, side * (hw + .05), 1.9, z + .42, CHROME); }
    if (o.dog && (L.art === 'reks' || L.art === 'reksRed')) { const key = 'hound' + side; if (!M[key]) M[key] = new T.MeshLambertMaterial({ map: ART.dogTex(L, side), transparent: true, alphaTest: .3, side: DS2 }); const z = Math.min(...doorsZ) + g.dw / 2 + 2.45, m = new T.Mesh(new T.PlaneGeometry(4.3, 2.15).rotateY(side * Math.PI / 2).translate(side * (hw + .028), g.skirt + 1.32, z), M[key]); m.renderOrder = 3; group.add(m); }
    if (L.art === 'aero') { const key = 'star' + side; if (!M[key]) M[key] = new T.MeshLambertMaterial({ map: ART.starTex(L), transparent: true, alphaTest: .3, side: DS2 }); const z = Math.max(...doorsZ) - g.dw / 2 - 2.3, m = new T.Mesh(new T.PlaneGeometry(2.9, 2.9).rotateY(side * Math.PI / 2).translate(side * (hw + .028), 2.36, z), M[key]); m.renderOrder = 3; group.add(m); }
    // двери: створки каждой стороны едут вместе, поэтому на сторону две сетки
    if (g.nowin) { for (let z = zR + 1.4; z < cabEnd - .8; z += 1.9) { B('trim').box(.04, .62, 1.5, side * (hw + .015), 3.0, z, '#39413f'); for (let k = 0; k < 5; k++) B('trim').box(.05, .04, 1.46, side * (hw + .03), 2.76 + k * .12, z, '#7d8683'); } B('trim').box(.05, .05, zF - zR - 1.2, side * (hw + .05), 1.62, -.2, '#c9ced0'); }
    for (const u of doorsZ.length ? [1, -1] : []) { const d = new Batch(), gl = new Batch(), d2 = new Batch(), O = g.oneLeaf, Zs = O ? doorsZ.filter(z => z > 0 === u < 0) : doorsZ; if (!Zs.length) continue; const hole = (a, b, C) => O ? rect(a + .2, 1.78, b - .2, doorTop - .24, (b - a - .4) * .48, C) : rect(a + .1, g.slide || o.plug ? 1.6 : g.belt + .05, b - .1, doorTop - .18, .07, C); for (const z of Zs) { const a = O || u < 0 ? z - g.dw / 2 + .01 : z + .008, b = O || u > 0 ? z + g.dw / 2 - .01 : z - .008, y0 = O ? g.skirt + .03 : g.floor - .1, sp = rect(a, y0, b, doorTop - .02, O ? .08 : .02, T.Shape); sp.holes.push(hole(a, b)); d.add(uvArt(toWall(new T.ExtrudeGeometry(sp, { depth: .035, bevelEnabled: false, curveSegments: O ? 8 : 2 }), side * (hw - .055) + .0175), side), L.art ? '#f2f2f2' : g.slide ? '#9fb4c4' : '#e4e4e4'); if (o.plug) seal(d2, side * (hw - .034), a, b, y0, doorTop - .02, hole(a, b)); gl.add(toWall(new T.ShapeGeometry(hole(a, b, T.Shape), O ? 8 : 2), side * (hw - .055)), '#ffffff'); }
      const grp = new T.Group(), m = d.mesh(M[artMat(side)], false, true), m2 = gl.mesh(M.glass); m2.renderOrder = 2; grp.add(m, m2); if (!d2.empty) grp.add(d2.mesh(M.trim)); group.add(grp); api.doors[side > 0 ? 'L' : 'R'].push(t => { const plug = o.plug ? clamp(t / .2, 0, 1) * .12 : g.slide ? clamp(t / .2, 0, 1) * .1 : 0, k = g.slide || o.plug ? clamp((t - .15) / .85, 0, 1) : t; grp.position.set(side * plug, 0, u * k * k * (3 - 2 * k) * (O ? g.dw - .02 : g.dw / 2 - .05)); }); }
    for (const z of doorsZ) { B('trim').box(.12, .05, g.dw, side * (hw - .02), g.floor - .12, z, '#3b4043'); B('trim').box(.16, .03, g.dw, side * (hw - .04), g.skirt + .06, z, '#50565a'); if (o.plug) B('trim').box(.05, .07, g.dw * 2 - .1, side * (hw + .02), doorTop + .05, z, '#5b6266'); }
  }
  // крыша
  { const n = 14, pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) { const x = -Math.cos(Math.PI * i / n) * hw, y = i === 0 || i === n ? g.top : F.roofY(x); for (const c of [R, F]) { pos.push(x, y, c.open ? c.zEnd : c.roofZ(x)); uv.push(.5, .999); } } for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); add(geo, M.roof); }
  // торцы и переход
  for (const [z, q] of o.head ? [[zR, -1]] : [[zR, -1], [zF, 1]]) { const sh = new T.Shape(); sh.moveTo(-hw, g.skirt); sh.lineTo(hw, g.skirt); sh.lineTo(hw, g.top); for (let i = 1; i < 12; i++) { const x = Math.cos(Math.PI * i / 12) * hw; sh.lineTo(x, F.roofY(x)); } sh.lineTo(-hw, g.top); B('side').add(uvSide(new T.ShapeGeometry(sh).translate(0, 0, z)), '#d8d8d8'); B('trim').box(1.35, 2.3, .34, 0, 2.35, z + q * .14, '#26292b'); B('trim').box(.3, .3, .5, 0, 1.02, z + q * .2, '#2a2d2f'); }
  // лоб
  if (o.head) {
    const cm = capMeshes(F, g.skirt); add(cm.paint, M.front); if (interior) add(cm.paint.clone(), M.lining, false); add(cm.glass, M.wind, false, 2); 
    const put = (m, c, geo) => B(m).add(geo, c), poly = (pts, off) => { const geo = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))), { depth: 1, bevelEnabled: false }), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), p = F.at(x, y).addScaledVector(F.normal(x, y), P.getZ(i) > .5 ? off + .02 : .002); P.setXYZ(i, p.x, p.y, p.z); } geo.computeVertexNormals(); return geo; };
    const a = { L, front: L.front, logo: (x0, x1, y0, y1, bg = L.front) => group.add(new T.Mesh(strip(F, x0, x1, y0, y1, .03, 8), new T.MeshLambertMaterial({ map: tex(512, Math.round(512 * (y1 - y0) / (x1 - x0)), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); if (L.logo === 'РЖД') ART.rzdLogo(c, W / 2, H * .46, H * .74, 1, '#ffffff'); else { c.fillStyle = L.logoCol || '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; const two = L.logo === 'РЭКС'; fitText(c, L.logo, W / 2, two ? H * .36 : H / 2, W * .94, two ? H * .7 : H * .8, `bold $px ${FONT}`); if (two) fitText(c, 'регион-экспресс', W / 2, H * .84, W * .9, H * .28, `$px ${FONT}`); } }) }))), poly: (m, c, pts, off) => put(m, c, poly(pts, off)),
      blob: (x, y, rx, ry, rz, c) => { const p = F.at(x, y); put('trim', c, new T.SphereGeometry(1, 14, 9).scale(rx, ry, rz).rotateY(Math.atan2(F.normal(x, y).x, F.normal(x, y).z) * .8).translate(p.x * .97, p.y, p.z)); },
      rod: (p, q, w, c) => { const a = F.at(p[0], p[1]).add(V(0, 0, p[2])), b = F.at(q[0], q[1]).add(V(0, 0, q[2])), d = b.clone().sub(a); put('trim', c, new T.BoxGeometry(w, d.length(), w).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)); },
      // решётка: сверху вниз сужается и выдаётся вперёд
      grille: (y0, y1, w1, w0, z1, z0, nh, nv, c) => { const z = zF - .1, bar = (a, b, w) => { const d = b.clone().sub(a); put('trim', c, new T.BoxGeometry(w, d.length(), .06).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)); }; for (let i = 0; i < nh; i++) { const t = i / (nh - 1); B('trim').box(lerp(w0, w1, t), .07, .08, 0, lerp(y0, y1, t), z + lerp(z0, z1, t), c); } for (let i = 0; i < nv; i++) { const t = i / (nv - 1) - .5; bar(V(t * (w0 - .05), y0, z + z0), V(t * (w1 - .05), y1, z + z1), .06); } },
      s: (m, c, x0, x1, y0, y1, off, n) => put(m, c, strip(F, x0, x1, y0, y1, off, n)), p: (m, c, x0, x1, y0, y1, off) => { put(m, c, strip(F, x0, x1, y0, y1, off, 3)); put(m, c, strip(F, -x1, -x0, y0, y1, off, 3)); }, sym: (m, c, pts, off) => { put(m, c, poly(pts, off)); put(m, c, poly(pts.map(p => [-p[0], p[1]]).reverse(), off)); },
      one: (m, c, x, y, rx, ry, off, h = .05) => { const yy = Math.min(y, g.top - .03), n = y > g.top ? V(0, .12, 1).normalize() : F.normal(x, yy), p = F.at(x, y).addScaledVector(n, off); put(m, c, new T.CylinderGeometry(1, 1, h, 18).rotateX(Math.PI / 2).scale(rx, ry, 1).applyQuaternion(new T.Quaternion().setFromUnitVectors(Z, n)).translate(p.x, p.y, p.z)); },
      disc: (m, c, x, y, rx, ry, off, h) => { a.one(m, c, x, y, rx, ry, off, h); a.one(m, c, -x, y, rx, ry, off, h); },
      text: (str, x0, x1, y0, y1, col, bg, off) => group.add(new T.Mesh(strip(F, x0, x1, y0, y1, off, 8), new T.MeshLambertMaterial({ map: tex(512, Math.round(512 * (y1 - y0) / (x1 - x0)), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, str, W / 2, H / 2 + 3, W * .94, H * .92, `bold $px ${FONT}`); }) }))) };
    const FC = FACES[g.face]; FC.draw(a, g, L); FC.plow(a, L);
    // путеочиститель, автосцепка, буфера
    if (FC.coupler !== false) { B('trim').box(.36, .36, .7, 0, 1.02, zF + .05, '#2a2d2f'); B('trim').box(.5, .26, .16, .06, 1.02, zF + .38, '#34383a'); }
    // маршрутное табло
    const by = g.plate; if (interior) { const bm = new T.Mesh(strip(F, by[0], by[1], by[2], by[3], .015, 6), M.board); group.add(bm); }
    if (interior) cabin(spec, g, F, M, B, group, api, zF, cabEnd);
  }
  // пол, рама, тележки, подвагонное оборудование
  const zf = o.head ? zF - F.edge(1.4) * .7 : zF; B('inner').box(g.w - .16, .08, zf - zR, 0, g.floor - .04, (zf + zR) / 2, '#6c6a62'); B('trim').box(g.w - .4, .22, g.len - 1.2, 0, g.skirt + .05, -.2, '#24282a');
  for (const q of [1, -1]) { const zb = q * g.len * .345; B('trim').box(2.3, .28, 3.5, 0, .72, zb, '#2b2f31'); for (const s of [1, -1]) { B('trim').box(.16, .3, 3.3, s * 1.08, .6, zb, '#343a3d'); B('trim').cyl(.13, .13, .4, s * 1.1, .72, zb, '#4a5054', 8); for (const a of [-1.25, 1.25]) { B('trim').cyl(.47, .47, .13, s * .76, .47, zb + a, '#50575b', 16, 0, 0, Math.PI / 2); B('trim').box(.2, .26, .3, s * 1.12, .5, zb + a, '#2a2e30'); } } for (const a of [-1.25, 1.25]) B('trim').cyl(.08, .08, 1.5, 0, .47, zb + a, '#3a3f42', 6, 0, 0, Math.PI / 2); }
  { const rr = rng(o.seed || 3); for (let z = -3.2; z < 3.4; z += 1.3) for (const s of [1, -1]) B('trim').box(.8, .42 + rr() * .2, 1.0, s * .95, .72, z, ['#2f3436', '#3a4043', '#262a2c'][Math.floor(rr() * 3)]); }
  // крышевое
  const ry = HT; for (let z = zR + 1.4; z < (o.head ? cabEnd - .5 : zF - 1); z += 2.6) { if (o.motor && z > zF - (o.head ? g.cab + 5 : 5)) break; B('trim').box(g.slide ? 1.9 : .5, g.slide ? .3 : .26, g.slide ? 2.2 : .5, 0, ry + (g.slide ? .02 : .06), z, g.slide ? '#b9c2c7' : L.roof); }
  if (o.motor) { const z = zF - (o.head ? g.cab + 2.2 : 2.6), t = B('trim'), rod = (x0, y0, z0, x1, y1, z1, w = .04, c = '#b4492f') => { const a = V(x0, y0, z0), b = V(x1, y1, z1), d = b.clone().sub(a); t.add(new T.BoxGeometry(w, d.length(), w).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), c); };
    for (const x of [-.6, .6]) for (const q of [-.8, .8]) t.cyl(.06, .08, .3, x, ry + .05, z + q, '#8a5a3a', 8); t.box(1.5, .06, 1.9, 0, ry + .2, z, '#4a5054'); const yt = 5.72, ym = (ry + yt) / 2 + .1; if (g.panto === 'big') for (const q of [1, -1]) { for (const x of [-.55, .55]) { rod(x, ry + .22, z + q * .4, x * .95, ym, z + q * 1.15); rod(x * .95, ym, z + q * 1.15, x * .6, yt, z + q * .12); } rod(-.52, ym, z + q * 1.15, .52, ym, z + q * 1.15); } else { rod(0, ry + .22, z - .7, 0, ym, z + .75, .08); for (const x of [-.1, .1]) rod(x, ym, z + .75, x * 4, yt, z - .1); } t.box(1.7, .05, .3, 0, yt, z, '#2a2d2f'); }
  // салон
  const seats = []; if (interior) { const b = B('inner'); const zc = o.head ? zF - F.edge(g.top) - .06 : zF; b.box(g.w - .16, .04, zc - zR - .1, 0, g.top + .02, (zc + zR) / 2, '#e4e0d4'); // потолок кончается там, где лоб кабины уходит назад B('glow').box(.22, .03, (o.head ? cabEnd : zF) - zR - 1.6, 0, g.top - .02, ((o.head ? cabEnd : zF) + zR) / 2, '#ffffff');
    if (g.belt2) b.box(g.w - .16, .1, cabEnd - zR - .2, 0, g.deck - .05, (cabEnd + zR) / 2, '#b9b4a8');
    const dz = doorsZ.slice().sort((a, b) => a - b); if (!g.slide) for (const z of dz) for (const q of [-1, 1]) { const w = z + q * (g.dw / 2 + .1); if (w > zR + .4 && w < cabEnd - .1) for (const s of [1, -1]) b.box(g.w / 2 - .5, g.top - g.floor, .04, s * (g.w / 4 + .2), (g.top + g.floor) / 2, w, '#d8cfb8'); }
    const sx = Math.min(1, (g.w / 2 - .1) / 1.66); const lim = g.nowin ? -99 : o.head ? cabEnd - .5 : zF - .5; for (let z = zR + .8; z < lim; z += 1.62) { if (dz.some(d => Math.abs(d - z) < g.dw / 2 + (g.slide ? .9 : 1.0))) continue; for (const s of [1, -1]) for (const q of [-.42, .42]) { b.box(1.05 * sx, .09, .42, s * 1.12 * sx, g.floor + .44, z + q, g.seat); b.box(1.05 * sx, .62, .07, s * 1.12 * sx, g.floor + .78, z + q + Math.sign(q) * .24, g.seat); b.box(.9 * sx, .4, .06, s * 1.12 * sx, g.floor + .2, z + q, '#4a4e50'); for (const x of [.9, 1.36]) seats.push([s * x * sx, g.floor + .02, z + q, q > 0 ? Math.PI : 0]); } if (g.slide) for (const x of [-.5, .5]) B('trim').cyl(.02, .02, g.top - g.floor, x, (g.top + g.floor) / 2, z + .8, '#e9b61c', 6); }
    if (g.belt2) for (let z = zR + .8; z < lim; z += 1.62) for (const s of [1, -1]) for (const q of [-.42, .42]) { b.box(1.05 * sx, .09, .42, s * 1.12 * sx, g.deck + .29, z + q, g.seat); b.box(1.05 * sx, .55, .07, s * 1.12 * sx, g.deck + .59, z + q + Math.sign(q) * .24, g.seat); for (const x of [.9, 1.36]) seats.push([s * x * sx, g.deck - .09, z + q, q > 0 ? Math.PI : 0]); }
    const rr = rng(17 + (o.seed || 0)); for (let i = seats.length - 1; i > 0; i--) { const j = Math.floor(rr() * (i + 1)); [seats[i], seats[j]] = [seats[j], seats[i]]; }
    if (seats.length) { const ib = new T.InstancedMesh(sitBody, M.people, seats.length), il = new T.InstancedMesh(sitLegs, M.people, seats.length), ih = new T.InstancedMesh(sitHead, M.people, seats.length), m = new T.Matrix4(), cl = COAT[spec.era]; seats.forEach((s, i) => { m.makeRotationY(s[3]).setPosition(s[0], s[1], s[2]); ib.setMatrixAt(i, m); ih.setMatrixAt(i, m); il.setMatrixAt(i, m); il.setColorAt(i, new T.Color(TROUSERS[(i * 5 + 1) % 6])); ib.setColorAt(i, new T.Color(cl[Math.floor(rr() * cl.length)])); }); ib.count = ih.count = il.count = 0; ib.frustumCulled = ih.frustumCulled = il.frustumCulled = false; group.add(ib, ih, il); api.seated = [ib, ih, il]; api.setLoad = k => { ib.count = ih.count = il.count = Math.round(seats.length * clamp(k, 0, 1)); }; } }
  for (const n in parts) if (!parts[n].empty) { const m = parts[n].mesh(M[n], n === 'side' || n === 'trim' || n.startsWith('art'), true); if (n === 'glass') m.renderOrder = 2; group.add(m); }
  return api;
}
const COAT = { e57: ['#5a4636', '#7a3b2e', '#39485a', '#b7a27a', '#6e6a4a'], e75: ['#e8dcc0', '#c4513a', '#3f6fa3', '#7fa36b', '#d99a3a', '#f0ede4'], e94: ['#7a2a7a', '#1f7a74', '#c23a4a', '#2c2f3a', '#d8c23a', '#3a4a8a'], e08: ['#2a2d33', '#8a2a32', '#4a5a72', '#d8d8da', '#6a5a4a'], e24: ['#e8e6e0', '#22252b', '#3e6a5e', '#c96f4a', '#7b86a8'] };

/* ---------- Кабина ---------- */
function cabin(spec, g, F, M, B, group, api, zF, cabEnd) {
  const { px, back } = CAB.build(spec, g, F, M, B, group, api, zF, cabEnd, strip);
  const drv = new T.Group(); drv.add(new T.Mesh(sitBody, new T.MeshLambertMaterial({ color: '#2b3a55' })), new T.Mesh(sitHead, M.people), new T.Mesh(sitLegs, new T.MeshLambertMaterial({ vertexColors: true, color: '#26303d' }))); drv.position.set(px, g.floor + .25, back - .6); group.add(drv); api.driver = drv;
}

/* ---------- Поезд ---------- */
function build(id, livery, opt = {}) {
  const spec = CFG.TRAINS[id] || CFG.LOCOS[id]; if (spec.tow && !opt.slave) return towed(spec, livery, opt); const L = livery && typeof livery === 'object' ? livery : CFG.LIVERIES[spec.liveries.includes(livery) ? livery : spec.liveries[0]], g = spec.g, HT = g.top + g.crown, DS = T.DoubleSide, vc = o => new T.MeshPhongMaterial(Object.assign({ vertexColors: true, specular: 0x222222, shininess: 30, side: DS }, o));
  const mask = paneMask(g, HT);
  const M = { side: vc({ map: sideTex(g, L, HT), specular: 0x333333, shininess: 50 }), lining: new T.MeshLambertMaterial({ alphaMap: mask, alphaTest: .5, color: g.slide ? '#8d979e' : '#c3c8b2', side: T.BackSide }), front: new T.MeshPhongMaterial({ alphaMap: mask, alphaTest: .5, map: frontTex(g, L, HT), side: opt.lite ? DS : T.FrontSide, specular: 0x333333, shininess: 50 }), roof: new T.MeshPhongMaterial({ color: L.roof, side: DS, shininess: 15 }), trim: vc({}), inner: new T.MeshLambertMaterial({ vertexColors: true, side: DS }), cab: new T.MeshLambertMaterial({ vertexColors: true, side: DS }), chrome: vc({ specular: 0xffffff, shininess: 90, emissive: 0x24272a }), glow: new T.MeshBasicMaterial({ color: '#fff3d6' }),
    glass: new T.MeshPhongMaterial({ color: '#20323a', transparent: true, opacity: .45, specular: 0xbfd6e0, shininess: 90, side: DS, depthWrite: false }), wind: new T.MeshPhongMaterial({ color: '#1c2b33', transparent: true, opacity: .6, specular: 0xd6e8f0, shininess: 100, side: DS, depthWrite: false }),
    lamp: new T.MeshPhongMaterial({ color: '#dfe6ea', emissive: '#fff2cf', emissiveIntensity: .1, side: DS }), tail: new T.MeshPhongMaterial({ color: '#8a1616', emissive: '#ff1a1a', emissiveIntensity: .05, side: DS }), people: new T.MeshLambertMaterial({ vertexColors: true }), board: new T.MeshBasicMaterial({ color: '#ffffff' }) };
  const MB = Object.assign({}, M, { lamp: M.lamp.clone(), tail: M.tail.clone() }), n = opt.cars || spec.cars, root = new T.Group(), cars = [], pitch = g.len + .62, slave = opt.slave;
  for (let i = 0; i < n; i++) { const head = !slave && (i === 0 || i === n - 1), c = buildCar(spec, L, i === n - 1 && n > 1 ? MB : M, { head, motor: slave ? false : n === 1 || (n < 4 ? i === 1 : !head && i % 2 === 1), lite: opt.lite, plug: !!opt.plug && !!spec.doorKinds, seed: i + 1, dog: i % 2 === 1 }); c.flip = !slave && i === n - 1 && n > 1; c.len = g.len; c.off = g.len / 2 + i * pitch; root.add(c.group); cars.push(c); }
  if (opt.lite) { M.glass.opacity = .8; }
  const api = { id, spec, L, root, cars, M, MB, pitch, len: n * g.len + (n - 1) * .62, head: cars[0], eye: cars[0].eye,
    doorOffsets: cars.flatMap((c, i) => c.doorsZ.map(z => g.len / 2 + i * pitch - (c.flip ? -z : z))), // расстояния дверей от носа
    setDoors(side, t) { for (const c of cars) for (const f of c.doors[c.flip ? (side === 'L' ? 'R' : 'L') : side]) f(t); },
    setLights(on) { M.lamp.emissiveIntensity = on ? 1.8 : .1; MB.tail.emissiveIntensity = 1.4; }, setLoad(k) { for (const c of cars) c.setLoad && c.setLoad(k); },
    /* Свет в салоне: лампы, тёплые стены и окна, которые видно снаружи в темноте */
    setSalon(on, dark) { api.salon = on; const k = on ? (dark ? .62 : .1) : 0; M.glow.color.set(on ? '#fff3d6' : '#8d8a80'); M.inner.emissive.set('#e8cf9e'); M.inner.emissiveIntensity = k * .55; M.people.emissive.set('#a98e66'); M.people.emissiveIntensity = k * .5; M.glass.color.set(on && dark ? '#ffdf9c' : '#20323a'); M.glass.emissive.set('#ffcf7a'); M.glass.emissiveIntensity = on && dark ? (opt.lite ? .95 : .4) : 0; M.glass.opacity = opt.lite ? .9 : on && dark ? .3 : .45; },
    setCabin(v) { M.wind.opacity = v ? .05 : .6; M.lining.emissive.set('#8c979d'); M.lining.emissiveIntensity = v ? .3 : 0; M.cab.emissive.set('#39424a'); M.cab.emissiveIntensity = v ? .35 : 0; if (cars[0].driver) cars[0].driver.visible = !v; }, setGlass(o) { M.glass.opacity = o; },
    setBoard(t) { if (api._b === t) return; api._b = t; if (M.board.map) M.board.map.dispose(); M.board.map = tex(768, 128, (c, W, H) => { if (spec.g.led || spec.era === 'e08') KIT.led(c, W, H, t, spec.g.led ? '#eaf6ff' : '#ffa51f'); else { c.fillStyle = '#f3efe2'; c.fillRect(0, 0, W, H); c.fillStyle = '#1c1c1c'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, t, W / 2, H / 2 + 5, W * .94, 92, 'bold $px "PT Sans Narrow","Arial Narrow",Arial'); } }); M.board.needsUpdate = true; },
    dispose() { for (const c of cars) CAB.free(c.cab); KIT.dispose(root); } };
  api.setBoard('В депо'); api.setLights(false); api.setSalon(true, false); return api;
}
/* Локомотив и вагоны, которые он ведёт: «Стриж» */
function towed(spec, livery, opt) {
  const a = build(spec.tow, null, { lite: opt.lite, cars: 1 }), b = build(spec.id, livery, { lite: opt.lite, cars: opt.cars === 3 ? 4 : opt.cars || spec.cars, slave: true }), at = a.len + .7, both = f => (...q) => { a[f](...q); b[f](...q); };
  for (const c of b.cars) { c.off += at; a.root.add(c.group); } { const e = b.cars[b.cars.length - 1], q = new Batch(), z = -spec.g.len / 2 - .04; for (const x of [-1.05, 1.05]) q.box(.24, .16, .06, x, 2.8, z, '#ffffff'); b.MB.tail.emissiveIntensity = 1.4; e.group.add(new T.Mesh(q.geo(), b.MB.tail)); }
  return Object.assign({}, a, { id: spec.id, spec: Object.assign({}, spec, { g: Object.assign({}, a.spec.g, { len: a.spec.g.len }) }), L: b.L, cars: a.cars.concat(b.cars), len: at + b.len, doorOffsets: b.doorOffsets.map(d => d + at), salon: true, setDoors: both('setDoors'), setLights: both('setLights'), setLoad: both('setLoad'), setGlass: both('setGlass'), setBoard: both('setBoard'),
    setSalon(on, dark) { this.salon = on; a.setSalon(on, dark); b.setSalon(on, dark); }, dispose() { KIT.dispose(a.root); KIT.dispose(b.root); } });
}
window.TRAIN = { build, personBody, personHead, COAT };
})();
