/* «Экзаменатор»: боковой сюжет из одной главы. За рулём Дима, вы на месте наставника и ведёте лист экзамена.
   Подсказывать нельзя: с пульта работают только «Ошибка» (F) и «Стоп» (S, пробел). Дорогу держит PUPIL.pilot, разговоры и остановки ведёт story.js.
   legs — какие ошибки ждут своего случая на каждом перегоне; несбывшиеся переходят на следующий */
(function () {
'use strict';
const N = '', U = 'Дядя Ваня', D = 'Дима', V = 'Вера', Z = 'Баба Зина', T = 'Тамара Сергеевна', K = 'Дядя Коля';
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const legs = { 1: ['signal'], 2: ['speed'], 3: ['red', 'signal'], 4: ['speed'] };
const NAME = { lights: 'Выехал без фар', signal: 'Повернул без поворотника', speed: 'Ехал быстрее, чем можно', red: 'Поздно увидел сигнал светофора', redrun: 'Проехал на красный', hit: 'Задел препятствие' };
const TIPS = { 'Внимательность': 'Следите за фарами, поворотниками и скоростью.', 'Честность': 'Диме нужна правда: на ней и учатся.', 'Выдержка': 'Записывайте и тормозите, только когда видите ошибку.' };

/* ---------- Глава ---------- */
const ZINA = { col: '#7a5a8c', leg: '#4a3f3a' }, BAGS = { col: '#b5563f', leg: '#33383b', bag: true };
const list = k => { const q = l => [...new Set(l.map(e => e.type))].map((t, i) => { const n = l.filter(e => e.type === t).length, s = NAME[t]; return s[0].toLowerCase() + s.slice(1) + (n > 1 ? ` (${n} ${n < 5 ? 'раза' : 'раз'})` : ''); }).join(', '), a = k.log.filter(e => e.ok), b = k.log.filter(e => !e.ok); return [a.length ? 'Вы отметили: ' + q(a) + '.' : 'Вы не отметили ни одной ошибки.', b.length ? 'Пропустили: ' + q(b) + '.' : k.log.length ? 'Ничего не пропустили.' : ''].concat(k.strike ? `Зачёркнуто: ${k.strike}.` : []).filter(Boolean); };
const signed = [[T, 'Подпишите. Вот здесь, где «наставник».'], [U, 'Тут же написано «экзаменатор».'], [T, 'Читайте ниже.'], [N, 'Ниже написано: «Стажировка с весны. Наставник». И пустая строчка для подписи.'], [D, 'Я на час раньше приду!'], [U, 'Куртку только надень.'], [K, 'Она на заднем сиденье лежит. Весь салон осмотрел, а свою не заметил.']];
const chapters = { story101: { exam: true, mentor: { name: D, seat: true, hit: ['Это я задел. Сам вижу.'], red: 'Красный. Сам вижу.' }, toyAt: 99, num: 'У', wx: 'snow',
  show: [{ k: 'cheer', at: 'school', al: 7, off: 7.5, from: 2, to: 2, cam: [5.6, 2, 1.2, 1.2] }],
  steps: [
    { at: 'depot', place: true, do: 'talk', seat: true, kind: 'Лист экзамена', sign: 'Учебный',
      before: [[N, 'Февраль 2025 года. У ворот учебный электробус. Дима стоит рядом в белой рубашке и без куртки.'], [U, 'Холодно же.'], [D, 'Мне жарко.'], [T, 'Иван, экзаменатор заболел. Примете вы.'], [U, 'Я его с третьего класса знаю.', '«Борт 07», глава 3'], [T, 'Вот и проверим. Обоих.'], [N, 'Вам дают планшет с листом. Увидели нарушение, жмите «Ошибка». Если опасно, жмите «Стоп». Подсказывать нельзя.']],
      after: [[N, 'Дима проверяет зеркала, ремень, двери. И берётся за руль двумя руками.']] },
    { at: 'market', do: 'on', n: 5, cast: [ZINA, { col: '#56708a' }, { col: '#c4513a' }, { col: '#4d9a5b' }], seat: true, load: 'Пассажиры садятся…', kind: 'Первая остановка',
      chat: [[D, 'Дядя Ваня, я всё правильно делаю?'], [U, 'Экзаменатор не отвечает.'], [D, 'Понял. А если моргнуть?'], [U, 'Экзаменатор не моргает.']],
      after: [[Z, 'Ваня, а чего это Димочка ведёт, а ты с бумажкой?'], [U, 'Оцениваю.'], [Z, 'Меня в сорок лет тоже оценивали. Я потом неделю пирожки не пекла.']] },
    { at: 'school', do: 'on', n: 2, cast: [BAGS, { col: '#e0a72e' }], late: true, seat: true, look: 'cheer', load: 'Дима ждёт…', kind: 'Школа № 7',
      after: [[N, 'У школы стоит Вера с третьим «Б». У детей плакат: «Дима, не бойся!»'], [V, 'Это не подсказка! Это поддержка.'], [D, 'Дядя Ваня, а можно я на них не буду смотреть? А то заплачу и не увижу знак.']] },
    { at: 'victory', do: 'on', n: 4, cast: [{ col: '#56708a', leg: '#2f3438' }, { col: '#c4513a' }, { col: '#3f6fa8' }], seat: true, load: 'Пассажиры садятся…', kind: 'Площадь',
      after: [[N, 'Последним заходит дядя Коля. С термосом.'], [K, 'Кто ведёт?'], [U, 'Дима. Экзамен сдаёт.'], [K, 'Вижу. Трогает плавно. Кто учил?'], [U, 'Пока никто.'], [K, 'Значит, смотрел, как ты ездишь.']] },
    { at: 'depot2', do: 'off', seat: true, kind: 'Решение', sign: 'В парк',
      after: () => (flush(GAME.task.ex), [[N, 'Дима глушит мотор, встаёт и идёт по салону до самого заднего сиденья. Проверяет, не забыл ли кто чего.'], [T, 'Этого в билете не было.'], [U, 'Этого и не должно быть в билете.', '«Двенадцать метров», глава 2'], [K, 'Я просил вписать. Сказали, это и так все знают.'],
        { page: { title: 'Лист экзамена', date: 'Что вы записали', text: list(GAME.task.ex), go: 'Дальше' } },
        { who: D, ask: 'Дядя Ваня, только честно.', opts: [
          { t: 'Ошибки есть. Но ехал ты как водитель', say: GAME.task.ex.log.some(e => e.ok) ? [[D, 'А какие ошибки?'], [U, 'Вот. Все. Дома на холодильник повесишь.']] : [[D, 'А какие ошибки?'], [U, 'Лист пустой. Значит, плохо смотрел я.']] },
          { t: 'Ни одной ошибки', set: { lie: true }, say: [[T, 'Одну я видела сама.'], [D, 'Я тоже. Фары. Дядя Ваня, не надо меня жалеть.']] },
          { t: 'Сам знаешь, где ошибся?', say: [[D, 'Фары забыл. И по сторонам смотрел меньше, чем на вас.'], [U, 'Кто помнит, тот не повторит.']] }] },
        { who: T, ask: 'Ваше решение, экзаменатор?', opts: [
          { t: 'Сдал', set: { pass: true }, say: signed },
          { t: 'Пересдача', say: [[D, 'Понял. Когда приходить?'], [U, 'Завтра в пять утра.'], [N, 'Назавтра он сдаёт. Ошибок в листе уже нет.']].concat(signed) }] }]) }
  ] } };
const pages = { 101: { title: 'Лист экзамена', date: 'Февраль 2025 года', text: ['Фары: забыл.', 'Опоздавшую: подождал.', 'Салон: осмотрел сам.', 'Решение: сдал. Экзаменатор тоже.'] } };
{ const F = CFG.BUSES.kamazlearn, b = Object.assign({}, F, { id: 's10a', tab: 'story', mission: 'story101', city: 'y2020', price: 0, years: 'Сюжет, глава 1: 2025 год', name: 'Учебный КАМАЗ, экзаменатор', board: 'Учебный', liveries: [F.liveries[0]], liveryLocked: true }); b.g = Object.assign({}, F.g);
  CFG.BUSES.s10a = b; CFG.MISSIONS.story101 = { bus: 's10a', story: true, night: false, name: 'Глава 1. Без подсказок', text: 'Февраль 2025 года. Экзаменатор заболел, и лист отдают вам. За рулём тот, кого вы знаете слишком хорошо…', pay: 1500 }; }
DUR.MIN.story101 = 7; Object.assign(STORIES.chapters, chapters); Object.assign(STORIES.pages, pages);
{ const A = STORIES.sagas; A.splice(A.findIndex(g => g.name === 'Место сзади') + 1, 0, { name: 'Экзаменатор', side: true, after: 'Место сзади', list: ['story101'] }); }

/* ---------- Лист ---------- */
const task = () => window.GAME && GAME.task, ex = () => { const t = task(); return t && t.ex && !t.over ? t.ex : null; };
function begin(tk) { const s = GAME.st; s.lights = false; GAME.bus.setLights(false); s.turn = 0; s.wip = 2; s.pax = 1; GAME.bus.setRiders(1); tk.ex = { exam: true, kind: 'exam', phase: 'stop', plan: [], log: [], strike: 0, calm: 100, t: 0, i: -1, P: null, k: 0, hits: 0 }; }
function late(p) { const e = CFG.STOPS.school, q = CITY.point(CITY.shift(e, -26), CITY.curb(e) + 2.2); p.x = q.x; p.z = q.z; } // женщина с пакетами далеко от остановки
const note = (k, e) => { if (e.ok) return; e.ok = true; SND.coin(); UI.toast('Записано: ' + NAME[e.type].toLowerCase(), 'good'); };
const slip = (k, type) => { const i = k.plan.indexOf(type); if (i >= 0) k.plan.splice(i, 1); k.err = { type, t: 0 }; };
const close = (k, back) => { const e = k.err; if (!e) return; k.err = null; k.last = k.t; if (back && !e.ok) k.plan.push(e.type); else k.log.push(e); };
const flush = k => { if (k.err) close(k, k.err.past === undefined); if (k.bump) { k.log.push(k.bump); k.bump = null; } }; // перед листом: всё, что ещё не закрыто
const bend = e => e && CITY.edges.filter(q => q[0] + '' === e.b + '' || q[1] + '' === e.b + '').length < 3; // улица просто изгибается, перекрёстка нет
/* Кнопка «Ошибка» */
function mark() {
  const k = ex(); if (!k || GAME.paused || k.t - (k.mt || -9) < .7) return; k.mt = k.t;
  const live = [k.err, k.bump, k.dark].filter(e => e && !(e.type === 'speed' && !e.fast)), e = live.find(q => !q.ok); if (e) { note(k, e); return; }
  if (k.trap) { if (!k.trapped) { k.trapped = true; k.strike++; STORY.cut([[T, 'Иван, а вы бы уехали?'], [U, 'Вычёркиваю.']]); SND.tick(true); } return; }
  if (live.length) { UI.hint('Это уже записано', 1.4); return; } if (k.err) { UI.hint('Скорость пока в пределах', 1.4); return; }
  k.strike++; k.calm = Math.max(0, k.calm - 10); SND.bad(); UI.toast('Ошибки здесь не было, запись зачёркнута', 'bad');
}
/* Что в это время делает Дима. Вызывает PUPIL.pilot, возвращает нужную скорость */
function watch(k, dt, c) {
  const s = c.s, v = c.v; let vt = c.vt; const want = q => !k.err && k.plan.includes(q) && k.t - (k.last || 0) > 6; if (k.err) k.err.t += dt;
  /* Поворотник: левый при отъезде, правый перед остановкой, перед поворотом заранее, налево ещё до перестроения */
  k.gone = (k.gone || 0) + dt; const put = q => { if (s.turn === q || k.t - (k.st || -9) < 1.5) return false; s.turn = q; k.st = k.t; return true; }; const far = c.dir < 0 ? 66 : 42, sig = k.err && k.err.type === 'signal' && k.err.past === undefined;
  if (want('signal') && c.dir && c.turnAt < far && c.turnAt > 22 && !(c.e && c.turnAt < c.e.L - c.e.s + 15 && bend(c.e))) { slip(k, 'signal'); s.turn = 0; k.sg = 0; }
  else if (!sig) { if (c.dir && c.turnAt < far && c.turnAt > -2) { put(c.dir); k.sg = 0; } else { const w = c.end < 32 ? 1 : k.gone < 4 ? -1 : 0; if (w) { if (put(w)) k.sg = w; } else if (k.sg) { k.sg = 0; s.turn = 0; } } }
  if (want('red') && c.red < 66 && c.red > Math.max(20, v * v / 7 + 14) && v > 5) slip(k, 'red');
  if (want('speed') && v > 11 && c.red > 150 && c.turnAt > 90 && c.end > 90 && vt > 12) slip(k, 'speed');
  const e = k.err, stop = c.hand.down || c.hand.hand;
  if (e && e.past !== undefined) { if ((e.past -= dt) <= 0) close(k); } // ошибка позади, но записать её ещё можно
  else if (e && e.type === 'signal') { if (stop) note(k, e); if (!c.dir || c.turnAt < 3) e.past = 5; }
  else if (e && e.type === 'speed') { if (v > 16.9) e.fast = true; if (stop && e.fast || e.t > 9 || (c.red < 45 || c.end < 45 || c.turnAt < 40) && e.t > 1.5) { if (e.fast) { if (stop) note(k, e); e.past = 4; } else close(k, true); } }
  else if (e && e.type === 'red') {
    if (stop) { note(k, e); e.past = 4; k.free = 6; STORY.cut([[D, 'Всё? Я не сдал?'], [U, 'Едем дальше. Экзаменатор не отвечает.']]); }
    else if (c.red > 1e8) close(k, true); else if (c.red < v * v / 7 + 6) { e.past = 6; STORY.cut([[Z, 'Держусь, держусь!'], [D, 'Я его видел. Поздно, но видел.']]); }
  }
  k.free = Math.max(0, (k.free || 0) - dt);
  if (stop) { if (v > 2 && !k.err && !k.bump && !k.dark && !c.block && !k.free) { k.press = (k.press || 0) + dt; if (k.press > .5) { k.press = -10; k.calm = Math.max(0, k.calm - 20); SND.bad(); UI.toast('Опасности не было. Это торможение записали вам', 'bad'); } } vt = 0; } else k.press = Math.min(0, (k.press || 0) + dt);
  if (k.bump && k.bump.type === 'hit' && k.bump.t < 3) vt = 0; k.pv = v; // после удара водитель обязан остановиться
  return vt;
}
/* Остановки: двери открывает и закрывает Дима. h — подсказка, которую дал бы обычный водительский рейс */
let mine = false; const doors = () => { mine = true; GAME.act.doors(); mine = false; };
function step(dt, t, z, tk, h) {
  const k = tk.ex, s = tk.steps[tk.i], st = GAME.st; if (!s || tk.over) return ''; k.t += dt; if (!s.began) return ''; const still = Math.abs(st.v) < .2;
  if (k.i !== tk.i) { k.i = tk.i; k.P = null; k.plan = k.plan.concat(legs[tk.i] || []); k.phase = z && still ? 'stop' : 'go'; k.away = 0; k.gone = 0; if (tk.i === 1) { k.dark = { type: 'lights', t: 0 }; UI.hint(matchMedia('(pointer:coarse)').matches ? 'Внизу две кнопки: «Ошибка» и «Стоп»' : 'F — «Ошибка». S — «Стоп»', 5); } }
  const r = GAME.run; if (r && r.hit > k.hits) { k.hits = r.hit; if (!k.bump && (k.pv || 0) > 1) k.bump = { type: 'hit', t: 0 }; } if (r && r.red > (k.reds || 0)) { k.reds = r.red; if (!k.bump) k.bump = { type: 'redrun', t: 0 }; } if (k.bump && (k.bump.t += dt) > 6) { k.log.push(k.bump); k.bump = null; }
  if (k.phase !== 'stop') return tk.i === 1 && k.t < 60 ? 'Дима за рулём. Увидели нарушение, жмите «Ошибка»' : '';
  k.gone = 0; k.pv = 0; if (k.err && (k.err.past === undefined || (k.err.past -= dt) <= 0)) close(k, k.err.past === undefined);
  if (!z) { if ((k.away += dt) > 2) { k.away = 0; k.P = null; k.phase = 'go'; } return ''; }
  if (tk.i === 1 && k.dark) { k.log.push(k.dark); k.dark = null; st.lights = true; GAME.bus.setLights(true); }
  if (s.do === 'on' || s.do === 'off') {
    if (!st.doorOpen && !s.opened && still) { s.opened = 1; s.shut = 0; doors(); }
    const run = !!(s.late && !s.wait.length && s.going); if (run && !k.trap && !s.told) { s.told = 1; STORY.say([[N, 'К остановке бежит женщина с пакетами. По расписанию пора ехать. Дима ждёт.']]); } k.trap = run;
    const ready = tk.busy && st.door > .9 && (s.do === 'on' ? !s.wait.length && !s.going : st.pax <= (s.keep || 0)); if (ready && st.doorOpen && (s.shut += dt) > 1) doors();
  }
  return /Откройте|Закройте|Остановитесь|Вернитесь/.test(h || '') ? '' : h;
}
/* С места экзаменатора нельзя помочь: лишние кнопки молчат, F записывает ошибку */
const DEAF = ['left', 'right', 'lights', 'hazard', 'salon', 'horn', 'beacon', 'siren', 'wipers', 'wipOn', 'wipUp', 'wipDown', 'fan', 'cruise', 'hold', 'tow', 'fix', 'walk', 'phone', 'cablight', 'metro'];
function act(n) { if (!ex() || mine) return false; if (n === 'doors') { mark(); return true; } if (DEAF.includes(n)) { UI.hint('Экзаменатор не помогает', 1.2); return true; } return false; }
const hud = (tk, H) => { const n = tk.ex.log.concat(tk.ex.err || [], tk.ex.dark || [], tk.ex.bump || []).filter(e => e.ok).length; return Object.assign(H, { num: 'У', bar: 'Записано ошибок', v: clamp(n / 6, 0, 1), n: String(n), noDoor: true }); };
const bars = tk => { const k = tk.ex, n = k.log.length; return [['Внимательность', n ? Math.round(k.log.filter(e => e.ok).length / n * 100) : 100], ['Честность', STORY.vars.lie ? 40 : 100], ['Выдержка', k.calm]]; };
const rows = tk => { const k = tk.ex; return [['Ошибок у Димы', k.log.length], ['Вы записали', k.log.filter(e => e.ok).length], ['Зачеркнули', k.strike], ['Решение', STORY.vars.pass ? 'сдал' : 'сдал со второго раза']]; };
/* Строка над кнопками: что сейчас включено. На телефоне лампочек приборов не видно */
setInterval(() => { const on = !!ex() && GAME.mode === 'drive'; document.body.classList.toggle('exam', on); if (!on) return; const s = GAME.st, t = `Фары: ${s.lights ? 'вкл.' : 'выкл.'} · Поворотник: ${s.turn < 0 ? 'левый' : s.turn > 0 ? 'правый' : 'нет'}`, p = $('exS'); if (p.textContent !== t) p.textContent = t; }, 150);
window.EXAM = { begin, late, watch, step, act, mark, hud, bars, rows, TIPS, get on() { return !!ex(); } };
})();
