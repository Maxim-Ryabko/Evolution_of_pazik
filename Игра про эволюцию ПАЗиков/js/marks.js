/* Оценки за рейс: по умолчанию спрятаны, включаются в меню паузы. Файл одинаковый в трёх играх */
(function () {
'use strict';
const K = 'show-marks'; let on = false; try { on = localStorage.getItem(K) === '1'; } catch (e) { /* без памяти браузера выбор живёт до закрытия */ }
const paint = () => { document.documentElement.classList.toggle('nomarks', !on); for (const b of document.querySelectorAll('[data-marks]')) b.textContent = 'Оценки за рейс: ' + (on ? 'вкл.' : 'выкл.'); };
const css = document.createElement('style'); css.textContent = '.nomarks .mark,.nomarks .grade,.nomarks .rbars{display:none!important}'; document.head.append(css);
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-marks]'); if (!b) return; on = !on; try { localStorage.setItem(K, on ? '1' : '0'); } catch (x) { /* не сохранится */ } paint(); });
window.MARKS = { get on() { return on; }, paint, button: '<button type="button" data-marks class="alt"></button>' };
paint(); new MutationObserver(l => { if (l.some(m => [...m.addedNodes].some(n => n.querySelector && (n.matches('[data-marks]') || n.querySelector('[data-marks]'))))) paint(); }).observe(document.documentElement, { childList: true, subtree: true });
})();
