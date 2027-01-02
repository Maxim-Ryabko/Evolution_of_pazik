/* Модульный конструктор автобусов.
   Кузов = борта с настоящими проёмами + крыша + передняя и задняя маски (лофт по профилю),
   дальше навешиваются модули: колёса, фары, решётки, двери, зеркала, табло, блоки крыши, гармошка.
   Оси: +z вперёд, +y вверх, −x правый борт (двери). Ноль — задняя ось на земле. */
(function () {
'use strict';
const T = THREE, { Batch, tex, clamp, lerp, rng, rr, fitText, led } = KIT;
const V = (x, y, z) => new T.Vector3(x, y, z), Z = V(0, 0, 1);

/* ---------- Торцевая маска ---------- */
function makeCap(o, W, top, zEnd, dir) {
  const hw = W / 2, pw = 2.4;
  const prof = y => { const p = o.prof; if (y <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (y <= p[i][0]) return lerp(p[i - 1][1], p[i][1], (y - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return p[p.length - 1][1]; };
  const corner = x => { const a = Math.min(hw, Math.abs(x)); let d = o.bow * (a / hw) ** 2; const c = a - (hw - o.R); if (c > 0) d += o.R - Math.sqrt(Math.max(0, o.R * o.R - c * c)); return d; };
  const roofY = x => top.y + top.crown * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / hw), pw)), 1 / pw);
  const at = (x, y) => {
    let d = prof(Math.min(y, top.y)) + corner(x);
    if (y > top.y) { const s = clamp((y - top.y) / Math.max(.001, roofY(x) - top.y), 0, 1); d += o.dome * (1 - Math.cos(s * Math.PI / 2)); }
    return V(x, y, zEnd - dir * d);
  };
  const normal = (x, y) => { const e = .02; x = clamp(x, -hw + .05, hw - .05); y = Math.min(y, top.y - e); const a = at(x + e, y).sub(at(x - e, y)), b = at(x, y + e).sub(at(x, y - e)); return a.cross(b).multiplyScalar(dir).normalize(); };
  return { o, W, hw, top, zEnd, dir, prof, corner, roofY, at, normal, edge: y => prof(y) + o.R + o.bow, roofZ: x => zEnd - dir * (prof(top.y) + corner(x) + o.dome) };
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
    const L = ym > o.glass[0] && ym < o.glass[1] && Math.abs(xm) < o.gw ? B : A;
    if (cap.dir > 0) L.push(a, b, d, a, d, c); else L.push(a, d, b, a, c, d);
  }
  const mk = idx => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  return { paint: mk(A), glass: mk(B) };
}
/* Накладка по форме маски: бамперы, решётки, панели фар, LED-полосы */
function strip(cap, x0, x1, y0, y1, off = .03, n = 10) {
  const lim = cap.hw - .012; x0 = clamp(x0, -lim, lim); x1 = clamp(x1, -lim, lim);
  // полоса во всю ширину огибает углы теми же точками, что и кузов, и к бортам сходит на нет; у близкого колеса кончается раньше
  const r = cap.o.R, e = cap.hw - r, wide = !cap.open && r > .05 && x0 < -cap.hw + .09 && x1 > cap.hw - .09; let X = null;
  if (wide) { let q = x1; if (cap.stop) while (q > e && Math.abs(cap.zEnd - cap.at(q, y0).z) > cap.stop) q -= .01; X = [-q, q]; for (let k = -2; k <= 2; k++) X.push(e * k / 2); for (let k = 1; k < 6; k++) { const x = e + r * Math.sin(k * Math.PI / 12); if (x < q - .01) X.push(x, -x); } X.sort((u, v) => u - v); n = X.length - 1; }
  const thin = x => { if (!wide || off < .04) return off; const t = clamp((Math.abs(x) - e) / r, 0, 1); return lerp(off, .022, t * t); };
  const m = Math.max(1, Math.round((y1 - y0) / .15)), O = [], I = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const x = X ? X[i] : lerp(x0, x1, i / n), y = lerp(y0, y1, j / m), p = cap.at(x, y), N = cap.normal(x, y); O.push(p.clone().addScaledVector(N, thin(x))); I.push(p.addScaledVector(N, -.03)); }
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

/* ---------- Раскраска ---------- */
const FONT = '"PT Sans Caption","PT Sans",Arial,sans-serif';
const beltLine = (g, at) => g.skirt + (g.belt - g.skirt) * at;
function paintBands(c, W, H, HT, g, L) {
  const Y = y => H - y / HT * H, band = (a, b, col) => { c.fillStyle = col; c.fillRect(0, Y(b), W, Y(a) - Y(b)); };
  band(0, HT, L.roof); band(g.belt - .06, g.top - .07, L.pillars); band(0, g.belt - .06, L.lower);
  return { Y, band };
}
function paintStripes(c, W, g, L, Y) { for (const s of L.stripes) { const y = beltLine(g, s.at); c.fillStyle = s.color; c.fillRect(0, Y(y + s.h / 2), W, Y(y - s.h / 2) - Y(y + s.h / 2)); } }

/* Волна «Московского транспорта»: две белые линии, одна картинка на все автобусы */
let waveM = null; const waveMat = () => { if (!waveM) { const t = tex(512, 128, (c, W) => { c.strokeStyle = '#ffffff'; c.lineCap = 'round'; for (const [lw, dy] of [[14, 0], [6, 30]]) { c.lineWidth = lw; c.beginPath(); for (let x = -8; x <= W + 8; x += 4) c.lineTo(x, 50 + dy + Math.sin(x / W * Math.PI * 8) * 28); c.stroke(); } }); t.wrapS = T.RepeatWrapping; waveM = new T.MeshLambertMaterial({ transparent: true, side: T.DoubleSide, map: t, depthWrite: false }); } return waveM; };
const waveUV = geo => { const p = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) u.setX(i, p.getZ(i) / 1.02); return geo; };
/* Та же волна по скруглению крыши: у автобусов без обтекателя */
function roofWave(g, z0, z1, q) {
  const hw = g.w / 2, pts = [[hw, g.top - .06]]; let l = .06; for (let i = 0, a = [hw, g.top]; l < .3 && i <= 60; i++) { const t = i / 60 * Math.PI / 2, p = [hw * Math.cos(t) ** (1 / 1.2), g.top + g.crown * Math.sin(t) ** (1 / 1.2)]; l += Math.hypot(p[0] - a[0], p[1] - a[1]); pts.push(p); a = p; }
  const n = pts.length, geo = new T.PlaneGeometry(1, 1, 1, n - 1), P = geo.attributes.position, U = geo.attributes.uv; let s = 0;
  const L = pts.map((p, i) => s += i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0);
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { P.setXYZ(i * 2 + k, q * (pts[i][0] + .012), pts[i][1] + .012, k ? z1 : z0); U.setXY(i * 2 + k, (k ? z1 : z0) / 1.02, L[i] / s); }
  geo.computeVertexNormals(); return geo;
}
/* Зимний рисунок: сугроб понизу, снежинки, у «Зимнего леса» ещё ёлки. px, py — пикселей в метре */
function paintSnow(c, W, Y, g, L, px, py, seed) {
  const r = rng(seed), lo = g.skirt, hi = g.belt - .1, n = W / px;
  if (L.trees) for (const [col, mul] of [['#2c5f86', 1.12], [L.trees, .86]]) for (let x = r() * .3; x < n; x += .34 + r() * .5) { const h = (hi - lo) * (.5 + r() * .42) * mul, w = h * .3; for (let i = 0; i < 3; i++) { const y0 = lo + .1 + h * (.08 + i * .26), y1 = y0 + h * .42, q = w * (1 - i * .24); c.fillStyle = col; c.beginPath(); c.moveTo((x - q) * px, Y(y0)); c.lineTo(x * px, Y(y1)); c.lineTo((x + q) * px, Y(y0)); c.fill(); c.fillStyle = '#ffffffd0'; c.beginPath(); c.moveTo((x - q * .36) * px, Y(y1 - h * .15)); c.lineTo(x * px, Y(y1)); c.lineTo((x + q * .36) * px, Y(y1 - h * .15)); c.quadraticCurveTo(x * px, Y(y1 - h * .1), (x - q * .36) * px, Y(y1 - h * .15)); c.fill(); } }
  for (const [y, col, f] of [[.2, L.trees ? '#a9c6de' : '#ffffff70', 2.1], [.13, L.accent, 1.5]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, Y(0)); for (let x = 0; x <= n + .1; x += .1) c.lineTo(x * px, Y(lo + y + .05 * Math.sin(x * f + seed) + .025 * Math.sin(x * f * 2.7))); c.lineTo(W, Y(0)); c.fill(); }
  c.strokeStyle = c.fillStyle = L.accent2; c.lineCap = 'round'; const N = Math.round(n * 2.6);
  for (let i = 0; i < N; i++) { const x = (i + r()) / N * n, y = lo + .3 + r() * (hi - lo - .34), s = L.trees ? .02 : i % 3 ? .03 + r() * .035 : .09 + r() * .06; if (s < .07) { c.beginPath(); c.ellipse(x * px, Y(y), s * .5 * px, s * .5 * py, 0, 0, 7); c.fill(); continue; }
    c.lineWidth = .016 * py; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, X = (d, t) => (x + Math.cos(a + t) * d) * px, Z = (d, t) => Y(y + Math.sin(a + t) * d); c.beginPath(); c.moveTo(x * px, Y(y)); c.lineTo(X(s, 0), Z(s, 0)); c.moveTo(X(s * .55, 0), Z(s * .55, 0)); c.lineTo(X(s * .85, .38), Z(s * .85, .38)); c.moveTo(X(s * .55, 0), Z(s * .55, 0)); c.lineTo(X(s * .85, -.38), Z(s * .85, -.38)); c.stroke(); } }
}
/* Гирлянда: провод с лампочками по бортам и сзади, лобовое стекло свободно. Тёплый отсвет на кузове и на дороге */
let haloTex = null, washTex = null;
const WARM = '#ffc266', softTex = (w, h, f) => tex(w, h, (c, W, H) => { c.clearRect(0, 0, W, H); f(c, W, H); });
function garland(g, S, group, api) {
  haloTex = haloTex || softTex(64, 64, c => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,244,214,1)'); q.addColorStop(.16, 'rgba(255,200,92,.95)'); q.addColorStop(.45, 'rgba(255,160,48,.42)'); q.addColorStop(1, 'rgba(255,150,40,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); });
  washTex = washTex || softTex(8, 64, c => { const q = c.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, 'rgba(255,180,80,0)'); q.addColorStop(.5, 'rgba(255,184,84,1)'); q.addColorStop(1, 'rgba(255,180,80,0)'); c.fillStyle = q; c.fillRect(0, 0, 8, 64); });
  const hw = g.w / 2, R = S.rear, F = S.front, bulbs = [], wire = [], wash = { p: [], u: [], i: [] }, off = .035;
  // нитка висит дугами между крючками; pt(s, y) — точка кузова на длине s
  const run = (len, pt, y, sag) => { if (len < .5) return; const n = Math.max(1, Math.round(len / .86)), K = 7, hs = []; let last = null; for (let i = 0; i <= n * K; i++) { const s = i / (n * K), t = (i % K) / K, p = pt(s * len, y - sag * 4 * t * (1 - t)); if (last) wire.push(last.x, last.y, last.z, p.x, p.y, p.z); last = p; bulbs.push(p); hs.push(s * len); }
    for (let i = 0; i <= n * 2; i++) { const s = i / (n * 2) * len, a = pt(s, y - sag * .5 - .3), b = pt(s, y - sag * .5 + .3), k = wash.p.length / 3; wash.p.push(a.x, a.y, a.z, b.x, b.y, b.z); wash.u.push(0, 0, 0, 1); if (i) wash.i.push(k - 2, k - 1, k, k - 1, k + 1, k); } };
  const up = g.top - .03, low = g.belt - .1, zr = y => S.zR + (R.open ? .1 : R.edge(y) + .02), zf = y => S.zF - (F.open ? .1 : F.edge(y) + .04);
  for (const s of [1, -1]) { const L = (a, b, y, sag) => run(b - a, (d, q) => V(s * (hw + off), q, a + d), y, sag); L(zr(up), zf(up), up, .07);
    let a = zr(low); for (const d of (s < 0 ? S.doors : []).slice().sort((p, q) => p.z - q.z)) { L(a, d.z - d.w / 2 - .08, low, .055); a = d.z + d.w / 2 + .08; } L(a, zf(low), low, .055); }
  if (!R.open) { const e = hw - .05, at = (x, y) => { const p = R.at(x, y); return p.clone().addScaledVector(R.normal(x, y), off); }; for (const [y, sag] of [[up, .07], [low, .055]]) run(e * 2, (d, q) => at(-e + d, q), y, sag); }
  const wm = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(wire, 3)), new T.LineBasicMaterial({ color: '#5a4a30' })); group.add(wm);
  const bm = new T.MeshBasicMaterial({ color: '#c9a565' }), im = new T.InstancedMesh(new T.OctahedronGeometry(.026, 1), bm, bulbs.length), m4 = new T.Matrix4(); bulbs.forEach((p, i) => im.setMatrixAt(i, m4.makeTranslation(p.x, p.y - .012, p.z))); im.frustumCulled = false; group.add(im);
  const add = { transparent: true, depthWrite: false, fog: true }, hm = new T.PointsMaterial(Object.assign({ map: haloTex, size: .3, sizeAttenuation: true }, add)), pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(bulbs.flatMap(p => [p.x, p.y - .012, p.z]), 3)); const halo = new T.Points(pg, hm); halo.frustumCulled = false; halo.renderOrder = 5;
  const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wash.p, 3)); wg.setAttribute('uv', new T.Float32BufferAttribute(wash.u, 2)); wg.setIndex(wash.i); const sm = new T.MeshBasicMaterial(Object.assign({ map: washTex, side: T.DoubleSide }, add)), wa = new T.Mesh(wg, sm); wa.renderOrder = 4;
  const len = S.zF - S.zR, gm = new T.MeshBasicMaterial(Object.assign({ map: haloTex, blending: T.AdditiveBlending }, add)), ground = new T.Mesh(new T.PlaneGeometry(g.w + 4.4, len + 3.4).rotateX(-Math.PI / 2), gm); ground.position.set(0, .05, (S.zR + S.zF) / 2); ground.renderOrder = 1; group.add(halo, wa, ground);
  halo.onBeforeRender = () => { const n = window.CITY && CITY.E ? CITY.E.night > .5 : false, k = .9 + .1 * Math.sin(performance.now() / 800); hm.opacity = (n ? 1 : .8) * k; sm.opacity = (n ? .62 : .34) * k; gm.opacity = n ? .6 * k : 0; };
  api.garlands.push(on => { halo.visible = wa.visible = ground.visible = on; bm.color.set(on ? '#fff0c4' : '#c9a565'); });
}
const aeroTex = (w, h, co, way) => tex(1024, Math.round(1024 * h / w), (c, W, H) => { c.fillStyle = '#ffffff'; c.textBaseline = 'middle'; c.textAlign = 'left'; const F = `bold $px ${FONT}`;
  if (way) { fitText(c, 'Северный вокзал —', 10, H * .28, W - 20, H * .42, F); fitText(c, 'аэропорт Заречный', 10, H * .74, W - 20, H * .42, F); return; }
  const s = EL_ART.starTex({}).image; c.drawImage(s, 0, 0, H, H); const x = H * 1.02, tw = W - x - 12; if (way === 0) return; if (co) fitText(c, 'аэроэкспресс', x, H * .72, tw, H * .24, F); else fitText(c, 'аэроэкспресс', x, H * .7, tw, H * .24, F); });
