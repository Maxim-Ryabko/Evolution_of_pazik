/* Радио: четыре волны. Музыка сочиняется на ходу (аккорды, бас, ударные, мелодия), поэтому чужих песен здесь нет.
   Между песнями говорит ведущий — записи в папке sound/radio. */
(function () {
'use strict';
const hz = n => 440 * Math.pow(2, (n - 69) / 12), pick = a => a[Math.floor(Math.random() * a.length)];
const MIN = [0, 2, 3, 5, 7, 8, 10], MAJ = [0, 2, 4, 5, 7, 9, 11];
/* steps — шестнадцатых в такте, prog — ступени аккордов по тактам */
const WAVES = [
  { name: 'Радио «Колесо», 101,2 FM', id: 'koleso', bpm: 118, steps: 16, scale: MIN, progs: [[0, 5, 2, 6], [0, 3, 5, 4], [5, 6, 0, 0]], kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14], bass: [0, 3, 6, 8, 11, 14], lead: 'square', pad: 'sawtooth' },
  { name: 'Радио «Ретро-рейс», 88,4 FM', id: 'retro', bpm: 146, steps: 12, scale: MIN, progs: [[0, 0, 3, 4], [0, 3, 6, 2], [3, 0, 4, 0]], kick: [0], snare: [], hat: [4, 8], bass: [0], chop: [4, 8], lead: 'accordion', pad: 'none' },
  { name: 'Радио «Ночная трасса», 95,8 FM', id: 'night', bpm: 92, steps: 16, scale: MIN, progs: [[0, 5, 3, 4], [0, 6, 5, 6], [5, 2, 6, 0]], kick: [0, 7, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], bass: [0, 2, 4, 6, 8, 10, 12, 14], lead: 'sine', pad: 'triangle' },
  { name: 'Радио «Дорожное», 104,6 FM', id: 'road', bpm: 132, steps: 16, scale: MAJ, progs: [[0, 4, 5, 3], [0, 3, 0, 4], [5, 3, 0, 4]], kick: [0, 6, 8], snare: [4, 12], hat: [0, 4, 8, 12, 14], bass: [0, 4, 8, 10, 12], lead: 'sawtooth', pad: 'square' }
];
const TALK = { any: ['joke1', 'joke2', 'joke3', 'joke4', 'jam', 'weather', 'hello', 'stop', 'sto'], koleso: ['id_koleso'], retro: ['id_retro'], night: ['id_night'], road: ['id_road'] };
let cur = -1, timer = 0, bus = null, song = null, t0 = 0, step = 0, voice = null, last = '', paused = false, talkT = 0, duck = 1;
function out() { if (bus && bus.ac === SND.ctx) return bus; const ac = SND.ctx; if (!ac) return null; const g = ac.createGain(), hp = ac.createBiquadFilter(), lp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 130; lp.type = 'lowpass'; lp.frequency.value = 6500; g.gain.value = 0; g.connect(hp); hp.connect(lp); lp.connect(SND.out); bus = { ac, g }; return bus; }
/* Песня: мотив на два такта, из него куплет и припев; структура по 8 тактов */
function compose(w) {
  const key = 45 + Math.floor(Math.random() * 8), motif = () => { let d = pick([4, 7, 2]), l = []; const grid = w.steps === 12 ? [0, 4, 8] : [0, 3, 6, 8, 10, 12, 14]; for (let b = 0; b < 2; b++) for (const s of grid) if (Math.random() < (s === 0 ? .95 : .62)) { d += pick([-2, -1, -1, 0, 1, 1, 2]); d = Math.max(0, Math.min(10, d)); l.push({ b, s, d, len: pick([2, 3, 4]) }); } return l; };
  return { key, A: motif(), B: motif(), pa: pick(w.progs), pb: pick(w.progs), bpm: w.bpm * (.95 + Math.random() * .1), form: ['i', 'A', 'A', 'B', 'A', 'B', 'B', 'e'], bars: 0 };
}
const note = (w, deg, oct) => song.key + oct * 12 + w.scale[((deg % 7) + 7) % 7] + 12 * Math.floor(deg / 7);
function tone(f, t, d, v, type, cut) {
  const ac = bus.ac, g = ac.createGain(), q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(cut, t); q.frequency.exponentialRampToValueAtTime(Math.max(200, cut * .45), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.setTargetAtTime(v * .55, t + .03, d * .4); g.gain.setTargetAtTime(0, t + d * .85, .05); q.connect(g); g.connect(bus.g);
  for (const k of type === 'accordion' ? [-7, 7, 1200] : type === 'sine' || type === 'triangle' ? [0] : [-6, 6]) { const o = ac.createOscillator(); o.type = type === 'accordion' ? 'sawtooth' : type; o.frequency.value = f; o.detune.value = k; const m = ac.createGain(); m.gain.value = k === 1200 ? .25 : .6; o.connect(m); m.connect(q); o.start(t); o.stop(t + d + .3); }
}
function drum(k, t) { const ac = bus.ac, g = ac.createGain(); g.connect(bus.g); if (k === 'k') { const o = ac.createOscillator(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(48, t + .12); g.gain.setValueAtTime(.55, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g); o.start(t); o.stop(t + .22); return; } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), d = k === 's' ? .16 : .045; s.buffer = SND.noiseBuf; f.type = k === 's' ? 'bandpass' : 'highpass'; f.frequency.value = k === 's' ? 1900 : 7000; g.gain.setValueAtTime(k === 's' ? .3 : .09, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f); f.connect(g); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
function schedule(w, t, dur) {
  const bar = Math.floor(step / w.steps), s = step % w.steps, sec = song.form[Math.floor(bar / 8)], ch = (sec === 'B' ? song.pb : song.pa)[bar % 4], full = sec !== 'i' && sec !== 'e', fill = bar % 8 === 7 && s >= w.steps - 4;
  if (full || bar % 8 > 3) { if (w.kick.includes(s)) drum('k', t); if (w.snare.includes(s) || fill && s % 2 === 0) drum('s', t); if (w.hat.includes(s)) drum('h', t); }
  if (w.bass.includes(s)) tone(hz(note(w, ch, -1) + (s && w.steps === 16 && s % 8 === 6 ? 12 : 0)), t, dur * (w.steps === 12 ? 3.4 : 1.8), .3, w.steps === 12 ? 'triangle' : 'sawtooth', 520);
  if (w.chop && w.chop.includes(s)) for (const k of [0, 2, 4]) tone(hz(note(w, ch + k, 1)), t, dur * 2, .075, 'accordion', 1800);
  if (w.pad !== 'none' && s === 0) for (const k of [0, 2, 4]) tone(hz(note(w, ch + k, 1)), t, dur * w.steps * .96, .05, w.pad, sec === 'B' ? 1900 : 1100);
  if (full) for (const n of sec === 'B' ? song.B : song.A) if (n.b === bar % 2 && n.s === s) { let d = n.d; if (s === 0) { const r = ((d - ch) % 7 + 7) % 7; if (![0, 2, 4].includes(r)) d -= 1; } tone(hz(note(w, d, sec === 'B' ? 3 : 2)), t, dur * n.len * (w.steps === 12 ? 1.6 : 1), .13, w.lead, w.lead === 'sine' ? 3000 : 2600); }
}
function talk(w) { let k; do k = Math.random() < .4 ? pick(TALK[w.id]) : pick(TALK.any); while (k === last); last = k; const a = voice = new Audio(`sound/radio/${k}.mp3`), end = () => { if (voice === a) { voice = null; song = null; } }; a.onended = a.onerror = end; a.volume = SND.on ? .7 : 0; a.play().catch(end); }
function tick() {
  if (cur < 0 || paused || !out()) return; const ac = bus.ac, w = WAVES[cur], want = SND.talking ? .16 : 1; duck += (want - duck) * .4; bus.g.gain.setTargetAtTime(.8 * duck, ac.currentTime, .08); if (voice) { voice.volume = SND.on ? .7 * duck : 0; return; }
  if (!song) { song = compose(w); step = 0; t0 = ac.currentTime + .15; } const dur = 60 / song.bpm / 4; if (t0 < ac.currentTime - .5) t0 = ac.currentTime + .05; // вкладка спала
  while (t0 < ac.currentTime + .35) { if (step >= song.form.length * 8 * w.steps) { talkT = talkT || t0; if (ac.currentTime > talkT) { talkT = 0; talk(w); } return; } schedule(w, t0, dur); step++; t0 += dur; }
}
function hush() { if (voice) { voice.onended = voice.onerror = null; voice.pause(); voice = null; } if (bus) { const g = bus.g; g.gain.cancelScheduledValues(bus.ac.currentTime); g.gain.setTargetAtTime(0, bus.ac.currentTime, .03); setTimeout(() => g.disconnect(), 250); bus = null; } song = null; talkT = 0; }
function start(i) { stop(); cur = i; if (i < 0) return; duck = 1; timer = setInterval(tick, 90); if (Math.random() < .5 && out()) talk(WAVES[i]); }
function stop() { clearInterval(timer); timer = 0; hush(); cur = -1; }
window.RADIO = { WAVES, start, stop, next() { const n = cur + 1 >= WAVES.length ? -1 : cur + 1; start(n); return n; }, pause(v) { if (paused === !!v) return; paused = !!v; if (voice) v ? voice.pause() : voice.play().catch(() => {}); if (bus && v) bus.g.gain.setTargetAtTime(0, bus.ac.currentTime, .05); }, get on() { return cur >= 0; }, get name() { return cur < 0 ? '' : WAVES[cur].name; }, get state() { return { cur, step, talking: !!voice, song }; } };
})();
