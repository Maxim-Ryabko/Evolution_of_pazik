/* Перенос прогресса кодом прямо из игры: из папки на сайт, с телефона на компьютер и обратно. Формат тот же, что у стартовой страницы сайта (собрать-сайт.py): VV1.<z сжат, p нет>.<данные>.<сумма>.
   Ещё здесь защита сохранения: просим браузер его не стирать, говорим, если записать не вышло, и подхватываем запись из второй вкладки */
(function () {
'use strict';
const $ = id => document.getElementById(id), KEY = 'pazik-evolution-v1', OLD = 'app-backup', MAX = 3e6;
const GAMES = { [KEY]: ['Автобусы', o => o.marks, () => true], 'elektrichka-evo-1': ['Электрички', o => o.miss, o => Array.isArray(o.own)], 'metro-evo-1': ['Метро', o => o.miss, o => Array.isArray(o.own)] }, SET = { 'app-logo': /^\d{1,2}$/, 'show-marks': /^[01]$/, 'pad-help': /^1$/ }, KEYS = Object.keys(GAMES).concat(Object.keys(SET));
const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, obj = t => { try { const o = JSON.parse(t); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; } };
const fits = (k, t) => { if (typeof t !== 'string') return false; if (SET[k]) return SET[k].test(t); const o = obj(t); return !!o && Number.isFinite(o.money) && GAMES[k][2](o) && !/<[a-z!\/]/i.test(JSON.stringify(o)); };
const now = () => { const s = {}; for (const k of KEYS) { const t = get(k); if (t !== null) s[k] = t; } return s; };
const crc = t => { let c = -1; for (let i = 0; i < t.length; i++) { c ^= t.charCodeAt(i); for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ((c ^ -1) >>> 0).toString(36).padStart(7, '0'); };
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, un64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function inflate(u) { const R = new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), L = []; let n = 0; for (;;) { const { done, value } = await R.read(); if (done) break; if ((n += value.length) > MAX) { R.cancel(); throw 0; } L.push(value); } return new Uint8Array(await new Blob(L).arrayBuffer()); }
const pack = () => { const body = 'VV1.p.' + b64(new TextEncoder().encode(JSON.stringify({ v: CFG.VERSION, s: now() }))); return body + '.' + crc(body); };
const SAFE = ' Ваш прогресс не изменился.', BAD = 'Код неполный или с ошибкой. Скопируйте его ещё раз целиком.' + SAFE;
async function unpack(text) {
  const t = text.replace(/\s+/g, ''); if (!t.startsWith('VV')) throw 'Это не код прогресса: он начинается с букв VV1.' + SAFE; if (!t.startsWith('VV1.')) throw 'Этот код из более новой версии. Сначала обновите игру.' + SAFE;
  const m = /^(VV1\.([zp])\.([\w-]+))\.([0-9a-z]{7})$/.exec(t); if (!m || crc(m[1]) !== m[4]) throw BAD; if (m[2] === 'z' && !window.DecompressionStream) throw 'Этот браузер не умеет читать такой код. Обновите его.' + SAFE;
  let o; try { let u = un64(m[3]); if (m[2] === 'z') u = await inflate(u); o = obj(new TextDecoder('utf-8', { fatal: true }).decode(u)); } catch (e) { throw BAD; }
  const s = {}; for (const k of KEYS) if (o && o.s && Object.prototype.hasOwnProperty.call(o.s, k)) { if (fits(k, o.s[k])) s[k] = o.s[k]; else if (GAMES[k]) throw BAD; } if (!Object.keys(GAMES).some(k => s[k])) throw 'В этом коде нет прогресса ни одной игры.' + SAFE; return s;
}
const tell = s => Object.keys(GAMES).filter(k => s[k]).map(k => { const o = obj(s[k]); return `${GAMES[k][0]}: ${Math.floor(o.money).toLocaleString('ru-RU')} ₽, пройдено миссий и глав: ${Object.values(GAMES[k][1](o) || {}).filter(Boolean).length}`; }).join('\n');
/* Всё или ничего. Прежний прогресс остаётся в копии, её возвращает кнопка «Вернуть как было» на стартовой странице и здесь */
function write(next) {
  const was = {}, keep = {}; for (const k in next) was[k] = keep[k] = get(k); was[OLD] = get(OLD);
  try { localStorage.setItem(OLD, JSON.stringify({ at: Date.now(), s: keep })); for (const k in next) next[k] === null ? localStorage.removeItem(k) : localStorage.setItem(k, next[k]); return true; }
  catch (e) { for (const k in was) try { was[k] === null ? localStorage.removeItem(k) : localStorage.setItem(k, was[k]); } catch (x) { /* место кончилось */ } return false; }
}
const kept = () => { const o = obj(get(OLD) || ''); return o && o.s && typeof o.s === 'object' ? o.s : null; };
const again = next => { if (write(next)) { frozen = true; location.reload(); } else say('Не получилось записать: в браузере мало места.' + SAFE); };
let got = null, run = 0, frozen = false; const say = t => { $('crS').textContent = t; };
function open() { got = null; run++; $('crIn').value = ''; $('crOut').hidden = true; $('crGo').hidden = true; $('crBack').hidden = !kept(); say(''); }
function init() {
  $('crCopy').onclick = () => { GAME.store(); const code = pack(), hand = () => { const a = $('crOut'); a.hidden = false; a.value = code; a.focus(); a.select(); say('Код выделен. Нажмите «Скопировать» в меню телефона или Cmd+C, Ctrl+C.'); }; try { navigator.clipboard.writeText(code).then(() => say('Код скопирован. Откройте игру там, куда переносите, и вставьте его в это же окно.'), hand); } catch (e) { hand(); } };
  $('crIn').oninput = async () => { const n = ++run, t = $('crIn').value; got = null; $('crGo').hidden = true; if (!t.trim()) { say(''); return; } try { const s = await unpack(t); if (n !== run) return; got = s; say('В коде:\n' + tell(s)); $('crGo').hidden = false; } catch (e) { if (n === run) say(typeof e === 'string' ? e : BAD); } };
  $('crGo').onclick = () => { if (!got) return; const s = Object.assign({}, got); if (get('app-logo')) delete s['app-logo']; again(s); };
  $('crBack').onclick = () => { const o = kept(), s = {}; if (!o) return; for (const k of KEYS) if (k in o && (o[k] === null || fits(k, o[k]))) s[k] = o[k]; again(s); };
  $('carry').addEventListener('toggle', () => { if ($('carry').open) open(); });
  /* Игра открыта в двух вкладках: в депо берём то, что записала другая, чтобы не затереть её своим старым */
  addEventListener('storage', e => { if (e.key !== KEY || !e.newValue || GAME.mode !== 'garage') return; const o = obj(e.newValue), S = GAME.save; if (!o || !Number.isFinite(o.money)) return; for (const k in S) if (!(k in o)) delete S[k]; Object.assign(S, o); UI.refresh(); });
  try { if (navigator.storage && navigator.storage.persist && location.protocol.startsWith('http')) navigator.storage.persist().catch(() => 0); } catch (e) { /* старый браузер */ }
}
let told = false;
window.CARRY = { init, open, pack, unpack, get frozen() { return frozen; }, fail() { if (told || !window.UI) return; told = true; UI.toast('Прогресс не сохраняется: в браузере нет места или закрыта память', 'bad'); } };
})();
