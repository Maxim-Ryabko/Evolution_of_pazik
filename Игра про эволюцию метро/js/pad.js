/* Контроллер PS5 (и другие геймпады). Один и тот же файл лежит во всех трёх играх. */
(() => {
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const KIND = window.BUS ? 'bus' : /метро/i.test(document.title) ? 'metro' : 'el', NAMES = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', '↑', '↓', '←', '→', 'PS', 'тачпад'];
let longT = 0, on = false, prev = [], was = '', lastScope = null, cur = null, curAt = null, pick = false, nav = { d: '', t: 0 }, rep = {}, held = {}, far = null, farAt = 0, last = 0, looked = false, shake = 0, seen = false, used = -1e9, gone = 0; const STAY = 2000; // столько подсказки держатся после последнего касания контроллера
const vis = e => !!e && !e.hidden && !e.closest('[hidden]') && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';

/* ---- чтение контроллера ---- */
function raw() {
  if (far && performance.now() - farAt < 400) return far; // метро внутри автобусной игры: кнопки передаёт большое окно
  let all = []; try { all = [...navigator.getGamepads()].filter(g => g && g.connected && g.buttons.length > 9); } catch (e) { return null; }
  if (!all.length) return null; const busy = g => g.buttons.some(b => b.pressed) || Math.abs(g.axes[0]) > .4, g = all.find(busy) || all.find(x => x.index === raw.i) || all[0]; raw.i = g.index;
  let b = g.buttons.map(x => x.value > 0 ? x.value : x.pressed ? 1 : 0), a = [...g.axes];
  if (g.mapping !== 'standard' && /054c|dualsense|wireless controller/i.test(g.id)) { // порядок кнопок без стандартной раскладки
    const h = a.length > 9 ? a[9] : 9, dir = h > 1.05 || h < -1.05 ? -1 : Math.round((h + 1) * 3.5), n = b, D = (...k) => k.includes(dir) ? 1 : 0;
    b = [n[1], n[2], n[0], n[3], n[4], n[5], n[6], n[7], n[8], n[9], n[10], n[11], D(7, 0, 1), D(3, 4, 5), D(5, 6, 7), D(1, 2, 3), n[12], n[13]].map(x => x || 0); a = [a[0], a[1], a[2], a.length > 5 ? a[5] : a[3]];
  }
  return { b, a: a.slice(0, 4).map(x => x || 0) };
}
const dead = (x, y, k = .16) => { const l = Math.hypot(x, y); if (l < k) return [0, 0]; const m = Math.min(1, (l - k) / (1 - k)) / l; return [x * m, y * m]; };

/* ---- нажатия: игра получает обычные клавиши ---- */
function key(code) { const t = scope() || document.body, o = { code, key: code.replace(/^Key|^Digit/, ''), bubbles: true, cancelable: true }; const ok = t.dispatchEvent(new KeyboardEvent('keydown', o)); t.dispatchEvent(new KeyboardEvent('keyup', o)); return ok; }
function put(k, v) { if (v) { GAME.input[k] = v; held[k] = 1; } else if (held[k]) { GAME.input[k] = 0; held[k] = 0; } }
const drop = () => { for (const k in held) put(k, 0); };

/* ---- где мы сейчас ---- */
function scope() {
  const m = $('modal'); if (m && !m.hidden) return $('padHelp') && $('padHelp').open ? $('padHelp') : $('box'); const d = [...document.querySelectorAll('dialog[open]')]; if (!d.length) return null; if (d.length === 1) return d[0];
  const h = document.elementFromPoint(innerWidth / 2, innerHeight / 2), t = h && h.closest('dialog[open]'); return t || d[d.length - 1];
}
function where() {
  if (!window.GAME || !GAME.mode) return 'none'; if (KIND === 'bus' && window.METRO && METRO.on && $('metroWin')) return 'frame';
  if (scope()) return 'menu'; if (GAME.mode === 'garage' || GAME.mode === 'depot') return 'menu'; if (pick) return 'menu';
  if (KIND !== 'bus') return KIND; return GAME.mode === 'train' ? 'ride' : WALK.on || window.CONTROL && CONTROL.on ? 'walk' : 'bus';
}
const seenKey = list => { for (const [id, code] of list) if (vis($(id))) return code; return null; };
const extra = () => seenKey([['bFix', 'KeyY'], ['bHold', 'KeyR'], ['bSiren', 'KeyV'], ['bBeacon', 'KeyB'], ['bGar', 'KeyB']]) || 'KeyK';
const MAPS = {
  bus: { 0: 'KeyF', 1: 'KeyO', 3: 'Enter', 4: 'KeyQ', 5: 'KeyE', 9: 'Escape', 10: () => vis($('bQuack')) && $('bBeacon').classList.contains('on') ? 'Digit1' : 'KeyH', 11: 'KeyC', 12: 'KeyL', 13: 'KeyX', 14: 'KeyN', 15: extra },
  walk: { 1: 'KeyZ', 2: 'KeyT', 3: 'Enter', 4: 'KeyQ', 5: 'KeyE', 9: 'Escape', 11: 'KeyC', 12: 'KeyL', 13: 'KeyX', 14: 'KeyK', 15: 'KeyF' },
  ride: { 0: 'KeyF', 1: 'KeyH', 2: 'KeyX', 3: 'KeyN', 4: 'KeyA', 5: 'KeyD', 9: 'Escape', 11: 'KeyC', 12: 'KeyL', 13: 'KeyK' },
  el: { 0: 'KeyF', 1: 'KeyH', 2: 'KeyX', 3: 'Digit2', 4: 'KeyA', 5: 'KeyD', 9: 'Escape', 11: 'KeyC', 12: 'KeyL', 13: 'KeyK', 14: 'Digit1', 15: 'Digit4' },
  metro: { 0: 'KeyF', 1: 'KeyH', 2: 'KeyX', 3: () => seenKey([['bDown', 'KeyR'], ['bOut', 'Enter'], ['bDeck', 'KeyR'], ['bSeat', 'KeyE'], ['bTr', 'KeyT'], ['bBack', 'KeyB']]) || 'Digit2', 4: 'KeyA', 5: 'KeyD', 9: 'Escape', 11: 'KeyC', 12: 'KeyO', 13: 'Digit7', 14: 'Digit1', 15: 'Digit4' }
};
const TRAINS = ['ride', 'el', 'metro'];

/* ---- меню: рамка ходит по кнопкам ---- */
const root = () => scope() || document.body, SEL = 'button,a[href],input,select,summary,[role="button"],[role="tab"],[tabindex="0"]';
function items() { const r = root(), out = []; for (const e of r.querySelectorAll(SEL)) { if (e.disabled || e.type === 'hidden' || !vis(e) || e.id === 'lever') continue; const q = e.getBoundingClientRect(); if (q.width < 4 || q.height < 4) continue; if (r === document.body) { if (e.closest('dialog')) continue; if (q.right < 0 || q.left > innerWidth) continue; } out.push(e); } return out; }
function mark(e, quiet) { if (cur && cur !== e) cur.classList.remove('pad-on'); cur = e; if (!e) return; e.classList.add('pad-on'); if (!quiet) e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const q = e.getBoundingClientRect(); curAt = { x: q.left + q.width / 2, y: q.top + q.height / 2, t: e.textContent.trim().slice(0, 40), id: e.id }; }
function startBtn() { return items().find(e => /^(Выйти на линию|На линию|Выйти на маршрут|Отправиться|В рейс|Поехали|Начать|Продолжить|Понятно|Дальше)/i.test(e.textContent.trim())); }
function keep() { // кнопки перерисовались — рамка остаётся на том же месте
  if (cur && cur.isConnected && vis(cur) && root().contains(cur)) return; const L = items(); if (cur) cur.classList.remove('pad-on'); cur = null; if (!L.length) return;
  let e = null; if (curAt) { e = curAt.id && L.find(x => x.id === curAt.id) || curAt.t && L.find(x => x.textContent.trim().slice(0, 40) === curAt.t); if (!e) e = L.map(x => { const q = x.getBoundingClientRect(); return [Math.hypot(q.left + q.width / 2 - curAt.x, q.top + q.height / 2 - curAt.y), x]; }).sort((a, b) => a[0] - b[0])[0][1]; }
  mark(e || startBtn() || L[0]);
}
function move(d) {
  keep(); if (!cur) return; if (d === 'l' || d === 'r') { const s = d === 'r' ? 1 : -1; if (cur.type === 'range') { const st = +cur.step || 1, w = (+cur.max - +cur.min) / 20; cur.value = +cur.value + s * Math.max(st, Math.round(w / st) * st); for (const n of ['input', 'change']) cur.dispatchEvent(new Event(n, { bubbles: true })); return; } if (cur.tagName === 'SELECT') { const i = clamp(cur.selectedIndex + s, 0, cur.options.length - 1); if (i !== cur.selectedIndex) { cur.selectedIndex = i; for (const n of ['input', 'change']) cur.dispatchEvent(new Event(n, { bubbles: true })); } return; } }
  const a = cur.getBoundingClientRect(), hor = d === 'l' || d === 'r', s = d === 'r' || d === 'd' ? 1 : -1; let best = null, bv = 1e9;
  for (const e of items()) { if (e === cur) continue; const q = e.getBoundingClientRect(), c0 = hor ? (a.left + a.right) / 2 : (a.top + a.bottom) / 2, c1 = hor ? (q.left + q.right) / 2 : (q.top + q.bottom) / 2; if ((c1 - c0) * s < 4) continue;
    const gap = Math.max(0, hor ? s > 0 ? q.left - a.right : a.left - q.right : s > 0 ? q.top - a.bottom : a.top - q.bottom), side = Math.max(0, hor ? Math.max(q.top - a.bottom, a.top - q.bottom) : Math.max(q.left - a.right, a.left - q.right)), off = Math.abs(hor ? (q.top + q.bottom - a.top - a.bottom) / 2 : (q.left + q.right - a.left - a.right) / 2), v = gap + side * 2.6 + off * .25 + (hor && side > 0 ? 160 : 0); if (v < bv) { bv = v; best = e; } }
  if (best) mark(best);
}
function press() { keep(); if (!cur) return; const e = cur; if (e.tagName === 'SELECT' || e.type === 'range') return; if (window.SND && SND.init) SND.init(); e.click(); }
function back() {
  if (pick) { pick = false; mark(null); return; } const s = scope(); if (!s) return; if (s.tagName !== 'DIALOG') { const b = [...s.querySelectorAll('button')].find(x => /продолжить|закрыть|назад|отмена|понятно/i.test(x.textContent)); if (b) b.click(); return; }
  if (!key('Escape') || !s.open) return; const c = new Event('cancel', { cancelable: true }); if (s.dispatchEvent(c) && s.open) s.close();
}
function tabs(s) { const L = [...root().querySelectorAll('[role="tab"]')].filter(vis); if (!L.length) return; const i = L.findIndex(x => x.getAttribute('aria-selected') === 'true'), n = L[(i + s + L.length) % L.length], t = n.textContent; n.click(); const m = [...root().querySelectorAll('[role="tab"]')].find(x => x.textContent === t); mark(m || null); }
function scroller() { let e = cur; while (e && e !== document.body) { if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e; e = e.parentElement; } return scope(); }

/* ---- подсказки ---- */
const HELP = {
  bus: [['R2 / L2', 'газ / тормоз и задний ход, сила зависит от нажатия'], ['Левый стик', 'руль'], ['Правый стик', 'осмотреться'], ['✕', 'двери'], ['□', 'ручник'], ['○', 'дворники, каждое нажатие — другая скорость'], ['△', 'выйти из автобуса, сесть обратно, войти в метро'], ['L1 / R1', 'поворотники'], ['R3', 'камера'], ['L3', 'сигнал'], ['↑', 'фары; подержать — круиз-контроль, у машин с 2000 года'], ['←', 'радио'], ['↓', 'аварийка'], ['→', 'ремонт на СТО, багажник, сирена, гирлянда, а если их нет — свет в салоне'], ['Пешком', 'левый стик — идти, R2 — бег, ✕ — прыжок, ○ — телефон, □ — подогнать машину'], ['В электричке', 'R2 / L2 — рукоятка, L1 / R1 — двери, ✕ — закрыть, □ — рукоятка в ноль, △ — объявить']],
  train: [['R2', 'рукоятка на шаг к тяге, удерживайте для набора'], ['L2', 'рукоятка на шаг к тормозу'], ['□', 'рукоятка в ноль'], ['L3 + R3', 'экстренное торможение'], ['L1 / R1', 'двери слева / справа'], ['✕', 'закрыть двери'], ['○', 'гудок'], ['R3', 'камера'], ['Правый стик', 'осмотреться']]
};
const TAIL = [['Тачпад или Create в кабине', 'курсор для тумблеров: правый стик — вести, ✕ — нажать, ○ — убрать. После паузы и смены камеры он возвращается сам'], ['Create (на PS4 Share) или тачпад', 'вне кабины: выбрать любую кнопку на экране: ✕ — нажать, ○ — выйти из выбора'], ['Options', 'пауза, а в депо — на линию'], ['В меню', 'стик или стрелки — рамка, ✕ — выбрать, ○ — назад, L1 / R1 — вкладки, правый стик — крутить машину и листать'], ['L3 + R3 в депо', 'меню «Читы»']];
function help() {
  let d = $('padHelp'); if (!d) { d = document.createElement('dialog'); d.id = 'padHelp'; const L = (KIND === 'bus' ? HELP.bus : HELP.train.concat(KIND === 'el' ? [['△, ←, →', 'объявления'], ['↑ / ↓', 'прожектор / свет в салоне']] : [['△', 'выйти в город, пересадка, осадить поезд, а если их нет — объявление'], ['←, →, ↓', 'объявления'], ['↑', 'автоведение, у «Москвы»']])).concat(TAIL); d.innerHTML = '<h2>Управление контроллером</h2><dl>' + L.map(x => `<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('') + '</dl><button>Понятно</button>'; d.querySelector('button').onclick = () => d.close(); d.addEventListener('close', () => { const h = $('help'); if (h && h.open) h.close(); }); document.body.append(d); }
  if (!d.open) d.showModal();
}
const bar = document.createElement('div'); bar.id = 'padBar';
const CSS = document.createElement('style'); CSS.textContent = `body.pad kbd{font-size:14px!important;font-weight:700!important;opacity:1!important}.pad-on{outline:4px solid #ffd23f!important;outline-offset:2px!important;box-shadow:0 0 0 7px rgba(0,0,0,.55)!important}
#padBar{position:fixed;left:50%;bottom:6px;transform:translateX(-50%);z-index:60;padding:5px 14px;border-radius:9px;background:rgba(12,16,24,.86);color:#fff;font:700 15px "PT Sans",Arial,sans-serif;white-space:pre;pointer-events:none;display:none}
#padDot{position:fixed;left:-7px;top:-7px;width:14px;height:14px;box-sizing:border-box;border-radius:50%;z-index:61;pointer-events:none;background:rgba(255,255,255,.92);border:2px solid #10151f;box-shadow:0 0 0 1.5px rgba(255,255,255,.75)}#padDot[hidden]{display:none}#padDot.hot{background:#ffd23f;box-shadow:0 0 0 4px rgba(255,210,63,.6)}#padDot.tap{animation:padtap .22s}@keyframes padtap{40%{background:#5bff8a;box-shadow:0 0 0 9px rgba(91,255,138,.55)}}
#padBox,#padTag{position:fixed;z-index:60;pointer-events:none;box-sizing:border-box}#padBox{border:3px solid #4fc3ff;border-radius:7px;background:rgba(79,195,255,.2);box-shadow:0 0 12px rgba(79,195,255,.7)}#padTag{padding:5px 11px;border-radius:8px;background:rgba(12,16,24,.92);color:#fff;font:700 16px "PT Sans",Arial,sans-serif;white-space:nowrap}#padBox[hidden],#padTag[hidden]{display:none}
#padBar.on{display:block}#padHelp{margin:auto;max-width:760px;width:92vw;max-height:92vh;overflow:auto;box-sizing:border-box;border:0;border-radius:16px;padding:20px 24px;background:#141b28;color:#fff;font:16px/1.3 "PT Sans",Arial,sans-serif}
#padHelp::backdrop{background:rgba(5,8,14,.6)}#padHelp h2{margin:0 0 12px;font-size:24px}#padHelp dl{display:grid;grid-template-columns:max-content 1fr;gap:6px 16px;margin:0 0 16px}#padHelp dt{font-weight:700;color:#ffd23f;max-width:170px}#padHelp dd{margin:0}
#padHelp button{font:700 18px "PT Sans",Arial,sans-serif;padding:11px 26px;border:0;border-radius:10px;background:#5bd0ff;color:#0b1420;cursor:pointer}@media(max-width:700px),(max-height:500px){#padBar{font-size:12px}}`;
document.head.append(CSS); document.body.append(bar); document.body.dataset.pad = KIND;
const CODE = t => /^[A-Z]$/.test(t) ? 'Key' + t : /^\d$/.test(t) ? 'Digit' + t : t === 'Esc' ? 'Escape' : t;
function glyphs(w) { const M = MAPS[w]; if (!M) return null; const o = {}; for (const i in M) { const c = typeof M[i] === 'function' ? M[i]() : M[i]; if (!(c in o)) o[c] = NAMES[i]; } o.KeyP = 'Options'; if (TRAINS.includes(w)) { o.KeyW = 'R2'; o.KeyS = 'L2'; o.Space = 'L3 + R3'; } else { o.KeyW = 'R2'; o.KeyS = 'L2'; o.KeyA = 'левый стик'; o.KeyD = 'левый стик'; o.Space = '□'; if (w === 'walk') { o.ShiftLeft = o.Shift = 'R2'; o.Space = '✕'; o.KeyW = 'левый стик'; } } return o; }
function label(w) { // на кнопках экрана вместо букв клавиатуры — знаки контроллера
  const g = on && glyphs(w); for (const k of document.querySelectorAll('kbd')) { if (k.dataset.k === undefined) k.dataset.k = k.textContent; const c = CODE(k.dataset.k), t = g ? g[c] || '' : on ? '' : k.dataset.k; if (k.textContent !== t) k.textContent = t; const h = t ? '' : 'none'; if (k.style.display !== h) k.style.display = h; }
  if (!g) return; for (const id of ['hint', 'lText']) { const e = $(id); if (!e) continue; for (const n of e.childNodes) { if (n.nodeType !== 3) continue; const s = n.data, r = words(s, g); if (r !== s) n.data = r; } }
}
const words = (s, g) => s.replace(/\b([A-Z]), стрелка [а-яё]+ или кнопка «[^»]+»/g, (m, k) => g['Key' + k] || m).replace(/(клавиш)(а|у|ей|и|ой)? ([A-Z]|Enter|Esc|\d)(?![A-Za-z])/g, (m, a, e, k) => g[CODE(k)] ? 'кнопк' + (e === 'ей' ? 'ой' : e || 'а') + ' ' + g[CODE(k)] : m).replace(/: ([A-Z])$/, (m, k) => g[CODE(k)] ? ': ' + g[CODE(k)] : m).replace(/(^|[.!] )(Enter|[A-Z]) — /g, (m, a, k) => g[CODE(k)] ? a + g[CODE(k)] + ' — ' : m);
function wake() { if (on) return; on = true; document.body.classList.add('pad'); let first = true; try { first = !localStorage.getItem('pad-help'); localStorage.setItem('pad-help', '1'); } catch (e) { /* память браузера закрыта */ } if (first && !seen && where() === 'menu' && !scope()) help(); seen = true; }
function sleep() { if (!on) return; on = false; document.body.classList.remove('pad'); pick = false; cursor(false); mark(null); bar.classList.remove('on'); label(''); }

/* ---- осмотреться ---- */
function look(w, x, y, dt) {
  const k = 980 * dt, dx = x * k, dy = y * k, mv = x || y;
  if (KIND === 'bus') { if (!mv) return; const o = GAME.orbit, cab = w === 'ride' ? RIDE.cam === 0 : w === 'bus' && GAME.camMode === 1; o.yaw -= dx * (cab ? .0045 : .006); if (cab) o.yaw = clamp(o.yaw, -2.4, 2.4); o.pitch = clamp(o.pitch + dy * .003, -.25, .9); o.idle = 0; return; }
  const L = GAME.look, cab = GAME.camMode === 0; if (!L) return; if (mv) { looked = true; if (KIND === 'el') { const s = cab ? 1 : -1; L.yaw = clamp(L.yaw + dx * .0045 * s, cab ? -1.5 : -9, cab ? 1.5 : 9); L.pitch = clamp(L.pitch - dy * .003 * s, -.6, .9); } else { const m = GAME.camMode === 2 ? 3.2 : 1.6; L.yaw = clamp(L.yaw - dx * .0045, -m, m); L.pitch = clamp(L.pitch - dy * .003, -.8, .6); } } else if (looked && cab) { const q = Math.exp(-dt * 5); L.yaw *= q; L.pitch *= q; if (Math.abs(L.yaw) + Math.abs(L.pitch) < .004) { L.yaw = L.pitch = 0; looked = false; } }
}
function turn(x, y, dt) { const k = 620 * dt; if (KIND === 'bus') { if (GAME.mode === 'garage') UI.orbit(x * k, y * k); } else if (KIND === 'el') { const o = GAME.orb; o.yaw = clamp(o.yaw - x * k * .006, -2.5, 1); o.pitch = clamp(o.pitch + y * k * .004, .02, .5); } else { const o = GAME.orbit; o.a += x * k * .006; o.hand = true; o.y = clamp(o.y + y * k * .012, .6, 6); } }
function rumble(s, ms) { try { const g = [...navigator.getGamepads()].find(q => q && q.index === raw.i), v = g && g.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: s * .7 }).catch(() => 0); } catch (e) { /* без вибрации */ } }

/* ---- маленький курсор в кабине: правый стик ведёт, ✕ нажимает тумблер или кнопку под ним ---- */
const dot = document.createElement('div'), hand = { on: false, x: 0, y: 0, hot: false, t: 0 }; dot.id = 'padDot'; dot.hidden = true; document.body.append(dot);
const box = document.createElement('div'), tag = document.createElement('div'); box.id = 'padBox'; tag.id = 'padTag'; box.hidden = tag.hidden = true; document.body.append(box, tag);
/* Названия тумблеров. Имя действия подсматриваем у самой кабины: она возвращает его, когда луч попал в кнопку */
const SAY = { lights: KIND === 'bus' ? 'Фары' : 'Прожектор', salon: 'Свет в салоне', cablight: 'Свет в кабине', fan: 'Обдув', wipers: 'Дворники', wipOn: 'Дворники', wipUp: 'Дворники быстрее', wipDown: 'Дворники медленнее', radio: 'Радио', radioOn: 'Радио', radioPrev: 'Прошлая волна', radioNext: 'Следующая волна', garland: 'Гирлянда', horn: 'Сигнал', hazard: 'Аварийка', doors: 'Все двери', beacon: 'Маячки', siren: 'Сирена', quack: '«Крякалка»', hold: KIND === 'metro' ? 'Объявление' : 'Багажник', left: 'Левый поворотник', right: 'Правый поворотник', doorL: 'Двери слева', doorR: 'Двери справа', close: 'Закрыть двери', ann2: 'Объявление «Отойдите»', ann4: 'Объявление «Не забывайте»', auto: 'Автоведение', camera: 'Камера', zero: 'Сбросить пробег', where: 'Куда ехать', 'page:map': 'Карта' };
let aim = null; const spy = (o, k) => { const f = o && o[k]; if (typeof f === 'function') o[k] = function (...a) { return aim = f.apply(this, a); }; };
spy(window.CAB, 'hit'); spy(window.CARCAB, 'hit'); spy(window.EL_CAB, 'hit'); spy(window.TRAIN, 'keyAt');
const say = a => !a ? KIND === 'metro' ? 'Камеры' : KIND === 'bus' ? 'Пульт наставника' : '' : SAY[a] ? a === 'horn' && (KIND !== 'bus' || was === 'ride') ? 'Гудок' : SAY[a] : a.startsWith('door:') ? 'Дверь ' + (+a.slice(5) + 1) : a.startsWith('wave:') ? 'Волна радио' : '';
const cabin = w => w === 'bus' ? GAME.camMode === 1 : w === 'ride' ? RIDE.cam === 0 : w === 'el' || w === 'metro' ? GAME.camMode === 0 : false;
function cursor(v) { if (hand.on === v) return; hand.on = v; if (!v) frame(null); hand.hot = false; dot.hidden = !v; if (v) { if (!hand.x || hand.x > innerWidth || hand.y > innerHeight) { hand.x = innerWidth / 2; hand.y = innerHeight * .62; } hand.t = 0; } else { bar.classList.remove('on'); const e = $('view'); if (e) e.style.cursor = ''; } }
const under = () => { const e = document.elementFromPoint(hand.x, hand.y), b = e && e.closest(SEL); return b && !b.disabled ? b : e; };
function poke(e, types, px = hand.x, py = hand.y) { // касание в точке курсора; захват указателя у поддельного касания невозможен, на это время он отключён
  const own = Object.prototype.hasOwnProperty.call(e, 'setPointerCapture'); if (!own) e.setPointerCapture = () => 0;
  try { for (const n of types) e.dispatchEvent(new PointerEvent(n, { bubbles: true, cancelable: true, clientX: px, clientY: py, pointerId: 77, pointerType: 'touch', isPrimary: true, button: n === 'pointermove' ? -1 : 0, buttons: n === 'pointerdown' ? 1 : 0 })); } finally { if (!own) delete e.setPointerCapture; }
}
/* Рамка вокруг тумблера: от курсора в четыре стороны, пока кабина называет то же действие. Большое (руль) остаётся без рамки */
const at = (e, x, y) => { if (document.elementFromPoint(x, y) !== e) return null; aim = null; poke(e, ['pointermove'], x, y); return e.style.cursor === 'pointer' ? aim || '?' : null; };
function frame(e, a) {
  if (!e || !a) { box.hidden = tag.hidden = true; hand.a = null; return; } hand.a = a; const S = 6, N = 30, R = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([i, j]) => { let n = 1; while (n < N && at(e, hand.x + i * n * S, hand.y + j * n * S) === a) n++; return n; }), big = R.some(n => n >= N), [l, r, t, b] = R.map(n => (n - .5) * S);
  at(e, hand.x, hand.y); box.hidden = big; if (!big) Object.assign(box.style, { left: hand.x - l + 'px', top: hand.y - t + 'px', width: l + r + 'px', height: t + b + 'px' });
  const s = say(a === '?' ? null : a); tag.hidden = !s; if (!s) return; if (tag.textContent !== s) tag.textContent = s; const w = tag.offsetWidth, h = tag.offsetHeight, up = hand.y - (big ? 18 : t) - h - 8; tag.style.left = clamp(hand.x - w / 2, 6, innerWidth - w - 6) + 'px'; tag.style.top = (up > 6 ? up : hand.y + (big ? 18 : b) + 8) + 'px';
}
function guide(w, x, y, dt, now) {
  const sp = Math.min(innerWidth, innerHeight) * 1.5 * dt * (hand.hot ? .5 : 1), c = v => Math.sign(v) * Math.abs(v) ** 1.4, nx = hand.x + c(x) * sp, ny = hand.y + c(y) * sp; hand.x = clamp(nx, 10, innerWidth - 10); hand.y = clamp(ny, 10, innerHeight - 10);
  const ex = nx !== hand.x ? x * .5 : 0, ey = ny !== hand.y ? y * .5 : 0; if (ex || ey) look(w, ex, ey, dt); if (KIND === 'bus') GAME.orbit.idle = 0; // у края экрана поворачивается голова
  if (x || y || now > hand.t) { hand.t = now + 120; const e = under(); if (e && e.tagName === 'CANVAS') { const a = at(e, hand.x, hand.y); hand.hot = !!a; if (!a || ex || ey) frame(null); else if (a !== hand.a || now > (hand.f || 0)) { hand.f = now + 240; frame(e, a); } } else { frame(null); hand.hot = !!(e && e.matches(SEL)); } }
  dot.style.transform = `translate(${hand.x}px,${hand.y}px)`; dot.classList.toggle('hot', hand.hot); const t = '✕ нажать   ○ убрать курсор   правый стик — вести'; if (bar.textContent !== t) bar.textContent = t; bar.classList.toggle('on', now < (hand.say || 0)); // подсказка гаснет, чтобы не закрывать пульт
}
function tapAt() { const e = under(); if (!e) return; if (window.SND && SND.init) SND.init(); if (e.tagName === 'CANVAS') poke(e, ['pointermove', 'pointerdown', 'pointerup']); else if (e.matches(SEL)) e.click(); dot.classList.remove('tap'); void dot.offsetWidth; dot.classList.add('tap'); }

/* ---- «Читы»: Shift + C или L3 + R3 вместе, только в депо. На телефоне для этого есть кнопка ---- */
function cheats() { if (pick || scope() || !window.GAME || !/^(garage|depot)$/.test(GAME.mode)) return false; const e = $('tCheat') || document.querySelector('[data-act=cheats]'); if (!e) return false; e.click(); return true; }
addEventListener('keydown', e => { if (e.code !== 'KeyC' || !e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.repeat || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '') && !/checkbox|range|color/.test(e.target.type)) return; if (cheats()) e.preventDefault(); });

/* ---- каждый кадр ---- */
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; const p = raw(); if (!p) { if (on) { if (!gone) { gone = now; drop(); prev = []; cursor(false); if (MAPS[was] && !far) key('Escape'); } if (now - gone > STAY) { gone = 0; sleep(); } } return; } gone = 0;
  const w0 = where(); if (w0 === 'frame') { drop(); mark(null); bar.classList.remove('on'); const f = $('metroWin'); f.contentWindow.postMessage({ pad: p }, '*'); prev = p.b.map(v => v > .4); was = w0; if (p.b.some(v => v > .4)) on = true; return; }
  if (w0 === 'none') return; const b = p.b.map((v, i) => prev[i] ? v > .18 : v > .28), hit = i => b[i] && !prev[i], [lx, ly] = dead(p.a[0], p.a[1], .07), [rx, ry] = dead(p.a[2], p.a[3], .07); const tilt = Math.max(...p.a.map(Math.abs)) > .15; if (b.some(v => v) || tilt) used = now; if (b.some((v, i) => v && !prev[i]) || tilt) wake();
  if (!on) { prev = b; return; }
  if (w0 !== was) { drop(); rep = {}; if (MAPS[w0]) mark(null); was = w0; } const w = w0, inCab = cabin(w); if (hand.on && !inCab) cursor(false); else if (!hand.on && hand.want && inCab) cursor(true); /* после паузы, окна и смены камеры курсор возвращается сам */ if (inCab && !hand.was && !hand.want && (hand.tips = (hand.tips || 0) + 1) < 4) hand.tip = now + 5000; hand.was = inCab;
  let sc = scope(); if (sc && sc.id === 'help') { help(); sc = scope(); } if (w === 'menu' && sc !== lastScope) { mark(null); curAt = null; if (sc && sc.contains(document.activeElement) && document.activeElement !== sc && document.activeElement.matches(SEL)) mark(document.activeElement); } lastScope = sc;
  if (w === 'menu') {
    if (pick && sc) pick = false; if (b[10] && b[11] && !(prev[10] && prev[11]) && cheats()) { prev = b; return; } keep(); let d = b[12] ? 'u' : b[13] ? 'd' : b[14] ? 'l' : b[15] ? 'r' : ''; if (!d && Math.hypot(lx, ly) > .45) d = Math.abs(lx) > Math.abs(ly) ? lx > 0 ? 'r' : 'l' : ly > 0 ? 'd' : 'u';
    if (d !== nav.d) { nav = { d, t: now + 260 }; if (d) move(d); } else if (d && now > nav.t) { nav.t = now + 75; move(d); }
    if (hit(0)) press(); else if (hit(1)) back(); else if (hit(4)) tabs(-1); else if (hit(5)) tabs(1); else if (hit(3) && !pick) { if (!(sc && sc.id === 'padHelp')) help(); } else if (hit(8) || hit(17)) { if (pick) back(); } else if (hit(9)) { if (pick) back(); else if (sc) back(); else { const e = startBtn(); if (e) e.click(); } }
    if (rx || ry) { if (sc || pick) { const s = scroller(); if (s && ry) s.scrollTop += ry * 900 * dt; } else turn(rx, ry, dt); }
    const t = pick ? '✕ нажать   ○ назад к управлению' : (sc && sc.id === 'padHelp') ? '' : `✕ выбрать   ○ назад   ${sc ? '' : 'L1 R1 вкладки   Options на линию   '}△ управление`; if (bar.textContent !== t) bar.textContent = t; bar.classList.toggle('on', !!t && !sc);
  } else {
    const M = MAPS[w], cur0 = hand.on; if (cur0) guide(w, rx, ry, dt, now); else { const t = inCab && now < (hand.tip || 0); if (t) bar.textContent = 'Тачпад или Create — курсор для тумблеров'; bar.classList.toggle('on', t); look(w, rx, ry, dt); }
    if ((hit(8) || hit(17)) && cabin(w)) { hand.want = !cur0; hand.say = now + 4000; hand.tip = 0; cursor(!cur0); } else if (cur0 && hit(1)) { hand.want = false; cursor(false); } else if (cur0 && hit(0)) { tapAt(); if (where() !== w) { prev = b; return; } }
    else if (hit(8) || hit(17)) { pick = true; curAt = null; drop(); prev = b; return; }
    if (TRAINS.includes(w)) { for (const [i, c] of [[7, 'KeyW'], [6, 'KeyS']]) { if (hit(i)) { key(c); rep[i] = now + 260; } else if (b[i] && now > rep[i]) { rep[i] = now + 130; key(c); } } if (b[10] && b[11] && !(prev[10] && prev[11])) { key('Space'); prev = b; return; } }
    else { const st = v => Math.sign(v) * Math.abs(v) ** 1.15; /* почти прямая связь: полстика — около 40 % руля */ put('left', lx < 0 ? w === 'walk' ? -lx : st(-lx) : 0); put('right', lx > 0 ? w === 'walk' ? lx : st(lx) : 0); const tr = i => p.b[i] > .04 ? clamp(((p.b[i] - .04) / .62) ** .8, .15, 1) : 0;
      if (w === 'walk') { put('up', ly < -.2 ? 1 : 0); put('down', ly > .45 ? 1 : 0); put('run', b[7] || b[10] ? 1 : 0); put('hand', b[0] ? 1 : 0); } else { put('up', tr(7)); put('down', tr(6)); put('hand', b[2] ? 1 : 0); }
      const s = GAME.st && GAME.st.shake || 0; if (s > shake + .05) rumble(clamp(.35 + s, 0, 1), 260); shake = s; }
    /* ↑ в автобусе и машине: коротко — фары, подержать полсекунды — круиз */
    if (w === 'bus' && window.GAME.canCruise && GAME.canCruise()) { if (hit(12)) longT = now; else if (longT && b[12] && now - longT > 500) { longT = 0; key('Digit0'); } else if (longT && !b[12]) { longT = 0; key(M[12]); } } else longT = 0;
    for (const i in M) if (!(+i === 12 && longT) && hit(+i) && !(cur0 && +i < 2) && !(TRAINS.includes(w) && +i === 11 && b[10])) { key(typeof M[i] === 'function' ? M[i]() : M[i]); if (where() !== w) break; }
  }
  label(w); prev = b;
}
addEventListener('message', e => { if (window.parent !== window && e.source === window.parent && e.data && e.data.pad) { far = e.data.pad; farAt = performance.now(); } });
for (const n of ['keydown', 'pointerdown', 'mousemove']) addEventListener(n, e => { if (!e.isTrusted || n === 'mousemove' && Math.abs(e.movementX) + Math.abs(e.movementY) < 6) return; if (on && performance.now() - used > STAY && where() !== 'frame') sleep(); }, true);
for (const n of ['hint', 'toast']) { const f = window.UI && UI[n]; if (f) UI[n] = (t, ...a) => { const g = on && typeof t === 'string' && glyphs(where()); return f.call(UI, g ? words(t, g) : t, ...a); }; }
/* ---- телефон: в текстах вместо клавиш названия кнопок на экране ---- */
const FINGER = matchMedia('(pointer: coarse)').matches, TAPS = { W: '«Газ»', S: '«Тормоз»', C: '«Камера»', L: '«Ещё», затем «Фары»', X: '«Ещё», затем «Аварийка»', K: '«Ещё», затем «Свет в салоне»', T: '«Ещё», затем «Эвакуатор»', O: '«Ещё», затем «Дворники»', G: '«Ещё», затем «Депо»', Y: '«Ремонт на СТО»' };
const taps = k => KIND === 'bus' && document.body.dataset.mode !== 'train' ? TAPS[k] || '' : k === 'C' ? '«Камера»' : '', big = s => s ? s[0].toUpperCase() + s.slice(1) : s, KE = '(?:[A-Z]|Enter|Esc)', known = new Map();
function finger(s) {
  if (!/[A-Z]|лавиш|мыш|пробел|колесо/.test(s) || !/[а-яё]{2}/.test(s)) return s; if (known.has(s)) return known.get(s); let t = s
    .replace(/ или клавишей [A-Z](?![A-Za-z])/g, '').replace(/Удерживайте пробел или нажмите/, 'Нажмите').replace(/: мышью или пальцем/g, ': проведите пальцем').replace(/мышью или пальцем/g, 'пальцем').replace(/, колесо приближает/, '')
    .replace(/Enter у машины — сесть за руль/, 'Подойдите к машине, чтобы сесть за руль').replace(/Подойдите и нажмите Enter/, 'Подойдите и нажмите «Сесть»').replace(/^F откроет двери:/, 'Откроются двери:')
    .replace(/Q — левый, E — правый/, '◁ — левый, ▷ — правый').replace(/: W или стрелка вверх/, ': рукоятку вверх').replace(/, стрелка (?:вверх|вниз|влево|вправо) или кнопка/g, ' или кнопка')
    .replace(new RegExp('(?:клавиша )?(?<![A-Za-z0-9-])' + KE + ' или (?=кнопка|[«◁▷])', 'g'), '').replace(new RegExp(' \\(' + KE + '\\)', 'g'), '')
    .replace(/(?::|,| —) клавиш[а-я]* \d(?: (?:и|или) \d)?/g, '').replace(/Клавиша ([A-Z])(?![A-Za-z])/g, (m, k) => taps(k) ? 'Кнопка ' + taps(k) : 'Кнопка').replace(/([Нн]ажмите) ([A-Z])(?![A-Za-z])/g, (m, a, k) => taps(k) ? a + ' ' + taps(k) : a + ' кнопку')
    .replace(new RegExp('(:|,| —) (?:клавиша )?(' + KE + ')(?=$|[.,;)](?:\\s|$)|\\s*$)', 'g'), (m, a, k) => taps(k) && !/рукоятк/.test(s) ? ': ' + taps(k) : '')
    .replace(new RegExp('^' + KE + ' — '), ''); if (t !== s) t = big(t); if (known.size > 600) known.clear(); known.set(s, t); return t;
}
if (FINGER) {
  document.body.classList.add('finger'); const fix = n => { if (on) return; if (n.nodeType === 3) { const p = n.parentElement; if (!p || p.closest('kbd,script,style,#padHelp,.keys')) return; const t = finger(n.data); if (t !== n.data) n.data = t; } else if (n.nodeType === 1) { const w = document.createTreeWalker(n, 4); while (w.nextNode()) fix(w.currentNode); } };
  new MutationObserver(L => { for (const m of L) if (m.type === 'characterData') fix(m.target); else m.addedNodes.forEach(fix); }).observe(document.body, { subtree: true, childList: true, characterData: true }); fix(document.body);
}
/* Полный экран: Esc остаётся паузой, выйти можно клавишей U. Где браузер так не умеет (Safari), пауза — клавиша P */
addEventListener('fullscreenchange', () => { const k = navigator.keyboard; if (!k || !k.lock) return; if (document.fullscreenElement) k.lock(['Escape']).catch(() => 0); else k.unlock(); });
addEventListener('keydown', e => { const p = $('pause'); if (e.isTrusted && e.code === 'KeyP' && !e.repeat && p && p.open) { e.stopImmediatePropagation(); p.close(); } }, true);
window.PAD = { get on() { return on; }, get where() { return where(); }, get cur() { return cur; }, help, finger }; requestAnimationFrame(tick);
})();
