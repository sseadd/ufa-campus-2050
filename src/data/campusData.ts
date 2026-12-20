import type {
  AlphaLevelId,
  AlphaTowerLevel,
  CampusGeoJson,
  Coordinates,
  FutureObject,
  LabInfo,
  MartenEasterEgg,
  QuizProfile,
  QuizQuestion,
  RouteTrack,
  TowerInfo,
} from '../types/campus';
import district from './ufa.geojson?raw';
import { arc, offset, oval, petal, rectangle } from './mapGeometry';

/** [долгота, широта] — центр кампуса, ул. Заки Валиди, 32/2 */
export const CAMPUS_CENTER: [number, number] = [55.9255, 54.7186];

export const CAMPUS_ADDRESS = 'г. Уфа, ул. Заки Валиди, 32/2';

export const MARTEN_IDS: readonly string[] = [
  'marten-1',
  'marten-2',
  'marten-3',
  'marten-4',
  'marten-5',
];

/**
 * Координаты башен схематичны: расположены дугой вокруг центра кампуса
 * (не геодезическая съёмка). Вузы-резиденты указаны только там, где их
 * называет проверенная фактура (SPEC, раздел 3.2).
 */
export const TOWERS: TowerInfo[] = [
  {
    id: 'tower-alpha',
    name: 'Альфа',
    floors: 29,
    heightUnits: 3.4,
    profile: 'Высотная доминанта комплекса; междисциплинарный хаб и смотровая обсерватория',
    universities: [],
    schoolPrograms: ['На макете сравните высоту «Альфы» с остальными шестью башнями.'],
    future2050: 'Под куполом наблюдают Солнце и сверяют освещённость с выработкой фасадов. Соседняя площадка принимает дроны с образцами. Дальше образцы передают по крытым галереям.',
    coordinates: [55.9258, 54.7192],
  },
  {
    id: 'tower-mendeleev',
    name: 'Менделеев',
    floors: 26,
    heightUnits: 3.05,
    profile: 'Химия, новые материалы и нефтехимические технологии',
    universities: ['УГНТУ', 'УУНиТ'],
    schoolPrograms: [],
    future2050: 'Химики УГНТУ и УУНиТ сравнивают покрытия для солнечных панелей после зимы. По галерее в «Вернадский» передают образцы и данные о том, как меняется прозрачность стекла.',
    coordinates: [55.9266, 54.7188],
  },
  {
    id: 'tower-tsiolkovsky',
    name: 'Циолковский',
    floors: 24,
    heightUnits: 2.82,
    profile: 'Аэрокосмические системы, двигателестроение и беспилотная авиация',
    universities: [],
    schoolPrograms: [],
    future2050: 'Инженеры беспилотной авиации испытывают доставку на крышу «Альфы». Один и тот же груз отправляют дроном и по скай-мостику, затем сравнивают время в пути и расход энергии.',
    coordinates: [55.9270, 54.7180],
  },
  {
    id: 'tower-vernadsky',
    name: 'Вернадский',
    floors: 21,
    heightUnits: 2.47,
    profile: 'Экология, геоинформатика, климат и устойчивое развитие',
    universities: [],
    schoolPrograms: ['Изучите на карте рельеф склона и проследите путь дождевой воды к Белой.'],
    future2050: 'Экологи наносят на карту температуру озеленённых и открытых участков фасада. Вместе с коллегами из «Менделеева» проверяют, где растения снижают нагрев стекла без потери выработки.',
    coordinates: [55.9266, 54.7172],
  },
  {
    id: 'tower-avicenna',
    name: 'Авиценна',
    floors: 18,
    heightUnits: 2.13,
    profile: 'Биомедицина, фармацевтика и цифровое здравоохранение',
    universities: ['БГМУ'],
    schoolPrograms: [],
    future2050: 'Студенты БГМУ сравнивают температуру и влажность в жилых модулях с разным затенением. По галерее проходят в соседние башни и повторяют замеры у озеленённых фасадов.',
    coordinates: [55.9258, 54.7166],
  },
  {
    id: 'tower-al-farabi',
    name: 'Аль-Фараби',
    floors: 15,
    heightUnits: 1.78,
    profile: 'Математика, искусственный интеллект, цифровая экономика и гуманитарные науки',
    universities: [],
    schoolPrograms: [],
    future2050: 'Математики строят почасовой прогноз выработки семи фасадов. Сопоставляют его с расходом энергии на освещение галерей и обогрев оранжерей, чтобы оценить нагрузку на сеть.',
    coordinates: [55.9250, 54.7164],
  },
  {
    id: 'tower-aristotle',
    name: 'Аристотель',
    floors: 10,
    heightUnits: 1.2,
    profile: 'Открытые лектории, проектные мастерские и образовательные программы для школьников',
    universities: [],
    schoolPrograms: ['В мастерской можно собрать макет фасада и сравнить освещённость у окон.'],
    future2050: 'Школьники проходят по галерее до «Авиценны» и отмечают, где растения затеняют окна. В мастерской сравнивают замеры освещённости с выработкой панелей и собирают макет фасада.',
    coordinates: [55.9242, 54.7170],
  },
];