const mtaLow = g => g.belt - Math.min(.42, (g.belt - g.skirt) * .5);
function sideTexture(g, S, L, side, spec) {
  const HT = g.top, len = S.zF - S.zR;
  return tex(2048, 512, (c, W, H) => {
    const { Y, band } = paintBands(c, W, H, HT, g, L), k = W / len, ky = H / HT;
    const f = z => side > 0 ? (S.zF - z) * k : (z - S.zR) * k;      // side>0 — левый борт
    if (L.pattern === 'wave') for (const [col, dy] of [[L.accent2, .12], [L.accent, 0]]) {
      c.fillStyle = col; c.beginPath(); c.moveTo(f(S.zF), Y(0));
      for (let i = 0; i <= 40; i++) { const z = lerp(S.zF, S.zR, i / 40), t = i / 40; c.lineTo(f(z), Y(g.skirt + (g.belt - g.skirt) * (.3 + .4 * t * t + .1 * Math.sin(t * 7)) + dy)); }
      c.lineTo(f(S.zR), Y(0)); c.fill();
    }
    if (L.pattern === 'swoosh') {
      const q = t => f(S.zR + len * t);
      c.save(); c.globalAlpha = .9; c.fillStyle = L.accent; c.beginPath(); c.moveTo(q(0), Y(0)); c.lineTo(q(0), Y(HT)); c.lineTo(q(.2), Y(HT)); c.bezierCurveTo(q(.3), Y(HT * .5), q(.4), Y(g.skirt + .2), q(.62), Y(0)); c.fill();
      c.strokeStyle = L.accent2; c.lineWidth = .045 * ky; c.beginPath(); c.moveTo(q(.24), Y(HT)); c.bezierCurveTo(q(.34), Y(HT * .5), q(.44), Y(g.skirt + .2), q(.66), Y(0)); c.stroke(); c.restore();
    }
    if (L.pattern === 'rzd') { // серый борт, тёмный низ, красный нос и красные простенки у дверей
      const box = (a, b, y0, y1, col) => { c.fillStyle = col; c.fillRect(Math.min(f(a), f(b)), Y(y1), Math.abs(b - a) * k, (y1 - y0) * ky); };
      box(S.zR, S.zF, 0, g.skirt + .16, L.accent2); box(S.zR, S.zF, g.skirt + .16, g.skirt + .2, L.accent);
      if (!S.front.open) { c.fillStyle = L.accent; c.beginPath(); c.moveTo(f(S.zF), Y(0)); c.lineTo(f(S.zF), Y(HT)); c.lineTo(f(S.zF - 2.7), Y(HT)); c.lineTo(f(S.zF - 1.9), Y(0)); c.fill(); }
      else { c.fillStyle = L.accent; c.beginPath(); c.moveTo(f(S.zR), Y(0)); c.lineTo(f(S.zR), Y(HT)); c.lineTo(f(S.zR + 1.1), Y(HT)); c.lineTo(f(S.zR + .5), Y(0)); c.fill(); }
    }
    if (L.pattern === 'mta') { c.fillStyle = L.accent2; c.fillRect(0, Y(mtaLow(g)), W, H); c.fillStyle = L.accent; c.fillRect(0, Y(g.belt - .13), W, .075 * ky); } // Подмосковье: белый борт, тонкая жёлтая полоса, тёмный низ
    if (L.pattern === 'pixels') { const r = rng(7), q = .16; for (let z = S.zR; z < S.zF; z += q) for (let y = g.skirt; y < g.belt - .1; y += q) { const t = (z - S.zR) / len; if (r() < Math.pow(1 - t, 2.4) * .95) { c.fillStyle = r() < .6 ? L.accent : L.accent2; c.fillRect(Math.min(f(z), f(z + q)), Y(y + q), q * k + 1, q * ky + 1); } } }
    if (L.pattern === 'snow') paintSnow(c, W, Y, g, L, k, ky, side > 0 ? 5 : 9);
    paintStripes(c, W, g, L, Y);
    const ribbon = g.win.style === 'ribbon';
    if (ribbon) { c.fillStyle = '#14181b'; const p = f(S.zF), q = f(g.blank !== undefined && !S.upper ? g.blank - .05 : S.zR + S.edgeR(2)), a = Math.min(p, q), b = Math.max(p, q); rr(c, a, Y(g.winTop + .07), b - a, Y(g.belt - .05) - Y(g.winTop + .07), .08 * ky); c.fill(); }
    // швы панелей и молдинги
    c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 2;
    if (!S.upper) for (let z = S.zR + 1.1; z < S.zF - .5; z += 1.35) { c.beginPath(); c.moveTo(f(z), Y(g.belt - .08)); c.lineTo(f(z), Y(0)); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(0, Y(g.belt - .08), W, 3); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, Y(g.belt - .08) + 3, W, 3);
    if (g.deck && !S.upper) { // решётки моторного отсека
      for (const [a, b, lo, hi] of [[S.zR + .35, S.zR + 1.15, .95, 1.8], [S.zR + 1.75, S.zR + 2.75, 1.3, 1.8]].slice(0, side < 0 && g.holds ? 1 : 2)) { c.fillStyle = '#3a4044'; c.fillRect(Math.min(f(a), f(b)), Y(hi), (b - a) * k, (hi - lo) * ky); c.fillStyle = '#e3e6e8'; for (let y = lo + .03; y < hi; y += .085) c.fillRect(Math.min(f(a), f(b)), Y(y + .05), (b - a) * k, .05 * ky); }
      if (side > 0 || !g.holds) { c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2; rr(c, Math.min(f(S.zR + 1.22), f(S.zR + 1.68)), Y(1.85), .46 * k, 1.45 * ky, 6); c.stroke(); } }
    if (S.upper) { // полоса с названием между этажами
      const a = S.zR + .25, b = S.zF - 4.2, x = Math.min(f(a), f(b)), w = (b - a) * k; c.fillStyle = L.accent || L.pillars; c.beginPath(); c.moveTo(x + (side > 0 ? -.5 * k : 0), Y(2.25)); c.lineTo(x, Y(2.46)); c.lineTo(x + w, Y(2.46)); c.lineTo(x + w + (side > 0 ? 0 : .5 * k), Y(2.25)); c.fill();
      c.save(); c.translate(f((a + b) / 2 + 1), Y(2.35)); c.scale(k / ky, 1); c.fillStyle = L.lower; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, 'MEGALINER', 0, 0, 2.2 * ky, .2 * ky, `italic bold $px ${FONT}`); c.restore(); return; }
    if (!g.deck) { c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, Y(g.top - .07), W, 4); }
    c.strokeStyle = 'rgba(0,0,0,.28)'; rr(c, f(S.zR + 1.5) - 40, Y(g.skirt + .5), 80, .32 * ky, 6); c.stroke();
    if (side > 0 && !S.front.open) { const z = S.zF - S.front.edge(1) - .62; c.lineWidth = 3; rr(c, f(z) - .36 * k, Y(g.belt - .02), .72 * k, (g.belt - g.floor + .1) * ky, 8); c.stroke(); c.fillStyle = '#222'; c.fillRect(f(z) - .3 * k, Y(g.belt - .2), .14 * k, .04 * ky); }
    // тёмная резинка вокруг старых окон
    if (!ribbon) { c.strokeStyle = '#25282a'; c.lineWidth = .07 * ky; for (const w of S.wins[side > 0 ? 0 : 1]) { rr(c, Math.min(f(w.z0), f(w.z1)), Y(w.y1), (w.z1 - w.z0) * k, (w.y1 - w.y0) * ky, w.r * k); c.stroke(); } }
    const gr = c.createLinearGradient(0, Y(g.skirt + .35), 0, Y(g.skirt)); gr.addColorStop(0, 'rgba(40,34,26,0)'); gr.addColorStop(1, 'rgba(40,34,26,.3)'); c.fillStyle = gr; c.fillRect(0, Y(g.skirt + .35), W, H);
    // надписи
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const label = (s, z, y, h, col, maxM, bg) => { c.save(); c.translate(f(z), Y(y)); c.scale(k / ky, 1); if (bg) { c.font = `bold ${h * ky}px ${FONT}`; const w = Math.min(maxM * ky, c.measureText(s).width) + .2 * ky; c.fillStyle = bg; rr(c, -w / 2, -h * .68 * ky, w, h * 1.36 * ky, .06 * ky); c.fill(); } c.fillStyle = col; fitText(c, s, 0, 0, maxM * ky, h * ky, `bold $px ${FONT}`); c.restore(); };
    const seg = S.textZ[side > 0 ? 0 : 1], mid = (seg[0] + seg[1]) / 2, segW = seg[1] - seg[0] - .3;
    if (g.cash) { band(g.belt - .06, g.top - .07, L.pillars); label('ИНКАССАЦИЯ', S.zR + 2.6, 1.62, .42, '#f2c31a', 3.4); label('банк «Северный»', S.zR + 2.6, 1.08, .2, '#1c2422', 2.6); c.fillStyle = '#10201a'; for (const z of [1.1, 2.6, 4.1]) { const x = f(S.zR + z); c.fillRect(x - .2 * k, Y(2.12), .4 * k, .14 * ky); } }
    else if (g.cargo) { band(g.belt - .06, g.top - .07, L.pillars); label('ПОЧТА СТРАНЫ', S.zR + 2.4, 1.98, .5, '#ffffff', 3.7); label('Посылки и письма', S.zR + 2.4, 1.26, .2, '#1c4f9c', 3.2); }
    else if (g.school) { label('ДЕТИ', mid, g.belt - .32, .34, '#1b1c1d', 1.6); label('школьный автобус', S.zR + 1.15, g.belt - .24, .14, '#1b1c1d', 1.3); }
    else if (g.big) ; else if (L.pattern === 'rzd') EL_ART.rzdLogo(c, f(mid), Y(g.belt - .39), .56 * ky, k / ky, L.accent); else if (spec.badge) label(spec.badge, mid, g.belt - .42, .3, '#ffffff', Math.min(3.1, segW), '#0e6fb0');
    else if (L.text) label(L.text, mid, g.belt - (L.pattern === 'mta' ? .3 : L.textH ? .06 + L.textH / 2 : .5), L.textH || (L.pattern === 'mta' ? .15 : .2), L.textColor, Math.min(2.6, segW));
  });
}
function endTexture(g, cap, L, spec, front) {
  const HT = g.top + g.crown;
  return tex(1024, 1024, (c, W, H) => {
    const { Y } = paintBands(c, W, H, HT, g, L), kx = W / g.w, ky = H / HT, X = x => W / 2 + (front ? 1 : -1) * x * kx;
    if (L.pattern === 'wave') { c.fillStyle = L.accent; const y = beltLine(g, front ? .3 : .7); c.fillRect(0, Y(y), W, H); c.fillStyle = L.accent2; c.fillRect(0, Y(y + .12), W, .12 * ky); }
    if (L.pattern === 'rzd') { c.fillStyle = L.accent; c.fillRect(0, 0, W, H); c.fillStyle = L.accent2; c.fillRect(0, Y(g.skirt + .16), W, H); }
    if (L.pattern === 'mta') { c.fillStyle = L.accent2; c.fillRect(0, Y(front ? g.skirt + .24 : mtaLow(g)), W, H); if (!front) { c.fillStyle = L.accent; c.fillRect(0, Y(g.belt - .13), W, .075 * ky); } }
    if (L.pattern === 'swoosh' && !front) { c.fillStyle = L.accent; c.fillRect(0, 0, W, H); }
    if (L.pattern === 'pixels' && !front) { const r = rng(3); for (let x = 0; x < W; x += 64) for (let y = Y(g.belt - .1); y < H; y += 52) if (r() < .85) { c.fillStyle = r() < .6 ? L.accent : L.accent2; c.fillRect(x, y, 65, 53); } }
    if (L.pattern === 'snow') paintSnow(c, W, Y, g, L, kx, ky, front ? 3 : 4);
    paintStripes(c, W, g, L, Y);
    const [a, b] = cap.o.glass, gw = cap.o.gw, black = '#14181b';
    const mask = FACES[g.face].mask; if (front && mask) { c.fillStyle = black; mask(c, X, Y, g, kx, ky); }
    if (!front && g.win.style === 'ribbon') { c.fillStyle = black; c.fillRect(0, Y(b + .08), W, Y(a - .06) - Y(b + .08)); }
    c.fillStyle = '#1c1f21'; c.fillRect(W / 2 - gw * kx - 10, Y(b) - 10, gw * 2 * kx + 20, Y(a) - Y(b) + 20);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const label = (s, y, h, col, mw, bg) => { c.save(); c.translate(W / 2, Y(y)); c.scale(kx / ky, 1); if (bg) { c.fillStyle = bg; c.fillRect(-mw / 2 * ky, -h * .65 * ky, mw * ky, h * 1.3 * ky); } c.fillStyle = col; fitText(c, s, 0, 0, mw * ky * .94, h * ky, `bold $px ${FONT}`); c.restore(); };
    if (!front) { c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 4; rr(c, W / 2 - .7 * kx, Y(g.skirt + .85), 1.4 * kx, .55 * ky, 14); c.stroke(); c.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 5; i++) c.fillRect(W / 2 - .5 * kx, Y(g.skirt + .75 - i * .08), kx, 7); }
    if (g.school) label('ДЕТИ', front ? 1.33 : 1.36, .24, '#1b1c1d', 1.0);
    if (g.cash) label('ИНКАССАЦИЯ', front ? 1.34 : 1.42, .16, '#f2c31a', 1.4); else if (g.cargo) label('ПОЧТА СТРАНЫ', front ? 1.34 : 1.42, .16, '#1c4f9c', 1.6);
    if (L.pattern === 'rzd' && !front) EL_ART.rzdLogo(c, W / 2, Y(1.36), .46 * ky, kx / ky, '#ffffff'); else if (spec.badge && !front) label(spec.badge, 1.38, .2, '#ffffff', 1.32, '#0e6fb0');
    if (L.pattern === 'mta' && !front && !spec.badge) label(L.text, g.belt + .1, .14, '#ffffff', 1.3);
    const gr = c.createLinearGradient(0, Y(g.skirt + .3), 0, Y(g.skirt)); gr.addColorStop(0, 'rgba(40,34,26,0)'); gr.addColorStop(1, 'rgba(40,34,26,.28)'); c.fillStyle = gr; c.fillRect(0, Y(g.skirt + .3), W, H);
  });
}

/* ---------- Лица: у каждой модели свой набор фар, решёток и бамперов ----------
   a.s(материал, цвет, x0, x1, y0, y1, вынос) — накладка; a.p — такая же пара слева и справа;
   a.sym — пара многоугольников; a.round — круглая фара; a.oval — овальная.             */
