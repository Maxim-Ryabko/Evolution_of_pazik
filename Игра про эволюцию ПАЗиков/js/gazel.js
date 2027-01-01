/* Маршрутка «ГАЗель»: ГАЗ-32213 с прямоугольными фарами. У неё капот и узкий кузов, поэтому кузов свой.
   Обычный сборщик (buses.js) делает заготовку: материалы, колёса, табло, свет и все set-функции, а кузов, салон и кабина заменяются здесь.
   Оси как у автобусов: +z вперёд, +y вверх, −x правый борт (дверь). Ноль — задняя ось на земле. */
(function () {
'use strict';
const T = THREE, { Batch, tex, clamp, lerp, rng, fitText } = KIT, V = (x, y, z) => new T.Vector3(x, y, z), B = CFG.BUSES, FONT = '"PT Sans Caption","PT Sans",Arial,sans-serif';
const HW = 1.035, WB = 2.9, ZF = 3.9, ZR = -1.58, SK = .4, FL = .7, BELT = 1.22, RAIL = 2.04, TOP = 2.44, WH = .34, ARCH = .43, TILT = .1 / (RAIL - BELT);
const G0 = 1.27, G1 = 2.0, CABK = HW / 1.22; // кабину собирает cab.js под ширину автобуса, здесь она ужата под ширину «ГАЗели»
const DOOR = { z: .885, w: .83 }, WHITE = '#eef0f0', BLACK = '#17191b', PLAST = '#33373a', CHROME = '#c9ced1', AMBER = '#ff8a1c';

/* ---------- Запись в депо: по году выпуска встаёт среди ПАЗиков двухтысячных ---------- */
B.gazelbus = { id: 'gazelbus', name: 'ГАЗель, маршрутка', tab: 'paz', era: 'y2000', price: 3000, years: '1996–2003', cap: 13, vmax: 110, acc: 2.5, fuel: { tank: 64, use: 14 }, engine: 'v8', minibus: true,
  note: 'ГАЗ-32213: тринадцать мест, сдвижная дверь и «остановите здесь». Мест мало, зато юркая: на повороте и со светофора уходит первой.', liveries: ['route_yellow', 'white_pure'],
  g: { w: HW * 2, len: ZF - ZR, wb: WB, fo: ZF - WB, skirt: SK, floor: FL, belt: BELT, winTop: 1.95, top: RAIL, crown: TOP - RAIL, wheel: WH,
    front: { prof: [[.4, .1], [.8, 0], [1.4, .02], [2.04, .2]], R: .3, bow: .1, dome: .2, glass: [1.3, 1.95], gw: .8 }, rear: { prof: [[.4, .05], [2.04, .1]], R: .2, bow: .03, dome: .1, glass: [1.3, 1.9], gw: .7 },
    win: { w: 1, gap: .1, r: .06, style: 'old' }, door: 'plug', doors: [Object.assign({}, DOOR)], face: 'paz3205', tail: 'old', mirrors: 'old', roof: [], seat: '2+1', board: [1.85, 1.98] } };
{ const L = Object.values(B), at = L.findIndex(b => b.id !== 'gazelbus' && CFG.ERAS[b.city || b.era].year >= CFG.ERAS.y2000.year && !b.car), me = B.gazelbus, Q = L.filter(b => b !== me); Q.splice(at < 0 ? Q.length : at, 0, me); for (const b of Q) { delete B[b.id]; B[b.id] = b; } }

if (!CFG.LIVERIES.white) CFG.LIVERIES.white = Object.assign({}, CFG.LIVERIES.white_pure, { name: 'Белая маршрутка' }); // цвет соперника в гонке

/* ---------- Форма ---------- */
const wide = y => HW - Math.max(0, y - BELT) * TILT; // выше подоконника борт завален внутрь
const nose = y => y < .62 ? lerp(.03, 0, (y - SK) / .22) : lerp(0, .07, clamp((y - .62) / .4, 0, 1)); // профиль передка
const plan = x => { const a = Math.min(HW, Math.abs(x)), c = a - (HW - .36); return .09 * (a / HW) ** 2 + (c > 0 ? .36 - Math.sqrt(Math.max(0, .36 * .36 - c * c)) : 0); };
const front = (x, y) => ZF - nose(y) - plan(x); // где морда на этой ширине и высоте
const ZA = 2.8, hood = (x, z) => 1.235 - .23 * clamp((z - ZA) / (ZF - .07 - ZA), 0, 1) ** 1.75 + .035 * (1 - (x / HW) ** 2); // крышка капота
const shield = (x, y) => { const k = 1 + .09 * (G1 - y) / (G1 - G0), X = x * k; return V(X, y, 2.98 - .95 * (y - G0) - .17 * (X / .9) ** 2); }; // лобовое: внизу шире
const GW = .83, back = y => ZR + (y > BELT ? (y - BELT) * .1 : 0);
const mkCap = (at, dir) => ({ at, dir, normal(x, y) { const e = .015, a = at(x + e, y).sub(at(x - e, y)), b = at(x, y + e).sub(at(x, y - e)); return a.cross(b).multiplyScalar(dir).normalize(); } });
const FACE = mkCap((x, y) => V(x, y, front(x, y)), 1), GLASS = mkCap(shield, 1);
const rearAt = (x, y) => { const w = wide(y), a = Math.min(w, Math.abs(x)), c = a - (w - .14); return V(x, y, back(y) + .03 * (a / w) ** 2 + (c > 0 ? .14 - Math.sqrt(Math.max(0, .0196 - c * c)) : 0)); }, TAIL = mkCap(rearAt, -1);

/* Сетка по функции: n × m клеток, лицо наружу */
function grid(f, n, m, skip) {
  const p = [], I = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const q = f(i / n, j / m); p.push(q.x, q.y, q.z); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { if (skip && skip(i, j)) continue; const a = j * (n + 1) + i; I.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/* Накладка по форме маски: бампер, решётка, фары, табличка */
function strip(cap, x0, x1, y0, y1, off = .03, n = 10) {
  const m = Math.max(1, Math.round((y1 - y0) / .12)), P = [], U = [], O = [], I = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), y = lerp(y0, y1, j / m), p = cap.at(x, y), N = cap.normal(x, y); O.push(p.clone().addScaledVector(N, off)); I.push(p.addScaledVector(N, -.03)); }
  const k = (i, j) => j * (n + 1) + i, quad = (a, b, c, d, u) => { const L = cap.dir > 0 ? [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]] : [[a, 0], [c, 2], [b, 1], [a, 0], [d, 3], [c, 2]]; for (const [p, q] of L) { P.push(p.x, p.y, p.z); U.push(cap.dir > 0 ? u[q][0] : 1 - u[q][0], u[q][1]); } }, o = [[0, 0], [0, 0], [0, 0], [0, 0]];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) quad(O[k(i, j)], O[k(i + 1, j)], O[k(i + 1, j + 1)], O[k(i, j + 1)], [[i / n, j / m], [(i + 1) / n, j / m], [(i + 1) / n, (j + 1) / m], [i / n, (j + 1) / m]]);
  for (let i = 0; i < n; i++) { quad(I[k(i, 0)], I[k(i + 1, 0)], O[k(i + 1, 0)], O[k(i, 0)], o); quad(O[k(i, m)], O[k(i + 1, m)], I[k(i + 1, m)], I[k(i, m)], o); }
  for (let j = 0; j < m; j++) { quad(I[k(0, j)], O[k(0, j)], O[k(0, j + 1)], I[k(0, j + 1)], o); quad(O[k(n, j)], I[k(n, j)], I[k(n, j + 1)], O[k(n, j + 1)], o); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
}
/* Многоугольник со скруглёнными углами: точки [z, y] */
function soft(pts, r = .06) { const out = [], n = pts.length; for (let i = 0; i < n; i++) { const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), q = Math.min(r, la / 2, lb / 2), A = [lerp(p[0], a[0], q / la), lerp(p[1], a[1], q / la)], C = [lerp(p[0], b[0], q / lb), lerp(p[1], b[1], q / lb)]; for (let k = 0; k <= 4; k++) { const t = k / 4, u = 1 - t; out.push([u * u * A[0] + 2 * u * t * p[0] + t * t * C[0], u * u * A[1] + 2 * u * t * p[1] + t * t * C[1]]); } } return out.filter((p, i) => { const q = out[(i + 1) % out.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .002; }); }
const vec = L => L.map(p => new T.Vector2(p[0], p[1]));
/* Плоская фигура [z, y] встаёт на борт: side 1 — левый, −1 — правый; d — насколько глубже обшивки */
function onSide(geo, side, d = 0) { geo.rotateY(-Math.PI / 2); const P = geo.attributes.position; for (let i = 0; i < P.count; i++) P.setX(i, side * (wide(P.getY(i)) - d + side * P.getX(i))); geo.computeVertexNormals(); return geo; }
const plate = (shape, side, th = .045) => onSide(new T.ExtrudeGeometry(shape, { depth: th, bevelEnabled: false, curveSegments: 4 }), side, side > 0 ? 0 : th);

/* ---------- Раскраска ---------- */
function paintTex(L, lines) { // картинка на весь борт: u — длина, v — высота
  return tex(1024, 256, (c, W, H) => {
    const Y = y => H - y / TOP * H, X = z => (z - ZR) / (ZF - ZR) * W, band = (a, b, col) => { c.fillStyle = col; c.fillRect(0, Y(b), W, Y(a) - Y(b)); }, line = (g, at) => SK + (BELT - SK) * at;
    band(0, TOP, L.roof); band(BELT, RAIL - .03, L.pillars); band(0, BELT, L.lower); if (!lines) return;
    if (L.pattern === 'wave') for (const [col, d] of [[L.accent2, .09], [L.accent, 0]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 40; i++) { const t = i / 40; c.lineTo(W * t, Y(line(0, .3 + .35 * (1 - t) ** 2 + .1 * Math.sin(t * 7)) + d)); } c.lineTo(W, H); c.fill(); }
    if (L.pattern === 'swoosh') { c.fillStyle = L.accent; c.beginPath(); c.moveTo(0, H); c.lineTo(0, 0); c.lineTo(W * .2, 0); c.bezierCurveTo(W * .3, H * .5, W * .4, Y(SK + .2), W * .6, H); c.fill(); }
    if (L.pattern === 'pixels') { const r = rng(7); for (let z = ZR; z < ZF; z += .13) for (let y = SK; y < BELT - .08; y += .13) if (r() < Math.pow(1 - (z - ZR) / (ZF - ZR), 2.2) * .95) { c.fillStyle = r() < .6 ? L.accent : L.accent2; c.fillRect(X(z), Y(y + .13), X(ZR + .13) + 1, Y(0) - Y(.13) + 1); } }
    for (const s of L.stripes || []) { const y = line(0, s.at), h = Math.min(s.h, .2); band(y - h / 2, y + h / 2, s.color); }
  });
}
const uv = geo => { const P = geo.attributes.position, U = []; for (let i = 0; i < P.count; i++) U.push((P.getZ(i) - ZR) / (ZF - ZR), P.getY(i) / TOP); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return geo; };

/* ---------- Сборка ---------- */
const build0 = BUS.build;
function build(id, liv) { // id — сама маршрутка или машина миссии, сделанная из неё
  const real = B[id].g; let api; B[id].g = Object.assign({}, real, { len: 9 }); try { api = build0(id, liv); } finally { B[id].g = real; } // заготовка длиннее: в коротком кузове сборщик не сажает людей
  Object.assign(api, { g: JSON.parse(JSON.stringify(real)), len: real.len, fullLen: real.len, zR: ZR, zF: ZF });
  const { body, M, spec, livery: L } = api, old = api.riders[0], D = api.driver, [dBody, dHead, dLegs] = D.children.map(m => m.geometry); // заготовка: берём из неё людей, остальной кузов убираем
  for (const m of [old.ib, old.ih, old.il]) body.remove(m); while (D.children.length) D.remove(D.children[0]); CAB.free(api.cab);
  { const keep = new Set(Object.values(M).flat()); body.traverse(m => { if (!m.geometry) return; if (!m.geometry.userData.shared) m.geometry.dispose(); for (const x of [].concat(m.material)) if (!keep.has(x)) { if (x.map) x.map.dispose(); x.dispose(); } }); body.clear(); for (const m of M.walls) if (m.map) m.map.dispose(); }
  for (const k of ['leaves', 'doorPts', 'riders', 'holdLeaves', 'garlands']) api[k].length = 0; M.walls.length = 0; M.walls.push(M.lining, M.liningF); delete api.plateGap;
  const parts = {}, P = n => parts[n] || (parts[n] = new Batch()), skin = lines => { const m = M.paint.clone(); m.map = paintTex(L, lines); M.walls.push(m); return m; }, side = skin(true), plain = skin(false);
  const add = (geo, mat, to = body, cast = true) => { const m = new T.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; to.add(m); return m; }, pane = (geo, mat = M.glass, to = body) => { const m = add(geo, mat, to, false); m.renderOrder = 2; return m; };
  const tube = (pts, r, col, n = 'trim') => P(n).add(new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'catmullrom', .05), pts.length * 2, r, 5), col);
  const seam = (pts, q, r = .0055, off = .002) => tube(pts.map(([z, y]) => V(q * (wide(y) + off), y, z)), r, '#151718'); // щель между панелями
  const ring = (L, q, to) => { const g = new T.TubeGeometry(new T.CatmullRomCurve3(L.map(([z, y]) => V(q * (wide(y) + .003), y, z)), true, 'catmullrom', .05), L.length * 2, .016, 5, true); const i = new T.TubeGeometry(new T.CatmullRomCurve3(L.map(([z, y]) => V(q * (wide(y) - .036), y, z)), true, 'catmullrom', .05), L.length * 2, .026, 5, true), t = to || P('trim'); t.add(g, BLACK); t.add(i, '#2b2f32'); };

  // борта: низ до подоконника и наклонный верх с окнами
  const a0 = DOOR.z - DOOR.w / 2, a1 = DOOR.z + DOOR.w / 2, DT = 1.985, zTail = y => back(y) + .17, pillar = y => shield(GW, y).z + .005;
  const cabWin = soft([[1.43, 1.25], [2.66, 1.25], [1.99, 1.94], [1.43, 1.94]], .07), winR = [soft([[-.4, 1.27], [.38, 1.27], [.38, 1.93], [-.4, 1.93]]), soft([[-1.29, 1.27], [-.5, 1.27], [-.5, 1.93], [-1.25, 1.93]])], winL = [soft([[.5, 1.27], [1.24, 1.27], [1.24, 1.93], [.5, 1.93]]), ...winR], winD = soft([[a0 + .09, 1.27], [a1 - .09, 1.27], [a1 - .09, 1.92], [a0 + .09, 1.92]]);
  const mold = !(L.stripes || []).length;
  for (const q of [1, -1]) {
    const lo = new T.Shape(), hole = q < 0; lo.moveTo(zTail(SK), SK + .02); const arc = z => { const s = Math.asin((SK - WH) / ARCH); for (let k = 0; k <= 14; k++) { const a = lerp(Math.PI - s, s, k / 14); lo.lineTo(z + ARCH * Math.cos(a), WH + ARCH * Math.sin(a)); } };
    arc(0); if (hole) { lo.lineTo(a0, SK); lo.lineTo(a0, BELT); lo.lineTo(a1, BELT); lo.lineTo(a1, SK); } arc(WB); const zn = ZF - .47; lo.lineTo(zn, SK); for (let k = 0; k <= 10; k++) { const z = lerp(zn, ZA, k / 10); lo.lineTo(z, hood(HW, z)); } lo.lineTo(pillar(BELT), BELT); lo.lineTo(zTail(BELT), BELT);
    add(uv(plate(lo, q)), side);
    const up = new T.Shape(); up.moveTo(zTail(BELT), BELT); if (hole) { up.lineTo(a0, BELT); up.lineTo(a0, DT); up.lineTo(a1, DT); up.lineTo(a1, BELT); } up.lineTo(pillar(BELT), BELT); up.lineTo(pillar(RAIL), RAIL); up.lineTo(zTail(RAIL), RAIL);
    const W = [cabWin, ...(hole ? winR : winL)]; for (const w of W) { up.holes.push(new T.Path(vec(w))); ring(w, q); pane(onSide(new T.ShapeGeometry(new T.Shape(vec(w))), q, .022)); }
    add(uv(plate(up, q)), side); for (const s of [lo, up]) add(onSide(new T.ShapeGeometry(s, 4), q, .05), M.lining, body, false);
    P('trim').box(.012, .69, .02, q * (wide(1.59) + .0), 1.6, 1.99, BLACK, 0, 0, q * Math.atan(TILT)); // стойка форточки
    // передняя дверь, капот, ручки, повторитель, молдинг
    seam([[1.35, RAIL - .03], [1.35, .5], [1.4, .44], [2.36, .44], [2.47, .62], [2.66, .98], [2.77, 1.2]], q); seam([[1.35, RAIL - .03], [1.98, RAIL - .03], [2.2, 1.84]], q);  seam([[-1.28, RAIL - .05], [-1.28, .5]], q, .004);
    P('trim').box(.03, .045, .17, q * (HW + .012), 1.13, 1.5, BLACK); P('turn' + (q > 0 ? 'L' : 'R')).box(.02, .045, .09, q * (HW + .008), .86, 3.36, AMBER);
    if (mold) for (const [u, v] of [[-1.3, -ARCH - .03], [q < 0 ? a1 + .02 : ARCH + .03, WB - ARCH - .03]]) P('trim').box(.022, .075, v - u, q * (HW + .006), .72, (u + v) / 2, PLAST);
    for (const z of [0, WB]) P('trim').add(new T.TorusGeometry(ARCH, .018, 5, 18, Math.PI).rotateY(Math.PI / 2).translate(q * HW, WH, z), L.lower);
  }
  seam([[-.8, .96], [-.8, 1.1], [-.64, 1.1], [-.64, .96], [-.8, .96]], 1, .004); // лючок бака слева
  { const t = L.text || ''; if (t) for (const q of [1, -1]) { const w = 1.05, h = .17, m = add(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ transparent: true, depthWrite: false, map: tex(1024, 166, (c, W, H) => { c.fillStyle = L.textColor || '#1b1c1d'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, t, W / 2, H / 2, W * .96, H * .8, `bold $px ${FONT}`); }) }), body, false); m.position.set(q * (HW + .01), 1.05, q > 0 ? .62 : 1.95); m.rotation.y = q * Math.PI / 2; m.renderOrder = 3; } }

  // морда и капот
  const NX = 36, xs = u => { const s = u * 2 - 1; return HW * Math.sign(s) * (1 - (1 - Math.abs(s)) ** 1.5); }, edge = x => { let z = ZF - .07 - plan(x); return V(x, hood(x, z), z); };
  const f1 = grid((u, v) => { const x = xs(u), e = edge(x), y = lerp(SK, e.y - .025, v); return V(x, y, front(x, y)); }, NX, 10), f2 = grid((u, v) => { const x = xs(u), e = edge(x), a = V(x, e.y - .025, front(x, e.y - .025)), t = v * Math.PI / 2; return V(x, lerp(a.y, e.y + .004, Math.sin(t)), lerp(a.z, e.z - .05, 1 - Math.cos(t))); }, NX, 4);
  const cowl = x => 2.99 - .19 * (x / HW) ** 2, f3 = grid((u, v) => { const x = xs(u), e = edge(x), z = lerp(e.z - .05, cowl(x), v); return V(x, hood(x, z) + .004 * (1 - v), z); }, NX, 14);
  for (const g of [f1, f2, f3]) add(uv(g), plain);
  const onHood = L => L.map(([x, z]) => V(x, hood(x, z) + .004, z)); for (const q of [1, -1]) { tube(onHood([[q * .8, 3.56], [q * .83, 3.3], [q * .87, 3.0], [q * .88, 2.9]]), .006, BLACK); tube(onHood([[q * .3, 3.7], [q * .36, 3.3], [q * .42, 3.03]]), .009, L.lower); }
  P('trim').box(1.72, .05, .2, 0, 1.235, 2.97, BLACK); for (const q of [1, -1]) P('trim').box(.34, .04, .16, q * .83, 1.222, 2.87, BLACK, 0, q * .36, 0);
  const s = (n, c, x0, x1, y0, y1, off, k) => P(n).add(strip(FACE, x0, x1, y0, y1, off, k), c), pair = (n, c, x0, x1, y0, y1, off) => { s(n === 'turn' ? 'turnL' : n, c, x0, x1, y0, y1, off, 5); s(n === 'turn' ? 'turnR' : n, c, -x1, -x0, y0, y1, off, 5); };
  s('trim', L.bumper === WHITE ? PLAST : L.bumper, -1.025, 1.025, .33, .6, .075, 26); s('trim', '#1b1d1f', -.5, .5, .4, .49, .085, 8); s('trim', '#1b1d1f', -1.02, 1.02, .595, .625, .03, 24);
  s('trim', '#1d2022', -.53, .53, .67, .92, .012, 10); for (let i = 0; i < 4; i++) s('trim', '#4b5155', -.52, .52, .695 + i * .056, .718 + i * .056, .032, 10); for (const x of [-.27, 0, .27]) s('trim', '#3a4043', x - .012, x + .012, .675, .915, .036, 1); s('chrome', CHROME, -.545, .545, .922, .94, .03, 10);
  pair('trim', '#1b1e20', .545, .985, .665, .925, .014); pair('lamp', '#ffffff', .57, .82, .69, .905, .034); pair('turn', AMBER, .838, .965, .69, .905, .034);
  for (const q of [1, -1]) for (const u of [.653, .737]) s('trim', '#aab3b8', q * u - .003, q * u + .003, .695, .9, .037, 1); // рёбра рассеивателя
  // лобовое, стойки, козырёк над стеклом
  const gl = grid((u, v) => shield(lerp(-GW, GW, u), lerp(G0 - .03, G1, v)), 20, 6); pane(gl, M.wind);
  { const e = [], n = 14; for (let i = 0; i <= n; i++) e.push(shield(lerp(-GW, GW, i / n), G0 - .03)); for (let i = 1; i < 6; i++) e.push(shield(GW, lerp(G0, G1, i / 6))); for (let i = 0; i <= n; i++) e.push(shield(lerp(GW, -GW, i / n), G1)); for (let i = 1; i < 6; i++) e.push(shield(-GW, lerp(G1, G0, i / 6))); P('trim').add(new T.TubeGeometry(new T.CatmullRomCurve3(e, true, 'catmullrom', .05), 90, .02, 5, true), BLACK); }
  for (const q of [1, -1]) { const g = grid((u, v) => { const y = lerp(BELT, RAIL, v), a = shield(GW, Math.min(y, G1)), b = V(wide(y), y, pillar(y) + .002), c = V(wide(y) - .02, y, pillar(y) + .03); if (y > G1) a.z -= (y - G1) * .95, a.y = y; const p = u < .5 ? a.clone().lerp(c, u * 2) : c.clone().lerp(b, u * 2 - 1); p.x *= q; return p; }, 4, 8); if (q < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.computeVertexNormals(); } add(uv(g), plain); add(g.clone(), M.liningF, body, false); }

  // высокая крыша: от лобового поднимается горбом, сзади спускается к дверям
  { const S = [[0, .0], [.02, .035], [.06, .09], [.13, .17], [.22, .25], [.34, .32], [.5, .365], [.8, .39], [1.3, TOP - RAIL], [2.2, TOP - RAIL], [2.9, .395], [3.25, .37], [3.45, .31], [3.54, .2], [3.58, .0]], n = 22, z0 = shield(0, G1).z + .0, z1 = back(RAIL) + .02, len = z0 - z1, at = (u, v) => { const k = Math.min(S.length - 1, Math.round(v * (S.length - 1))), [d, h] = S[k], a = Math.PI * u, c = Math.cos(a), x = -wide(RAIL) * Math.sign(c) * Math.abs(c) ** .62, t = d / 3.58, bend = clamp(1 - d / .9, 0, 1) ** 1.5 * .15 * (x / .93) ** 2, lowY = d < .05 ? lerp(G1, RAIL, d / .05) : RAIL; return V(x, lowY + h * Math.sin(a) ** .62, z0 - t * len - bend); };
    const g = grid(at, n, S.length - 1); add(uv(g), plain); add(g.clone(), M.liningF, body, false);
    for (const q of [1, -1]) { P('trim').box(.02, .03, 2.95, q * (wide(RAIL) + .004), RAIL + .005, .38, L.roof === WHITE ? '#c9cdce' : L.roof, 0, 0, q * .1); tube([1.3, .8, 0, -.5, -1.0].map(z => V(q * .42, TOP + .0 - .02 * (.42 / .9) ** 2 - .012, z)), .014, L.roof); }
    P('trim').box(.62, .06, .5, 0, TOP + .01, .5, L.roof); P('trim').box(.54, .03, .42, 0, TOP + .05, .5, '#d4d6d3'); }

  // корма: две распашные створки с окнами
  { const fr = [-1, -.97, -.93, -.88, -.8, -.74, -.1, 0, .1, .74, .8, .88, .93, .97, 1], ys = [SK, .6, .8, 1.0, BELT, 1.3, 1.5, 1.7, 1.9, RAIL], f = (u, v) => { const x = fr[Math.round(u * (fr.length - 1))], y = ys[Math.round(v * (ys.length - 1))]; return rearAt(-x * wide(y), y); }, win = (i, j) => j >= 5 && j <= 7 && (i === 5 || i === 8);
    const g = grid(f, fr.length - 1, ys.length - 1, win); add(uv(g), plain); add(g.clone(), M.liningF, body, false); pane(grid(f, fr.length - 1, ys.length - 1, (i, j) => !win(i, j)));
    for (const q of [1, -1]) { const e = [[.1, 1.3], [.42, 1.3], [.74, 1.3], [.74, 1.6], [.74, 1.9], [.42, 1.9], [.1, 1.9], [.1, 1.6]].map(([x, y]) => { const p = rearAt(q * x * wide(y), y); p.z -= .004; return p; }); P('trim').add(new T.TubeGeometry(new T.CatmullRomCurve3(e, true, 'catmullrom', .05), 48, .016, 5, true), BLACK); }
    const rs = L => tube(L.map(([x, y]) => { const p = rearAt(x, y); p.z -= .003; return p; }), .006, BLACK); rs([[0, .48], [0, 1.0], [0, 1.5], [0, RAIL - .02]]); for (const q of [1, -1]) { rs([[q * .84, .48], [q * .84, 1.0], [q * .83, 1.22], [q * .77, RAIL - .02]]); for (const y of [.62, 1.28, 1.84]) P('trim').box(.05, .07, .03, q * .85 * wide(y) / HW, y, rearAt(q * .85, y).z - .008, L.lower); } rs([[-.84, .48], [0, .48], [.84, .48]]);
    const r = (n, c, x0, x1, y0, y1, off, k = 4) => P(n).add(strip(TAIL, x0, x1, y0, y1, off, k), c); r('trim', PLAST, -1.0, 1.0, .33, .46, .07, 20);
    for (const q of [1, -1]) { const X = (a, b) => q > 0 ? [a, b] : [-b, -a]; r('trim', '#1b1e20', ...X(.875, .985), .68, 1.14, .012); r(q > 0 ? 'turnL' : 'turnR', AMBER, ...X(.885, .975), 1.0, 1.125, .03); r('brake', '#ffffff', ...X(.885, .975), .82, .99, .03); r('rev', '#ffffff', ...X(.885, .975), .695, .81, .03); }
    P('trim').box(.15, .05, .03, -.12, 1.08, back(1.08) - .012, BLACK); }
  // номера
  { const t = () => new T.MeshLambertMaterial({ map: tex(512, 110, (c, W, H) => { c.fillStyle = '#f3c318'; c.fillRect(0, 0, W, H); c.strokeStyle = '#151515'; c.lineWidth = 6; c.strokeRect(5, 5, W - 10, H - 10); c.fillStyle = '#151515'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, 'Е 213 ЗП 77', W / 2, H / 2 + 3, W * .88, H * .8, `bold $px ${FONT}`); }) }), a = add(new T.PlaneGeometry(.52, .112), t()), b = add(new T.PlaneGeometry(.52, .112), t()); a.position.set(0, .445, ZF + .09); b.position.set(.3, .84, back(.84) - .02); b.rotation.y = Math.PI; P('trim').box(.545, .135, .05, 0, .445, ZF + .062, BLACK); P('trim').box(.545, .135, .03, .3, .84, back(.84) - .003, BLACK); }
  // табличка маршрута: короб на лбу над лобовым, из кабины его не видно; ещё в окне справа и сзади
  { const g = new T.Group(), b = new Batch(); b.box(.96, .175, .1, 0, 0, -.052, '#121415'); b.box(.7, .06, .16, 0, -.05, -.12, '#121415'); g.add(b.mesh(M.trim, true)); api.board = add(new T.PlaneGeometry(.92, .144), M.board, g, false); g.position.set(0, 2.125, 2.3); g.rotation.x = -.22; body.add(g); }
  api.order = add(strip(GLASS, -.74, -.34, G0 + .04, G0 + .19, .012, 6), M.order, body, false); api.order.visible = false;
  { const w = .62, h = .155, y = 1.84, z = -.01, m = add(new T.PlaneGeometry(w, h), M.board2, body, false); m.rotation.order = 'YXZ'; m.rotation.set(-Math.atan(TILT), -Math.PI / 2, 0); m.position.set(-wide(y) - .012, y, z); P('trim').box(.02, h + .03, w + .03, -wide(y) + .002, y, z, '#121415', 0, 0, -Math.atan(TILT)); } const nb = add(strip(TAIL, -.52, -.16, 1.69, 1.87, .03, 4), M.board3, body, false); P('trim').add(strip(TAIL, -.54, -.14, 1.67, 1.89, .018, 4), '#121415'); void nb; api.brd = { side: 1, rear: 1 };

  // пол, подножка у двери, низ машины
  const X0 = -HW + .05, XS = -HW + .4, zf = 2.74, floor = '#6f7376'; P('inner').box(HW - .05 - XS, .05, zf + 1.52, (HW - .05 + XS) / 2, FL - .025, (zf - 1.52) / 2, floor); for (const [u, v] of [[-1.52, a0], [a1, zf]]) P('inner').box(XS - X0, .05, v - u, (XS + X0) / 2, FL - .025, (u + v) / 2, floor);
  P('inner').box(XS - X0, .04, DOOR.w, (XS + X0) / 2, SK + .05, DOOR.z, '#83898c'); P('trim').box(.05, .012, DOOR.w - .04, X0 + .04, SK + .076, DOOR.z, '#e8b71a'); P('trim').box(.05, .012, DOOR.w - .04, XS + .03, FL + .004, DOOR.z, '#e8b71a'); P('inner').box(.03, FL - SK - .05, DOOR.w, XS, (FL + SK) / 2, DOOR.z, '#4c5154'); for (const z of [a0 - .012, a1 + .012]) P('inner').box(XS - X0, FL - SK - .04, .024, (XS + X0) / 2, (FL + SK) / 2, z, '#4c5154');
  P('trim').box(1.1, .3, 4.5, 0, .5, 1.05, '#1c1d1e'); P('trim').box(1.9, .8, .03, 0, .82, 2.82, '#1c1d1e'); P('trim').box(1.5, .5, .5, 0, .72, 3.3, '#1c1d1e'); for (const z of [0, WB]) { for (const q of [1, -1]) { const d = z ? .6 : .56; P('trim').box(.02, .17, ARCH * 2, q * (HW - .065), .73, z, '#17191a'); P('trim').box(.03, .62, ARCH * 2, q * (HW - d), .5, z, '#17191a'); P('trim').box(d - .06, .03, ARCH * 2 + .02, q * (HW - d / 2 - .03), z ? .79 : FL - .06, z, '#17191a'); for (const e of [-1, 1]) P('trim').box(d - .06, .36, .03, q * (HW - d / 2 - .03), .54, z + e * ARCH, '#17191a'); } P('trim').cyl(.06, .06, 1.6, 0, WH, z, '#1c1d1e', 6, 0, 0, Math.PI / 2); } P('trim').cyl(.03, .03, .5, .55, .3, ZR + .12, '#3a3d3f', 8, Math.PI / 2);

  // сдвижная дверь: выходит наружу и едет назад по направляющей
  { const leaf = new T.Group(), b = new Batch(), e = .008, lo = new T.Shape(vec([[a0 + e, SK + .03], [a1 - e, SK + .03], [a1 - e, BELT], [a0 + e, BELT]])), up = new T.Shape(vec([[a0 + e, BELT], [a1 - e, BELT], [a1 - e, DT - e], [a0 + e, DT - e]])); up.holes.push(new T.Path(vec(winD)));
    for (const s of [lo, up]) { add(uv(plate(s, -1, .04)), side, leaf); add(onSide(new T.ShapeGeometry(s, 4), -1, .044), M.lining, leaf, false); } pane(onSide(new T.ShapeGeometry(new T.Shape(vec(winD))), -1, .02), M.glass, leaf); ring(winD, -1, b);
    b.box(.03, .045, .17, -HW - .012, 1.13, a1 - .14, BLACK); if (mold) b.box(.022, .075, DOOR.w - .04, -HW - .006, .72, DOOR.z, PLAST); b.box(.03, .3, .03, -HW + .08, 1.1, a1 - .1, '#2a2e30'); leaf.add(b.mesh(M.trim, true)); body.add(leaf);
    P('trim').box(.018, .035, .9, -HW - .004, 1.17, a0 - .47, '#202325'); for (const [z, y] of [[a0, 1], [a1, 1]]) P('trim').box(.006, RAIL - SK - .1, .008, -HW + .01, y + .2, z, BLACK);
    const f = t => { const k = clamp(t / .25, 0, 1), q = clamp((t - .2) / .8, 0, 1); leaf.position.set(-.085 * k * k * (3 - 2 * k), 0, -DOOR.w * .97 * q * q * (3 - 2 * q)); }; f.dn = 0; api.leaves.push(f); api.doorPts.push({ z: DOOR.z, group: body, over: a1 - pillar(BELT) }); }

  // салон: тринадцать мест, сиденье у водителя, 2+1 и задний диван на четверых
  const seats = [[-.66, 1.56], [.72, .54], [.25, .54], [.72, -.07], [.25, -.07], [-.72, -.12], [.72, -.66], [.25, -.66], [-.72, -.66], [.72, -1.2], [.25, -1.2], [-.23, -1.2], [-.7, -1.2]], sc = '#35598a', I = P('inner');
  for (const [x, z] of seats) { I.box(.42, .09, .42, x, FL + .39, z, sc); I.box(.42, .5, .08, x, FL + .68, z - .21, sc, -.1); I.box(.27, .15, .07, x, FL + .99, z - .24, '#2b4a75', -.1); I.box(.3, .36, .05, x, FL + .18, z, '#4a4e50'); }
  for (const x of [.48, -.3]) P('rail').cyl(.014, .014, 2.3, x, RAIL + .14, -.2, '#e8b71a', 6, Math.PI / 2); P('rail').cyl(.016, .016, RAIL - FL + .1, XS + .09, (RAIL + FL) / 2 + .05, a0 - .0, '#e8b71a', 6);
  for (const z of [.5, -.7]) P('glow').box(.16, .03, .5, 0, TOP - .05, z, '#ffffff');
  { const m = new T.Matrix4(), r = rng(11), C = CFG.ERAS[spec.era].clothes, Q = [1, 5, 9, 3, 12, 7, 0, 10, 4, 8, 2, 11, 6].map(i => seats[i]), N = Q.length, mk = g => { const x = new T.InstancedMesh(g, M.people, N); x.count = 0; x.frustumCulled = false; body.add(x); return x; }, ib = mk(old.ib.geometry), ih = mk(old.ih.geometry), il = mk(old.il.geometry), K = ['#2b3340', '#3b4a5e', '#4a4038', '#26282b', '#55585c', '#5a4a3a'];
    Q.forEach(([x, z], i) => { m.makeTranslation(x, FL - .02, z); for (const q of [ib, ih, il]) q.setMatrixAt(i, m); il.setColorAt(i, new T.Color(K[(i * 5 + 1) % 6])); ib.setColorAt(i, new T.Color(C[Math.floor(r() * C.length)])); }); api.riders.push({ ib, ih, il, max: N }); for (const q of [old.ib, old.ih, old.il]) q.dispose(); }

  // зеркала снаружи и кабина
  api.mirrorPts = []; for (const q of [1, -1]) { const x = q * (HW + .17), y = 1.43, z = 2.44; P('trim').box(.2, .03, .03, q * (HW + .07), y - .1, z + .03, '#24272a'); P('trim').box(.17, .25, .07, x, y, z + .03, '#1d2022'); api.mirrorPts.push([x / CABK, y, z - .012, .15 / CABK, .22, q]); }
  { const cab = new T.Group(), parts2 = {}, CB = n => parts2[n] || (parts2[n] = new Batch()), vx = p => { p.x /= CABK; return p; }, cap = mkCap((x, y) => vx(shield(x * CABK, y)), 1); cap.o = { glass: [G0, G1], gw: GW / CABK }; cab.scale.x = CABK; body.add(cab);
    const g = Object.assign({}, api.g, { w: 2.44, top: G1 + .06, face: 'gazel', zF: ZF });
    CAB.build({ spec, g, F: cap, M, B: CB, group: cab, api, S: {}, strip, body: dBody, legs: () => dLegs, head: dHead, dash: G0 - .05, dz: 2.72 });
    for (const n in parts2) cab.add(parts2[n].mesh(M[n], true, true)); api.driver.scale.x = api.steerWheel.parent.scale.x = 1 / CABK; api.eye.x *= CABK; api.cab.hw = HW; for (const q of api.cab.glass) q.p.x *= CABK; cab.userData.cabin = true; }
  for (const n in parts) if (!parts[n].empty) { const m = parts[n].mesh(M[n], n === 'trim' || n === 'inner', true); body.add(m); }
  api.exhaust = V(.55, .3, ZR - .1); api.exhaustGroup = body; api.height = TOP + .06; api.minibus = true; api.setDoors(0); delete api._b; api.setBoard('', 'В парк'); api.setBrake(false); return api;
}
BUS.build = (id, liv) => B[id] && B[id].minibus ? build(id, liv) : build0(id, liv);
window.GAZEL = { build, seats: 13 };
})();