// Проектные решения 2050 года. Количество переходов следует из открытой дуги макета.
export const CAMPUS_ENGINEERING = [
  {
    id: 'facades',
    label: 'Энергофасады',
    title: 'Энергогенерирующие фасады семи башен',
    focus: 'Рассмотреть панели',
    towers: ['tower-mendeleev', 'tower-al-farabi'],
    structure: 'Прозрачные фотоэлектрические модули занимают часть остекления между пилонами. На соседних участках крепятся шпалеры с растениями. Для каждого фасада подбирают шаг озеленения: листья должны затенять помещения, сохраняя свет на фотоэлементах.',
    study: 'Студенты УГНТУ и УУНиТ сравнивают покрытия стекла на одинаково ориентированных участках. Школьники с педагогами БГПУ измеряют освещённость у окна. По этим данным можно выбрать стекло, которое вырабатывает ток и пропускает достаточно света для занятий.',
    metric: 'до 65 %',
    effect: 'Это целевая доля годового потребления электроэнергии комплекса. Для проверки берут меньшую из двух величин за каждый час: выработку фасадов и расход кампуса. Сумму за год делят на годовое потребление. Расчёт без накопителей учитывает короткий зимний день в Уфе.',
  },
  {
    id: 'bridges',
    label: 'Скай-мостики',
    title: 'Стеклянные галереи между башнями',
    focus: 'Рассмотреть переход',
    towers: ['tower-avicenna', 'tower-aristotle'],
    structure: 'Тёплые крытые переходы соединяют соседние лепестки на одном уровне. Нагрузку от пролёта принимает каркас башен. Подвижная опора на одном конце компенсирует температурное расширение и небольшие смещения корпусов. У входов нужны противопожарные двери.',
    study: 'Из «Аристотеля» школьная группа проходит в «Авиценну» на занятие со студентами БГМУ. Исследователи переносят приборы между лабораториями без выхода на мороз. Для кампуса на 4 300+ студентов и учёных это ещё и второй путь между корпусами помимо общего стилобата.',
    metric: '6 переходов',
    effect: 'Галереи связывают все 7 башен по дуге. Из «Менделеева» в «Циолковский» через «Альфу» — два пролёта и ни одного спуска в стилобат. Время в пути можно сравнить с маршрутом через основание, отдельно учитывая ожидание лифта.',
  },
  {
    id: 'roof',
    label: 'Крыша «Альфы»',
    title: 'Солнечная обсерватория и дрон-порт',
    focus: 'Подняться к куполу',
    towers: ['tower-alpha', 'tower-tsiolkovsky'],
    structure: 'На крыше 29-этажной «Альфы» под куполом размещён солнечный телескоп. Его опора изолирована от вибраций автономной посадочной площадки. Для точных наблюдений и испытаний беспилотных авиационных систем (БАС) выделяют разное время.',
    study: 'Школьники изучают снимки Солнца, а студенты УУНиТ сравнивают показания датчика освещённости с мощностью фасадных панелей. Команда «Циолковского» проверяет, когда экспресс-доставка образцов между лабораториями по воздуху быстрее передачи по галерее.',
    metric: '2 способа доставки',
    effect: 'Для одинакового груза учитывают весь путь от выдачи до приёмки, включая подъём на крышу. Сравнивают минуты на доставку и ватт-часы на рейс. Доля рейсов без участия оператора покажет степень автономности дрон-порта. При сильном ветре остаётся крытый путь.',
  },
  {
    id: 'terraces',
    label: 'Эко-стилобат',
    title: 'Трёхэтажный стилобат и каскадные оранжереи',
    focus: 'Рассмотреть террасы',
    towers: ['tower-vernadsky'],
    structure: 'На эксплуатируемой зелёной кровле дренаж собирает дождевую воду и направляет её через растительный биофильтр в бак для полива. Оранжереи спускаются по склону к Белой. Зимой тепловой насос передаёт им тепло грунта через замкнутый контур геотермального теплообмена.',
    study: 'В круглогодичных оранжереях студенты «Вернадского» сравнивают влажность почвы на разных уступах склона. Школьники вместе с педагогами БГПУ ведут журнал полива и по расходу воды определяют, на сколько дней хватает запаса после дождя.',
    metric: 'кВт·ч и м³',
    effect: 'За сезон измеряют, сколько кВт·ч тепла оранжереи получили на каждый кВт·ч электричества, затраченный на отопление. Доля автономного полива — объём использованной дождевой воды в м³, делённый на весь объём воды для полива.',
  },
] as const;

export type EngineeringTopic = (typeof CAMPUS_ENGINEERING)[number]['id'];

export const CAMPUS_SHUTTLE = {
  title: 'Беспилотные электро-шаттлы у стилобата',
  description: 'Три машины на макете показывают, как шаттлы могут подвозить пассажиров к входу под аркой. Кольцо условно обозначает движение у кампуса. В этом ракурсе камера следует за одной машиной.',
};

export const IQ_PARK: TowerInfo = {
  id: 'iq-park',
  name: 'IQ-парк',
  floors: 7,
  heightUnits: 1.0,
  profile: 'Семиэтажный корпус первой очереди: более 20 молодёжных лабораторий',
  universities: ['УУНиТ', 'БГМУ', 'УГНТУ', 'БГПУ'],
  schoolPrograms: [],
  future2050: 'Кольцо электро-шаттлов свяжет улицу Заки Валиди со сквером Мустая Карима и набережной Белой.',
  coordinates: [55.9255, 54.7186],
};

