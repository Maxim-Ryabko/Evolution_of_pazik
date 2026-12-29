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
/* Что говорят в эфире. say — реплики по порядку: D — ведущий, S — ведущая; по этому же тексту идут субтитры. Одна реплика — файл k.mp3, несколько — k_1.mp3, k_2.mp3…
   w — только на этой волне, y — годы, wx — погода, dark — только ночью */
const TALK = [
  { k: 'id_koleso', w: 'koleso', say: [['D', 'Радио «Колесо», сто один и два. Крутится всё: и песни, и колёса!']] },
  { k: 'id_retro', w: 'retro', say: [['S', 'Радио «Ретро-рейс», восемьдесят восемь и четыре. Старые мелодии по знакомому маршруту.']] },
  { k: 'id_night', w: 'night', say: [['D', 'Радио «Ночная трасса», девяносто пять и восемь. Дорога длинная, но вы не одни.']] },
  { k: 'id_road', w: 'road', say: [['S', 'Радио «Дорожное», сто четыре и шесть. Мы в пути, и вы в пути!']] },
  { k: 'joke1', say: [['D', 'Пассажир спрашивает: «Водитель, этот автобус до вокзала?» — «До вокзала». — «А мне куда садиться?» — «Лучше на сиденье».']] },
  { k: 'joke2', say: [['S', 'Объявление в автобусе: «Уважаемые пассажиры, не прислоняйтесь к дверям. Они тоже устали».']] },
  { k: 'joke3', say: [['D', 'Старый ПАЗик не ломается. Он просто останавливается подумать.']] },
  { k: 'joke4', say: [['D', 'Водителя спросили, бывает ли он в отпуске. «Бываю, — говорит. — На конечной, пять минут».']] },
  { k: 'jam', say: [['S', 'О пробках. Если вы стоите, значит, вы уже в курсе. Не сердитесь, пропускайте автобусы: в них людей больше.']] },
  { k: 'weather', say: [['S', 'О погоде. Посмотрите в окно: там самый точный прогноз. На мокрой дороге тормозите заранее.']] },
  { k: 'hello', say: [['D', 'Привет всем, кто сейчас за рулём! И отдельный привет тем, кто встал в пять утра.']] },
  { k: 'stop', say: [['S', 'Напоминаем водителям: на остановке подъезжайте ближе к бордюру. Бабушки скажут вам спасибо.']] },
  { k: 'sto', say: [['D', 'Стучит, скрипит, дымит? Загляните на СТО. Починим, пока пьёте чай.']] },
  { k: 'joke5', say: [['D', 'Новый водитель спрашивает у старого: «Как запомнить все остановки?» — «Никак. Они сами тебя запомнят».']] },
  { k: 'joke6', say: [['S', 'Кондуктор просит: «Проходите в середину салона!» А середина отвечает: «Мы уже здесь, нам и самим тесно».']] },
  { k: 'joke7', y: [2000, 2100], say: [['D', 'Лежачий полицейский — единственный, кому на дороге кланяются все.']] },
  { k: 'joke8', say: [['S', 'Бабушка в автобусе: «Сынок, разбуди меня у рынка». — «Бабушка, я водитель». — «Вот и хорошо, значит, не проспишь».']] },
  { k: 'joke9', say: [['D', 'Если автобус пришёл раньше времени, не радуйтесь. Это предыдущий опоздал.']] },
  { k: 'joke10', say: [['S', 'Примета: если долго ждать один автобус, приедут сразу три. И все не ваши.']] },
  { k: 'joke11', say: [['D', 'Механик послушал мотор и сказал: «Жить будет. Но бегать не заставляйте».']] },
  { k: 'joke12', say: [['D', 'Маленький автобус спросил у большого: «Зачем тебе гармошка?» — «Чтобы в пробке не скучать».']] },
  { k: 'joke13', say: [['S', 'Мальчик спрашивает водителя: «А вы на какой остановке выходите?» — «На пенсии».']] },
  { k: 'joke14', say: [['S', 'Двери автобуса закрываются с таким вздохом, будто они тоже хотели остаться дома.']] },
  { k: 'joke15', y: [2010, 2100], say: [['D', 'Навигатор сказал: «Развернитесь». Автобус посмотрел на свою длину и сделал вид, что не услышал.']] },
  { k: 'joke16', y: [2010, 2100], say: [['S', 'Пассажир спрашивает: «А интернет в автобусе есть?» — «Есть окно. Тоже показывает, и без рекламы».']] },
  { k: 'joke17', y: [0, 2005], say: [['D', 'В автобусе нашли кошелёк, зонт и одну галошу. Хозяин галоши, не спешите: вторая ещё едет.']] },
  { k: 'joke18', y: [0, 2005], say: [['S', 'Передайте, пожалуйста, на билет! Кстати, эта монетка обошла салон уже дважды.']] },
  { k: 'rain1', wx: 'rain', say: [['S', 'За окном дождь. Дворники работают, лужи на месте, зонт, как всегда, дома.']] },
  { k: 'rain2', wx: 'rain', say: [['D', 'Дождь идёт бесплатно и без остановок. А мы с остановками, зато у нас сухо.']] },
  { k: 'snow1', wx: 'snow', say: [['D', 'Снег опять выпал внезапно. Зимой! Кто бы мог подумать.']] },
  { k: 'snow2', wx: 'snow', say: [['S', 'На дороге снег. Тормозите заранее, держите дистанцию и шапку.']] },
  { k: 'dark1', dark: 1, say: [['D', 'Ночной автобус самый честный: кто в нём едет, тому правда надо.']] },
  { k: 'dark2', dark: 1, say: [['S', 'Город спит, фонари дежурят, а мы с вами едем дальше.']] },
  { k: 'koleso2', w: 'koleso', say: [['D', 'Радио «Колесо» снова в эфире. Пристегните уши, поехали!']] },
  { k: 'retro2', w: 'retro', say: [['S', 'Сейчас будет мелодия для тех, кто помнит, как искали счастливый билет.']] },
  { k: 'night2', w: 'night', say: [['D', 'С вами «Ночная трасса». Кто в кабине, тот не спит. Кто в салоне, тому можно.']] },
  { k: 'road2', w: 'road', say: [['S', 'Привет водителям автобусов, такси и той «Нивы», которая едет впереди и никуда не торопится!']] },
  { k: 'tip1', say: [['S', 'Напоминаем: поворотник нужен не вам. Он нужен всем остальным.']] },
  { k: 'tip2', say: [['D', 'Увидели пешехода у зебры — притормозите. Он улыбнётся, а улыбка дороже штрафа.']] },
  { k: 'duo1', say: [['S', 'Почему у автобуса всегда хорошее настроение?'], ['D', 'Потому что его все ждут.'], ['S', 'А почему он тогда опаздывает?'], ['D', 'Набивает себе цену.']] },
  { k: 'duo2', say: [['D', 'Нам пишет водитель: у него в кабине скрипит кресло.'], ['S', 'И чем мы можем помочь?'], ['D', 'Просит поставить песню погромче.']] },
  { k: 'duo3', say: [['S', 'Сколько нужно контролёров, чтобы поменять лампочку?'], ['D', 'Один. Но сначала он проверит у неё билет.']] },
  { k: 'duo4', say: [['D', 'Вчера весь маршрут ехал стоя, хотя места были.'], ['S', 'Спортом занялся?'], ['D', 'Нет. Сиденья покрасили.']] },
  { k: 'duo5', say: [['S', 'Ты почему опоздал на эфир?'], ['D', 'Автобус сломался.'], ['S', 'Ты же ездишь на велосипеде!'], ['D', 'Вот я и остановился посмотреть.']] }
];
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
const heard = []; // недавнее не повторяем
function fits(q, w) { const y = window.CFG && window.CITY && CITY.era ? CFG.ERAS[CITY.era].year : 2024, W = window.WX || {}; return (!q.w || q.w === w.id) && (!q.y || y >= q.y[0] && y <= q.y[1]) && (!q.wx || (W[q.wx] || 0) > .3) && (!q.dark || CITY.dark); }
function talk(w, more = Math.random() < .5 ? 1 : 0) {
  const ok = TALK.filter(q => fits(q, w) && !heard.includes(q.k)), own = ok.filter(q => q.w || q.wx || q.dark), q = pick(own.length && Math.random() < .35 ? own : ok); heard.push(q.k); if (heard.length > 16) heard.shift(); last = q.k; let i = 0;
  const line = () => {
    if (i >= q.say.length) { voice = null; sub(); if (more && cur >= 0) talk(w, more - 1); else song = null; return; }
    const [who, text] = q.say[i], n = q.say.length > 1 ? '_' + (i + 1) : ''; i++; const a = voice = new Audio(`sound/radio/${q.k + n}.mp3`), end = () => { if (voice === a) line(); }; a.onended = end; a.onerror = end; a.volume = SND.on ? .7 : 0; sub(who, text, w); a.play().catch(end);
  }; line();
}
/* Субтитры: та же рамка, что у персонажей. Пока говорит персонаж, радио уступает ему место (css) */
function sub(who, text, w) { const b = document.getElementById('radiosay'); if (!b) return; b.hidden = !who; if (!who) return; b.firstElementChild.textContent = (who === 'S' ? 'Ведущая' : 'Ведущий') + ', ' + w.name.split(',')[0].replace('Радио', 'радио'); b.lastElementChild.textContent = text; }
function tick() {
  if (cur < 0 || paused || !out()) return; const ac = bus.ac, w = WAVES[cur], want = SND.talking ? .16 : 1; duck += (want - duck) * .4; bus.g.gain.setTargetAtTime(.8 * duck, ac.currentTime, .08); if (voice) { voice.volume = SND.on ? .7 * duck : 0; return; }
  if (!song) { song = compose(w); step = 0; t0 = ac.currentTime + .15; } const dur = 60 / song.bpm / 4; if (t0 < ac.currentTime - .5) t0 = ac.currentTime + .05; // вкладка спала
  while (t0 < ac.currentTime + .35) { if (step >= song.form.length * 8 * w.steps) { talkT = talkT || t0; if (ac.currentTime > talkT) { talkT = 0; talk(w); } return; } schedule(w, t0, dur); step++; t0 += dur; }
}
function hush() { if (voice) { voice.onended = voice.onerror = null; voice.pause(); voice = null; } sub(); if (bus) { const g = bus.g; g.gain.cancelScheduledValues(bus.ac.currentTime); g.gain.setTargetAtTime(0, bus.ac.currentTime, .03); setTimeout(() => g.disconnect(), 250); bus = null; } song = null; talkT = 0; }
function start(i) { stop(); cur = i; if (i < 0) return; duck = 1; timer = setInterval(tick, 90); if (Math.random() < .5 && out()) talk(WAVES[i]); }
function stop() { clearInterval(timer); timer = 0; hush(); cur = -1; }
window.RADIO = { WAVES, start, stop, next() { const n = cur + 1 >= WAVES.length ? -1 : cur + 1; start(n); return n; }, pause(v) { if (paused === !!v) return; paused = !!v; if (voice) v ? voice.pause() : voice.play().catch(() => {}); if (bus && v) bus.g.gain.setTargetAtTime(0, bus.ac.currentTime, .05); }, get on() { return cur >= 0; }, get name() { return cur < 0 ? '' : WAVES[cur].name; }, get state() { return { cur, step, talking: !!voice, song, last, list: TALK, talk: () => cur >= 0 && talk(WAVES[cur]) }; } };
})();
