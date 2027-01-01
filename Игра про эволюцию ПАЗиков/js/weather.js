/* Погода: ясно, облачно, дождь, гроза, снег, туман. Меняет небо, свет, видимость, сцепление с дорогой и стекло в кабине. */
(function () {
'use strict';
const T = THREE, { clamp, lerp } = KIT, N = 1100, BX = 46, BY = 20;
const K = { // sun — солнце, grey — серость неба, far — дальность, wet и white — дорога, rain/snow — осадки, grip — сцепление
  clear: { name: 'Ясно', icon: '☀', say: 'Распогодилось', sun: 1, grey: 0, dim: 1, far: 1, wet: 0, white: 0, rain: 0, snow: 0, grip: 1 }, cloud: { name: 'Облачно', icon: '☁', say: 'Небо затянуло', sun: .45, grey: .65, dim: .93, far: .85, wet: 0, white: 0, rain: 0, snow: 0, grip: 1 },
  rain: { name: 'Дождь', icon: '☂', say: 'Пошёл дождь. Дорога скользкая, дворники: O', sun: .22, grey: .85, dim: .8, far: .62, wet: 1, white: 0, rain: .6, snow: 0, grip: .8 }, storm: { name: 'Гроза', icon: 'ϟ', say: 'Началась гроза. Дорога скользкая, дворники: O', sun: .1, grey: 1, dim: .56, far: .5, wet: 1, white: 0, rain: 1, snow: 0, grip: .74 },
  snow: { name: 'Снег', icon: '❄', say: 'Пошёл снег. Тормозите заранее', sun: .4, grey: .85, dim: 1.02, far: .5, wet: 0, white: 1, rain: 0, snow: 1, grip: .6 }, fog: { name: 'Туман', icon: '≡', say: 'Опустился туман. Включите фары: L', sun: .25, grey: .95, dim: .95, far: .2, wet: .3, white: 0, rain: 0, snow: 0, grip: .94 }
}, IDS = Object.keys(K), F = ['sun', 'grey', 'dim', 'far', 'wet', 'white', 'rain', 'snow', 'grip'];
/* Что сказать при смене погоды: про фары и дворники — только если они ещё не включены */
const say = (k, st) => k === 'fog' && st && st.lights ? 'Опустился туман. Держите дистанцию' : (k === 'rain' || k === 'storm') && st && st.wip ? K[k].say.replace(/, дворники: O/, '') : K[k].say;
/* В некоторых поездках погода сама меняется только на подходящую: осенью на картошке ни снега, ни тумана */
const ONLY = { x_paz672: ['clear', 'cloud', 'rain'] }, allowed = () => { const m = window.GAME && GAME.task && GAME.task.m; if (!m || !CFG.MISSIONS) return IDS; for (const k in ONLY) if (m === CFG.MISSIONS[k]) return ONLY[k]; return m.weather || IDS; };
let kind = 'clear', auto = false, left = 90, cur = Object.assign({}, K.clear), rain, snow, P, flash = 0, bolt = 6, scene; const c = new T.Color(), g = new T.Color();
function init(sc) {
  scene = sc; P = Array.from({ length: N }, () => [Math.random() * BX, Math.random() * BY, Math.random() * BX, .8 + Math.random() * .4]); const mk = (k, m, L) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(N * k * 3), 3)); const o = L ? new T.LineSegments(q, m) : new T.Points(q, m); o.frustumCulled = false; o.visible = false; scene.add(o); return o; };
  rain = mk(2, new T.LineBasicMaterial({ color: '#dbe6ee', transparent: true, opacity: .42, depthWrite: false }), 1); snow = mk(1, new T.PointsMaterial({ color: '#ffffff', size: .11, transparent: true, opacity: .92, depthWrite: false }));
}
function set(k, now) { auto = k === 'auto'; if (auto) { left = 70 + Math.random() * 90; k = now ? Math.random() < .5 ? 'clear' : IDS[Math.floor(Math.random() * IDS.length)] : kind; } kind = K[k] ? k : 'clear'; if (now) for (const f of F) cur[f] = K[kind][f]; }
const grey = (col, base) => { c.set(base); const l = (c.r * .3 + c.g * .59 + c.b * .11); g.setRGB(l * .97, l, l * 1.05); return col.copy(c).lerp(g, cur.grey).multiplyScalar(cur.dim); };
function update(dt, cam, bus, st) {
  const q = 1 - Math.exp(-dt * .35); for (const f of F) cur[f] = lerp(cur[f], K[kind][f], q); if (auto) { const ok = allowed(); if (!ok.includes(kind)) { kind = ok[Math.floor(Math.random() * ok.length)]; for (const f of F) cur[f] = K[kind][f]; } }
  if (auto && (left -= dt) <= 0) { left = 100 + Math.random() * 110; const o = allowed().filter(x => x !== kind && !(kind === 'snow' && (x === 'rain' || x === 'storm')) && !(x === 'snow' && cur.wet > .5)); kind = Math.random() < .35 && kind !== 'clear' ? 'clear' : o[Math.floor(Math.random() * o.length)]; UI.toast(say(kind, st)); }
  const E = CITY.E, V = CITY.env, s = V.sky.material.uniforms; flash = Math.max(0, flash - dt * 3.2); if (kind === 'storm' && (bolt -= dt) <= 0) { bolt = 7 + Math.random() * 12; flash = 1; setTimeout(() => SND.thunder(), 700 + Math.random() * 1500); } const fl = flash > .55 || flash > .1 && flash < .3 ? 1 : 0;
  grey(s.a.value, E.sky[0]); grey(s.b.value, E.sky[1]); grey(s.f.value, E.fog); if (cur.white > .02) for (const k of ['a', 'b', 'f']) s[k].value.lerp(g.set(CITY.dark ? '#39424f' : '#dfe5ea'), cur.white * .4); if (fl) for (const k of ['a', 'b', 'f']) s[k].value.lerp(g.set('#dfe8ff'), .55); scene.fog.color.copy(s.f.value); scene.fog.near = E.fogNear * cur.far * cur.far; scene.fog.far = E.fogFar * cur.far;
  V.sun.intensity = E.sunI * cur.sun; V.hemi.intensity = E.hemi[2] * lerp(1, 1.18, cur.grey) * lerp(1, cur.dim, .8) + fl * 3; V.clouds.material.opacity = V.cloudA * (1 - cur.grey * .75); V.stars.visible = CITY.dark && cur.grey < .4;
  V.mats.ground.color.setRGB(1, 1, 1).lerp(g.set('#7f8a94'), cur.wet * .75); const w = cur.white * (CITY.dark ? .3 : 1); V.mats.ground.emissive.set('#7d8893').multiplyScalar(w * .85); for (const m of V.mats.wet || []) { m.color.copy(V.mats.ground.color); m.emissive.copy(V.mats.ground.emissive); } for (const t of V.trees) { t.material.emissive.set('#8f9aa3').multiplyScalar(w * .6); }
  fall(rain, cur.rain, dt, cam, bus, st, true); fall(snow, cur.snow, dt, cam, bus, st, false); SND.rain(cur.rain * (st.cab ? .6 : 1));
}
function fall(o, k, dt, cam, bus, st, line) {
  o.visible = k > .04 && !(CITY.roof && CITY.roof(cam.position.x, cam.position.z, cam.position.y)); if (!o.visible) return; /* под мостом сухо */ const n = Math.round(N * Math.min(1, k)), a = o.geometry.attributes.position, A = a.array, X = cam.position.x, Y = cam.position.y, Z = cam.position.z, sn = Math.sin(st.h), cs = Math.cos(st.h), hw = bus.w / 2 + .05, top = bus.spec.g.top + .15, tm = performance.now() * .001, mod = (v, m) => ((v % m) + m) % m;
  for (let i = 0; i < n; i++) { const p = P[i]; p[1] -= dt * (line ? 21 : 1.9) * p[3]; const x = X - BX / 2 + mod(p[0] - X + (line ? 0 : Math.sin(tm + i) * .7), BX), z = Z - BX / 2 + mod(p[2] - Z, BX); let y = Y - BY * .45 + mod(p[1] - Y, BY); const dx = x - st.x, dz = z - st.z, al = dx * sn + dz * cs, la = dx * cs - dz * sn; if (y < top + st.y && al > bus.zR && al < bus.zF + .1 && Math.abs(la) < hw || y < 0) y = -40; if (line) { const j = i * 6; A[j] = A[j + 3] = x; A[j + 1] = y; A[j + 4] = y - .75; A[j + 2] = A[j + 5] = z; } else { const j = i * 3; A[j] = x; A[j + 1] = y; A[j + 2] = z; } } a.needsUpdate = true; o.geometry.setDrawRange(0, n * (line ? 2 : 1));
}
window.WX = { init, set, update, K, IDS, get grip() { return cur.grip; }, get rain() { return cur.rain; }, get snow() { return cur.snow; }, get kind() { return kind; }, get auto() { return auto; }, label: k => k === 'auto' ? 'Меняется сама' : K[k].name, icon: k => k === 'auto' ? '⟳' : K[k].icon, next: k => { const L = ['auto', ...IDS]; return L[(L.indexOf(k) + 1) % L.length]; } };
})();