export const GENOME_CENTER: TowerInfo = {
  id: 'genome-center',
  name: 'Геномный центр',
  floors: 5,
  heightUnits: 0.8,
  profile: 'Ул. Заки Валиди, 32/2Б. Здесь изучают генетику и биомедицину.',
  universities: [],
  schoolPrograms: [],
  future2050: 'Для экспресс-доставки образцов проект предусматривает дрон-порт на крыше «Альфы» и воздушный коридор к БГМУ.',
  coordinates: [55.933053, 54.719264],
};

export const LABS: LabInfo[] = [
  {
    id: 'lab-berloga',
    name: 'Киберфизическая платформа «Берлога»',
    direction: 'ai-it',
    specialization: 'Разработка полезных видеоигр и робототехники',
    universities: [],
    summary: 'Национальная проектная школа и платформа разработки полезных видеоигр и робототехники для школьников всей России, рождённая в Уфе.',
    schoolOpportunities: 'Проекты по разработке видеоигр и робототехнике',
    buildingId: 'iq-park',
  },
  {
    id: 'lab-uas',
    name: 'Центр беспилотных авиационных систем (БАС)',
    direction: 'uas',
    specialization: 'Проектирование, полётные испытания и программирование дронов',
    universities: [],
    summary: 'Проектирование беспилотных авиационных систем, полётные испытания и программирование дронов.',
    schoolOpportunities: 'Знакомство с дронами и программированием полётов',
    buildingId: 'tower-tsiolkovsky',
  },
  {
    id: 'lab-soft-robotics',
    name: 'Лаборатория мягкой робототехники',
    direction: 'uas',
    specialization: 'Проектирование мягких робототехнических систем',
    universities: [],
    summary: 'Проектирование и разработка мягких робототехнических систем в связке с центром БАС.',
    schoolOpportunities: 'Знакомство с мягкой робототехникой',
    buildingId: 'tower-tsiolkovsky',
  },
  {
    id: 'lab-genome',
    name: 'Геномный центр',
    direction: 'biotech',
    specialization: 'Исследования в области генетики и биомедицины',
    universities: [],
    summary: 'Исследования в области генетики и биомедицины.',
    schoolOpportunities: 'Знакомство с исследованиями в генетике',
    buildingId: 'genome-center',
  },
  {
    id: 'lab-bioengineering',
    name: 'Лаборатории биоинженерии',
    direction: 'biotech',
    specialization: 'Биоинженерия и персонализированная терапия',
    universities: [],
    summary: 'Биоинженерия и персонализированная терапия.',
    schoolOpportunities: 'Знакомство с биоинженерией',
    buildingId: 'tower-avicenna',
  },
  {
    id: 'lab-photonics',
    name: 'Лаборатории фотоники',
    direction: 'ai-it',
    specialization: 'Фотоника',
    universities: [],
    summary: 'Исследования в области фотоники.',
    schoolOpportunities: 'Экскурсии в лаборатории фотоники',
    buildingId: 'iq-park',
  },
  {
    id: 'lab-flexible-electronics',
    name: 'Лаборатории гибкой электроники',
    direction: 'ai-it',
    specialization: 'Гибкая электроника',
    universities: [],
    summary: 'Разработка гибкой электроники.',
    schoolOpportunities: 'Знакомство с гибкой электроникой',
    buildingId: 'tower-mendeleev',
  },
  {
    id: 'lab-ai',
    name: 'Лаборатории искусственного интеллекта',
    direction: 'ai-it',
    specialization: 'Искусственный интеллект',
    universities: [],
    summary: 'Исследования и разработка в области искусственного интеллекта.',
    schoolOpportunities: 'Введение в искусственный интеллект',
    buildingId: 'tower-al-farabi',
  },
];

export const ALPHA_TOWER = TOWERS[0];
export const ALPHA_HEIGHT = 105;

