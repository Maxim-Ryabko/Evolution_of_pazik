/* Время года: летом всё зелёное, осенью листва желтеет, трава выгорает, на ней лежат листья, в воздухе листопад.
   Ели и сосны не желтеют. В сюжете время года берётся из даты главы, на обычных рейсах выбирает игрок. */
(function () {
'use strict';
const T = THREE, { lerp } = KIT, U = { uFall: { value: 0 } }, N = 260, B = 44, H = 13, done = new WeakSet();
const K = { auto: ['Меняется само', '⟳'], summer: ['Лето', '☘'], autumn: ['Осень', '☙'] }, IDS = Object.keys(K);
let now = 'summer', lvl = 0, P = null, pts = null, t = 0, next = Math.random() < .5;
const patch = (m, key, decl, vert, frag) => { if (done.has(m)) return; done.add(m); const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old.call(m, s, r); Object.assign(s.uniforms, U); s.vertexShader = 'uniform float uFall;\n' + decl + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert); if (frag) s.fragmentShader = 'uniform float uFall;\n' + decl + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + frag); }; m.customProgramCacheKey = () => 'fall-' + key; m.needsUpdate = true; };
/* Крона: цвет у каждого дерева свой, по его месту. Ствол темнее кроны, по этому его и отличаем */
const CROWN = `#if defined(USE_INSTANCING) && defined(USE_COLOR)
  { vec2 q = instanceMatrix[3].xz; float a = fract(sin(dot(q, vec2(12.99, 78.23))) * 43758.55), lum = dot(color.rgb, vec3(.3, .59, .11));
    vec3 c = a < .5 ? mix(vec3(.62, .36, .035), vec3(.72, .46, .06), a * 2.) : a < .76 ? vec3(.56, .2, .03) : a < .88 ? vec3(.36, .07, .03) : vec3(.27, .3, .05);
    vColor.rgb = mix(vColor.rgb, c * (.55 + .5 * lum), uFall * smoothstep(.4, .6, lum)); }
#endif`;
const GRASS = `#ifdef USE_COLOR
  { vec3 c = vColor.rgb; float g = smoothstep(.02, .09, c.g - c.r) * smoothstep(.05, .14, c.g - c.b); vGr = g; vColor.rgb = mix(c, c * vec3(1.5, .96, .7), g * uFall); vWp = (modelMatrix * vec4(position, 1.)).xz; }
#endif`;
const LEAVES = `#ifdef USE_COLOR
  if (uFall * vGr > .3) { vec2 w = vWp / .42, i = mod(floor(w), 997.), f = fract(w) - .5; float a = fract(sin(dot(i, vec2(12.99, 78.23))) * 4375.85), b = fract(a * 71.7), big = .5 + .5 * sin(vWp.x * .11) * sin(vWp.y * .13 + 1.7), d = length(f - vec2(a - .5, b - .5) * .5), e = fwidth(w.x) + fwidth(w.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, b < .55 ? vec3(.58, .33, .04) : vec3(.42, .13, .03), step(a, .12 + .4 * big) * smoothstep(.24, .16, d) * (1. - smoothstep(.5, 1.6, e))); }
#endif`;
function adopt() {
  const V = CITY.env, c = new T.Color(), h = {}; for (const m of V.trees) { if (!m.instanceColor || done.has(m.material)) continue; m.getColorAt(0, c); if (c.getHSL(h).h < .33) patch(m.material, 'crown', '', CROWN); }
  for (const m of [V.mats.ground].concat(V.mats.wet || [])) if (m && m.vertexColors) patch(m, 'grass' + (m.map ? 'm' : ''), 'varying float vGr; varying vec2 vWp;\n', GRASS, LEAVES);
}
function air(sc) {
  P = Array.from({ length: N }, () => [Math.random() * B, Math.random() * H, Math.random() * B, .7 + Math.random() * .6, Math.random() * 6.3]); const g = new T.BufferGeometry(), c = new Float32Array(N * 3), k = new T.Color(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3)); P.forEach((p, i) => { k.set(['#d9a032', '#c9762c', '#a8482c', '#e0b84a'][i % 4]).toArray(c, i * 3); }); g.setAttribute('color', new T.BufferAttribute(c, 3));
  pts = new T.Points(g, new T.PointsMaterial({ size: .13, vertexColors: true })); pts.frustumCulled = false; pts.visible = false; sc.add(pts);
}
const MON = /сентябр|октябр|ноябр/i, other = /январ|феврал|март|апрел|ма[йя]\b|июн|июл|август|декабр/i;
/* Глава с датой: берём первый названный месяц, иначе лето. Остальные поездки идут по выбору игрока */
function pick(mission) { const m = mission && CFG.MISSIONS[mission], s = m && [m.text].filter(x => typeof x === 'string').join(' '); if (m && m.story) return !MON.test(s) ? 'summer' : /октябр|ноябр/i.test(s) ? 'autumn' : 'early'; if (mission === 'x_paz672') return 'autumn'; if (s && MON.test(s)) return 'autumn'; if (s && other.test(s)) return 'summer'; const k = GAME.save.season || 'auto'; if (k !== 'auto') return k; next = !next; return next ? 'autumn' : 'summer'; }
function set(k) { now = k === 'autumn' || k === 'early' ? 'autumn' : 'summer'; lvl = U.uFall.value = k === 'autumn' ? 1 : k === 'early' ? .45 : 0; /* в первые дни сентября листва только начинает желтеть */ if (window.FOREST && FOREST.autumn) FOREST.autumn(U.uFall.value); }
function start(mission) { adopt(); set(pick(mission)); }
function update(dt, cam, sc, bus, st) {
  if (!pts) air(sc); U.uFall.value = lvl * (1 - .6 * WX.snow); // под снегом краски бледнее
  const on = now === 'autumn' && WX.snow < .25; pts.visible = on; if (!on) return; t += dt; const A = pts.geometry.attributes.position.array, X = cam.position.x, Y = cam.position.y, Z = cam.position.z, mod = (v, m) => ((v % m) + m) % m, wind = WX.rain > .3 ? 2.2 : 1, sn = bus ? Math.sin(st.h) : 0, cs = bus ? Math.cos(st.h) : 1, hw = bus ? bus.w / 2 + .1 : 0;
  for (let i = 0; i < N; i++) { const p = P[i]; p[1] -= dt * p[3] * 1.1; p[0] += dt * .9 * wind; const x = X - B / 2 + mod(p[0] - X + Math.sin(t * 1.3 + p[4]) * .9, B), z = Z - B / 2 + mod(p[2] - Z + Math.cos(t * 1.1 + p[4]) * .7, B); let y = Y - H * .5 + mod(p[1] - Y, H); if (bus) { const dx = x - st.x, dz = z - st.z, al = dx * sn + dz * cs; if (al > bus.zR - .2 && al < bus.zF + .3 && Math.abs(dx * cs - dz * sn) < hw) y = -40; } if (y < .1) y = -40; A[i * 3] = x; A[i * 3 + 1] = y; A[i * 3 + 2] = z; } pts.geometry.attributes.position.needsUpdate = true;
}
window.SEASON = { start, set, update, adopt, get now() { return now; }, label: k => K[k || 'auto'][0], icon: k => K[k || 'auto'][1], next: k => IDS[(IDS.indexOf(k || 'auto') + 1) % IDS.length] };
})();
