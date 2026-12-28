/* Мелкие помощники: сборщик геометрии, текстуры, случайные числа. */
(function () {
'use strict';
const T = THREE;
const _v = new T.Vector3(), _n = new T.Vector3(), _c = new T.Color(), _nm = new T.Matrix3();

/* Batch складывает много деталей в один меш с цветами в вершинах. */
class Batch {
  constructor(lit = 0) { this.p = []; this.n = []; this.c = []; this.u = []; this.l = []; this.lit = lit; }
  /* lit — собственный свет детали: 0 — только фары, 1 — станция. Потолок и стены чуть темнее пола */
  shade(nx, ny, nz) { const k = this.lit; return typeof k === 'number' ? k * (.8 + ny * .14 - Math.abs(nz) * .1) : k; }
  add(geo, color, m) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color;
    _c.set(color || '#ffffff'); if (m) _nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i); _n.fromBufferAttribute(N, i);
      if (m) { _v.applyMatrix4(m); _n.applyMatrix3(_nm).normalize(); }
      this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z); this.l.push(this.shade(_n.x, _n.y, _n.z));
      if (C && !color) this.c.push(C.getX(i), C.getY(i), C.getZ(i)); else this.c.push(_c.r, _c.g, _c.b);
      if (U) this.u.push(U.getX(i), U.getY(i)); else this.u.push(0, 0);
    }
    return this;
  }
  at(geo, color, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) {
    const sc = typeof s === 'number' ? new T.Vector3(s, s, s) : new T.Vector3(s[0], s[1], s[2]);
    return this.add(geo, color, new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), sc));
  }
  box(w, h, d, x, y, z, color, rx, ry, rz) { return this.at(new T.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz); }
  cyl(r1, r2, h, x, y, z, color, seg = 8, rx, ry, rz) { return this.at(new T.CylinderGeometry(r1, r2, h, seg), color, x, y, z, rx, ry, rz); }
  ball(r, x, y, z, color, det = 1, s = 1) { return this.at(new T.IcosahedronGeometry(r, det), color, x, y, z, 0, 0, 0, s); }
  /* Вертикальный прямоугольник лицом по нормали (nx, nz), uv = [u0, v0, u1, v1] */
  quad(cx, cy, cz, nx, nz, w, h, uv = [0, 0, 1, 1], color = '#ffffff') {
    const rx = nz * w / 2, rz = -nx * w / 2, y0 = cy - h / 2, y1 = cy + h / 2, [a, b, c, d] = uv;
    const P = [[cx - rx, y0, cz - rz, a, b], [cx + rx, y0, cz + rz, c, b], [cx + rx, y1, cz + rz, c, d], [cx - rx, y1, cz - rz, a, d]];
    _c.set(color);
    for (const k of [0, 1, 2, 0, 2, 3]) { const q = P[k]; this.p.push(q[0], q[1], q[2]); this.n.push(nx, 0, nz); this.l.push(this.shade(nx, 0, nz)); this.c.push(_c.r, _c.g, _c.b); this.u.push(q[3], q[4]); }
    return this;
  }
  /* Четырёхугольник по точкам против часовой стрелки; l — свет в каждой точке */
  face(a, b, c, d, color, l, uv = [0, 0, 1, 0, 1, 1, 0, 1]) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const q = Math.hypot(nx, ny, nz) || 1; nx /= q; ny /= q; nz /= q; _c.set(color);
    const P = [a, b, c, d];
    for (const k of [0, 1, 2, 0, 2, 3]) { const v = P[k]; this.p.push(v[0], v[1], v[2]); this.n.push(nx, ny, nz); this.c.push(_c.r, _c.g, _c.b); this.u.push(uv[k * 2], uv[k * 2 + 1]); this.l.push(l === undefined ? this.shade(nx, ny, nz) : typeof l === 'number' ? l : l[k]); }
    return this;
  }
  flat(cx, y, cz, w, d, color, ry = 0) { return this.at(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), color, cx, y, cz, 0, ry, 0); }
  get empty() { return !this.p.length; }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('lit', new T.Float32BufferAttribute(this.l, 1));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    return g;
  }
  mesh(mat, cast = false, recv = false) { const m = new T.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
}

/* Материал всей игры: фары светят по-настоящему, свет станций записан в вершинах, amb — свет вокруг вагона */
function mat(o = {}) {
  const amb = o.amb || { value: 0 }; delete o.amb; const m = new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, o));
  m.onBeforeCompile = s => {
    s.uniforms.uAmb = amb;
    s.vertexShader = 'attribute float lit; varying float vLit;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = lit;');
    s.fragmentShader = 'uniform float uAmb; varying float vLit;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat upN = dot(normal, (viewMatrix * vec4(0., 1., 0., 0.)).xyz);\ntotalEmissiveRadiance += diffuseColor.rgb * (vLit + uAmb * (.68 + .32 * upN));');
  };
  m.customProgramCacheKey = () => 'metro'; return m;
}
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function tex(w, h, draw, repeat) {
  const t = new T.CanvasTexture(canvas(w, h, draw)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
function rr(ctx, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function fitText(ctx, s, x, y, maxW, size, font) { do { ctx.font = font.replace('$', size); size -= 2; } while (ctx.measureText(s).width > maxW && size > 8); ctx.fillText(s, x, y); }
/* Текст матрицей светодиодов */
function led(ctx, W, H, text, color, bg = '#0b0c0d', rows = 18) {
  const p = H / rows, cols = Math.floor(W / p);
  const o = canvas(cols, rows, c => { c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, text, cols / 2, rows / 2 + 1, cols - 2, Math.round(rows * .92), 'bold $px "Arial Narrow", Arial, sans-serif'); });
  const d = o.getContext('2d').getImageData(0, 0, cols, rows).data;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    ctx.fillStyle = d[(y * cols + x) * 4 + 3] > 95 ? color : 'rgba(255,255,255,.05)';
    ctx.beginPath(); ctx.arc((x + .5) * p, (y + .5) * p, p * .42, 0, 7); ctx.fill();
  }
}
function dispose(o) { o.traverse(m => { if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose(); const l = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : []; for (const x of l) { if (x.map) x.map.dispose(); x.dispose(); } }); }

window.KIT = { mat, Batch, canvas, tex, rng, clamp, lerp, damp, wrap, rr, fitText, led, dispose };
})();