// Конкурсная концепция второй очереди, без изменения привязок LABS.
export const ALPHA_TOWER_LEVELS = {
  roof: {
    id: 'roof', floors: [ALPHA_TOWER.floors, ALPHA_TOWER.floors], elevation: [ALPHA_HEIGHT, ALPHA_HEIGHT],
    label: '29 этаж · Смотровая и метеостанция', summary: 'Терраса с видом на склон реки Белой',
    title: 'Смотровая и метеостанция',
    role: 'На открытой террасе можно наблюдать за погодой над кампусом.',
    equipment: ['Метеомачта', 'Оптический телескоп', 'Стеклянный парапет'],
    school: 'Экскурсии на смотровую площадку с видом на исторический центр Уфы и склон реки Белой.',
    futureContent: {
      label: 'Крыша · 2050 — Обсерватория и дрон-порт', summary: 'Наблюдения за Солнцем и доставка образцов',
      title: 'Обсерватория и дрон-порт',
      role: 'Крыша объединяет наблюдательную станцию и площадку экспресс-доставки.',
      equipment: ['Солнечный телескоп', 'Фотопанели', 'Посадочная площадка БАС'],
      school: 'Экскурсии в солнечную обсерваторию и знакомство с работой дрон-порта: как беспилотники доставляют образцы.',
    },
    future2050: 'Купол защитит телескоп, а отдельная опора изолирует его от вибраций при посадке дронов.',
  },
  living: {
    id: 'living', floors: [13, ALPHA_TOWER.floors], elevation: [48, 102],
    label: '13–29 этажи', summary: 'Жилые модули и коворкинги',
    title: 'Жилые модули и коворкинги',
    role: 'Жильё во всём комплексе рассчитано на 4 300+ студентов и учёных.',
    equipment: ['Дуплексы', 'Панорамные читальни', 'Два зимних сада'],
    school: 'Проектные смены и совместная работа в коворкингах для участников городских олимпиад и акселераторов.',
    future2050: 'Прозрачные панели фасада будут вырабатывать электричество, а растения затенят комнаты в жару.',
  },
  labs: {
    id: 'labs', floors: [4, 12], elevation: [15, 45],
    label: '4–12 этажи', summary: 'Научно-лабораторный пояс',
    title: 'Научно-лабораторный пояс',
    role: '«Альфа» объединяет исследования ИИ, беспилотных авиационных систем (БАС), фотоники и гибкой электроники.',
    equipment: ['Полётный куб', 'Серверные стойки', 'Оптические столы'],
    school: `Профориентационные практикумы и мастер-классы по программированию ИИ, стендовым испытаниям БАС и фотонике с наставниками ${IQ_PARK.universities.join(', ')}.`,
    future2050: 'Лаборатории будут получать образцы через дрон-порт на крыше и по галереям между башнями.',
  },
  stylobate: {
    id: 'stylobate', floors: [1, 3], elevation: [0, 14],
    label: '1–3 этажи', summary: 'Общественный стилобат и амфитеатр',
    title: 'Общественный стилобат',
    role: 'Галереи связывают семь башен. Из них видно сцену в центре открытого атриума.',
    equipment: ['Амфитеатр', 'Мультимедийный экран', 'Выставочные подиумы'],
    school: 'Открытые научно-популярные лекции, хакатоны и выставки проектов резидентов Евразийского НОЦ в амфитеатре.',
    future2050: 'Дождевую воду с зелёной кровли будут очищать и использовать для полива оранжерей на склоне.',
  },
} as const satisfies { [K in AlphaLevelId]: AlphaTowerLevel & { id: K } };

export const COURT: Coordinates = [55.93503, 54.71902];
// Пешие подходы к корпусам в метрах от центра стилобата. Общие остановки
// используют одну точку; длины маршрутов округлены до десятых километра.
const walk = (x: number, y: number) => offset(COURT,x,y);
const iqStop: Coordinates = [55.9362781,54.7202933];
// Южный вход 32/2Б и метка организации на Яндекс Картах.
const genomeStop: Coordinates = [55.9330179,54.71914901];
const uasStop = walk(88,68);
export const ROUTES: RouteTrack[] = [
  {
    id: 'route-architecture',
    title: 'Архитектура 2050',
    interest: 'Городская среда и архитектура',
    description: 'Сравните энергофасады «Альфы», «Менделеева» и «Циолковского».',
    distanceKm: 0.6,
    durationMin: 9,
    recommendedFor: 'architect',
    stops: [
      { buildingId: 'tower-alpha', title: 'Башня «Альфа»' },
      { buildingId: 'tower-mendeleev', title: 'Башня «Менделеев»', pathIndex: 1 },
      { buildingId: 'tower-tsiolkovsky', title: 'Башня «Циолковский»' },
    ],
    path: [
      walk(0,105), walk(-78,77), walk(-91,35), walk(-93,-55), walk(-72,-94),
      walk(45,-104), walk(100,-68), walk(104,10), uasStop,
    ],
  },
  {
    id: 'route-uas',
    title: 'БАС и робототехника',
    interest: 'Беспилотные авиационные системы',
    description: 'Из IQ-парка в «Циолковский»: центр БАС и лаборатория мягкой робототехники.',
    distanceKm: 0.4,
    durationMin: 6,
    recommendedFor: 'uas-engineer',
    stops: [
      { buildingId: 'iq-park', title: 'IQ-парк' },
      { buildingId: 'tower-tsiolkovsky', title: 'Башня «Циолковский»' },
    ],
    path: [
      iqStop, walk(86,164), walk(-36,184), walk(-46,108), walk(88,96), uasStop,
    ],
  },
  {
    id: 'route-berloga',
    title: 'Разработка игр «Берлога»',
    interest: 'Видеоигры и робототехника',
    description: 'От национальной киберфизической платформы в IQ-парке к проектным мастерским «Аристотеля».',
    distanceKm: 0.5,
    durationMin: 7,
    recommendedFor: 'berloga-developer',
    stops: [
      { buildingId: 'iq-park', title: 'IQ-парк' },
      { buildingId: 'tower-aristotle', title: 'Башня «Аристотель»' },
    ],
    path: [
      iqStop, walk(86,164), walk(208,144), walk(217,-52), walk(95,-68),
    ],
  },
  {
    id: 'route-bio',
    title: 'Биоинженерия и геномика',
    interest: 'Биоинженерия и генетика',
    description: 'От Геномного центра к лабораториям биоинженерии БГМУ в «Авиценне».',
    distanceKm: 0.4,
    durationMin: 6,
    recommendedFor: 'bioengineer',
    stops: [
      { buildingId: 'genome-center', title: 'Геномный центр' },
      { buildingId: 'tower-avicenna', title: 'Башня «Авиценна»' },
    ],
    path: [
      genomeStop, walk(-131,0), walk(-96,-10), walk(-86,-59), walk(-55,-91),
      walk(40,-97), walk(88,-62), walk(92,17),
    ],
  },
];

