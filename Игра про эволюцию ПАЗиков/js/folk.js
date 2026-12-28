/* Жители Нового Города: разного роста, в разной одежде, по одному, парами и с детьми.
   Живут отдельно от прохожих города; только на зебре передаются обычному пешеходу из city.js, чтобы машины их пропускали. */
(function () {
'use strict';
const T = THREE, { Batch, clamp } = KIT, NC = NEWCITY, CAP = 460, STREET = Math.min(innerWidth, innerHeight) < 520 ? 62 : 120, NEAR = 175, FAR = 215, R = Math.random, pick = L => L[Math.floor(R() * L.length)], wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const M = {}, SK = ['#f0c8a4', '#e2b592', '#d9a681', '#c48f68', '#f3d3b5'], HAIR = ['#2b1f18', '#4a3526', '#7a5232', '#b98b4e', '#d8b878', '#1c1a1a', '#8f3f22'], GREY = ['#b9b7b0', '#d9d9d4', '#8f8d88'], KIDC = ['#e0a72e', '#d9503f', '#3f8fc4', '#5f9a4a', '#b0558a', '#f07f3c', '#6fb7b0'], COAT = ['#6b4a35', '#2f3a48', '#7a2430', '#4b5a3a', '#8a8378', '#c2a67e', '#33373b', '#56708a'], BRIGHT = ['#c9503f', '#2f6f9e', '#d9a53c', '#3f7f5a', '#b0558a', '#8a5aa0', '#e8e4da', '#4aa0a8'], PANTS = ['#2b3036', '#33506e', '#4a4640', '#6b6455', '#20242a', '#3d5a80'];
let ready = false, on = false, groups = [], spots = [], zones = [], shown = 0, night = 0;
const people = [];

/* ---------- Детали одежды: каждая деталь — один набор копий, цвет у каждого свой ---------- */
function part(k, f, o = {}) { const b = new Batch(); f(b); const m = new T.InstancedMesh(b.geo(), part.mat, o.n || CAP); m.frustumCulled = false; m.castShadow = !!o.sh; m.count = 0; m.setColorAt(0, new T.Color('#fff')); M[k] = m; part.root.add(m); }
function parts() {
  const w = '#ffffff', d = '#d6d6d6', blk = '#26282b';
  part('leg', b => { b.box(.145, .76, .17, 0, -.38, 0, w); b.box(.15, .1, .27, 0, -.79, .04, blk); }, { n: CAP * 2, sh: true });
  part('bare', b => { b.box(.11, .76, .12, 0, -.38, 0, w); b.box(.12, .08, .24, 0, -.8, .04, blk); }, { n: CAP * 2 });
  part('arm', b => { b.box(.1, .5, .13, 0, -.24, 0, d); }, { n: CAP * 2, sh: true });
  part('hand', b => { b.box(.085, .1, .1, 0, -.53, 0, w); }, { n: CAP * 2 });
  part('body', b => { b.box(.36, .56, .23, 0, 1.1, 0, w); b.box(.3, .06, .2, 0, 1.4, 0, w); }, { sh: true });
  part('coat', b => { b.box(.38, .56, .26, 0, 1.1, 0, w); b.box(.4, .36, .28, 0, .68, 0, d); b.box(.02, .84, .02, 0, .92, .142, '#6a6a6a'); b.box(.24, .07, .24, 0, 1.41, 0, d); });
  part('head', b => { b.box(.1, .1, .1, 0, 1.44, 0, d); b.ball(.135, 0, 1.575, .01, w, 2, [.92, 1.08, 1]); b.box(.03, .035, .03, 0, 1.565, .145, d); }, { sh: true });
  part('eyes', b => { for (const x of [-.045, .045]) b.box(.02, .022, .012, x, 1.595, .134, '#2b2320'); });
  part('short', b => { b.ball(.146, 0, 1.63, -.018, w, 2, [.96, .86, 1]); b.box(.25, .12, .1, 0, 1.56, -.1, w); });
  part('long', b => { b.ball(.15, 0, 1.63, -.018, w, 2, [.98, .9, 1]); b.box(.27, .34, .09, 0, 1.47, -.11, w); for (const x of [-.125, .125]) b.box(.04, .26, .12, x, 1.5, -.03, w); });
  part('bun', b => { b.ball(.146, 0, 1.63, -.02, w, 2, [.96, .88, 1]); b.ball(.07, 0, 1.68, -.16, w, 1); });
  part('tail', b => { b.ball(.146, 0, 1.63, -.018, w, 2, [.96, .88, 1]); b.box(.07, .3, .07, 0, 1.5, -.17, w, .25); });
  part('beard', b => { b.box(.17, .09, .07, 0, 1.49, .1, w); });
  part('skirt', b => { b.cyl(.17, .29, .46, 0, .68, 0, w, 10); }, { sh: true });
  part('gown', b => { b.cyl(.17, .36, .84, 0, .46, 0, w, 14); b.cyl(.36, .37, .04, 0, .06, 0, d, 14); }, { sh: true, n: 60 });
  part('tux', b => { b.box(.13, .4, .012, 0, 1.19, .12, '#f7f5ee'); for (const q of [-1, 1]) { b.box(.055, .42, .02, q * .075, 1.18, .122, '#0d0e10', 0, 0, q * .16); b.box(.055, .06, .025, q * .035, 1.365, .13, '#0d0e10', 0, 0, q * .3); } b.box(.03, .03, .03, 0, 1.365, .135, '#0d0e10'); for (const y of [1.08, 1.18, 1.28]) b.box(.014, .014, .012, 0, y, .13, '#0d0e10'); b.box(.06, .035, .012, .12, 1.27, .122, '#d9343a'); b.box(.365, .05, .235, 0, .86, 0, '#0d0e10'); }, { n: 60 });
  part('tie', b => { b.box(.11, .3, .012, 0, 1.24, .118, '#f1f1ec'); b.box(.04, .3, .015, 0, 1.2, .126, w); b.box(.05, .04, .02, 0, 1.36, .126, w); });
  part('scarf', b => { b.cyl(.13, .15, .09, 0, 1.43, 0, w, 10); b.box(.08, .3, .03, .07, 1.27, .13, w); });
  part('stripe', b => { b.box(.365, .07, .235, 0, 1.2, 0, w); b.box(.365, .07, .235, 0, 1.02, 0, w); });
  part('kerchief', b => { b.ball(.158, 0, 1.61, -.02, w, 2, [.98, .95, 1.02]); b.box(.16, .1, .05, 0, 1.45, .1, w); b.at(new T.ConeGeometry(.13, .2, 4), w, 0, 1.46, -.13, Math.PI, 0, 0); }, { n: 60 });
  part('beanie', b => { b.ball(.156, 0, 1.655, -.01, w, 2, [.98, .82, 1]); b.cyl(.152, .152, .06, 0, 1.63, -.005, d, 12); b.ball(.045, 0, 1.79, -.01, w, 1); });
  part('cap', b => { b.ball(.153, 0, 1.655, -.01, w, 2, [.98, .7, 1]); b.box(.2, .02, .14, 0, 1.645, .18, d); });
  part('hat', b => { b.cyl(.13, .145, .13, 0, 1.75, -.01, w, 14); b.cyl(.24, .24, .018, 0, 1.69, -.01, w, 16); b.cyl(.147, .147, .03, 0, 1.705, -.01, '#3a3a3a', 14); }, { n: 80 });
  part('pack', b => { b.box(.28, .38, .16, 0, 1.13, -.2, w); b.box(.2, .16, .05, 0, 1.04, -.3, d); for (const x of [-.12, .12]) b.box(.04, .42, .02, x, 1.18, .125, d); });
  part('purse', b => { b.box(.24, .18, .09, .27, .84, .02, w); b.box(.02, .62, .02, .16, 1.14, .125, w, 0, 0, .36); });
  part('bag', b => { b.box(.09, .3, .26, 0, -.78, 0, w); b.box(.095, .1, .27, 0, -.76, 0, '#f4f1e8'); b.box(.02, .14, .16, 0, -.58, 0, d); }, { n: 160 });
  part('case', b => { b.box(.09, .3, .42, 0, -.74, 0, w); b.box(.05, .05, .14, 0, -.57, 0, blk); }, { n: 60 });
  part('cane', b => { b.cyl(.014, .014, .8, 0, -.88, .02, '#6b4a2c', 5); b.box(.03, .03, .13, 0, -.5, .05, '#6b4a2c'); }, { n: 60 });
  part('flowers', b => { b.at(new T.ConeGeometry(.09, .3, 7), '#f1ebda', 0, -.52, .12, Math.PI - .5, 0, 0); for (let k = 0; k < 5; k++) b.ball(.05, Math.sin(k * 1.26) * .06, -.38, .2 + Math.cos(k * 1.26) * .06, w, 0); }, { n: 40 });
  part('balloon', b => { b.ball(.2, 0, 2.55, -.1, w, 2, [1, 1.15, 1]); b.cyl(.006, .006, 1.3, 0, 1.68, -.05, '#e8e8e4', 3, .08); }, { n: 40 });
  part('pram', b => { b.box(.44, .3, .66, 0, .72, .72, w); b.at(new T.CylinderGeometry(.33, .33, .44, 12, 1, false, 0, Math.PI), d, 0, .86, .86, 0, 0, Math.PI / 2); for (const x of [-.2, .2]) { for (const z of [.46, .98]) b.cyl(.13, .13, .05, x, .13, z, '#23282b', 10, 0, 0, Math.PI / 2); b.box(.03, .62, .03, x, .42, .72, '#8d9599', .6); b.box(.03, .03, .5, x, 1, .3, '#8d9599', .35); } b.box(.44, .03, .03, 0, 1.08, .08, '#23282b'); }, { n: 40, sh: true });
  part('brolly', b => { b.at(new T.ConeGeometry(.62, .26, 10, 1, true), w, .16, 2.12, .2); b.cyl(.012, .012, 1.1, .2, 1.62, .31, '#33383d', 5, -.2, 0, .08); }, { n: 200 });
}

/* ---------- Кто это ---------- */
const base = (h, o) => Object.assign({ h, skin: pick(SK), hair: pick(HAIR), top: 'body', col: pick(BRIGHT), legs: 'leg', leg: pick(PANTS), w: 1, add: [], x: 0, z: 0, a: 0, ph: R() * 6, side: 0, back: 0 }, o);
const man = o => base(.99 + R() * .15, Object.assign({ hd: pick(['short', 'short', 'short', 'cap']), w: .98 + R() * .14 }, o)), woman = o => base(.91 + R() * .12, Object.assign({ hd: pick(['long', 'long', 'tail', 'bun', 'short']), w: .86 + R() * .1 }, o)), kid = o => { const g = R() < .5; return base(.52 + R() * .24, Object.assign({ kid: true, hd: g ? pick(['tail', 'long', 'beanie']) : pick(['short', 'cap', 'beanie']), col: pick(KIDC), leg: pick(PANTS.concat(KIDC)), add: R() < .4 ? [['pack', pick(KIDC)]] : R() < .2 ? [['balloon', pick(KIDC)]] : [], legs: 'leg' }, o)); };
const casualM = () => { const p = man(); if (R() < .3) p.top = 'coat', p.col = pick(COAT); else if (R() < .3) p.add.push(['stripe', pick(BRIGHT)]); if (R() < .25) p.add.push(['pack', pick(COAT)]); if (R() < .2) p.add.push(['beard', p.hair]); return p; };
const casualW = () => { const p = woman(), t = R(); if (t < .4) { p.legs = 'bare'; p.leg = p.skin; p.add.push(['skirt', pick(BRIGHT.concat(COAT))]); } else if (t < .65) { p.top = 'coat'; p.col = pick(COAT.concat(['#b0483a', '#e8e4da'])); } if (R() < .6) p.add.push(['purse', pick(COAT)]); if (R() < .3) p.add.push(['scarf', pick(BRIGHT)]); return p; };
const tuxedo = () => man({ col: '#15171b', leg: '#15171b', hd: 'short', add: [['tux', '#ffffff']], v: 1.1 }), lady = () => { const c = pick(['#8e1f34', '#1f3f7a', '#14514a', '#5a2a6a', '#c9a24a', '#1b1c20']); return woman({ h: .97 + R() * .08, col: c, hd: pick(['bun', 'long']), legs: 0, bareArm: true, add: [['gown', c]], v: 1.1 }); };
const office = () => R() < .6 ? man({ col: pick(['#2b3342', '#3a3d42', '#4a5568', '#5a4a3c']), hd: 'short', add: [['tie', pick(['#8e1f34', '#2f5577', '#c98b2e', '#3f7f5a'])]], hand: R() < .7 ? ['case', pick(['#4a3020', '#1f2226'])] : 0, suit: true, v: 1.6 }) : woman({ col: pick(['#2b3342', '#6b7078', '#e8e4da', '#7a2430']), hd: pick(['bun', 'tail', 'short']), legs: 'bare', leg: '#d9b79c', add: [['skirt', pick(['#2b3342', '#33373b'])], ['purse', '#2b2320']], v: 1.5 });
const old = f => f ? woman({ h: .86 + R() * .07, w: 1.05, top: 'coat', col: pick(COAT), hd: 'kerchief', hat: pick(BRIGHT), hair: pick(GREY), hand: ['bag', pick(COAT)], v: .75 }) : man({ h: .92 + R() * .1, top: 'coat', col: pick(COAT), hd: 'hat', hat: pick(['#4a4640', '#6b5a45', '#2f3a48']), add: [['beard', '#d9d9d4']], hair: pick(GREY), hand: ['cane', '#ffffff'], v: .75 });
const shop = p => { if (!p.hand) p.hand = ['bag', pick(BRIGHT)]; return p; }, at = (p, s, b = 0) => { p.side = s; p.back = b; return p; };
const family = () => { const L = [], n = 1 + Math.floor(R() * 2.4); if (R() < .72) L.push(at(casualW(), -.45)); if (R() < .62 || !L.length) L.push(at(casualM(), L.length ? .75 : -.45)); L.push(at(kid({ hold: 1 }), .15, .02)); if (n > 1) L.push(at(kid(), L.length > 2 ? 1.35 : .75, .25)); if (n > 2) L.push(at(kid({ h: .74 + R() * .1 }), -1.05, .5)); if (R() < .5) shop(L[0]); return { L, v: .95 + R() * .2 }; };
const MIX = {
  street: [[24, () => ({ L: [casualM()] })], [24, () => ({ L: [casualW()] })], [20, family], [10, () => ({ L: [at(casualM(), .32), at(casualW(), -.32)] })], [9, () => ({ L: [office()] })], [5, () => ({ L: [at(tuxedo(), .36), at(lady(), -.36)] })], [2, () => ({ L: [tuxedo()] })], [6, () => ({ L: [old(R() < .6)] })], [3, () => ({ L: [at(old(false), .34), at(old(true), -.34)] })], [5, () => { const p = casualW(); p.push = true; p.add.push(['pram', pick(['#2f5577', '#7a2430', '#4b5a3a', '#8a8378'])]); return { L: [p], v: 1 }; }], [4, () => ({ L: [man({ col: pick(KIDC), leg: '#20242a', hd: pick(['short', 'cap']), run: true })], v: 2.7 })], [6, () => ({ L: [0, 1, 2].map(k => at((k % 2 ? casualW : casualM)(), (k - 1) * .62, k === 1 ? .1 : 0)).map(p => { p.add = p.add.filter(q => q[0] !== 'pack').concat([['pack', pick(BRIGHT)]]); return p; }) })]],
  mall: [[42, family], [18, () => ({ L: [shop(casualW())] })], [12, () => ({ L: [shop(casualM())] })], [14, () => ({ L: [at(shop(casualM()), .33), at(shop(casualW()), -.33)] })], [7, () => ({ L: [at(tuxedo(), .36), at(lady(), -.36)] })], [7, () => ({ L: [shop(old(true))] })]],
  city: [[70, () => ({ L: [office()] })], [16, () => ({ L: [at(office(), .35), at(office(), -.35)] })], [8, () => ({ L: [at(tuxedo(), .36), at(lady(), -.36)] })], [6, () => ({ L: [casualW()] })]]
};
MIX.park = [[45, family], [20, () => ({ L: [at(casualM(), .3), at(casualW(), -.3)] })], [15, () => ({ L: [old(true)] })], [10, MIX.street[9][1]], [10, MIX.street[10][1]]];
const make = k => { let t = 0; for (const q of MIX[k]) t += q[0]; t *= R(); for (const q of MIX[k]) if ((t -= q[0]) <= 0) return q[1](); return MIX[k][0][1](); };

/* ---------- Где ходят ---------- */
const EK = {}, okE = (a, b) => EK[a + '|' + b], bayS = {}, BR = 3.4;
const bayAt = (a, b, s) => { const q = bayS[a + '|' + b]; if (q === undefined) return 0; const d = Math.abs(s - q); return d < 13 ? BR : d < 23 ? BR * (1 - (d - 13) / 10) : 0; };
function plan() {
  for (const [a, b] of NC.E) { const k = a + '|' + b; if (/^[0-4],/.test(k) || k === '10,0|13,0') continue; EK[k] = EK[b + '|' + a] = 1; }
  for (const id in CFG.STOPS) { const e = CFG.STOPS[id]; if (e.neu) bayS[e.a + '|' + e.b] = e.t * CITY.edge(e.a, e.b).L; }
  for (const k in EK) { const [a, b] = k.split('|').map(q => q.split(',').map(Number)), L = CITY.edge(a, b).L; for (let s = 24; s < L - 24; s += 12) { const p = CITY.at(a, b, s, 11); spots.push({ a, b, s, x: p.x, z: p.z }); } }
  const Z = (kind, n, x0, x1, z0, z1, y, o) => zones.push(Object.assign({ kind, n, x0, x1, z0, z1, y, x: (x0 + x1) / 2, z: (z0 + z1) / 2, G: [] }, o));
  Z('mall', 20, MALL.X - 62, MALL.X + 62, 1.5, 7, .25, { doors: MALL.doors }); Z('mall', 6, MALL.X - 60, MALL.X + 60, 10.2, 12, .25);
  Z('park', 5, 666, 798, 88.2, 91.8, .29); Z('park', 3, 730.6, 734.4, 52, 128, .29); Z('city', 7, 1100, 1127, -46, 8, .25); Z('city', 6, 1212, 1232, 58, 128, .25); Z('park', 7, 862, 902, 565, 600, .29); Z('park', 4, 190, 194, 494, 520, .29);
}
/* Направо на ближайшем углу, оставаясь на своей стороне */
function turn(g) {
  const { a, b } = g, h = CITY.edge(a, b).h, n = g.dir > 0 ? b : a, from = g.dir > 0 ? a : b; let best = null, bv = 9;
  for (const m of CITY.nbrs(...n)) { if (m + '' === from + '') continue; const d = g.dir > 0 ? wrap(CITY.edge(n, m).h - h) : -wrap(CITY.edge(m, n).h - h); if (d < bv) { bv = d; best = m; } }
  if (!best || !okE(n, best)) return null;
  return g.dir > 0 ? { a: n, b: best } : { a: best, b: n };
}
const bad = (x, z) => { if (CITY.isStreet(x, z)) return true; for (const c of CITY.colliders) if (!c.off && Math.abs(c.x - x) < c.r + 1 && Math.abs(c.z - z) < c.r + 1 && CITY.inBox(c, x, z, .35)) return true; return false; };
function where(g) { const p = CITY.at(g.a, g.b, g.s, g.l + bayAt(g.a, g.b, g.s)); g.x = p.x; g.z = p.z; g.h = p.h + (g.dir < 0 ? Math.PI : 0); g.y = CITY.HE(g.a, g.b, g.s) + .13; }
function walk(g, dt) {
  if (g.ped) { const p = g.ped; g.x = p.x; g.z = p.z; g.h = p.h; g.moving = p.v > 0 && (p.x !== g.px || p.z !== g.pz); g.px = p.x; g.pz = p.z; g.y = CITY.HE(p.a, p.b, p.s) + (p.on ? .01 : .13); if (!p.x0) { Object.assign(g, { a: p.a, b: p.b, s: p.s, dir: p.dir, ped: null, cd: 20 }); g.slide = p.l; p.dead = true; } return; }
  g.moving = true; g.cd -= dt; g.s += g.v * g.dir * dt; const L = CITY.edge(g.a, g.b).L, n = g.dir > 0 ? g.b : g.a, d = g.dir > 0 ? L - g.s : g.s, round = n + '' === NC.ROUND;
  if (round && d < 47) { g.dir = -g.dir; where(g); return; }
  if (!round && g.cd <= 0 && d < 12.9 && d > 12.1 && CITY.nbrs(...n).length > 2) { g.cd = 2; if (R() < .4 && CITY.crowd.length < 205 && CITY.road(g.a, g.b)) { g.s = g.dir > 0 ? L - 12.5 : 12.5; g.ped = CITY.person({ st: 'walk', hide: true, a: g.a, b: g.b, s: g.s, dir: g.dir, l: g.l, x0: true, v: g.v, x: g.x, z: g.z, folk: true }); g.px = g.x; return; } }
  if (d < g.l) { const q = turn(g); if (!q) { g.dir = -g.dir; g.cd = 3; } else { const L2 = CITY.edge(q.a, q.b).L; g.a = q.a; g.b = q.b; g.s = g.dir > 0 ? g.l : L2 - g.l; g.cd = R() < .5 ? 0 : 8; } }
  const ox = g.x, oz = g.z; where(g); g.look = (g.look || 0) - dt; if (d > 14 && g.look <= 0 && (g.look = .4 + R() * .2) && CITY.isStreet(g.x, g.z)) { g.dir = -g.dir; g.s += g.v * g.dir; where(g); if (CITY.isStreet(ox, oz) && (g.lost = (g.lost || 0) + 1) > 4) { g.lost = 0; g.off = true; } return; } if (g.slide !== undefined) { const p = CITY.at(g.a, g.b, g.s, g.slide); g.x = p.x; g.z = p.z; g.slide += clamp(g.l - g.slide, -dt, dt); if (Math.abs(g.slide - g.l) < .05) g.slide = undefined; }
}
function aim(g, z) {
  if (z.doors && !g.inside && R() < .5) { const x = pick(z.doors); if (Math.abs(g.x - x) < 40) { g.tx = x + (R() - .5) * 1.6; g.tz = 1; g.next = () => { g.tx = g.x; g.tz = -3.4; g.next = () => { g.inside = 4 + R() * 14; }; }; return; } }
  for (let k = 0; k < 12; k++) { const x = clamp(g.x + (R() - .5) * 70, z.x0, z.x1), q = clamp(g.z + (R() - .5) * 60, z.z0, z.z1); let b = false; for (let i = 1; i <= 8 && !b; i++) b = bad(g.x + (x - g.x) * i / 8, g.z + (q - g.z) * i / 8); if (!b) { g.tx = x; g.tz = q; g.next = null; return; } }
  g.tx = g.x; g.tz = g.z; g.wait = 2;
}
function stroll(g, z, dt) {
  g.y = z.y; if (g.inside) { g.moving = false; g.inside -= dt; if (g.inside <= 0) { g.inside = 0; const x = pick(z.doors); g.x = x; g.z = -3.4; fresh(g, z.kind); g.tx = x; g.tz = 3; g.next = null; snap(g); } return; }
  if (g.wait > 0) { g.wait -= dt; g.moving = false; return; } const dx = g.tx - g.x, dz = g.tz - g.z, d = Math.hypot(dx, dz), v = g.v * dt; if (d <= v + .01) { g.x = g.tx; g.z = g.tz; const f = g.next; if (f) { g.next = null; f(); return; } g.wait = R() < .45 ? 2 + R() * 7 : 0; aim(g, z); return; } g.moving = true; g.h = Math.atan2(dx, dz); g.x += dx / d * v; g.z += dz / d * v;
}
function fresh(g, kind) { for (const p of g.L || []) { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); } const q = make(kind); g.L = q.L; g.v = q.v || Math.min(...q.L.map(p => p.v || 1.15 + R() * .45)); for (const p of g.L) people.push(p); }
function snap(g) { const c = Math.cos(g.h || 0), s = Math.sin(g.h || 0); for (const p of g.L) { p.x = g.x - c * p.side - s * p.back; p.z = g.z + s * p.side - c * p.back; p.a = g.h || 0; } }
/* Новое место: в стороне от игрока, но в пределах видимости */
function settle(g, pos, first) { const L = spots.filter(q => { const d = Math.hypot(q.x - pos.x, q.z - pos.z); return d < NEAR && d > (first ? 14 : 105); }); if (!L.length) { g.off = true; return; } const q = pick(L); if (g.ped) { g.ped.dead = true; g.ped = null; } g.slide = undefined; Object.assign(g, { off: false, a: q.a, b: q.b, s: q.s + R() * 10, dir: R() < .5 ? 1 : -1, l: pick([10, 10.4, 10.7, 12.5]), cd: R() * 10 }); fresh(g, 'street'); where(g); snap(g); }

/* ---------- Кадр ---------- */
const _r = new T.Matrix4(), _j = new T.Matrix4(), _m = new T.Matrix4(), _c = new T.Color(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3(), Y = new T.Vector3(0, 1, 0), cnt = {};
const lay = (k, m, c) => { const I = M[k], n = cnt[k] || 0; if (n >= I.instanceMatrix.count) return; I.setMatrixAt(n, m); I.setColorAt(n, _c.set(c)); cnt[k] = n + 1; };
function limb(x, y, a, b = 0) { _j.makeRotationFromEuler(limb.e.set(a, 0, b, 'XYZ')).setPosition(x, y, 0); return _m.multiplyMatrices(_r, _j); } limb.e = new T.Euler();
function draw(p, g, dt, far, rain) {
  const c = Math.cos(g.h), s = Math.sin(g.h), tx = g.x - c * p.side - s * p.back, tz = g.z + s * p.side - c * p.back, k = Math.min(1, dt * 3.4), ox = p.x, oz = p.z; p.x += (tx - p.x) * k; p.z += (tz - p.z) * k; const sp = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, .001); p.a += wrap((g.moving ? g.h : g.h + (p.hold ? 0 : p.side > 0 ? -.9 : p.side < 0 ? .9 : 0)) - p.a) * Math.min(1, dt * 5);
  p.amp = (p.amp || 0) + (Math.min(1, sp / 1) - (p.amp || 0)) * Math.min(1, dt * 6); p.ph += dt * (g.v * 4.3 / p.h) * (p.amp > .1 ? 1 : 0); const w = Math.sin(p.ph) * p.amp * (p.run ? .85 : .5), bob = Math.abs(Math.cos(p.ph)) * .03 * p.amp;
  _r.compose(_p.set(p.x, g.y + bob, p.z), p.lean ? _q.setFromEuler(limb.e.set(p.lean, p.a, 0, 'YXZ')) : _q.setFromAxisAngle(Y, p.a), _s.set(p.h * p.w, p.h, p.h * p.w)); shown++;
  if (p.legs) { lay(p.legs, limb(-.09, .84, w), p.leg); lay(p.legs, limb(.09, .84, -w), p.leg); } lay(p.suit ? 'coat' : p.top, _r, p.col);
  const push = p.push ? -1.15 : 0, up = rain && !p.kid && !p.push, al = p.arms ? p.arms[0] : push || -w * .8, ar = p.arms ? p.arms[1] : up ? -1.05 : push || (p.run ? w - .5 : w * .8), so = p.kid && p.hold ? .5 : 0; const sl = p.bareArm ? p.skin : p.col; let m = limb(-.235, 1.35, al, -.04); lay('arm', m, sl); if (!far) lay('hand', m, p.skin); if (p.hand && !push) lay(p.hand[0], limb(-.25, 1.35, al * .35, -.04), p.hand[1]); m = so ? limb(.235, 1.35, 0, 2.25) : limb(.235, 1.35, ar, p.arms && p.arms[1] < -2 ? .35 : .04); lay('arm', m, sl); if (!far) lay('hand', m, p.skin);
  let H = _r; if (p.kid) { H = kidHead.multiplyMatrices(_r, KH); } lay('head', H, p.skin); if (!far) lay('eyes', H, '#ffffff'); if (p.hd === 'cap' || p.hd === 'beanie' || p.hd === 'hat') { if (!far) lay('short', H, p.hair); lay(p.hd, H, p.hat || (p.hat = pick(BRIGHT))); } else lay(p.hd, H, p.hd === 'kerchief' ? p.hat : p.hair);
  for (const q of p.add) if (!far || 'skirt gown pram tux'.includes(q[0])) lay(q[0], q[0] === 'beard' ? H : _r, q[1]); if (up) lay('brolly', _r, p.um || (p.um = pick(COAT.concat(BRIGHT))));
}
const KS = 1.32, KH = new T.Matrix4().makeScale(KS, KS, KS).setPosition(0, 1.4 * (1 - KS), 0), kidHead = new T.Matrix4();
function clear() { for (const k in M) M[k].count = 0; for (const g of groups) if (g.ped) { g.ped.dead = true; g.ped = null; } }
function update(dt, pos) {
  if (!ready) return; const near = on && spots.length && (NC.zone(pos.x, pos.z) || pos.x > 540 && pos.x < 1420 && pos.z > -330 && pos.z < 760 || pos.x > -220 && pos.x < 560 && pos.z > 330 && pos.z < 700); part.root.visible = !!near; if (!near) { if (shown) { clear(); shown = 0; update.first = true; } return; }
  dt = Math.min(dt, .1); const first = update.first !== false, want = Math.round(STREET * (night > .5 ? .7 : 1)); update.first = false; while (groups.length < STREET) groups.push({ off: true });
  shown = 0; for (const k in M) cnt[k] = 0; const rain = window.WX && WX.rain > .25; let budget = first ? 999 : 2;
  groups.forEach((g, i) => { if (i >= want) { if (g.ped) { g.ped.dead = true; g.ped = null; } return; } if (first || g.off || Math.hypot(g.x - pos.x, g.z - pos.z) > FAR || g.ped && g.ped.dead) { if (budget-- <= 0) { if (g.off) return; } else settle(g, pos, first); if (g.off) return; } walk(g, dt); const d = Math.hypot(g.x - pos.x, g.z - pos.z); if (d < FAR) for (const p of g.L) draw(p, g, dt, d > 75, rain); });
  for (const z of zones) { const dz = Math.hypot(Math.max(z.x0 - pos.x, 0, pos.x - z.x1), Math.max(z.z0 - pos.z, 0, pos.z - z.z1)); if (dz > 240) continue; while (z.G.length < z.n) { const g = { h: R() * 6, wait: R() * 3 }; for (let k = 0; k < 30; k++) { g.x = z.x0 + R() * (z.x1 - z.x0); g.z = z.z0 + R() * (z.z1 - z.z0); if (!bad(g.x, g.z)) break; } g.tx = g.x; g.tz = g.z; fresh(g, z.kind); snap(g); z.G.push(g); } const n = Math.ceil(z.n * (night > .5 ? .6 : 1)); for (let i = 0; i < n; i++) { const g = z.G[i]; stroll(g, z, dt); if (g.inside) continue; const far = Math.hypot(g.x - pos.x, g.z - pos.z) > 75; for (const p of g.L) draw(p, g, dt, far, rain); } }
  if (FOLK.extra) FOLK.extra(dt, pos, draw);
  for (const k in M) { const I = M[k]; I.count = cnt[k]; if (cnt[k]) { I.instanceMatrix.needsUpdate = true; I.instanceColor.needsUpdate = true; } } MALL.update(dt, zones[0].G.filter(g => !g.inside && g.x !== undefined));
}
/* Подключение к городу без правок в нём */
const init0 = CITY.init, era0 = CITY.setEra, upd0 = CITY.update;
CITY.init = sc => { init0(sc); part.mat = new T.MeshLambertMaterial({ vertexColors: true }); part.root = new T.Group(); parts(); sc.add(part.root); part.root.visible = false; const s = new T.MeshLambertMaterial({ vertexColors: true }); MALL.build(sc, { solid: s }); ready = true; };
CITY.setEra = (id, dark) => { era0(id, dark); const y = CFG.ERAS[id].year; on = y >= 2000; night = CITY.E.night || 0; MALL.setEra(y, night); for (const c of CITY.colliders) if (c.neu && !c.since) c.off = !on; if (on && !spots.length) plan(); if (!on) clear(); update.first = true; };
CITY.update = (dt, pos, ...a) => { upd0(dt, pos, ...a); update(dt, pos); };
window.FOLK = { get shown() { return shown; }, get groups() { return groups; }, get zones() { return zones; }, people, M, update, walk, where, bayAt, snap, extra: null, cast: { man: casualM, woman: casualW, kid }, get spots() { return spots; }, get on() { return on && part.root.visible; } };
})();