const CHROME = '#c9ced1', BLACK = '#17191b', AMBER = '#ff8a1c';
const FACES = {
  paz672: { draw(a, g) { const s = g.skirt;
    a.s('trim', a.bumper, -1.2, 1.2, s - .02, s + .15, .11);
    a.s('trim', '#3a3530', -.5, .5, s + .28, s + .74, .015); for (let i = 0; i < 5; i++) a.s('chrome', CHROME, -.55 + i * .015, .55 - i * .015, s + .3 + i * .092, s + .345 + i * .092, .04);
    a.round(.8, s + .52, .135, true); a.turn(.8, s + .78, .055); a.s('trim', '#b22a24', -.13, .13, s + .83, s + .9, .035);
    a.s('trim', CHROME, -1.2, 1.2, g.belt - .1, g.belt - .06, .02, 14); } },
  paz3205: { draw(a, g) { const s = g.skirt, v = g.variant;
    a.s('trim', v === 'awd' ? '#26282a' : a.bumper, -1.24, 1.24, s - .04, s + .2, .1);
    const body = v === 'restyle', py0 = s + .33, py1 = s + .68;
    if (body) { a.s('trim', a.lower, -1.06, 1.06, py0 - .03, py1 + .03, .035); a.s('trim', BLACK, -.52, .52, py0 + .03, py1 - .03, .05); for (let i = 0; i < 3; i++) a.s('trim', a.lower, -.5, .5, py0 + .08 + i * .085, py0 + .11 + i * .085, .065); a.round(.74, s + .08, .06, false, .12); }
    else { a.s('trim', BLACK, -1.06, 1.06, py0, py1, .035); for (let i = 0; i < 4; i++) a.s('trim', '#4a4e51', -.55, .55, py0 + .05 + i * .075, py0 + .075 + i * .075, .055); }
    a.round(.79, (py0 + py1) / 2, .125, !body); a.p('turn', AMBER, .93, 1.06, py0 + .04, py1 - .04, .05);
    a.s('trim', '#8f2a22', -.09, .09, py1 - .1, py1 - .02, .075);
    if (v === 'city' || v === 'long') a.p('trim', '#d9d6c9', .3, .7, s + .02, s + .14, .125);
    if (v === 'awd') { const z = g.zF + .2, b = a.batch('trim'); for (const x of [-.55, .55]) b.cyl(.03, .03, .85, x, s + .42, z, '#1d1f20'); for (const y of [.25, .55, .84]) b.cyl(.03, .03, 1.5, 0, s + y, z, '#1d1f20', 8, 0, 0, Math.PI / 2); for (const x of [-.55, .55]) b.box(.05, .06, .3, x, s + .1, z - .12, '#1d1f20'); a.s('trim', '#d9d5c2', -.3, .3, g.belt - .22, g.belt - .12, .02); }
  } },
  aurora: { draw(a, g) { const s = g.skirt;
    a.s('trim', a.bumper, -1.24, 1.24, s - .03, s + .24, .07); a.s('trim', BLACK, -.42, .42, s + .04, s + .16, .09);
    a.oval(.84, s + .44, .19, .1); a.turn(1.08, s + .44, .05); a.s('trim', BLACK, -.45, .45, s + .4, s + .5, .02); a.s('chrome', CHROME, -.45, .45, s + .44, s + .46, .035); a.round(.66, s + .1, .06, false, .08); } },
  paz3204: { mask(c, X, Y, g, kx, ky) { rr(c, X(-1.22), Y(g.top - .02), 2.44 * kx, (g.top - g.front.glass[0] + .08) * ky, 30); c.fill(); }, draw(a, g) { const s = g.skirt, L = g.variant === 'long';
    a.s('trim', a.bumper, -1.22, 1.22, s - .03, s + .2, .06); a.s('trim', BLACK, -.55, .55, s, s + .17, .085);
    a.p('trim', BLACK, .55, 1.12, s + .3, s + .58, .015); a.round(.98, s + .44, .105, false); a.round(.72, s + .44, .09, false); a.p('turn', AMBER, 1.1, 1.18, s + .32, s + .56, .03);
    a.s('trim', BLACK, -.42, .42, s + .42, s + .54, .02); a.s('chrome', CHROME, -.42, .42, s + .47, s + .49, .035); if (L) { a.s('chrome', CHROME, -.42, .42, s + .57, s + .59, .03); a.p('lamp', '#ffffff', .7, .92, s + .06, s + .13, .08); } } },
  vector: { mask(c, X, Y, g, kx, ky) { const s = g.skirt, a = g.front.glass[1] + .1; c.beginPath(); c.moveTo(X(-1.13), Y(a - .12)); c.quadraticCurveTo(X(-1.13), Y(a), X(-1), Y(a)); c.lineTo(X(1), Y(a)); c.quadraticCurveTo(X(1.13), Y(a), X(1.13), Y(a - .12)); c.lineTo(X(1.2), Y(s + .96)); c.quadraticCurveTo(X(.9), Y(s + .74), X(0), Y(s + .74)); c.quadraticCurveTo(X(-.9), Y(s + .74), X(-1.2), Y(s + .96)); c.fill(); }, draw(a, g) { const s = g.skirt;
    a.s('trim', a.lower, -1.2, 1.2, s - .04, s + .1, .05);
    a.poly('trim', BLACK, [[-.8, s + .7], [-.68, s + .46], [.68, s + .46], [.8, s + .7]], .02); for (const k of [0, 1, 2]) a.s('trim', '#4a4f53', -.7 - k * .03, .7 + k * .03, s + .505 + k * .065, s + .525 + k * .065, .04); a.s('chrome', CHROME, -.8, .8, s + .705, s + .73, .035); a.disc('chrome', CHROME, 0, s + .59, .08, .09, .05, .04);
    a.sym('trim', BLACK, [[.68, s + .47], [.94, s + .5], [1.2, s + .7], [1.21, s + .94], [.98, s + .8], [.8, s + .7]], .02); a.sym('chrome', '#dfe5e8', [[.76, s + .52], [.92, s + .54], [1.15, s + .72], [1.16, s + .87], [.98, s + .75], [.84, s + .67]], .035); a.round(.89, s + .62, .062, false, .06); a.round(1.04, s + .71, .055, false, .06); a.sym('turn', AMBER, [[1.13, s + .74], [1.18, s + .77], [1.19, s + .88], [1.14, s + .85]], .055);
    a.s('trim', BLACK, -.56, .56, s + .15, s + .35, .02); for (const k of [0, 1, 2]) a.s('trim', '#3c4144', -.54, .54, s + .19 + k * .05, s + .2 + k * .05, .035);
    a.sym('trim', BLACK, [[.86, s + .14], [1.08, s + .14], [1.13, s + .42], [.82, s + .36]], .02); a.round(.98, s + .25, .06, false, .05); } },
  citymax: { mask(c, X, Y, g, kx, ky) { c.fillRect(0, Y(g.top + .02), 2.5 * kx, (g.top + .02 - g.skirt - .36) * ky); }, draw(a, g) { const s = g.skirt;
    a.s('trim', a.bumper, -1.22, 1.22, s - .02, s + .3, .05); a.s('trim', BLACK, -.7, .7, s + .03, s + .14, .07);
    a.s('drl', '#ffffff', -1.22, 1.22, s + .6, s + .635, .035, 20); a.p('drl', '#ffffff', 1.13, 1.2, s + .36, s + .6, .035);
    for (const x of [.72, .88, 1.04]) a.p('lamp', '#ffffff', x - .055, x + .055, s + .44, s + .54, .03); a.p('turn', AMBER, .66, 1.1, s + .385, s + .405, .035);
    a.sym('drl', '#ffffff', [[.01, s + .5], [.01, s + .465], [.12, s + .535], [.12, s + .57]], .03); } },
  liaz677: { draw(a, g) { const s = g.skirt;
    a.s('trim', a.bumper, -1.24, 1.24, s - .02, s + .16, .1);
    a.s('trim', '#2d2f30', -.42, .42, s + .26, s + .6, .015); for (let i = 0; i < 7; i++) a.s('chrome', CHROME, -.4 + i * .125, -.37 + i * .125, s + .27, s + .59, .035, 2); a.s('chrome', CHROME, -.44, .44, s + .42, s + .445, .04);
    a.round(.86, s + .46, .13, true); a.round(.58, s + .46, .1, true); a.turn(1.05, s + .74, .06);
    a.s('chrome', CHROME, -1.22, 1.22, s + .69, s + .72, .025, 14); a.s('trim', '#b22a24', -.16, .16, s + .76, s + .84, .02); } },
  liaz158: { draw(a, g) { const s = g.skirt;
    a.s('trim', a.bumper, -1.2, 1.2, s - .04, s + .13, .12);
    a.s('trim', '#2d2f30', -.5, .5, s + .22, s + .62, .015); for (let i = 0; i < 6; i++) a.s('chrome', CHROME, -.52 + i * .02, .52 - i * .02, s + .24 + i * .066, s + .272 + i * .066, .04);
    a.round(.82, s + .44, .14, true); a.turn(.82, s + .72, .055); a.round(.62, s + .2, .07, true, .06);
    a.s('chrome', CHROME, -1.1, 1.1, s + .8, s + .825, .025, 14); a.s('trim', '#b22a24', -.12, .12, s + .7, s + .78, .035); } },
  liaz5292n: { mask(c, X, Y, g, kx, ky) { const s = g.skirt; c.beginPath(); c.moveTo(X(-1.25), Y(g.top)); c.lineTo(X(1.25), Y(g.top)); c.lineTo(X(1.25), Y(s + .5)); c.lineTo(X(.55), Y(s + .34)); c.lineTo(X(-.55), Y(s + .34)); c.lineTo(X(-1.25), Y(s + .5)); c.fill(); }, draw(a, g) { const s = g.skirt;
    a.s('trim', a.bumper, -1.2, 1.2, s - .02, s + .16, .045); a.s('trim', BLACK, -.6, .6, s + .05, s + .15, .07);
    a.sym('drl', '#ffffff', [[.62, s + .4], [.64, s + .37], [1.18, s + .6], [1.18, s + .64]], .03); a.p('lamp', '#ffffff', .84, .94, s + .53, s + .62, .035); a.p('lamp', '#ffffff', .99, 1.09, s + .59, s + .68, .035); a.p('turn', AMBER, 1.1, 1.17, s + .68, s + .78, .03);
    a.s('chrome', CHROME, -.3, .3, s + .44, s + .47, .03); a.s('chrome', CHROME, -.03, .03, s + .4, s + .54, .035, 2); } },
  nefaz5299: { draw(a, g) { const s = g.skirt;
    a.s('trim', a.bumper, -1.24, 1.24, s - .03, s + .26, .1); a.round(.8, s + .12, .07, false, .12);
    a.s('trim', BLACK, -1.18, 1.18, s + .4, s + .68, .03); for (let i = 0; i < 3; i++) a.s('trim', '#5b6063', -.52, .52, s + .45 + i * .075, s + .475 + i * .075, .05);
    a.round(.96, s + .54, .105, true); a.round(.72, s + .54, .095, true); a.p('turn', AMBER, 1.09, 1.17, s + .44, s + .64, .05);
    a.text('НефАЗ', -.36, .36, s + .74, s + .88, '#1c4a8c', a.lower, .02); } },
  kamaz5299n: { mask(c, X, Y, g, kx, ky) { c.fillRect(0, Y(g.top), 2.5 * kx, (g.top - g.front.glass[0] + .06) * ky); }, draw(a, g) { const s = g.skirt;
    a.s('trim', a.bumper, -1.2, 1.2, s - .02, s + .2, .045); a.s('trim', BLACK, -.8, .8, s + .03, s + .13, .06);
    a.sym('trim', '#101417', [[.62, s + .34], [1.17, s + .44], [1.17, s + .7], [.8, s + .6]], .015); a.sym('drl', '#ffffff', [[.8, s + .565], [1.17, s + .665], [1.17, s + .7], [.8, s + .6]], .035);
    a.p('lamp', '#ffffff', .86, .97, s + .46, s + .55, .055); a.p('lamp', '#ffffff', 1.01, 1.11, s + .49, s + .58, .055); a.p('turn', AMBER, .84, 1.12, s + .42, s + .44, .03);
    a.text('КАМАЗ', -.4, .4, s + .42, s + .57, '#eef1f2', a.lower === '#f1f3f4' ? '#1c4a8c' : a.lower, .02); } },
  ikarus: { draw(a, g) { const s = g.skirt;
    a.s('trim', '#2b2d2f', -1.25, 1.25, s - .02, s + .2, .1);
    a.p('trim', '#202224', .6, 1.13, s + .3, s + .6, .02); a.round(.98, s + .45, .11, true); a.round(.73, s + .45, .1, true);
    for (let i = 0; i < 4; i++) a.s('trim', '#3a3d3f', -.5, .5, s + .32 + i * .07, s + .35 + i * .07, .025);
    a.p('turn', AMBER, 1.08, 1.2, s + .66, s + .74, .03); a.s('chrome', CHROME, -.34, .34, s + .72, s + .79, .03);
    a.p('trim', '#2b2d2f', .5, .7, s + .02, s + .16, .15); } },
  ikarus250: { draw(a, g) { const s = g.skirt;
    a.s('trim', '#2b2d2f', -1.25, 1.25, s - .02, s + .22, .1); a.s('chrome', CHROME, -1.24, 1.24, s + .22, s + .245, .1, 14);
    a.s('trim', '#1d1f21', -1.16, 1.16, s + .36, s + .68, .02); for (let i = 0; i < 4; i++) a.s('chrome', '#8d9599', -.5, .5, s + .4 + i * .07, s + .42 + i * .07, .035);
    a.round(.99, s + .52, .115, true); a.round(.73, s + .52, .105, true); a.p('turn', AMBER, 1.08, 1.2, s + .74, s + .82, .03);
    a.text('IKARUS', -.36, .36, s + .76, s + .9, '#1b1d1f', '#e9e6da', .025); for (const x of [.55, .8]) a.round(x, s + .1, .06, false, .13); } },
  laz699: { draw(a, g) { const s = g.skirt;
    a.s('trim', a.bumper, -1.22, 1.22, s - .02, s + .15, .11);
    a.round(.94, s + .46, .12, true); a.round(.67, s + .46, .11, true); a.turn(1.06, s + .74, .05);
    a.s('chrome', CHROME, -1.18, 1.18, s + .27, s + .295, .03, 14); a.s('chrome', CHROME, -.5, .5, s + .44, s + .465, .03); a.s('chrome', CHROME, -.5, .5, s + .54, s + .565, .03);
    a.text('ЛАЗ', -.24, .24, s + .66, s + .84, '#b5261f', '#f3ead2', .025); } },
  liaz5256: { draw(a, g) { const s = g.skirt;
    a.s('trim', a.bumper, -1.24, 1.24, s - .03, s + .24, .09);
    a.s('trim', BLACK, -1.16, 1.16, s + .36, s + .62, .03); for (let i = 0; i < 3; i++) a.s('trim', '#565b5e', -.5, .5, s + .41 + i * .07, s + .43 + i * .07, .05);
    a.p('lamp', '#ffffff', .66, .98, s + .4, s + .58, .055); a.p('chrome', CHROME, .64, 1.0, s + .385, s + .4, .06); a.p('turn', AMBER, 1.0, 1.13, s + .4, s + .58, .05);
    a.s('trim', '#e6e6e0', -.2, .2, s + .7, s + .78, .02); a.p('lamp', '#ffffff', .7, .88, s + .06, s + .14, .11); } },
  liaz5292: { mask(c, X, Y, g, kx, ky) { const s = g.skirt; c.fillRect(0, Y(g.top), 2.5 * kx, (g.top - g.front.glass[0] + .04) * ky); c.beginPath(); c.moveTo(X(-1.25), Y(s + .8)); c.lineTo(X(1.25), Y(s + .8)); c.lineTo(X(1.0), Y(s + .3)); c.quadraticCurveTo(X(0), Y(s + .16), X(-1.0), Y(s + .3)); c.fill(); }, draw(a, g) { const s = g.skirt;
    a.s('trim', a.bumper, -1.2, 1.2, s - .02, s + .18, .04);
    for (const [x, y, r] of [[1.0, .62, .085], [.86, .47, .085], [.7, .34, .07]]) a.round(x, s + y, r, false); a.p('drl', '#ffffff', .74, 1.1, s + .735, s + .755, .02); a.p('turn', AMBER, 1.1, 1.16, s + .48, s + .7, .02);
    a.s('chrome', CHROME, -.17, .17, s + .53, s + .56, .03); a.s('chrome', CHROME, -.03, .03, s + .47, s + .62, .03, 2); } },
  kamaz5299: { draw(a, g) { const s = g.skirt;
    a.s('trim', '#26282a', -1.25, 1.25, s - .03, s + .3, .12); a.round(.86, s + .13, .085, false, .14); a.s('trim', '#4b4f52', -.55, .55, s + .06, s + .2, .14);
    a.s('trim', '#101213', -.66, .66, s + .38, s + .86, .03); for (let i = 0; i < 4; i++) a.s('chrome', '#dfe3e5', -.64, .64, s + .41 + i * .115, s + .47 + i * .115, .085);
    a.sym('trim', '#101213', [[.68, s + .4], [1.18, s + .5], [1.18, s + .8], [.68, s + .74]], .03); a.sym('lamp', '#ffffff', [[.73, s + .45], [1.02, s + .51], [1.02, s + .74], [.73, s + .7]], .06); a.sym('turn', AMBER, [[1.04, s + .52], [1.15, s + .54], [1.15, s + .77], [1.04, s + .75]], .055);
    a.text('КАМАЗ', -.45, .45, s + .89, s + 1.05, '#eef1f2', a.lower === '#f1f3f4' ? '#1c4a8c' : a.lower, .02); a.s('trim', '#1b1d1f', -1.15, 1.15, g.winTop, g.winTop + .07, .2); } },
  /* четыре новых: сверено с фотографиями настоящих машин */
  kamaz52222: { mask(c, X, Y, g, kx, ky) { const s = g.skirt; c.fillRect(X(1.25) < X(-1.25) ? X(1.25) : X(-1.25), Y(g.top + g.crown), 2.5 * kx, (g.crown + .06) * ky); c.fillRect(0, Y(g.top), 2.5 * kx, (g.top - g.front.glass[0] + .04) * ky); c.beginPath(); c.moveTo(X(-1.2), Y(s + .92)); c.lineTo(X(1.2), Y(s + .92)); c.lineTo(X(1.14), Y(s + .66)); c.quadraticCurveTo(X(.95), Y(s + .42), X(.6), Y(s + .4)); c.lineTo(X(-.6), Y(s + .4)); c.quadraticCurveTo(X(-.95), Y(s + .42), X(-1.14), Y(s + .66)); c.fill(); }, draw(a, g) { const s = g.skirt;
    a.sym('drl', '#ffffff', [[.62, s + .395], [.84, s + .42], [1.0, s + .5], [1.17, s + .72], [1.13, s + .72], [.97, s + .53], [.83, s + .45], [.62, s + .42]], .035); a.sym('lamp', '#ffffff', [[.86, s + .7], [1.13, s + .74], [1.14, s + .8], [.86, s + .78]], .035); a.p('turn', AMBER, .9, 1.1, s + .665, s + .69, .035);
    a.p('chrome', CHROME, .92, 1.1, s + .14, s + .2, .03); a.p('lamp', '#ffffff', .95, 1.07, s + .15, s + .19, .045); a.s('trim', '#12304a', -1.2, 1.2, s - .02, s + .05, .03); a.disc('drl', '#ffffff', 0, s + .66, .075, .085, .03, .03); for (const x of [.3, .44, .58, .72]) { const n = x; a.s('trim', '#3aa0ea', n - .055, n + .055, s + .6, s + .71, .03, 3); } } },
  kamaz6290: { mask(c, X, Y, g, kx, ky) { const s = g.skirt; c.fillRect(0, Y(g.top + g.crown), 2.5 * kx, (g.top + g.crown - g.front.glass[0] + .05) * ky); c.beginPath(); c.moveTo(X(-1.22), Y(s + .94)); c.lineTo(X(1.22), Y(s + .94)); c.lineTo(X(.98), Y(s + .26)); c.lineTo(X(-.98), Y(s + .26)); c.fill(); }, draw(a, g) { const s = g.skirt;
    for (const [x, y] of [[1.06, .74], [1.0, .56], [.94, .38]]) a.round(x, s + y, .06, false); a.sym('drl', '#ffffff', [[.76, s + .3], [.81, s + .3], [.97, s + .84], [.92, s + .84]], .035); a.p('turn', AMBER, 1.13, 1.17, s + .66, s + .84, .03);
    a.disc('drl', '#ffffff', 0, s + .6, .075, .085, .03, .03); for (const x of [.32, .45, .58, .71]) a.s('trim', '#5b7fe0', x - .05, x + .05, s + .7, s + .8, .03, 3); a.s('trim', '#26345f', -1.2, 1.2, s - .02, s + .05, .03); } },
  golazcruise: { mask(c, X, Y, g, kx, ky) { const s = g.skirt, a = g.front.glass[1] + .08; c.beginPath(); c.moveTo(X(-1.14), Y(a)); c.lineTo(X(1.14), Y(a)); c.lineTo(X(1.2), Y(g.front.glass[0])); c.lineTo(X(.8), Y(s + .5)); c.quadraticCurveTo(X(0), Y(s + .4), X(-.8), Y(s + .5)); c.lineTo(X(-1.2), Y(g.front.glass[0])); c.fill(); }, draw(a, g) { const s = g.skirt;
    a.s('trim', a.lower, -1.22, 1.22, s - .03, s + .3, .06); a.s('trim', '#8d9599', -.95, .95, s + .06, s + .09, .075);
    a.sym('trim', '#b9c1c5', [[.82, s + .46], [1.14, s + .5], [1.21, s + .98], [1.08, s + 1.02], [.9, s + .74]], .02); for (const [x, y, r] of [[1.0, .6, .1], [1.08, .82, .09]]) a.round(x, s + y, r, true, .04); a.disc('turn', AMBER, 1.02, s + .38, .055, .055, .04, .04); a.disc('turn', AMBER, 1.02, s + .16, .05, .05, .08, .04);
    a.disc('chrome', CHROME, 0, s + .62, .09, .09, .03, .03); a.text('КРУИЗ', -.24, .24, s + .78, s + .9, '#dfe4e6', BLACK, .02); } },
  aerocoach: { mask(c, X, Y, g, kx, ky) { const s = g.skirt, G0 = g.front.glass[0], a = g.front.glass[1] + .1; c.beginPath(); c.moveTo(X(-1.22), Y(a)); c.lineTo(X(1.22), Y(a)); c.lineTo(X(1.22), Y(G0 - .05)); c.lineTo(X(.7), Y(s + .62)); c.lineTo(X(-.7), Y(s + .62)); c.lineTo(X(-1.22), Y(G0 - .05)); c.fill(); }, draw(a, g) { const s = g.skirt;
    a.s('trim', a.lower, -1.22, 1.22, s - .03, s + .3, .06); a.s('trim', BLACK, -.7, .7, s + .06, s + .2, .075); a.sym('trim', '#1a1f23', [[.72, s + .44], [1.2, s + .5], [1.22, s + .92], [.95, s + .84]], .02);
    a.round(.92, s + .6, .08, false, .035); a.round(1.09, s + .64, .08, false, .035); a.sym('drl', '#ffffff', [[.95, s + .8], [1.21, s + .88], [1.21, s + .92], [.95, s + .84]], .045); a.disc('turn', AMBER, 1.06, s + .16, .055, .055, .08, .04); a.text('АЭРОЭКСПРЕСС', -.5, .5, s + .7, s + .82, '#ffffff', BLACK, .02); } },
  golaz6228: { mask(c, X, Y, g, kx, ky) { c.fillRect(0, 0, 2.5 * kx, Y(g.front.glass[1]) + 4); }, draw(a, g) { const s = g.skirt;
    a.s('trim', a.bumper, -1.24, 1.24, s - .03, s + .3, .07); a.s('trim', BLACK, -.6, .6, s + .1, s + .23, .085); a.disc('turn', AMBER, .92, s + .15, .06, .06, .09, .04);
    a.sym('trim', '#c3c9cc', [[.84, s + .42], [1.2, s + .42], [1.2, s + .66], [.94, s + .66]], .02); a.round(.98, s + .53, .07, false, .035); a.round(1.13, s + .53, .06, false, .035); a.s('trim', '#b9bfc2', -.8, .8, s + .78, s + .8, .03);
    a.disc('chrome', CHROME, 0, s + .56, .08, .08, .03, .03); a.text('ГОЛАЗ', -.66, -.28, s + .66, s + .76, '#1c1f21', a.lower, .02); } },
  megaliner: { mask(c, X, Y, g, kx, ky) { c.fillRect(0, Y(g.front.glass[1] + .05), 2.5 * kx, (g.front.glass[1] - g.front.glass[0] + .1) * ky); }, draw(a, g) { const s = g.skirt;
    a.s('trim', a.bumper, -1.2, 1.2, s - .04, s + .24, .03); a.s('trim', BLACK, -.56, .56, s + .01, s + .05, .045); a.p('trim', BLACK, .62, .8, s + .09, s + .16, .04); a.p('lamp', '#ffffff', .64, .78, s + .1, s + .15, .055);
    a.sym('trim', '#14171a', [[.54, s + .27], [1.2, s + .27], [1.2, s + .43], [.6, s + .43]], .012); a.p('lamp', '#ffffff', .62, .77, s + .295, s + .405, .035); a.p('lamp', '#ffffff', .79, .94, s + .295, s + .405, .035); a.p('turn', AMBER, .97, 1.19, s + .295, s + .405, .035);
    a.text('NEOPLAN', -.4, .4, s + .5, s + .6, '#20409a', a.lower, .012); } },
  deck2: { mask(c, X, Y, g, kx, ky) { c.fillRect(0, 0, 2.5 * kx, Y(g.front.glass[0] - .05)); c.fillStyle = '#eef0f2'; c.fillRect(0, 0, 2.5 * kx, Y(g.top + .06)); }, draw() {} },
  golazvoyage: { mask(c, X, Y, g, kx, ky) { const s = g.skirt, G0 = g.front.glass[0]; c.fillRect(X(1.2) < X(-1.2) ? X(1.2) : X(-1.2), Y(g.front.glass[1] + .1), 2.4 * kx, (g.front.glass[1] + .1 - G0 + .1) * ky); c.beginPath(); c.moveTo(X(-1.05), Y(G0)); c.lineTo(X(1.05), Y(G0)); c.lineTo(X(.72), Y(s + .34)); c.lineTo(X(-.72), Y(s + .34)); c.fill(); }, draw(a, g) { const s = g.skirt;
    a.s('trim', a.lower, -1.22, 1.22, s - .03, s + .28, .06); a.s('trim', BLACK, -.62, .62, s + .08, s + .2, .075);
    a.sym('trim', '#9fa8ad', [[.78, s + .38], [1.21, s + .38], [1.21, s + .62], [.88, s + .62]], .02); a.round(.94, s + .5, .07, false, .035); a.round(1.1, s + .5, .07, false, .035); a.disc('turn', AMBER, 1.08, s + .14, .055, .055, .08, .04);
    a.disc('chrome', CHROME, 0, s + .62, .075, .075, .03, .03); a.text('ГОЛАЗ', -.34, .34, s + .84, s + .95, '#e6eaec', BLACK, .02); } },
  kamaz6282: { mask(c, X, Y, g, kx, ky) { c.fillRect(0, Y(g.top), 2.5 * kx, (g.top - g.front.glass[0] + .06) * ky); }, draw(a, g) { const s = g.skirt;
    a.s('trim', a.bumper, -1.2, 1.2, s - .02, s + .2, .045); a.s('trim', '#12304a', -.8, .8, s + .02, s + .1, .06);
    a.sym('trim', '#0e1a24', [[.62, s + .34], [1.17, s + .44], [1.17, s + .7], [.8, s + .6]], .015); a.sym('drl', '#ffffff', [[.8, s + .565], [1.17, s + .665], [1.17, s + .7], [.8, s + .6]], .035); a.sym('drl', '#ffffff', [[.61, s + .35], [.66, s + .35], [.84, s + .6], [.8, s + .6]], .035);
    a.p('lamp', '#ffffff', .86, .97, s + .46, s + .55, .055); a.p('lamp', '#ffffff', 1.01, 1.11, s + .49, s + .58, .055); a.p('turn', AMBER, .84, 1.12, s + .42, s + .44, .03);
    if (g.sign) a.text(g.sign, -.5, .5, s + .34, s + .68, '#d8201c', '#ffffff', .02); else a.text('Это электробус', -.58, .58, s + .4, s + .6, '#ffffff', '#0e6fb0', .02); } }
};