export const FUTURE_OBJECTS: FutureObject[] = [
  {
    id: 'future-eco-bridge',
    kind: 'eco-bridge',
    title: 'Пешеходно-велосипедный Эко-мост через реку Белую',
    description:
      'Лёгкий вантовый мост с зелёной аллеей. Соединяет склон кампуса с левым берегом и новым наукоградом Забелья. Полностью свободен от личных автомобилей.',
    coordinates: [55.9230, 54.7150],
  },
  {
    id: 'future-quantum-dome',
    kind: 'quantum-dome',
    title: 'Квантовый купольный павильон',
    description:
      'Павильон с геотермальным отоплением, биофильтрацией дождевой воды и круглогодичными ботаническими оранжереями.',
    coordinates: [55.9252, 54.7176],
  },
  {
    id: 'future-eco-terraces',
    kind: 'eco-terraces',
    title: 'Каскадные эко-террасы на склоне',
    description:
      'Каскадные эко-террасы на склоне к реке Белой с биофильтрацией дождевой воды.',
    coordinates: [55.9244, 54.7178],
  },
  {
    id: 'future-shuttle-loop',
    kind: 'shuttle-loop',
    title: 'Кольцевая линия беспилотных электро-шаттлов',
    description:
      'Автономный общественный транспорт. Связывает ул. Заки Валиди, сквер Мустая Карима, кампус и обновлённую набережную реки Белой.',
    coordinates: [55.9240, 54.7190],
  },
  {
    id: 'future-roof-port',
    kind: 'roof-port',
    title: 'Солнечная обсерватория и дрон-порт экспресс-доставки',
    description: 'Размещаются на крыше башни «Альфа».',
    coordinates: walk(0,55),
  },
];

const square: Coordinates = [55.945829,54.731694];
export const MARTEN_EGGS: MartenEasterEgg[] = [
  {
    id: 'marten-1',
    place: 'Сквер Мустая Карима',
    hint: 'К северо-востоку от кампуса найдите сквер с памятником поэту Мустаю Кариму.',
    fact: 'Куница изображена на историческом гербе Уфы, утверждённом в 1782 году.',
    coordinates: square,
  },
  {
    id: 'marten-2',
    place: IQ_PARK.name,
    hint: 'У входа в семиэтажный IQ-парк со стороны улицы Заки Валиди.',
    fact: 'В Уфе родилась «Берлога» — национальная проектная школа, где школьники создают полезные видеоигры и роботов.',
    coordinates: iqStop,
  },
  {
    id: 'marten-3',
    place: `Двор у башни «${TOWERS[0].name}»`,
    hint: 'Загляните во двор у самой высокой башни.',
    fact: 'Семь башен кампуса повторяют соцветие курая. В проекте у самого высокого «лепестка» 29 этажей, у самого низкого — 10.',
    coordinates: COURT,
  },
  {
    id: 'marten-4',
    place: GENOME_CENTER.name,
    hint: 'Найдите южный фасад корпуса 32/2Б между спортзалом УУНиТ и башнями.',
    fact: 'В первой очереди уфимского кампуса соседствуют генетика и мягкая робототехника. В одном IQ-парке более 20 молодёжных лабораторий.',
    coordinates: [55.932955,54.719166],
  },
  {
    id: 'marten-5',
    place: 'Склон к реке Белой',
    hint: 'От двора башен двигайтесь на юг к Белой. Остановитесь на склоне над набережной.',
    fact: 'Перепад высот над Белой архитекторы использовали для трёхэтажного основания кампуса. На его кровле запроектированы зелёные площадки.',
    coordinates: walk(0,-348),
  },
];

