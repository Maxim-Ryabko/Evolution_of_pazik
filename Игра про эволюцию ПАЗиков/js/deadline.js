/* Таймер в миссиях, где надо спешить. По умолчанию включён, выключается в паузе и в карточке миссии (save.noTimer).
   Время вышло: начать заново, продолжить с последней точки или купить минуту. Без таймера всё по-прежнему: опоздал — премия меньше */
(function () {
'use strict';
const FIX = { crew: 560, post: 480 }, FIRST = 100, NEXT = 1000, $ = id => document.getElementById(id), S = () => GAME.save, on = () => !S().noTimer;
/* Запас к полной премии: премия тает раньше, чем кончается таймер */
const base = (kind, m) => !m || m.story || m.teach ? 0 : m.bar === 'time' && m.time ? Math.round(m.time * 1.25 / 10) * 10 : FIX[kind] || 0;
const kindOf = t => t.kind || t.type, live = t => !!t && !t.over && (t.type === 'chain' || t.type === 'crew' || t.type === 'post') && base(kindOf(t), t.m) > 0;
const total = t => on() && live(t) ? base(kindOf(t), t.m) + (t.more || 0) : 0, mm = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const P = id => CFG.PLACES[id] || CFG.STOPS[id], price = t => t.bought ? NEXT : FIRST;
const css = document.createElement('style'); css.textContent = `#clock{position:absolute;left:50%;top:calc(12px + var(--st,0px));transform:translateX(-50%);z-index:4;padding:4px 16px 5px;border-radius:12px;background:rgba(12,16,24,.86);color:#fff;font:700 28px/1.1 var(--head,Arial);font-variant-numeric:tabular-nums;pointer-events:none}#clock[hidden]{display:none}#clock.low{background:#c4231d}#clock.low.odd{background:#8e1712}body:has(#clock:not([hidden])) #toasts{margin-top:46px}@media(max-height:500px),(max-width:700px){#clock{font-size:20px;padding:2px 11px 3px}body:has(#clock:not([hidden])) #toasts{margin-top:32px}}
button.timer{width:100%;margin:8px 0;padding:8px 10px;border:0;border-radius:6px;background:#ddd2b4;color:#22382f;font:700 15px/1.2 var(--head,Arial);cursor:pointer}#late p{margin:0 0 4px}#late button small{display:block;font-weight:400;font-size:14px}`; document.head.append(css);
const clock = document.createElement('div'); clock.id = 'clock'; clock.hidden = true; $('hud').append(clock);
const d = document.createElement('dialog'); d.id = 'late'; d.className = 'menu'; document.body.append(d); d.addEventListener('cancel', e => e.preventDefault());
let snap = null;
/* последняя пройденная точка: откуда продолжать */
function back(t) { let e = null; if (t.type === 'chain') e = t.i > 0 && P(t.steps[t.i - 1].at); else e = t.i > 0 ? P(t.list[t.i - 1]) : t.type === 'post' && t.phase !== 'load' ? P(t.m.from) : null; return e || null; }
function close() { d.close(); GAME.paused = false; }
function ask(t) {
  GAME.paused = true; const e = back(t), c = price(t), free = S().free, poor = !free && S().money < c; d.textContent = ''; const add = (title, note, f, off) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = title; if (note) b.append(Object.assign(document.createElement('small'), { textContent: note })); b.disabled = !!off; b.onclick = f; d.append(b); return b; };
  d.append(Object.assign(document.createElement('h2'), { textContent: 'Время вышло' }), Object.assign(document.createElement('p'), { textContent: 'Как продолжим?' }));
  add(free ? 'Ещё минута бесплатно' : `Купить минуту за ${GAME.rub(c)}`, poor ? 'Не хватает денег' : free ? '' : t.bought ? '' : 'Следующая минута — ' + GAME.rub(NEXT), () => { if (!free) { S().money -= c; GAME.store ? GAME.store() : 0; } t.bought = (t.bought || 0) + 1; t.more = total(t) < t.t ? (t.more || 0) + (t.t - total(t)) + 60 : (t.more || 0) + 60; SND.coin(); close(); UI.toast('Плюс минута', 'good'); }, poor);
  if (e) add('С последней остановки', CFG.low(e.name), () => { close(); again(t, e); });
  add('Начать заново', '', () => { const id = GAME.bus.spec.id, k = kindOf(t); close(); GAME.startLine(id, t.type === 'chain' ? k : t.type); });
  add('Ехать без таймера', 'Премия будет меньше', () => { S().noTimer = true; GAME.store && GAME.store(); close(); paint(); }).classList.add('alt'); if (!d.open) d.showModal(); d.querySelector('button:not(:disabled)').focus();
}
/* Возврат к последней точке: время как тогда, но не меньше, чем нужно на дорогу */
function again(t, e) {
  GAME.spawn(e); GAME.repath(); const q = GAME.target && GAME.target(), st = GAME.st, w = q && CITY.plan(st.x, st.z, st.h, q), need = (w ? w[0].left / 8 : 90) + 50, T = total(t), was = snap && snap.t === t ? snap.at : 0; t.t = Math.min(was, T - need); if (t.t < 0) { t.more = (t.more || 0) - t.t; t.t = 0; } st.doorOpen = false; t.late = false; UI.toast(`Снова: ${CFG.low(e.name)}. Осталось ${mm(total(t) - t.t)}`);
}
function tick() {
  const t = GAME.mode === 'drive' ? GAME.task : null, T = t ? total(t) : 0; if (!T) { clock.hidden = true; return; } const key = t.i + (t.phase || ''); if (!snap || snap.t !== t || snap.key !== key) snap = { t, key, at: t.t || 0 };
  const left = T - (t.t || 0); clock.hidden = false; const s = mm(left); if (clock.textContent !== s) clock.textContent = s; clock.classList.toggle('low', left < 30); clock.classList.toggle('odd', left < 30 && Math.floor(left * 2) % 2 === 0);
  if (left > 0 || d.open || GAME.paused || UI.blocked() || WALK.on) return; const q = GAME.target && GAME.target(); if (q && GAME.inZone(q) && Math.abs(GAME.st.v) < 1 || t.busy || t.type === 'crew' && t.phase !== 'go') return; /* уже на месте: дадим закончить посадку */ ask(t);
}
setInterval(() => { try { tick(); } catch (e) { console.error(e); } }, 200);
const paint = () => { for (const b of document.querySelectorAll('[data-timer]')) b.textContent = (b.className === 'timer' ? 'Таймер: ' : 'Таймер в срочных миссиях: ') + (on() ? 'вкл.' : 'выкл.'); };
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-timer]'); if (!b) return; S().noTimer = on(); GAME.store && GAME.store(); paint(); });
window.DEADLINE = { total, base, paint, get on() { return on(); }, get dialog() { return d; }, button(kind) { if (!base(kind, CFG.MISSIONS[kind])) return null; const b = document.createElement('button'); b.type = 'button'; b.dataset.timer = ''; b.className = 'timer'; b.textContent = 'Таймер: ' + (on() ? 'вкл.' : 'выкл.'); return b; } };
paint();
})();
