/* Единый конфиг игры: эпохи, ливреи, автобусы, вкладки, маршруты, миссии.
   Чтобы добавить машину или скин — правьте только этот файл. */
(function () {
'use strict';

/* ---------- ЭПОХИ ---------- */
const ERAS = {
  ussr: {
    year: 1984, label: 'СССР, 80-е', title: 'Советский город', fare: 30,
    sky: ['#5f9fc4', '#f3e3bd'], fog: '#e6dcc0', fogNear: 120, fogFar: 560,
    sun: '#ffe2ad', sunI: 2.7, hemi: ['#d8e6ee', '#8a8464', 1.7], sunDir: [60, 70, 40],
    filter: 'sepia(.24) saturate(.92) contrast(1.02)', night: 0, tint: '#f4ead2', renov: false,
    cars: ['kopeyka', 'volga', 'shesterka', 'moskvich', 'ziltent', 'kopeyka', 'niva', 'uaz', 'moskvich', 'gaz53', 'kabluk', 'zil'],
    carColors: ['#d9d2bd', '#9c3b2e', '#4f7389', '#6d7d4e', '#d8b24a', '#2c3b45', '#e8e4d8'],
    clothes: ['#7a5f49', '#4c5b6e', '#8b3b33', '#6c6b56', '#a58f6a', '#33444c'],
    signs: ['ГАСТРОНОМ', 'БУЛОЧНАЯ', 'КНИГИ', 'АТЕЛЬЕ', 'СОЮЗПЕЧАТЬ', 'МОЛОКО', 'ОБУВЬ', 'ДОМ БЫТА', 'ПАРИКМАХЕРСКАЯ', 'АПТЕКА', 'СТОЛОВАЯ', 'РЫБА', 'ГРАМПЛАСТИНКИ', 'СБЕРКАССА', 'ОВОЩИ-ФРУКТЫ', 'ЦВЕТЫ'],
    posters: [['МИР', 'ТРУД · МАЙ'], ['СЛАВА', 'ТРУДУ!'], ['ЛЕТАЙТЕ', 'САМОЛЁТАМИ'], ['БЕРЕГИТЕ', 'ХЛЕБ']]
  },
  n90: {
    year: 1995, label: '90-е', title: 'Город ларьков', fare: 42,
    sky: ['#7f8f9c', '#cfd3cf'], fog: '#c3c8c6', fogNear: 80, fogFar: 460,
    sun: '#eef0ea', sunI: 1.7, hemi: ['#dbe3e6', '#6d6c62', 2.0], sunDir: [-50, 80, 30],
    filter: 'saturate(.8) contrast(1.06)', night: 0, tint: '#d9d6cb', renov: false,
    cars: ['kopeyka', 'shesterka', 'devyatka', 'volga', 'gazel', 'niva', 'shesterka', 'uaz', 'devyatka', 'kamaz', 'moskvich', 'ziltent'],
    carColors: ['#5c1f2a', '#23402f', '#dcdcd6', '#28324f', '#7c7f82', '#1d1d20', '#8a3a6a'],
    clothes: ['#6a2f86', '#1f7f7a', '#26262b', '#b0326b', '#3a4f9b', '#7a7a7a'],
    signs: ['ОБМЕН ВАЛЮТЫ', 'ВИДЕОПРОКАТ', 'ПРОДУКТЫ 24', 'КАССЕТЫ CD', 'ЛОМБАРД', 'КОМИССИОНКА', 'ШАШЛЫК', 'КОЖА МЕХА', 'ИГРОВЫЕ АВТОМАТЫ', 'ФОТО ЗА ЧАС', 'РЕМОНТ ТВ', 'ПЕЙДЖЕРЫ', 'НОЧНОЙ МАГАЗИН', 'АПТЕКА', 'ПИВО ВОДЫ', 'ЕВРООКНА'],
    posters: [['СНИКЕРСЫ', 'ОПТОМ'], ['ДИСКОТЕКА', 'СУББОТА, 19:00'], ['КУПЛЮ', 'ЧАСЫ · МОНЕТЫ'], ['ВИДЕО', 'НОВИНКИ']]
  },
  y2000: {
    year: 2004, label: '2000-е', title: 'Город сотовых салонов', fare: 55,
    sky: ['#2f86d6', '#c9e6f7'], fog: '#cfe4ef', fogNear: 130, fogFar: 600,
    sun: '#fff6e0', sunI: 3.0, hemi: ['#d6ebfa', '#7c8a5e', 1.7], sunDir: [50, 90, -30],
    filter: 'saturate(1.12)', night: 0, tint: '#f2efe6', renov: false,
    cars: ['desyatka', 'devyatka', 'shesterka', 'gazel', 'desyatka', 'niva', 'bychok', 'marsh', 'volga2', 'devyatka', 'focus', 'kamaz', 'uaz', 'ziltent'],
    carColors: ['#b9bfc4', '#1c4f8f', '#a32222', '#e9e9e4', '#1f2326', '#4f7a56', '#c7b98e'],
    clothes: ['#d1467e', '#3c72c4', '#f0efe9', '#2d2d30', '#74a33f', '#d08030'],
    signs: ['СВЯЗЬ СОТОВАЯ', 'ИНТЕРНЕТ-КАФЕ', 'ШЕСТЁРОЧКА', 'DVD ДИСКИ', 'СУШИ-БАР', 'КОМПЬЮТЕРЫ', 'АПТЕКА 24', 'СОЛЯРИЙ', 'ФИТНЕС', 'ПИКСИ', 'НЕДВИЖИМОСТЬ', 'ПИЦЦА', 'БЫТ. ТЕХНИКА', 'ТУРФИРМА', 'ОПТИКА', 'ЦВЕТЫ'],
    posters: [['МЕЛОДИИ', 'НА ТЕЛЕФОН'], ['КРЕДИТ', 'ЗА 15 МИНУТ'], ['БЕЗЛИМИТ', 'ПОСЛЕ 23:00'], ['ТУРЦИЯ', 'ВСЁ ВКЛЮЧЕНО']]
  },
  y2010: {
    year: 2014, label: '2010-е', title: 'Город кофе с собой', fare: 70,
    sky: ['#4a93cf', '#ffe1b4'], fog: '#f0dcc0', fogNear: 130, fogFar: 600,
    sun: '#ffd59a', sunI: 3.0, hemi: ['#d2e4f4', '#8b8a62', 1.55], sunDir: [-75, 46, 45],
    filter: 'saturate(1.08) contrast(1.03)', night: 0.12, tint: '#fff8ec', renov: true,
    cars: ['granta', 'kalina', 'priora', 'gazel', 'granta', 'niva', 'taxi', 'merc', 'kalina', 'desyatka', 'hino', 'marsh', 'priora', 'bmw', 'bychok', 'solaris'],
    carColors: ['#f1f1ee', '#15181b', '#8e9498', '#9f1f25', '#7a5b3d', '#22406b', '#f2c31a'],
    clothes: ['#2f5d50', '#e0a63a', '#33363b', '#8fa6b8', '#b4483c', '#efeae0'],
    signs: ['КОФЕ С СОБОЙ', 'БАРБЕРШОП', 'ШЕСТЁРОЧКА', 'АПТЕКА', 'БУРГЕРЫ', 'СМАРТФОНЫ', 'ПИКСИ', 'ПЕКАРНЯ', 'ЙОГА', 'КОВОРКИНГ', 'ЗООМАГАЗИН', 'ДЕТСКИЙ ЦЕНТР', 'КВЕСТ', 'ВЕЛОПРОКАТ', 'СУШИ ВОК', 'ЦВЕТЫ'],
    posters: [['ФЕСТИВАЛЬ', 'ЕДЫ В ПАРКЕ'], ['КОЛЬЦЕВАЯ', 'НАКОНЕЦ-ТО ОТКРЫТА!', ['ring']], ['ЛЕКТОРИЙ', 'ВХОД СВОБОДНЫЙ'], ['ВЕЛОПАРАД', '25 МАЯ']]
  },
  y2020: {
    year: 2024, label: '2020–2025', title: 'Почти будущее', fare: 90,
    sky: ['#1b2450', '#e58a78'], fog: '#80688a', fogNear: 110, fogFar: 580,
    sun: '#ffb09a', sunI: 1.5, hemi: ['#aab4e4', '#5d5870', 2.0], sunDir: [-80, 34, -40],
    filter: 'saturate(1.12) contrast(1.05)', night: 1, tint: '#e9ecf7', renov: true,
    cars: ['vesta', 'granta', 'kalina', 'nextvan', 'vesta', 'niva', 'taxi', 'merc', 'granta', 'priora', 'gazonnext', 'crossover', 'nextvan', 'bmw', 'solaris', 'hino'],
    carColors: ['#f3f4f6', '#0f1216', '#6c7580', '#27514a', '#1d3a8a', '#f2c31a', '#b8bcc2'],
    clothes: ['#e8e6e0', '#22252b', '#3e6a5e', '#c96f4a', '#7b86a8', '#e3c35a'],
    signs: ['ДИКИЕ ЯГОДЫ', 'КОФЕЙНЯ', 'АЗОН', 'АПТЕКА', 'ДАРК КИТЧЕН', 'РОБО-КАФЕ', 'МЕДЦЕНТР', 'ШЕСТЁРОЧКА', 'ДИКИЕ ЯГОДЫ', 'АЗОН', 'ВИНО И СЫР', 'ПИКСИ', 'ПИЛАТЕС', 'КИБЕРАРЕНА', 'ПЕКАРНЯ', 'ЦВЕТЫ'],
    posters: [['ГОРОД', 'НА ЭЛЕКТРОТЯГЕ'], ['ДОСТАВКА', 'ЗА 15 МИНУТ'], ['ДВЕ НОВЫЕ', 'БАЛТИЙСКАЯ И ПРИМОРСКАЯ', ['Б', 'П']], ['ТЕПЛОХОД', 'НА ЭЛЕКТРОТЯГЕ']]
  }
};

/* Ночной рейс: та же эпоха, но тёмное небо, фонари и свет в окнах */
const NIGHT = { sky: ['#060a1a', '#1c2546'], fog: '#1a223f', fogNear: 80, fogFar: 480, sun: '#a9bcf0', sunI: .7, hemi: ['#8495c8', '#343a50', 1.25], sunDir: [-50, 70, 30], filter: 'saturate(1.04) contrast(1.05)', night: 1, dark: true };
const eraOf = (id, night) => night ? Object.assign({}, ERAS[id], NIGHT) : ERAS[id];

/* ---------- ЛИВРЕИ ----------
   lower — низ борта, pillars — пояс окон, roof — крыша, bumper — бампер.
   stripes: at — высота полосы (0 = низ борта, 1 = подоконная линия), h — толщина в метрах.
   pattern: wave | swoosh | pixels | none. deny — машины, которым ливрея запрещена. */
const LIVERIES = {
  classic_yellow: { name: 'Классический жёлтый', lower: '#e9ac1c', pillars: '#f4ead0', roof: '#f4ead0', bumper: '#d8d8d2', stripes: [{ at: .97, h: .07, color: '#c9ccc9' }] },
  cream_red:      { name: 'Бежево-красный', lower: '#a8322a', pillars: '#efe4c6', roof: '#efe4c6', bumper: '#d8d8d2', stripes: [{ at: .97, h: .07, color: '#c9ccc9' }] },
  cream_blue:     { name: 'Бело-синий', lower: '#2f5f95', pillars: '#eceade', roof: '#eceade', bumper: '#d8d8d2', stripes: [{ at: .97, h: .07, color: '#c9ccc9' }] },
  white_orange:   { name: 'Белый с оранжевой полосой', lower: '#eeece4', pillars: '#eeece4', roof: '#eeece4', bumper: '#3a3c3e', stripes: [{ at: .62, h: .34, color: '#dd6a1c' }] },
  white_blue:     { name: 'Белый с синей полосой', lower: '#eeeeea', pillars: '#eeeeea', roof: '#eeeeea', bumper: '#3a3c3e', stripes: [{ at: .62, h: .26, color: '#21559b' }, { at: .28, h: .07, color: '#21559b' }] },
  route_yellow:   { name: 'Жёлтая маршрутка', lower: '#f1b90f', pillars: '#f1b90f', roof: '#f1b90f', bumper: '#2f3133', stripes: [{ at: .5, h: .08, color: '#27292b' }] },
  forest:         { name: 'Лесхоз (хаки)', lower: '#5b6a41', pillars: '#5b6a41', roof: '#d9d5c2', bumper: '#26282a', stripes: [{ at: .7, h: .1, color: '#d9d5c2' }] },
  aurora:         { name: '«Северное сияние»', lower: '#e9efef', pillars: '#e9efef', roof: '#e9efef', bumper: '#1f7d7a', stripes: [], pattern: 'wave', accent: '#1f7d7a', accent2: '#7cc6a6' },
  white_green:    { name: 'Белый с зелёной полоской', lower: '#f0f1ec', pillars: '#f0f1ec', roof: '#f0f1ec', bumper: '#4a4d4c', stripes: [{ at: .58, h: .24, color: '#1f8a45' }], deny: ['liaz5292'] },
  ochre:          { name: 'Охра с белым', lower: '#d8842a', pillars: '#efe7d2', roof: '#efe7d2', bumper: '#cfcfc8', stripes: [{ at: .97, h: .07, color: '#c9ccc9' }] },
  ikarus_yellow:  { name: 'Жёлтый «Икарус»', lower: '#efb010', pillars: '#efb010', roof: '#e9e4d2', bumper: '#2f3133', stripes: [{ at: .12, h: .16, color: '#3b3d3e' }] },
  inter_red:      { name: 'Междугородный красный', lower: '#f1ede2', pillars: '#b5261f', roof: '#f1ede2', bumper: '#2f3133', stripes: [{ at: .84, h: .3, color: '#b5261f' }, { at: .5, h: .07, color: '#b5261f' }] },
  inter_blue:     { name: 'Междугородный синий', lower: '#f3f4f2', pillars: '#1f5a96', roof: '#f3f4f2', bumper: '#2f3133', stripes: [{ at: .84, h: .3, color: '#1f5a96' }, { at: .5, h: .07, color: '#e0862a' }] },
  tourist:        { name: '«Турист»', lower: '#c8472f', pillars: '#f3ead2', roof: '#f3ead2', bumper: '#d9d9d2', stripes: [{ at: .9, h: .08, color: '#f3ead2' }, { at: .45, h: .05, color: '#f3ead2' }] },
  ikarus_red:     { name: 'Красно-белый', lower: '#b22a24', pillars: '#eeeadd', roof: '#eeeadd', bumper: '#2f3133', stripes: [{ at: .97, h: .06, color: '#eeeadd' }] },
  white_pure:     { name: 'Заводской белый', lower: '#eef0f0', pillars: '#eef0f0', roof: '#eef0f0', bumper: '#eef0f0', stripes: [] },
  mos_a5:         { name: 'Московский транспорт', lower: '#2b86da', pillars: '#2b86da', roof: '#3a97e8', bumper: '#2b86da', stripes: [], wave: true },
  rzd_bus:        { name: 'РЖД', lower: '#dfe2e3', pillars: '#dfe2e3', roof: '#c9ced1', bumper: '#4a5055', stripes: [], pattern: 'rzd', accent: '#d8201c', accent2: '#565d62', badgeBg: '#d8201c', roofText: 'Автобус вместо поезда', locked: true },
  mos_h2:         { name: 'Синий водоробус', lower: '#4263cc', pillars: '#4263cc', roof: '#4a6cd8', bumper: '#4263cc', stripes: [] },
  mega_blue: { name: 'Белый с синим низом', lower: '#eef0f2', pillars: '#eef0f2', roof: '#eef0f2', bumper: '#213f9c', accent: '#213f9c', stripes: [{ at: .17, h: .3, color: '#213f9c' }, { at: .47, h: .05, color: '#213f9c' }] },
  mega_red: { name: 'Белый с красным низом', lower: '#eef0f2', pillars: '#eef0f2', roof: '#eef0f2', bumper: '#b3201f', accent: '#b3201f', stripes: [{ at: .17, h: .3, color: '#b3201f' }, { at: .47, h: .05, color: '#b3201f' }] },
  mega_green: { name: 'Белый с зелёным низом', lower: '#eef0f2', pillars: '#eef0f2', roof: '#eef0f2', bumper: '#1d6b45', accent: '#1d6b45', stripes: [{ at: .17, h: .3, color: '#1d6b45' }, { at: .47, h: .05, color: '#1d6b45' }] },
  cruise_white:   { name: 'Белый с чёрной линией', lower: '#eef0f0', pillars: '#eef0f0', roof: '#eef0f0', bumper: '#eef0f0', stripes: [{ at: .7, h: .045, color: '#1c1f21' }] },
  cruise_silver:  { name: 'Серебристый', lower: '#a3a8ab', pillars: '#a3a8ab', roof: '#b0b5b8', bumper: '#a3a8ab', stripes: [{ at: .7, h: .045, color: '#1c1f21' }] },
  mostrans:       { name: 'Московский транспорт', lower: '#2f9fe6', pillars: '#2f9fe6', roof: '#2f9fe6', bumper: '#2487c6', stripes: [], pattern: 'swoosh', wave: true, accent: '#1b7fc4', accent2: '#d9f0fc', text: 'московский транспорт', textColor: '#ffffff' },
  mosgortrans:    { name: 'Мострансавто', lower: '#f1f3f2', pillars: '#1a1d1f', roof: '#f1f3f2', bumper: '#50575b', stripes: [], pattern: 'mta', accent: '#f2ab33', accent2: '#50575b', text: 'МОСТРАНСАВТО', textColor: '#34393c' }, // автобусы Подмосковья
  kama_red:       { name: 'Казанский красный', lower: '#c5202c', pillars: '#c5202c', roof: '#a81924', bumper: '#2a2c2e', stripes: [{ at: .2, h: .09, color: '#f3f1ea' }] },
  kama_wave:      { name: 'Белый, камская волна', lower: '#f1f3f4', pillars: '#f1f3f4', roof: '#f1f3f4', bumper: '#1c4a8c', stripes: [], pattern: 'wave', accent: '#1c4a8c', accent2: '#5f9bd8' },
  kama_orange:    { name: 'Оранжевый газомоторный', lower: '#ee7a1a', pillars: '#f3f1ea', roof: '#f3f1ea', bumper: '#2a2c2e', stripes: [{ at: .9, h: .07, color: '#4d9a3b' }] },
  graphite:       { name: 'Графит и лайм', lower: '#3b4248', pillars: '#3b4248', roof: '#2b3035', bumper: '#23282c', stripes: [], pattern: 'pixels', accent: '#b8e02c', accent2: '#79921e' },
  pearl:          { name: 'Жемчужный', lower: '#e8ecef', pillars: '#e8ecef', roof: '#cfd6db', bumper: '#aab3b9', stripes: [], pattern: 'pixels', accent: '#ef7b3a', accent2: '#f6b48e' },
  electro_blue:   { name: 'Московский транспорт', lower: '#3fb2ee', pillars: '#3fb2ee', roof: '#3fb2ee', bumper: '#2b93cc', stripes: [], pattern: 'swoosh', wave: true, accent: '#2a94d6', accent2: '#c9efff', locked: true },
  newyear:        { name: 'Новогодняя', lower: '#1f6b4a', pillars: '#f6f3ea', roof: '#f6f3ea', bumper: '#7c1f22', stripes: [{ at: .97, h: .09, color: '#c4322b' }, { at: .2, h: .06, color: '#ffd45e' }], text: 'С НОВЫМ ГОДОМ', textColor: '#ffe9a8', locked: true, gift: true },
  ny_lights:      { name: 'Новогодняя с гирляндой', lower: '#3fb2ee', pillars: '#3fb2ee', roof: '#eef7fc', bumper: '#2b93cc', stripes: [], pattern: 'snow', accent: '#ffffff', accent2: '#e6f6ff', garland: true, ny: true },
  ny_frost:       { name: 'Новогодняя «Дед Мороз»', lower: '#b3202a', pillars: '#f7f4ec', roof: '#f7f4ec', bumper: '#7c1620', stripes: [{ at: .97, h: .07, color: '#e8c25a' }], pattern: 'snow', accent: '#ffffff', accent2: '#ffe9ea', text: 'С НОВЫМ ГОДОМ!', textColor: '#ffffff', textH: .26, ny: true },
  ny_forest:      { name: 'Новогодняя «Зимний лес»', lower: '#1d3f74', pillars: '#dfeaf3', roof: '#f4f8fb', bumper: '#142a4d', stripes: [], pattern: 'snow', trees: '#1f6b4f', accent: '#ffffff', accent2: '#ffe08a', ny: true },
  zarekoy:        { name: 'Город за рекой', lower: '#1f7f86', pillars: '#f3efe2', roof: '#f3efe2', bumper: '#22363a', stripes: [{ at: .97, h: .08, color: '#7fc24a' }], text: 'ГОРОД ЗА РЕКОЙ', textColor: '#ffffff', locked: true, gift: true },
  bort07:         { name: 'Борт 07', lower: '#e9ac1c', pillars: '#f4ead0', roof: '#f4ead0', bumper: '#d8d8d2', stripes: [{ at: .97, h: .07, color: '#c9ccc9' }], text: '07', textColor: '#a8322a', textH: .34, locked: true, gift: true },
  aero:           { name: '«Аэроэкспресс»', lower: '#e5311c', pillars: '#e5311c', roof: '#e5311c', bumper: '#d12a17', stripes: [], aero: true },
  post:           { name: 'Почтовая', lower: '#f3f4f5', pillars: '#1c4f9c', roof: '#f3f4f5', bumper: '#1c4f9c', stripes: [{ at: .3, h: .12, color: '#1c4f9c' }, { at: .12, h: .07, color: '#d3262e' }], locked: true },
  cash:           { name: 'Инкассация', lower: '#1f5a3c', pillars: '#1f5a3c', roof: '#dfe3df', bumper: '#1c2422', stripes: [{ at: .5, h: .16, color: '#f2c31a' }], locked: true },
  learn:          { name: 'Учебная', lower: '#f1efe6', pillars: '#f1efe6', roof: '#c9372b', bumper: '#3a3c3e', stripes: [{ at: .72, h: .14, color: '#c9372b' }], text: 'УЧЕБНЫЙ', textColor: '#c9372b', locked: true },
  crew:           { name: 'Аварийная служба', lower: '#e8641b', pillars: '#e8641b', roof: '#f1efe6', bumper: '#26282a', stripes: [{ at: .16, h: .16, color: '#f1efe6' }], text: 'АВАРИЙНАЯ', textColor: '#ffffff', locked: true },
  tour:           { name: 'Экскурсионная', lower: '#6b2346', pillars: '#6b2346', roof: '#f0dcae', bumper: '#3b1428', stripes: [], pattern: 'wave', accent: '#d9a441', accent2: '#f0dcae', text: 'Экскурсия по городу', textColor: '#3b1428', locked: true },
  hearse:         { name: 'Ритуальная служба', lower: '#2b2f33', pillars: '#e9e8e2', roof: '#e9e8e2', bumper: '#1f2224', stripes: [{ at: .94, h: .06, color: '#c9b98c' }], text: 'РИТУАЛ', textColor: '#e6dcc0', locked: true },
  factory:        { name: 'Заводская', lower: '#2f5d7a', pillars: '#ece9dd', roof: '#ece9dd', bumper: '#2a2c2e', stripes: [{ at: .82, h: .12, color: '#f08a1c' }], text: 'СЛУЖЕБНЫЙ', textColor: '#ffffff', locked: true },
  wedding:        { name: 'Свадебная', lower: '#f6f1ec', pillars: '#f6f1ec', roof: '#f6f1ec', bumper: '#d9c7bd', stripes: [], pattern: 'wave', accent: '#d98a9a', accent2: '#f0c9cf', text: 'Совет да любовь', textColor: '#8a3a4c', locked: true },
  police:         { name: 'Полицейская', lower: '#eef1f3', pillars: '#eef1f3', roof: '#eef1f3', bumper: '#2a2c2e', stripes: [{ at: .66, h: .3, color: '#2456a8' }], text: 'ПОЛИЦИЯ', textColor: '#ffffff', locked: true },
  convoy:         { name: 'Спецконвой', lower: '#5d6a74', pillars: '#5d6a74', roof: '#4c5760', bumper: '#1f2224', stripes: [{ at: .8, h: .14, color: '#eef1f3' }, { at: .62, h: .1, color: '#2456a8' }], text: 'ПОЛИЦИЯ · КОНВОЙ', textColor: '#ffffff', locked: true },
  mchs:           { name: 'МЧС', lower: '#f7f8f8', pillars: '#f7f8f8', roof: '#f7f8f8', bumper: '#2a2c2e', stripes: [{ at: .2, h: .28, color: '#f26a12' }], textH: .46, text: 'МЧС', textColor: '#f26a12', locked: true },
  fire:           { name: 'Пожарная охрана', lower: '#c4231d', pillars: '#c4231d', roof: '#c4231d', bumper: '#f1f1ec', stripes: [{ at: .14, h: .2, color: '#f4f4f0' }], textH: .27, text: 'ПОЖАРНАЯ ОХРАНА 01', textColor: '#ffffff', locked: true },
  med:            { name: 'Медицинская', lower: '#f4f6f6', pillars: '#f4f6f6', roof: '#f4f6f6', bumper: '#3a4a4e', stripes: [{ at: .7, h: .2, color: '#c9302c' }], text: 'МЕДОСМОТР', textColor: '#c9302c', locked: true },
  school:         { name: 'Школьная', lower: '#f6bd0a', pillars: '#f6bd0a', roof: '#f6bd0a', bumper: '#2b2d2f', stripes: [{ at: .45, h: .07, color: '#27292b' }], locked: true }
};

/* ---------- АВТОБУСЫ ----------
   Геометрия в метрах. Ноль по z — задняя ось, вперёд — плюс.
   wb — база, fo — передний свес, len — длина, y* — высоты.                     */
const D = 0.9;
const paz3205 = {
  w: 2.5, len: 7.0, wb: 3.6, fo: 1.2, skirt: .48, floor: .86, belt: 1.56, winTop: 2.3, top: 2.58, crown: .34, wheel: .47,
  front: { prof: [[.48, .1], [.8, 0], [1.45, .03], [2.4, .24], [2.58, .3]], R: .26, bow: .06, dome: .16, glass: [1.5, 2.36], gw: 1.12, split: true },
  rear: { prof: [[.48, .08], [.8, 0], [1.5, .02], [2.58, .16]], R: .24, bow: .04, dome: .14, glass: [1.58, 2.28], gw: .82 },
  win: { w: 1.02, gap: .13, r: .09, style: 'old', drop: .2 }, door: 'fold', doors: [{ z: 2.46, w: .86 }],
  face: 'paz3205', tail: 'old', mirrors: 'old', roof: [{ t: 'hatch', z: .4 }, { t: 'hatch', z: 2.4 }], seat: '2+1', board: [2.4, 2.56]
};
const ext = (a, b) => Object.assign({}, a, b);

const BUSES = {
  /* === ПАЗики === */
  paz672: {
    name: 'ПАЗ-672', tab: 'paz', era: 'ussr', price: 0, years: '1967–1989', cap: 37, vmax: 80, acc: 1.75, fuel: { tank: 105, use: 20.5 }, engine: 'v8',
    note: 'Круглый жёлтый трудяга. С него начинается ваша карьера.', liveries: ['classic_yellow', 'cream_red', 'cream_blue', 'bort07', 'newyear'],
    g: { w: 2.44, len: 7.15, wb: 3.6, fo: 1.2, skirt: .5, floor: .88, belt: 1.5, winTop: 2.16, top: 2.36, crown: .58, wheel: .47,
      front: { prof: [[.5, .16], [.85, .02], [1.2, 0], [1.5, .06], [2.2, .32], [2.36, .42]], R: .52, bow: .12, dome: .42, glass: [1.5, 2.12], gw: 1.0, split: true },
      rear: { prof: [[.5, .2], [.9, .02], [1.4, 0], [2.0, .16], [2.36, .36]], R: .55, bow: .1, dome: .46, glass: [1.52, 2.04], gw: .7, split: true },
      win: { w: .84, gap: .12, r: .14, style: 'old' }, door: 'fold', doors: [{ z: 2.46, w: .84 }, { z: -.98, w: .66 }],
      face: 'paz672', tail: 'round', mirrors: 'old', roof: [{ t: 'hatch', z: .3 }, { t: 'hatch', z: 2.2 }, { t: 'skylights' }], seat: '2+1', board: [2.2, 2.36] }
  },
  paz3205: {
    name: 'ПАЗ-3205', tab: 'paz', era: 'n90', price: 4000, years: '1989–н. в.', cap: 42, vmax: 85, acc: 1.85, fuel: { tank: 105, use: 23 }, engine: 'v8',
    note: 'Тот самый ПАЗик. Чёрная решётка, круглые фары, одна дверь.', liveries: ['white_orange', 'white_blue', 'route_yellow'], g: ext(paz3205, {})
  },
  paz32051: {
    name: 'ПАЗ-32051', tab: 'paz', era: 'n90', price: 7000, years: '1991–1995', cap: 45, vmax: 85, acc: 1.85, fuel: { tank: 105, use: 23.5 }, engine: 'v8',
    note: 'Городская версия 3205 с двумя дверями: посадка вдвое быстрее.', liveries: ['white_blue', 'white_orange', 'route_yellow'],
    g: ext(paz3205, { doors: [{ z: 2.46, w: .86 }, { z: -1.2, w: .78 }], variant: 'city' })
  },
  paz32053: {
    name: 'ПАЗ-32053', tab: 'paz', era: 'n90', price: 11000, years: '2000-е, рестайлинг', cap: 43, vmax: 90, acc: 2.05, fuel: { tank: 105, use: 22 }, engine: 'v8',
    note: 'Обновлённая маска в цвет кузова, противотуманки, живее мотор.', liveries: ['white_orange', 'white_blue', 'route_yellow', 'mostrans'],
    g: ext(paz3205, { variant: 'restyle', roof: [{ t: 'hatch', z: .4 }, { t: 'vent', z: 2.6 }] })
  },
  paz3206: {
    name: 'ПАЗ-3206 4×4', tab: 'paz', era: 'n90', price: 16000, years: '1995–н. в.', cap: 38, vmax: 80, acc: 2.1, fuel: { tank: 105, use: 26 }, engine: 'v8', awd: true,
    note: 'Полный привод и высокий клиренс: на бордюрах почти не теряет скорость.', liveries: ['forest', 'white_orange', 'white_blue'],
    g: ext(paz3205, { lift: .22, wheel: .54, variant: 'awd', tread: true })
  },
  paz4230: {
    name: 'ПАЗ-4230 «Аврора»', tab: 'paz', era: 'y2000', price: 24000, years: '2001–2003', cap: 52, vmax: 95, acc: 1.95, fuel: { tank: 140, use: 21 }, engine: 'diesel',
    note: 'Переходная модель: большое лобовое, овальные фары, дизель.', liveries: ['aurora', 'white_blue', 'route_yellow', 'zarekoy'],
    g: { w: 2.5, len: 8.0, wb: 3.9, fo: 2.0, skirt: .42, floor: .78, belt: 1.48, winTop: 2.36, top: 2.62, crown: .36, wheel: .47,
      front: { prof: [[.42, .1], [.75, 0], [1.2, .02], [2.3, .22], [2.62, .34]], R: .3, bow: .1, dome: .22, glass: [1.32, 2.38], gw: 1.15 },
      rear: { prof: [[.42, .1], [.8, 0], [1.6, .03], [2.62, .24]], R: .32, bow: .06, dome: .2, glass: [1.6, 2.32], gw: .9 },
      win: { w: 1.3, gap: .12, r: .12, style: 'old' }, door: 'planet', doors: [{ z: 4.8, w: .74 }, { z: 1.9, w: 1.1 }],
      face: 'aurora', tail: 'vert', mirrors: 'ear', roof: [{ t: 'hatch', z: 1 }, { t: 'hatch', z: 3.4 }], seat: '2+1', board: [2.42, 2.6] }
  },
  paz4234: {
    name: 'ПАЗ-4234', tab: 'paz', era: 'y2000', price: 32000, years: '2003–н. в.', cap: 50, vmax: 95, acc: 1.9, fuel: { tank: 105, use: 20 }, engine: 'diesel',
    note: 'Удлинённый ПАЗик: лишнее окно, две двери и дизель.', liveries: ['white_orange', 'route_yellow', 'white_blue', 'mostrans'],
    g: ext(paz3205, { len: 8.17, wb: 4.35, doors: [{ z: 3.2, w: .88 }, { z: -1.35, w: .8 }], variant: 'long', roof: [{ t: 'hatch', z: .2 }, { t: 'hatch', z: 3 }, { t: 'vent', z: 1.6 }] })
  },
  paz3204: {
    name: 'ПАЗ-3204 / 320402', tab: 'paz', era: 'y2010', price: 42000, years: '2007–н. в.', cap: 53, vmax: 95, acc: 2.05, fuel: { tank: 105, use: 19 }, engine: 'diesel',
    note: 'Новый кузов: дверь перед колесом, ниже пол, сдвоенные фары.', liveries: ['mostrans', 'route_yellow', 'white_green', 'white_orange'],
    g: { w: 2.47, len: 7.6, wb: 3.8, fo: 2.0, skirt: .36, floor: .62, belt: 1.38, winTop: 2.32, top: 2.6, crown: .28, wheel: .44,
      front: { prof: [[.36, .1], [.65, 0], [1.15, .02], [2.35, .22], [2.6, .32]], R: .28, bow: .12, dome: .16, glass: [1.2, 2.42], gw: 1.16 },
      rear: { prof: [[.36, .08], [.7, 0], [1.5, .02], [2.6, .12]], R: .22, bow: .05, dome: .12, glass: [1.55, 2.3], gw: .92 },
      win: { w: 1.3, gap: .1, r: .08, style: 'ribbon' }, door: 'planet', doors: [{ z: 4.74, w: .8 }, { z: 1.5, w: 1.1 }],
      face: 'paz3204', tail: 'vert', mirrors: 'ear', roof: [{ t: 'hatch', z: .6 }, { t: 'hatch', z: 3.2 }], seat: '2+1', board: [2.4, 2.58] }
  },
  paz320412: {
    name: 'ПАЗ-4234 / 320412', tab: 'paz', era: 'y2010', price: 55000, years: '2010–н. в.', cap: 62, vmax: 95, acc: 1.95, fuel: { tank: 140, use: 21 }, engine: 'diesel',
    note: 'Самый длинный из «круглоглазых»: широкая средняя дверь и кондиционер.', liveries: ['mostrans', 'white_blue', 'route_yellow', 'white_green'],
    g: { w: 2.47, len: 8.8, wb: 4.9, fo: 2.0, skirt: .36, floor: .62, belt: 1.38, winTop: 2.32, top: 2.6, crown: .28, wheel: .44,
      front: { prof: [[.36, .1], [.65, 0], [1.15, .02], [2.35, .22], [2.6, .32]], R: .28, bow: .12, dome: .16, glass: [1.2, 2.42], gw: 1.16 },
      rear: { prof: [[.36, .08], [.7, 0], [1.5, .02], [2.6, .12]], R: .22, bow: .05, dome: .12, glass: [1.55, 2.3], gw: .92 },
      win: { w: 1.4, gap: .1, r: .08, style: 'ribbon' }, door: 'planet', doors: [{ z: 5.84, w: .8 }, { z: 2.3, w: 1.25 }],
      face: 'paz3204', variant: 'long', tail: 'vert', mirrors: 'ear', roof: [{ t: 'ac', z: 3.2, len: 1.7, w: 1.6, h: .2 }, { t: 'hatch', z: .4 }], seat: '2+1', board: [2.4, 2.58] }
  },
  vector: {
    name: 'ПАЗ Вектор', tab: 'paz', era: 'y2010', price: 72000, years: '2015–н. в.', cap: 64, vmax: 100, acc: 2.25, fuel: { tank: 120, use: 18.5 }, engine: 'diesel',
    note: 'Чёрная панель под панорамным стеклом, косые фары, решётка с хромом и зеркала-рога.', liveries: ['white_pure', 'pearl', 'mostrans', 'white_blue', 'route_yellow', 'zarekoy', 'mosgortrans'],
    g: { w: 2.45, len: 8.6, wb: 4.6, fo: 2.05, skirt: .34, floor: .56, belt: 1.3, winTop: 2.34, top: 2.62, crown: .24, wheel: .44,
      front: { prof: [[.34, .1], [.6, 0], [1.1, .07], [2.35, .44], [2.62, .56]], R: .32, bow: .18, dome: .2, glass: [1.32, 2.46], gw: 1.08 },
      rear: { prof: [[.34, .08], [.7, 0], [1.5, .02], [2.62, .1]], R: .2, bow: .05, dome: .1, glass: [1.5, 2.34], gw: .95 },
      win: { w: 1.5, gap: .09, r: .06, style: 'ribbon' }, door: 'planet', doors: [{ z: 5.39, w: .68 }, { z: 2.1, w: 1.2 }],
      face: 'vector', tail: 'vert', mirrors: 'ear', roof: [{ t: 'ac', z: 1.4, len: 2.2, w: 1.7, h: .22 }, { t: 'hatch', z: 4 }], seat: '2+1', board: [2.4, 2.58] }
  },
  citymax: {
    name: 'ПАЗ Citymax 9', tab: 'paz', era: 'y2020', price: 100000, years: '2021–н. в.', cap: 74, vmax: 100, acc: 2.5, fuel: { tank: 150, use: 20 }, engine: 'diesel',
    note: 'Низкий пол, светодиодная полоса от борта до борта, огромное остекление.', liveries: ['graphite', 'pearl', 'mostrans', 'newyear'],
    g: { w: 2.5, len: 9.5, wb: 4.7, fo: 2.5, skirt: .28, floor: .38, belt: 1.08, winTop: 2.44, top: 2.72, crown: .16, wheel: .46,
      front: { prof: [[.28, .12], [.5, 0], [1.0, .02], [2.5, .2], [2.72, .28]], R: .26, bow: .14, dome: .1, glass: [1.02, 2.5], gw: 1.2 },
      rear: { prof: [[.28, .06], [.6, 0], [2.72, .08]], R: .18, bow: .04, dome: .08, glass: [1.5, 2.42], gw: 1.0 },
      win: { w: 1.75, gap: .07, r: .04, style: 'ribbon' }, door: 'planet', doors: [{ z: 6.05, w: 1.08 }, { z: 2.3, w: 1.3 }],
      face: 'citymax', tail: 'led', mirrors: 'ear', roof: [{ t: 'fairing', z0: -1.9, z1: 5.6, w: 2.0, h: .2 }], seat: '2+1', board: [2.5, 2.7], led: '#ffffff' }
  },

  /* === ЛиАЗ и Икарусы === */
  liaz677: {
    name: 'ЛиАЗ-677', tab: 'liaz', era: 'ussr', price: 8000, years: '1967–1996', cap: 110, vmax: 70, acc: 1.4, fuel: { tank: 250, use: 45 }, engine: 'v8',
    note: 'Позвякивает, пахнет бензином, берёт всех. Огромные арки и мягкий ход.', liveries: ['ochre', 'cream_red', 'cream_blue'],
    g: { w: 2.5, len: 10.45, wb: 5.15, fo: 2.3, skirt: .42, floor: .72, belt: 1.45, winTop: 2.24, top: 2.5, crown: .5, wheel: .52,
      front: { prof: [[.42, .14], [.8, 0], [1.4, .03], [2.2, .22], [2.5, .36]], R: .42, bow: .08, dome: .36, glass: [1.38, 2.2], gw: 1.1, split: true },
      rear: { prof: [[.42, .16], [.9, 0], [1.5, .03], [2.5, .3]], R: .42, bow: .08, dome: .36, glass: [1.5, 2.14], gw: .8, split: true },
      win: { w: 1.12, gap: .13, r: .12, style: 'old' }, door: 'fold', doors: [{ z: 6.18, w: .94 }, { z: -1.5, w: 1.2 }],
      face: 'liaz677', tail: 'round', mirrors: 'old', roof: [{ t: 'hatch', z: .5 }, { t: 'hatch', z: 2.6 }, { t: 'hatch', z: 4.6 }], seat: '2+1', board: [2.24, 2.48] }
  },
  ikarus260: {
    name: 'Ikarus 260', tab: 'liaz', era: 'n90', price: 14000, years: '1972–2002', cap: 102, vmax: 75, acc: 1.65, fuel: { tank: 250, use: 34 }, engine: 'diesel',
    note: 'Венгерский гость: рубленый кузов, три двери и рык дизеля под полом.', liveries: ['ikarus_yellow', 'ikarus_red', 'white_blue'],
    g: { w: 2.5, len: 11, wb: 5.4, fo: 2.5, skirt: .42, floor: .86, belt: 1.52, winTop: 2.42, top: 2.74, crown: .26, wheel: .5,
      front: { prof: [[.42, .05], [.7, 0], [1.4, 0], [2.74, .06]], R: .18, bow: .03, dome: .14, glass: [1.34, 2.34], gw: 1.12, split: true },
      rear: { prof: [[.42, .05], [.7, 0], [2.74, .05]], R: .16, bow: .02, dome: .12, glass: [1.56, 2.36], gw: .95 },
      win: { w: 1.36, gap: .1, r: .07, style: 'old' }, door: 'fold', doors: [{ z: 6.76, w: 1.28 }, { z: 2.6, w: 1.28 }, { z: -1.62, w: 1.28 }],
      face: 'ikarus', tail: 'old', mirrors: 'old', roof: [{ t: 'hatch', z: .5 }, { t: 'hatch', z: 4.6 }], seat: '2+1', board: [2.42, 2.7] }
  },
  ikarus280: {
    name: 'Ikarus 280 «гармошка»', tab: 'liaz', era: 'n90', price: 26000, years: '1973–2002', cap: 160, vmax: 70, acc: 1.35, fuel: { tank: 250, use: 42 }, engine: 'diesel',
    note: 'Две секции и шарнир с мехами. В поворот заходите пошире!', liveries: ['ikarus_yellow', 'ikarus_red', 'white_blue'],
    g: { w: 2.5, len: 9.8, wb: 5.4, fo: 2.5, skirt: .42, floor: .86, belt: 1.52, winTop: 2.42, top: 2.74, crown: .26, wheel: .5,
      front: { prof: [[.42, .05], [.7, 0], [1.4, 0], [2.74, .06]], R: .18, bow: .03, dome: .14, glass: [1.34, 2.34], gw: 1.12, split: true },
      rear: { prof: [[.42, .05], [.7, 0], [2.74, .05]], R: .16, bow: .02, dome: .12, glass: [1.56, 2.36], gw: .95 },
      win: { w: 1.36, gap: .1, r: .07, style: 'old' }, door: 'fold', doors: [{ z: 6.76, w: 1.28 }, { z: 2.6, w: 1.28 }],
      face: 'ikarus', tail: 'old', mirrors: 'old', roof: [{ t: 'hatch', z: .5 }, { t: 'hatch', z: 4.6 }], seat: '2+1', board: [2.42, 2.7],
      trailer: { gap: 1.1, len: 5.75, axle: -3.55, doors: [{ z: -1.75, w: 1.24 }, { z: -5.0, w: 1.15 }] } }
  },
  liaz5256: {
    name: 'ЛиАЗ-5256', tab: 'liaz', era: 'y2000', price: 36000, years: '1991–2017', cap: 110, vmax: 85, acc: 1.75, fuel: { tank: 250, use: 33 }, engine: 'diesel',
    note: 'Рабочая лошадь двухтысячных. Прямоугольные фары в чёрной полосе.', liveries: ['white_green', 'white_blue', 'mosgortrans', 'route_yellow'],
    g: { w: 2.5, len: 11.4, wb: 5.84, fo: 2.6, skirt: .38, floor: .74, belt: 1.42, winTop: 2.38, top: 2.7, crown: .28, wheel: .5,
      front: { prof: [[.38, .08], [.7, 0], [1.3, .02], [2.7, .2]], R: .22, bow: .06, dome: .16, glass: [1.28, 2.36], gw: 1.14, split: true },
      rear: { prof: [[.38, .06], [.7, 0], [2.7, .1]], R: .2, bow: .04, dome: .14, glass: [1.6, 2.34], gw: .95 },
      win: { w: 1.4, gap: .1, r: .08, style: 'old' }, door: 'planet', doors: [{ z: 7.24, w: 1.18 }, { z: 2.9, w: 1.28 }, { z: -1.55, w: 1.28 }],
      face: 'liaz5256', tail: 'old', mirrors: 'old', roof: [{ t: 'hatch', z: .3 }, { t: 'hatch', z: 3 }, { t: 'hatch', z: 5.6 }], seat: '2+1', board: [2.4, 2.66] }
  },
  liaz5292: {
    name: 'ЛиАЗ-5292', tab: 'liaz', era: 'y2010', price: 82000, years: '2003–н. в.', cap: 114, vmax: 90, acc: 2.0, fuel: { tank: 260, use: 36 }, engine: 'diesel',
    note: 'Низкий пол по всей длине, гладкий обтекатель крыши, чёрная U-маска.', liveries: ['mosgortrans', 'mostrans', 'aero'], showDenied: ['white_green'],
    g: { w: 2.5, len: 12, wb: 5.96, fo: 2.8, skirt: .28, floor: .38, belt: 1.12, winTop: 2.42, top: 2.72, crown: .18, wheel: .48,
      front: { prof: [[.28, .12], [.55, 0], [1.05, .03], [2.45, .26], [2.72, .4]], R: .32, bow: .16, dome: .1, glass: [1.06, 2.46], gw: 1.18 },
      rear: { prof: [[.28, .06], [.6, 0], [2.72, .1]], R: .2, bow: .05, dome: .08, glass: [1.7, 2.4], gw: .95 },
      win: { w: 1.7, gap: .08, r: .05, style: 'ribbon' }, door: 'planet', doors: [{ z: 7.28, w: 1.2 }, { z: 2.95, w: 1.3 }, { z: -1.55, w: 1.28 }],
      face: 'liaz5292', tail: 'vert', mirrors: 'ear', roof: [{ t: 'fairing', z0: -2.7, z1: 7.4, w: 2.2, h: .24 }], seat: '2+1', board: [2.46, 2.68] }
  },

  /* === КАМАЗ === */
  kamaz5299: {
    name: 'КАМАЗ-5299', tab: 'kamaz', era: 'y2010', price: 76000, years: '2003–н. в.', cap: 108, vmax: 90, acc: 2.0, fuel: { tank: 270, use: 35 }, engine: 'diesel',
    note: 'Хромированная решётка в четыре бруса, трапеции фар и горб газовых баллонов.', liveries: ['kama_red', 'kama_wave', 'kama_orange'],
    g: { w: 2.5, len: 11.9, wb: 5.84, fo: 2.7, skirt: .32, floor: .56, belt: 1.34, winTop: 2.36, top: 2.7, crown: .22, wheel: .5,
      front: { prof: [[.32, 0], [.62, 0], [1.4, .04], [2.7, .12]], R: .2, bow: .05, dome: .12, glass: [1.42, 2.34], gw: 1.12, split: true },
      rear: { prof: [[.32, .03], [.7, 0], [2.7, .06]], R: .16, bow: .03, dome: .1, glass: [1.66, 2.34], gw: .9 },
      win: { w: 1.32, gap: .14, r: .1, style: 'old' }, door: 'planet', doors: [{ z: 7.16, w: 1.2 }, { z: 2.85, w: 1.28 }, { z: -1.6, w: 1.28 }],
      face: 'kamaz5299', tail: 'old', mirrors: 'truck', roof: [{ t: 'cng', z: 5.2 }, { t: 'ac', z: 1.2, len: 1.6, w: 1.5, h: .24 }, { t: 'hatch', z: -1.2 }], seat: '2+1', board: [2.38, 2.66] }
  },

  /* === Электробусы: стоят во вкладке КАМАЗа === */
  kamaz6282: {
    name: 'КАМАЗ-6282', tab: 'kamaz', era: 'y2020', price: 120000, years: '2018–н. в.', cap: 85, vmax: 80, acc: 2.7, battery: { kwh: 80, use: 120 }, engine: 'electric', electric: true,
    note: 'Тихий и резвый, с завода голубой. Заряжается на зелёных станциях.', liveries: ['electro_blue', 'kama_wave', 'kama_red'], badge: 'Это электробус',
    g: { w: 2.5, len: 12.4, wb: 6.1, fo: 2.85, skirt: .28, floor: .38, belt: 1.14, winTop: 2.42, top: 2.72, crown: .16, wheel: .48,
      front: { prof: [[.28, .1], [.5, 0], [1.05, 0], [2.5, .3], [2.72, .4]], R: .36, bow: .12, dome: .08, glass: [1.16, 2.5], gw: 1.17 },
      rear: { prof: [[.28, .05], [.6, 0], [2.72, .06]], R: .22, bow: .04, dome: .06, glass: [1.8, 2.4], gw: .9 },
      win: { w: 1.7, gap: .08, r: .05, style: 'ribbon' }, door: ['planet', 'slide', 'slide'], doors: [{ z: 7.5, w: 1.2 }, { z: 3.0, w: 1.3 }, { z: -1.6, w: 1.28 }],
      face: 'kamaz6282', tail: 'led', mirrors: 'ear', roof: [{ t: 'battery', z0: -2.9, z1: 4.6 }, { t: 'panto', z: 6.1 }], seat: '2+1', board: [2.5, 2.7], led: '#bff0ff' }
  },

  /* === Спецмашины миссий === */
  pazpost: {
    name: 'Почтовый ПАЗик', tab: 'missions', mission: 'post', era: 'y2000', price: 0, years: 'спецверсия 32053', cap: 0, vmax: 90, acc: 2.0, fuel: { tank: 105, use: 22 }, engine: 'v8',
    note: 'Одна передняя дверь, дальше — огромный пустой грузовой кузов.', liveries: ['post'], liveryLocked: true, cargo: true,
    g: ext(paz3205, { len: 7.6, wb: 4.1, doors: [{ z: 2.95, w: .86 }], variant: 'restyle', cargo: true, roof: [{ t: 'vent', z: 1 }] })
  },
  pazschool: {
    name: 'Школьный ПАЗик', tab: 'missions', mission: 'school', era: 'y2000', price: 0, years: 'ПАЗ-32053-70', cap: 22, vmax: 60, acc: 1.8, fuel: { tank: 105, use: 22 }, engine: 'v8',
    note: 'Жёлтый, с ремнями на каждом кресле и надписью «ДЕТИ». Не быстрее 60 км/ч.', liveries: ['school'], liveryLocked: true, school: true,
    g: ext(paz3205, { variant: 'restyle', school: true, belts: true, roof: [{ t: 'beacon', z: 4.1 }, { t: 'hatch', z: .6 }] })
  }
};
{ // учебная машина стоит в списке миссий первой, дежурные и экскурсионные — последними
  const { pazpost, pazschool } = BUSES; delete BUSES.pazpost; delete BUSES.pazschool;
  BUSES.pazlearn = ext(BUSES.paz672, { name: 'Учебный ПАЗик', tab: 'missions', mission: 'learn', price: 0, years: 'ПАЗ-672 автошколы', liveries: ['learn'], liveryLocked: true, board: 'Учебный' });
  BUSES.paz07 = ext(BUSES.paz672, { name: 'Борт 07', tab: 'story', mission: 'story1', price: 0, years: 'Сюжет, глава 1: 1984 год', liveries: ['bort07'], liveryLocked: true, board: 'Кольцевой' });
  BUSES.paz07b = ext(BUSES.paz672, { name: 'Борт 07, ночная смена', tab: 'story', mission: 'story2', city: 'n90', price: 0, years: 'Сюжет, глава 2: 1995 год', liveries: ['bort07'], liveryLocked: true, board: 'Служебный' });
  BUSES.paz07c = ext(pazschool, { name: 'Школьный ПАЗик', tab: 'story', mission: 'story3', price: 0, years: 'Сюжет, глава 3: 2004 год', liveries: ['school'], liveryLocked: true, board: 'Дети' });
  BUSES.paz07d = ext(BUSES.paz320412, { name: 'Свадебный ПАЗик', tab: 'story', mission: 'story4', price: 0, years: 'Сюжет, глава 4: 2014 год', liveries: ['wedding'], liveryLocked: true, board: 'Свадьба' });
  BUSES.paz07e = ext(BUSES.paz3206, { name: 'Техпомощь 4×4', tab: 'story', mission: 'story5', city: 'y2020', price: 0, years: 'Сюжет, глава 5: 2024 год', liveries: ['crew'], liveryLocked: true, board: 'Техпомощь' });
  BUSES.paz07f = ext(BUSES.paz672, { name: 'Борт 07', tab: 'story', mission: 'story6', city: 'y2020', price: 0, years: 'Сюжет, глава 6: 2024 год', liveries: ['bort07'], liveryLocked: true, board: 'Кольцевой' });
  BUSES.paz07g = ext(BUSES.citymax, { name: 'ПАЗ Citymax 9, эпилог', tab: 'story', mission: 'story7', price: 0, years: 'Сюжет, глава 7: 2025 год', liveries: ['white_pure'], liveryLocked: true, board: 'Кольцевой' });
  Object.assign(BUSES, { pazpost, pazschool });
  BUSES.pazcash = ext(BUSES.paz3205, { name: 'Инкассаторский ПАЗик', tab: 'missions', mission: 'cash', cargo: true, vest: true, price: 0, years: 'ПАЗ-3205, бронированный', cap: 0, note: 'Бронированный кузов без окон, бойницы, маячок на крыше и сейф вместо кресел.', liveries: ['cash'], liveryLocked: true, board: 'Инкассация', g: ext(paz3205, { cargo: true, cash: true, roof: [{ t: 'beacon', z: 3.6 }, { t: 'hatch', z: .6 }] }) });
  BUSES.pazcrew = ext(BUSES.paz3206, { name: 'Аварийный ПАЗик 4×4', tab: 'missions', mission: 'crew', vest: true, price: 0, years: 'спецверсия 3206', cap: 12, liveries: ['crew'], liveryLocked: true, board: 'Аварийная', g: ext(BUSES.paz3206.g, { roof: [{ t: 'beacon', z: 4.1 }, { t: 'hatch', z: .6 }] }) });
  BUSES.pazwork = ext(BUSES.paz4234, { name: 'Заводской ПАЗик', tab: 'missions', mission: 'work', vest: true, price: 0, years: 'спецверсия 4234', cap: 40, liveries: ['factory'], liveryLocked: true, board: 'Завод' });
  BUSES.pazritual = ext(BUSES.paz3205, { name: 'Ритуальный ПАЗик', tab: 'missions', mission: 'funeral', price: 0, years: 'ПАЗ-3205, модификация', cap: 16, liveries: ['hearse'], liveryLocked: true, board: 'Ритуал', g: ext(paz3205, { hearse: true, roof: [{ t: 'hatch', z: 1 }] }) });
  BUSES.pazwed = ext(BUSES.paz320412, { name: 'Свадебный ПАЗик', tab: 'missions', mission: 'wedding', price: 0, years: 'заказной 320412', cap: 30, liveries: ['wedding'], liveryLocked: true, board: 'Свадьба' });
  BUSES.pazmed = ext(BUSES.paz32053, { name: 'ПАЗик-медпункт', tab: 'missions', mission: 'med', price: 0, years: 'спецверсия 32053', cap: 12, liveries: ['med'], liveryLocked: true, board: 'Медосмотр' });
  { // второй и третий сюжеты
    const st = (id, from, k, year, city, liv, o) => { BUSES[id] = ext(from, Object.assign({ tab: 'story', mission: 'story' + k, city, price: 0, years: `Сюжет, глава ${k % 10}: ${year} год`, liveries: [liv || from.liveries[0]], liveryLocked: true }, o)); };
    st('s2a', BUSES.paz4230, 21, 2004, 'y2000', '', { name: '«Аврора», маршрут 30', board: 'Светлогорск' }); st('s2b', BUSES.paz4234, 22, 2005, 'y2000', '', { name: 'Автобус метростроя', board: 'Служебный' }); st('s2c', BUSES.paz3206, 23, 2006, 'y2000', '', { name: 'ПАЗ 4×4, метель', board: 'Служебный' });
    st('s2d', BUSES.paz320412, 24, 2014, 'y2010', '', { name: 'Первый поезд', board: 'Светлогорск' }); st('s2e', BUSES.kamaz6282, 25, 2024, 'y2020', '', { name: 'Электробус, ночь без света', board: 'Вокзал' }); st('s2f', BUSES.vector, 26, 2024, 'y2020', 'zarekoy', { name: 'Вектор, маршрут 30', board: 'Светлогорск' });
    st('s3a', BUSES.citymax, 31, 2025, 'y2020', 'white_pure', { name: 'Citymax и варежка', board: 'Кольцевой' }); st('s3b', BUSES.paz672, 32, 2025, 'y2020', 'bort07', { name: 'Борт 07, старая карта', board: 'Кольцевой' }); st('s3c', BUSES.ikarus280, 33, 2025, 'y2020', '', { name: '«Икарус» с секретом', board: 'Служебный' });
    st('s3d', BUSES.pazmed, 34, 2025, 'y2020', 'med', { name: 'Медпункт на колёсах', board: 'Медосмотр' }); st('s3e', pazschool, 35, 2025, 'y2020', 'school', { name: 'Второй класс', board: 'Дети' }); st('s3f', BUSES.paz3206, 36, 2025, 'y2020', 'crew', { name: 'Ночная вылазка', board: 'Техпомощь' }); st('s3g', BUSES.paz672, 37, 2025, 'y2020', 'bort07', { name: 'Борт 07, парад', board: 'Парад' });
  }
  const cage = ext(BUSES.paz32053.g, { bars: true, roof: [{ t: 'beacon', z: 4.1 }, { t: 'hatch', z: .6 }] });
  BUSES.pazpolice = ext(BUSES.paz32053, { name: 'Автозак', tab: 'missions', mission: 'police', era: 'y2010', price: 0, years: 'спецверсия 32053', cap: 16, liveries: ['police'], liveryLocked: true, signal: true, board: 'Полиция', g: cage });
  BUSES.pazconvoy = ext(BUSES.paz32053, { name: 'Автозак спецконвоя', tab: 'missions', mission: 'convoy', era: 'y2010', price: 0, years: 'спецверсия 32053', cap: 8, liveries: ['convoy'], liveryLocked: true, signal: true, board: 'Конвой', g: cage });
  BUSES.pazmchs = ext(BUSES.paz3206, { name: 'ПАЗик МЧС', tab: 'missions', mission: 'gas', era: 'y2010', vest: true, price: 0, years: 'спецверсия 3206, 4×4', cap: 12, vmax: 95, liveries: ['mchs'], liveryLocked: true, signal: true, board: 'МЧС', note: 'Спасатели, полный привод, маячки и сирена.', g: ext(BUSES.paz3206.g, { roof: [{ t: 'beacon', z: 4.1 }, { t: 'hatch', z: .6 }] }) });
  BUSES.pazfire = ext(BUSES.paz3205, { name: 'Пожарный ПАЗик', tab: 'missions', mission: 'fire', era: 'n90', price: 0, years: 'спецверсия 3205', cap: 12, vmax: 90, liveries: ['fire'], liveryLocked: true, signal: true, wear: ['#c4141c'], board: 'Пожарная', note: 'Возит пожарный расчёт. Маячки и сирена, как положено.', g: ext(paz3205, { roof: [{ t: 'beacon', z: 4.1 }, { t: 'hatch', z: .6 }] }) });
  BUSES.paztour = ext(BUSES.vector, { name: 'Экскурсионный ПАЗик', tab: 'missions', mission: 'tour', price: 0, years: 'спецверсия Вектора', cap: 32, liveries: ['tour'], liveryLocked: true, board: 'Экскурсия' });
}
{ // модификации ЛиАЗа и КАМАЗа собраны из базовых кузовов; порядок в списке — по годам
  const B = BUSES, base = Object.assign({}, B), put = (id, from, o, g) => { base[id] = ext(B[from], Object.assign(o, { g: ext(B[from].g, g) })); };
  base.liaz158 = { name: 'ЛиАЗ-158', tab: 'liaz', era: 'ussr', price: 6000, years: '1959–1970', cap: 60, vmax: 65, acc: 1.3, fuel: { tank: 150, use: 38 }, engine: 'v8',
    note: 'Старичок с круглыми боками и мотором рядом с водителем. К 80-м их почти списали.', liveries: ['cream_red', 'cream_blue', 'ochre'],
    g: { w: 2.5, len: 9.03, wb: 4.86, fo: 1.75, skirt: .46, floor: .84, belt: 1.5, winTop: 2.2, top: 2.44, crown: .46, wheel: .5,
      front: { prof: [[.46, .16], [.85, 0], [1.45, .04], [2.2, .26], [2.44, .42]], R: .5, bow: .1, dome: .42, glass: [1.46, 2.12], gw: 1.02, split: true },
      rear: { prof: [[.46, .2], [.9, 0], [1.5, .04], [2.44, .38]], R: .5, bow: .1, dome: .42, glass: [1.54, 2.08], gw: .7, split: true },
      win: { w: .98, gap: .16, r: .14, style: 'old', drop: .16 }, door: 'fold', doors: [{ z: 3.7, w: .92 }, { z: -1.05, w: .8 }],
      face: 'liaz158', tail: 'round', mirrors: 'old', roof: [{ t: 'hatch', z: .4 }, { t: 'hatch', z: 2.6 }], seat: '2+1', board: [2.2, 2.42] } };
  put('liaz6212', 'liaz5256', { name: 'ЛиАЗ-6212 «гармошка»', price: 48000, years: '2002–2014', cap: 178, vmax: 80, acc: 1.5, fuel: { tank: 300, use: 45 }, note: 'Сочленённый брат 5256: четыре двери и 17 метров длины. В час пик увозит всех.' },
    { len: 10.3, doors: [{ z: 7.24, w: 1.18 }, { z: 2.9, w: 1.28 }], roof: [{ t: 'hatch', z: .3 }, { t: 'hatch', z: 3 }, { t: 'hatch', z: 5.6 }], trailer: { gap: 1.1, len: 6.25, axle: -3.55, doors: [{ z: -1.75, w: 1.24 }, { z: -5.2, w: 1.2 }] } });
  put('liaz4292', 'liaz5292', { name: 'ЛиАЗ-4292', price: 64000, years: '2015–н. в.', cap: 78, vmax: 90, acc: 2.2, fuel: { tank: 200, use: 27 }, note: 'Короткий низкопольник: две двери, легко крутится во дворах.', liveries: ['mostrans', 'white_blue', 'mosgortrans'], showDenied: undefined },
    { len: 9.5, wb: 4.5, fo: 2.7, doors: [{ z: 5.72, w: 1.2 }, { z: 2.0, w: 1.3 }], face: 'liaz5292n', win: { w: 1.5, gap: .08, r: .05, style: 'ribbon' }, roof: [{ t: 'fairing', z0: -1.8, z1: 5.9, w: 2.2, h: .24 }] });
  put('liaz6213', 'liaz5292', { name: 'ЛиАЗ-6213 «гармошка»', price: 95000, years: '2007–н. в.', cap: 178, vmax: 80, acc: 1.7, fuel: { tank: 330, use: 48 }, note: 'Низкопольная «гармошка» на 18 метров. Магистральные маршруты держатся на ней.', liveries: ['mosgortrans', 'mostrans', 'white_blue'], showDenied: undefined },
    { len: 10.5, doors: [{ z: 7.28, w: 1.2 }, { z: 2.95, w: 1.3 }], roof: [{ t: 'fairing', z0: -1.2, z1: 7.4, w: 2.2, h: .24 }], trailer: { gap: 1.1, len: 6.44, axle: -3.6, doors: [{ z: -1.75, w: 1.24 }, { z: -5.3, w: 1.24 }] } });
  put('liaz5292n', 'liaz5292', { name: 'ЛиАЗ-5292, новое лицо', era: 'y2020', price: 105000, years: '2018–н. в.', cap: 112, acc: 2.2, fuel: { tank: 260, use: 33 }, note: 'Обновлённая маска: стекло до самых фар и светодиодные «ресницы».', liveries: ['mostrans', 'mosgortrans', 'aero', 'pearl', 'graphite'], showDenied: undefined }, { face: 'liaz5292n', tail: 'led', led: '#ffffff' });
  put('nefaz5299', 'kamaz5299', { name: 'НефАЗ-5299', era: 'y2000', price: 38000, years: '2000-е', cap: 105, vmax: 85, acc: 1.8, fuel: { tank: 250, use: 34 }, note: 'Первый автобус на узлах КАМАЗа: прямой кузов, простая маска, три двери.', liveries: ['white_blue', 'white_green', 'kama_orange'] },
    { face: 'nefaz5299', roof: [{ t: 'hatch', z: 5 }, { t: 'hatch', z: 2 }, { t: 'hatch', z: -1.2 }] });
  put('kamaz5299n', 'kamaz6282', { name: 'КАМАЗ-5299 низкопольный', price: 92000, years: '2019–н. в.', cap: 110, vmax: 90, acc: 2.1, battery: undefined, fuel: { tank: 270, use: 34 }, engine: 'diesel', electric: false, badge: undefined, note: 'Ровный пол без ступенек и лицо нового семейства с косыми фарами.', liveries: ['kama_wave', 'kama_red', 'mostrans', 'mosgortrans', 'aero'] },
    { len: 12, fo: 2.8, face: 'kamaz5299n', doors: [{ z: 7.45, w: 1.2 }, { z: 3.0, w: 1.3 }, { z: -1.6, w: 1.28 }], door: 'planet', roof: [{ t: 'fairing', z0: -2.4, z1: 5.8, w: 2.1, h: .2 }], led: '#ffc23a' });
  B.kamaz5299n = base.kamaz5299n;
  put('kamaz6299', 'kamaz5299n', { name: 'КАМАЗ-6299 «гармошка»', price: 112000, years: '2021–н. в.', cap: 162, vmax: 80, acc: 1.7, fuel: { tank: 330, use: 47 }, note: 'Восемнадцать метров, мотор и ведущий мост во второй секции: прицеп толкает кабину.' },
    { len: 10.6, doors: [{ z: 7.45, w: 1.2 }, { z: 3.0, w: 1.3 }], roof: [{ t: 'fairing', z0: -1.2, z1: 5.8, w: 2.1, h: .2 }], trailer: { gap: 1.1, len: 6.6, axle: -3.6, doors: [{ z: -1.75, w: 1.24 }, { z: -5.4, w: 1.24 }] } });
  put('kamaz6292', 'kamaz6282', { name: 'КАМАЗ-6292 «гармошка»', price: 150000, years: '2021–н. в.', cap: 136, vmax: 80, acc: 2.3, battery: { kwh: 120, use: 165 }, note: 'Сочленённый электробус: 18,7 метра тишины и четыре двери.' },
    { len: 10.9, doors: [{ z: 7.5, w: 1.2 }, { z: 3.0, w: 1.3 }], door: ['planet', 'slide'], roof: [{ t: 'battery', z0: -1.5, z1: 4.6 }, { t: 'panto', z: 6.1 }], trailer: { gap: 1.1, len: 6.7, axle: -3.6, doors: [{ z: -1.75, w: 1.24 }, { z: -5.4, w: 1.24 }] } });
  put('kamaz52222', 'kamaz6282', { name: 'КАМАЗ-52222', price: 165000, years: '2025–н. в.', cap: 85, vmax: 70, acc: 2.8, battery: { kwh: 230, use: 115 }, note: 'Электробус нового поколения: чёрная маска с уголками огней и обтекатель во всю крышу с волной.', liveries: ['mos_a5', 'kama_wave', 'kama_red'] },
    { face: 'kamaz52222', big: 'Это электробус.', skirt: .28, crown: .14, front: { prof: [[.28, .06], [.5, 0], [1.05, 0], [2.5, .16], [2.72, .22]], R: .34, bow: .12, dome: .1, glass: [1.2, 2.5], gw: 1.17 }, roof: [{ t: 'hump', z0: -2.7, z1: 7.7, w: 2.3, h: .34, wave: true }, { t: 'panto', z: 6.1 }] });
  B.kamaz52222 = base.kamaz52222;
  put('kamaz52222a', 'kamaz52222', { name: 'КАМАЗ-52222 «гармошка»', price: 195000, years: 'версия для игры', cap: 140, vmax: 70, acc: 2.3, battery: { kwh: 330, use: 160 }, note: 'Электробус нового поколения, удлинённый до 18,7 метра: четыре двери и обтекатель с волной над обеими секциями.' },
    { len: 10.9, doors: [{ z: 7.5, w: 1.2 }, { z: 3.0, w: 1.3 }], door: ['planet', 'slide'], roof: [{ t: 'hump', z0: -1.88, z1: 7.7, w: 2.3, h: .34, wave: true }, { t: 'panto', z: 6.1 }], trailer: { gap: 1.1, len: 6.7, axle: -3.6, doors: [{ z: -1.75, w: 1.24 }, { z: -5.4, w: 1.24 }], roof: [{ t: 'hump', z0: -6.95, z1: -.62, w: 2.3, h: .34, wave: true, flat: true }] } });
  put('kamaz6290', 'kamaz6282', { name: 'КАМАЗ-6290 водоробус', price: 175000, years: '2021', cap: 80, vmax: 80, acc: 2.4, battery: undefined, electric: false, clean: true, unit: 'кг', fuel: { tank: 30, use: 12 }, badge: 'Это водоробус', note: 'Едет на водороде: баллоны на крыше, запас хода до 250 км, из трубы только пар. Заправляется на обычной АЗС.', liveries: ['mos_h2', 'kama_wave'] },
    { face: 'kamaz6290', big: 'Это водоробус', crown: .16, front: { prof: [[.28, .08], [.5, 0], [1.05, .02], [2.5, .2], [2.72, .28]], R: .36, bow: .14, dome: .14, glass: [1.2, 2.5], gw: 1.17 }, roof: [{ t: 'hump', z0: -2.6, z1: 7.3, w: 2.2, h: .42, h2: true }] });
  const L = ['liaz158', 'liaz677', 'ikarus260', 'ikarus280', 'liaz5256', 'liaz6212', 'liaz5292', 'liaz6213', 'liaz4292', 'liaz5292n', 'nefaz5299', 'kamaz5299', 'kamaz5299n', 'kamaz6299', 'kamaz6282', 'kamaz6292', 'kamaz6290', 'kamaz52222', 'kamaz52222a'];
  const all = Object.keys(base).filter(k => !L.includes(k)), cut = all.findIndex(k => base[k].tab === 'missions'); for (const k in B) delete B[k];
  for (const k of [...all.slice(0, cut), ...L, ...all.slice(cut)]) B[k] = base[k];
}
for (const id in BUSES) BUSES[id].id = id;

const TABS = [ // порядок вкладок в депо
  { id: 'paz', name: 'ПАЗики' }, { id: 'liaz', name: 'ЛиАЗ' }, { id: 'kamaz', name: 'КАМАЗ' },
  { id: 'coach', name: 'Междугородние' }, { id: 'missions', name: 'Миссии' }, { id: 'story', name: 'Сюжет' }, { id: 'walk', name: 'Прогулка' }
];

/* ---------- КАРТА: узлы сетки (i = 0..4 запад→восток, j = 0..3 север→юг) ----------
   Любая точка у обочины задаётся ребром a→b и долей пути t; она всегда справа по ходу. */
const STOPS = {
  gagarin: { name: 'Улица Гагарина', a: [0, 0], b: [1, 0], t: .5 },
  school:  { name: 'Школа № 7', a: [1, 0], b: [2, 0], t: .5 },
  post:    { name: 'Почтамт', a: [2, 0], b: [3, 0], t: .5 },
  hosp:    { name: 'Больница', a: [3, 0], b: [4, 0], t: .5 },
  mira:    { name: 'Проспект Мира', a: [4, 0], b: [4, 1], t: .5 },
  cherem:  { name: 'Черёмушки', a: [4, 2], b: [4, 3], t: .5 },
  station: { name: 'Автостанция', end: 'Северный', a: [3, 3], b: [2, 3], t: .5 },
  depot:   { name: 'Автовокзал', end: 'Северный', pad: 'term', off: 18, plat: true },
  depot2:  { name: 'Автопарк', a: [0, 3], b: [1, 3], t: .5 },
  zavod:   { name: 'Машзавод', pad: 'plant', off: 36 },
  byt:     { name: 'Дом быта', a: [0, 1], b: [1, 1], t: .5 },
  clinic:  { name: 'Поликлиника', a: [4, 1], b: [3, 1], t: .5 },
  memor:   { name: 'Мемориальная', a: [4, 2], b: [4, 1], t: .5 },
  svyaz:   { name: 'Улица Связи', a: [3, 1], b: [2, 1], t: .5 },
  market:  { name: 'Рынок', a: [0, 2], b: [0, 1], t: .5 },
  theatre: { name: 'Театральная', a: [3, 0], b: [3, 1], t: .5 },
  mall:    { name: 'Торговый центр', a: [3, 1], b: [3, 2], t: .5 },
  park:    { name: 'Парк культуры', a: [2, 2], b: [1, 2], t: .5 },
  lenina:  { name: 'Улица Ленина', a: [1, 1], b: [1, 0], t: .5 },
  victory: { name: 'Площадь Победы', a: [1, 1], b: [2, 1], t: .5 },
  cinema:  { name: 'Кинотеатр «Заря»', a: [2, 1], b: [2, 0], t: .5 },
  univer:  { name: 'Универмаг', a: [3, 2], b: [2, 2], t: .5 },
  zar:     { name: 'Заречная улица', a: [5, 0], b: [6, 0], t: .5 },
  zbus:    { name: 'Автовокзал Заречный', end: 'Заречный', a: [7, 2], b: [6, 2], t: .5 },
  zplat:   { name: 'Платформа Дачная', a: [6, 2], b: [5, 2], t: .5 },
  sad:     { name: 'Садовая улица', a: [1, 4], b: [2, 4], t: .5 },
  lug:     { name: 'Луговая', a: [3, 4], b: [4, 4], t: .5 },
  aero:    { name: 'Аэропорт Заречный', end: 'Аэропорт', a: [5, 3], b: [6, 3], t: .5 },
  // стоянки на трассе между городами: заправка, кафе, пассажиры выходят размяться
  rest1:   { name: 'Стоянка «Берёзки»', a: [4, 0], b: [5, 0], t: .33173, rest: true, back: 30, park: 'park3' },
  rest2:   { name: 'Стоянка «Ромашка»', a: [5, 0], b: [4, 0], t: .66826, rest: true, back: 30, park: 'park4' },
  /* Трасса и деревня Журавлёвка, маршрут 102. Доли считаются от Северного, в обратную сторону от Заречного */
  sosn:  { name: 'Сосновка', a: [4, 0], b: [5, 0], t: 1480 / 2997 }, sosn2: { name: 'Сосновка', of: 'sosn', a: [5, 0], b: [4, 0], t: 1 - 1330 / 2997 },
  povo:  { name: 'Поворот на Журавлёвку', a: [4, 0], b: [5, 0], t: 1800 / 2997 }, povo2: { name: 'Поворот на Журавлёвку', of: 'povo', a: [5, 0], b: [4, 0], t: 1 - 1800 / 2997 },
  lugov: { name: 'Опушка', a: [4, 0], b: [5, 0], t: 2900 / 2997 }, lugov2: { name: 'Опушка', of: 'lugov', a: [5, 0], b: [4, 0], t: 1 - 2900 / 2997 },
  okol:  { name: 'Околица', a: [30, 2], b: [30, 3], t: 60 / 434 }, okol2: { name: 'Околица', of: 'okol', a: [30, 3], b: [30, 2], t: 1 - 60 / 434 },
  magaz: { name: 'Магазин', a: [30, 2], b: [30, 3], t: 215 / 434 }, magaz2: { name: 'Магазин', of: 'magaz', a: [30, 3], b: [30, 2], t: 1 - 215 / 434 },
  zhur:  { name: 'Журавлёвка', a: [30, 2], b: [30, 3], t: 385 / 434 }
};
/* Площадки в стороне от улицы: дворы, завод, автовокзал, АЗС. Въезд и выезд с ребра a→b, t — середина. off у точки — полоса внутри, метры от оси улицы */
const PADS = {
  yB: { kind: 'yard', a: [0, 2], b: [0, 3], t: .5 }, yC: { kind: 'yard', a: [3, 3], b: [4, 3], t: .5 }, yD: { kind: 'yard', a: [3, 2], b: [3, 3], t: .455, inner: true }, yE: { kind: 'yard', a: [1, 0], b: [1, 1], t: .49, inner: true },
  zA: { kind: 'yard', a: [5, 1], b: [5, 2], t: .5 }, zB: { kind: 'yard', a: [7, 2], b: [7, 1], t: .5 },
  plant: { kind: 'plant', a: [0, 1], b: [0, 2], t: .5 }, term: { kind: 'term', a: [1, 3], b: [0, 3], t: .5 },
  az1: { kind: 'fuel', a: [2, 3], b: [1, 3], t: .5 }, az2: { kind: 'fuel', a: [0, 0], b: [0, 1], t: .5 }, az3: { kind: 'fuel', a: [5, 0], b: [5, 1], t: .5 },
  az4: { kind: 'fuel', a: [4, 0], b: [5, 0], t: .35829 }, az5: { kind: 'fuel', a: [5, 0], b: [4, 0], t: .69482 }
};
/* Остановки напротив: та же улица, другая сторона. У рынка напротив завод, у него своя остановка на площади */
for (const id of Object.keys(STOPS)) { const s = STOPS[id]; if (!s.rest && !s.pad && !s.of && !STOPS[id + '2'] && id !== 'zhur' && id !== 'market' && id !== 'depot2') STOPS[id + '2'] = { name: s.name, a: s.b, b: s.a, t: id === 'lenina' ? .2 : .5, of: id }; }
const ROUTES = {
  1: { num: '1', name: 'Кольцевой', note: '8 остановок, только правые повороты', stops: ['market', 'gagarin', 'school', 'post', 'mira', 'cherem', 'station', 'depot'], ends: ['mira', 'depot'], plat: 1 },
  7: { num: '7', name: 'Центр', note: '6 остановок, малое кольцо', stops: ['lenina', 'school', 'post', 'theatre', 'mall', 'park'], ends: ['theatre', 'lenina'] },
  12: { num: '12', name: 'Вокзал — Садовая', note: '4 остановки, два железнодорожных переезда', stops: ['station', 'depot', 'sad', 'lug'], ends: ['sad', 'station'], plat: 3 },
  20: { num: '20', name: 'Аэроэкспресс', note: 'Северный вокзал — Аэропорт, трасса и переезд', stops: ['station', 'depot', 'mira2', 'aero', 'zbus'], ends: ['aero', 'station'], k: 2, prize: 2200, plat: 4 },
  24: { num: '24', name: 'Рынок — Больница', note: '7 остановок, есть левые повороты', stops: ['market', 'victory', 'cinema', 'hosp', 'mira', 'univer', 'depot'], ends: ['hosp', 'market'], plat: 2 },
  101: { num: '101', name: 'Северный — Заречный', note: 'трасса 120 км/ч, стоянка в пути', stops: ['station', 'depot', 'mira2', 'rest1', 'zar', 'zbus', 'zplat', 'rest2', 'mira', 'cherem'], ends: ['zbus', 'station'], k: 2, prize: 2400, plat: 4 },
  102: { num: '102', name: 'Северный — Журавлёвка — Заречный', note: 'трасса со всеми остановками, деревня и грунтовая дорога', bus: 'golaz6228', stops: ['station', 'depot', 'mira2', 'rest1', 'sosn', 'povo', 'okol', 'magaz', 'zhur', 'magaz2', 'okol2', 'lugov', 'zar', 'zbus', 'zplat', 'lugov2', 'povo2', 'sosn2', 'rest2', 'mira', 'cherem'], ends: ['zbus', 'station'], k: 2, prize: 3200, plat: 3 }
};
const PLACES = {
  depot:    { name: 'Депо', a: [0, 3], b: [0, 2], t: .34 },
  yB: { name: 'Двор: Автопарковая, 3', pad: 'yB', off: 36 }, yC: { name: 'Двор: Черёмушки, 14', pad: 'yC', off: 36 }, yD: { name: 'Двор: Вокзальная, 8', pad: 'yD', off: 36 }, yE: { name: 'Двор: улица Ленина, 5', pad: 'yE', off: 36 },
  zA: { name: 'Заречный, двор: Садовая, 12', pad: 'zA', off: 36 }, zB: { name: 'Заречный, двор: Речная, 4', pad: 'zB', off: 36 },
  term3: { name: 'Автовокзал, платформа 3', pad: 'term', off: 34 }, term4: { name: 'Автовокзал, платформа 4', pad: 'term', off: 42 },
  /* Инкассатор: касса рядом с остановкой, банк в центре */
  cash1: { name: 'Рынок, касса', a: [0, 2], b: [0, 1], t: .5 }, cash2: { name: 'Торговый центр, касса', a: [3, 1], b: [3, 2], t: .5 }, cash3: { name: 'Кинотеатр «Заря», касса', a: [2, 1], b: [2, 0], t: .5 }, cash4: { name: 'Театр, билетная касса', a: [3, 0], b: [3, 1], t: .5 }, cash5: { name: 'Вокзал, кассы', a: [3, 3], b: [2, 3], t: .5 },
  bank: { name: 'Банк «Северный»', a: [1, 1], b: [1, 0], t: .5 },
  postoff:  { name: 'Почта страны', a: [3, 1], b: [2, 1], t: .5 },
  schoolIn: { name: 'Школа № 7', a: [2, 1], b: [1, 1], t: .5 },
  d1: { name: 'Поликлиника', a: [4, 1], b: [3, 1], t: .5 },
  d2: { name: 'Дом быта', a: [0, 1], b: [1, 1], t: .5 },
  d3: { name: 'Черёмушки, дом 14', a: [4, 3], b: [3, 3], t: .5 },
  d4: { name: 'Улица Гагарина, дом 5', a: [1, 0], b: [1, 1], t: .5 },
  d5: { name: 'Автостанция, касса № 2', a: [3, 2], b: [3, 3], t: .5 },
  k1: { name: 'Остановка «Мемориальная»', a: [4, 1], b: [4, 2], t: .5 },
  police:   { get name() { return window.CITY && ERAS[CITY.era] && ERAS[CITY.era].year < 2011 ? 'Отдел милиции' : 'Отдел полиции'; }, a: [1, 3], b: [2, 3], t: .5, bay: true },
  prison:   { name: 'Заречный, колония № 2', a: [7, 1], b: [7, 0], t: .5, bay: true },
  factory:  { name: 'Машзавод, площадь у цехов', pad: 'plant', off: 36 },
  morgue:   { name: 'Поликлиника, служебный въезд', a: [4, 1], b: [3, 1], t: .5 },
  cemetery: { name: 'Городское кладбище', a: [4, 2], b: [4, 1], t: .5 },
  w1: { name: 'Черёмушки, общежитие', a: [4, 3], b: [3, 3], t: .5 },
  w2: { name: 'Улица Гагарина, дом 5', a: [1, 0], b: [1, 1], t: .5 },
  w3: { name: 'Рынок, Заречная улица', a: [0, 1], b: [1, 1], t: .5 },
  w4: { name: 'Проспект Мира, дом 20', a: [4, 1], b: [4, 2], t: .5 },
  w5: { name: 'Автостанция, касса № 2', a: [3, 2], b: [3, 3], t: .5 },
  zags: { name: 'Дворец бракосочетаний', a: [3, 0], b: [3, 1], t: .5 },
  rw1: { name: 'Станция Заводская', a: [0, 3], b: [1, 3], t: .5 }, rw2: { name: 'Северный вокзал, поезда', a: [2, 3], b: [3, 3], t: .5 }, rw3: { name: 'Станция Дачная', a: [5, 2], b: [6, 2], t: .5 }, rw4: { name: 'Заречный вокзал, поезда', a: [6, 2], b: [7, 2], t: .5 }, rwm: { name: 'Проспект Мира', a: [4, 0], b: [4, 1], t: .5 },
  photo: { name: 'Парк культуры', a: [2, 2], b: [1, 2], t: .5 },
  cafe: { name: 'Кафе в торговом центре', a: [3, 1], b: [3, 2], t: .5 },
  fuel3: { name: 'Стоянка «Берёзки»', a: [4, 0], b: [5, 0], t: .33173, back: 30 },
  /* Междугородние встают не на остановке у трассы, а на площадке заправки: пассажиры успевают сходить в магазин */
  park3: { name: 'Стоянка «Берёзки»', pad: 'az4', off: 30, park: true }, park4: { name: 'Стоянка «Ромашка»', pad: 'az5', off: 30, park: true },
  fuel4: { name: 'Стоянка «Ромашка»', a: [5, 0], b: [4, 0], t: .66826, back: 30 },
  zterm: { name: 'Автовокзал Заречный', a: [7, 2], b: [6, 2], t: .5 },
  tstart: { name: 'Автостанция', a: [3, 3], b: [2, 3], t: .5 },
  t1: { name: 'Театральная площадь', a: [3, 0], b: [3, 1], t: .5, tale: 'Перед вами драматический театр. По легенде, на премьеру зрителей привозили рейсовые ПАЗики.' },
  t2: { name: 'Парк культуры', a: [2, 2], b: [1, 2], t: .5, tale: 'Слева и справа парк культуры. Деревья здесь помнят ещё самые первые автобусы города.' },
  t3: { name: 'Площадь Победы', a: [1, 1], b: [2, 1], t: .5, tale: 'Площадь Победы, главная площадь города. По праздникам здесь выставляют старые автобусы.' },
  t4: { name: 'Кинотеатр «Заря»', a: [2, 1], b: [2, 0], t: .5, tale: 'Кинотеатр «Заря». Последний сеанс всегда заканчивался к последнему автобусу.' }
};
for (let i = 1; i <= 5; i++) { PLACES['az' + i] = { name: 'АЗС, колонка', pad: 'az' + i, off: 21, fuel: true }; PLACES['sto' + i] = { name: 'СТО и зарядка', pad: 'az' + i, off: 33, sto: true }; }
for (const L of [STOPS, PLACES]) for (const id in L) if (L[id].pad) { const P = PADS[L[id].pad]; Object.assign(L[id], { a: P.a, b: P.b, t: P.t }); }
const PLATS = [1, 2, 3, 4].map(n => Object.assign({}, STOPS.depot, { off: 10 + n * 8, name: 'Автовокзал, платформа ' + n }));
const MISSIONS = {
  /* rush — пассажиры торопятся и просят гнать: на красный можно, штраф меньше. Текст это их просьба. У глав сюжета rush стоит у шага */
  /* Сюжет: шаги и реплики лежат в js/story.js */
  story1: { bus: 'paz07', story: true, name: 'Глава 1. Первый рейс', text: '1 сентября 1984 года, ваша первая смена. Наставник дядя Коля, старый ПАЗ-672 с номером 07 и первоклассница Вера… Спешить не нужно.', pay: 700 },
  story2: { bus: 'paz07b', story: true, night: true, name: 'Глава 2. Списан', text: 'Осень 1995 года, последняя ночь борта 07. Утром его заберёт покупатель, а пока надо отвезти ночную смену на завод…', pay: 900 },
  story3: { bus: 'paz07c', story: true, name: 'Глава 3. Чужой двор', text: 'Май 2004 года. Вы везёте третий «Б» на экскурсию в сады. Обычный школьный рейс, если не смотреть по сторонам…', pay: 1000 },
  story4: { bus: 'paz07d', story: true, name: 'Глава 4. Горько!', text: 'Июнь 2014 года. Ленты на зеркалах, гости в сборе, и всё идёт по плану. Пока идёт…', pay: 1200 },
  story5: { bus: 'paz07e', story: true, name: 'Глава 5. По винтику', text: 'Лето 2024 года. У дяди Коли есть список из четырёх строчек, а у вас «Техпомощь» и целый город…', pay: 1300 },
  story6: { bus: 'paz07f', story: true, name: 'Глава 6. Маршрут дяди Коли', text: '1 сентября 2024 года, ровно сорок лет с вашей первой смены. У дяди Коли остался один непройденный маршрут. Ехать не спеша…', pay: 1500 },
  story7: { bus: 'paz07g', story: true, name: 'Глава 7. Новая смена', text: 'Эпилог. Весна 2025 года, ещё не рассвело. Новый автобус, первая остановка и знакомое волнение…', pay: 1500 },
  story21: { bus: 's2a', story: true, name: 'Глава 1. Пустой автобус', text: 'Осень 2004 года. За рекой строят Новый Город, и первый автобус туда ведёте вы. Пассажиров пока ноль, но двери открываем на каждой остановке.', pay: 900 },
  story22: { bus: 's2b', story: true, name: 'Глава 2. Девушка в каске', text: 'Весна 2005 года. В Новом Городе роют метро, и вам доверили возить смену. Говорят, скоро автобусы тут станут не нужны…', pay: 1000 },
  story23: { bus: 's2c', story: true, name: 'Глава 3. Снег', text: 'Зима 2006 года, метель. Электричка вашего брата встала. Перевезите людей в тепло и не гоните: дорога скользкая.', pay: 1200 },
  story24: { bus: 's2d', story: true, name: 'Глава 4. Первый поезд', text: 'Сентябрь 2014 года. В Новом Городе открывают метро. А вы сегодня трогаетесь подозрительно плавно…', pay: 1300 },
  story25: { bus: 's2e', story: true, night: true, name: 'Глава 5. Когда погас свет', text: 'Ноябрь 2024 года. Новый Город остался без света, метро стоит. На весь район один электробус, и батарея у него не бесконечная.', pay: 1500 },
  story26: { bus: 's2f', story: true, name: 'Глава 6. Пересадка', text: 'Декабрь 2024 года. Автобус, метро и электричка за один билет: так захотела пассажирка номер один.', pay: 1600 },
  story31: { bus: 's3a', story: true, name: 'Глава 1. Записка', text: 'Весна 2025 года, продолжение «Борта 07». Вчера в салоне забыли красную варежку. Казалось бы, мелочь…', pay: 900 },
  story32: { bus: 's3b', story: true, name: 'Глава 2. Ключ от восемьдесят четвёртого', text: 'Четыре загадки вместо названий улиц. Стрелок нет, есть голова, память и Дима.', pay: 1100 },
  story33: { bus: 's3c', story: true, name: 'Глава 3. Кто гнётся пополам', text: 'Самый длинный автобус парка и самые тесные дворы города. Крутить руль придётся много, и не просто так…', pay: 1200 },
  story34: { bus: 's3d', story: true, name: 'Глава 4. Автобус, который лечит', text: 'День медосмотра. Врач лечит город, а у города, оказывается, хорошая память…', pay: 1200 },
  story35: { bus: 's3e', story: true, name: 'Глава 5. Чья варежка?', text: 'Восемь второклассников, одна варежка и ни одного признания…', pay: 1200 },
  story36: { bus: 's3f', story: true, night: true, name: 'Глава 6. Ангар', text: 'Ночь, дождь, фонарь и восемь бутербродов. До утра надо успеть на Луговую…', pay: 1400 },
  story37: { bus: 's3g', story: true, name: 'Глава 7. Парад', text: 'Пятница, утро. Борт 07 выезжает из парка, и не один. А пассажир сегодня непростой…', pay: 2000 },
  learn: { bus: 'pazlearn', name: 'Обучение: первая смена', text: 'Инструктор покажет всё по шагам: газ, тормоз, поворотники, двери, посадку и поворот на перекрёстке. Штрафов нет. За первое прохождение — премия.', pay: 500 },
  post: { bus: 'pazpost', name: 'Почта страны: развоз посылок', text: 'Заберите посылки у отделения и развезите по трём адресам. Быстрее — дороже.', from: 'postoff', to: ['yB', 'yC', 'yD', 'yE', 'd2'], count: 3, pay: 900, bonus: 1500 },
  cash: { bus: 'pazcash', name: 'Инкассатор', letter: 'И', text: 'Заберите выручку в четырёх кассах и сдайте в банк. Пока инкассатор ходит за сумкой, автобус стоит с закрытыми дверями. Чем быстрее, тем больше премия.', pay: 1300, bonus: 1700, bar: 'time', time: 420, count: 4,
    steps: [{ pick: ['cash1', 'cash2', 'cash3', 'cash4', 'cash5'], do: 'cash', kind: 'Касса' }, { at: 'bank', do: 'bank', kind: 'Сдать выручку' }], done: 'Выручка сдана в банк' },
  school: { bus: 'pazschool', name: 'Школьный рейс', text: 'Соберите детей на трёх точках, дождитесь ремней и доставьте всех к школе. Резко тормозить нельзя.', from: ['yB', 'yC', 'yD', 'yE'], to: 'schoolIn', count: 3, pay: 700, bonus: 1800 },
  crew: { bus: 'pazcrew', name: 'Аварийная бригада', text: 'В городе три аварии. Включите маячки, привезите ремонтников, дождитесь, пока починят, и заберите обратно. Быстрее — дороже.', from: ['yB', 'yC', 'yD', 'yE', 'factory'], count: 3, pay: 1200, bonus: 1600,
    jobs: ['чинит прорыв трубы', 'меняет трансформатор', 'восстанавливает линию связи'] },
  tour: { bus: 'paztour', name: 'Экскурсия по городу', text: 'Заберите туристов на автостанции, покажите три места и верните обратно. Едете быстрее 45 км/ч или дёргаете — туристы недовольны, и чаевых меньше.', start: 'tstart', from: ['t1', 't2', 't3', 't4'], count: 3, pay: 1000, bonus: 2000, limit: 45 },
  /* Миссии-цепочки. do: on — посадка n человек, off — высадка всех, look — пауза с событием, med — осмотр у остановки, coffinIn и coffinOut — погрузка через задний люк. */
  work: { bus: 'pazwork', name: 'Рабочий маршрут', letter: 'З', text: 'Соберите рабочих в трёх дворах и привезите на завод до начала смены. Успеете до гудка — получите полную премию.', pay: 1100, bonus: 1500, bar: 'time', time: 330, hat: true, rush: 'Гони, шеф! До гудка не успеем!',
    steps: [{ pick: ['yB', 'yC', 'yD', 'yE'], do: 'on', n: 7, kind: 'Двор' }, { at: 'factory', do: 'off', kind: 'Смена начинается', say: 'factory' }], count: 3, done: 'Смена доставлена' },
  funeral: { bus: 'pazritual', name: 'Последний путь', letter: 'Р', text: 'Проводите человека в последний путь. Гроб заносят через задний люк, родные садятся в салон. Включите аварийку, пока идёт погрузка, и везите плавно, не быстрее 40 км/ч.', pay: 1500, bonus: 1500, bar: 'comfort', limit: 40, quiet: true, comfortName: 'Плавность',
    steps: [{ at: 'morgue', do: 'coffinIn', kind: 'Погрузка' }, { at: 'morgue', do: 'on', n: 8, kind: 'Родные садятся' }, { at: 'cemetery', do: 'off', kind: 'Дорога на кладбище' }, { at: 'cemetery', do: 'coffinOut', kind: 'Прощание' }], done: 'Рейс выполнен' },
  wedding: { bus: 'pazwed', name: 'Свадебный кортеж', letter: 'С', text: 'Заберите молодожёнов с гостями, отвезите в загс, потом на фотосессию в парк и в кафе. Держите настроение: не быстрее 60 км/ч, не дёргайте и сигнальте у загса.', pay: 1300, bonus: 2000, bar: 'comfort', limit: 60, comfortName: 'Настроение',
    steps: [{ at: 'yC', do: 'on', n: 10, kind: 'Сбор гостей', couple: true }, { at: 'zags', do: 'look', kind: 'Регистрация', text: 'Молодые расписываются', time: 6, say: 'gorko' }, { at: 'photo', do: 'look', kind: 'Фотосессия', text: 'Все фотографируются', time: 6, flash: true }, { at: 'cafe', do: 'off', kind: 'Банкет' }], done: 'Свадьба удалась' },
  police: { bus: 'pazpolice', name: 'Автозак: из отдела в колонию', letter: 'П', text: 'Заберите задержанных у отдела полиции и отвезите в колонию за рекой, в город Заречный. С включёнными маячками (B) можно ехать на красный, а с сиреной (V) машины прижимаются к обочине.', pay: 1600, bonus: 1600, bar: 'time', time: 345,
    steps: [{ at: 'police', do: 'on', n: 8, kind: 'Посадка под конвоем', load: 'Задержанных заводят…', guard: 2 }, { at: 'prison', do: 'off', kind: 'Доставка в колонию' }], go: 'Все на местах. Маячки: B, сирена: V. Везём в Заречный', done: 'Задержанные переданы' },
  convoy: { bus: 'pazconvoy', name: 'Особо опасный преступник', letter: 'К', text: 'Один пассажир, два конвоира и машины ДПС спереди и сзади. Не газуйте и не тормозите резко, плавно входите в повороты и держитесь не быстрее 70 км/ч в городе и 120 на трассе: каждый рывок злит преступника.', pay: 2200, bonus: 2600, bar: 'comfort', limit: 70, hwLimit: 120, smooth: true, escort: true, comfortName: 'Спокойствие',
    steps: [{ at: 'police', do: 'on', n: 3, kind: 'Посадка под конвоем', load: 'Конвой ведёт преступника…', guard: 2 }, { at: 'prison', do: 'off', kind: 'Колонна в пути' }], go: 'Колонна готова. Маячки: B, сирена: V. Трогайтесь плавно', done: 'Преступник доставлен' },
  gas: { bus: 'pazmchs', name: 'МЧС: утечка газа', letter: '112', text: 'В доме утечка газа, пожарные уже на месте и ждут спасателей. Включите маячки (B) и сирену (V) и доберитесь раньше, чем кончится время: иначе газ взорвётся. С маячками можно ехать на красный.', from: ['yB', 'yC', 'yD', 'yE'], count: 1, pay: 1500, bonus: 1800, gas: true },
  fire: { bus: 'pazfire', name: 'Пожарный расчёт', letter: '01', text: 'Три пожара за смену. Приехали, потушили, поехали патрулировать город, и тут снова вызов. Чем дольше едете, тем сильнее огонь. Маячки (B) и сирена (V) работают как у полиции.', from: ['yB', 'yC', 'yD', 'yE', 'factory', 'd2'], patrol: ['t1', 't2', 't3', 't4', 'factory', 'police'], pause: 22, count: 3, pay: 1500, bonus: 1800 },
  med: { bus: 'pazmed', name: 'Выездной медосмотр', letter: 'М', text: 'Привезите медпункт в три двора. На каждой точке откройте двери: два врача выйдут к автобусу и примут пятерых по очереди. Чем быстрее объедете район, тем больше премия.', pay: 1200, bonus: 1400, bar: 'time', time: 420,
    steps: [{ pick: ['yB', 'yC', 'yD', 'yE', 'factory'], do: 'med', n: 5, kind: 'Приём' }], count: 3, done: 'Все осмотрены' }
};

{ // междугородние: высокий пол, мягкие кресла, багажные люки в борту
  const hold = z => ({ z, w: 1.34 });
  const put = (id, o) => { BUSES[id] = Object.assign({ id, tab: 'coach', coach: true, engine: 'diesel' }, o); };
  put('laz699', { name: 'ЛАЗ-699 «Турист»', era: 'ussr', price: 12000, years: '1964–2004', cap: 41, vmax: 90, acc: 1.6, fuel: { tank: 250, use: 34 }, engine: 'v8',
    note: 'Львовский автобус дальних рейсов: стёкла в скатах крыши и четыре круглые фары.', liveries: ['tourist', 'inter_blue', 'cream_blue'],
    g: { w: 2.5, len: 10.54, wb: 5.35, fo: 2.35, skirt: .42, floor: 1.18, belt: 1.72, winTop: 2.5, top: 2.7, crown: .44, wheel: .5,
      front: { prof: [[.42, .14], [.8, 0], [1.5, .03], [2.5, .2], [2.7, .3]], R: .36, bow: .08, dome: .36, glass: [1.5, 2.4], gw: 1.08, split: true },
      rear: { prof: [[.42, .14], [.8, 0], [1.6, .04], [2.7, .3]], R: .4, bow: .08, dome: .36, glass: [1.8, 2.36], gw: .85 },
      win: { w: 1.3, gap: .12, r: .12, style: 'old' }, door: 'fold', doors: [{ z: 6.5, w: .84 }], holds: [hold(1.6), hold(3.4)],
      face: 'laz699', tail: 'round', mirrors: 'old', roof: [{ t: 'skylights' }, { t: 'hatch', z: 2.4 }], seat: '2+2', board: [2.44, 2.64] } });
  put('ikarus250', { name: 'Ikarus 250', era: 'n90', price: 30000, years: '1971–1996', cap: 45, vmax: 100, acc: 1.75, fuel: { tank: 340, use: 31 },
    note: 'Легенда автовокзалов: высокий салон, мягкие кресла и багажники под полом. На маршруте № 101 билет дороже.', liveries: ['inter_red', 'ikarus_red', 'inter_blue', 'ikarus_yellow'],
    g: { w: 2.5, len: 12, wb: 6.3, fo: 2.6, skirt: .42, floor: 1.18, belt: 1.78, winTop: 2.7, top: 2.98, crown: .22, wheel: .5,
      front: { prof: [[.42, .06], [.75, 0], [1.4, 0], [2.98, .14]], R: .2, bow: .04, dome: .14, glass: [1.46, 2.6], gw: 1.14, split: true },
      rear: { prof: [[.42, .05], [.75, 0], [2.98, .1]], R: .18, bow: .03, dome: .12, glass: [1.84, 2.62], gw: .98 },
      win: { w: 1.42, gap: .1, r: .08, style: 'old' }, door: 'fold', doors: [{ z: 7.98, w: .84 }, { z: -1.4, w: .84 }], holds: [hold(1.5), hold(3.1), hold(4.7)],
      face: 'ikarus250', tail: 'old', mirrors: 'old', roof: [{ t: 'hatch', z: .4 }, { t: 'hatch', z: 5 }], seat: '2+2', board: [2.66, 2.88] } });
  put('nefazcoach', { name: 'НефАЗ-5299 междугородний', era: 'y2000', price: 52000, years: '2003–н. в.', cap: 45, vmax: 100, acc: 1.9, fuel: { tank: 350, use: 28 },
    note: 'Одна дверь, кондиционер, три багажных люка. Самый экономичный из дальнобойных.', liveries: ['inter_blue', 'white_blue', 'white_green'],
    g: { w: 2.5, len: 11.9, wb: 6.1, fo: 2.6, skirt: .4, floor: 1.18, belt: 1.74, winTop: 2.7, top: 2.96, crown: .26, wheel: .5,
      front: { prof: [[.4, .08], [.75, 0], [1.4, .03], [2.96, .3]], R: .24, bow: .07, dome: .16, glass: [1.4, 2.6], gw: 1.14, split: true },
      rear: { prof: [[.4, .06], [.75, 0], [2.96, .1]], R: .2, bow: .04, dome: .14, glass: [1.84, 2.6], gw: .98 },
      win: { w: 1.5, gap: .08, r: .06, style: 'new', drop: .42 }, door: 'plug', doors: [{ z: 7.62, w: .84 }], holds: [hold(1.4), hold(3), hold(4.6)],
      face: 'nefaz5299', tail: 'vert', mirrors: 'ear', roof: [{ t: 'ac', z: 2.4, len: 2.2, w: 1.7, h: .22 }, { t: 'hatch', z: 5.4 }], seat: '2+2', board: [2.66, 2.86] } });
  put('golazcruise', { name: 'ГолАЗ-52911 «Круиз»', era: 'y2000', price: 68000, years: '2003–2014', cap: 49, vmax: 100, acc: 1.95, fuel: { tank: 420, use: 27 },
    note: 'Большой туристический автобус на узлах «Скании»: две двери, высокий багажник. С 2014 года его выпускал ЛиАЗ.', liveries: ['cruise_white', 'cruise_silver', 'inter_blue'],
    g: { w: 2.5, len: 12, wb: 6.2, fo: 2.62, skirt: .36, floor: 1.34, belt: 1.96, winTop: 2.92, top: 3.14, crown: .28, wheel: .5,
      front: { prof: [[.36, .08], [.7, 0], [1.4, .05], [2.6, .34], [3.14, .56]], R: .34, bow: .16, dome: .2, glass: [1.42, 2.94], gw: 1.12 },
      rear: { prof: [[.36, .06], [.75, 0], [3.14, .16]], R: .24, bow: .06, dome: .16, glass: [2.04, 2.84], gw: .98 },
      win: { w: 1.62, gap: .06, r: .05, style: 'ribbon', drop: .56 }, door: 'plug', doors: [{ z: 7.36, w: .84 }, { z: 1.7, w: .8 }], holds: [hold(3.2), hold(4.7)],
      face: 'golazcruise', tail: 'vert', mirrors: 'ear', roof: [{ t: 'ac', z: 1.2, len: 3.4, w: 1.8, h: .24 }, { t: 'hatch', z: 5.2 }], seat: '2+2', board: [2.98, 3.12] } });
  put('golaz6228', { name: 'ГолАЗ-6228 междугородний', era: 'y2000', price: 76000, years: '2006–2013', cap: 63, vmax: 100, acc: 1.85, fuel: { tank: 400, use: 30 },
    note: '15 метров и три оси на узлах «Скании». Самая задняя ось подруливает, поэтому длинный автобус легче вписывается в повороты.', liveries: ['white_green', 'inter_blue', 'cruise_silver'],
    g: { w: 2.5, len: 15, wb: 7.24, more: [-1.5], fo: 2.7, skirt: .34, floor: .96, belt: 1.56, winTop: 2.58, top: 2.92, crown: .22, wheel: .5,
      front: { prof: [[.34, .06], [.7, 0], [1.3, .02], [2.92, .2]], R: .2, bow: .07, dome: .12, glass: [1.3, 2.56], gw: 1.16 },
      rear: { prof: [[.34, .05], [.75, 0], [2.92, .07]], R: .18, bow: .04, dome: .12, glass: [1.74, 2.5], gw: .98 },
      win: { w: 1.5, gap: .07, r: .05, style: 'ribbon', drop: .36 }, door: 'plug', doors: [{ z: 8.78, w: .9 }, { z: 2.5, w: .9 }], holds: [hold(3.9), hold(5.4)],
      face: 'golaz6228', tail: 'vert', mirrors: 'ear', roof: [{ t: 'ac', z: 1.8, len: 3, w: 1.8, h: .22 }, { t: 'hatch', z: 6.2 }, { t: 'hatch', z: -2.4 }], seat: '2+2', board: [2.62, 2.84] } });
  put('megaliner', { name: 'Neoplan Megaliner', era: 'n90', price: 96000, years: '1983–2000', cap: 90, vmax: 100, acc: 1.7, fuel: { tank: 600, use: 42 },
    note: 'Двухэтажный гигант: 15 метров в длину, 4 в высоту, 90 мест. Из четырёх осей поворачиваются три: две передние и последняя.', liveries: ['mega_blue', 'mega_red', 'mega_green'],
    g: { w: 2.5, len: 15, wb: 7.3, more: [-1.4, 5.85], arch: .64, blank: 2.5, fo: 2.65, skirt: .34, floor: .62, belt: 1.18, winTop: 1.84, top: 2.06, crown: .01, wheel: .48,
      front: { prof: [[.34, .12], [.62, 0], [1.02, .04], [1.94, .2], [2.06, .2]], R: .32, bow: .12, dome: .01, glass: [1.02, 1.9], gw: 1.12 },
      rear: { prof: [[.34, .05], [.75, 0], [2.06, .05]], R: .22, bow: .05, dome: .01, glass: [1.36, 1.8], gw: .7 },
      win: { w: 1.45, gap: .07, r: .05, style: 'ribbon', drop: .2 }, door: 'plug', doors: [{ z: 8.78, w: .86 }, { z: 2.0, w: .84 }],
      deck: { skirt: 2.06, floor: 2.14, belt: 2.58, winTop: 3.58, top: 3.64, crown: .36, face: 'deck2', win: { w: 1.6, gap: .06, r: .05, style: 'ribbon' },
        front: { prof: [[2.06, .2], [2.3, .25], [3.64, 1.02]], R: .32, bow: .12, dome: .5, glass: [2.34, 3.6], gw: 1.12 },
        rear: { prof: [[2.06, .05], [2.6, .08], [3.64, .3]], R: .22, bow: .05, dome: .3, glass: [2.66, 3.4], gw: .98 } },
      face: 'megaliner', tail: 'vert', mirrors: 'ear', roof: [{ t: 'hatch', z: 1 }, { t: 'hatch', z: 5 }], seat: '2+2', board: [1.93, 2.06] } });
  put('golazvoyage', { name: 'ГолАЗ-5251 «Вояж»', era: 'y2010', price: 82000, years: '2011–2014', cap: 60, vmax: 100, acc: 2, fuel: { tank: 380, use: 26 },
    note: '53 кресла, панорамное стекло и чёрный клин на лице. «Автобус года» 2013, позже его выпускал ЛиАЗ.', liveries: ['white_pure', 'inter_blue', 'cruise_silver'],
    g: { w: 2.5, len: 12.5, wb: 6.4, fo: 2.7, skirt: .38, floor: 1.12, belt: 1.7, winTop: 2.74, top: 2.98, crown: .22, wheel: .5,
      front: { prof: [[.38, .06], [.7, 0], [1.3, 0], [2.6, .14], [2.98, .2]], R: .26, bow: .1, dome: .12, glass: [1.36, 2.74], gw: 1.15 },
      rear: { prof: [[.38, .05], [.75, 0], [2.98, .08]], R: .2, bow: .04, dome: .12, glass: [1.8, 2.62], gw: .98 },
      win: { w: 1.6, gap: .06, r: .05, style: 'ribbon', drop: .42 }, door: 'plug', doors: [{ z: 8.0, w: .86 }], holds: [hold(1.6), hold(3.2), hold(4.8)],
      face: 'golazvoyage', tail: 'vert', mirrors: 'ear', roof: [{ t: 'ac', z: 1.6, len: 2.8, w: 1.8, h: .22 }, { t: 'hatch', z: 5.4 }], seat: '2+2', board: [2.76, 2.94] } });
  put('aerocoach', { name: 'Аэроэкспресс 1185', era: 'y2020', price: 118000, years: '2020-е', cap: 51, vmax: 100, acc: 2.1, fuel: { tank: 400, use: 25 },
    note: 'Туристический автобус-экспресс до аэропорта: высокий салон, мягкие кресла, две двери и багажник.', liveries: ['aero', 'mostrans', 'mosgortrans'],
    g: { w: 2.55, len: 12, wb: 6.1, fo: 2.6, skirt: .36, floor: 1.2, belt: 1.86, winTop: 2.84, top: 3.06, crown: .24, wheel: .5,
      front: { prof: [[.36, .1], [.7, 0], [1.3, .02], [2.6, .24], [3.06, .4]], R: .32, bow: .14, dome: .16, glass: [1.34, 2.84], gw: 1.16 },
      rear: { prof: [[.36, .08], [.75, 0], [3.06, .14]], R: .26, bow: .06, dome: .14, glass: [1.96, 2.76], gw: .98 },
      win: { w: 1.6, gap: .06, r: .05, style: 'ribbon', drop: .56 }, door: 'plug', doors: [{ z: 7.4, w: .86 }, { z: 3.18, w: .8 }], holds: [hold(1.36), hold(4.4)],
      face: 'aerocoach', tail: 'vert', mirrors: 'ear', roof: [{ t: 'ac', z: 1.4, len: 3.6, w: 1.9, h: .24 }, { t: 'hatch', z: 5.2 }], seat: '2+2', board: [2.86, 3.02], led: '#ffffff' } });
  BUSES.ikarusinter = Object.assign({}, BUSES.ikarus250, { id: 'ikarusinter', name: 'Ikarus 250, дальний рейс', tab: 'missions', mission: 'intercity', price: 0, liveries: ['inter_red'], liveryLocked: true, board: 'Заречный' });
  BUSES.aerobus = Object.assign({}, BUSES.liaz5292n, { id: 'aerobus', name: 'ЛиАЗ-5292 «Аэроэкспресс»', tab: 'missions', mission: 'aero', price: 0, years: 'маршрут 20', liveries: ['aero'], liveryLocked: true, board: 'Аэропорт', note: 'Красный экспресс со звездой: от поезда прямо к самолёту.' });
  BUSES.rzdbus = Object.assign({}, BUSES.kamaz6292, { id: 'rzdbus', name: 'КАМАЗ-6292 «РЖД»', tab: 'missions', mission: 'rzd', price: 0, years: 'вместо поезда', liveries: ['rzd_bus'], liveryLocked: true, badge: 'РЖД', g: Object.assign({}, BUSES.kamaz6292.g, { sign: 'РЖД' }), vest: true, wear: ['#ff7a14'], board: 'Вместо поезда', note: 'Электробус-гармошка в цветах РЖД. Пока чинят рельсы, возит путейцев между станциями.' });
  MISSIONS.rzd = { bus: 'rzdbus', name: 'Автобус РЖД: ремонт путей', letter: 'РЖД', works: true, text: 'Рельсы сняли, поезда стоят. Пока путь не починят, рабочих возит автобус РЖД. Заберите смену на Заводской, высадите половину у Северного вокзала, остальных отвезите на второй участок, к станции Дачная, и верните домой тех, кто отработал.', bar: 'time', time: 600, pay: 2500, bonus: 2500, by: 4, hat: true, wear: ['#ff7a14'],
    steps: [{ at: 'rw1', do: 'on', n: 14, kind: 'Путейцы садятся', sign: 'Ремонт путей' }, { at: 'rw2', do: 'off', kind: 'Первый участок ремонта', keep: 28 }, { at: 'rw3', do: 'off', kind: 'Второй участок ремонта' }, { at: 'rw3', do: 'on', n: 12, kind: 'Смена отработала', sign: 'Домой' }, { at: 'rwm', do: 'off', kind: 'Рабочие дома' }], done: 'Путь починят в срок' };
  MISSIONS.aero = { bus: 'aerobus', name: 'Аэроэкспресс, маршрут 20', letter: '20', text: 'Электричка до аэропорта не идёт, людей везёт автобус. Заберите пассажиров на станции Заводская и на Северном вокзале и доставьте в аэропорт Заречный. В городе не быстрее 60 км/ч, на трассе не быстрее 120, и без рывков.', pay: 1900, bonus: 2200, bar: 'comfort', limit: 60, hwLimit: 120, comfortName: 'Комфорт', by: 3,
    steps: [{ at: 'rw1', do: 'on', n: 10, kind: 'Пассажиры с чемоданами', sign: 'Аэропорт' }, { at: 'rw2', do: 'on', n: 12, kind: 'Пассажиры с поезда', sign: 'Аэропорт' }, { at: 'aero', do: 'off', kind: 'Аэропорт Заречный' }], done: 'Все успели на регистрацию' };
  MISSIONS.intercity = { bus: 'ikarusinter', name: 'Междугородний рейс', letter: '101', text: 'Посадите пассажиров с чемоданами на автовокзале, отвезите в Заречный и вернитесь с обратным рейсом. На посадке и высадке открывайте двери (F) и багажник (R). По дороге будет стоянка у заправки. В городе держитесь не быстрее 70 км/ч, на трассе не быстрее 120, и не дёргайте: от комфорта зависит премия.', pay: 2000, bonus: 2400, bar: 'comfort', limit: 70, hwLimit: 120, comfortName: 'Комфорт', bags: true,
    steps: [{ at: 'term4', do: 'on', n: 12, kind: 'Посадка на рейс', load: 'Пассажиры садятся, багаж в люки…', sign: 'Заречный' }, { at: 'fuel3', do: 'rest', kind: 'Стоянка в пути' }, { at: 'zterm', do: 'off', kind: 'Рейс в Заречный', say: 'zterm' }, { at: 'zterm', do: 'on', n: 10, kind: 'Посадка на обратный рейс', load: 'Пассажиры садятся, багаж в люки…', sign: 'Северный' }, { at: 'fuel4', do: 'rest', kind: 'Стоянка в пути' }, { at: 'term4', do: 'off', kind: 'Обратный рейс', say: 'fin' }], done: 'Рейс выполнен' };
}

/* Своя миссия у каждого обычного автобуса: выбирается в депо там же, где маршрут. by — сколько пассажиров в одной фигурке, keep — сколько остаётся в салоне */
{
  const on = (at, n, kind, o) => Object.assign({ at, do: 'on', n, kind }, o), off = (at, kind, o) => Object.assign({ at, do: 'off', kind }, o), look = (at, kind, text, o) => Object.assign({ at, do: 'look', kind, text, time: 6 }, o), rest = at => ({ at, do: 'rest', kind: 'Стоянка в пути' }), charge = () => ({ at: 'sto1', do: 'charge', kind: 'Зарядка пантографом' });
  const T = (time, pay, bonus) => ({ bar: 'time', time, pay, bonus }), C = (limit, name, pay, bonus, o) => Object.assign({ bar: 'comfort', limit, comfortName: name, pay, bonus }, o), W = { hwLimit: 120 };
  const add = (bus, name, text, base, steps, done, o) => { MISSIONS['x_' + bus] = Object.assign({ bus, own: true, name, text, letter: '★', steps, done, limit: undefined }, base, o); };
  add('paz672', 'Студенты на картошку', 'Осень, весь курс едет в колхоз. Соберите студентов в двух дворах и отвезите за реку, к платформе Дачная: дальше в колхоз их повезёт электричка.', T(430, 700, 700), [on('yE', 9, 'Сбор студентов'), on('yC', 8, 'Второй двор'), off('zplat', 'К электричке в колхоз')], 'Картошка будет убрана');
  add('liaz158', 'Ветераны автопарка', 'Старые водители просятся прокатиться на машине своей молодости. Покажите им площадь Победы и отвезите в парк. Не быстрее 45 км/ч.', C(45, 'Настроение', 800, 900), [on('depot2', 9, 'Посадка ветеранов'), look('victory', 'Площадь Победы', 'Ветераны вспоминают молодость', { flash: true }), off('park', 'Прогулка в парке')], 'Ветераны довольны');
  add('liaz677', 'Первомайская колонна', 'Завод идёт на демонстрацию. Заберите рабочих на площади у цехов, потом жильцов во дворе и высадите всех на площади Победы.', C(50, 'Настроение', 1000, 1100), [on('factory', 12, 'Рабочие садятся'), on('yD', 8, 'Жильцы с флагами'), off('victory', 'На демонстрацию')], 'Колонна в сборе', { by: 3, wear: ['#b3261e', '#d8b24a', '#4f7389'] });
  add('laz699', 'Туристы за реку', 'Группа туристов с чемоданами едет в Заречный. Откройте багажник на посадке, сделайте остановку на трассе и везите мягко.', C(70, 'Комфорт', 1500, 1600, W), [on('term4', 11, 'Посадка туристов', { sign: 'Заречный' }), rest('fuel3'), off('zbus', 'Туристы приехали')], 'Туристы на месте', { bags: true });
  add('paz3205', 'Дачники с рассадой', 'Май, все едут на дачи с ящиками рассады. Два двора, потом платформа Дачная. Рассада вянет, поторопитесь.', T(430, 900, 900), [on('yC', 8, 'Дачники с рассадой'), on('yB', 7, 'Ещё один двор'), off('zplat', 'На дачи')], 'Рассада доехала', { box: true, rush: 'Гони, шеф! Рассада вянет!' });
  add('paz32051', 'Подмена в час пик', 'На кольце сломался автобус. Заберите людей на двух остановках и развезите: почтамт и рынок.', T(330, 900, 1000), [on('cherem', 9, 'Люди ждут'), on('mira2', 8, 'Ещё остановка'), off('post2', 'Первая высадка', { keep: 8 }), off('market', 'Конечная')], 'Все успели на работу', { rush: 'Водитель, жми! На работу опаздываем!' });
  add('paz32053', 'Развозка ночной смены', 'Смена окончена, рабочие хотят домой. Заберите их на заводе и развезите по двум дворам.', T(330, 1000, 1000), [on('factory', 14, 'Смена вышла'), off('yB', 'Первый двор', { keep: 7 }), off('yE', 'Второй двор')], 'Смена дома', { hat: true });
  add('paz3206', 'Лесорубы на делянку', 'Отвезите бригаду к лесу у трассы и заберите тех, кто отработал. Полный привод пригодится на обочине.', T(520, 1100, 1000), [on('yB', 10, 'Бригада садится'), off('fuel3', 'Делянка у «Берёзок»'), on('fuel3', 9, 'Обратная смена'), off('zA', 'Домой в Заречный')], 'Бригады сменились', { hat: true });
  add('ikarus260', 'Фанаты на матч', 'Через двадцать минут начало матча. Соберите болельщиков у вокзала и в Черёмушках и привезите к парку, там стадион.', T(320, 1100, 1200), [on('station2', 10, 'Болельщики'), on('cherem2', 10, 'Болельщики'), off('park', 'К стадиону')], 'Болельщики успели к свистку', { by: 3, wear: ['#c4231d', '#ffffff', '#c4231d'], rush: 'Гони, шеф! Матч без нас начнут!' });
  add('ikarus280', 'Челноки с товаром', 'Челноки приехали с огромными коробками. Заберите их у вокзала и у «Дома быта» и отвезите на рынок до открытия.', T(330, 1200, 1300), [on('station2', 12, 'Челноки грузятся'), on('byt', 8, 'Ещё торговцы'), off('market', 'К рынку')], 'Товар на прилавках', { by: 4, box: true, rush: 'Гони, родной! Рынок вот-вот откроется!' });
  add('ikarus250', 'Дети в лагерь', 'Каникулы! Отвезите школьников с чемоданами в лагерь за рекой. Плавно, не быстрее 70 в городе и 120 на трассе.', C(70, 'Комфорт', 1700, 2000, W), [on('schoolIn', 12, 'Дети садятся', { sign: 'Лагерь' }), rest('fuel3'), off('zA', 'Лагерь в Заречном')], 'Смена в лагере началась', { bags: true, sc: .74 });
  add('paz4230', 'Хор едет на конкурс', 'Школьный хор репетирует в театре, а потом поёт для больницы. Артистам нужен покой: не дёргайте, иначе собьётся дыхание.', C(50, 'Спокойствие', 1100, 1200), [on('school', 12, 'Хор садится'), look('theatre', 'Генеральная репетиция', 'Хор распевается'), off('hosp', 'Концерт для больницы')], 'Хор выступил', { sc: .8 });
  add('paz4234', 'Продавцы на ярмарку', 'Ярмарка вот-вот откроется. Соберите продавцов с коробками в двух дворах и привезите на рынок.', T(360, 1100, 1100), [on('yD', 8, 'Продавцы с товаром'), on('yB', 8, 'Второй двор'), off('market', 'На ярмарку')], 'Ярмарка открылась', { box: true, rush: 'Поднажми! Ярмарка сейчас откроется!' });
  add('liaz5256', 'Студенты на экзамен', 'Экзамен через полчаса. Заберите студентов на двух остановках и привезите к школе № 7: сегодня экзамен принимают там.', T(320, 1200, 1300), [on('cherem2', 12, 'Студенты бегут'), on('hosp2', 10, 'Студенты бегут'), off('school2', 'Экзамен')], 'Все сдали', { by: 3, rush: 'Гоните, пожалуйста! Экзамен через полчаса!' });
  add('liaz6212', 'Автобус вместо электрички', 'Между станциями ремонтируют пути, поезда стоят. Соберите пассажиров на Заводской и Северном вокзале, отвезите по трассе в Заречный, а потом заберите людей обратно.', T(620, 2600, 2400), [on('rw1', 10, 'Пассажиры с электрички'), look('rw2', 'Идёт ремонт путей', 'Слева от платформы сняли рельсы, поезда дальше не идут. Сейчас подойдут пассажиры'), on('rw2', 14, 'Пассажиры с электрички'), off('rw3', 'Первая высадка', { keep: 48 }), off('rw4', 'Конечная станция'), on('rw4', 12, 'Обратный рейс'), off('rwm', 'Конечная')], 'Пассажиры доехали вместо поезда', { by: 4, works: true, bags: true });
  add('nefaz5299', 'Вахта за рекой', 'Отвезите вахту завода на участок в Заречном и не опоздайте к пересменке.', T(400, 1400, 1300), [on('factory', 14, 'Вахта садится'), off('zB', 'Участок в Заречном')], 'Вахта на месте', { by: 2, hat: true, rush: 'Жми, водитель! К пересменке не успеем!' });
  add('nefazcoach', 'Артисты на гастролях', 'Труппа театра едет в Заречный: костюмы в багажник, артистов в салон. На трассе стоянка.', C(70, 'Комфорт', 1900, 2000, W), [on('theatre', 11, 'Артисты и костюмы', { sign: 'Гастроли' }), rest('fuel3'), off('zbus', 'Гастроли')], 'Гастроли начались', { bags: true });
  add('paz3204', 'День донора', 'Доноров надо привезти в больницу и вернуть домой. После сдачи крови людям нужен покой.', C(50, 'Самочувствие', 1200, 1300), [on('yE', 8, 'Доноры садятся'), on('yD', 6, 'Второй двор'), look('hosp', 'Больница', 'Доноры сдают кровь', { time: 8 }), off('yC', 'Домой')], 'Кровь сдана, доноры дома');
  add('paz320412', 'Юные пловцы', 'Соберите детей в двух дворах и отвезите в парк, там бассейн. Дёргать нельзя.', C(50, 'Комфорт', 1200, 1300), [on('yC', 8, 'Дети садятся'), on('yD', 8, 'Второй двор'), off('park', 'В бассейн')], 'Тренировка началась', { sc: .72 });
  add('vector', 'Экспресс для офиса', 'Утренний экспресс: два двора и сразу торговый центр. Опоздаете, и всех оштрафуют.', T(330, 1300, 1400), [on('yC', 9, 'Сотрудники'), on('yD', 9, 'Сотрудники'), off('mall', 'В офис')], 'Никто не опоздал', { rush: 'Побыстрее, пожалуйста! Опоздаем, и всех оштрафуют!' });
  add('liaz5292', 'Ночь музеев', 'Провезите гостей города мимо площади Победы и кинотеатра к театру. Медленно и плавно.', C(45, 'Впечатления', 1500, 1700), [on('station', 14, 'Гости садятся'), look('victory', 'Площадь Победы', 'Гости фотографируют', { flash: true }), look('cinema', 'Кинотеатр «Заря»', 'Гости фотографируют', { flash: true }), off('theatre', 'Театр')], 'Гости в восторге', { by: 3 });
  add('liaz6213', 'После большого концерта', 'Концерт кончился, у театра толпа. Увезите всех: сначала автостанция, потом Черёмушки.', T(400, 1600, 1700), [on('theatre', 18, 'Толпа после концерта'), off('station', 'Первая высадка', { keep: 36 }), off('cherem2', 'Конечная')], 'Толпа разъехалась', { by: 4 });
  add('liaz4292', 'Социальный рейс', 'Отвезите пожилых людей из дворов в поликлинику. Не быстрее 45 км/ч и без рывков.', C(45, 'Комфорт', 1400, 1500), [on('yE', 8, 'Пассажиры садятся'), on('yD', 7, 'Второй двор'), off('clinic', 'Поликлиника')], 'Все попали к врачу');
  add('kamaz5299', 'Хоккейная команда', 'Команда с формой едет на вокзал, поезд ждать не будет.', T(320, 1400, 1500), [on('park', 13, 'Команда грузится'), look('mall', 'Торговый центр', 'Берут запасные клюшки', { time: 5 }), off('station', 'К поезду')], 'Команда успела на поезд', { by: 2, box: true, wear: ['#1c4a8c', '#1c4a8c', '#ffffff'], rush: 'Гони, шеф! Поезд ждать не будет!' });
  add('kamaz5299n', 'Пересменка на заводе', 'Привезите вечернюю смену с автовокзала на завод и сразу заберите дневную.', T(380, 1500, 1500), [on('term3', 12, 'Вечерняя смена'), off('factory', 'К цехам'), on('factory', 12, 'Дневная смена'), off('station2', 'К вокзалу')], 'Смены поменялись', { by: 3, hat: true });
  add('golazcruise', 'Экскурсия в два города', 'Туристы хотят увидеть всё: площадь Победы, театр и Заречный. Чемоданы в багажник (R), на трассе стоянка, и никаких рывков.', C(70, 'Впечатления', 2100, 2200, W), [on('term4', 12, 'Туристы с чемоданами', { sign: 'Экскурсия' }), look('victory', 'Площадь Победы', 'Туристы фотографируют', { flash: true }), look('theatre', 'Театр', 'Экскурсовод рассказывает', { flash: true }), rest('fuel3'), off('zbus', 'Заречный')], 'Экскурсия удалась', { bags: true });
  add('golaz6228', 'Большая смена в Заречный', 'Две бригады завода едут работать за реку. Заберите первую у цехов, вторую на автовокзале и отвезите в Заречный. Автобус длинный, на поворотах берите шире.', T(480, 2200, 2200), [on('factory', 14, 'Первая бригада'), on('term4', 12, 'Вторая бригада', { sign: 'Заречный' }), off('zbus', 'Смена в Заречном')], 'Все на рабочих местах', { by: 2, hat: true });
  add('megaliner', 'Фан-клуб едет на концерт', 'Фанаты заняли оба этажа и едут в Заречный на концерт любимой группы. На трассе стоянка. Автобус высокий, в поворотах не разгоняйтесь.', C(70, 'Настроение', 2400, 2500, W), [on('term4', 16, 'Фанаты садятся', { sign: 'На концерт' }), on('rw2', 12, 'Ещё фанаты'), rest('fuel3'), off('zterm', 'К концертному залу')], 'Концерт начинается', { by: 3 });
  add('golazvoyage', 'Успеть к поезду', 'Группа опаздывает на поезд, который уходит из Заречного. Заберите людей с багажом на автовокзале и на Северном вокзале и везите к Заречному вокзалу.', T(470, 2300, 2300), [on('term4', 10, 'Пассажиры с багажом', { sign: 'К поезду' }), on('rw2', 8, 'Ещё пассажиры'), off('rw4', 'К поезду')], 'Все успели на поезд', { bags: true, rush: 'Гоните! Поезд без нас уйдёт!' });
  add('aerocoach', 'Успеть на рейс', 'Пассажиры сошли с поезда на Северном вокзале, регистрация скоро закроется. Довезите их с чемоданами в аэропорт Заречный, заберите прилетевших и отвезите к поезду. На переезде ждите, пока поднимется шлагбаум.', T(400, 2500, 2500), [on('rw2', 12, 'Пассажиры с чемоданами', { sign: 'Аэропорт' }), off('aero', 'Вылет'), on('aero', 10, 'Прилетевшие', { sign: 'Вокзал' }), off('rw4', 'К поезду')], 'Никто не опоздал на рейс', { by: 2, bags: true, rush: 'Скорее! Регистрация закрывается!' });
  add('kamaz6290', 'Водород на испытаниях', 'Инженеры проверяют водоробус перед выходом на линию. Заберите их у завода, пройдите трассу и привезите в Заречный. Плавно: приборы всё записывают.', C(70, 'Точность замеров', 2300, 2400, W), [on('factory', 9, 'Инженеры с приборами'), look('fuel3', 'Замер на трассе', 'Инженеры снимают показания', { time: 8 }), off('zbus', 'Отчёт в Заречном')], 'Испытания пройдены');
  add('kamaz52222', 'Парад электробусов', 'Город показывает новые электробусы. Посадите гостей у автопарка, проедьте площадь Победы и кинотеатр, зарядитесь и закончите у торгового центра.', C(45, 'Впечатления', 2300, 2500), [on('depot2', 14, 'Гости парада'), look('victory', 'Площадь Победы', 'Гости снимают на телефоны', { flash: true }), look('cinema', 'Кинотеатр', 'Зрители машут', { flash: true }), charge(), off('mall', 'Финиш парада')], 'Парад прошёл красиво', { by: 2 });
  add('kamaz52222a', 'Город едет на концерт', 'Вечером концерт на площади Победы. Соберите зрителей в Черёмушках и у вокзала, зарядитесь и привезите всех к началу.', T(430, 2400, 2400), [on('cherem2', 14, 'Зрители садятся'), on('station2', 14, 'Ещё зрители'), charge(), off('victory', 'На концерт')], 'Концерт начался вовремя', { by: 4, rush: 'Поднажмите! Концерт вот-вот начнётся!' });
  add('kamaz6299', 'Большая эвакуация рынка', 'На рынке отключили свет. Вывезите людей на две остановки, пока не началась давка.', T(330, 1700, 1700), [on('market', 18, 'Люди садятся'), off('school', 'Первая высадка', { keep: 36 }), off('hosp', 'Конечная')], 'Все вывезены', { by: 4, rush: 'Скорее, скорее! Увозите нас отсюда!' });
  add('citymax', 'Пресс-тур', 'Журналисты снимают новый автобус. Покажите им завод и площадь Победы, ведите красиво.', C(50, 'Впечатления', 1700, 1800), [on('term3', 11, 'Журналисты садятся'), look('factory', 'Съёмка на заводе', 'Журналисты снимают цеха', { flash: true }), look('victory', 'Площадь Победы', 'Журналисты снимают автобус', { flash: true }), off('mall', 'Пресс-конференция')], 'Репортаж вышел');
  add('liaz5292n', 'Городской марафон', 'Бегуны опаздывают на старт. Заберите их у автопарка и у вокзала и привезите на площадь Победы.', T(340, 1700, 1700), [on('depot2', 12, 'Бегуны'), on('station2', 10, 'Бегуны'), off('victory', 'К старту')], 'Марафон стартовал', { by: 3, wear: ['#ff7a14', '#27c26a', '#2f9fe6', '#f3d02a'], rush: 'Жми! Старт без нас дадут!' });
  add('kamaz6282', 'Тихий утренний рейс', 'Жители просят не шуметь. Заберите людей во дворе, подзарядитесь под пантографом на АЗС и отвезите всех на рынок.', C(50, 'Тишина', 1800, 1900), [on('yC', 12, 'Жильцы садятся'), charge(), off('market', 'К рынку')], 'Двор даже не проснулся', { by: 2 });
  add('kamaz6292', 'Электробус вместо трамвая', 'Трамвай встал. Заберите пассажиров у автостанции, зарядитесь на ходу и довезите до больницы.', T(430, 2000, 2000), [on('station', 18, 'Пассажиры трамвая'), charge(), off('gagarin', 'Первая высадка', { keep: 36 }), off('hosp', 'Конечная')], 'Трамвай больше не нужен', { by: 4 });
}

{ // сюжеты 4, 5, 6 и 7: автобусы и главы
  const st = (k, id, from, year, city, liv, name, board, title, text, pay, night) => { const F = BUSES[from]; BUSES[id] = ext(F, { id, tab: 'story', mission: 'story' + k, city, price: 0, years: `Сюжет, глава ${k % 10}: ${year} год`, liveries: [liv || F.liveries[0]], liveryLocked: true, name, board }); MISSIONS['story' + k] = { bus: id, story: true, night: !!night, name: title, text, pay, year }; };
  st(41, 's4a', 'paz3204', 2015, 'y2010', '', 'ПАЗ-3204, переезд', 'Служебный', 'Глава 1. Переезд', 'Весна 2015 года. У вас с Ниной первая своя квартира у самой конечной. Грузовик дорогой, зато автобус свой.', 1000, 0);
  st(42, 's4b', 'vector', 2016, 'y2010', '', 'Вектор и безбилетник', 'Светлогорск', 'Глава 2. Безбилетник', 'Осень 2016 года. Обычный рейс, обычный вторник. Только на остановке кто-то сидит уже третий день…', 1000, 0);
  st(43, 's4c', 'liaz5292', 2018, 'y2010', '', 'ЛиАЗ, годовщина', 'Светлогорск', 'Глава 3. Тишина', 'Октябрь 2018 года, дождь. Вчера вы забыли позвонить домой. Нина не кричала, она сказала одно слово…', 1200, 0);
  st(44, 's4d', 'pazschool', 2019, 'y2010', 'school', 'Субботний автобус', 'Дети', 'Глава 4. Суббота', 'Весна 2019 года. По субботам вы с Ниной возите ребят из детского дома: то в кино, то в парк. Казалось бы, обычная суббота…', 1300, 0);
  st(45, 's4e', 'citymax', 2020, 'y2020', 'white_pure', 'Citymax, 1 сентября', 'Кольцевой', 'Глава 5. Снова первое сентября', '1 сентября 2020 года. Маршрут тот же, что в первую смену. Только волнуетесь вы почему-то сильнее…', 1500, 0);
  st(46, 's4f', 'golazvoyage', 2022, 'y2020', '', '«Вояж», вся семья', 'Служебный', 'Глава 6. Суп на плите', 'Лето 2022 года. Маме восемьдесят, она живёт в Заречном. Собрать нужно всех, а это сложнее, чем кажется…', 1800, 0);
  st(51, 's5a', 'kamaz6282', 2026, 'y2020', '', 'Ночной электробус', 'Ночной', 'Глава 1. Серый плащ', 'Октябрь 2026 года. Новый ночной маршрут, вы и Дима. По ночам ездят только те, кому очень надо…', 1200, 1);
  st(52, 's5b', 'liaz4292', 2026, 'y2020', '', '«Жигули», поиски', '', 'Глава 2. Не ищите', 'Ноябрь 2026 года. Тася хлопнула дверью и оставила три загадки. Стрелок нет: думайте, как думает она.', 1300, 1);
  st(53, 's5c', 'paz672', 2026, 'y2020', 'bort07', 'Борт 07, ночная смена', 'Служебный', 'Глава 3. Так надо', 'Конец ноября 2026 года. Дядя Коля просит вывести в ночь борт 07. Зачем, не объясняет…', 1400, 1);
  st(54, 's5d', 'liaz5292n', 2026, 'y2020', '', 'ЛиАЗ, на вокзал', 'Вокзал', 'Глава 4. Чемодан', 'Декабрь 2026 года. В коридоре второй день стоит чемодан, и никто не говорит об этом вслух…', 1400, 0);
  st(55, 's5e', 'paz3206', 2026, 'y2020', 'crew', 'ПАЗ 4×4, вторая метель', 'Служебный', 'Глава 5. Метель, часть вторая', '29 декабря 2026 года. Метель, какой не было двадцать лет, и звонок от брата…', 1700, 0);
  st(56, 's5f', 'citymax', 2026, 'y2020', 'newyear', 'Новогодний Citymax', 'Ночной', 'Глава 6. Без двадцати двенадцать', '31 декабря 2026 года. Последний рейс года. Собрать всех своих и успеть на площадь до полуночи.', 2500, 1);
  st(61, 's6a', 'vector', 2027, 'y2020', '', 'Вектор и реставраторы', 'Служебный', 'Глава 1. Журнал', 'Март 2027 года. Метро готовит парад поездов. Самый первый вагон много лет стоит под брезентом…', 1500, 0);
  st(62, 's6b', 'citymax', 2027, 'y2020', 'white_pure', 'Citymax, учебный день', 'Служебный', 'Глава 2. Стажёр', 'Конец марта 2027 года. Нина с утра говорит вам «вы», а дядя Коля под землю не ходит. Почему, не объясняет…', 1600, 0);
  st(63, 's6c', 'liaz5292n', 2027, 'y2020', '', 'ЛиАЗ вместо метро', 'Вместо метро', 'Глава 3. Мокрый мост', 'Апрель 2027 года. Ливень закрыл мост, и людей под землёй заменяет автобус. И это только начало дня…', 1700, 0);
  st(64, 's6d', 'kamaz6282', 2027, 'y2020', '', 'Ночной электробус', 'Ночной', 'Глава 4. Последний поезд', 'Конец апреля 2027 года, скоро полночь. Последний поезд не ездит по расписанию: он ждёт опоздавших…', 1700, 1);
  st(65, 's6e', 'paz3204', 2027, 'y2020', '', 'ПАЗ-3204, экзамен', 'Служебный', 'Глава 5. Шкафчик номер семь', 'Начало мая 2027 года. На кухонном столе лежит ключ с биркой «7». Но сначала экзамен…', 1800, 0);
  st(66, 's6f', 'liaz158', 2027, 'y2020', '', 'ЛиАЗ-158 из музея', 'Служебный', 'Глава 6. Четырнадцатое октября', '9 мая 2027 года. Дядя Коля просит прогнать старый автобус. Куда, не говорит…', 2000, 0);
  st(67, 's6g', 'paz672', 2027, 'y2020', 'bort07', 'Борт 07 едет на парад', 'На парад', 'Глава 7. Смену принял', '15 мая 2027 года. Парад поездов от типа «А» до «Москвы-2026». Борт 07 блестит, а место справа от водителя пока пустое…', 3000, 0);
  st(71, 's7a', 'paz3204', 2015, 'y2010', '', 'ПАЗ-3204, контролёр', 'Кольцевой', 'Глава 1. Жетон', '1 октября 2015 года. Рука в гипсе, за руль нельзя. Автобус ведёт дядя Коля, а вам выдали жетон, и без вашего сигнала никто никуда не едет…', 1500, 0);
  st(72, 's7b', 'liaz5292', 2015, 'y2010', '', 'ЛиАЗ, час пик', 'Рынок', 'Глава 2. Заяц', 'Октябрь 2015 года, час пик. В салоне четверо без билета, и один из них смотрит на вас подозрительно радостно…', 1600, 0);
  st(73, 's7c', 'vector', 2015, 'y2010', '', 'Вектор, проверка', 'Кольцевой', 'Глава 3. Липовый проездной', 'Середина октября 2015 года. За неделю девять одинаковых проездных, и в каждом одна и та же странность…', 1700, 0);
  st(74, 's7d', 'paz320412', 2015, 'y2010', '', 'ПАЗ-4234, последний рейс', 'Черёмушки', 'Глава 4. Не поеду', 'Конец октября 2015 года, ночь, мокрый снег. Все вышли, вы даёте сигнал, а автобус стоит…', 1800, 1);
  st(75, 's7e', 'paz3204', 2015, 'y2010', '', 'ПАЗ-3204, два звонка', 'Площадь Победы', 'Глава 5. Два звонка', '30 октября 2015 года, пятница, рынок. Сегодня главное никуда не спешить и вести себя как обычно…', 2200, 0);
}

{ // порядок в депо: сначала эпоха города, внутри эпохи год начала выпуска (у миссий год базовой модели)
  const base = { s7a: 2007, s7b: 2003, s7c: 2015, s7d: 2010, s7e: 2007, s6a: 2015, s6b: 2021, s6c: 2018, s6d: 2018, s6e: 2007, s6f: 1959, s6g: 1967, s4a: 2007, s4b: 2015, s4c: 2003, s4d: 2000, s4e: 2021, s4f: 2011, s5a: 2018, s5b: 2015, s5c: 1967, s5d: 2018, s5e: 1995, s5f: 2021, s2a: 2001, s2b: 2003, s2c: 1995, s2d: 2010, s2e: 2018, s2f: 2015, s3a: 2023, s3b: 1967, s3c: 1973, s3d: 2000, s3e: 2000, s3f: 1995, s3g: 1967, paz07: 1967, paz07b: 1967, paz07c: 2000, paz07d: 2010, paz07e: 2021, paz07f: 2022, paz07g: 2023, pazlearn: 1967, pazpost: 2000, pazcash: 1989, pazschool: 2000, pazcrew: 1995, pazwork: 2003, pazritual: 1989, pazwed: 2010, pazmed: 2000, pazpolice: 2000, pazconvoy: 2000, pazmchs: 1995, pazfire: 1989, paztour: 2015 };
  const since = b => base[b.id] || +(/\d{4}/.exec(b.years) || [0])[0] || ERAS[b.era].year;
  const L = Object.values(BUSES).sort((a, b) => ERAS[a.city || a.era].year - ERAS[b.city || b.era].year || since(a) - since(b));
  for (const b of L) { delete BUSES[b.id]; BUSES[b.id] = b; }
}

/* Миссия открыта тем, у кого уже есть автобус этой модели: спецверсию отдельно покупать не нужно */
for (const [id, base] of Object.entries({ s7a: 'paz3204', s7b: 'liaz5292', s7c: 'vector', s7d: 'paz320412', s7e: 'paz3204', s6a: 'vector', s6b: 'citymax', s6c: 'liaz5292n', s6d: 'kamaz6282', s6e: 'paz3204', s6f: 'liaz158', s6g: 'paz672', s4a: 'paz3204', s4b: 'vector', s4c: 'liaz5292', s4d: 'paz32053', s4e: 'citymax', s4f: 'golazvoyage', s5a: 'kamaz6282', s5b: 'liaz4292', s5c: 'paz672', s5d: 'liaz5292n', s5e: 'paz3206', s5f: 'citymax', s2a: 'paz4230', s2b: 'paz4234', s2c: 'paz3206', s2d: 'paz320412', s2e: 'kamaz6282', s2f: 'vector', s3a: 'citymax', s3b: 'paz672', s3c: 'ikarus280', s3d: 'paz32053', s3e: 'paz32053', s3f: 'paz3206', s3g: 'paz672', paz07: 'paz672', paz07b: 'paz672', paz07c: 'paz32053', paz07d: 'paz320412', paz07e: 'paz3206', paz07f: 'paz672', paz07g: 'citymax', pazpost: 'paz32053', pazschool: 'paz32053', pazmed: 'paz32053', pazpolice: 'paz32053', pazconvoy: 'paz32053', pazcrew: 'paz3206', pazmchs: 'paz3206', pazritual: 'paz3205', pazcash: 'paz3205', pazfire: 'paz3205', pazwork: 'paz4234', pazwed: 'paz320412', paztour: 'vector', ikarusinter: 'ikarus250', aerobus: 'liaz5292n', rzdbus: 'kamaz6292' })) BUSES[id].base = base;
/* Личные машины дяди Вани: только для прогулки, без маршрутов и заданий */
{
  const own = (id, o) => { BUSES[id] = Object.assign({ id, tab: 'walk', car: true, era: 'ussr', price: 0, cap: 0, engine: 'diesel', clean: true, liveries: [], g: { roof: [], doors: [] } }, o); };
  own('zhiguli', { name: '«Жигули»', years: 'ВАЗ-2106, 1976–2006', vmax: 145, acc: 2.6, fuel: { tank: 39, use: 9 }, note: 'Та самая «шестёрка» с четырьмя фарами. Простая, лёгкая и вёрткая.' });
  own('volga', { name: '«Волга»', years: 'ГАЗ-24, ГАЗ-31105, Volga C50', vmax: 145, acc: 2.4, fuel: { tank: 55, use: 10 }, note: 'Меняется вместе с городом: до двухтысячных ГАЗ-24, потом ГАЗ-31105, а в самом свежем году новая Volga C50 2026 года.' });
  own('kalina', { name: '«Калина»', years: 'Lada Kalina, 2006–2018', vmax: 160, acc: 2.8, fuel: { tank: 50, use: 8 }, note: 'Короткий и высокий хэтчбек. Легко помещается в любом дворе.' });
  own('granta', { name: '«Гранта»', years: 'Lada Granta, с 2011 года', vmax: 165, acc: 2.8, fuel: { tank: 50, use: 8 }, note: 'Простой современный седан. Таких в городе больше всего.' });
  own('niva', { name: '«Нива»', years: 'ВАЗ-2121, трёхдверная, с 1977 года', vmax: 130, acc: 2.5, awd: true, fuel: { tank: 42, use: 11 }, drive: 'полный', note: 'Личная машина дяди Вани. Полный привод: по траве и обочине едет почти как по дороге.' });
}
/* Главы сюжетов, где дядя Ваня едет на своей машине: own — какая машина, paint — её цвет */
{
  const own = (k, id, car, paint, name, year, m) => { const F = BUSES[car]; BUSES[id] = Object.assign({}, F, { id, own: car, base: car, paint, tab: 'story', mission: 'story' + k, era: 'y2020', city: 'y2020', cap: 4, years: `Сюжет, глава ${k % 10}: ${year} год`, liveries: ['white_pure'], liveryLocked: true, name, board: '' }); delete BUSES[id].car; if (m) MISSIONS['story' + k] = Object.assign({ bus: id, story: true }, m); };
  own(36, 's3f', 'niva', '', '«Нива», ночная вылазка', 2025); own(52, 's5b', 'zhiguli', 'cherry', '«Жигули», поиски', 2026);
  own(68, 's6h', 'volga', 'black', '«Волга», эпилог', 2027, { name: 'Глава 8. Место номер один', text: 'Июнь 2027 года, воскресенье. Первый выходной за очень долгое время. А вы опять заводите мотор…', pay: 2500 });
}
/* Новогодние ливреи: гирлянда у всех электробусов, две зимние у всех городских и междугородних */
for (const b of Object.values(BUSES)) if (!b.car && !b.mission && !b.liveryLocked && !b.g.cargo && b.liveries[0] !== 'aero') b.liveries = b.liveries.concat(b.engine === 'electric' ? ['ny_lights'] : [], ['ny_frost', 'ny_forest']);
for (const k of ['x_paz32053', 'x_liaz5292']) MISSIONS[k].night = true; // «Развозка ночной смены» и «Ночь музеев» идут ночью
/* Номер версии, который видно в меню. Сборка сайта сверяет его со своим */
const VERSION = '3.0.1';
/* трасса стала длиннее на километр: на каждый проезд по ней добавлено 40–50 секунд */
for (const [k, was, now] of [['police', 345, 390], ['rzd', 600, 700], ['x_paz672', 430, 480], ['x_paz3205', 430, 475], ['x_paz3206', 520, 570], ['x_liaz6212', 620, 720], ['x_nefaz5299', 400, 445], ['x_golaz6228', 480, 520], ['x_golazvoyage', 470, 510], ['x_aerocoach', 400, 440]]) if (MISSIONS[k].time === was) MISSIONS[k].time = now; else console.error('время миссии', k, MISSIONS[k].time);
for (const m of Object.values(MISSIONS)) for (const s of m.steps || []) if (s.do === 'rest') s.at = { fuel3: 'park3', fuel4: 'park4' }[s.at] || s.at;
window.CFG = { VERSION, low: s => s.replace(/^Двор: /, 'двор, '), ERAS, eraOf, NIGHT_PAY: 1.5, LIVERIES, BUSES, TABS, STOPS, ROUTES, PADS, PLATS, PLACES, MISSIONS, STO_PRICE: 14,
  START_MONEY: 2500, FULL_RANGE: 12400, FUEL_PRICE: 9, REPAIR_PRICE: 22, SPEED_LIMIT: 60, HW_LIMIT: 120,
  LIVERY_PRICE: 100, REPAINT_PRICE: 200 };
})();