export const QUIZ_PROFILES: QuizProfile[] = [
  {
    id: 'architect',
    title: 'Архитектор Уфы 2050',
    description: 'Вам интересны города, среда и архитектура будущего.',
    homeTowerId: 'tower-alpha',
  },
  {
    id: 'uas-engineer',
    title: 'Инженер БАС и робототехники',
    description: 'Вас привлекают дроны, полёты и роботы.',
    homeTowerId: 'tower-tsiolkovsky',
  },
  {
    id: 'berloga-developer',
    title: 'Разработчик «Берлоги»',
    description: 'Вы хотите создавать игры и робототехнические проекты.',
    homeTowerId: 'iq-park',
  },
  {
    id: 'bioengineer',
    title: 'Биоинженер Геномного центра',
    description: 'Вам близки генетика, биомедицина и персонализированная терапия.',
    homeTowerId: 'tower-avicenna',
  },
];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'quiz-1',
    question: 'Что вам интереснее всего в кампусе?',
    options: [
      { id: 'q1-a', text: 'Города и среда будущего', profile: 'architect' },
      { id: 'q1-b', text: 'Дроны и полёты', profile: 'uas-engineer' },
      { id: 'q1-c', text: 'Игры и робототехника', profile: 'berloga-developer' },
      { id: 'q1-d', text: 'Генетика и биомедицина', profile: 'bioengineer' },
    ],
  },
  {
    id: 'quiz-2',
    question: 'Какую среду выберете для работы?',
    options: [
      { id: 'q2-a', text: 'Башня с видом на город', profile: 'architect' },
      { id: 'q2-b', text: 'Испытательная площадка с дронами', profile: 'uas-engineer' },
      { id: 'q2-c', text: 'Мастерская для создания игр', profile: 'berloga-developer' },
      { id: 'q2-d', text: 'Лаборатория с исследованиями', profile: 'bioengineer' },
    ],
  },
  {
    id: 'quiz-3',
    question: 'Какой проект вам ближе?',
    options: [
      { id: 'q3-a', text: 'Эко-мост через реку Белую', profile: 'architect' },
      { id: 'q3-b', text: 'Беспилотный шаттл', profile: 'uas-engineer' },
      { id: 'q3-c', text: 'Разработка видеоигр в «Берлоге»', profile: 'berloga-developer' },
      { id: 'q3-d', text: 'Персонализированная терапия', profile: 'bioengineer' },
    ],
  },
  {
    id: 'quiz-4',
    question: 'Что хотите попробовать первым?',
    options: [
      { id: 'q4-a', text: 'Архитектурный маршрут', profile: 'architect' },
      { id: 'q4-b', text: 'Маршрут по БАС', profile: 'uas-engineer' },
      { id: 'q4-c', text: 'Мастерскую «Берлоги»', profile: 'berloga-developer' },
      { id: 'q4-d', text: 'Маршрут по биомедицине', profile: 'bioengineer' },
    ],
  },
  {
    id: 'quiz-5',
    question: 'Какая башня вам понравилась бы больше?',
    options: [
      { id: 'q5-a', text: 'Альфа', profile: 'architect' },
      { id: 'q5-b', text: 'Циолковский', profile: 'uas-engineer' },
      { id: 'q5-c', text: 'Аристотель', profile: 'berloga-developer' },
      { id: 'q5-d', text: 'Авиценна', profile: 'bioengineer' },
    ],
  },
];

// Отдельная привязка макета к кварталу Заки Валиди, 32/2. CAMPUS_CENTER —
// обзор со стороны памятника Салавату Юлаеву. Поля исходного макета неизменны.
const podium = { id: 'geo-stylobate', name: 'Общественный стилобат', floors: 3 };
const angles = [0, -37, 37, -77, 77, -124, 124];
// Условный масштаб: 3,4 единицы «Альфы» соответствуют 105 м на карте.
const metres = (building: TowerInfo) => building.heightUnits * ALPHA_HEIGHT / ALPHA_TOWER.heightUnits;
// Уличный фронт и западный торец — по контуру 32/2 из OpenMapTiles.
// Внутренний уступ и низкую террасу показываем схематично.
const iqOutline: Coordinates[] = [
  [55.93523,54.72042], [55.93519,54.72038], [55.93518,54.72033],
  [55.93525,54.72018], [55.93534,54.72012], [55.93543,54.72011],
  [55.93574,54.72009], [55.9358,54.7202], [55.93629,54.72013],
  [55.93627,54.72007], [55.93685,54.71992], [55.93695,54.72015],
  [55.93661,54.72023], [55.93626,54.7203], [55.93589,54.72036],
  [55.93553,54.72039], [55.93546,54.72043], [55.93533,54.72044], [55.93523,54.72042],
];
const IQ_CENTER: Coordinates = [55.93603, 54.72024];
const iqTerrace: Coordinates[] = [iqOutline[6], [55.93627,54.71999], iqOutline[9], iqOutline[8], iqOutline[7], iqOutline[6]];
// Заки Валиди, 32/2Б: внешний контур OSM way 95809524. Выемка двора
// со стороны спортзала реконструирована по плану, в OSM её нет.
const genomeOutline: Coordinates[] = [
  [55.9326999,54.7192051], [55.9327054,54.7191885], [55.9327238,54.7191811],
  [55.9332956,54.7191186], [55.9333206,54.7191208], [55.9333317,54.7191324],
  [55.9333761,54.7192679], [55.9333717,54.7192825], [55.9333438,54.7192923],
  [55.933235,54.719304], [55.933215,54.719297], [55.933196,54.719239],
  [55.933178,54.719222], [55.93315,54.719214], [55.933116,54.719213],
  [55.932962,54.71923], [55.932929,54.71924], [55.932907,54.719254],
  [55.9329,54.719272], [55.932918,54.719328], [55.932907,54.71934],
  [55.9327832,54.7193535], [55.9327579,54.7193517], [55.9327437,54.7193389],
  [55.9326999,54.7192051],
];
export const CAMPUS_GEOJSON: CampusGeoJson = JSON.parse(district);
export const CAMPUS_MASK = {
  type: 'MultiPolygon' as const,
  coordinates: [[oval(COURT,81,81,16)], [iqOutline], [genomeOutline]],
};
export const MAP_BUILDINGS = [
  ...TOWERS.map((tower, i) => {
    const angle = angles[i];
    const center = offset(COURT, 0, 55, angle);
    return { ...tower, center, ring: petal(center, angle), height: metres(tower), base: 14, kind: 'tower' };
  }),
  { ...IQ_PARK, center: IQ_CENTER, height: metres(IQ_PARK), base: 0, kind: 'building', ring: iqOutline },
  { ...GENOME_CENTER, center: GENOME_CENTER.coordinates, height: 20, base: 0, kind: 'building', ring: genomeOutline },
  { ...podium, center: COURT, height: 14, base: 0, kind: 'podium',
    ring: [...arc(COURT, 80, -144, 144), ...arc(COURT, 31, 144, -144), offset(COURT, 0, 80, -144)] },
];

