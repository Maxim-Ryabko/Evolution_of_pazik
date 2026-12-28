/* Звук без файлов: тяга, стук колёс, тормоза, тифон, двери, объявления. */
(function () {
'use strict';
let ac, master, on = true, kind = 'er', e = {}, joint = 0;
let voice = 'new', queue = [], cur = null;
function stop() { queue = []; if (cur) { cur.onended = cur.onerror = null; cur.pause(); cur = null; } }
function play() { if (cur || !queue.length) return; const a = cur = new Audio(`sound/${voice}/${queue.shift()}.mp3`), next = () => { if (cur === a) { cur = null; play(); } }; a.volume = on ? .95 : 0; a.onended = a.onerror = next; a.play().catch(next); }
function init() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); master = ac.createGain(); master.gain.value = on ? .5 : 0; master.connect(ac.destination);
  const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; e.noise = b;
  const loop = (type, f) => { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; q.type = type; q.frequency.value = f; g.gain.value = 0; s.connect(q); q.connect(g); g.connect(master); s.start(); return { q, g }; };
  e.roll = loop('lowpass', 200); e.hiss = loop('highpass', 3200); e.pass = loop('bandpass', 620); e.f = ac.createBiquadFilter(); e.f.type = 'lowpass'; e.g = ac.createGain(); e.g.gain.value = 0; e.f.connect(e.g); e.g.connect(master);
  e.o = [1, 2.02, .5].map((m, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = i ? 'triangle' : 'sawtooth'; g.gain.value = [.5, .3, .4][i]; o.connect(g); g.connect(e.f); o.start(); return { o, m }; });
}
/* v — м/с, h — доля тяги (+) или тормоза (−) */
function run(v, h, dt, active) {
  if (!ac) return; const t = ac.currentTime, set = (p, x, k = .08) => p.setTargetAtTime(x, t, k), load = Math.abs(h);
  let f = kind === 'new' ? (v < 6 ? 180 + Math.floor(v * 1.5) * 46 : 260 + Math.min(v, 42) * 26 + Math.max(0, v - 42) * 6) : (kind === 'old' ? 34 : 42) + v * (kind === 'old' ? 17 : 21); for (const o of e.o) set(o.o.frequency, f * o.m);
  set(e.f.frequency, kind === 'new' ? 1500 : 420 + v * 30); set(e.g.gain, active && v > .05 ? (.018 + load * .075) * Math.min(1, .3 + v / 8) : active ? .008 : 0, .15); set(e.roll.q.frequency, 120 + v * 16); set(e.roll.g.gain, active ? Math.min(.24, v * .011) : 0, .2); set(e.hiss.g.gain, active && h < 0 && v > .3 ? .015 + load * .02 : 0, .12);
  if (active && kind !== 'new') { joint += v * dt; if (joint > 25) { joint -= 25; for (const d of [0, 2.4]) setTimeout(() => { thud(.13); }, d / Math.max(3, v) * 1000); } }
}
function thud(vol) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(48, t + .07); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .1); o.connect(g); g.connect(master); o.start(t); o.stop(t + .11); }
function tone(f, d, vol = .2, type = 'square', to) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + d * .6); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(master); o.start(t); o.stop(t + d); }
function noise(d, f, vol) { if (!ac) return; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = e.noise; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q); q.connect(g); g.connect(master); s.start(t); s.stop(t + d); }
window.SND = {
  init, run, thud, setKind(k) { kind = k; },
  horn() { for (const f of kind === 'old' ? [294, 370] : kind === 'new' ? [370, 466] : [311, 370, 466]) tone(f, 1.1, .1, 'sawtooth'); },
  whistle() { tone(1250, .5, .1, 'triangle'); },
  door() { noise(.7, 2400, .3); if (kind === 'new') for (let i = 0; i < 3; i++) setTimeout(() => tone(1320, .12, .07, 'sine'), i * 220); setTimeout(() => thud(.35), 700); },
  notch() { noise(.03, 1800, .3); }, beep() { tone(960, .12, .08); }, coin() { tone(880, .1, .1, 'sine'); setTimeout(() => tone(1320, .16, .1, 'sine'), 80); }, bad() { tone(220, .35, .13, 'square', 150); }, air() { noise(1.1, 3000, .4); },
  era() { [262, 330, 392, 523].forEach((f, i) => setTimeout(() => tone(f, .7, .1, 'triangle'), i * 130)); }, chime() { tone(784, .35, .1, 'sine'); setTimeout(() => tone(659, .5, .1, 'sine'), 180); },
  /* Информатор: готовые записи из sound/new (женский голос) и sound/old (мужской, для старых поездов) */
  setVoice(v) { voice = v; }, say(k, now) { if (now) { stop(); } if (queue.length < 2) queue.push(k); play(); }, hush() { stop(); }, get talking() { return !!cur; }, pauseVoice(p) { if (cur) p ? cur.pause() : cur.play().catch(() => {}); },
  pass(v) { if (ac && e.pass) e.pass.g.gain.setTargetAtTime(v, ac.currentTime, .12); },
  toggle() { on = !on; if (master) master.gain.value = on ? .5 : 0; if (cur) cur.volume = on ? .95 : 0; return on; }, get on() { return on; }
};
})();
