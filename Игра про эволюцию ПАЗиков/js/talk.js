/* Голоса сюжета: слушает, какая реплика появилась на экране, и включает её запись из sound/story.
   Имя файла считается из имени героя и текста: поменялся текст — нужна новая запись, старая просто молчит. */
(function () {
'use strict';
const HAVE = new Set(/*LIST*/'102hei5 r0cut8 1410vin 188h3x2 1erdxkn 12k2f0h 61jbe1 ykzy26 j6b1t4 rahbtn 19axx7x 1e8fjk5 ezsetq 9u1nwu 1wjb9p0 xfjbrk 2lz9sc 5sk6vj 19y2i1u 36rkkr k17sog wyrj2g 1fftyyi 1acu7nh 1xpsncx gw9i0c qnrz20 6abifw 18mwmnz x5wpc1 1p59ec8 1smbbbv 1wpcfrb 1033s1u 1t4ve6a 1vammki 196szu4 1q573aq 1cmvwg6 zaq6d4 17yujk1 y5avfy 8fpib 1zptbx 5c2uih 11hqwkx 3191bk 1sfzd55 rwx0vs 1084ys9 znapp5 b6muhr 4jxcxi vslesn 1i64pn5 c8cpbd 1bj7j3y 1ltks9t 19msa13 fpy3ay wgckvw tk46st 183y4d7 145a9p3 1203ojk 12gej8e 1plu7tn 1ftifyt y36kq0 6vqdum b1fz9v gy15pq 10tl2uo 1ye4f22 1tel9r8 r04vor ksbmka sbhrj4 1rxmxwv umig9u nmxybw 1tpf4cu nwufxn 2ilyau 18sgq18 1mw15mv 1bchw3p 1ewkewd 1xc9t56 1k1taya 1y0ys66 1ccdj9o 190i4e3 1v1ocg8 1hwfql3 19calem ocdj7y 1exa0x0 kys9cs osizi3 1kv1tiv guy1ki 1c7kwkk k9p6vb 1exgqla svmnki pax9i5 1b3fij9 1poodrh 182hnqw cim1o1 1rgbnio 12rroy6 9sftk8 1epnsr8 1djroj1 11qc6sm 1ofnkfw 1a7cokb 111s6fy 1f05zyu 1gkta0w 1fkbfo9 1cm0hcg 12svkih 16vzctu 1514ija l9kzcl 125gh71 1hv3r8f 1n9wdh1 ciw7dp 1bpb2r6 27d7e9 5k91fb 15ol9re e3up45 15lzwqn 1vgx822 c81q2y lfr3p5 j40vju rxbbnw 1odqvh6 qdjcy1 yts1ov vf4zpg 15w0hrw 1209mpk lcbgf9 w0vj2f 1irfmgr ay32at 16ljb8u hexnmr 14ycee9 1g3zs8b 1rb6tmp 10tefqx 1ezy1bx 13ghcju ueue0f 7s3807 1lkb52u qodrd4 63sq2 xcqs56 s386up 1ylai03 10h2esf bwjllo 144gydw 1bq0bhr 19oq54d 199v6mv 14ot6zh 97ocwz 1y0lpfm ue2fxj 1p17byz 1e2lpgk qwbd59 xga7v0 qylcdc i6octp 1cbhdex 19xvu26 1vdbelk 1ol2zke z5fgj8 spj7a4 73n8co 1xkr5bj 1oxuam9 3glxlq 84u1aa 1vo4uls hiptk6 152o1sn 1suegek 1lm0s0k 17imdc6 17xzn8n 17c78bg 19guy3t iknjnw 15vjpxu 166wtso 1g4trl5 fhz8kq ztyq76 9hrn6a c45q08 1mt20w0 1b6ai3o elzufz rldqyw 19lmt3o 1vi4ktt td1mm9 1l1a6e3 2kb15p 1rz5tjm a4y6jc ojc5st 1yg1te8 1y5bt4h od282m 74ygwh 9aknnm wfgjc7 lsedvh 1391fjb 9u6674 zy1udl 1onecp1 ifxgpu moj11k 1pa9ust 1hsaehz lgccg3 1gzkqeb 1jqe8st hin7ky 2x1w2z 1en4d6g kugmj8 1cgnb4t 19t2ecj fy0hjy punstu 1kqwoda 93vbhp 1ocjwz6 wtfwo6 17ev3f5 16u4i9r mf1yfi ghmdm9 17wfdw6 gsh4wv likl4x rs8aa9 pk8kb6 17goqt6 1q9vksh fvvmt5 1sxlx32 183x1zb o9rs8i 144wl3v bqmo3z 17802dz 8il5n8 euxp67 qqox3b 9m69qq 3odmrn 19kvwuz 7qaaf6 1iamx4 1iblc80 1lijh18 qm2hbb emgedf 8v4mfy xdrtfu 1acsxk7 1quj5fm 18o1uzm 16bm7in ybjht5 1qxsjdn 1yp7fs9 1iqrpp jptb2p 3hk89m 1sdsxzi v1srna u8esck ls57oh pt9d48 16zr4wq 5k96ci 14vzpmj gt42ir 1cbagl6 g06q5i 1dhd4gj zk4136 17zjvdb lef2nw pjlzzg m4c9l4 l66orr nr2omj wvegsf r66ku4 ni6a5t 1d5bhyn z99ac3 15z43qp icqais slisou 1f50j63 1qlwgtp 19yrysm 5e2lu4 18ee0jr 1mw34pa h7tarl 13j3o4r 10ej5kq 12huwa9 hk4d0w 1rh8mvl 1spuz6c 1aakt7y ghu3fa 1ealn5h wa0z3e 5eyic7 qvue2q d7zwfp kue6a2 83spz6 vd7ozu 1b8l7tu 1hripnl 125aghf 1auei0s jebe9g tejccw 2r76pc 1h6nuvn hfgk97 k9737i x94ipu 1nc6oii kdzep4 1hcgney t14nar 1n9lkvi fw2dhy t7zmaz paf09p 18vujdf 10koo5k 1xzofy8 1xdxeub nh0oh0 1f1xdjf o7gcq4 r7uyl5 e9rxvy i8z8wr 1i880a6 1ps4ha i7qytl 1skytwk igowdw kq9f0c frv4kn 1jtjn11 6nrcnh 11gpw73 1qil3pd qerw41 1ot1meo 1c9krop 1axql8p 1e4a3r0 137288g gkybd2 ggljpo 9c9pn4 1t9w4mm 4mm9e7 1ek8cj2 68a3h3 1nis5x5 1pdy8n7 1hottz5 5skql3 1r8igz0 jfo8dt 1755c7c 1motg9a 1bxjfi8 orpm3p 6913zb 1tzkb2f 1g0u43i 1d5vd32 c5arzk 1798hlf xiv6fd 1hnoqh2 1domnzq 148q9cx mu4cjz 1cjvu8q lv4qkc nrfm8g 1o5vtgk 1tlj39l e9ur42 1ubyjhl 1vrqfir 1194alq mlvxmg 1njosqp 81m3p2 15dz3m6 1v3fa54 997ln4 1ucuqna jco1bg ldqt7t wp3y79 1uhvu65 vvjgic o3axbw 11y2lma'/*END*/.split(' '));
/* Сторож: запись чуть ускорена вместе с высотой, поэтому тембр другой и с дядей Колей его не спутать */
const GUARD = new Set(['1vammki', '1d5bhyn']);
const key = t => { let x = 2166136261; for (const c of t) { x ^= c.codePointAt(0); x = Math.imul(x, 16777619) >>> 0; } return x.toString(36); };
const mute = () => GAME.save.voice === false; // голоса сюжета выключены кнопкой
let cur = null, queue = [], fromScene = false, last = '';
const $ = id => document.getElementById(id), txt = e => e ? e.textContent : '';
function stop() { queue = []; if (cur) { cur.onended = cur.onerror = null; cur.pause(); cur = null; } }
function next() {
  if (cur || !queue.length || !fromScene && SND.talking) return; const k = queue.shift(), a = cur = new Audio('sound/story/' + k + '.mp3'), end = () => { if (cur === a) { cur = null; next(); } };
  if (GUARD.has(k)) { a.preservesPitch = a.webkitPreservesPitch = false; a.defaultPlaybackRate = a.playbackRate = 1.15; }
  a.volume = SND.on ? 1 : 0; a.onended = a.onerror = end; a.play().catch(e => { if (e.name !== 'AbortError') end(); });
}
function scene() {
  const d = $('scene'); if (!d.open) { if (fromScene) { stop(); fromScene = false; } last = ''; return; } if (!d.children.length) return;
  const page = d.classList.contains('page'), k = key(page ? '@page|' + [txt(d.querySelector('h2'))].concat([...d.querySelectorAll('p')].map(txt)).join(' ') : txt(d.querySelector('b')) + '|' + txt(d.querySelector('p')));
  if (k === last) return; last = k; stop(); fromScene = true; if (HAVE.has(k) && !mute()) { queue.push(k); next(); }
}
let said = '';
function chat() {
  const c = $('chat'); if (c.hidden) { said = ''; return; } const k = key(txt($('chatWho')) + '|' + txt($('chatText'))); if (k === said || $('scene').open) return; said = k;
  if (HAVE.has(k) && !mute()) { if (queue.length > 1) queue.shift(); queue.push(k); next(); }
}
new MutationObserver(scene).observe($('scene'), { childList: true, attributes: true, attributeFilter: ['open', 'class'] });
new MutationObserver(chat).observe($('chat'), { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
/* Пауза, кнопка «Звук» и выход из главы */
setInterval(() => {
  if (!cur && !queue.length) return; const on = $('scene').open; if (!on && !(GAME.task && GAME.task.type === 'story')) { stop(); return; } if (!cur) { next(); return; } cur.volume = SND.on ? 1 : 0;
  const hold = GAME.paused && !on || document.hidden; if (hold && !cur.paused) cur.pause(); else if (!hold && cur.paused && !cur.ended) cur.play().catch(() => {});
}, 150);
/* Выключатель голосов: кнопка в окне реплики и в меню паузы, выбор запоминается */
const word = () => 'Голоса: ' + (mute() ? 'выкл.' : 'вкл.'), label = b => { b.textContent = b.dataset.voice === 'icon' ? (mute() ? '🔇' : '🔊') : word(); b.title = word(); b.setAttribute('aria-label', word()); };
function paint() { for (const b of document.querySelectorAll('[data-voice]')) label(b); }
function button(cls, kind) { const b = document.createElement('button'); b.type = 'button'; b.className = cls || ''; b.dataset.voice = kind || ''; label(b); b.onclick = () => { GAME.save.voice = mute(); GAME.store(); stop(); if (!mute()) { last = ''; scene(); } paint(); }; return b; }
$('pSound').after(button('alt')); new MutationObserver(() => { if ($('pause').open) paint(); }).observe($('pause'), { attributes: true, attributeFilter: ['open'] });
window.TALK = { key, stop, button, get muted() { return mute(); }, get playing() { return cur ? cur.src.split('/').pop() : ''; }, get size() { return HAVE.size; } };
})();