/* ---------- Люди ---------- */
const personBody = (() => { const b = new Batch(); b.box(.34, .52, .24, 0, .62, 0, '#ffffff'); b.box(.1, .46, .12, -.23, .64, 0, '#e8e8e8'); b.box(.1, .46, .12, .23, .64, 0, '#e8e8e8'); return b.geo(); })();
const personHead = (() => { const b = new Batch(); b.ball(.14, 0, 1.06, 0, '#e2b592', 1); b.ball(.145, 0, 1.1, -.03, '#4a3526', 1); return b.geo(); })();
personBody.userData.shared = personHead.userData.shared = true;
/* Сидящий человек: руки на коленях, бёдра вперёд, голени вниз. floor — где пол, wheel — руки на руле (водитель) */
const handGeo = wheel => { const b = new Batch(); b.ball(.14, 0, 1.06, 0, '#e2b592', 1); b.ball(.145, 0, 1.1, -.03, '#4a3526', 1); for (const s of [1, -1]) if (wheel) b.box(.075, .085, .09, s * .2, .5, .63, '#e2b592'); else b.box(.075, .06, .09, s * .15, .575, .31, '#e2b592'); return b.geo(); };
const sitGeo = (vest, wheel) => { const b = new Batch(), W = vest ? '#ff7a14' : '#ffffff', A = vest ? '#3d5266' : '#e8e8e8'; b.box(.34, .46, .22, 0, .67, -.02, W); if (vest) { for (const y of [.55, .72]) b.box(.35, .05, .23, 0, y, -.02, '#ffffff'); for (const x of [-.1, .1]) b.box(.05, .47, .23, x, .67, -.02, '#ffffff'); }
  for (const s of [1, -1]) if (wheel) { b.box(.1, .34, .12, s * .225, .72, .08, A, -.75); b.box(.085, .09, .36, s * .215, .55, .42, A, .2); } else { b.box(.1, .32, .12, s * .225, .72, .02, A, -.22); b.box(.09, .09, .27, s * .2, .59, .16, A, .12, -s * .25); } return b.geo(); };
const legGeo = (floor, open) => { const b = new Batch(); for (const s of [1, -1]) { const x = s * (open || .09), top = .555; b.box(.145, .13, .44, x, top - .065, .13, '#ffffff'); b.box(.125, top - .05 - floor, .125, x, (top - .05 + floor) / 2 + .02, .3, '#f2f2f2'); b.box(.12, .08, .19, x, floor + .04, .32, '#2a2422'); } return b.geo(); };
const TROUSERS = ['#2b3340', '#3b4a5e', '#4a4038', '#26282b', '#55585c', '#5a4a3a'];
const sitHead = handGeo(), sitBody = sitGeo(), sitVest = sitGeo(true), sitLegs = legGeo(.02); for (const g of [sitHead, sitBody, sitVest, sitLegs]) g.userData.shared = true;

/* До 2015 года номер и направление на бумаге или картонке, позже на электронном табло */
const PAPER = 'bold $px "PT Sans Narrow","Arial Narrow",Arial';
function sheet(c, W, H, col = '#f1ead6') { // лист, приклеенный скотчем по углам
  c.fillStyle = '#1a1c1d'; c.fillRect(0, 0, W, H); c.fillStyle = col; c.fillRect(7, 7, W - 14, H - 14); c.strokeStyle = 'rgba(120,100,60,.35)'; c.lineWidth = 3; c.strokeRect(9, 9, W - 18, H - 18);
  c.fillStyle = 'rgba(214,196,140,.8)'; for (const [x, y] of [[0, 0], [W - 46, 0], [0, H - 22], [W - 46, H - 22]]) c.fillRect(x, y, 46, 22); c.textBaseline = 'middle'; c.textAlign = 'center';
}
/* Сзади только номер; без номера место пустое */
function makeNum(num, paper) {
  return tex(320, 160, (c, W, H) => {
    if (!num) { c.fillStyle = '#0b0c0d'; c.fillRect(0, 0, W, H); } else if (paper) { sheet(c, W, H); c.fillStyle = '#b3201c'; fitText(c, num, W / 2, H / 2 + 6, 240, 136, PAPER); } else led(c, W, H, num, '#e9f6ff', '#0b0c0d', 22);
  });
}
const makeOrder = () => tex(384, 144, (c, W, H) => { sheet(c, W, H, '#faf8ef'); c.fillStyle = '#1c1c1c'; fitText(c, 'ЗАКАЗНОЙ', W / 2, H / 2 + 6, 330, 84, PAPER); });
function makeBoard(text, num, paper, w = 1024) {
  return tex(w, 160, (c, W, H) => {
    if (!paper) return led(c, W, H, text, '#e9f6ff', '#0b0c0d', num ? 26 : 18, num); if (!text && !num) { c.fillStyle = '#0b0c0d'; c.fillRect(0, 0, W, H); return; }
    sheet(c, W, H); if (num) { c.fillStyle = '#b3201c'; fitText(c, num, w < 1024 ? 90 : 110, H / 2 + 6, w < 1024 ? 140 : 170, 140, PAPER); } c.fillStyle = '#1c1c1c'; fitText(c, text, num ? (w < 1024 ? 390 : 600) : W / 2, H / 2 + 6, w < 1024 ? 440 : 770, 124, PAPER);
  });
}

