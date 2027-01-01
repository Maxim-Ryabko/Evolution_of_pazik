/* Сюжеты: здесь движок и «Борт 07» (семь глав), второй и третий лежат в stories.js, четвёртый и пятый в stories2.js. Глава — это список шагов: куда ехать, что там происходит и что говорят герои.
   before и after — разговор на остановленной игре, chat — реплики в пути, late — разговор, если опоздали, PAGES — тетрадь дяди Коли.
   Шаг: do — on (посадка n человек), off (высадка до keep), talk (только разговор); cast — кто садится или выходит; limit — на время; rush — пассажиры просят гнать (на красный можно, штраф меньше): [кто, что говорит] или true, если просьба уже прозвучала. */
(function () {
'use strict';
const T = THREE, { Batch, clamp } = KIT, $ = id => document.getElementById(id);
const el = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const P = id => CFG.PLACES[id] || CFG.STOPS[id];
const K = 'Дядя Коля', V = 'Вера', M = 'Мама Веры', I = 'Ваня', N = '', U = 'Дядя Ваня', M2 = 'Мама мальчика', D = 'Дима', C = 'Катя'; // I и U — герой игрока, он один на все сюжеты, в эпилоге уже дядя; N — рассказчик
const clean = (ok, bad) => () => GAME.run && GAME.run.hit ? bad : ok;

/* Кто во что одет */
const KID = { col: '#ffffff', leg: '#4a2f28', sc: .64, bag: true }, MUM = { col: '#a8475a' }, VERA = { col: '#d9a441', leg: '#4a2f28' }, BRIDE = { col: '#ffffff', leg: '#ffffff' }, GROOM = { col: '#1d1f24' }, WORK = { hat: true };
const PUPIL = ['#3f6fa8', '#c4513a', '#4d9a5b', '#e0a72e'].map(col => ({ col, sc: .7, bag: true }));

const PAGES = {
  1: { date: '1 сентября 1984 года', text: ['Борт 07. Смена утренняя, погода ясная.', 'Посадил за руль новенького. Газует рано, тормозит поздно, но людей в зеркало видит. Это главное, остальному научу.', 'Возили первоклассницу с бантами. Оставила в салоне игрушечный автобус. Велел новенькому беречь: хозяйка найдётся.', 'Маршрут мой так и не дорисовал. Допишу, когда проеду.'] },
  2: { date: 'Осень 1995 года', text: ['Борт 07. Смена ночная, последняя.', 'Горел склад на заводе. Вывезли всю бригаду. Мотор не чихнул ни разу, хотя по бумагам он уже металлолом.', 'Бумаги врут. Автобус живой, пока на нём кого-то везут.', 'Тетрадь оставляю в бардачке. Пусть едет с ним.'] },
  3: { date: 'Последний лист тетради', text: ['«Мой маршрут. Через весь город, без единой лишней остановки. Составлял одиннадцать лет».', 'Дальше неровный край: страница с маршрутом вырвана.', 'На обложке детской рукой нарисован жёлтый автобус. Этого рисунка в 1984 году не было.'] },
  4: { date: 'Вырванная страница', text: ['Маршрут дяди Коли:', '1. Рынок. 2. Школа № 7. 3. Театральная. 4. Площадь Победы. 5. Автовокзал.', 'Внизу приписка: «Ехать не спеша. Ехать полным салоном. Ехать только на 07-м».'] },
  5: { date: 'Лето 2024 года', text: ['Пишу сам, дядя Коля диктует: рука у него уже не та.', 'Мотор с завода. Руль с рынка. Табличка из кинотеатра. Фара от Кати, она с ней читала под одеялом.', 'Завёлся с третьего раза. Дядя Коля сказал, что в 1967-м было так же.'] },
  6: { date: '1 сентября 2024 года', text: ['Борт 07. Погода ясная. Салон полный.', 'Маршрут проехал.', 'Николай Иванович, водитель.'] },
  7: { date: 'Новая тетрадь, первая страница', text: ['Смена утренняя, погода ясная.', 'Посадил за руль новенького. Газует рано, тормозит поздно, но людей в зеркало видит.', 'Это главное. Остальному научу.'] }
};
const CHAPTERS = {
  story1: { mentor: { name: K }, toyAt: 5, show: [{ k: 'gate', at: 'school', al: 4, off: 7.5 }, { k: 'folk', key: 'vera', at: 'school', al: 4, off: 6, only: true, to: 2, tall: true, cam: [5.6, 1.9, 2.6, 1.25], list: [{ x: 0, z: .45, col: KID.col, leg: KID.leg, sc: .64, bow: true, bag: true }, { x: -.1, z: -.5, col: MUM.col }] }], steps: [
    { at: 'market', do: 'on', n: 5, kind: 'Первая остановка', sign: 'Кольцевой',
      before: [[N, '1 сентября 1984 года, раннее утро. Ваша первая смена в автопарке Северного.'], [K, 'Стажёр? Ну здравствуй. Николай Иванович, но все зовут дядей Колей.'], [I, 'Ваня.'], [K, 'А это борт 07. Мы с ним с самого завода вместе. Поедешь ты, а я рядом постою.'], [I, 'А если я что-нибудь задену?'], [K, 'Тогда будешь красить. Давай, первая остановка у рынка.']],
      chat: [[K, 'Трогай плавно. Люди в салоне не дрова.'], [K, 'Тетрадь в бардачке не трогай. Я в неё каждый рейс записываю.']] },
    { at: 'gagarin', do: 'on', n: 2, cast: [KID, MUM], load: 'Мама с дочкой садятся…', kind: 'Первоклассница',
      chat: [[K, 'Видишь, сели и даже не заметили, что ты новенький.'], [K, 'Впереди направо, на Гагарина. Перед углом сбрось скорость.']],
      after: [[V, 'Мама, смотри, он жёлтый! Как мой!'], [N, 'Девочка с огромными бантами показывает вам игрушечный автобус.'], [M, 'Вера, не мешай водителю. Нам до школы, у неё сегодня первый день.'], [V, 'А у вас тоже первый день?'], [I, 'Тоже первый.'], [V, 'Тогда не бойтесь. Я вот не боюсь. Почти.']] },
    { at: 'school', do: 'off', keep: 5, cast: [KID, MUM], look: 'vera', swap: true, kind: 'Первый раз в первый класс',
      chat: [[V, 'А он быстрее поезда?'], [K, 'Поезд только по рельсам может. А он куда угодно.']],
      after: [[M, 'Спасибо, довезли как хрусталь.'], [V, 'До свидания, автобус! Я ещё приеду!'], [N, 'Банты мелькнули у ворот, и зазвенел звонок.']] },
    { at: 'mira', do: 'on', n: 4, kind: 'По кольцу',
      chat: [[K, 'Вот за такие минуты эту работу и любят. Зарплату-то за другое дают.'], [I, 'Дядя Коля, а что в тетради?'], [K, 'Рейсы. Кого вёз, куда, какая погода была.'], [K, 'И один маршрут, который я сам придумал. Через весь город. Всё никак не проеду.']] },
    { at: 'depot', do: 'off', kind: 'Конечная', say: true,
      chat: [[K, 'Теперь до автовокзала. Там конечная, всех высадим.'], [I, 'А почему не проедете этот маршрут?'], [K, 'То смена, то ремонт. Успеется, вся жизнь впереди.']],
      after: [[K, 'Так, осматриваем салон. Всегда после конечной, запомни.'], [N, 'На сиденье у окна лежит маленький жёлтый автобус.'], [I, 'Это же Верин!'], [K, 'Ну что стоишь? Поехали к школе, вдруг ещё застанем.']] },
    { at: 'schoolIn', do: 'talk', kind: 'Вернуть игрушку', sign: 'В парк',
      chat: [[K, 'Поставь его на панель, чтобы не укатился.'], [K, 'Только не гони. Опоздать не страшно, страшно не доехать.']],
      after: [[N, 'Двор школы пуст. Сторож подметает лепестки гладиолусов.'], ['Сторож', 'Первоклашки? Так у них один урок был. Разошлись давно.'], [I, 'И что теперь делать?'], [K, 'Беречь. Город маленький, дорога круглая. Ещё встретитесь.']] },
    { at: 'depot', place: true, do: 'talk', kind: 'Возвращение в депо',
      chat: [[K, clean('Полная смена, и ни одной царапины. Для первого дня неплохо.', 'Бока помяли, ну ничего. Вместе выправим и покрасим.')], [K, 'Борт 07 тебя принял. Он не каждого принимает.']],
      after: [[K, 'Глуши. Слышишь, как мотор остывает? Это он спасибо говорит.'], [I, 'А завтра?'], [K, 'А завтра в пять утра. Не опаздывай, водитель.'], [N, 'Дядя Коля достаёт из бардачка тетрадь и пишет. Потом показывает вам страницу.']] }
  ] },

  story2: { mentor: { name: K }, toyAt: 0, show: [
      { k: 'folk', key: 'brig', at: 'factory', al: 9.8, off: 1.2, from: 1, to: 1, tall: true, cam: [4.6, 2.1, 5, 1.5], list: [{ col: '#c46a2b', hat: true }] },
      { k: 'folk', key: 'doc', at: 'hosp', al: 9.8, off: 1.4, from: 2, to: 2, tall: true, cam: [1.6, 1.9, 5.4, 1.3], list: [{ col: '#f4f6f6', coat: true }] },
      { k: 'folk', key: 'bye', at: 'sad', al: 9.8, off: 1.3, from: 3, to: 3, tall: true, only: true, cam: [2.2, 1.9, 6, 1.3], list: [{ x: -1.1, z: .2, col: '#6b4a2c', turn: -.3 }, { x: .1, z: -.35, col: '#56708a', cap: true, turn: -.9 }, { x: .95, z: -.1, col: '#33506e', turn: -1.3 }] }], steps: [
    { at: 'yB', do: 'on', n: 6, cast: [WORK], load: 'Ночная смена садится…', kind: 'Ночная смена', sign: 'Служебный',
      before: [[N, 'Осень 1995 года. Зарплату в парке не платят третий месяц.'], [K, 'Продали нашего. Завтра утром приедут забирать.'], [I, 'Как продали? Он же на ходу!'], [K, 'По бумагам он металлолом. А по бумагам и я пенсионер.'], [K, 'Одна ночь у нас осталась. Повезём смену на завод, как всегда.']],
      chat: [[K, 'Включи свет в салоне. Пусть издалека видят: свои едут.'], [K, 'Игрушку-то с панели не убирай. Одиннадцать лет с нами катается.']] },
    { at: 'factory', do: 'on', n: 10, cast: [WORK], load: 'Рабочие бегут к автобусу…', look: 'brig', kind: 'Пожар на складе', fire: true,
      chat: [[I, 'Дядя Коля, а что это за свет над заводом?'], [K, 'Это не свет. Это склад горит. Жми!']],
      after: [['Бригадир', 'Дыма наглотались, скорые не едут! До больницы довезёте?'], [K, 'Для того и автобус. Давай, водитель, теперь можно и поторопиться.']] },
    { at: 'hosp', do: 'off', cast: [WORK], look: 'doc', limit: true, rush: ['Бригадир', 'Гони, водитель! Светофоры подождут, люди нет.'], kind: 'В больницу',
      chat: [[K, 'Держись правее и не дёргай. Им и так дышать тяжело.'], ['Бригадир', 'Слышь, а машина-то у вас зверь!'], [K, 'Металлолом. По бумагам.']],
      after: [['Врач', 'Дымом надышались десять? Все живы, откачаем. Вовремя вы.'], [N, 'Дядя Коля молча гладит рукой панель. Мотор работает ровно.']],
      late: [['Врач', 'Долго ехали, но ничего, все живы. Дальше мы сами.'], [K, 'Довезли, и это главное. Слышишь, старый? Довезли.']] },
    { at: 'sad', do: 'talk', look: 'bye', out: true, kind: 'Последний рейс 07-го', sign: 'В парк', fire: false,
      chat: [[K, 'Светает скоро. Поехали на Садовую, покупатель там живёт.'], [I, 'Может, спрячем его?'], [K, 'Автобус не прячут. Автобус ездит.']],
      after: [['Покупатель', 'О, на ходу! А говорили, на буксире притащите. Мне-то под сарай.'], [I, 'Под сарай?!'], [K, 'Тихо. Крыша есть, и ладно. Дождётся.'], [N, 'Вы забираете с панели игрушечный автобус. Дядя Коля кладёт тетрадь обратно в бардачок.'], [K, 'Последнюю запись я сделал. Остальное потом допишем.']] }
  ] },

  story3: { mentor: null, toyAt: 0, wreck: { at: 'sad', from: 0, al: 8, off: 6 }, steps: [
    { at: 'yE', do: 'on', n: 6, cast: [VERA].concat(PUPIL), load: 'Класс садится…', kind: 'Первая группа', sign: 'Дети',
      before: [[N, 'Май 2004 года. У вас новый школьный автобус, ремни на каждом сиденье. На панели всё тот же маленький ПАЗик.'], [N, 'Сегодня третий «Б» едет на экскурсию в сады за железной дорогой.']],
      after: [['Учительница', 'Доброе утро! Третий «Б», здороваемся с водителем!'], [D, 'А водителем трудно стать?'], [I, 'Страшно только первый день.'], ['Учительница', 'Тогда не бойтесь. Я вот на первом уроке не боялась. Почти.'], [N, 'Где-то вы это уже слышали.']] },
    { at: 'yD', do: 'on', n: 5, cast: PUPIL, load: 'Дети садятся…', kind: 'Вторая группа',
      chat: [[D, 'Вера Андреевна, а у него на панели игрушка!'], ['Учительница', 'Дима, не отвлекай. Какая ещё игрушка…']],
      after: [[V, 'Жёлтый. С царапиной на крыше. Это я его с крыльца уронила.'], [I, 'Вера? С бантами?'], [V, 'Двадцать лет прошло! Вы его всё это время возили?'], [I, 'Дядя Коля велел беречь. Возьмите, он ваш.'], [V, 'Нет. Отдадите, когда снова поедет тот, большой. Борт 07.']] },
    { at: 'sad', do: 'talk', look: true, kind: 'Экскурсия в сады',
      chat: [[I, 'Продали его в девяносто пятом. Кому-то на Садовую.'], [V, 'На Садовую? Так мы туда и едем!'], [D, 'Смотрите, там за забором автобус!']],
      after: [[N, 'У дороги стоит борт 07. Без колёс, на кирпичах, под окнами сложены дрова.'], ['Хозяин', 'Сарай не продаётся. Там у меня лопаты.'], [V, 'А заглянуть внутрь можно? Мы школа, мы изучаем историю.'], [N, 'В бардачке, под пачкой семян, лежит тетрадь. Последняя страница вырвана.'], [D, 'Я вырасту и его починю. Честно.']] },
    { at: 'schoolIn', do: 'off', cast: [VERA].concat(PUPIL), kind: 'Обратно в школу',
      chat: [[V, 'Он же настоящий, живой. Нельзя ему сараем.'], [I, 'Выкуплю. Не сейчас, так потом.'], [D, 'А я помогу! Мне уже десять!']],
      after: [[V, 'Тетрадь отдайте Николаю Ивановичу. А страницу найдём.'], [D, 'До свидания, водитель! Я ещё приеду!']] }
  ] },

  story4: { mentor: null, toyAt: 0, wreck: { at: 'factory', from: 3, al: 11, off: 5 }, steps: [
    { at: 'yC', do: 'on', n: 10, cast: [BRIDE, GROOM], load: 'Невеста и гости садятся…', kind: 'Сбор гостей', sign: 'Свадьба',
      before: [[N, 'Июнь 2014 года. Вера позвонила сама: «Никаких лимузинов. Только автобус и только вы».']],
      after: [[V, 'Игрушка на месте? Значит, все в сборе.'], ['Жених', 'Она про этот автобус рассказала раньше, чем про родителей.']] },
    { at: 'zags', do: 'talk', flash: true, kind: 'Регистрация',
      chat: [['Гости', 'Горько!'], [V, 'Рано ещё! Дайте доехать!']],
      after: [[N, 'Молодые выходят под рисом и лепестками. Вера машет букетом вашему автобусу.'], ['Жених', 'Теперь в парк, фотографироваться!']] },
    { at: 'photo', do: 'talk', flash: true, kind: 'Фотосессия',
      chat: [[V, 'А помните, я спрашивала, быстрее ли он поезда?']],
      after: [[N, 'Звонит телефон. Дядя Коля говорит быстро и тихо.'], [K, 'Дачник помер, наследники участок чистят. Нашего на завод повезли, под пресс.'], [V, 'Чего мы стоим?!'], [I, 'У вас же свадьба.'], [V, 'Вот именно. Мой день, моё желание. Поехали!']] },
    { at: 'factory', do: 'talk', limit: true, rush: true, look: true, kind: 'Успеть до пресса',
      chat: [['Гости', 'Гони, шеф!'], ['Жених', 'Я, кажется, женился на правильном человеке.'], [V, 'Скажу им, что невесте отказывать нельзя!']],
      after: [[N, 'Борт 07 стоит у стены цеха, крановщик уже надевает рукавицы. Невеста в белом платье встаёт перед автобусом.'], ['Крановщик', 'Девушка, вы с ума сошли?'], [V, 'Это мой свадебный подарок. Не отдам!'], ['Крановщик', 'Ну… по цене лома забирайте. Дачникова внучка в нём всё лето играла, автобусы рисовала. Тоже плакала.']],
      late: [[N, 'Пресс уже гудит. Но у ворот стоит дядя Коля с палкой, и крановщик курит в стороне.'], ['Крановщик', 'Дед сказал, что ляжет под пресс первым. Забирайте свой автобус, ради бога.'], [V, 'Николай Иванович, вы лучший гость на этой свадьбе!']] },
    { at: 'cafe', do: 'off', cast: [BRIDE, GROOM], kind: 'Банкет',
      chat: [[V, 'Теперь-то горько можно!'], ['Гости', 'Горько!!!']],
      after: [[K, 'На свадьбу с пустыми руками не ходят.'], [N, 'Он достаёт из пиджака сложенный лист. Тот самый, вырванный.'], [K, 'Я его сам вырвал, в ту ночь. Боялся, что кто-то проедет без меня.'], [K, 'Почините его. И проедем вместе.']] }
  ] },

  story5: { mentor: { name: K, old: true }, toyAt: 0, wreck: { at: 'depot', place: true, from: 0, al: 11, off: 5 }, parts: 4, steps: [
    { at: 'factory', do: 'talk', part: 'мотор', kind: 'Мотор', sign: 'Техпомощь',
      before: [[N, 'Лето 2024 года. Десять лет 07-й стоял у депо: то денег нет, то деталей.'], [K, 'Мне в этом году девяносто. Намёк ясен?'], [I, 'Ясен. Чего не хватает?'], [K, 'Мотора, руля, таблички и фары. Остальное есть.'], [I, 'То есть всего остального немного.'], [K, 'Не умничай. Заводи техничку.']],
      chat: [[K, 'На заводе музей открыли. Мотор от 672-го у них вместо вазы.']],
      after: [['Директор завода', 'Мой отец был в той бригаде, в девяносто пятом. Вы его тогда вывезли.'], ['Директор завода', 'Мотор ваш. И слесаря дам.']] },
    { at: 'market', do: 'talk', part: 'руль', kind: 'Руль',
      chat: [[K, 'Видал, люди за собой добро возят. Не зря ездили.']],
      after: [['Продавец', 'Руль с трещиной, от ПАЗа? Полгода лежит. Две тысячи.'], [K, 'Эту трещину я сам изолентой мотал. В семьдесят девятом.'], ['Продавец', 'Так это ваш?! Забирайте даром, дедушка.']] },
    { at: 'cinema', do: 'talk', part: 'табличка', kind: 'Табличка маршрута',
      chat: [[I, 'А табличка-то как в кино попала?'], [K, 'Снимали тут фильм про восьмидесятые. Попросили, я и отдал. Дурак был.']],
      after: [['Билетёр', '«Кольцевой», номер один? Висит в фойе, все с ней фотографируются.'], [K, 'Дочка, ей не висеть надо, а ездить.'], ['Билетёр', 'Тогда с вас первый рейс для всего кинотеатра!']] },
    { at: 'yC', do: 'talk', part: 'фара', kind: 'Последняя фара',
      chat: [[I, 'Фару Вера нашла. Говорит, у них дома стоит.'], [K, 'Зачем им дома фара?']],
      after: [[C, 'Это моя лампа! Я с ней под одеялом читаю.'], [V, 'Отвалилась, когда его от пресса везли. Я и подобрала.'], [V, 'Катя, помнишь, я рассказывала про большой жёлтый автобус?'], [C, 'Который быстрее поезда?'], [K, 'Не быстрее. Зато куда угодно.'], [C, 'Тогда берите. Только чур я еду первая!']] },
    { at: 'depot', place: true, do: 'talk', look: true, kind: 'Сборка у депо',
      chat: [[K, 'Четыре детали и сорок лет. Поехали домой.']],
      after: [[N, 'Три недели депо пахнет краской. Приходят слесарь с завода, билетёр, Вера с мужем. Катя подаёт гайки.'], { act: 'restore' }, [K, 'Ну, заводи.'], [N, 'Раз. Ничего.'], [N, 'Два. Кашлянул.'], [N, 'Три. Мотор схватывает и начинает работать так, будто глушили вчера.'], [K, 'Вот. А говорили, металлолом.']] }
  ] },

  story6: { mentor: { name: K, old: true }, toyAt: 2, steps: [
    { at: 'market', do: 'on', n: 6, kind: 'Маршрут дяди Коли', sign: 'Рейс дяди Коли',
      before: [[N, '1 сентября 2024 года. Ровно сорок лет с вашей первой смены.'], [K, 'Страница с собой?'], [I, 'С собой. Рынок, школа, театр, площадь Победы, автовокзал.'], [K, 'Ехать не спеша, полным салоном и только на 07-м. Всё сходится.'], [I, 'Может, вы за руль?'], [K, 'Нет. Водитель у него ты. Я рядом постою, как тогда.']],
      chat: [[K, 'Трогай плавно. Люди в салоне…'], [I, '…не дрова. Помню.'], [K, 'Гляди, за рекой целый город вырос. А рынок на месте.']],
      after: [['Пассажир', 'Я на нём в восемьдесят четвёртом на работу ездил! С этой самой остановки!'], [K, 'И опять без билета, небось.']] },
    { at: 'school', do: 'on', n: 3, cast: [Object.assign({}, KID, { col: '#e9ac1c' }), VERA, GROOM], load: 'Вера с Катей садятся…', kind: 'Школа № 7',
      chat: [[K, 'Сорок лет назад тут банты мелькнули. Помнишь?']],
      after: [[C, 'Мама, смотри, он жёлтый! Как мой!'], [I, 'Вера, вот. Он снова едет, как договаривались.'], [N, 'Вера берёт игрушечный автобус. Смотрит на него, потом на дочку.'], [V, 'Знаете, он уже привык.'], [N, 'И ставит его обратно на панель.']] },
    { at: 'theatre', do: 'on', n: 5, cast: [WORK], load: 'Заводские садятся…', kind: 'Театральная',
      chat: [[C, 'А у вас тоже первый день?'], [I, 'Сегодня опять первый.'], [C, 'Тогда не бойтесь!']],
      after: [['Бригадир', 'Принимайте смену девяносто пятого года! Все шестнадцать живы, пятеро дошли.'], [K, 'А каски зачем?'], ['Бригадир', 'Чтобы вы узнали!']] },
    { at: 'victory', do: 'on', n: 5, flash: true, load: 'Площадь садится в автобус…', kind: 'Площадь Победы',
      chat: [[K, 'Глянь в зеркало. Салон-то полный.'], [I, 'Как на странице написано.']],
      after: [[N, 'На площади люди достают телефоны. Кто-то начинает хлопать, и подхватывает вся остановка.'], [D, 'Здравствуйте, дядя Ваня! Я Дима, третий «Б». Я же обещал, что починю. Опоздал немного.'], [I, 'Не опоздал. Парку водители нужны.'], [D, 'Я уже и документы подал.']] },
    { at: 'depot', do: 'off', cast: [Object.assign({}, KID, { col: '#e9ac1c' }), VERA, GROOM], say: true, kind: 'Конечная',
      chat: [[K, 'Осталась одна. Не гони.'], [I, 'Я и не гоню.'], [K, 'Вот теперь ты водитель. А то всё газуешь рано, тормозишь поздно.'], [K, 'Хороший маршрут вышел. Не зря составлял.']],
      after: [[N, 'Салон пустеет. Дядя Коля выходит последним и долго стоит у открытой двери.'], [K, 'Осматриваем салон. Всегда после конечной.'], [I, 'Чисто. Ничего не забыли.'], [K, 'Ну, глуши.'], [N, 'Мотор остывает и тихо пощёлкивает.'], [K, 'Слышишь? Спасибо говорит.'], [N, 'Он достаёт тетрадь, находит вырванную страницу, вкладывает на место и пишет сам, медленно и крупно.']] }
  ] },

  story7: { mentor: { name: D, col: '#2f5d7a', hit: ['Это тоже мне потом красить?', 'Ого. А так можно было?', 'Запомнил: так не делать.'], red: 'Дядя Ваня, красный же был!' }, toyAt: 0, steps: [
    { at: 'market', do: 'on', n: 5, kind: 'Первая остановка', sign: 'Кольцевой',
      before: [[N, 'Весна 2025 года, ещё не рассвело. У вас новый автобус и новый стажёр.'], [D, 'Здравствуйте, дядя Ваня! Я на час раньше пришёл. Нормально?'], [U, 'Нормально. Я в первый день тоже пришёл. Сегодня поеду я, а ты рядом постоишь и посмотришь.'], [D, 'А если я что-нибудь задену, когда сам поеду?'], [U, 'Тогда будешь красить. Проверено.']],
      chat: [[U, 'Трогаем плавно. Люди в салоне не дрова.'], [D, 'Тут же экран, камеры, всё само показывает.'], [U, 'Камеры дорогу видят. А людей видеть должен ты.']] },
    { at: 'gagarin', do: 'on', n: 2, cast: [Object.assign({}, KID, { col: '#3f6fa8' }), MUM], load: 'Мама с сыном садятся…', kind: 'Ещё один первый день',
      chat: [[D, 'А дядя Коля приедет?'], [U, 'В пять утра уже был. 07-й мыл. Он теперь на нём экскурсии ведёт.']],
      after: [[M2, 'Мы из-за реки переехали, у него сегодня первый день в новой школе.'], ['Мальчик', 'Мам, а почему там внутри автобуса ещё автобус?'], [U, 'Он тут главный. Я при нём водитель.'], ['Мальчик', 'А вы не боитесь?'], [D, 'Почти.'], [N, 'Вы с Димой переглядываетесь.']] },
    { at: 'school', do: 'off', keep: 5, cast: [Object.assign({}, KID, { col: '#3f6fa8' }), MUM], kind: 'Школа № 7',
      chat: [[U, 'Вот за такие минуты эту работу и любят.'], [D, 'Это дядя Коля так говорит?'], [U, 'Это теперь я так говорю.']],
      after: [['Мальчик', 'До свидания, автобус! Я ещё приеду!'], [D, 'Дядя Ваня, вы чего? Соринка?'], [U, 'Соринка. Двери закрываем.']] },
    { at: 'depot', do: 'off', say: true, kind: 'Конечная', chat: [[U, 'Теперь до автовокзала. Там конечная.'], [D, 'А что потом?'], [U, 'А потом опять по кольцу. Дорога-то круглая.']],
      after: [[U, 'Салон осматриваем. Всегда после конечной, запомни.'], [D, 'Варежка! Красная, маленькая.'], [U, 'Клади на панель. Хозяйка найдётся.']] },
    { at: 'depot', place: true, do: 'talk', kind: 'Возвращение в депо', sign: 'В парк',
      chat: [[D, clean('Ни одной царапины! Я так смогу?', 'Бок поцарапали… Вместе покрасим?')], [U, clean('Сможешь. Не за день и не за год, но сможешь.', 'Вместе. Дядя Коля краску даст.')]],
      after: [[D, 'А завтра?'], [U, 'А завтра в пять утра. За руль сядешь ты. Не опаздывай, водитель.'], [N, 'Дима уходит, а вы достаёте из бардачка новую тетрадь, открываете первую страницу и пишете.'], [N, 'Конец. Спасибо, что доехали до конечной.']] }
  ] }
};
Object.assign(CHAPTERS, STORIES.chapters); Object.assign(PAGES, STORIES.pages);
/* Три сюжета: внутри каждого главы идут по порядку, а начать можно с любого */
const SAGAS = [{ name: 'Борт 07', list: Object.keys(CHAPTERS).filter(k => /^story\d$/.test(k)) }].concat(STORIES.sagas);
const saga = kind => SAGAS.find(q => q.list.includes(kind)), ORDER = SAGAS.flatMap(q => q.list), num = kind => saga(kind).list.indexOf(kind) + 1, page = kind => +kind.slice(5), done = kind => !!(GAME.save.marks || {})[kind];
/* Главы открываются по порядку, в свободном режиме доступны все */
/* Следующий сюжет открывается, когда предыдущий пройден целиком. Уже пройденные главы не закрываются. Боковой сюжет (side) ждёт только свой after, а следующие за ним сюжеты его не ждут */
const whole = q => q.list.every(done), prior = kind => { const q = saga(kind); return q.after ? SAGAS.find(g => g.name === q.after) : SAGAS.slice(0, SAGAS.indexOf(q)).reverse().find(g => !g.side); }, before = kind => ORDER[ORDER.indexOf(kind) - 1];
const unlocked = kind => { const L = saga(kind).list, i = L.indexOf(kind), q = prior(kind); return !!(GAME.save.free || done(kind) || (i ? done(L[i - 1]) : !q || whole(q))); };

let G, kolya = null, toy = null, wreck = null, lines = [], onEnd = null, chatQ = [], chatNow = null, chatT = 0, lastHit = 0, lastRed = 0, goNext = '', burning = false, looking = false, aside = false, props = [], tail = [], trail = [], dark = false, V0 = {};
const str = q => typeof q === 'function' ? q() : q;
const seen = m => { const q = SAGAS.find(g => m.includes('«' + g.name + '»')); return !q || q.list.some(done); }; // «Помните?» только о том, что игрок уже видел

/* ---------- Разговор на паузе ---------- */
/* Во время разговора можно осматриваться и менять камеру: вид сцены, сзади, из кабины, сверху */
function turnCam() { if (CONTROL.on || !GAME.paused || !GAME.bus || GAME.mode !== 'drive') return; const o = GAME.orbit; if (looking && !aside) { aside = true; if (GAME.camMode !== 0) GAME.setCam(0); } else if (looking && GAME.camMode === 2) { aside = false; GAME.setCam(0); } else GAME.setCam((GAME.camMode + 1) % 3); o.yaw = o.pitch = 0; o.idle = -600; }
const camKey = () => { const b = el('button', 'skip cam', 'Камера'); b.type = 'button'; b.title = 'Сменить вид: клавиша C'; b.onclick = () => { turnCam(); const g = $('scene').querySelector('.srow button:last-child, .sask button'); if (g) g.focus(); }; return b; };
function wake(d) {
  if (d.dataset.cam) return; d.dataset.cam = 1; let q = null; const away = e => { const r = d.getBoundingClientRect(); return e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
  d.addEventListener('pointerdown', e => { if (!GAME.paused || !away(e)) return; q = [e.clientX, e.clientY]; d.setPointerCapture(e.pointerId); e.preventDefault(); });
  d.addEventListener('pointermove', e => { if (!q) return; const o = GAME.orbit, dx = e.clientX - q[0], dy = e.clientY - q[1], cab = GAME.camMode === 1 && (!looking || aside); q = [e.clientX, e.clientY]; o.yaw += dx * .005; if (cab) o.yaw = clamp(o.yaw, -2.4, 2.4); o.pitch = clamp(o.pitch - dy * .004, looking && !aside ? -.6 : -.25, .9); o.idle = -600; });
  for (const n of ['pointerup', 'pointercancel']) d.addEventListener(n, () => { q = null; }); d.addEventListener('keydown', e => { if (e.code === 'KeyC' && !e.repeat && !e.ctrlKey && !e.metaKey) { e.preventDefault(); turnCam(); } });
}
function show() {
  const d = $('scene'); while (lines[0] && lines[0].act) { if (lines.shift().act === 'restore') restore(); } const l = lines[0]; if (!l) { d.close(); return; } if (l.ask) { ask(d, l); return; } const p = l.page; d.textContent = ''; d.classList.toggle('page', !!p);
  if (p) { d.append(el('small', '', p.title || 'Тетрадь дяди Коли'), el('h2', '', p.date)); for (const t of p.text) d.append(el('p', '', str(t))); }
  else { if (l[0]) d.append(el('b', l[0] === I || l[0] === U ? 'who me' : 'who', l[0])); d.append(el('p', l[0] ? '' : 'tale', str(l[1]))); if (l[2] && seen(l[2])) d.append(el('small', 'memo', 'Помните? ' + l[2])); }
  const row = el('div', 'srow'), go = el('button', '', p ? p.go || 'Закрыть тетрадь' : 'Дальше'); if (window.TALK && TALK.button) { const v = TALK.button('skip', 'icon'); v.style.cssText = 'margin-right:auto;flex:none;padding:12px 6px'; v.addEventListener('click', () => go.focus()); row.append(v); } if (!p) row.append(camKey()); if (!p && lines.length > 1) { const s = el('button', 'skip', 'Пропустить'); s.onclick = () => { lines = lines.filter(q => q.page || q.act || q.ask); show(); }; row.append(s); }
  go.onclick = () => { lines.shift(); show(); }; row.append(go); d.append(row); go.focus();
}
/* Вопрос с ответами: opts — t (кнопка), say (что скажут в ответ), set (что запомнить), again (спросить ещё раз) */
function ask(d, l) {
  d.textContent = ''; d.classList.remove('page'); if (l.who) d.append(el('b', l.who === I || l.who === U ? 'who me' : 'who', l.who)); d.append(el('p', l.who ? '' : 'tale', l.ask)); const row = el('div', 'sask');
  for (const o of l.opts) { const q = el('button', '', o.t); q.onclick = () => { Object.assign(V0, o.set); if (!o.again) lines.shift(); lines.unshift(...(o.say || [])); show(); }; row.append(q); } d.append(row); const cr = el('div', 'srow'); cr.append(camKey()); d.append(cr); row.firstChild.focus();
}
function scene(list, end) {
  const d = $('scene'); aside = false; wake(d); lines = list.slice(); onEnd = end; hush(); for (const k in GAME.input) GAME.input[k] = 0;
  GAME.paused = true; d.onclose = () => { if (d.open) return; d.onclose = null; for (const l of lines) if (l.act === 'restore') restore(); lines = []; const f = onEnd; onEnd = null; GAME.paused = false; if (f) f(); }; d.showModal(); show();
}
/* Перечитать тетрадь в депо */
function read(n) { const d = $('scene'); lines = [{ page: PAGES[n] }]; d.onclose = null; d.showModal(); show(); }

/* ---------- Реплики в пути ---------- */
function hush() { chatQ = []; chatT = 0; const c = $('chat'); if (c) c.hidden = true; }
function say(list) { chatQ.push(...list); }
/* Ответ вне очереди: прерванная и ещё не сказанные реплики сюжета прозвучат после него */
function cut(list) { const L = chatQ.filter(l => !l.quick); if (chatNow && !chatNow.quick && chatT > .5) L.unshift(chatNow); hush(); chatQ = list.map(l => Object.assign([...l], { quick: true })).concat(L); }
function talk(dt) {
  const c = $('chat'); if (chatT > 0) { chatT -= dt; if (chatT <= 0) { c.hidden = true; chatT = -.7; } return; } if (chatT < 0) { chatT = Math.min(0, chatT + dt); return; }
  if (CONTROL.open && chatQ[0] && !chatQ[0].quick) return; const l = chatQ.shift(); if (!l) return; if (typeof l === 'number') { chatT = -l; return; } chatNow = l; const text = str(l[1]); $('chatWho').textContent = l[0]; $('chatText').textContent = text; c.hidden = false; chatT = 2.4 + text.length * .055;
}
/* Наставник замечает удары и красный свет. Про дистанцию говорит, только если задели машину */
const pick = l => l[Math.floor(Math.random() * l.length)];
function watch(task) {
  const r = GAME.run; if (!r) return; const hit = r.hit > lastHit, red = r.red > lastRed, m = task.c.mentor; lastHit = r.hit; lastRed = r.red; if (!m || !hit && !red) return;
  chatQ.unshift([m.name, hit ? pick(m.hit || ['Эх! Это теперь красить.', 'Аккуратнее, автобус всё помнит.'].concat(CITY.cars.some(c => c.stun > 2.5) ? 'Дистанцию держи!' : [])) : m.red || 'Красный же! Светофор не для красоты стоит.']); if (chatT > 0) chatT = .01;
}

/* ---------- Наставник в салоне, игрушка на панели, старый 07-й ---------- */
function mentor(o) {
  const b = G.bus(), mat = c => new T.MeshLambertMaterial({ vertexColors: true, color: c }), c = new Batch(); kolya = new T.Group();
  if (o.name === K) { c.cyl(.15, .155, .07, 0, 1.22, -.01, '#3b3f42', 12); c.box(.2, .025, .12, 0, 1.2, .15, '#2a2d30'); } if (o.old) c.ball(.148, 0, 1.09, -.035, '#d9d9d4', 1); for (const x of [-.09, .09]) c.box(.14, .4, .16, x, .18, 0, '#2f3438');
  kolya.add(new T.Mesh(BUS.personBody, mat(o.col || '#56708a')), new T.Mesh(BUS.personHead, mat('#ffffff')), c.mesh(mat('#ffffff'))); kolya.position.set(-.2, b.g.floor, b.zF - 2.05); kolya.rotation.y = .25; b.body.add(kolya);
}
function putToy() {
  if (toy) return; const b = G.bus(), c = new Batch(); toy = new T.Group();
  c.box(.075, .035, .17, 0, .032, 0, '#e9ac1c'); c.box(.07, .03, .16, 0, .064, 0, '#f4ead0'); for (const x of [-.036, .036]) for (const z of [-.052, 0, .052]) c.box(.003, .02, .04, x, .064, z, '#22353d'); c.box(.056, .02, .003, 0, .064, .081, '#22353d'); c.box(.056, .02, .003, 0, .064, -.081, '#22353d');
  for (const x of [-.036, .036]) for (const z of [-.05, .05]) c.cyl(.015, .015, .012, x, .015, z, '#17191b', 10, 0, 0, Math.PI / 2);
  toy.add(c.mesh(new T.MeshLambertMaterial({ vertexColors: true }))); toy.position.set(-.24, b.g.front.glass[0] - .025, b.zF - .3); toy.rotation.y = 2.5; b.body.add(toy);
}
/* Росток фикуса на панели: подарок за второй сюжет */
const puppy = c => { const f = '#c98b4a', w = '#f3e6d2', k = '#2a2320'; c.box(.2, .3, .24, 0, .2, 0, f, 0, 0, 0); c.box(.14, .24, .06, 0, .2, .11, w); for (const x of [-.07, .07]) { c.box(.06, .22, .07, x, .11, .13, w); c.box(.08, .09, .2, x * 1.5, .05, -.02, f); c.box(.05, .11, .03, x * 1.25, .56, .06, '#8a5a2c'); c.box(.022, .03, .01, x * .6, .48, .222, k); } c.box(.2, .19, .2, 0, .45, .12, f); c.box(.1, .09, .1, 0, .41, .25, w); c.box(.045, .035, .02, 0, .445, .305, k); c.box(.05, .05, .2, 0, .16, -.2, f); c.box(.21, .035, .21, 0, .35, .06, '#c4322b'); };
function deco(b) {
  const Q = GAME.save.story; if (Q && Q.dog && !/^story(1|2|3|4[12]|5|7\d)/.test(b.spec.mission || '')) { const c = new Batch(), g = new T.Group(); puppy(c); g.add(c.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true)); g.position.set(-.55, b.g.floor, b.zF - 1.5); g.rotation.y = .5; b.body.add(g); }
  if (!Q || !Q.ficus) return; const c = new Batch(); c.cyl(.034, .026, .06, 0, .03, 0, '#b5613c', 10); c.cyl(.005, .006, .1, 0, .1, 0, '#6b5236', 5); for (let i = 0; i < 7; i++) c.ball(.024, Math.sin(i * 2.4) * .032, .1 + i * .013, Math.cos(i * 2.4) * .032, i % 2 ? '#3f8a4b' : '#56a55c', 0);
  const g = new T.Group(); g.add(c.mesh(new T.MeshLambertMaterial({ vertexColors: true }))); g.position.set(.26, b.spec.g.front.glass[0] - .025, b.zF - .3); b.body.add(g);
}
/* ---------- Декорации ----------  k: metro, site, board, digger, hangar, bus. Ось x смотрит на дорогу, z вдоль неё */
const poster = (w, h, draw) => { const map = KIT.tex(w, h, draw); return new T.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .45 }); };
const MAKE = {
  keeper(g, o) { // школьный сторож подметает двор
    const a = new T.Group(), c = new Batch(), h = new Batch(), leaf = new Batch(), M = col => new T.MeshLambertMaterial({ vertexColors: true, color: col || '#ffffff' });
    for (const x of [-.09, .09]) c.box(.14, .4, .16, x, .18, 0, '#3b3a36'); c.cyl(.17, .15, .05, 0, 1.25, 0, '#5a5148', 12); c.cyl(.12, .16, .1, 0, 1.31, 0, '#5a5148', 12); c.box(.16, .07, .05, 0, 1.0, .15, '#cfcfca'); c.box(.36, .5, .02, 0, .6, .13, '#c9b48a');
    h.cyl(.018, .018, 1.35, 0, .72, 0, '#a5814f', 6); h.cyl(.03, .17, .34, 0, .16, 0, '#c9a552', 8); const b = h.mesh(M(), true); b.position.set(.1, 0, .42); b.rotation.x = -.28;
    const L = o.snow ? ['#ffffff', '#eef3f6'] : ['#d9577a', '#e9a13b', '#f2d7dc', '#c23b4e']; for (let i = 0; i < 26; i++) leaf.box(o.snow ? .3 : .09, .02 + (o.snow ? .05 : 0), o.snow ? .24 : .07, Math.sin(i * 2.4) * (.3 + i * .045), .03, .9 + Math.cos(i * 1.7) * .55, L[i % L.length], 0, i, 0);
    a.add(new T.Mesh(BUS.personBody, M('#4a5a4c')), new T.Mesh(BUS.personHead, M()), c.mesh(M(), true), b); a.scale.setScalar(1.12); a.rotation.y = 1.05; const l = leaf.mesh(M()); l.rotation.y = a.rotation.y; g.add(a, l); g.userData.tick = t => { const k = Math.sin(t * 2.6); b.position.x = .1 + k * .3; b.rotation.z = -k * .22; a.rotation.y = 1.05 + k * .1; };
  },
  metro(g) {
    const c = new Batch(), gl = new Batch(), lit = new Batch(); c.box(4.6, .25, 8, 0, .12, 0, '#b9bec1'); c.box(5, .3, 8.6, 0, 3.35, 0, '#eef1f3'); for (const x of [-2.1, 2.1]) for (const z of [-3.7, -1.2, 1.2, 3.7]) c.box(.16, 3.1, .16, x, 1.75, z, '#5b6469'); for (let i = 0; i < 7; i++) c.box(2.8, .06, .5, 0, .28 - i * .001, -3 + i * .55, i % 2 ? '#3a4146' : '#6b7478');
    for (const x of [-2.1, 2.1]) for (const z of [-2.45, 2.45]) gl.box(.06, 2.9, 2.3, x, 1.75, z, '#a9cbd8'); gl.box(4, 2.9, .06, 0, 1.75, -3.8, '#a9cbd8'); c.cyl(.1, .1, 6, 3, 3, 4.6, '#8a9094', 8); lit.box(1.5, 1.5, .3, 3, 6.2, 4.6, '#d8232a'); for (const y of [4.45]) lit.box(.06, .5, 7, 2.52, y - 1.1, 0, '#d8232a');
    const M = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#d8232a', emissiveIntensity: .45 }), t = poster(128, 128, q => { q.fillStyle = '#d8232a'; q.fillRect(0, 0, 128, 128); q.fillStyle = '#fff'; q.font = 'bold 104px "PT Sans Narrow",Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('М', 64, 70); }); t.emissiveMap = t.map; t.emissiveIntensity = .6;
    g.add(c.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true, true), gl.mesh(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .35 })), lit.mesh(M)); for (const [x, z, ry] of [[3.77, 4.6, Math.PI / 2], [3, 4.76, 0], [3, 4.44, Math.PI], [2.23, 4.6, -Math.PI / 2]]) { const p = new T.Mesh(new T.PlaneGeometry(1.4, 1.4), t); p.position.set(x, 6.2, z); p.rotation.y = ry; g.add(p); }
  },
  site(g) {
    const c = new Batch(); for (let i = -4; i <= 4; i++) { c.box(.08, 2, 1.9, 3, 1, i * 2, i % 2 ? '#2f6ea5' : '#e8ebec'); } for (const z of [-9, 9]) for (let i = 0; i < 4; i++) c.box(1.9, 2, .08, 2 - i * 2, 1, z, i % 2 ? '#2f6ea5' : '#e8ebec');
    for (let y = 0; y < 18; y += 1.5) { for (const x of [-.5, .5]) for (const z of [-.5, .5]) c.box(.12, 1.5, .12, x - 3, y + .75, z, '#e3a21a'); c.box(1.1, .1, 1.1, -3, y + 1.45, 0, '#c98c12'); } c.box(1.5, 1.6, 1.5, -3, 18.6, 0, '#e9ecee'); c.box(.5, .6, 17, -3, 19.8, 5, '#e3a21a'); c.box(1.2, 1.4, 1.6, -3, 19.2, -3.4, '#7b8287'); c.cyl(.03, .03, 9, -3, 15.2, 11, '#33383b', 4); c.box(1.8, .9, 1.8, -3, 10.4, 11, '#9aa1a5'); c.box(5, 1.3, 6, -2, .65, -4, '#8d7350'); c.box(3, 2.4, 5, -1, 1.3, 4.5, '#d9dcdc');
    g.add(c.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true, true));
  },
  board(g, o) {
    const c = new Batch(); for (const z of [-2.6, 2.6]) c.box(.2, 5.4, .2, -.2, 2.7, z, '#5b6469'); c.box(.16, 3, 7.2, 0, 4, 0, '#33383b'); const t = poster(896, 360, q => { const a = q.createLinearGradient(0, 0, 0, 360); a.addColorStop(0, '#8fc4e6'); a.addColorStop(1, '#eaf3f6'); q.fillStyle = a; q.fillRect(0, 0, 896, 360); q.fillStyle = '#57707f'; for (let i = 0; i < 5; i++) { const h = 150 + i * 32; q.fillRect(620 + i * 50, 360 - h, 42, h); } q.fillStyle = '#17324a'; q.textBaseline = 'middle'; KIT.fitText(q, o.text[0], 44, 96, 540, 90, 'bold $px "PT Sans Narrow",Arial'); KIT.fitText(q, o.text[1], 44, 200, 540, 64, '$px "PT Sans Narrow",Arial'); KIT.fitText(q, o.text[2] || '', 44, 290, 540, 44, '$px "PT Sans Narrow",Arial'); });
    const p = new T.Mesh(new T.PlaneGeometry(7, 2.8), t); p.position.set(.1, 4, 0); p.rotation.y = Math.PI / 2; g.add(c.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true, true), p);
  },
  /* Ворота школы: забор, вывеска, шары */
  gate(g) {
    const c = new Batch(); for (const z of [-1.7, 1.7]) { c.box(.42, 2.6, .42, 0, 1.3, z, '#e8dcc3'); c.box(.54, .14, .54, 0, 2.66, z, '#b9552f'); } for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const z = e * (3 + i * 2.1); c.box(.3, 1.3, .3, 0, .65, z + e * 1.05, '#e8dcc3'); for (const y of [.35, 1.05]) c.box(.06, .06, 2.1, 0, y, z, '#3f6b52'); for (let k = -3; k < 4; k++) c.box(.04, 1.1, .04, 0, .65, z + k * .28, '#3f6b52'); }
    ['#d9413a', '#f0b429', '#3f8fd0', '#4d9a5b'].forEach((q, i) => { for (const e of [-1, 1]) c.ball(.17, .05 + (i % 2) * .16, 2.95 + (i >> 1) * .3, e * (1.62 + (i % 2) * .22), q, 1); });
    const t = poster(512, 96, q => { q.fillStyle = '#f7f1df'; q.fillRect(0, 0, 512, 96); q.fillStyle = '#8c2f23'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = 'bold 62px "PT Sans Narrow",Arial'; q.fillText('Школа № 7', 256, 52); }), p = new T.Mesh(new T.PlaneGeometry(3, .56), t); c.box(.1, .7, 3.2, 0, 2.3, 0, '#b9552f'); p.position.set(.07, 2.3, 0); p.rotation.y = Math.PI / 2; g.add(c.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true, true), p);
  },
  /* Люди у входа в метро: x от дверей к дороге, z вдоль стены. hat — каска, coat — белый халат, bow — банты, bag — ранец; tall — рост как у прохожих, стоят на тротуаре */
  folk(g, o) {
    const mat = c => new T.MeshLambertMaterial({ vertexColors: true, color: c || '#ffffff' }); for (const q of o.list) {
      const a = new T.Group(), c = new Batch(); for (const x of [-.09, .09]) c.box(.14, o.tall ? .8 : .4, .16, x, o.tall ? -.02 : .18, 0, q.leg || '#2f3438'); if (q.hat) { c.ball(.17, 0, 1.17, 0, '#f0a020', 1); c.cyl(.2, .2, .03, 0, 1.15, .02, '#f0a020', 12); } if (q.coat) { c.box(.4, .34, .3, 0, .44, 0, '#f4f6f6'); c.box(.3, .1, .3, 0, 1.24, 0, '#f4f6f6'); c.box(.1, .1, .02, 0, 1.24, .16, '#d8232a'); } if (q.bow) for (const x of [-.17, .17]) c.ball(.11, x, 1.2, -.03, '#ffffff', 1); if (q.bag) c.box(.32, .36, .16, 0, .72, -.22, '#b5432f'); if (q.cap) { c.cyl(.15, .155, .07, 0, 1.22, -.01, '#3b3f42', 12); c.box(.2, .025, .12, 0, 1.2, .15, '#2a2d30'); } if (q.cap || q.cane) c.ball(.148, 0, 1.09, -.035, '#d9d9d4', 1); if (q.cane) { c.cyl(.016, .016, .72, .3, .36, .16, '#6b4a2c', 6); c.box(.03, .03, .14, .3, .72, .14, '#6b4a2c'); }
      a.add(new T.Mesh(BUS.personBody, mat(q.col)), new T.Mesh(BUS.personHead, mat()), c.mesh(mat(), true)); a.position.set(q.x || 0, 0, q.z || 0); a.rotation.y = Math.PI / 2 + (q.turn || 0); a.scale.setScalar((o.tall ? 1 : 1.12) * (q.sc || 1)); if (o.tall) a.position.y = .15 + .42 * (q.sc || 1); g.add(a);
    }
  },
  /* Вера и дети с плакатом у школы */
  cheer(g) {
    MAKE.folk(g, { list: [{ x: -.5, z: -1.9, col: '#8a3b5c', leg: '#2b2f36' }].concat(['#3f6fa8', '#c4513a', '#4d9a5b', '#e0a72e'].map((col, i) => ({ x: i % 3 ? 0 : .2, z: -1.05 + i * .78, col, sc: .72, bag: i % 2 > 0, bow: i === 1 }))) });
    const c = new Batch(); for (const z of [-1.05, 1.29]) c.cyl(.02, .02, 1.9, .28, .95, z, '#a5814f', 6); const t = poster(768, 176, q => { q.fillStyle = '#ffffff'; q.fillRect(0, 0, 768, 176); q.fillStyle = '#c4322b'; q.textAlign = 'center'; q.textBaseline = 'middle'; KIT.fitText(q, 'Дима, не бойся!', 384, 94, 700, 130, 'bold $px "PT Sans Narrow",Arial'); }), m = new T.Mesh(new T.PlaneGeometry(2.5, .57), t); t.side = T.DoubleSide; m.position.set(.31, 1.62, .12); m.rotation.y = Math.PI / 2; g.add(c.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true), m);
  },
  /* Вагон типа «А» во дворе депо, стоит вдоль стены */
  wagon(g) {
    const c = new Batch(), l = new Batch(), X = 7, Z0 = 11, lo = '#6a3a22', hi = '#e2cf9c', len = 15; for (const e of [-.76, .76]) c.box(.1, .14, len + 5, X + e, .1, Z0, '#a9b0b3'); c.box(2.2, .5, len - 1, X, .62, Z0, '#23282b'); for (const z of [-5, -3, 3, 5]) for (const e of [-.76, .76]) c.cyl(.42, .42, .12, X + e, .55, Z0 + z, '#3a3f42', 14, 0, 0, Math.PI / 2);
    c.box(2.7, 1.05, len, X, 1.4, Z0, lo); c.box(2.7, 1.3, len, X, 2.55, Z0, hi); c.box(2.74, .07, len + .04, X, 1.95, Z0, '#d9b34a'); c.box(2.4, .3, len - .3, X, 3.32, Z0, '#6f6a60'); c.box(1.6, .22, len - 1, X, 3.55, Z0, '#6f6a60');
    for (const e of [-1, 1]) { for (let i = 0; i < 4; i++) { const z = Z0 - 5.4 + i * 3.6; c.box(.06, 2.05, 1.2, X + e * 1.35, 1.95, z, '#5b3220'); for (const q of [-.3, .3]) l.box(.07, .8, .42, X + e * 1.36, 2.5, z + q, '#ffe2a0'); } for (let i = 0; i < 3; i++) for (const q of [-.55, .55]) l.box(.07, .8, .9, X + e * 1.36, 2.5, Z0 - 3.6 + i * 3.6 + q, '#ffe2a0'); }
    for (const e of [-1, 1]) { const z = Z0 + e * (len / 2 + .02); for (const q of [-.82, .82]) l.box(.6, .8, .06, X + q, 2.55, z, '#cfe0e6'); c.box(.74, 1.95, .06, X, 2, z, '#5b3220'); for (const q of [-.85, .85]) l.cyl(.13, .13, .08, X + q, 1.45, z, '#fff3cf', 12, Math.PI / 2); }
    g.add(c.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true, true), l.mesh(new T.MeshLambertMaterial({ vertexColors: true, emissive: '#ffd890', emissiveIntensity: .35 })));
  },
  /* Шкафчики из старой раздевалки: седьмой открыт, внутри кепка и фотография */
  locker(g) {
    const c = new Batch(), n = 5; for (let i = 0; i < n; i++) { const z = (i - 2) * .62, o = i === 2; c.box(.06, 1.8, .6, -.25, .95, z, '#4f6f68'); for (const e of [-.29, .29]) c.box(.5, 1.8, .03, 0, .95, z + e, '#5d7f77'); for (const y of [.06, 1.84]) c.box(.5, .04, .6, 0, y, z, '#5d7f77'); if (!o) { c.box(.04, 1.74, .56, .24, .95, z, '#6d918a'); for (const y of [1.5, 1.56, 1.62]) c.box(.045, .015, .3, .245, y, z, '#3d5751'); c.box(.05, .1, .03, .26, .95, z + .2, '#c9ced1'); } else { c.box(.5, .03, .56, 0, 1.12, z, '#5d7f77'); c.box(.5, 1.74, .04, .48, .95, z - .3, '#6d918a'); c.cyl(.13, .135, .08, .02, 1.18, z + .02, '#26364f', 14); c.box(.12, .02, .18, .15, 1.15, z + .02, '#17212e'); c.box(.012, .05, .06, .155, 1.19, z + .02, '#d8232a'); c.box(.02, .26, .34, -.2, 1.5, z, '#f1ebda'); c.box(.022, .18, .26, -.195, 1.52, z, '#8d8574'); for (const q of [-.05, .06]) c.box(.024, .12, .05, -.19, 1.5, z + q, '#3a3630'); } }
    g.add(c.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true, true));
  },
  dog(g) { const c = new Batch(); puppy(c); const m = c.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true); m.scale.setScalar(1.35); m.rotation.y = Math.PI / 2; g.add(m); g.userData.tick = t => { m.rotation.z = Math.sin(t * 9) * .035; }; },
  stuff(g) { // вещи для переезда
    const c = new Batch(); c.box(.9, .45, 2.2, 0, .3, 0, '#4d7a6a'); c.box(.25, .7, 2.2, -.45, .7, 0, '#43695c'); for (const z of [-1.1, 1.1]) c.box(.9, .6, .22, 0, .5, z, '#43695c'); const K2 = ['#b98d5a', '#a87d4c', '#c49b69']; for (let i = 0; i < 9; i++) c.box(.6, .5, .6, .1 - (i % 2) * .5, .25 + Math.floor(i / 5) * .5, 1.9 + (i % 5) * .66, K2[i % 3]); c.cyl(.03, .03, 1.6, 0, .8, -1.8, '#33383b', 6); c.cyl(.12, .3, .34, 0, 1.7, -1.8, '#e2b13c', 12); c.box(.7, 1.9, 1.1, -.3, .95, -2.9, '#8a5f3c'); c.ball(.2, .2, .65, .5, '#d9702b', 1); g.add(c.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true, true));
  },
  tree(g) { // ёлка
    const c = new Batch(), l = new Batch(); c.cyl(.25, .3, 1.2, 0, .6, 0, '#5d452f', 8); for (let i = 0; i < 6; i++) c.cyl(.12, 2.7 - i * .4, 2.1, 0, 2.1 + i * 1.25, 0, i % 2 ? '#1f5c3a' : '#256b45', 12); const C2 = ['#ff5a4a', '#ffd23a', '#5ac8ff', '#ff8ad0', '#8cff7a']; for (let i = 0; i < 70; i++) { const y = 1.4 + i * .108, r = 2.75 * (1 - (y - 1) / 8.6), a = i * 2.4; l.ball(.12, Math.cos(a) * r, y, Math.sin(a) * r, C2[i % 5], 0); } l.ball(.42, 0, 9.4, 0, '#ffe27a', 0);
    const M = new T.MeshBasicMaterial({ vertexColors: true }); g.add(c.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true), l.mesh(M)); g.userData.tick = t => M.color.setScalar(.78 + Math.sin(t * 4) * .22);
  },
  salute(g) { // салют над площадью
    const B2 = Array.from({ length: 7 }, (_, k) => { const q = new T.BufferGeometry(), n = 90, a = new Float32Array(n * 3), D2 = []; for (let i = 0; i < n; i++) { const u = Math.acos(1 - 2 * (i + .5) / n), v = i * 2.4; D2.push([Math.sin(u) * Math.cos(v), Math.cos(u), Math.sin(u) * Math.sin(v)]); } q.setAttribute('position', new T.BufferAttribute(a, 3)); const m = new T.Points(q, new T.PointsMaterial({ color: ['#ff5a4a', '#ffd23a', '#5ac8ff', '#ff8ad0', '#8cff7a', '#ffffff', '#ffa03a'][k], size: 1.1, transparent: true, fog: false, depthWrite: false })); m.frustumCulled = false; m.position.set(-30 - (k % 3) * 12, 32 + (k * 5) % 14, -36 + k * 11); g.add(m); return { m, D2, a }; });
    g.userData.tick = t => B2.forEach(({ m, D2, a }, k) => { const u = (t * .55 + k * .37) % 1.6, r = 13 * (1 - Math.pow(1 - Math.min(1, u), 3)); D2.forEach((d, i) => { a[i * 3] = d[0] * r; a[i * 3 + 1] = d[1] * r - u * u * 3.4; a[i * 3 + 2] = d[2] * r; }); m.geometry.attributes.position.needsUpdate = true; m.material.opacity = Math.max(0, 1 - u / 1.35); });
  },
  digger(g) {
    const c = new Batch(); for (const x of [-1, 1]) c.box(.6, .9, 4, x, .45, 0, '#25282a'); c.box(2.2, .3, 2.6, 0, 1.05, 0, '#3a3f42'); c.box(2.4, 1.2, 3, 0, 1.8, -.5, '#efb010'); c.box(1, 1.5, 1.3, .6, 2.6, .7, '#efb010'); c.box(.94, .9, 1.34, .66, 2.8, .72, '#2a3b44'); for (let i = 0; i < 8; i++) c.box(.4, .4, .5, -.5, 2.2 + i * .36, 1.2 + i * .34, '#e3a21a'); for (let i = 0; i < 7; i++) c.box(.32, .4, .36, -.5, 4.7 - i * .42, 3.9 + i * .16, '#d99a12'); c.box(1.1, .8, .8, -.5, 1.5, 4.9, '#4a5054');
    g.add(c.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true, true));
  },
  hangar(g) {
    const c = new Batch(); c.box(.3, 5, 32, -7, 2.5, 0, '#6f7468'); for (const z of [-16, 16]) c.box(14, 5, .3, 0, 2.5, z, '#7b8073'); for (let i = 0; i < 8; i++) c.box(14.6, .22, 4.15, 0, 5.1 + (i % 2) * .05, -14.2 + i * 4.06, i % 3 ? '#8a6a52' : '#75604f'); for (let i = 0; i <= 4; i++) c.box(.4, 5, .4, 7, 2.5, -16 + i * 8, '#5f6459'); c.box(.2, 1, 32, 7, 4.6, 0, '#6f7468'); c.box(14, .12, 32, 0, .06, 0, '#77746a');
    g.add(c.mesh(new T.MeshLambertMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: .03 }), true, true)); const l = new T.PointLight('#ffd9a0', 90, 34); l.position.set(3, 4.4, 0); g.add(l);
  }
};
function prop(o) {
  if (o.metro) { const p = METRO.at[o.metro], g = new T.Group(); MAKE[o.k](g, o); g.position.set(p.x, .27, p.z); g.rotation.y = p.h - Math.PI / 2; G.scene.add(g); return { o, g, b: null }; }
  const e = o.place ? CFG.PLACES[o.at] : P(o.at), p = CITY.point(CITY.shift(e, o.al || 0), CITY.curb(e) + (o.off || 6)), g = new T.Group(); let b = null;
  if (o.k === 'bus') { b = BUS.build(o.id, CFG.LIVERIES[o.liv] || CFG.LIVERIES[CFG.BUSES[o.id].liveries[0]]); b.driver.visible = false; b.setRiders(0); b.root.position.set(0, 0, -b.wb / 2); g.add(b.root); if (o.turn) g.rotation.y = o.turn; } else MAKE[o.k](g, o);
  g.position.set(p.x, e.neu ? .25 : 0, p.z); g.rotation.y = p.h + (o.turn || 0); G.scene.add(g); return { o, g, b };
}
const unprop = q => { G.scene.remove(q.g); if (q.b) { q.g.remove(q.b.root); q.b.dispose(); } else q.g.traverse(m => { if (m.isMesh || m.isPoints) { m.geometry.dispose(); if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); };
/* Сцены у школы: сторож выходит во двор сам, если он говорит, а камера поворачивается к школе */
const atSchool = s => /^school(In|2)?$/.test(s.at), keeps = s => atSchool(s) && Array.isArray(s.after) && s.after.some(l => l[0] === 'Сторож');
const shows = task => (task.c.show || []).concat(task.keepers = task.keepers || task.steps.map((s, i) => keeps(s) && { k: 'keeper', at: s.at, place: !!s.place, al: 5.5, off: 9, from: i, to: i, snow: task.c.wx === 'snow' }).filter(Boolean));
function schoolCam(cam, s) {
  const e = place(s), c = CITY.curb(e), k = keeps(s), q = CITY.point(CITY.shift(e, 9), c + 1.5), a = CITY.point(CITY.shift(e, k ? 5.2 : 1), c + (k ? 9 : 40)); eye(cam, q.x, k ? 1.95 : 4.6, q.z, a.x, k ? .95 : 4, a.z); // правее навеса остановки
}
/* Точка сцены, из которой можно осмотреться: мышь или палец поворачивают взгляд */
function eye(cam, x, y, z, tx, ty, tz) { const o = GAME.orbit, a = Math.atan2(tx - x, tz - z) + o.yaw, d = Math.hypot(tx - x, tz - z), p = clamp((ty - y) / d - o.pitch * 1.4, -1.6, 1.6); cam.up.set(0, 1, 0); cam.position.set(x, y, z); cam.lookAt(x + Math.sin(a) * d, y + p * d, z + Math.cos(a) * d); }
function dress2(task) { const L = shows(task); props = props.filter(q => { const ok = task.i <= (q.o.to === undefined ? 99 : q.o.to); if (!ok) unprop(q); return ok; }); for (const o of L) if (task.i >= (o.from || 0) && task.i <= (o.to === undefined ? 99 : o.to) && !props.some(q => q.o === o)) props.push(prop(o)); }
/* Новый Город без света */
const lamps = on => { if (on === !dark) return; dark = !on; NEWCITY.setEra(CFG.ERAS[CITY.era].year, on ? CITY.E.night : 0); };
/* ---------- Колонна ---------- Автобусы идут точно по следу игрока и появляются по одному, когда след дорастёт */
function setTail(list) { untow(); for (const c of tail) { G.scene.remove(c.root); c.dispose(); } tail = (list || []).map(q => { const b = BUS.build(q.id, CFG.LIVERIES[q.liv || CFG.BUSES[q.id].liveries[0]]); b.setRiders(0); b.root.visible = false; b.setLights(true); G.scene.add(b.root); return b; }); trail = []; }
/* Буксировочный трос с красным флажком: от «Нивы» до бампера автобуса, слегка провисает */
let rope = null; const ROPE = 12;
function tow(car, c) {
  if (!rope) { rope = new T.Group(); const m = new T.MeshLambertMaterial({ color: '#e8862a' }), g = new T.CylinderGeometry(.035, .035, 1, 6); g.rotateX(Math.PI / 2); for (let i = 0; i < ROPE; i++) rope.add(new T.Mesh(g, m)); rope.flag = new T.Mesh(new T.PlaneGeometry(.34, .3), new T.MeshLambertMaterial({ color: '#d3242b', side: T.DoubleSide })); rope.add(rope.flag); G.scene.add(rope); }
  const a = car.root.localToWorld(new T.Vector3(0, .42, car.zR)), b = c.root.localToWorld(new T.Vector3(0, .55, c.zF)), at = u => new T.Vector3().lerpVectors(a, b, u).setY(a.y + (b.y - a.y) * u - .16 * 4 * u * (1 - u)); let p = a;
  for (let i = 0; i < ROPE; i++) { const q = at((i + 1) / ROPE), m = rope.children[i]; m.position.addVectors(p, q).multiplyScalar(.5); m.scale.z = p.distanceTo(q); m.lookAt(q); p = q; } rope.flag.position.copy(at(.5)); rope.flag.position.y -= .15; rope.flag.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2; rope.visible = true;
}
function untow() { if (!rope) return; G.scene.remove(rope); rope.children[0].geometry.dispose(); rope.flag.geometry.dispose(); rope = null; }
function follow() {
  if (!tail.length) return; const st = G.st, b = G.bus(), sn = Math.sin(st.h), cs = Math.cos(st.h), p = { x: st.x + sn * b.zR, y: st.y || 0, z: st.z + cs * b.zR }, D = (a, c) => Math.hypot(a.x - c.x, a.z - c.z);
  if (trail.length && D(trail[trail.length - 1], p) > 12) trail = []; while (trail.length > 1 && D(p, trail[trail.length - 2]) < D(trail[trail.length - 1], trail[trail.length - 2]) + .01) trail.pop(); if (!trail.length || D(trail[trail.length - 1], p) > .5) trail.push(p); if (trail.length > 260) trail.shift();
  const at = d => { let a = p; for (let i = trail.length - 1; i >= 0; i--) { const l = D(trail[i], a); if (l >= d && l > 0) { const u = d / l, q = trail[i]; return { x: a.x + (q.x - a.x) * u, y: a.y + (q.y - a.y) * u, z: a.z + (q.z - a.z) * u }; } d -= l; a = trail[i]; } return null; };
  let d = b.car ? 10 : 4; for (const c of tail) { const f = at(d + c.zF - c.wb), r = at(d + c.zF); if (f && r) { c.root.visible = true; c.root.position.set(r.x, r.y, r.z); c.root.rotation.y = Math.atan2(f.x - r.x, f.z - r.z); } d += c.zF - c.zR + 5; } if (b.car && tail[0].root.visible) tow(b, tail[0]);
}
const RUST = { name: 'Старый 07', lower: '#94683a', pillars: '#a89c84', roof: '#9a8d76', bumper: '#6d5f52', stripes: [{ at: .3, h: .2, color: '#7a4a2a' }], text: '07', textColor: '#6b3a2c', textH: .34 };
function putWreck(w, fresh) {
  dropWreck(); const e = w.place ? CFG.PLACES[w.at] : P(w.at), off = CITY.curb(e) + (w.off || 5), b = BUS.build('paz672', fresh ? CFG.LIVERIES.bort07 : RUST), p = CITY.point(CITY.shift(e, w.al || 0), off);
  b.driver.visible = false; b.setRiders(0); b.setBoard('', fresh ? 'Кольцевой' : ''); b.root.position.set(p.x - Math.sin(p.h) * b.wb / 2, fresh ? 0 : -.12, p.z - Math.cos(p.h) * b.wb / 2); b.root.rotation.y = p.h; G.scene.add(b.root); wreck = { b, w, fresh };
  if (!fresh) { for (const q of b.wheels) q.g.visible = false; const c = new Batch(); for (const z of [0, b.wb]) for (const x of [-.8, .8]) c.box(.42, .5, .42, x, .33, z, '#9c4f3a'); for (let i = 0; i < 9; i++) c.cyl(.09, .09, 1, 1.8, .22 + (i % 3) * .17, .9 + Math.floor(i / 3) * .2, '#8a6a45', 7, 0, 0, Math.PI / 2); b.root.add(c.mesh(new T.MeshLambertMaterial({ vertexColors: true }), true)); }
}
/* Камера сцены: с дороги на старый 07-й */
function view(cam) {
  for (const q of props) if (q.o.only) q.g.visible = looking === q.o.key; // видны только в своей сцене
  for (const q of props) if (q.g.userData.tick) q.g.userData.tick(performance.now() / 1000);
  if (!looking || aside) return; if (looking === 'school') { const t = GAME.task, s = t && t.steps && t.steps[t.i]; if (s) schoolCam(cam, s); return; } if (looking === 'tail') { const st = G.st, s = Math.sin(st.h), c = Math.cos(st.h); eye(cam, st.x + s * 15 + c * 9, 6.5, st.z + c * 15 - s * 9, st.x - s * 14, .5, st.z - c * 14); return; } if (looking !== true) { const q = props.find(a => (a.o.key || a.o.k) === looking); if (!q) return; const p = q.g.position, h = q.g.rotation.y - (q.o.turn || 0), s = Math.sin(h), c = Math.cos(h), [X, Y, Z, ly] = q.o.cam || [13, 3.6, 9, 2.6], low = q.o.tall && innerHeight < 520 ? 1.4 : 0; eye(cam, p.x + c * X + s * Z, p.y + Y, p.z - s * X + c * Z, p.x, p.y + ly - low, p.z); return; } // low: на телефоне боком окно с репликой занимает низ, поднимаем людей над ним
  if (!wreck) return; const r = wreck.b.root, h = r.rotation.y, s = Math.sin(h), c = Math.cos(h), m = wreck.b.wb / 2, x = r.position.x + s * m, z = r.position.z + c * m; eye(cam, x + s * 6.5 + c * 7.5, 3.1, z + c * 6.5 - s * 7.5, x, .55, z); }
function dropWreck() { looking = false; if (wreck) { G.scene.remove(wreck.b.root); wreck.b.dispose(); wreck = null; } }
function restore() { if (wreck && !wreck.fresh) { const v = looking; putWreck(wreck.w, true); looking = v; wreck.b.setLights(true); SND.era(); UI.flash(); } }
/* Сцена у автобуса: Ваня и дядя Коля стоят на улице, значит, в кабине их нет */
let outBus = null; const stepOff = on => { if (outBus) outBus.driver.visible = true; outBus = on ? G.bus() : null; if (outBus) outBus.driver.visible = false; if (kolya) kolya.visible = !on; };
const off = o => { if (o && o.parent) o.parent.remove(o); };
const burn = (on, e) => { if (on === burning) return; burning = on; if (on) RESCUE.burn(e); else RESCUE.douse(); };

/* ---------- Ход главы ---------- */
function drop(task) { CONTROL.off(); stepOff(false); if (task) for (const s of task.steps) for (const p of s.wait || []) p.dead = true; off(kolya); off(toy); kolya = toy = null; dropWreck(); burn(false); if (G) { props.forEach(unprop); setTail([]); lamps(true); } props = []; hush(); const d = $('scene'); if (d && d.open) { d.onclose = null; d.close(); } }
function start(kind, m) {
  drop(GAME.task && GAME.task.type === 'story' ? GAME.task : null); V0 = {}; const c = CHAPTERS[kind], steps = c.steps.map(s => Object.assign({}, s)), S = GAME.save, id = G.bus().spec.id; lastHit = lastRed = 0; S.fuel[id] = S.cond[id] = 100; // к главе автобус готовят в депо
  for (const s of steps) if (s.do === 'on') s.wait = Array.from({ length: s.n }, (_, k) => dress(G.waiter(P(s.at), (k - (s.n - 1) / 2) * 1.05), s, k));
  if (c.mentor && !c.mentor.seat) mentor(c.mentor); if (c.wx) WX.set(c.wx, true); if (c.dark) lamps(false); if (c.tail) setTail(typeof c.tail === 'function' ? c.tail(S.story || {}) : c.tail); const tk = { type: 'story', kind, m, c, steps, i: 0, t: 0, earned: 0 }; if (c.ctl) CONTROL.begin(tk, { scene, say, cut, hush, next, begin, vars: () => V0, waiter: (...a) => G.waiter(...a), getOn: (...a) => G.getOn(...a), letOff: (...a) => G.letOff(...a) }); if (c.exam) { EXAM.begin(tk); for (const s of steps) if (s.late) EXAM.late(s.wait[0]); } return tk;
}
/* Первые в cast — главные герои, последний наряд повторяется для остальных, если их больше двух */
function dress(p, s, k) { const A = s.cast; if (!A) return p; const o = A[k] || (A.length > 2 ? A[1 + k % (A.length - 1)] : A.length === 1 ? A[0] : null); if (o) Object.assign(p, o); return p; }
const place = s => s.place ? CFG.PLACES[s.at] : s.at === 'depot' ? CFG.STOPS.depot : P(s.at);
function next(task) {
  do task.i++; while (task.steps[task.i] && task.steps[task.i].if && !task.steps[task.i].if(V0)); task.busy = false; looking = false; G.path(); G.store(); if (task.i < task.steps.length) { const s = task.steps[task.i]; UI.toast(s.clue ? 'Новая загадка' : 'Дальше: ' + place(s).name); return; }
  if (task.steps[task.steps.length - 1].seat) GAME.setCam(0); // глава шла с места наставника: дальше снова обычный вид
  const n = page(task.kind), S = GAME.save, L = saga(task.kind).list; S.story = S.story || { pages: [] }; if (!S.story.pages.includes(n)) S.story.pages.push(n);
  if (SAGAS[0].list.includes(task.kind) && GAME.liv07() && !(S.livOwn.paz672 || []).includes('bort07')) { (S.livOwn.paz672 = S.livOwn.paz672 || []).push('bort07'); UI.toast('Сюжет «Борт 07» пройден! Подарок: ливрея «Борт 07» для вашего ПАЗ-672', 'good'); }
  if (task.c.gift) task.c.gift(S, V0, G);
  scene([{ page: PAGES[n] }], () => { const k = L[num(task.kind)] || (L.every(q => q === task.kind || done(q)) ? ORDER[ORDER.indexOf(task.kind) + 1] : ''); goNext = CFG.MISSIONS[k || task.kind].bus; G.earn(task.m.pay, 'Глава пройдена'); G.store(); G.again(task.kind); });
}
/* Читы: засчитать сюжет без прохождения. S.skip помнит, что отметил чит: снять можно только это, честно пройденные главы остаются */
function skip(name, on) {
  const S = GAME.save, g = SAGAS.find(q => q.name === name); if (!g) return; const K = S.skip = S.skip || {}, M = S.marks = S.marks || {}; S.story = S.story || { pages: [] }; const pg = S.story.pages;
  for (const k of g.list) { if (on && !M[k]) { K[k] = 1; M[k] = 3; if (!pg.includes(page(k))) pg.push(page(k)); const c = CHAPTERS[k]; if (c.gift) c.gift(S, {}, { earn() {} }); } else if (!on && K[k]) { delete K[k]; delete M[k]; S.story.pages = S.story.pages.filter(n => n !== page(k)); } }
  if (on && g === SAGAS[0] && !(S.livOwn.paz672 || []).includes('bort07')) (S.livOwn.paz672 = S.livOwn.paz672 || []).push('bort07'); GAME.store();
}
const lead = s => (Array.isArray(s.rush) ? [s.rush] : []).concat(s.chat || []); // сначала просят гнать, потом обычный разговор
function begin(s, t, task) {
  if (s.rush && !(task.steps[task.i - 1] || {}).rush) G.rushTip();
  if (s.seat !== undefined && s.seat !== (task.steps[task.i - 1] || {}).seat && G.bus().flipSeat) { G.bus().flipSeat(s.seat); GAME.setCam(s.seat ? 1 : 0); }
  s.began = true; s.age = 0; dress2(task); if (s.tail) setTail(s.tail); const st = G.st, b = G.bus(), W = task.c.wreck; if (task.i >= task.c.toyAt) putToy(); if (W && !wreck && task.i >= W.from) putWreck(W); if (s.fire !== undefined) burn(s.fire, t); if (s.sign) b.setBoard(/парк|Служ|Дети|Свадьба|Праздн|Тех|Мед/.test(s.sign) ? '' : task.c.num || '1', s.sign);
  if (s.limit) { const p = CITY.plan(st.x + Math.sin(st.h) * b.wb, st.z + Math.cos(st.h) * b.wb, st.h, t); s.max = s.left = Math.round(35 + (p ? p[0].left : 700) / 7); }
}
function step(dt, t, z, task) { const h = flow(dt, t, z, task); return task.ex ? EXAM.step(dt, t, z, task, h) : h; }
function flow(dt, t, z, task) {
  if (task.c.ctl) { task.t += dt; G.board(-dt); talk(dt); return CONTROL.step(dt, t, z); } // вы контролёр, за рулём дядя Коля
  const s = task.steps[task.i], st = G.st, b = G.bus(); if (!s || task.riding) return ''; task.t += dt; G.board(-dt); if (burning) RESCUE.tick(dt); watch(task); talk(dt); follow(); s.age += dt || 0;
  if (!s.began) {
    if (UI.blocked()) return ''; begin(s, t, task);
    if (s.before) { scene(s.before, () => { say(lead(s)); UI.hint(matchMedia('(pointer: coarse)').matches || innerWidth <= 860 ? 'Газ, тормоз и руль внизу экрана. Езжайте по стрелкам' : 'W — газ, S — тормоз, A и D — руль. Езжайте по стрелкам', 6); }); return ''; } say(lead(s));
  }
  if (s.limit && s.left > 0 && !task.busy) { s.left = Math.max(0, s.left - dt); if (!s.left) UI.toast('Время вышло, но доехать всё равно нужно', 'bad'); }
  if (s.push && V0[s.push] && !z) shove(s, st, dt); if (!z) return s.shoved ? 'Пассажиры толкают! Держите руль' : task.busy ? 'Вернитесь в жёлтую зону' : ''; if (!G.stopped()) return 'Остановитесь в жёлтой зоне';
  const end = () => { if (s.fire) { GAME.orbit.yaw = -1.05; GAME.orbit.idle = -60; } looking = s.look || (atSchool(s) ? 'school' : false); if (looking) GAME.orbit.yaw = GAME.orbit.pitch = 0; if (s.out) stepOff(true); if (s.swap) for (const p of s.gone || []) p.dead = true; if (s.lamps !== undefined) lamps(s.lamps); if (s.charge) GAME.save.fuel[b.spec.id] = Math.min(s.charge, GAME.fuelOf(b.spec.id)); if (s.flash) UI.flash(); let L = s.limit && !s.left && s.late || s.after; if (typeof L === 'function') L = L(V0); const go = () => { stepOff(false); GAME.orbit.idle = 0; GAME.orbit.yaw = GAME.orbit.pitch = 0; looking = false; if (s.part) UI.toast('Есть деталь: ' + s.part, 'good'); next(task); }; const fin = () => { if (!s.train) { go(); return; } task.riding = true; GAME.paused = true; looking = false; METRO.job(s.train, r => { task.riding = false; GAME.paused = false; V0.ride = r; looking = s.look || false; const Q = typeof s.then === 'function' ? s.then(V0) : s.then; if (Q) scene(Q, go); else go(); }); }; if (L) scene(L, fin); else fin(); };
  if (s.do === 'talk') { end(); return ''; }
  if (st.door < .95 && !task.busy) return st.doorOpen ? '' : 'Откройте двери: F'; task.busy = true; const ready = G.boardT() <= 0 && st.door > .9;
  if (s.do === 'on') { if (s.wait.length && ready) { G.board(.5); s.going = (s.going || 0) + 1; G.getOn(s.wait.pop(), () => { s.going--; st.pax++; b.setRiders(st.pax); }); } if (s.wait.length || s.going) return s.load || 'Пассажиры садятся…'; }
  if (s.do === 'open') { s.open = (s.open || 0) + dt; if (s.open < 1.6) return 'Двери открыты, никого нет…'; }
  if (s.do === 'off') {
    const keep = s.keep || 0;
    if (st.pax > keep) { if (ready) { G.board(.4); st.pax--; b.setRiders(st.pax); const k = st.pax - keep, q = dress({}, s, k), w = dress(G.letOff(q.sc || 1), s, k); (s.gone = s.gone || []).push(w); } return 'Выходят…'; }
  }
  if (st.doorOpen) return 'Закройте двери: F'; if (st.door > .1) return ''; end(); return '';
}
/* Батарея кончилась: последние метры автобус катят пассажиры */
function shove(s, st, dt) {
  const [W, i] = G.route(), left = W && W[i] ? W[i].left : 999; if (!s.shoved) { if (left > 55 || left < 14) return; s.shoved = true; st.v = 0; const b = G.bus(), c = new T.Group(); for (let k = 0; k < 6; k++) { const q = new T.Group(); q.add(new T.Mesh(BUS.personBody, new T.MeshLambertMaterial({ vertexColors: true, color: ['#c4513a', '#3f6fa8', '#e0a72e', '#4d9a5b', '#8a5aa0', '#d9d2bd'][k] })), new T.Mesh(BUS.personHead, new T.MeshLambertMaterial({ vertexColors: true }))); q.position.set(-1.1 + k * .44, 0, b.zR - .55 - (k % 2) * .5); q.rotation.x = .3; c.add(q); } b.root.add(c); s.crowd = c; GAME.save.fuel[b.spec.id] = 1; scene(s.push2, () => { say(s.heave || []); }); return; }
  st.v = Math.min(st.v, 2.4); if (GAME.input.up && st.v < 2.2) st.v += dt * 1.2; if (s.crowd) s.crowd.children.forEach((q, k) => { q.position.y = Math.abs(Math.sin(s.age * 6 + k)) * .06 * Math.min(1, Math.abs(st.v)); });
}
const blind = () => { const t = GAME.task, s = t && t.type === 'story' && t.steps[t.i]; return !!(s && s.clue && (s.age || 0) < 80); };
function hud(task) {
  if (task.c.ctl) return CONTROL.hud();
  const i = clamp(task.i, 0, task.steps.length - 1), s = task.steps[i], cap = G.bus().spec.cap, H = { num: task.c.num || '07', kind: `${s.kind}, ${i + 1} из ${task.steps.length}`, name: blind() ? s.clue : place(s).name, bar: 'Пассажиры', v: G.st.pax / cap, n: G.st.pax + '/' + cap, noDoor: s.do === 'talk' };
  if (s.limit && s.max) Object.assign(H, { bar: 'Время', v: s.left / s.max, n: Math.ceil(s.left) + ' с' }); else if (task.c.parts) { const k = Math.min(task.i, task.c.parts); Object.assign(H, { bar: 'Детали', v: k / task.c.parts, n: k + '/' + task.c.parts }); } return task.ex ? EXAM.hud(task, H) : H;
}
window.STORY = { skip, bind(g) { G = g; }, say, cut, get quiet() { return !chatQ.length && chatT <= 0 && $('chat').hidden && !$('scene').open; }, before, prior, start, step, hud, drop, read, view, deco, blind, unlocked, num, page, follow: () => tail.filter(c => c.root.visible).flatMap((c, i) => [0, c.wb].concat(!i && rope ? [c.zF + 3, c.zF + 7] : []).map(k => ({ x: c.root.position.x + Math.sin(c.root.rotation.y) * k, z: c.root.position.z + Math.cos(c.root.rotation.y) * k }))), get sagas() { return SAGAS; }, get order() { return ORDER; }, get props() { return props; }, get vars() { return V0; }, get open() { return $('scene').open; }, get wreck() { return wreck; }, target: task => place(task.steps[clamp(task.i, 0, task.steps.length - 1)]), takeNext() { const q = goNext; goNext = ''; return q; } };
})();
