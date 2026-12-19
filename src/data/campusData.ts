import type {
  CampusGeoJson,
  FutureObject,
  LabInfo,
  MartenEasterEgg,
  QuizProfile,
  QuizQuestion,
  RouteTrack,
  TowerInfo,
} from '../types/campus';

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
    schoolPrograms: [],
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
    schoolPrograms: [],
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
    schoolPrograms: [],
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
  future2050: 'Сохраняет роль научного центра первой очереди',
  coordinates: [55.9255, 54.7186],
};

export const GENOME_CENTER: TowerInfo = {
  id: 'genome-center',
  name: 'Геномный центр',
  floors: 0,
  heightUnits: 0.8,
  profile: 'Исследования в области генетики и биомедицины',
  universities: [],
  schoolPrograms: [],
  future2050: 'Развитие персонализированной терапии и цифрового здравоохранения',
  coordinates: [55.9247, 54.7196],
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

export const ROUTES: RouteTrack[] = [
  {
    id: 'route-architecture',
    title: 'Архитектура будущего',
    interest: 'Городская среда и архитектура',
    description: 'Обход ансамбля «Цветка курая» от башни «Альфа» к башне «Циолковский».',
    distanceKm: 0.6,
    durationMin: 9,
    recommendedFor: 'architect',
    stops: [
      { buildingId: 'tower-alpha', title: 'Башня «Альфа»' },
      { buildingId: 'tower-mendeleev', title: 'Башня «Менделеев»' },
      { buildingId: 'tower-tsiolkovsky', title: 'Башня «Циолковский»' },
    ],
    path: [
      [55.9258, 54.7192],
      [55.9266, 54.7188],
      [55.9270, 54.7180],
    ],
  },
  {
    id: 'route-uas',
    title: 'Небо над кампусом',
    interest: 'Беспилотные авиационные системы',
    description: 'Маршрут от IQ-парка к башне «Циолковский», где работают центр БАС и лаборатория мягкой робототехники.',
    distanceKm: 0.4,
    durationMin: 6,
    recommendedFor: 'uas-engineer',
    stops: [
      { buildingId: 'iq-park', title: 'IQ-парк' },
      { buildingId: 'tower-tsiolkovsky', title: 'Башня «Циолковский»' },
    ],
    path: [
      [55.9255, 54.7186],
      [55.9270, 54.7180],
    ],
  },
  {
    id: 'route-berloga',
    title: 'Мастерская «Берлоги»',
    interest: 'Видеоигры и робототехника',
    description: 'Маршрут от IQ-парка, где находится «Берлога», к башне «Аристотель» с проектными мастерскими.',
    distanceKm: 0.5,
    durationMin: 7,
    recommendedFor: 'berloga-developer',
    stops: [
      { buildingId: 'iq-park', title: 'IQ-парк' },
      { buildingId: 'tower-aristotle', title: 'Башня «Аристотель»' },
    ],
    path: [
      [55.9255, 54.7186],
      [55.9242, 54.7170],
    ],
  },
  {
    id: 'route-bio',
    title: 'Биомедицина и геном',
    interest: 'Биоинженерия и генетика',
    description: 'Маршрут от Геномного центра к башне «Авиценна», где работает БГМУ.',
    distanceKm: 0.4,
    durationMin: 6,
    recommendedFor: 'bioengineer',
    stops: [
      { buildingId: 'genome-center', title: 'Геномный центр' },
      { buildingId: 'tower-avicenna', title: 'Башня «Авиценна»' },
    ],
    path: [
      [55.9247, 54.7196],
      [55.9258, 54.7166],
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
    coordinates: [55.9258, 54.7192],
  },
];

export const MARTEN_EGGS: MartenEasterEgg[] = [
  {
    id: 'marten-1',
    place: 'Сквер Мустая Карима',
    hint: 'Куница ждёт там, где кампус соседствует со сквером.',
    fact: 'Куница изображена на историческом гербе Уфы, утверждённом в 1782 году.',
    coordinates: [55.9240, 54.7200],
  },
  {
    id: 'marten-2',
    place: 'Памятник Салавату Юлаеву',
    hint: 'Ищите у памятника башкирскому герою рядом с кампусом.',
    fact: 'Памятник Салавату Юлаеву находится рядом с кампусом.',
    coordinates: [55.9232, 54.7195],
  },
  {
    id: 'marten-3',
    place: 'Корпуса УУНиТ',
    hint: 'Куница спряталась у корпусов одного из вузов-резидентов.',
    fact: 'УУНиТ — Уфимский университет науки и технологий, вуз-резидент кампуса.',
    coordinates: [55.9262, 54.7178],
  },
  {
    id: 'marten-4',
    place: 'Стилобат «Цветка курая»',
    hint: 'Ищите куницу на трёхэтажном общественном стилобате.',
    fact: 'Соцветие курая из семи лепестков — главный национальный символ Башкортостана.',
    coordinates: [55.9256, 54.7182],
  },
  {
    id: 'marten-5',
    place: 'Набережная реки Белой',
    hint: 'Последняя куница ждёт у реки. Будет сюрприз',
    fact: 'Река Белая протекает через Уфу; кампус расположен на склоне над ней.',
    coordinates: [55.9228, 54.7160],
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

export const CAMPUS_GEOJSON: CampusGeoJson = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      id: 'geo-river-belaya',
      properties: { id: 'geo-river-belaya', kind: 'river', name: 'Река Белая' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [55.9200, 54.7130],
          [55.9240, 54.7150],
          [55.9280, 54.7160],
        ],
      },
    },
    {
      type: 'Feature',
      id: 'geo-street-zaki-validi',
      properties: { id: 'geo-street-zaki-validi', kind: 'street', name: 'ул. Заки Валиди' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [55.9230, 54.7200],
          [55.9255, 54.7186],
          [55.9280, 54.7178],
        ],
      },
    },
    ...TOWERS.map((tower) => ({
      type: 'Feature' as const,
      id: tower.id,
      properties: {
        id: tower.id,
        kind: 'tower',
        name: tower.name,
        height: tower.heightUnits,
      },
      geometry: {
        type: 'Point' as const,
        coordinates: tower.coordinates,
      },
    })),
    {
      type: 'Feature',
      id: IQ_PARK.id,
      properties: { id: IQ_PARK.id, kind: 'building', name: IQ_PARK.name, height: IQ_PARK.heightUnits },
      geometry: { type: 'Point', coordinates: IQ_PARK.coordinates },
    },
    {
      type: 'Feature',
      id: GENOME_CENTER.id,
      properties: {
        id: GENOME_CENTER.id,
        kind: 'building',
        name: GENOME_CENTER.name,
        height: GENOME_CENTER.heightUnits,
      },
      geometry: { type: 'Point', coordinates: GENOME_CENTER.coordinates },
    },
  ],
};
