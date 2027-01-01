/* Радио: пять волн, у каждой свой характер. Музыка сочиняется на ходу (аккорды, бас, ударные, мелодия), поэтому чужих песен здесь нет.
   Между песнями говорит ведущий. Записи с чистым голосом лежат в sound/radio, а играют их копии из sound/radio/fm:
   там голос уже пропущен через «динамик в кабине» (узкая полоса, лёгкий перегруз, тише). Фильтр в браузере не годится: при открытии игры из папки он даёт тишину. */
(function () {
'use strict';
const hz = n => 440 * Math.pow(2, (n - 69) / 12), pick = a => a[Math.floor(Math.random() * a.length)];
const MIN = [0, 2, 3, 5, 7, 8, 10], MAJ = [0, 2, 4, 5, 7, 9, 11];
/* steps — шестнадцатых в такте, progs — ступени аккордов по тактам.
   kind — чем волна отличается (подпись при переключении), says — какие общие фразы на ней звучат (по началу имени), rate — как часто после песни говорит ведущий, more — как часто сразу вторая фраза.
   Номер волны хранится в сохранении, поэтому новые добавляем только в конец */
const WAVES = [
  { name: 'Радио «Колесо», 101,2 FM', id: 'koleso', bpm: 118, steps: 16, scale: MIN, progs: [[0, 5, 2, 6], [0, 3, 5, 4], [5, 6, 0, 0]], kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14], bass: [0, 3, 6, 8, 11, 14], lead: 'square', pad: 'sawtooth', kind: 'шутки и музыка', says: /^(joke|hello|jam|weather|sto|rain|snow|dark|tip|duo)/, rate: 1, more: .5 },
  { name: 'Радио «Ретро-рейс», 88,4 FM', id: 'retro', bpm: 146, steps: 12, scale: MIN, progs: [[0, 0, 3, 4], [0, 3, 6, 2], [3, 0, 4, 0]], kick: [0], snare: [], hat: [4, 8], bass: [0], chop: [4, 8], lead: 'accordion', pad: 'none', kind: 'старые мелодии', says: /^$/, rate: .3, more: 0 },
  { name: 'Радио «Ночная трасса», 95,8 FM', id: 'night', bpm: 92, steps: 16, scale: MIN, progs: [[0, 5, 3, 4], [0, 6, 5, 6], [5, 2, 6, 0]], kick: [0, 7, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], bass: [0, 2, 4, 6, 8, 10, 12, 14], lead: 'sine', pad: 'triangle', kind: 'спокойная музыка', says: /^dark/, rate: .3, more: 0 },
  { name: 'Радио «Дорожное», 104,6 FM', id: 'road', bpm: 132, steps: 16, scale: MAJ, progs: [[0, 4, 5, 3], [0, 3, 0, 4], [5, 3, 0, 4]], kick: [0, 6, 8], snare: [4, 12], hat: [0, 4, 8, 12, 14], bass: [0, 4, 8, 10, 12], lead: 'sawtooth', pad: 'square', kind: 'разговоры и музыка', says: /^(chat|duo|tip|hello|jam|weather|sto|rain|snow)/, rate: 1, more: .6, form: ['i', 'A', 'B', 'A', 'e'] },
  { name: 'Радио «Без слов», 91,6 FM', id: 'music', mix: true, kind: 'только музыка', rate: 0, more: 0 } // песни в духе всех остальных волн по очереди
];
/* Что говорят в эфире. say — реплики по порядку: D — ведущий, S — ведущая; по этому же тексту идут субтитры. Одна реплика — файл k.mp3, несколько — k_1.mp3, k_2.mp3…
   w — только на этой волне, y — годы, wx — погода, dark — только ночью */
const LINES = [
  { k: 'id_koleso', w: 'koleso', say: [['D', 'Вы слушаете радио «Колесо». Музыка крутится, как колёса.']] },
  { k: 'id_retro', w: 'retro', say: [['D', 'Радио «Ретро-рейс». Музыка, под которую ездили наши дедушки.']] },
  { k: 'id_night', w: 'night', say: [['D', 'Радио «Ночная трасса». Для тех, кто за рулём, когда все спят.']] },
  { k: 'id_road', w: 'road', say: [['D', 'Радио «Дорожное». Добавьте громкости, но не скорости.']] },
  { k: 'joke1', say: [['D', 'Пассажир спрашивает водителя: «Вы до вокзала?» — «Нет, я до пятидесяти шести, а потом на пенсию».']] },
  { k: 'joke2', say: [['D', 'Старинная примета: если автобус уехал из-под носа, значит, следующий придёт сразу два.']] },
  { k: 'joke3', say: [['D', 'Наш слушатель написал: «Мой пазик старше меня, но заводится быстрее».']] },
  { k: 'joke4', say: [['D', '«Кондуктор, а можно с собакой?» — «Можно». — «А муж?» — «А муж пусть купит билет».']] },
  { k: 'jam', say: [['D', 'Новости дорог. На кольце движение свободное, у автовокзала много автобусов. Водители, пропустите их.']] },
  { k: 'weather', say: [['D', 'Коротко о погоде. За окном ровно то, что вы видите в лобовое стекло. Хорошей дороги.']] },
  { k: 'hello', say: [['D', 'Привет всем, кто сейчас за рулём. Застегните ремни, начинаем.']] },
  { k: 'stop', say: [['D', 'Напоминаем: остановились на остановке — молодец. Остановились посреди дороги — включите аварийку.']] },
  { k: 'sto', say: [['D', 'Совет от нашего механика. Заезжайте на заправку заранее, а на СТО починят дешевле, чем в депо.']] },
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
  { k: 'duo5', say: [['S', 'Ты почему опоздал на эфир?'], ['D', 'Автобус сломался.'], ['S', 'Ты же ездишь на велосипеде!'], ['D', 'Вот я и остановился посмотреть.']] },
  { k: 'chat1', say: [['S', 'Ты заметил, у каждой остановки свой характер?'], ['D', 'Конечно. У рынка шумная, у школы торопливая.'], ['S', 'А у парка?'], ['D', 'А у парка спокойная. Там люди автобус ждут и не сердятся.'], ['S', 'Может, потому что скамейка удобная?'], ['D', 'И голуби вежливые.']] },
  { k: 'chat2', say: [['D', 'Сегодня ехал в первом утреннем автобусе.'], ['S', 'И кто в нём ездит так рано?'], ['D', 'Пекарь, медсестра и два рыбака. Все друг друга знают.'], ['S', 'Получается, это почти клуб.'], ['D', 'Да, и водитель в нём председатель.']] },
  { k: 'chat3', say: [['S', 'Где ты любишь сидеть в автобусе?'], ['D', 'У окна, с той стороны, где солнце. А ты?'], ['S', 'А я впереди. Оттуда дорогу видно, как в кино.'], ['D', 'И билет дешевле, чем в кино.'], ['S', 'Зато фильм каждый день новый.']] },
  { k: 'chat4', say: [['D', 'Как ты думаешь, что главное для водителя автобуса?'], ['S', 'Терпение. И мягкий тормоз.'], ['D', 'А ещё смотреть в зеркало, прежде чем закрыть двери.'], ['S', 'Правильно. Вдруг там кто-то бежит с тортом.']] },
  { k: 'chat5', say: [['S', 'В городе снова сажают деревья вдоль дороги.'], ['D', 'Хорошее дело. Летом на остановке будет тень.'], ['S', 'Только ждать придётся лет десять.'], ['D', 'Ничего, сначала посадим, потом подождём.'], ['S', 'А пока возьмём с собой кепку.']] },
  { k: 'chat6', say: [['D', 'Вчера незнакомый человек придержал мне дверь автобуса.'], ['S', 'И ты успел?'], ['D', 'Успел. Даже запыхаться не успел.'], ['S', 'Вот с таких мелочей и начинается хороший день.'], ['D', 'Сегодня я уже сам придержал дверь. Двоим.']] },
  { k: 'chat7', say: [['S', 'Слушатели спрашивают, как не скучать в пробке.'], ['D', 'Я считаю жёлтые машины.'], ['S', 'И сколько сегодня?'], ['D', 'Четыре. И один экскаватор, его я считаю за две.'], ['S', 'Тогда шесть. Отличный результат!']] },
  { k: 'chat8', say: [['D', 'Ты когда-нибудь доезжала до конечной просто так?'], ['S', 'Один раз. Задумалась и проехала свою остановку.'], ['D', 'И что там, на конечной?'], ['S', 'Тишина, кошка и водитель с чаем. Мне тоже налили.'], ['D', 'Надо будет как-нибудь съездить.']] }
];
let cur = -1, timer = 0, bus = null, song = null, t0 = 0, step = 0, voice = null, last = '', paused = false, talkT = 0, duck = 1, hail = 0, early = 0;
function out() { if (bus && bus.ac === SND.ctx) return bus; const ac = SND.ctx; if (!ac) return null; const g = ac.createGain(), hp = ac.createBiquadFilter(), lp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 130; lp.type = 'lowpass'; lp.frequency.value = 6500; g.gain.value = 0; g.connect(hp); hp.connect(lp); lp.connect(SND.out); bus = { ac, g }; return bus; }
/* Песня: мотив на два такта, из него куплет и припев; структура по 8 тактов */
function compose(w) {
  if (w.mix) { const o = pick(WAVES.filter(q => !q.mix && (!song || q !== song.w))); return compose(o); }
  const key = 45 + Math.floor(Math.random() * 8), motif = () => { let d = pick([4, 7, 2]), l = []; const grid = w.steps === 12 ? [0, 4, 8] : [0, 3, 6, 8, 10, 12, 14]; for (let b = 0; b < 2; b++) for (const s of grid) if (Math.random() < (s === 0 ? .95 : .62)) { d += pick([-2, -1, -1, 0, 1, 1, 2]); d = Math.max(0, Math.min(10, d)); l.push({ b, s, d, len: pick([2, 3, 4]) }); } return l; };
  return { key, A: motif(), B: motif(), pa: pick(w.progs), pb: pick(w.progs), bpm: w.bpm * (.95 + Math.random() * .1), form: w.form || ['i', 'A', 'A', 'B', 'A', 'B', 'B', 'e'], w, bars: 0 };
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
const next = w => { song = compose(w); step = 0; t0 = bus.ac.currentTime + .6; }; // следующая песня без слов между ними
const heard = []; // недавнее не повторяем
function fits(q, w) { const y = window.CFG && window.CITY && CITY.era ? CFG.ERAS[CITY.era].year : 2024, W = window.WX || {}; return (q.w ? q.w === w.id : !!w.says && w.says.test(q.k)) && (!q.y || y >= q.y[0] && y <= q.y[1]) && (!q.wx || (W[q.wx] || 0) > .3) && (!q.dark || CITY.dark); }
const inPlot = () => !!(window.GAME && GAME.task && /^(story|pupil)$/.test(GAME.task.type) && !GAME.task.over);
const load = f => { const a = new Audio(`sound/radio/fm/${f}.mp3`); a.preload = 'auto'; return a; };
function talk(w, more = Math.random() < w.more ? 1 : 0) {
  if (inPlot()) { song = null; return; } // в сюжете ведущие не вставляют ни слова
  const all = LINES.filter(q => fits(q, w)); if (!all.length) { song = null; return; } const ok = all.filter(q => !heard.slice(-Math.min(16, all.length - 1) || heard.length).includes(q.k)), own = ok.filter(q => q.w || q.wx || q.dark), q = pick(own.length && Math.random() < .35 ? own : ok); heard.push(q.k); if (heard.length > 40) heard.shift(); last = q.k; let i = 0, ahead = null; /* следующую реплику грузим заранее, чтобы в разговоре не было пауз */
  const line = () => {
    if (i >= q.say.length) { voice = null; sub(); if (more && cur >= 0) talk(w, more - 1); else song = null; return; }
    const [who, text] = q.say[i], n = q.say.length > 1 ? '_' + (i + 1) : ''; const a = voice = ahead || load(q.k + n); ahead = i + 1 < q.say.length ? load(`${q.k}_${i + 2}`) : null; i++; a.born = performance.now(); a.volume = SND.on ? .7 : 0; a.muted = !SND.on;
    a.onplaying = () => { a.going = true; if (voice === a) sub(who, text, w); }; // субтитры только вместе со звуком
    a.onended = () => { if (voice === a) line(); }; a.onerror = () => { if (voice === a) cut(); }; a.play().catch(e => { if (e.name !== 'AbortError' && voice === a) cut(); });
  }; line();
}
/* Ведущего обрываем: звук быстро гаснет, субтитры пропадают, дальше играет музыка. Фразу потом не повторяем */
function cut() { song = null; talkT = 0; sub(); if (!voice) return; const a = voice; voice = null; a.onplaying = a.onended = a.onerror = null; let v = a.volume; const f = setInterval(() => { v -= .12; if (v > 0 && !a.paused) a.volume = v; else { clearInterval(f); a.pause(); } }, 30); }
const up = id => { const e = document.getElementById(id); return !!e && !e.hidden; };
/* Сюжет, реплика персонажа или телефон: молчит всё радио. Голос персонажа бывает длиннее его окошка, поэтому смотрим и на окошко, и на запись */
function busy() { const sc = document.getElementById('scene'); return up('chat') || up('call') || !!sc && sc.open || !!window.TALK && !!window.TALK.playing; }
/* Объявление остановки или разговор в салоне: музыка тише, ведущий молчит */
const aside = () => SND.talking || up('paxsay');
/* still — когда последний раз говорил персонаж, near — когда вообще кто-то говорил. Музыка возвращается через две секунды тишины, ведущий ещё позже */
let still = -1e4, near = -1e4; const calm = () => performance.now() - near > 3500;
/* Субтитры: та же рамка, что у персонажей. Пока говорит персонаж, радио уступает ему место (css) */
function sub(who, text, w) { const b = document.getElementById('radiosay'); if (!b) return; b.hidden = !who; if (!who) return; b.firstElementChild.textContent = '📻 ' + w.name.split(',')[0] + (who === 'S' ? ' · ведущая' : ' · ведущий'); b.lastElementChild.textContent = text; }
function tick() {
  if (cur < 0) return; const n = performance.now(), hold = busy(), soft = aside(), plot = inPlot(); if (hold) still = n; if (hold || soft) near = n;
  if (plot) hail = 0; if (voice && (hold || soft || plot || !voice.going && !paused && n - voice.born > 4000)) cut(); // следим и на паузе: сюжетная сцена ставит игру на паузу
  if (paused || !out()) return; const ac = bus.ac, w = WAVES[cur], want = n - still < 2000 ? 0 : soft ? .16 : 1; duck += (want - duck) * .4; bus.g.gain.setTargetAtTime(.8 * duck, ac.currentTime, .08);
  if (voice) { voice.volume = SND.on ? .7 * duck : 0; voice.muted = !SND.on; return; }
  /* Приветствие волны. При выезде радио включается раньше, чем становится известно задание (пока крутятся годы): ждём задание и ещё две секунды, вдруг это сюжет */
  if (hail) { if (early) { if (window.GAME && GAME.task) { early = 0; hail = n + 2000; } else if (n > early) hail = early = 0; } if (hail && n < hail) return; if (hail) { hail = 0; if (calm()) { talk(w); if (voice) return; } } }
  if (!song) { song = compose(w); step = 0; t0 = ac.currentTime + .15; } const dur = 60 / song.bpm / 4; if (t0 < ac.currentTime - .5) t0 = ac.currentTime + .05; // вкладка спала
  while (t0 < ac.currentTime + .35) { if (step >= song.form.length * 8 * song.w.steps) { talkT = talkT || t0; if (ac.currentTime > talkT) { talkT = 0; if (plot || !calm() || Math.random() >= w.rate) next(w); else talk(w); } return; } schedule(song.w, t0, dur); step++; t0 += dur; }
}
function hush() { cut(); if (bus) { const g = bus.g; g.gain.cancelScheduledValues(bus.ac.currentTime); g.gain.setTargetAtTime(0, bus.ac.currentTime, .03); setTimeout(() => g.disconnect(), 250); bus = null; } song = null; talkT = 0; }
function start(i) { stop(); cur = i; if (i < 0) return; duck = 1; timer = setInterval(tick, 90); const n = performance.now(); hail = Math.random() < WAVES[i].rate * .5 ? n + 900 : 0; early = window.GAME && GAME.task ? 0 : n + 9000; }
function stop() { clearInterval(timer); timer = 0; hush(); cur = -1; }
window.RADIO = { WAVES, start, stop, next() { const n = cur + 1 >= WAVES.length ? -1 : cur + 1; start(n); return n; }, pause(v) { if (paused === !!v) return; paused = !!v; if (voice) { if (v) voice.pause(); else if (busy() || aside() || inPlot()) cut(); else { voice.born = performance.now(); voice.play().catch(() => {}); } } if (bus && v) { bus.g.gain.setTargetAtTime(0, bus.ac.currentTime, .05); } }, get on() { return cur >= 0; }, weak: false, air: 0, jam() {}, /* помех больше нет, имена оставлены для старых обращений */ get name() { return cur < 0 ? '' : WAVES[cur].name; }, get kind() { return cur < 0 ? '' : WAVES[cur].kind; }, get state() { return { cur, step, talking: !!voice, song, last, list: LINES, calm: calm(), talk: () => cur >= 0 && talk(WAVES[cur]) }; } };
})();
