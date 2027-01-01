/* Звук без файлов: мотор, гудок, двери, поворотник, объявления остановок. */
(function () {
'use strict';
let ac, master, eng = {}, on = true, kind = 'v8';
/* Информатор: записи из папки sound, тот же голос, что в электричках */
let voice = 'new', queue = [], cur = null;
function hush() { queue = []; if (cur) { cur.onended = cur.onerror = null; cur.pause(); cur = null; } }
function play() { if (cur || !queue.length) return; const a = cur = new Audio(`sound/${voice}/${queue.shift()}.mp3`), next = () => { if (cur === a) { cur = null; play(); } }; a.volume = on ? .95 : 0; a.onended = a.onerror = next; a.play().catch(next); }
function init() {
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); master = ac.createGain(); master.gain.value = on ? .5 : 0; master.connect(ac.destination);
  eng.f = ac.createBiquadFilter(); eng.f.type = 'lowpass'; eng.g = ac.createGain(); eng.g.gain.value = 0; eng.f.connect(eng.g); eng.g.connect(master);
  eng.o = [1, .5, 1.51].map((m, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = i === 1 ? 'square' : 'sawtooth'; g.gain.value = [.5, .4, .16][i]; o.connect(g); g.connect(eng.f); o.start(); return { o, m, g }; });
  const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; eng.noise = b;
}
function engine(v, thr, active, eb = 0) {
  if (!ac) return; const t = ac.currentTime, a = Math.abs(v); let f, cut, g;
  if (kind === 'electric') { f = 90 + a * 34; cut = 900 + a * 60; g = active ? .015 + Math.min(.05, a * .004) : 0; }
  else { const gear = a < 4 ? 0 : a < 8 ? 1 : a < 13 ? 2 : 3, lo = [0, 4, 8, 13][gear], hi = [4, 8, 13, 28][gear], rpm = (gear ? .42 : .22) + (a - lo) / (hi - lo) * .5 + thr * .12, base = kind === 'v8' ? 88 : 62; f = base * (.45 + rpm + eb * .1); cut = (kind === 'v8' ? 260 : 330) + rpm * 420 + thr * 240 - eb * 130; g = active ? .1 + thr * .08 + eb * .045 : 0; }
  for (const o of eng.o) { o.o.type = kind === 'electric' ? 'sine' : o.m === .5 ? 'square' : 'sawtooth'; o.o.frequency.setTargetAtTime(f * o.m, t, .07); } eng.f.frequency.setTargetAtTime(cut, t, .1); eng.g.gain.setTargetAtTime(g, t, .12);
}
function tone(f, d, vol = .2, type = 'square', to) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.value = f; if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(master); o.start(); o.stop(t + d); }
function noise(d, f, vol) { if (!ac) return; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = eng.noise; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q); q.connect(g); g.connect(master); s.start(); s.stop(t + d); }
/* На телефоне звук разрешён только после касания: включаем при первом же, где бы оно ни было */
for (const n of ['pointerup', 'touchend', 'keydown']) addEventListener(n, init, { passive: true, capture: true });
window.SND = {
  init, engine, setKind(k) { kind = k; },
  horn() { const l = kind === 'v8' ? [330, 415] : kind === 'electric' ? [392, 494] : [262, 330]; for (const f of l) tone(f, .5, .13, 'sawtooth'); },
  boom() { noise(2.2, 85, 1.6); noise(.5, 900, .5); tone(46, 1.1, .5, 'sine'); }, alarm() { for (let i = 0; i < 4; i++) setTimeout(() => tone(i % 2 ? 620 : 830, .2, .12, 'square'), i * 210); }, water(t) { noise(t, 1900, .16); },
  rain(v) { if (!ac || !eng.noise) return; if (!eng.rg) { const s = ac.createBufferSource(), q = ac.createBiquadFilter(); eng.rg = ac.createGain(); eng.rg.gain.value = 0; s.buffer = eng.noise; s.loop = true; q.type = 'lowpass'; q.frequency.value = 1500; s.connect(q); q.connect(eng.rg); eng.rg.connect(master); s.start(); } eng.rg.gain.setTargetAtTime(v * .1, ac.currentTime, .3); }, thunder() { noise(3, 90, 1.1); noise(1.2, 300, .4); },
  door() { noise(.55, 2600, .3); setTimeout(() => tone(110, .12, .2, 'triangle'), 380); }, tick(a) { tone(a ? 1500 : 1100, .03, .07); }, order() { [[784, 0], [1047, 130], [1319, 260], [1047, 520], [1319, 650], [1568, 780]].forEach(([f, t]) => setTimeout(() => { tone(f, .34, .2, 'sine'); tone(f * 2, .2, .07, 'triangle'); tone(f * 4, .06, .03, 'sine'); }, t)); }, coin() { tone(880, .1, .1, 'sine'); setTimeout(() => tone(1320, .16, .1, 'sine'), 80); },
  /* «Крякалка» ДПС: два коротких хриплых гудка, v — громкость */
  quack(v = 1) { if (!ac) return; for (const at of [0, .27]) { const t = ac.currentTime + .01 + at, d = .2, m = ac.createGain(), k = ac.createGain(), l = ac.createOscillator(), q = ac.createBiquadFilter(), g = ac.createGain(), O = [['sawtooth', 318], ['square', 397]].map(([y, f]) => { const o = ac.createOscillator(); o.type = y; o.frequency.setValueAtTime(f * 1.06, t); o.frequency.linearRampToValueAtTime(f * .94, t + d); o.connect(m); return o; }); l.type = 'square'; l.frequency.value = 62; k.gain.value = .45; m.gain.value = .55; l.connect(k); k.connect(m.gain); q.type = 'bandpass'; q.frequency.value = 1150; q.Q.value = .8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.34 * v, t + .012); g.gain.setValueAtTime(.34 * v, t + d - .03); g.gain.linearRampToValueAtTime(0, t + d); m.connect(q); q.connect(g); g.connect(master); for (const o of [...O, l]) { o.start(t); o.stop(t + d + .02); } } },
  /* Сирена: два тона плавно ходят вверх и вниз, пока включена */
  siren(v) { if (!ac || !!v === !!eng.sir) return; if (!v) { const s = eng.sir; eng.sir = null; s.g.gain.setTargetAtTime(0, ac.currentTime, .05); setTimeout(() => s.all.forEach(o => o.stop()), 300); return; } const o = ac.createOscillator(), l = ac.createOscillator(), k = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 940; l.type = 'triangle'; l.frequency.value = .42; k.gain.value = 370; f.type = 'lowpass'; f.frequency.value = 2100; g.gain.value = 0; g.gain.setTargetAtTime(.09, ac.currentTime, .08); l.connect(k); k.connect(o.frequency); o.connect(f); f.connect(g); g.connect(master); o.start(); l.start(); eng.sir = { g, all: [o, l] }; },
  clank() { tone(1900 + Math.random() * 700, .09, .07, 'triangle'); noise(.05, 3800, .22); }, get ctx() { return ac; }, get out() { return master; }, get noiseBuf() { return eng.noise; },
  bell(v) { tone(1180, .34, .12 * v, 'triangle'); tone(1770, .22, .05 * v, 'sine'); }, beep() { tone(980, .22, .045, 'square'); },
  crash() { noise(.4, 500, .9); tone(70, .3, .5, 'triangle', 35); }, bad() { tone(220, .3, .14, 'square', 150); }, era() { [262, 330, 392, 523].forEach((f, i) => setTimeout(() => tone(f, .7, .1, 'triangle'), i * 130)); }, chime() { tone(784, .35, .1, 'sine'); setTimeout(() => tone(659, .5, .1, 'sine'), 180); },
  setVoice(v) { voice = v; }, say(k, now) { if (window.GAME && GAME.task && /^(story|pupil)$/.test(GAME.task.type)) return; /* сюжет главнее объявлений */ if (now) hush(); if (queue.length < 2) queue.push(k); play(); }, hush, get talking() { return !!cur; }, pauseVoice(p) { if (cur) p ? cur.pause() : cur.play().catch(() => {}); },
  toggle() { on = !on; if (master) master.gain.value = on ? .5 : 0; if (cur) cur.volume = on ? .95 : 0; return on; }, get on() { return on; }
};
})();
