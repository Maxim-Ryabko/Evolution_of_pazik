/* Мелкие помощники: сборщик геометрии, текстуры, случайные числа. */
(function () {
'use strict';
const T = THREE;
const _v = new T.Vector3(), _n = new T.Vector3(), _c = new T.Color(), _nm = new T.Matrix3();

/* Batch складывает много деталей в один меш с цветами в вершинах. */
class Batch {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  add(geo, color, m) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color;
    _c.set(color || '#ffffff'); if (m) _nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i); _n.fromBufferAttribute(N, i);
      if (m) { _v.applyMatrix4(m); _n.applyMatrix3(_nm).normalize(); }
      this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z);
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
    for (const k of [0, 1, 2, 0, 2, 3]) { const q = P[k]; this.p.push(q[0], q[1], q[2]); this.n.push(nx, 0, nz); this.c.push(_c.r, _c.g, _c.b); this.u.push(q[3], q[4]); }
    return this;
  }
  flat(cx, y, cz, w, d, color, ry = 0) { return this.at(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), color, cx, y, cz, 0, ry, 0); }
  get empty() { return !this.p.length; }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    return g;
  }
  mesh(mat, cast = false, recv = false) { const m = new T.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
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
/* Слово с красной первой буквой: «Индекс» */
function red1(c, s, x, y, col = '#e8261c') { const al = c.textAlign, ink = c.fillStyle, w = c.measureText(s).width, x0 = al === 'center' ? x - w / 2 : x; c.textAlign = 'left'; c.fillStyle = col; c.fillText(s[0], x0, y); c.fillStyle = ink; c.fillText(s.slice(1), x0 + c.measureText(s).width - c.measureText(s.slice(1)).width, y); c.textAlign = al; }
/* Свои знаки. «Еда»: миска, над которой завивается пар; «Лавка»: пакет с сердечком */
function bowl(c, x, y, r, col) { c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = .17; c.beginPath(); for (let i = 0; i <= 70; i++) { const u = i / 70, a = -.5 + u * Math.PI * 3.35, q = .06 + .5 * u; c.lineTo(.02 - Math.cos(a) * q, -.38 + Math.sin(a) * q); } c.stroke(); c.beginPath(); c.moveTo(-.95, .2); c.lineTo(.95, .2); c.bezierCurveTo(.9, .72, .55, .95, 0, .95); c.bezierCurveTo(-.55, .95, -.9, .72, -.95, .2); c.fill(); c.restore(); }
function sack(c, x, y, r, disc, ink) { c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = disc; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = ink; c.lineWidth = .1; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(-.26, -.25); c.bezierCurveTo(-.26, -.82, .26, -.82, .26, -.25); c.stroke(); c.beginPath(); c.moveTo(-.5, -.3); c.lineTo(.5, -.3); c.lineTo(.6, .58); c.lineTo(-.6, .58); c.closePath(); c.fill(); c.stroke(); c.fillStyle = disc; c.beginPath(); c.moveTo(0, .47); c.bezierCurveTo(-.5, .12, -.28, -.26, 0, -.02); c.bezierCurveTo(.28, -.26, .5, .12, 0, .47); c.fill(); c.restore(); }
/* Текст матрицей светодиодов */
function led(ctx, W, H, text, color, bg = '#0b0c0d', rows = 18, num = '') {
  const p = H / rows, cols = Math.floor(W / p);
  const o = canvas(cols, rows, c => { c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; const F = 'bold $px "Arial Narrow", Arial, sans-serif', n = num ? Math.round(rows * (.5 + num.length * .42)) : 0; if (num) fitText(c, num, n / 2, rows / 2 + 1, n - 2, Math.round(rows * .98), F); fitText(c, text, n + (cols - n) / 2, rows / 2 + 1, cols - n - 3, Math.round(rows * .84), F); });
  const d = o.getContext('2d').getImageData(0, 0, cols, rows).data;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    ctx.fillStyle = d[(y * cols + x) * 4 + 3] > 95 ? color : 'rgba(255,255,255,.05)';
    ctx.beginPath(); ctx.arc((x + .5) * p, (y + .5) * p, p * .42, 0, 7); ctx.fill();
  }
}
function dispose(o) { o.traverse(m => { if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose(); const l = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : []; for (const x of l) { if (x.map) x.map.dispose(); x.dispose(); } }); }

window.KIT = { Batch, canvas, tex, rng, clamp, lerp, damp, wrap, rr, fitText, red1, bowl, sack, led, dispose };
})();