/* ---------- Сборка секции ---------- */
function buildSection(spec, g, L, M, S, group, api) {
  const parts = {}, B = n => parts[n] || (parts[n] = new Batch());
  const hw = g.w / 2, th = .06, F = S.front, R = S.rear, old = g.win.style === 'old';
  S.edgeR = y => R.edge(y);
  const add = (geo, mat, cast = true, order) => { const m = new T.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; if (order) m.renderOrder = order; group.add(m); return m; };

  // раскладка окон
  const winSpan = side => {
    const y0 = g.belt, y1 = g.winTop, a = g.blank !== undefined && !S.upper ? g.blank : S.zR + (R.open ? .15 : Math.max(R.edge(y0), R.edge(y1)) + .1), b = S.zF - (F.open ? .15 : Math.max(F.edge(y0), F.edge(y1)) + .08);
    let iv = [[a, b]];
    if (side < 0) for (const d of S.doors) { const out = []; for (const [p, q] of iv) { const x = d.z - d.w / 2 - .1, y = d.z + d.w / 2 + .1; if (y <= p || x >= q) out.push([p, q]); else { if (x > p) out.push([p, x]); if (y < q) out.push([y, q]); } } iv = out; }
    if (g.cargo) { const m = S.doors[0].z - .4; iv = iv.map(([p, q]) => [Math.max(p, m), q]).filter(([p, q]) => q > p); }
    if (g.teach && side > 0) return TEACH.windows(S, a, b, y0, y1, g.win.r, (p, q) => { const n = Math.max(1, Math.round((q - p + g.win.gap) / (g.win.w + g.win.gap))), w = (q - p - (n - 1) * g.win.gap) / n; return Array.from({ length: n }, (_, i) => ({ z0: p + i * (w + g.win.gap), z1: p + i * (w + g.win.gap) + w, y0, y1, r: g.win.r })); }, g.wheel); // учебный: отдельное окно наставника
    const res = [];
    for (const [p, q] of iv) { const l = q - p; if (l < .34) continue; const n = Math.max(1, Math.round((l + g.win.gap) / (g.win.w + g.win.gap))), w = (l - (n - 1) * g.win.gap) / n; for (let i = 0; i < n; i++) { const z0 = p + i * (w + g.win.gap); res.push({ z0, z1: z0 + w, y0, y1, r: g.win.r }); } }
    if (!F.open && g.win.drop && res.length) { const last = res.reduce((m, w) => w.z1 > m.z1 ? w : m); const lim = g.arch ? Math.max(0, ...S.axles.filter(a => a + g.arch > last.z0 - .05 && a - g.arch < last.z1 + .05).map(() => g.wheel + g.arch + .05)) : 0; last.y0 = Math.max(last.y0 - g.win.drop, Math.min(last.y0, lim)); last.cab = true; /* над широкой аркой окно не опускаем: вырезы пересекутся, и борт закроет колесо */ }
    return res;
  };
  S.wins = [winSpan(1), winSpan(-1)];
  // место под надпись: самый длинный кусок борта без колёс и дверей
  S.textZ = [1, -1].map(side => { const cuts = S.axles.map(a => [a - g.wheel - .15, a + g.wheel + .15]).concat(side < 0 ? S.doors.map(d => [d.z - d.w / 2, d.z + d.w / 2]) : []).sort((a, b) => a[0] - b[0]); let p = S.zR + .4, best = [0, 0]; for (const c of cuts.concat([[S.zF - .5, 0]])) { if (c[0] - p > best[1] - best[0]) best = [p, c[0]]; p = Math.max(p, c[1]); } return best; });

  const wallMats = {}, len = S.zF - S.zR;
  const sideUV = (geo, side) => { const P = geo.attributes.position, U = []; for (let i = 0; i < P.count; i++) { const z = P.getZ(i); U.push(side > 0 ? (S.zF - z) / len : (z - S.zR) / len, P.getY(i) / g.top); } geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return geo; };
  const roundRect = (z0, y0, z1, y1, r, P = T.Path) => { const p = new P(); r = Math.min(r, (z1 - z0) / 2, (y1 - y0) / 2); p.moveTo(z0 + r, y0); p.lineTo(z1 - r, y0); p.quadraticCurveTo(z1, y0, z1, y0 + r); p.lineTo(z1, y1 - r); p.quadraticCurveTo(z1, y1, z1 - r, y1); p.lineTo(z0 + r, y1); p.quadraticCurveTo(z0, y1, z0, y1 - r); p.lineTo(z0, y0 + r); p.quadraticCurveTo(z0, y0, z0 + r, y0); return p; };
  const toWall = (geo, x) => geo.rotateY(-Math.PI / 2).translate(x, 0, 0);
  const doorTop = Math.min(g.top - .07, g.winTop + .1), s = g.skirt;

  for (const side of [1, -1]) {
    const mat = M.paint.clone(); mat.map = sideTexture(g, S, L, side, spec); wallMats[side] = mat; M.walls.push(mat);
    const arch = g.arch || g.wheel + .11, notch = S.axles.map(a => ({ z: a, arch })).concat(side < 0 ? S.doors.map(d => ({ z: d.z, d })) : []).sort((a, b) => a.z - b.z);
    const sh = new T.Shape(); sh.moveTo(S.zR + R.edge(s), s);
    for (const n of notch) if (n.arch) { const r = n.arch, cy = Math.max(g.wheel, s); sh.lineTo(n.z - r, s); for (let k = 0; k <= 10; k++) { const a = Math.PI * (1 - k / 10); if (k % 10 || cy > s + .001) sh.lineTo(n.z + r * Math.cos(a), cy + r * Math.sin(a)); } sh.lineTo(n.z + r, s); }
      else { const a = n.z - n.d.w / 2, b = n.z + n.d.w / 2; sh.lineTo(a, s); sh.lineTo(a, doorTop); sh.lineTo(b, doorTop); sh.lineTo(b, s); }
    for (let k = 0; k <= 8; k++) { const y = lerp(s, g.top, k / 8); sh.lineTo(S.zF - F.edge(y), y); }
    for (let k = 8; k > 0; k--) { const y = lerp(s, g.top, k / 8); sh.lineTo(S.zR + R.edge(y), y); }
    const wins = S.wins[side > 0 ? 0 : 1];
    for (const w of wins) sh.holes.push(roundRect(w.z0, w.y0, w.z1, w.y1, w.r));
    const wg = toWall(new T.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false, curveSegments: 4 }), side > 0 ? hw : -hw + th); add(sideUV(wg, side), mat);
    { const p = wg.attributes.position, O = [], xi = side * (hw - th); for (let i = 0; i < p.count; i += 3) if ([0, 1, 2].every(k => Math.abs(p.getX(i + k) - xi) < .002)) for (let k = 0; k < 3; k++) O.push(p.getX(i + k) - side * .004, p.getY(i + k), p.getZ(i + k)); const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(O, 3)); q.computeVertexNormals(); add(q, M.lining, false); }
    for (const w of wins) {
      B('glass').add(toWall(new T.ShapeGeometry(roundRect(w.z0, w.y0, w.z1, w.y1, w.r, T.Shape), 4), side * (hw - .03)), '#ffffff');
      if (g.bars && !w.cab) { for (let z = w.z0 + .1; z < w.z1; z += .13) B('trim').box(.018, w.y1 - w.y0, .018, side * (hw - .008), (w.y0 + w.y1) / 2, z, '#3a4045'); for (const k of [.28, .72]) B('trim').box(.02, .025, w.z1 - w.z0, side * (hw - .008), lerp(w.y0, w.y1, k), (w.z0 + w.z1) / 2, '#3a4045'); }
      if (spec.coach && !w.cab && w.z1 < S.zF - 2.6) for (const z of [w.z0 + .1, w.z1 - .1]) B('inner').box(.03, w.y1 - w.y0 + .06, .17, side * (hw - .1), (w.y0 + w.y1) / 2, z, ({ ussr: '#c9a36a', n90: '#a8483c' })[spec.era] || '#5f86ad'); // шторки
      if (!w.cab) B('trim').box(.02, old ? .025 : .02, w.z1 - w.z0, side * (hw - .025), old ? w.y1 - (w.y1 - w.y0) * .3 : w.y1 - .24, (w.z0 + w.z1) / 2, old ? '#5b6064' : '#23282b');
    }
    for (const a of S.axles) B('trim').add(new T.TorusGeometry(arch, g.arch ? .04 : .025, 4, 16, Math.PI).rotateY(Math.PI / 2).translate(side * hw, Math.max(g.wheel, s), a), g.arch ? L.lower : old ? '#2b2d2e' : '#1b1d1e');
    if (!S.upper) for (let z = S.zR + 1; z < S.zF - 1; z += 2.4) if (!(side < 0 && S.doors.some(d => Math.abs(d.z - z) < d.w / 2 + .1)) && !S.axles.some(a => Math.abs(a - z) < g.wheel + .2)) B('trim').box(.02, .05, .1, side * (hw + .006), s + .16, z, '#e08a1e');
  }

  // крыша
  const sky = S.roof.some(o => o.t === 'skylights'), SX = [.93, .75];
  { const pos = [], uv = [], idx = []; let xs = Array.from({ length: 15 }, (_, i) => -Math.cos(Math.PI * i / 14)); if (sky) xs = xs.filter(x => Math.abs(x) > .95 || Math.abs(x) < .73).concat(SX, SX.map(x => -x)).sort((p, q) => p - q);
    const N = xs.length - 1, Yr = x => Math.abs(x) >= hw - 1e-6 ? g.top : F.roofY(x), quad = (x0, x1, za, zb, za1 = za, zb1 = zb) => { const k = pos.length / 3; pos.push(x0, Yr(x0), za, x0, Yr(x0), zb, x1, Yr(x1), za1, x1, Yr(x1), zb1); uv.push(0, 0, 0, 0, 0, 0, 0, 0); idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); };
    xs.forEach((q, i) => { const x = q * hw; for (const c of [R, F]) { pos.push(x, Yr(x), c.roofZ(x)); uv.push(0, 0); } if (i < N && !(sky && Math.abs(Math.abs(q + xs[i + 1]) / 2 - (SX[0] + SX[1]) / 2) < .01)) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    if (sky) for (const q of [1, -1]) { // настоящие окна в скате крыши: проём, стекло и резинка лежат в плоскости ската
      const [x0, x1] = (q > 0 ? [SX[1], SX[0]] : [-SX[0], -SX[1]]).map(x => x * hw), zs = []; for (let z = S.zR + 1.42; z < S.zF - 1.75; z += .92) zs.push([z, z + .74]);
      quad(x0, x1, R.roofZ(x0), zs[0][0], R.roofZ(x1), zs[0][0]); zs.forEach((w, i) => { if (i) quad(x0, x1, zs[i - 1][1], w[0]); }); const e = zs[zs.length - 1][1]; quad(x0, x1, e, F.roofZ(x0), e, F.roofZ(x1));
      const an = Math.atan2(Yr(x1) - Yr(x0), x1 - x0), l = Math.hypot(x1 - x0, Yr(x1) - Yr(x0)), mx = (x0 + x1) / 2, my = (Yr(x0) + Yr(x1)) / 2;
      for (const [za, zb] of zs) { const mz = (za + zb) / 2; B('glass').at(new T.PlaneGeometry(l, zb - za).rotateX(-Math.PI / 2), '#ffffff', mx, my, mz, 0, 0, an); for (const [x, yy] of [[x0, Yr(x0)], [x1, Yr(x1)]]) B('trim').box(.03, .018, zb - za + .03, x, yy, mz, '#2b2d2e', 0, 0, an); for (const z of [za, zb]) B('trim').box(l, .018, .03, mx, my, z, '#2b2d2e', 0, 0, an); }
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); const m = M.paint.clone(); m.color.set(L.roof); M.walls.push(m); add(geo, m);
    const a = S.zR + (R.open ? .02 : R.edge(g.top) + R.o.dome + .1), b = S.zF - (F.open ? .02 : F.edge(g.top) + F.o.dome + .1); if (sky) B('trim').box(hw * 1.36, .03, b - a, 0, F.roofY(hw * .7) - .03, (a + b) / 2, '#dcd8cc'); else B('trim').box(g.w - .13, .03, b - a, 0, g.top + .01, (a + b) / 2, '#dcd8cc'); }

  if (S.upper) { // окна второго этажа загибаются в крышу, за первым окном наклонная белая стойка
    const za = S.zR + .42, zb = S.zF - F.edge(g.top) - .12, n = 5, nz = Math.round((zb - za) / 1.66), P = [], I = [], xs = Array.from({ length: n + 1 }, (_, i) => hw * (1 - .17 * (i / n) ** 1.5));
    for (const q of [1, -1]) { const st = P.length / 3; for (const x of xs) for (const z of [za, zb]) P.push(q * (x + .006), F.roofY(Math.min(x, hw - .0005)) + .008, z); for (let i = 0; i < n; i++) { const k = st + i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      for (let j = 1; j < nz; j++) for (let i = 0; i < n; i++) { const z = lerp(za, zb, j / nz), x0 = xs[i], x1 = xs[i + 1], y0 = F.roofY(Math.min(x0, hw - .0005)), y1 = F.roofY(x1); B('trim').box(Math.hypot(x1 - x0, y1 - y0) + .004, .012, .05, q * (x0 + x1) / 2, (y0 + y1) / 2 + .012, z, '#0e1011', 0, 0, q * Math.atan2(y0 - y1, x0 - x1)); }
      B('trim').box(.022, 1.22, .15, q * (hw + .004), 3.05, S.zF - 3.1, L.lower, .2); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals(); add(geo, new T.MeshPhongMaterial({ color: '#1a2126', specular: 0xbfd6e0, shininess: 90, side: T.DoubleSide }), false);
    api.cab.wip2 = []; CAB.wipers(api.cab.wip2, 'wide', '#1d2022', F, F.o.glass, hw, group, B('trim')); api.cab.WG2 = CAB.screen(F, F.o.glass, group); }

  // маски
  for (const [cap, front] of [[F, true], [R, false]]) if (!cap.open) {
    const cm = capMeshes(cap, s), mat = M.paint.clone(); mat.map = endTexture(g, cap, L, spec, front); M.walls.push(mat); add(cm.paint, mat); if (front) add(cm.paint.clone(), M.liningF, false);
    add(cm.glass, front ? S.upper ? Object.assign(M.wind.clone(), { color: new T.Color('#131b21'), opacity: .74 }) : M.wind : M.glass, false, 2);
    B('trim').add(tubeLoop(cap), '#1a1c1e');
    if (cap.o.split) B('trim').add(strip(cap, -.022, .022, cap.o.glass[0], cap.o.glass[1], .015, 1), front && g.face === 'paz3205' ? '#d8d8d4' : '#26292b');
  }

  // багажные люки: крышка с рисунком борта откидывается вверх отдельной кнопкой, за ней чемоданы
  if (g.holds && !F.open) for (const o of g.holds) {
    const y0 = s + .1, y1 = o.top || g.floor - .1, h = y1 - y0, leaf = new T.Group(), body = sideUV(new T.BoxGeometry(.025, h, o.w).translate(-hw - .02, (y0 + y1) / 2, o.z), -1).translate(hw + .02, -y1, -o.z);
    const inside = new T.Mesh(new T.PlaneGeometry(o.w - .04, h - .04), new T.MeshLambertMaterial({ color: '#17191b' })); api.holdZ.push(o.z);
    inside.rotation.y = -Math.PI / 2; inside.position.set(-hw - .006, (y0 + y1) / 2, o.z); group.add(inside);
    const lm = new T.Mesh(body, wallMats[-1]); lm.castShadow = true; leaf.add(lm); const hd = new T.Mesh(new T.BoxGeometry(.02, .035, .2), M.chrome); hd.position.set(-.02, -h + .08, 0); { const n = hd.geometry.attributes.position.count; hd.geometry.setAttribute('color', new T.Float32BufferAttribute(new Array(n * 3).fill(.75), 3)); } leaf.add(hd);
    leaf.position.set(-hw - .02, y1, o.z); group.add(leaf); api.holdLeaves.push(t => { leaf.rotation.z = -t * 1.75; });
    for (const q of [1, -1]) { B('trim').box(.012, h + .03, .014, q * (hw + .004), (y0 + y1) / 2, o.z - o.w / 2 - .012, '#1b1d1f'); B('trim').box(.012, h + .03, .014, q * (hw + .004), (y0 + y1) / 2, o.z + o.w / 2 + .012, '#1b1d1f'); B('trim').box(.012, .014, o.w + .03, q * (hw + .004), y1 + .012, o.z, '#1b1d1f'); }
  }

  // у входа номер и конечная, сзади только номер; у служебных машин (пожарная, полиция, почта) табличек нет
  if ((!spec.mission || spec.mission === 'tour' || spec.coach || spec.tab === 'story' || g.teach || ['aero', 'rzd'].includes(spec.mission)) && !g.cargo && !S.upper) {
    if (F.open) { const ax = S.axles[0], gap = q => Math.max(q.z0 + .59 - ax, ax - q.z1 + .59, 0), q = S.wins[1].filter(q => q.z1 - q.z0 > .5).sort((p, q) => gap(p) - gap(q))[0]; if (q) side(q, ax); } // «гармошка»: второе табло над колёсами задней секции
    else { const fd = Math.max(...S.doors.map(d => d.z)), w = S.wins[1].filter(q => !q.cab && q.z1 < fd && q.z1 - q.z0 > .5).sort((p, q) => q.z1 - p.z1)[g.door === 'plug' ? 1 : 0], fw = g.face === 'paz672' && S.wins[1].filter(q => q.z0 > fd && q.z1 - q.z0 > .5)[0]; // у ПАЗ-672 табличка впереди двери, над передним колесом; сдвижная дверь закрывает первое окно
      if (fw || w) side(fw || w); }
    function side(w, at) { const W = Math.min(1.12, w.z1 - w.z0 - .06), H = W / 4, z = at === undefined ? w.z1 - W / 2 - .03 : clamp(at, w.z0 + W / 2 + .03, w.z1 - W / 2 - .03), y = w.y1 - H / 2 - .05, m = new T.Mesh(new T.PlaneGeometry(W, H), M.board2); m.rotation.y = -Math.PI / 2; m.position.set(-hw - .012, y, z); group.add(m); api.brd = api.brd || {}; api.brd.side = (api.brd.side || 0) + 1; B('trim').box(.03, H + .05, W + .05, -hw + .004, y, z, '#121415'); }
    if (!R.open && R.o.glass && R.o.glass[1] - R.o.glass[0] > .35) { const W = .56, H = W / 2, y1 = R.o.glass[1] - .05; group.add(new T.Mesh(strip(R, -W / 2, W / 2, y1 - H, y1, .05, 6), M.board3)); (api.brd = api.brd || {}).rear = 1; B('trim').add(strip(R, -W / 2 - .03, W / 2 + .03, y1 - H - .03, y1 + .03, .035, 6), '#121415'); }
  }

  // пол, днище, колёсные ниши
  const z0 = S.zR + (R.open ? 0 : R.edge(1) * .6), z1 = S.zF - (F.open ? 0 : F.edge(1) * .6);
  const wells = S.doors.map((d, i) => { const k = Array.isArray(g.door) ? g.door[i] : g.door; return g.floor - s < .15 ? null : { a: d.z - d.w / 2, b: d.z + d.w / 2, W: k === 'planet' ? Math.max(.58, d.w / 2 + .05) : .56 }; });
  { const fc = g.cargo ? '#8b7a5e' : '#6f7376', cuts = wells.filter(Boolean).sort((p, q) => p.a - q.a), W = .09 + Math.max(0, ...cuts.map(w => w.W)), b = B('inner'), lx = -hw + .07; const fl = (x0, x1, p, q) => { if (g.arch) for (const a of S.axles) { const u = a - g.arch - .03, v = a + g.arch + .03, m = hw - .68; if (u < q && v > p && (x1 > m || x0 < -m)) { fl(x0, x1, p, u); fl(Math.max(x0, -m), Math.min(x1, m), Math.max(p, u), Math.min(q, v)); fl(x0, x1, v, q); return; } } if (q - p > .01 && x1 > x0) b.box(x1 - x0, .06, q - p, (x0 + x1) / 2, g.floor - .03, (p + q) / 2, fc); }; /* под широкой аркой пол вырезан */
    fl(cuts.length ? -hw + W : lx, hw - .07, z0, z1); if (cuts.length) { let p = z0; for (const w of cuts) { fl(lx, -hw + W, p, w.a); fl(-hw + .06 + w.W, -hw + W, w.a, w.b); p = w.b; } fl(lx, -hw + W, p, z1); }
    const cx = cuts.length ? -hw + W + .02 : -hw + .475; if (!S.upper) B('trim').box(hw - .475 - cx, Math.max(.1, g.floor - .34), len - .7, (hw - .475 + cx) / 2, (g.floor + .22) / 2, (S.zR + S.zF) / 2, '#1c1d1e'); }
  for (const a of S.axles) for (const q of [1, -1]) { const h = g.arch ? g.wheel + g.arch + .03 : g.wheel * 2 + .16, turn = S.steer && a > 0, W = turn ? g.arch ? .68 : .6 : .46, zl = g.arch ? g.arch * 2 + .06 : g.wheel * 2 + .24, hb = g.arch ? g.skirt + .01 : .2, wc = g.arch ? '#1d2022' : '#3b3f41'; B('inner').box(.05, h - hb, zl, q * (hw - W), (h + hb) / 2, a, wc); if (h > g.floor) { B('inner').box(W - .06, .05, zl, q * (hw - W / 2 - .04), h, a, g.arch ? wc : '#5b6063'); for (const e of [-1, 1]) B('inner').box(W - .06, h - hb, .03, q * (hw - W / 2 - (g.arch ? .07 : .04)), (h + hb) / 2, a + e * (zl / 2 - .015), wc); } if (q > 0) B('trim').cyl(.07, .07, g.w - .8, 0, g.wheel, a, '#1c1d1e', 6, 0, 0, Math.PI / 2); }

  // двери: fold — гармошка наружу, planet — створки уходят внутрь к стойкам, slide — выходят наружу и едут вдоль борта, plug — то же одной створкой
  S.doors.forEach((d, di) => {
    const dn = api.doorPts.length, kind = Array.isArray(g.door) ? g.door[di] : g.door, z0d = d.z - d.w / 2, z1d = d.z + d.w / 2, well = wells[di], b = B('inner');
    if (well) { // ниша со ступенями: нижняя у порога, остальные уходят в салон
      const y0 = s + .02, H = g.floor - y0, n = H > .3 ? 2 : 1, W = well.W, wall = '#4c5154', tread = '#83898c';
      b.box(W, .05, d.w, -hw + .06 + W / 2, y0 - .025, d.z, tread); B('trim').box(.05, .012, d.w - .04, -hw + .1, y0 + .002, d.z, '#e8b71a');
      b.box(.03, H, d.w, -hw + .06 + W, y0 + H / 2, d.z, wall); for (const q of [z0d, z1d]) b.box(W, H, .03, -hw + .06 + W / 2, y0 + H / 2, q, wall);
      B('trim').box(.05, .012, d.w - .04, -hw + .09 + W, g.floor + .004, d.z, '#e8b71a');
      if (n === 2) { const a = kind === 'planet' ? .34 : W * .5, w = d.w - (kind === 'planet' ? .4 : .04), dd = W - a; b.box(dd, H / 2, w, -hw + .06 + a + dd / 2, y0 + H / 4, d.z, tread); B('trim').box(.045, .012, w, -hw + .085 + a, y0 + H / 2 + .003, d.z, '#e8b71a'); }
    }
    const low = !well, y0 = low ? g.floor + .015 : s + .035, y1 = doorTop - .015, m = .06, px = -hw + .035;
    if (low) B('trim').box(.05, g.floor - s, d.w, px, (g.floor + s) / 2, d.z, L.pattern === 'mta' ? L.accent2 : L.lower);
    // полотно от z=a до z=b с осью в точке h
    const panel = (a, b2, h, bar) => {
      const [p, q] = a < b2 ? [a, b2] : [b2, a], gy = old ? g.belt - .25 : y0 + .2, sh = roundRect(p, y0, q, y1, .02, T.Shape), grp = new T.Group(); sh.holes.push(roundRect(p + m, gy, q - m, y1 - m, .04));
      const geo = sideUV(toWall(new T.ExtrudeGeometry(sh, { depth: .036, bevelEnabled: false, curveSegments: 3 }), -hw + .053), -1).translate(-px, 0, -h);
      let dm = wallMats[-1]; if (!old) { dm = M.trim; const cc = new T.Color('#1b1f22'), arr = []; for (let i = 0; i < geo.attributes.position.count; i++) arr.push(cc.r, cc.g, cc.b); geo.setAttribute('color', new T.Float32BufferAttribute(arr, 3)); }
      const mesh = new T.Mesh(geo, dm); mesh.castShadow = true; grp.add(mesh);
      const gl = new T.Mesh(toWall(new T.ShapeGeometry(roundRect(p + m, gy, q - m, y1 - m, .04, T.Shape), 3), -hw + .035).translate(-px, 0, -h), M.glass); gl.renderOrder = 2; grp.add(gl);
      if (bar) { const r = new T.Mesh(new T.BoxGeometry(.025, .7, .025), M.rail); r.position.set(.05, Math.max(g.floor, .5) + .55, a + (b2 - a) * .45 - h); grp.add(r); } return grp; };
    for (const u of kind === 'plug' ? [1] : d.w < 1 && kind === 'fold' ? [-1] : [1, -1]) { // u — куда от стойки смотрит створка
      const single = kind === 'plug' || d.w < 1 && kind === 'fold', A = u > 0 ? z0d + .012 : z1d - .012, Ln = (single ? d.w - .024 : d.w / 2 - .016), leaf = new T.Group(); leaf.position.set(px, 0, A);
      if (kind === 'fold') {
        const h = Ln / 2, one = panel(A, A + u * (h - .004), A, false), two = panel(A + u * (h + .004), A + u * Ln, A + u * h, true); two.position.z = u * h; one.add(two); leaf.add(one);
        api.leaves.push((q => { q.dn = dn; return q; })(t => { const f = t * 1.4; one.rotation.y = -u * f; two.rotation.y = 2 * u * f; }));
      } else if (kind === 'slide' || kind === 'plug') {
        leaf.add(panel(A, A + u * Ln, A, true)); api.leaves.push((q => { q.dn = dn; return q; })(t => { const k = clamp(t / .25, 0, 1), q = clamp((t - .2) / .8, 0, 1); leaf.position.set(px - .1 * k * k * (3 - 2 * k), 0, A - u * Ln * .97 * q * q * (3 - 2 * q)); }));
      } else { leaf.add(panel(A, A + u * Ln, A, true)); api.leaves.push((q => { q.dn = dn; return q; })(t => { const f = t * 1.52; leaf.rotation.y = -u * f; leaf.position.x = px + Ln * Math.sin(f); })); }
      group.add(leaf);
    }
    api.doorPts.push({ z: d.z, group, over: F.open ? -9 : z1d - (S.zF - Math.max(F.edge(doorTop - .02), F.edge(s + .05))) });
    for (const k of [-1, 1]) B('rail').cyl(.02, .02, g.top - g.floor, -hw + .74, (g.top + g.floor) / 2, d.z + k * (d.w / 2 + .05), '#e8b71a', 6);
  });

  // салон: кресла и поручни либо пустой грузовой отсек
  const seats = [], inFront = F.open ? S.zF - .5 : S.zF - F.edge(1) - 1.75;
  if (g.cargo) {
    const cz1 = S.doors[0].z - .75, cz0 = S.zR + .4; B('inner').box(g.w - .16, g.top - g.floor, .05, 0, (g.top + g.floor) / 2, cz1, '#c7ccd0');
    for (let z = cz0 + .3; z < cz1; z += .8) for (const q of [1, -1]) B('inner').box(.03, g.top - g.floor - .1, .06, q * (hw - .09), (g.top + g.floor) / 2, z, '#8e979d');
    const r = rng(5), cargo = new T.Group(), cb = new Batch();
    if (g.cash) { // сейф и зелёные сумки с выручкой, показываются по одной
      const sb = B('inner'); sb.box(1.1, 1.25, .8, .35, g.floor + .63, cz0 + .6, '#3f4a48'); sb.box(.9, 1.02, .04, .35, g.floor + .64, cz0 + 1.02, '#56625f'); sb.cyl(.11, .11, .07, .35, g.floor + .66, cz0 + 1.07, '#c9ccc9', 14, Math.PI / 2, 0, 0);
      for (let i = 0; i < 4; i++) { const q = new Batch(), x = -.75 + (i % 2) * .62, z = cz0 + 1.55 + Math.floor(i / 2) * .75; q.box(.5, .42, .34, x, g.floor + .22, z, '#2f6b45'); q.box(.52, .07, .36, x, g.floor + .43, z, '#24523a'); q.box(.2, .04, .05, x, g.floor + .5, z, '#1c2422'); q.box(.16, .12, .02, x, g.floor + .24, z + .18, '#f2c31a'); const m = q.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true); m.visible = false; cargo.add(m); }
      cb.box(.02, .02, .02, .35, g.floor + .02, cz0 + .3, '#3f4a48'); api.bags = n => { cargo.visible = n > 0; cargo.children.forEach((m, i) => { if (i < 4) m.visible = i < n; }); };
    } else for (let z = cz0 + .35; z < cz1 - .3; z += .62) for (const x of [-.82, -.28, .28, .82]) { let y = g.floor; const n = 1 + Math.floor(r() * 3.4); for (let i = 0; i < n && y < g.top - .55; i++) { const h = .3 + r() * .25, w = .4 + r() * .12; cb.box(w, h, .42 + r() * .14, x + (r() - .5) * .06, y + h / 2, z, ['#b98d57', '#c79b63', '#a97c49', '#e9e7df', '#2e62a8'][Math.floor(r() * 5)], 0, (r() - .5) * .2); cb.box(w + .01, .05, .1, x, y + h + .003, z, '#e2d3ae'); y += h + .01; } }
    cargo.add(cb.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true)); cargo.visible = false; group.add(cargo); api.cargo = cargo;
  } else {
    const col = g.school ? '#2f5f95' : ({ ussr: '#7a3b2c', n90: '#8a4a34', y2000: '#35598a', y2010: '#2d6f86', y2020: '#3c4a5c' })[spec.era];
    for (let z = z0 + .55; z < inFront; z += .82) for (const x of spec.coach ? [hw - .33, hw - .79, -hw + .33, -hw + .79] : [hw - .34, hw - .82, -hw + .34]) {
      if (x > 0 && z > (g.teach ? TEACH.wall(S) - .46 : S.zF - F.edge(1.4) - 2.16)) continue; // колени не упираются в перегородку водителя
      if (x < 0 && S.doors.some(d => Math.abs(z - d.z) < d.w / 2 + .38)) continue;
      const over = S.axles.some(a => Math.abs(z - a) < g.wheel + .2) && Math.abs(x) > hw - .6 && g.wheel * 2 + .16 > g.floor, y = over ? g.wheel * 2 - .1 : g.floor, b = B('inner');
      b.box(.42, .07, .42, x, y + .4, z, col); b.box(.42, spec.coach ? .74 : .52, spec.coach ? .1 : .07, x, y + (spec.coach ? .8 : .7), z - .22, col, -.12); if (spec.coach) b.box(.36, .2, .115, x, y + 1.06, z - .25, '#ece7da', -.12); b.box(.06, .38, .06, x, y + .2, z, '#4a4e50');
      if (g.belts) b.box(.05, .5, .015, x, y + .7, z - .17, '#d3262e', -.12, 0, .45);
      seats.push([x, y - .02, z]);
    }
    if (!spec.coach) for (const x of [-.32, .32]) B('rail').cyl(.018, .018, z1 - z0 - 1.4, x, g.top - .12, (z0 + z1) / 2 - .3, '#e8b71a', 6, Math.PI / 2);
    if (!spec.coach) for (let z = z0 + 1; z < (g.teach ? TEACH.wall(S) - .1 : inFront); z += 1.64) B('rail').cyl(.018, .018, g.top - g.floor, .22, (g.top + g.floor) / 2, z, '#e8b71a', 6);
  }
  if (seats.length) {
    const r = rng(11); for (let i = seats.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [seats[i], seats[j]] = [seats[j], seats[i]]; }
    const cols = spec.wear || CFG.ERAS[spec.era].clothes, ib = new T.InstancedMesh(spec.vest ? sitVest : sitBody, M.people, seats.length), il = new T.InstancedMesh(sitLegs, M.people, seats.length), ih = new T.InstancedMesh(sitHead, M.people, seats.length), m = new T.Matrix4(), sc = g.school ? .8 : 1;
    seats.forEach((q, i) => { m.makeScale(sc, sc, sc).setPosition(q[0], q[1] + (1 - sc) * .4, q[2]); ib.setMatrixAt(i, m); ih.setMatrixAt(i, m); il.setMatrixAt(i, m); il.setColorAt(i, new T.Color(spec.vest || spec.signal ? '#2b3340' : TROUSERS[(i * 5 + 1) % 6])); ib.setColorAt(i, new T.Color(spec.vest ? '#ffffff' : spec.wear ? spec.wear[0] : spec.signal ? (i < 2 ? '#23365c' : '#26282b') : cols[Math.floor(r() * cols.length)])); });
    for (const x of [ib, ih, il]) { x.count = 0; x.frustumCulled = false; group.add(x); } api.riders.push({ ib, ih, il, max: seats.length });
  }

  if (!g.cargo) for (let z = z0 + .9; z < inFront + .4; z += 1.5) for (const x of [-.62, .62]) B('glow').box(.16, .04, .7, x, g.top - .035, z, '#ffffff');
  // модули крыши
  const y = g.top + g.crown;
  for (const o of S.roof) {
    const b = B('trim'), rc = L.roof;
    if (o.t === 'hatch') { b.box(.72, .07, .72, 0, y + .01, o.z, '#d4d6d3'); b.box(.6, .05, .6, 0, y + .06, o.z, rc); }
    if (o.t === 'vent') { b.box(.5, .16, .42, 0, y + .05, o.z, '#e6e6e0'); b.box(.44, .08, .02, 0, y + .07, o.z + .215, BLACK); }
    if (o.t === 'ac') { b.box(o.w, o.h, o.len, 0, y + o.h / 2 - .03, o.z, '#eceeed'); b.box(o.w * .9, o.h * .6, .03, 0, y + o.h / 2, o.z + o.len / 2, '#4b5053'); for (const q of [-.4, .4]) b.cyl(.26, .26, .05, 0, y + o.h - .02, o.z + q * o.len * .55, '#3a3e41', 12); }
    if (o.t === 'fairing') { const w = o.w / 2, sh = new T.Shape(); sh.moveTo(-w, -.14); sh.lineTo(-w + .1, o.h * .8); sh.quadraticCurveTo(-w + .2, o.h, -w + .4, o.h); sh.lineTo(w - .4, o.h); sh.quadraticCurveTo(w - .2, o.h, w - .1, o.h * .8); sh.lineTo(w, -.14); b.add(new T.ExtrudeGeometry(sh, { depth: o.z1 - o.z0, bevelEnabled: false, curveSegments: 4 }).translate(0, y - .02, o.z0), new T.Color(rc).multiplyScalar(.9)); b.box(o.w * .55, .03, 1.7, 0, y + o.h - .01, lerp(o.z0, o.z1, .32), '#3a3f42'); b.box(o.w * .55, .03, 1.2, 0, y + o.h - .01, lerp(o.z0, o.z1, .72), '#3a3f42'); }
    if (o.t === 'cng') { for (let i = 0; i < 4; i++) b.at(new T.CapsuleGeometry(.19, 1.9, 3, 10), '#d9dcda', -.66 + i * .44, y + .15, o.z, Math.PI / 2); for (const q of [-1, 0, 1]) b.box(1.95, .06, .08, 0, y + .34, o.z + q * .85, '#4d9a3b'); b.box(2.0, .34, .06, 0, y + .12, o.z + 1.28, '#e8eae7'); for (const q of [-1, 1]) b.box(.05, .3, 2.6, q * .98, y + .08, o.z, '#e8eae7'); api.label(group, 'МЕТАН', 1.0, .22, V(0, y + .15, o.z + 1.318), 0, '#2f7a2a', '#e8eae7'); }
    if (o.t === 'battery') { const l = o.z1 - o.z0, z = (o.z0 + o.z1) / 2; b.box(2.1, .4, l, 0, y + .1, z, '#eaf6fc'); b.box(2.02, .03, l - .1, 0, y + .31, z, '#c9e6f4'); for (let q = o.z0 + 1.2; q < o.z1; q += 1.5) b.box(2.12, .41, .03, 0, y + .1, q, '#9fcfe6'); for (const q of [1, -1]) api.label(group, L.roofText || spec.badge || '', 3.6, .34, V(q * 1.066, y + .11, z), q * Math.PI / 2, L.roofText ? L.accent : '#0e5f9a', '#eaf6fc'); }
    if (o.t === 'hump') { const w = o.w / 2, l = o.z1 - o.z0, z = (o.z0 + o.z1) / 2, sh = new T.Shape(); sh.moveTo(o.z0, -.16); sh.lineTo(o.z0 + .1, o.h * .8); sh.quadraticCurveTo(o.z0 + .3, o.h, o.z0 + .9, o.h); if (o.flat) { sh.lineTo(o.z1 - .5, o.h); sh.quadraticCurveTo(o.z1 - .1, o.h, o.z1, o.h * .8); } else { sh.lineTo(o.z1 - 1.5, o.h); sh.quadraticCurveTo(o.z1 - .5, o.h * .95, o.z1, 0); } sh.lineTo(o.z1, -.16); b.add(new T.ExtrudeGeometry(sh, { depth: o.w, bevelEnabled: false, curveSegments: 6 }).rotateY(-Math.PI / 2).translate(w, y - .04, 0), rc); // обтекатель во всю крышу
      if (o.wave) for (const q of [1, -1]) { const m = new T.Mesh(waveUV(new T.PlaneGeometry(o.flat ? l - .7 : l - 2, .26).rotateY(q * Math.PI / 2).translate(q * (w + .012), y + o.h * .42, z - (o.flat ? 0 : .3))), waveMat()); m.renderOrder = 3; group.add(m); }
      if (o.h2) { for (const q of [1, -1]) { for (let i = 0; i < 6; i++) b.box(.03, .035, 1.7, q * (w + .008), y + .04 + i * .055, o.z0 + 1.6, '#17191b'); api.label(group, 'H₂ ВОДОРОД', 1.7, .24, V(q * (w + .02), y + o.h * .45, z + 1), q * Math.PI / 2, '#ffffff', rc); } for (let i = 0; i < 3; i++) b.at(new T.CapsuleGeometry(.17, 1.5, 3, 10), '#dfe4e6', -.45 + i * .45, y + o.h - .02, z + 1.2, Math.PI / 2); } }
    if (o.t === 'panto') { for (const q of [-.45, .45]) { b.cyl(.035, .035, 1.5, q, y + .2, o.z, '#d2691e', 8, Math.PI / 2); for (const p of [-.6, .6]) b.cyl(.05, .07, .22, q, y + .06, o.z + p, '#7a3d1a', 8); } b.box(1.3, .05, 1.5, 0, y, o.z, '#2b3033'); }
    if (o.t === 'beacon') for (const [n, x] of [['beaconL', .55], ['beaconR', -.55]]) { const yy = F.roofY(x), z = o.z - .3; b.cyl(.12, .13, .05, x, yy + .015, z, '#1f2224', 12); B(n).cyl(.085, .1, .15, x, yy + .11, z, '#ffffff', 12); }
  }

  if (L.garland) garland(g, S, group, api);
  if (L.wave && !S.roof.some(o => o.t === 'hump')) for (const q of [1, -1]) { const m = new T.Mesh(roofWave(g, S.zR + (R.open ? .12 : R.edge(g.top) + .1), S.zF - (F.open ? .12 : F.edge(g.top) + .1), q), waveMat()); m.renderOrder = 3; group.add(m); }
  if (g.big) for (const q of [1, -1]) { // крупная надпись по борту, как на настоящих
    const ds = S.doors.map(d => [d.z - d.w / 2, d.z + d.w / 2]).sort((p, r) => p[0] - r[0]), nd = ds.length, z0b = q > 0 ? F.open ? S.zR + .9 : Math.max(-2, S.zR + .5) : ds[nd - 2][1] + .1, z1b = q > 0 ? F.open ? S.zF - .5 : 5.4 : ds[nd - 1][0] - .1, wd = z1b - z0b, hh = Math.min(.95, wd / 5.2), m = new T.Mesh(new T.PlaneGeometry(wd, hh).rotateY(q * Math.PI / 2).translate(q * (hw + .012), g.belt + .2, (z0b + z1b) / 2), new T.MeshLambertMaterial({ transparent: true, emissive: '#ffffff', emissiveIntensity: .12, map: tex(1024, Math.round(1024 * hh / wd), (c, W, H) => { c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, g.big, W / 2, H / 2, W * .98, H * .95, `$px ${FONT}`); }) })); m.renderOrder = 4; group.add(m); }
  // лицо и корма
  if (S.axles.length) { const arch = g.wheel + .14; F.stop = S.zF - Math.max(...S.axles) - arch; R.stop = Math.min(...S.axles) - S.zR - arch; }
  const face = cap => {
    const put = (mat, col, geo, x) => B(mat === 'turn' ? (x > 0 ? 'turnL' : 'turnR') : mat).add(geo, col);
    const polyGeo = (pts, off) => { const geo = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))), { depth: 1, bevelEnabled: false }), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), yy = P.getY(i), p = cap.at(x, yy).addScaledVector(cap.normal(x, yy), P.getZ(i) > .5 ? off + .028 : -.03); P.setXYZ(i, p.x, p.y, p.z); } geo.computeVertexNormals(); return geo; };
    const a = { batch: B, lower: L.lower, bumper: L.bumper,
      s: (m, c, x0, x1, ya, yb, off, n) => put(m, c, strip(cap, x0, x1, ya, yb, off, n), (x0 + x1) / 2),
      p: (m, c, x0, x1, ya, yb, off) => { put(m, c, strip(cap, x0, x1, ya, yb, off, 3), 1); put(m, c, strip(cap, -x1, -x0, ya, yb, off, 3), -1); },
      poly: (m, c, pts, off) => put(m, c, polyGeo(pts, off), 1),
      sym: (m, c, pts, off) => { put(m, c, polyGeo(pts, off), 1); put(m, c, polyGeo(pts.map(p => [-p[0], p[1]]).reverse(), off), -1); },
      disc: (m, c, x, yy, rx, r2, off, h = .05) => { for (const q of [1, -1]) { const N = cap.normal(q * x, yy), p = cap.at(q * x, yy).addScaledVector(N, off); put(m, c, new T.CylinderGeometry(1, 1, h, 16).rotateX(Math.PI / 2).scale(rx, r2, 1).applyQuaternion(new T.Quaternion().setFromUnitVectors(Z, N)).translate(p.x, p.y, p.z), q); } },
      round: (x, yy, r, ring, off = .05) => { a.disc(ring ? 'chrome' : 'trim', ring ? CHROME : '#2a2d2f', x, yy, r + .025, r + .025, off, .06); a.disc('lamp', '#ffffff', x, yy, r, r, off + .025, .03); },
      oval: (x, yy, w, h) => { a.disc('trim', '#2a2d2f', x, yy, w + .025, h + .025, .03, .06); a.disc('lamp', '#ffffff', x, yy, w, h, .05, .04); },
      turn: (x, yy, r) => a.disc('turn', AMBER, x, yy, r, r, .04, .05),
      text: (str, x0, x1, ya, yb, col, bg, off) => group.add(new T.Mesh(strip(cap, x0, x1, ya, yb, off, 8), new T.MeshLambertMaterial({ map: tex(512, Math.round(512 * (yb - ya) / (x1 - x0)), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, str, W / 2, H / 2 + 3, W * .92, H * .9, `bold $px ${FONT}`); }) }))) };
    return a; };
  const plate = ({ ussr: '45-84 ПАЗ', n90: 'о 320 ПА 77' })[spec.era] || 'А 672 ЗП 77';
  if (!F.open && !S.upper) {
    g.zF = S.zF; const a = face(F), b = B('inner'), t = B('trim'), G = F.o.glass; FACES[g.face].draw(a, g);
    { // номер садится на саму морду: меряем, где под ним поверхность, и ставим ровную табличку вплотную
      const old = strip(F, -.26, .26, s + .02, s + .13, .16, 8); old.computeBoundingBox(); const zo = old.boundingBox.max.z, tm = Object.keys(parts).filter(n => !parts[n].empty).map(n => new T.Mesh(parts[n].geo(), new T.MeshBasicMaterial({ side: 2 }))), rc = new T.Raycaster(), hit = (x, yy) => { rc.set(V(x, yy, S.zF + 3), V(0, 0, -1)); const h = rc.intersectObjects(tm, false)[0]; return h ? h.point.z : null; };
      const look = y0 => { const P = []; for (const yy of [y0 + .004, y0 + .055, y0 + .106]) for (const x of [-.25, 0, .25]) { const z = hit(x, yy); if (z === null) return null; P.push(z); } const hi = Math.max(...P); return { y: y0, hi, gap: hi - Math.min(...P) }; }, here = look(s + .02);
      if (here && zo - here.hi > -.02 && zo - here.hi < .045) a.text(plate, -.26, .26, s + .02, s + .13, '#151515', '#f3c318', .16);
      else { const Q = []; for (let y0 = s - .02; y0 < s + .36; y0 += .02) { const q = look(y0); if (q) Q.push(q); } const top = Math.max(...Q.filter(q => q.y < s + .22).map(q => q.hi)); let best = null; for (const q of Q) if (q.hi - q.gap > top - .12 && (!best || q.gap + (q.y - s) * .08 < best.gap + (best.y - s) * .08 - .002)) best = q; best = best || here || { y: s + .02, hi: S.zF, gap: .02 };
        const d = best.gap + .016, pl = new T.Mesh(new T.PlaneGeometry(.52, .112), new T.MeshLambertMaterial({ map: tex(512, 110, (c, W, H) => { c.fillStyle = '#f3c318'; c.fillRect(0, 0, W, H); c.strokeStyle = '#151515'; c.lineWidth = 6; c.strokeRect(5, 5, W - 10, H - 10); c.fillStyle = '#151515'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, plate, W / 2, H / 2 + 3, W * .88, H * .8, `bold $px ${FONT}`); }) })), fr = new T.Mesh(new T.BoxGeometry(.545, .135, d), M.trim); fr.geometry.setAttribute('color', new T.Float32BufferAttribute(new Array(72).fill(.09), 3)); pl.position.set(0, best.y + .056, best.hi + .017); fr.position.set(0, best.y + .056, best.hi + .014 - d / 2); group.add(fr, pl); api.plateGap = [zo - (here ? here.hi : 0), best.gap]; }
      old.dispose(); for (const m of tm) { m.geometry.dispose(); m.material.dispose(); }
    }
    const [b0, b1] = g.board, bw = clamp((b1 - b0) * 6.4, .8, 1.5), low = g.boardX, bx = low || 0, bo = low ? -.085 : 0; // boardX: табличка стоит за лобовым стеклом внизу, со стороны дверей
    api.board = new T.Mesh(strip(F, bx - bw / 2, bx + bw / 2, b0 + .01, b1 - .01, .05 + bo, 8), M.board); group.add(api.board); { const w = .44, h = .165, x = -(F.o.gw || hw - .2) + .14, y = F.o.glass[0] + .07; api.order = new T.Mesh(strip(F, x, x + w, y, y + h, .045, 6), M.order); api.order.visible = false; group.add(api.order); } { const q = strip(F, bx - bw / 2 - (low ? .012 : .04), bx + bw / 2 + (low ? .012 : .04), b0 - (low ? 0 : .02), b1 + (low ? 0 : .02), .035 + bo, 8); if (low) api.board.add(new T.Mesh(q, new T.MeshLambertMaterial({ color: '#121415' }))); else t.add(q, '#121415'); }
    api.mirrorPts = []; for (const q of [1, -1]) { const x = q * hw, z = S.zF - F.edge(1.6) + .08;
      if (g.mirrors === 'old') { t.box(.26, .02, .02, x + q * .12, g.belt + .32, z, '#24272a', 0, -q * .5); t.box(.17, .3, .05, x + q * .24, g.belt + .28, z + .1, '#1d2022'); api.mirrorPts.push([x + q * .24, g.belt + .28, z + .03, .18, .3, q]); }
      if (g.mirrors === 'truck') { for (const h of [g.winTop, g.belt + .15]) t.box(.3, .025, .025, x + q * .14, h, z, '#24272a', 0, -q * .5); t.box(.2, .56, .07, x + q * .29, g.belt + .48, z + .12, '#1d2022'); api.mirrorPts.push([x + q * .29, g.belt + .48, z + .04, .19, .5, q]); }
      if (g.mirrors === 'ear') { const p = F.at(q * (hw - .25), g.top - .05); t.at(new T.CapsuleGeometry(.045, .42, 3, 6), '#1d2022', p.x + q * .1, p.y - .03, p.z + .16, Math.PI / 2 + .5, 0, 0); t.box(.2, .42, .1, p.x + q * .14, p.y - .34, p.z + .36, '#1d2022'); api.mirrorPts.push([p.x + q * .14, p.y - .34, p.z + .26, .19, .38, q]); } }
    // место водителя
    CAB.build({ spec, g, F, M, B, group, api, S, strip, body: sitGeo(false, true), legs: legGeo, head: handGeo(true), dash: G[0] - .05, dz: S.zF - F.edge(1.4) }); if (g.teach) TEACH.build({ g, F, R, M, B, group, api, S, strip, V, body: sitVest, legs: legGeo, head: sitHead, X0: .62, K: { seat: '#33404f' } });
  }
  if (!R.open && !S.upper) {
    const a = face(R); a.s('trim', L.bumper, -hw, hw, s - .02, s + .17, .08);
    if (g.tail === 'round') { a.disc('chrome', CHROME, .85, s + .42, .095, .095, .03); a.disc('brake', '#ffffff', .85, s + .42, .075, .075, .05); a.disc('turn', AMBER, .85, s + .64, .065, .065, .04); }
    if (g.tail === 'old') { a.p('trim', '#222222', .7, 1.12, s + .3, s + .5, .015); a.p('brake', '#ffffff', .72, .9, s + .32, s + .48, .035); a.p('turn', AMBER, .92, 1.1, s + .32, s + .48, .035); }
    if (g.tail === 'vert') { a.p('trim', '#1b1d1e', .95, 1.13, s + .3, s + .92, .015); for (const k of [0, 1]) a.disc('brake', '#ffffff', 1.04, s + .4 + k * .4, .07, .07, .03); a.disc('turn', AMBER, 1.04, s + .6, .065, .065, .03); }
    if (g.tail === 'led') { a.p('brake', '#ffffff', 1.08, 1.13, s + .3, s + 1.2, .03); a.p('brake', '#ffffff', .7, 1.12, s + 1.17, s + 1.21, .03); a.p('turn', AMBER, .98, 1.02, s + .35, s + .8, .03); }
    if (g.tail === 'round') a.disc('rev', '#ffffff', .6, s + .42, .07, .07, .04); else if (g.tail === 'old') { a.p('trim', '#222222', .52, .69, s + .3, s + .5, .015); a.p('rev', '#ffffff', .54, .67, s + .32, s + .48, .035); } else if (g.tail === 'vert') { a.p('trim', '#1b1d1e', .76, .93, s + .3, s + .46, .015); a.p('rev', '#ffffff', .78, .91, s + .32, s + .44, .035); } else a.p('rev', '#ffffff', .72, .94, s + .32, s + .4, .03);
    if (g.hearse) { // задний люк под окном: створка поднимается вверх, за ней тёмный проём
      const y0 = s + .4, y1 = g.belt - .04, w = .47; B('trim').add(strip(R, -w - .03, w + .03, y0 - .03, y1 + .03, .012, 6), '#c9b98c'); B('trim').add(strip(R, -w, w, y0, y1, .02, 6), '#0d0e0f');
      const hz = R.at(0, y1).z - .035, leaf = new T.Group(), hb = new Batch(); hb.add(strip(R, -w, w, y0, y1, .04, 6).translate(0, -y1, -hz), L.lower); hb.box(.26, .03, .04, 0, y0 - y1 + .09, -.05 + (R.at(0, y0).z - R.at(0, y1).z), '#c9ced1'); leaf.add(hb.mesh(M.trim, true)); leaf.position.set(0, y1, hz); group.add(leaf);
      api.setHatch = t => { leaf.rotation.x = t * 1.75; }; api.hatchAt = V(0, y0, S.zR); }
    if (!g.deck) a.s('brake', '#ffffff', -.18, .18, g.top - .02, g.top + .03, .03, 3); a.text(plate, -.26, .26, s + .22, s + .33, '#151515', '#f3c318', .02);
    api.exhaust = V(hw * .5, .35, S.zR - .1); api.exhaustGroup = group;
  }

  for (const n in parts) if (!parts[n].empty) { const m = parts[n].mesh(M[n], n === 'trim' || n === 'inner', true); if (n === 'glass') m.renderOrder = 2; group.add(m); }
  // колёса
  S.axles.forEach((a, i) => { for (const q of [1, -1]) {
    const w = new T.Group(), b = new Batch(), wd = i === 0 ? .44 : .28, r = g.wheel, q2 = Math.PI / 2;
    b.at(new T.CylinderGeometry(r, r, wd, 18), '#1d1e1f', 0, 0, 0, 0, 0, q2); b.at(new T.CylinderGeometry(r * .6, r * .6, wd + .02, 12), old ? '#c9c6ba' : '#a9b0b4', 0, 0, 0, 0, 0, q2); b.at(new T.CylinderGeometry(r * .24, r * .24, wd + .07, 8), '#5f6467', 0, 0, 0, 0, 0, q2);
    for (let k = 0; k < 6; k++) { const e = k / 6 * Math.PI * 2; b.box(wd + .035, .05, .05, 0, Math.cos(e) * r * .44, Math.sin(e) * r * .44, '#3c4042'); }
    if (g.tread) for (let k = 0; k < 14; k++) { const e = k / 14 * Math.PI * 2; b.box(wd + .02, .05, .09, 0, Math.cos(e) * r, Math.sin(e) * r, '#1d1e1f', e); }
    const m = b.mesh(M.trim, true); w.add(m); w.position.set(q * (hw - wd / 2 - .03), r, a); (S.wheelRoot || group).add(w); api.wheels.push({ g: w, spin: m, r, steer: !!S.steer && a !== 0, k: S.steer && i < S.axles.length - 1 ? a / g.wb : undefined });
  } });
}