const embankment: Coordinates[] = [[55.92135,54.71817],[55.92381,54.71735],[55.9306,54.71523],
  [55.93171,54.71498],[55.93325,54.71483],[55.93495,54.7148],[55.93655,54.71453],
  [55.93767,54.71418],[55.9396,54.71343],[55.94114,54.71317],[55.94307,54.71308]];
const zaki: Coordinates[] = [[55.9269,54.72319],[55.92706,54.72217],[55.9273,54.72205],
  [55.9322,54.72125],[55.93524,54.72071],[55.93819,54.7202],[55.94307,54.71945]];
const tukaeva: Coordinates[] = [[55.93411,54.71822],[55.93708,54.71777],[55.94307,54.71683]];
export const SHUTTLE_LOOP: Coordinates[] = [zaki[4], zaki[5], [55.94147,54.72706], [55.94378,54.73182],
  square, [55.947,54.73151], [55.9425,54.72233], [55.94133,54.71984], [55.93963,54.71737],
  [55.93898,54.7173], [55.9384,54.71679], [55.93805,54.7154], ...embankment.slice(3,8).reverse(),
  [55.9313,54.7158], [55.93257,54.71639], [55.93378,54.71751], tukaeva[0],
  [55.93356,54.71864], [55.934,54.71956], [55.93478,54.71987], zaki[4]];

// Выдержка OpenFreeMap / OpenMapTiles, © OpenStreetMap contributors, ODbL.
// Снимок 2026-12-14, z14, x10736–10738, y5203–5205. Встроен в сборку.
const geography = CAMPUS_GEOJSON.features;
function street(id: string, name: string, coordinates: Coordinates[]) {
  geography.push({ type: 'Feature', id, properties: { id, kind: 'street', name }, geometry: { type: 'LineString', coordinates } });
}
street('geo-street-zaki-validi', 'ул. Заки Валиди', zaki);
street('geo-street-tukaeva', 'ул. Тукаева', tukaeva);
street('geo-embankment', 'Набережная', embankment);
geography.push({ type: 'Feature', id: 'geo-grid', properties: { id: 'geo-grid', kind: 'grid', name: '' },
  geometry: { type: 'MultiLineString', coordinates: Array.from({ length: 121 }, (_, i) => {
    const d = (i - 60) * 100;
    return [[offset(COURT, d, -6000), offset(COURT, d, 6000)], [offset(COURT, -6000, d), offset(COURT, 6000, d)]];
  }).flat() } });
for (const { id, kind, name, ring, height, base, floors } of MAP_BUILDINGS) {
  geography.push({ type: 'Feature', id, properties: { id, kind, name, height, base, floors }, geometry: { type: 'Polygon', coordinates: [ring] } });
}
// Внешние стойки и кромка кровли входят в тот же объект при выборе на карте.
export const BUILDING_DETAILS: CampusGeoJson['features'] = [
  { type:'Feature', properties:{id:IQ_PARK.id,name:IQ_PARK.name,kind:'terrace',base:0,height:6},
    geometry:{type:'Polygon',coordinates:[iqTerrace]} },
  { type:'Feature', properties:{id:IQ_PARK.id,name:IQ_PARK.name,kind:'facade',base:2,height:metres(IQ_PARK)-1},
    geometry:{type:'Polygon',coordinates:[[
      ...iqOutline.slice(11,16), [55.93553,54.720409], [55.93589,54.720379], [55.93626,54.720319],
      [55.93661,54.720249], [55.93695,54.720169], iqOutline[11],
    ]]} },
];
for (const [i, { id, name, base, height, center }] of MAP_BUILDINGS.entries()) {
  if (i >= TOWERS.length) break;
  const angle = angles[i];
  for (const side of [-1,1]) for (const depth of [-17,-5,7]) {
    const axis = offset(center,side*(10+(depth+19)*2/27),depth,angle);
    BUILDING_DETAILS.push({ type:'Feature', properties:{id,name,kind:'detail',base,height},
      geometry:{ type:'Polygon', coordinates:[rectangle(axis,1.35,1.65,angle)] } });
  }
  const rim = petal(center,angle);
  const inside = rim.map(([x,y]) => [center[0]+(x-center[0])*0.88,center[1]+(y-center[1])*0.88]).reverse();
  BUILDING_DETAILS.push({ type:'Feature', properties:{id,name,kind:'detail',base:height-1,height:height+0.35},
    geometry:{type:'Polygon',coordinates:[rim,inside]} });
}
export const MAP_LABELS: [string, Coordinates][] = [
  ['Белая', [55.9276,54.71395]], ['Белая', [55.9395,54.71195]], ['Сквер Мустая Карима', offset(square,0,48)],
  ['Памятник Салавату Юлаеву', [55.92584,54.71848]], ['УУНиТ', [55.9317,54.72044]],
  [IQ_PARK.name, IQ_CENTER], [GENOME_CENTER.name, GENOME_CENTER.coordinates],
];

