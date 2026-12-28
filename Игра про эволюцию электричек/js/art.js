/* Рисунки на бортах: буквы, собачка, пунктир вокруг дверей, логотипы.
   Борт рисуется целиком на холсте; у левого и правого борта холсты свои, чтобы надписи читались верно. */
(function () {
'use strict';
const { tex, lerp, rr, fitText } = KIT, HEAD = '"PT Sans Narrow","Arial Narrow",Arial,sans-serif', CAP = '"PT Sans Caption","PT Sans",Arial,sans-serif';
/* Бегущая собачка: большая голова с длинным носом, уши и лапы летят назад. x 0..1 от хвоста к носу, y 0..1 снизу вверх */
function dog(c, X, Y, body, collar) {
  const p = (a, b) => [X(a), Y(b)], M = (a, b) => c.moveTo(...p(a, b)), B = (a, b, d, e, f, g) => c.bezierCurveTo(...p(a, b), ...p(d, e), ...p(f, g)), fill = f => { c.beginPath(); f(); c.fill(); };
  c.fillStyle = body;
  fill(() => { M(.13, .42); B(.2, .5, .34, .46, .44, .56); B(.5, .52, .54, .44, .52, .34); B(.46, .22, .26, .22, .17, .26); B(.1, .29, .1, .37, .13, .42); });      // туловище
  fill(() => { M(.17, .43); B(.1, .47, .05, .58, .02, .66); B(-.01, .6, .04, .4, .15, .32); });                                                                   // хвост
  fill(() => { M(.46, .36); B(.54, .3, .62, .27, .72, .27); B(.75, .27, .75, .2, .71, .19); B(.6, .17, .5, .2, .42, .28); });                                     // передние лапы
  fill(() => { M(.42, .32); B(.5, .2, .56, .12, .64, .09); B(.67, .07, .64, .01, .61, .02); B(.5, .05, .42, .14, .36, .27); });
  fill(() => { M(.24, .32); B(.16, .22, .09, .15, .02, .12); B(-.01, .1, .01, .04, .05, .04); B(.15, .06, .25, .14, .32, .27); });                                 // задние лапы
  fill(() => { M(.28, .3); B(.24, .18, .19, .08, .13, .03); B(.12, 0, .15, -.02, .18, 0); B(.27, .05, .34, .15, .37, .27); });
  fill(() => { M(.4, .52); B(.4, .66, .44, .78, .52, .8); B(.6, .8, .64, .68, .62, .56); B(.58, .46, .48, .4, .42, .44); });                                       // шея
  fill(() => { M(.45, .72); B(.46, .9, .58, .96, .68, .86); B(.76, .78, .86, .74, .94, .745); B(1.01, .76, 1.02, .65, .95, .63); B(.86, .6, .8, .55, .74, .53); B(.7, .51, .7, .46, .66, .47); B(.56, .49, .46, .56, .45, .72); }); // голова
  fill(() => { M(.56, .88); B(.48, 1.0, .32, 1.03, .24, .95); B(.21, .86, .34, .78, .5, .78); }); fill(() => { M(.52, .74); B(.42, .77, .28, .72, .23, .62); B(.23, .52, .38, .54, .52, .64); });       // уши
  c.strokeStyle = collar; c.lineWidth = Math.abs(Y(0) - Y(.06)); c.beginPath(); M(.41, .52); B(.47, .44, .54, .42, .62, .47); c.stroke();
  c.fillStyle = '#16306f'; for (const a of [.665, .71]) { c.beginPath(); c.ellipse(X(a), Y(.755), Math.abs(X(.013) - X(0)), Math.abs(Y(0) - Y(.035)), 0, 0, 7); c.fill(); }
}
function rzdLogo(c, x, y, h, kx, col) { // «РЖД» крупно, со сквозной нижней линией
  c.save(); c.translate(x, y); c.scale(kx, 1); c.fillStyle = col; c.font = `bold ${h}px ${CAP}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.transform(1, 0, -.18, 1, 0, 0); c.fillText('РЖД', 0, 0); c.fillRect(-h * 1.02, h * .47, h * 2.02, h * .11); c.restore();
}
/* Звезда Аэроэкспресса: пять белых уголков с просветами, внутри красная звёздочка */
function star(c, x, y, kx, ky, a, b, inner) {
  const p = (r, t) => [x + Math.sin(t) * r * kx, y - Math.cos(t) * r * ky], Q = Math.PI / 5;
  for (let i = 0; i < 5; i++) { const t = i * 2 * Q, poly = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach((q, k) => c[k ? 'lineTo' : 'moveTo'](...p(...q))); c.closePath(); c.fill(); };
    for (const s of [1, -1]) poly([[1, t + s * .03], [.95, t + s * .2], [.52, t + s * Q * .93], [.3, t + s * Q * .7], [.6, t + s * .07]], s > 0 ? a : b); }
  if (inner) { c.fillStyle = inner; c.beginPath(); for (let i = 0; i < 10; i++) c[i ? 'lineTo' : 'moveTo'](...p(i % 2 ? .15 : .34, i * Q)); c.closePath(); c.fill(); }
}
const starTex = L => tex(512, 512, c => star(c, 256, 262, 250, 250, '#f4f5f5', '#c3c7ca'));
/* o: side (+1 левый борт), head, dog, doorsZ, zF, zR, cabEnd, doorTop */
function side(g, L, HT, o, bandsOn) {
  return tex(3072, 640, (c, W, H) => {
    const len = o.zF - o.zR, k = W / len, ky = H / HT, f = z => o.side > 0 ? (o.zF - z) * k : (z - o.zR) * k, { Y } = bandsOn(c, W, H, HT, g, L), P = L.pal || {};
    const zone = (a, b, y0, y1, col) => { c.fillStyle = col; const p = f(a), q = f(b); c.fillRect(Math.min(p, q), Y(y1), Math.abs(p - q), Y(y0) - Y(y1)); };
    const text = (s, z, y, h, col, maxM, font = HEAD, al = 'center') => { c.save(); c.translate(f(z), Y(y)); c.scale(k / ky, 1); c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; fitText(c, s, 0, 0, maxM * ky, h * ky, `bold $px ${font}`); c.restore(); };
    const big = (z0, z1, y0, y1, col, dot, s = 'РЭКС') => { // буквы растянуты точно в заданный прямоугольник
      const a = Math.min(f(z0), f(z1)), w = Math.abs(f(z0) - f(z1)), h = Y(y0) - Y(y1); c.save(); c.font = `bold 400px ${HEAD}`; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; const m = c.measureText(s), th = m.actualBoundingBoxAscent; c.translate(a, Y(y0)); c.scale(w * .93 / m.width, h / th); c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); if (dot) { c.fillStyle = dot; c.beginPath(); c.arc(a + w * .975, Y(y0 + .2), .24 * k, 0, 7); c.fill(); } };
    const dash = col => { c.strokeStyle = col; c.lineWidth = .11 * ky; for (const z of o.doorsZ) { const a = Math.min(f(z - g.dw / 2 - .13), f(z + g.dw / 2 + .13)), w = (g.dw + .26) * k, t = Y(Math.min(g.top - .06, o.doorTop + .1)); c.setLineDash([.24 * k, .17 * k]); c.beginPath(); c.moveTo(a, t); c.lineTo(a + w, t); c.stroke(); c.lineWidth = .11 * k; c.setLineDash([.24 * ky, .17 * ky]); for (const x of [a, a + w]) { c.beginPath(); c.moveTo(x, t); c.lineTo(x, H); c.stroke(); } c.lineWidth = .11 * ky; } c.setLineDash([]); };
    const back = Math.min(...o.doorsZ), front = Math.max(...o.doorsZ);
    if (L.art === 'reks') { big(front - 8.6, front + .75, g.skirt + .16, 3.12, P.letters, '#ff3b1f'); dash('#ffffff'); if (o.head) { const z = (o.cabEnd + o.zF) / 2 + .1; text('РЭКС', z, 1.72, .32, '#ffffff', 1.4, CAP); text('регион-экспресс', z, 1.47, .13, '#ffffff', 1.4, CAP); } else text('РЭКС регион-экспресс', back + 6, 1.86, .17, '#ffffff', 2.6, CAP); }
    if (L.art === 'reksRed') { for (const z of o.doorsZ) zone(z - g.dw / 2 - .75, z + g.dw / 2 + .75, 0, g.top - .03, P.red); if (o.head) zone(front - .3, o.zF, 0, g.top - .03, P.red); big(front - 6.6, front - 1.6, g.skirt + .2, 2.0, '#f4f5f5', P.red); dash('#ffffff'); }
    if (L.art === 'mcd') { // волна под крышей, синие двери и огромные буквы МЦД на головном вагоне
      c.strokeStyle = '#5b7fc0'; c.lineWidth = .05 * ky; for (const u of [0, .09]) { c.beginPath(); for (let z = o.zR; z <= o.zF; z += .08) c.lineTo(f(z), Y(3.27 + u * .9 + Math.sin(z * 5) * .045)); c.stroke(); }
      for (const z of o.doorsZ) zone(z - g.dw / 2, z + g.dw / 2, 1.12, o.doorTop, '#2458b0'); if (o.head) { zone(o.cabEnd + 1.6, o.zF, 1.12, g.top - .03, '#edf1f3');} }
    if (L.art === 'rzd') { for (const z of o.doorsZ) zone(z - g.dw / 2 - .1, z + g.dw / 2 + .1, 0, g.top - .03, P.red); if (o.head) { zone(o.cabEnd - .1, o.zF, 0, g.top - .03, P.red); rzdLogo(c, f(o.cabEnd + .95 + (g.slide ? .4 : 0)), Y(1.6), .42 * ky, k / ky, '#ffffff'); } rzdLogo(c, f(0), Y(1.42), .5 * ky, k / ky, P.red); }
    if (L.art === 'mgt') { text('Мосгортранс', 0, 1.72, .36, '#30363a', 4.6, CAP); if (o.head) text('Мосгортранс', (o.cabEnd + o.zF) / 2 - .4, 1.28, .2, '#30363a', 1.6, CAP); }
    if (L.art === 'lasto') { // красная волна от кабины к хвосту и ласточка
      if (o.head) { c.fillStyle = P.red; c.beginPath(); c.moveTo(f(o.zF), Y(0)); c.lineTo(f(o.zF), Y(g.top - .03)); c.lineTo(f(o.cabEnd + .3), Y(g.top - .03)); c.bezierCurveTo(f(o.cabEnd - 1.4), Y(2.1), f(o.cabEnd - 3), Y(1.0), f(o.cabEnd - 7.5), Y(1.0)); c.lineTo(f(o.cabEnd - 5.2), Y(g.skirt - .05)); c.fill(); }
      text('Ласточка', back + (o.side > 0 ? 2.7 : 4.6), 1.62, .42, P.red, 3.4, CAP); const z = back + (o.side > 0 ? 5.3 : 2.0), y = 1.66, S = (a, b) => [f(z + a), Y(y + b)]; c.fillStyle = P.red; c.beginPath(); c.moveTo(...S(.75, .02)); c.quadraticCurveTo(...S(.3, .16), ...S(-.05, .36)); c.quadraticCurveTo(...S(.1, .14), ...S(.02, .06)); c.lineTo(...S(-.8, .16)); c.lineTo(...S(-.3, -.02)); c.lineTo(...S(-.8, -.2)); c.lineTo(...S(.05, -.08)); c.quadraticCurveTo(...S(-.02, -.22), ...S(-.25, -.36)); c.quadraticCurveTo(...S(.3, -.24), ...S(.75, .02)); c.fill(); }
    if (L.ribbon && !['reks'].includes(L.art)) { if (g.belt2) zone(o.zR + .3, o.zF - .3, g.belt2 - .1, g.winTop2 + .1, '#14181b'); c.fillStyle = '#14181b'; const a = o.zR + .25, b = o.head ? o.cabEnd - .2 : o.zF - .25; for (const [p, q] of o.doorsZ.slice().sort((x, y) => x - y).concat([1e3]).reduce((r, z) => { r.out.push([r.p, Math.min(b, z - g.dw / 2 - .1)]); r.p = z + g.dw / 2 + .1; return r; }, { p: a, out: [] }).out) if (q > p) zone(p, q, g.belt - .12, g.winTop + .14, '#14181b'); }
    if (L.art === 'mcd' && o.head) big(front - 6.6, front - .9, 1.16, 3.12, P.red, null, 'МЦД');
    if (L.art === 'sapsan') { for (const z of o.doorsZ) { c.strokeStyle = '#2b3033'; c.lineWidth = 5; const p = f(z - g.dw / 2), q = f(z + g.dw / 2); c.strokeRect(Math.min(p, q), Y(o.doorTop), Math.abs(p - q), Y(1.2) - Y(o.doorTop)); } if (o.head) { const z = front - g.dw / 2 - 2.6, d = 1; text('САПСАН', z, 1.72, .4, P.red, 2.4, CAP); const w = z + d * 1.9, S = (a, b) => [f(w + a), Y(1.74 + b)]; c.fillStyle = P.red; for (const k of [0, 1, 2]) { c.beginPath(); c.moveTo(...S(.55 - k * .12, .34 - k * .16)); c.quadraticCurveTo(...S(-.1, .2 - k * .15), ...S(-.42, -.06 - k * .1)); c.quadraticCurveTo(...S(.05, .04 - k * .13), ...S(.45 - k * .1, .2 - k * .16)); c.fill(); } } else text('САПСАН', 0, 1.72, .26, P.red, 2, CAP); }
    if (L.art === 'er200') { if (o.head) { text('ЭР200', front - 2.2, 1.8, .3, P.red, 2, CAP); c.fillStyle = L.roof; } for (const z of o.doorsZ) { c.strokeStyle = '#8d9498'; c.lineWidth = 3; const p = f(z - g.dw / 2), q = f(z + g.dw / 2); c.strokeRect(Math.min(p, q), Y(o.doorTop), Math.abs(p - q), Y(1.1) - Y(o.doorTop)); } }
    if (L.art === 'strizh') { for (const z of o.doorsZ) zone(z - g.dw / 2, z + g.dw / 2, .9, o.doorTop, P.red); text('СТРИЖ', -2, 2.53, .32, P.red, 2.4, CAP); rzdLogo(c, f(2.4), Y(2.53), .28 * ky, k / ky, P.red); }
    if (L.art === 'ep20') { zone(o.zF - 3.6, o.zF, 1.5, g.top - .03, P.red); rzdLogo(c, f(0), Y(2.3), .8 * ky, k / ky, '#f2f4f5'); text('ЭП20-015', -6, 1.25, .22, '#ffffff', 2.4, CAP); }
    if (L.art === 'aero') { // серая полоса между этажами, скошенная белая у двери
      const u0 = o.zR + .3, u1 = o.head ? o.cabEnd - .1 : o.zF - .3, y0 = g.winTop + .1, y1 = g.belt2 - .1; zone(u0, u1, g.belt2 - .1, g.winTop2 + .1, '#14181b'); let p = u0; for (const z of o.doorsZ.slice().sort((x, y) => x - y).concat([1e3])) { const q = Math.min(u1, z - g.dw / 2 - .14); if (q > p) zone(p, q, g.belt - .1, g.winTop + .1, '#14181b'); p = z + g.dw / 2 + .14; }
      zone(o.zR, front + g.dw / 2 + .2, y0, y1, P.band); c.fillStyle = '#f2f3f3'; const e = front + g.dw / 2; c.beginPath(); for (const [k, [a, b]] of [[e + .2, y0], [e + 1.1, y0], [e + .7, y1], [e + .2, y1]].entries()) c[k ? 'lineTo' : 'moveTo'](f(a), Y(b)); c.fill(); text('аэроэкспресс  aeroexpress', back + 3.6, (y0 + y1) / 2, .34, '#ffffff', 5, CAP);
      for (const z of o.doorsZ) { zone(z - g.dw / 2 - .05, z + g.dw / 2 + .05, y0 - .2, o.doorTop + .05, L.front); c.strokeStyle = '#14181b'; c.lineWidth = 7; const a = f(z - g.dw / 2 - .05), b = f(z + g.dw / 2 + .05); c.strokeRect(Math.min(a, b), Y(o.doorTop + .05), Math.abs(a - b), Y(1.1) - Y(o.doorTop + .05)); } }
    if (L.art === 'aeroStar' || L.art === 'aeroFirst') { // чёрная лента окон, звезда на дверях или белые косые полосы у кабины
      let p = o.zR + .5; const u1 = o.head ? o.cabEnd - .5 : o.zF - .5; for (const z of o.doorsZ.slice().sort((x, y) => x - y).concat([1e3])) { const q = Math.min(u1, z - g.dw / 2 - .3); if (q > p) zone(p, q, g.belt - .12, g.winTop + .12, '#14181b'); p = z + g.dw / 2 + .3; }
      if (L.art === 'aeroStar') { star(c, f(front), Y(2.12), 1.3 * k, 1.3 * ky, '#f2f3f3', '#f0a08a', '#cf2430'); text('аэроэкспресс', front - 3.6, 1.6, .34, '#ffffff', 3.6, CAP); text('aeroexpress', front - 6.7, 1.6, .3, '#f0a08a', 3, CAP); }
      else { text('аэроэкспресс', front - 3.4, 1.6, .34, '#ffffff', 3.6, CAP); if (o.head) { const z = o.cabEnd + .15, S = (a, b) => [f(z + a), Y(b)]; c.fillStyle = '#ffffff'; for (const q of [0, .3, .6]) { c.beginPath(); c.moveTo(...S(-.42, 1.3 + q * .9)); c.lineTo(...S(.05 + q * .3, 1.3 + q * .9)); c.lineTo(...S(.42, 1.52 + q * .9)); c.lineTo(...S(-.15, 1.52 + q * .9)); c.fill(); } } } }
    if (L.art === 'aeroRed') { for (const z of o.doorsZ) { c.strokeStyle = 'rgba(70,14,18,.8)'; c.lineWidth = 5; const p = f(z - g.dw / 2), q = f(z + g.dw / 2); c.strokeRect(Math.min(p, q), Y(o.doorTop), Math.abs(p - q), Y(1.1) - Y(o.doorTop)); } if (o.head) star(c, f(front - .1), Y(2.14), 1.75 * k, 1.36 * ky, '#ffffff', '#f3a58c', '#ffffff'); else star(c, f(front), Y(2.14), 1.3 * k, 1.3 * ky, '#ffffff', '#f3a58c'); text('аэроэкспресс', front - 4.1, 1.58, .42, '#ffffff', 3.9, CAP); text('aeroexpress', front - 8.1, 1.58, .36, '#f3a58c', 3.2, CAP); }
    const gr = c.createLinearGradient(0, Y(g.skirt + .5), 0, Y(g.skirt)); gr.addColorStop(0, 'rgba(40,34,26,0)'); gr.addColorStop(1, 'rgba(40,34,26,.3)'); c.fillStyle = gr; c.fillRect(0, Y(g.skirt + .5), W, H); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, Y(g.top - .03), W, 3); c.fillStyle = '#d8d1bb'; c.fillRect(0, H - 9, W, 9);
  });
}
/* Собачка — плёнка поверх борта и стёкол, как на настоящем поезде */
const dogTex = (L, s) => tex(1024, 512, (c, W, H) => dog(c, a => (s > 0 ? 1 - (.03 + a * .94) : .03 + a * .94) * W, b => H * (.96 - b * .92), '#f7f8f8', L.art === 'reks' ? '#e0342a' : L.pal.red));
window.ART = { side, dogTex, starTex, rzdLogo };
})();