/* ---------- Автобус целиком ---------- */
function build(id, liveryId) {
  if (CFG.BUSES[id].car) return NIVA.build(id, liveryId);
  if (CFG.BUSES[id].own) { const c = CFG.BUSES[id], was = NIVA.now; NIVA.now = c.city; const b = NIVA.build(c.own, c.paint), q = b.spec; NIVA.now = was; b.spec = Object.assign({}, c, { vmax: q.vmax, acc: q.acc }); return b; } // глава сюжета на личной машине
  const spec = CFG.BUSES[id], L = liveryId && typeof liveryId === 'object' ? liveryId : CFG.LIVERIES[spec.liveries.includes(liveryId) ? liveryId : spec.liveries[0]], g = JSON.parse(JSON.stringify(spec.g));
  if (g.lift) { for (const k of ['skirt', 'floor', 'belt', 'winTop', 'top']) g[k] += g.lift; g.board = g.board.map(v => v + g.lift); for (const c of [g.front, g.rear]) { c.glass = c.glass.map(v => v + g.lift); c.prof.forEach(p => p[0] += g.lift); } }
  const DS = T.DoubleSide, vc = o => new T.MeshPhongMaterial(Object.assign({ vertexColors: true, specular: 0x222222, shininess: 30 }, o));
  const M = {
    paint: new T.MeshPhongMaterial({ side: DS, specular: 0x3a3a3a, shininess: 55 }), walls: [], lining: new T.MeshLambertMaterial({ color: CAB.wall(spec.era), side: DS }), liningF: new T.MeshLambertMaterial({ color: CAB.wall(spec.era), side: T.BackSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), trim: vc({ side: DS }), inner: new T.MeshLambertMaterial({ vertexColors: true, side: DS }), rail: new T.MeshLambertMaterial({ color: '#e8b71a' }),
    chrome: vc({ specular: 0xffffff, shininess: 90, emissive: 0x2a2d30, side: DS }),
    glass: new T.MeshPhongMaterial({ userData: { pane: 1 }, color: '#22353d', transparent: true, opacity: .5, specular: 0xbfd6e0, shininess: 90, side: DS, depthWrite: false }),
    wind: new T.MeshPhongMaterial({ color: '#2a4049', transparent: true, opacity: .42, specular: 0xd6e8f0, shininess: 100, side: DS, depthWrite: false }),
    lamp: new T.MeshPhongMaterial({ color: '#dfe6ea', emissive: '#fff2cf', emissiveIntensity: .12, side: DS }), drl: new T.MeshBasicMaterial({ color: g.led || '#ffffff', side: DS }),
    turnL: new T.MeshPhongMaterial({ color: '#c96a14', emissive: '#ff8a1c', emissiveIntensity: 0, side: DS }), brake: new T.MeshPhongMaterial({ color: '#a81616', emissive: '#ff1a1a', emissiveIntensity: .1, side: DS }),
    rev: new T.MeshPhongMaterial({ color: '#cfd4d6', emissive: '#ffffff', emissiveIntensity: 0, side: DS }), glow: new T.MeshBasicMaterial({ color: '#8d8a80', side: DS }),
    people: new T.MeshLambertMaterial({ vertexColors: true }), board: new T.MeshBasicMaterial({ color: '#ffffff' }), board2: new T.MeshBasicMaterial({ color: '#ffffff' }), board3: new T.MeshBasicMaterial({ color: '#ffffff' }), order: new T.MeshBasicMaterial({ color: '#ffffff' })
  };
  M.turnR = M.turnL.clone(); M.beaconL = new T.MeshPhongMaterial({ color: '#ff8a14', emissive: '#ff7a08', emissiveIntensity: 0, specular: 0xffffff, shininess: 90 }); M.beaconR = M.beaconL.clone();
  if (spec.signal) for (const m of [M.beaconL, M.beaconR]) { m.color.set('#2f6bff'); m.emissive.set('#2a63ff'); }
  M.walls.push(M.lining, M.liningF); const root = new T.Group(), body = new T.Group(); root.add(body);
  const api = { id, spec, livery: L, root, body, M, leaves: [], holdLeaves: [], holdZ: [], doorPts: [], riders: [], garlands: [], wheels: [],
    label(grp, str, w, h, p, ry, col, bg) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: tex(1024, Math.round(1024 * h / w), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, str, W / 2, H / 2 + 4, W * .94, H * .92, `bold $px ${FONT}`); }) })); m.position.copy(p); m.rotation.y = ry; grp.add(m); } };
  const top = { y: g.top, crown: g.crown }, zF = g.wb + g.fo, zR = zF - g.len;
  buildSection(spec, g, L, M, { zF, zR, front: makeCap(g.front, g.w, top, zF, 1), rear: g.trailer ? openCap(g.w, top, zR, -1) : makeCap(g.rear, g.w, top, zR, -1), doors: g.doors, axles: [0, ...(g.more || []), g.wb], roof: g.deck ? [] : g.roof, steer: true, wheelRoot: root }, body, api);
  if (g.deck) { // второй этаж: такая же секция без колёс и дверей, стоит на первой
    const u = Object.assign({}, g, g.deck), t2 = { y: u.top, crown: u.crown }; delete u.holds;
    buildSection(spec, u, Object.assign({}, L, { stripes: [] }), M, { upper: true, zF, zR, front: makeCap(u.front, g.w, t2, zF, 1), rear: makeCap(u.rear, g.w, t2, zR, -1), doors: [], axles: [], roof: g.roof }, body, api);
  }
  Object.assign(api, { len: g.len, zF, zR, wb: g.wb, w: g.w, g, height: g.deck ? g.deck.top + g.deck.crown : g.top + g.crown, fullLen: g.len });
  if (L.aero) { // «Аэроэкспресс»: белая звезда и надпись поверх окон, как на настоящих машинах
    const co = !!spec.coach, h = co ? 1.95 : 1.42, y = co ? 1.72 : (g.belt + g.winTop) / 2 - .02, Z = side => side < 0 && !co ? [g.doors[1].z + .72, g.doors[0].z - .68] : co ? [.6, 5.7] : [.9, 5.9];
    const put = (w, h, x, y, z, map) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false })); m.position.set(x * (g.w / 2 + .012), y, z); m.rotation.y = x * Math.PI / 2; m.renderOrder = 3; body.add(m); };
    for (const side of [1, -1]) { const [z0, z1] = Z(side), w = z1 - z0; if (co && side < 0 && g.doors[1]) { const d = g.doors[1], a = d.z + d.w / 2 + .1; put(h, h, side, y, z0 + h / 2, aeroTex(h, h, co, 0)); put(6 - a, .5, side, y - .42, (a + 6) / 2, tex(1024, Math.round(512 / (6 - a)), (c, W, H) => { c.fillStyle = '#ffffff'; c.textBaseline = 'middle'; c.textAlign = 'center'; fitText(c, 'аэроэкспресс', W / 2, H / 2, W * .97, H * .9, `bold $px ${FONT}`); })); } else put(w, h, side, y, (z0 + z1) / 2, aeroTex(w, h, co)); }
    if (co) for (const side of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(2.1, .45), new T.MeshLambertMaterial({ map: aeroTex(2.1, .45, false, true), transparent: true, depthWrite: false })); m.position.set(side * (g.w / 2 + .012), g.belt - .36, zR + 1.45); m.rotation.y = side * Math.PI / 2; m.renderOrder = 3; body.add(m); }
  }
  if (g.trailer) { // шарнирный узел: вторая секция, поворотный круг и меха из рамок
    const t = g.trailer, tr = new T.Group(), zH = zR - t.gap / 2; tr.position.z = zH; root.add(tr);
    const zf = -t.gap / 2, zr = zf - t.len; buildSection(spec, g, L, M, { zF: zf, zR: zr, front: openCap(g.w, top, zf, 1), rear: makeCap(g.rear, g.w, top, zr, -1), doors: t.doors, axles: [t.axle], roof: t.roof || [{ t: 'hatch', z: -2.6 }] }, tr, api);
    const rings = [], N = 13; for (let i = 0; i <= N; i++) { const big = i % 2, o = big ? 0 : .07, hw = g.w / 2 - .06 - o, y0 = g.skirt + .06 + o, y1 = g.top + g.crown * .55 - o, q = .1, sh = new T.Shape(), h = new T.Path(); sh.moveTo(-hw, y0); sh.lineTo(hw, y0); sh.lineTo(hw, y1 - .2); sh.lineTo(hw - .25, y1); sh.lineTo(-hw + .25, y1); sh.lineTo(-hw, y1 - .2); h.moveTo(-hw + q, y0 + q); h.lineTo(-hw + q, y1 - .2 - q); h.lineTo(hw - q, y1 - .2 - q); h.lineTo(hw - q, y0 + q); sh.holes.push(h); const m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .09, bevelEnabled: false }).translate(0, 0, -.045), new T.MeshLambertMaterial({ color: big ? '#4a4e50' : '#2a2d2f' })); m.castShadow = true; root.add(m); rings.push(m); }
    const disc = new T.Mesh(new T.CylinderGeometry(.95, .95, .05, 20), new T.MeshLambertMaterial({ color: '#7d8285' })); disc.position.set(0, g.floor, zH); root.add(disc);
    api.trailer = { group: tr, zH, axle: t.axle, zR: zr, set(rel) { tr.rotation.y = rel; const e = t.gap / 2 - .02, cx = -e * Math.sin(rel), cz = -e * Math.cos(rel); rings.forEach((m, i) => { const k = i / N; m.position.set(cx * k * k, 0, zH + e * (1 - k) ** 2 + cz * k * k); m.rotation.y = rel * k; }); } };
    api.trailer.set(0); api.fullLen = zF - (zH + zr);
  }
  // «рентген» кузова: видно салон или груз
  api.setXray = v => { for (const m of M.walls) { m.transparent = v; m.opacity = v ? .22 : 1; m.depthWrite = !v; m.needsUpdate = true; } };
  if (api.holdZ.length) { // чемоданы в люках: видно ровно столько, сколько положили
    const H = api.holdZ, top = g.holds[0].top, rows = top ? 3 : 2, N = H.length * 5 * rows, y0 = g.skirt + .13, w = (1.34 - .08) / 5, h = ((top || g.floor - .1) - y0 - .03) / rows, t = tex(64, 64, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 5; c.strokeRect(2, 2, 60, 60); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(13, 0, 6, 64); c.fillRect(45, 0, 6, 64); c.fillStyle = '#17191b'; c.fillRect(23, 8, 18, 6); });
    const im = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshLambertMaterial({ map: t }), N), m = new T.Matrix4(), C = ['#a5583a', '#3f6f9a', '#93303f', '#66794e', '#c79c56', '#555b62'], r = rng(5);
    for (let i = 0; i < N; i++) { const k = i % H.length, q = Math.floor(i / H.length), sw = w * (.84 + r() * .12), sh = h * (.8 + r() * .16); m.makeRotationY(-Math.PI / 2).scale(new T.Vector3(sw, sh, 1)).setPosition(-g.w / 2 - .0072, y0 + Math.floor(q / 5) * h + sh / 2, H[k] - .63 + w * (q % 5 + .5)); im.setMatrixAt(i, m); im.setColorAt(i, new T.Color(C[Math.floor(r() * C.length)])); }
    im.count = 0; im.frustumCulled = false; body.add(im); api.setBags = n => { im.count = Math.max(0, Math.min(N, n)); };
  } else api.setBags = () => {};
  api.hasHold = !!g.holds; api.setHold = t => { for (const f of api.holdLeaves) f(t); };
  api.setDoors = t => { for (const f of api.leaves) f(typeof t === 'number' ? t : t[f.dn]); }; // число — все двери сразу, массив — каждая сама
  api.doorOrder = api.doorPts.map((d, i) => [i, d.z + (d.group === body ? 0 : -50)]).sort((p, q) => q[1] - p[1]).map(p => p[0]);
  { const p = [g.roof.find(o => o.t === 'panto')][0]; api.pantoZ = p ? p.z : 0; }
  api.setBeacon = (l, r) => { M.beaconL.emissiveIntensity = l ? 2.2 : 0; M.beaconR.emissiveIntensity = r ? 2.2 : 0; }; api.hasBeacon = g.roof.some(o => o.t === 'beacon');
  api.hasGarland = !!L.garland; api.setGarland = v => { for (const f of api.garlands) f(v); }; api.setGarland(!(window.GAME && GAME.save && GAME.save.noGarland));
  const rear = () => { M.brake.emissiveIntensity = api.stopOn ? 2.4 : api.lit ? .5 : .1; M.brake.emissive.set(api.stopOn ? '#ff2618' : '#ff1a1a'); }; // габариты горят вместе с фарами, при торможении огни ярче
  api.setLights = on => { api.lit = on; M.lamp.emissiveIntensity = on ? 1.6 : .12; rear(); };
  api.setTurn = (l, r) => { M.turnL.emissiveIntensity = l ? 1.6 : 0; M.turnR.emissiveIntensity = r ? 1.6 : 0; };
  api.setReverse = v => { M.rev.emissiveIntensity = v ? 1.8 : 0; };
  /* Свет в салоне: плафоны, тёплые стены и окна, заметные снаружи в темноте */
  api.setSalon = (on, dark) => { api.salon = on; const k = on ? dark ? 1 : .2 : 0; M.glow.color.set(on ? '#fff3d6' : '#8d8a80'); M.inner.emissive.set('#e8cf9e'); M.inner.emissiveIntensity = k * .34; M.people.emissive.set('#a98e66'); M.people.emissiveIntensity = k * .34; M.glass.color.set(on && dark ? '#ffe2a6' : '#22353d'); M.glass.emissive.set('#ffcf7a'); M.glass.emissiveIntensity = on && dark ? .4 : 0; };
  api.setBrake = v => { api.stopOn = !!v; rear(); };
  api.setRiders = n => { const tot = api.riders.reduce((q, r) => q + r.max, 0); let k = spec.cap ? Math.ceil(n / spec.cap * tot) : 0; if (n > 0) k = Math.max(k, Math.min(n, tot)); for (const r of api.riders) r.ib.count = r.ih.count = r.il.count = Math.min(r.max, Math.round(k * r.max / tot)); };
  let paper = CAB.analog(spec) && !['liaz6213', 'liaz5292'].some(q => q === spec.id || q === spec.base); api.modern = () => { paper = false; }; // в нынешнем потоке у всех электронные табло; ЛиАЗ-6213 и 5292 с табло по просьбе
  api.setBoard = (num, text) => {
    const key = num + '|' + text; if (api._b === key) return; api._b = key; const own = paper && text === 'Заказной', put = (m, map) => { if (m.map) m.map.dispose(); m.map = map; m.needsUpdate = true; };
    put(M.board, own ? makeBoard('', '', true) : makeBoard(text, num, paper)); put(M.board2, makeBoard(text, num, paper, 640)); put(M.board3, makeNum(num, paper));
    if (api.order) { if (own && !M.order.map) put(M.order, makeOrder()); api.order.visible = own; if (g.boardX) api.board.visible = !own; } // листок в углу лобового стекла
  };
  api.setBoard('', spec.badge || spec.board || (g.cargo ? 'Почта страны' : g.hearse ? 'Ритуал' : g.school ? 'ДЕТИ' : ['work', 'wedding', 'tour'].includes(spec.mission) ? 'Заказной' : 'В парк'));
  api.setCabin = (v, lamp) => { M.wind.opacity = v ? .06 : .42; M.glass.opacity = v ? .16 : .5; api.driver.visible = !v || !!api.seat2; if (api.mentor) api.mentor.visible = !(v && api.seat2); for (const m of [M.lining, M.liningF]) { m.emissive.set(lamp ? '#ffe9c4' : '#6b7378'); m.emissiveIntensity = v ? lamp ? .42 : .22 : 0; } };
  api.dispose = () => { CAB.free(api.cab); KIT.dispose(root); };
  api.setBrake(false); if (api.setHatch) api.setHatch(0);
  return api;
}
window.BUS = { build, personBody, personHead };
})();