export const BRIDGE: Coordinates = [55.93235,54.71303];
export const PAVILION: Coordinates = [55.93495,54.71653];
const alpha = MAP_BUILDINGS[0];
// OpenMapTiles, poi: Башкирский государственный медицинский университет, корпус № 1.
export const AIR_CORRIDOR = { from: alpha.center, to: [55.9444535,54.7210976] as Coordinates, altitude: alpha.height + 4, landing: 24 };
export const AIR_HUBS = [`Дрон-порт · Башня ${alpha.name}`, 'Биомед-хаб БГМУ'];
export const BRIDGE_CABLES: [Coordinates, Coordinates][] = [];
type Volume = { ring: Coordinates[]; base: number; height: number; color: string };
export const CITY_2050: Volume[] = [];
function volume(ring: Coordinates[], base: number, height: number, color: string) {
  CITY_2050.push({ ring, base, height, color });
}
const bridgePoint = (x: number, y: number) => offset(BRIDGE, x, y, 18);
volume(rectangle(BRIDGE, 17, 438, 18), 18, 22, '#0F766E');
volume(rectangle(BRIDGE, 13, 438, 18), 22, 22.8, '#ECFDF5');
volume(rectangle(BRIDGE, 6, 438, 18), 22.8, 24, '#10B981');
for (const y of [-198, -96, 0, 96, 198]) volume(rectangle(bridgePoint(0,y),14,7,18),0,18,'#94A3B8');
for (const y of [-96, 96]) {
  for (const side of [-8, 8]) {
    const pylon = bridgePoint(side,y);
    volume(rectangle(pylon,4,6,18), 18, 80, '#047857');
    for (const span of [-92,-69,-46,-23,23,46,69,92]) BRIDGE_CABLES.push([pylon, bridgePoint(side,y+span)]);
  }
  volume(rectangle(bridgePoint(0,y),20,6,18),75,80,'#047857');
}
for (let i = -20; i <= 20; i++) volume(oval(bridgePoint(0,i*10),2.7,2.7,8),24,28,'#34D399');
for (const i of [-1,0,1]) {
  const terrace = offset(PAVILION,0,i*54,12);
  const h = 16 + i*6;
  volume(oval(terrace, 80-i*10, 32),0,h,'#10B981');
  volume(oval(terrace, 77-i*10, 29),h,h+1.5,'#A7F3D0');
  volume(oval(terrace, 69-i*10, 24),h+1.5,h+2,'#34D399');
}
function dome(center: Coordinates, base: number, radius: number, count: number) {
  for (let i=0; i<count; i++) {
    const r = radius * Math.sqrt(1-(i/count)**2);
    volume(oval(center,r,r),base+i*radius/count,base+(i+1)*radius/count, i%2 ? '#99F6E4' : '#2DD4BF');
  }
}
dome(PAVILION,18,29,12);
dome(offset(alpha.center,0,7),alpha.height,7,5);
volume(oval(offset(alpha.center,0,-6),7,7),alpha.height,alpha.height+1,'#047857');

export const CITY_TOPICS = [
  { title: 'Энергофасады', center: COURT, zoom: 16.7, pitch: 58, bearing: -25,
    text: 'Панели в остеклении семи башен вырабатывают ток. Цель проекта — покрыть до 65 % расхода электричества в квартале. Зимой выработку ограничивает короткий световой день.' },
  { title: 'Эко-мост', center: BRIDGE, zoom: 15.6, pitch: 55, bearing: -45,
    text: 'Зелёная аллея соединит набережную с левым берегом Белой. Из Забелья в кампус можно будет пройти пешком или проехать на велосипеде, без потока автомобилей.' },
  { title: 'Шаттлы', center: [55.939,54.7218] as Coordinates, zoom: 13.5, pitch: 52, bearing: 19,
    text: 'От сквера Мустая Карима шаттл идёт к набережной и поднимается к кампусу на улице Заки Валиди. Кольцо поможет тем, кому трудно идти вверх по склону.' },
  { title: 'Эко-террасы', center: PAVILION, zoom: 16.6, pitch: 57, bearing: -35,
    text: 'Три террасы задержат ливневый сток на пути к Белой. После биофильтрации вода пойдёт на полив оранжерей квантового павильона. Зимой купол обогреет тепло грунта.' },
  { title: 'Дрон-порт', center: alpha.center, zoom: 16.8, pitch: 55, bearing: 32,
    text: 'С крыши «Альфы» дроны доставят образцы в корпус № 1 БГМУ у улиц Ленина и Пушкина. Рейсы и наблюдения в обсерватории разделят по времени.' },
];
