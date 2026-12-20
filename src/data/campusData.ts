import type {
  BuildingInfo,
  LevelId,
  TowerLevel,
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
import { arc, offset, oval, petal, rectangle, walkingEstimate } from './mapGeometry';

/** [долгота, широта] — центр схемы двора, не адрес входа. */
export const COURT: Coordinates = [55.93503, 54.71902];
export const CAMPUS_CENTER = COURT;
export const MAIN_HEIGHT = 100; // округлённая высота для визуализации
export const MAIN_HEIGHT_LABEL = `~${MAIN_HEIGHT} м`;
export const BUILD_STATUS = 'Строительство семи башен и общего стилобата завершается. По плану, работы закончат к концу 2026 года, а заселение начнут в сентябре 2027 года.';
export const IQ_SITES = 22;
export const HOUSING_CAPACITY = 4340;

export const CAMPUS_ADDRESS = 'г. Уфа, ул. Заки Валиди, 32/2';

export const MARTEN_IDS: readonly string[] = [
  'marten-1',
  'marten-2',
  'marten-3',
  'marten-4',
  'marten-5',
];

// Одинаковые углы для карты и макета. Зонирование и резиденты — авторская концепция.
function tower(data: Omit<TowerInfo, 'heightUnits' | 'coordinates'>): TowerInfo {
  return {
    ...data,
    heightUnits: 1.2 + (data.floors - 11) * (3.4 - 1.2) / (29 - 11),
    coordinates: offset(COURT, 0, 55, data.bearing),
  };
}

export const TOWERS: TowerInfo[] = [
  tower({
    id: 'tower-tsiolkovsky',
    name: 'Циолковский',
    floors: 29,
    bearing: 0,
    profile: 'Аэрокосмические системы, двигателестроение, беспилотная авиация и панорамная смотровая терраса.',
    universities: ['УУНиТ'],
    schoolPrograms: ['Откройте разрез и найдите стенд для испытаний беспилотников.'],
    future2050: 'Под куполом наблюдают Солнце и сверяют освещённость с выработкой фасадов. Соседняя площадка принимает дроны с образцами. Дальше образцы передают по крытым галереям.',
  }),
  tower({
    id: 'tower-mendeleev',
    name: 'Менделеев',
    floors: 26,
    bearing: -37,
    profile: 'Химия, новые композитные материалы и нефтехимические технологии.',
    universities: ['УГНТУ', 'УУНиТ'],
    schoolPrograms: ['В IQ-парке узнайте, как устроена лаборатория полимерных композиционных материалов.'],
    future2050: 'Химики УГНТУ и УУНиТ сравнивают покрытия солнечных панелей после зимы. Вместе с экологами изучают, как меняется прозрачность стекла.',
  }),
  tower({
    id: 'tower-vernadsky',
    name: 'Вернадский',
    floors: 26,
    bearing: 37,
    profile: 'Экология, геоинформатика, климат и устойчивое развитие.',
    universities: ['УУНиТ', 'УГНТУ'],
    schoolPrograms: ['Изучите на карте рельеф склона и проследите путь дождевой воды к Белой.'],
    future2050: 'Экологи наносят на карту температуру озеленённых и открытых участков фасада. Вместе с коллегами из «Менделеева» проверяют, где растения снижают нагрев стекла без потери выработки.',
  }),
  tower({
    id: 'tower-avicenna',
    name: 'Авиценна',
    floors: 18,
    bearing: -77,
    profile: 'Биомедицина, фармацевтика и цифровое здравоохранение.',
    universities: ['БГМУ'],
    schoolPrograms: ['На маршруте по геномике сравните задачи Геномного центра и лаборатории молекулярной биоинженерии.'],
    future2050: 'Студенты БГМУ сравнивают температуру и влажность в жилых модулях с разным затенением. По галерее проходят в соседние башни и повторяют замеры у озеленённых фасадов.',
  }),
  tower({
    id: 'tower-shen-ko', name: 'Шэнь Ко', floors: 18, bearing: 77,
    profile: 'Геофизика, точные науки, приборостроение и оптика.',
    universities: ['УУНиТ'],
    schoolPrograms: ['Башня носит имя китайского учёного-энциклопедиста XI века Шэнь Ко. Он изучал в том числе оптику и астрономию.'],
    future2050: 'Оптические датчики измеряют, сколько света проходит сквозь фасад. Показания помогают выбрать угол наклона панелей.',
  }),
  tower({
    id: 'tower-pythagoras', name: 'Пифагор', floors: 11, bearing: -124,
    profile: 'Математика, искусственный интеллект и цифровая экономика.',
    universities: ['УУНиТ', 'БГПУ им. М. Акмуллы'],
    schoolPrograms: ['По длине маршрута рассчитайте время прогулки со скоростью 4 км/ч.'],
    future2050: 'Математики строят почасовой прогноз выработки семи фасадов. Сопоставляют его с расходом энергии на освещение галерей и обогрев оранжерей, чтобы оценить нагрузку на сеть.',
  }),
  tower({
    id: 'tower-aristotle',
    name: 'Аристотель',
    floors: 11,
    bearing: 124,
    profile: 'Открытые лектории, проектные мастерские и образовательные программы для школьников.',
    universities: ['БГПУ им. М. Акмуллы'],
    schoolPrograms: ['Сейчас мастерская «Берлога» работает в IQ-парке. В башне предлагаем проводить выставки школьных игр.'],
    future2050: 'Школьники проходят по галерее к башне «Шэнь Ко» и отмечают, где растения затеняют окна. В мастерской сравнивают замеры освещённости с выработкой панелей и собирают макет фасада.',
  }),
];
export const MAIN_TOWER = TOWERS[0];

// Проектные решения 2050 года. Количество переходов следует из открытой дуги макета.
export const CAMPUS_ENGINEERING = [
  {
    id: 'facades',
    label: 'Энергофасады',
    title: 'Энергогенерирующие фасады семи башен',
    focus: 'Рассмотреть панели',
    towers: ['tower-mendeleev', 'tower-pythagoras', 'tower-shen-ko'],
    structure: 'Прозрачные фотоэлектрические модули занимают часть остекления между пилонами. На соседних участках крепятся шпалеры с растениями. Для каждого фасада подбирают шаг озеленения: листья должны затенять помещения, сохраняя свет на фотоэлементах.',
    study: 'Студенты УГНТУ и УУНиТ сравнивают покрытия стекла на одинаково ориентированных участках. Школьники с педагогами БГПУ им. М. Акмуллы измеряют освещённость у окна. По этим данным можно выбрать стекло, которое вырабатывает ток и пропускает достаточно света для занятий.',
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
    study: 'Из башни «Аристотель» школьная группа проходит на занятие со студентами БГМУ в башню «Авиценна». Исследователи переносят приборы между лабораториями без выхода на мороз.',
    metric: '6 переходов',
    effect: 'Галереи связывают все 7 башен по дуге. Между «Менделеевым» и «Вернадским» два пролёта через башню «Циолковский». Время в пути можно сравнить с маршрутом через стилобат, учитывая ожидание лифта.',
  },
  {
    id: 'roof',
    label: 'Крыша «Циолковского»',
    title: 'Солнечная обсерватория и дрон-порт',
    focus: 'Подняться к куполу',
    towers: ['tower-tsiolkovsky'],
    structure: 'На крыше башни «Циолковский» под куполом размещён солнечный телескоп. Его опора изолирована от вибраций посадочной площадки. Для наблюдений и испытаний беспилотных авиационных систем (БАС) выделяют разное время.',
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
    study: 'В круглогодичных оранжереях студенты «Вернадского» сравнивают влажность почвы на разных уступах склона. Школьники вместе с педагогами БГПУ им. М. Акмуллы ведут журнал полива и по расходу воды определяют, на сколько дней хватает запаса после дождя.',
    metric: 'кВт·ч и м³',
    effect: 'За сезон измеряют, сколько кВт·ч тепла оранжереи получили на каждый кВт·ч электричества, затраченный на отопление. Доля автономного полива — объём использованной дождевой воды в м³, делённый на весь объём воды для полива.',
  },
] as const;

export type EngineeringTopic = (typeof CAMPUS_ENGINEERING)[number]['id'];

export const CAMPUS_SHUTTLE = {
  title: 'Беспилотные электро-шаттлы у стилобата',
  description: 'Три машины на макете показывают, как шаттлы могут подвозить пассажиров к входу под аркой. Кольцо условно обозначает движение у кампуса. В этом ракурсе камера следует за одной машиной.',
};

export const IQ_PARK = {
  id: 'iq-park',
  name: 'IQ-парк',
  floors: 7,
  profile: `${CAMPUS_ADDRESS}. Открыт 1 февраля 2024 года. В основной части 7 этажей, в высотной — 15. Всего здесь ${IQ_SITES} научные площадки: лаборатории и центры.`,
  universities: ['УУНиТ', 'БГМУ', 'УГНТУ', 'БГПУ им. М. Акмуллы', 'БГАУ'],
  schoolPrograms: ['В «Берлоге» есть мастерская игрового дизайна (12+) и мастерская полезных игр (13+). В кампусе также проходят экскурсии, занятия по программированию БПЛА и робототехнике.'],
  future2050: 'Кольцо электро-шаттлов свяжет улицу Заки Валиди со сквером Мустая Карима и набережной Белой.',
  coordinates: [55.93603, 54.72024],
} satisfies BuildingInfo;

export const GENOME_CENTER = {
  id: 'genome-center',
  name: 'Геномный центр',
  floors: 4,
  profile: 'Ул. Заки Валиди, 32/2Б. Открыт 4 апреля 2025 года. Здесь работают Центр интеллектуальной геномики УФИЦ РАН и «Школа 21».',
  universities: [],
  schoolPrograms: ['На первом этаже работает Детская лаборатория инноваций.'],
  future2050: 'В авторском сценарии дроны доставляют образцы с крыши башни «Циолковский» в биомедицинский хаб БГМУ.',
  coordinates: [55.933053, 54.719264],
} satisfies BuildingInfo;

// Шесть направлений: действующие площадки IQ-парка и Геномного центра
// плюс проектные лаборатории второй очереди. Тексты для 2050 года — авторская
// концепция, а не официальный прогноз.
export const LABS: LabInfo[] = [
  {
    id: 'lab-berloga',
    name: '«Берлога»',
    status: 'active',
    buildingId: 'iq-park',
    now: {
      place: 'IQ-парк',
      summary:
        'В мастерской «Берлоги» школьники придумывают полезные игры и оживляют героев на экране. Здесь же собирают киберфизические устройства — от датчика до первого прототипа.',
      school: 'игровой дизайн и полезные игры',
    },
    future: {
      place: 'Метавселенная «Берлоги»',
      summary:
        'Нейроинтерфейс считывает замысел, и школьная команда собирает обучающую метавселенную за один день. В «Берлоге» тестируют нейроигры и переносят уроки в общие виртуальные миры.',
      school: 'нейроигры и метавселенные',
    },
  },
  {
    id: 'lab-bas',
    name: 'Центр БАС',
    status: 'active',
    buildingId: 'iq-park',
    now: {
      place: 'IQ-парк',
      summary:
        'Лаборатория БАС учит собирать дронов и программировать полёт на учебных трассах. Центр «Аврора» помогает пилотировать, а проект в башне «Циолковский» готовит космические стенды.',
      school: 'сборка и полёты дронов',
    },
    future: {
      place: 'Дрон-порт Уфы',
      summary:
        'Автономный дрон-порт на крыше «Циолковского» отправляет грузы по всей Уфе. Дроны БАС доставляют образцы в клиники и лаборатории, а школьники проектируют свои маршруты полёта.',
      school: 'пилотирование и маршруты БАС',
    },
  },
  {
    id: 'lab-genome',
    name: 'Геномный центр',
    status: 'active',
    buildingId: 'genome-center',
    now: {
      place: 'Геномный центр',
      summary:
        'В Геномном центре исследуют геномы и обрабатывают биоданные на вычислительных кластерах. На первом этаже школьники делают первые опыты в Детской лаборатории инноваций.',
      school: 'опыты и экскурсии',
    },
    future: {
      place: 'Биопечать · 2050',
      summary:
        'Персональная биопечать органов и тканей становится нормой Геномного центра. Учёные выращивают совместимые импланты по цифровой модели пациента и проверяют их на биочипах.',
      school: 'биоинформатика и биоэтика',
    },
  },
  {
    id: 'lab-robotics',
    name: 'Мягкая робототехника',
    status: 'project',
    towerId: 'tower-tsiolkovsky',
    now: {
      place: 'Башня «Циолковский»',
      summary:
        'В башне «Циолковский» проектируют лабораторию мягкой робототехники для космоса. Уже сейчас в IQ-парке ребята собирают мобильных роботов и учатся программировать движение.',
      school: 'роботы и Arduino',
    },
    future: {
      place: 'Мягкие манипуляторы',
      summary:
        'Мягкие манипуляторы обслуживают орбитальные аппараты и теплицы кампуса, повторяя движения руки. В башне «Циолковский» школьники печатают гибкие захваты и испытывают их на стенде.',
      school: 'гибкие манипуляторы',
    },
  },
  {
    id: 'lab-photonics',
    name: 'Фотоника и оптика',
    status: 'project',
    towerId: 'tower-shen-ko',
    now: {
      place: 'Башня «Шэнь Ко»',
      summary:
        'В башне «Шэнь Ко» проектируют лабораторию фотоники и лазерной оптики. В IQ-парке уже изучают новые материалы для электроники, а школьники ставят опыты со светом.',
      school: 'опыты со светом',
    },
    future: {
      place: 'Фотонные сенсоры',
      summary:
        'Фотонные компьютеры и лазерные сенсоры башни «Шэнь Ко» считают быстрее электронных и видят тепло сквозь стены. Школьники настраивают оптику и собирают датчики для умного города.',
      school: 'лазерная оптика',
    },
  },
  {
    id: 'lab-ai',
    name: 'Искусственный интеллект',
    status: 'active',
    buildingId: 'iq-park',
    now: {
      place: 'IQ-парк',
      summary:
        'В Межвузовском центре ИИ студенты и школьники решают прикладные задачи с индустриальными партнёрами. Ребята учатся работать с данными и собирать первые модели машинного обучения.',
      school: 'первые модели ИИ',
    },
    future: {
      place: 'ИИ-сеть кампуса',
      summary:
        'ИИ-ассистенты башни «Пифагор» управляют энергосетью кампуса и подбирают траектории обучения. Школьники обучают своих агентов на открытых городских данных и проверяют решения на этику.',
      school: 'нейросети и данные',
    },
  },
];

// Условные отметки и распределение помещений в конкурсном разрезе.
export const TOWER_LEVELS = {
  roof: {
    id: 'roof', floors: [MAIN_TOWER.floors, MAIN_TOWER.floors], elevation: [MAIN_HEIGHT, MAIN_HEIGHT],
    label: '29 этаж · Смотровая и метеостанция', summary: 'Терраса с видом на склон реки Белой',
    title: 'Смотровая и метеостанция',
    role: 'На открытой террасе предлагаем установить метеомачту для наблюдений за погодой над Белой.',
    equipment: ['Метеомачта', 'Инженерные павильоны', 'Стеклянный парапет'],
    school: 'В IQ-парке резиденты НОЦ проводят экскурсии по лабораториям. После открытия башни предлагаем дополнить их наблюдениями за ветром на террасе.',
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
    id: 'living', floors: [13, MAIN_TOWER.floors], elevation: [48, MAIN_HEIGHT],
    label: '13–29 этажи', summary: 'Жилые модули и коворкинги',
    title: 'Жилые модули и коворкинги',
    role: `Во всём комплексе предусмотрено ${HOUSING_CAPACITY.toLocaleString('ru-RU', {useGrouping:'always'})} мест проживания. Планируемое начало заселения — сентябрь 2027 года.`,
    equipment: ['Дуплексы', 'Панорамные читальни', 'Два зимних сада'],
    school: 'В IQ-парке «Берлога» проводит занятия по игровому дизайну для ребят от 12 лет. После открытия башни в коворкингах можно будет обсуждать школьные проекты.',
    futureContent: {
      label: '13–29 этажи', summary: 'Жилые модули и коворкинги', title: 'Жилые модули и коворкинги',
      role: 'В авторской модели жилые модули соседствуют с читальнями и зимними садами.',
      equipment: ['Дуплексы', 'Панорамные читальни', 'Два зимних сада'],
      school: 'В коворкингах школьники и студенты вместе проектируют комнаты с естественным освещением.',
    },
    future2050: 'Прозрачные панели фасада будут вырабатывать электричество, а растения затенят комнаты в жару.',
  },
  labs: {
    id: 'labs', floors: [4, 12], elevation: [15, 48],
    label: '4–12 этажи', summary: 'Научно-лабораторный пояс',
    title: 'Научно-лабораторный пояс',
    role: 'Для УУНиТ и партнёров НОЦ предлагаем лаборатории аэрокосмических систем, двигателестроения и приборостроения, стенды для испытаний беспилотных авиационных систем (БАС).',
    equipment: ['Стенды БАС', 'Серверный кластер ИИ', 'Измерительные приборы'],
    school: 'В IQ-парке школьники уже знакомятся с робототехникой и сборкой дронов. После ввода башни предлагаем продолжить занятия на стендах БАС и в лаборатории мягкой робототехники.',
    futureContent: {
      label: '4–12 этажи', summary: 'Научно-лабораторный пояс', title: 'Научно-лабораторный пояс',
      role: 'В лабораториях УУНиТ и партнёров НОЦ инженеры моделируют работу двигателей и проверяют беспилотники перед полётом.',
      equipment: ['Стенды БАС', 'Серверный кластер ИИ', 'Измерительные приборы'],
      school: 'Школьники сравнивают результаты испытаний на стенде с прогнозами компьютерной модели.',
    },
    future2050: 'Лаборатории будут получать образцы через дрон-порт на крыше и по галереям между башнями.',
  },
  stylobate: {
    id: 'stylobate', floors: [1, 3], elevation: [0, 15],
    label: '1–3 этажи', summary: 'Общественный стилобат и амфитеатр',
    title: 'Общественный стилобат',
    role: 'На макете общее основание связывает семь башен. В центре атриума предлагаем устроить амфитеатр.',
    equipment: ['Амфитеатр', 'Мультимедийный экран', 'Выставочные подиумы'],
    school: 'В IQ-парке проходят экскурсии по лабораториям вузов-резидентов. После открытия комплекса в амфитеатре можно будет показывать школьные проекты.',
    futureContent: {
      label: '1–3 этажи', summary: 'Общественный стилобат и амфитеатр', title: 'Общественный стилобат',
      role: 'Галереи семи башен выходят в общий атриум. В центре — амфитеатр для лекций и выставок.',
      equipment: ['Амфитеатр', 'Мультимедийный экран', 'Выставочные подиумы'],
      school: 'Школьники представляют в амфитеатре свои игры и модели роботов.',
    },
    future2050: 'Дождевую воду с зелёной кровли будут очищать и использовать для полива оранжерей на склоне.',
  },
} as const satisfies { [K in LevelId]: TowerLevel & { id: K } };

// Виртуальные прогулки: точки обзора снаружи строящегося комплекса.
const walk = (x: number, y: number) => offset(COURT,x,y);
const iqStop: Coordinates = [55.9362781,54.7202933];
const genomeStop: Coordinates = [55.9330179,54.71914901];
const mainStop = walk(0, 96);
const medicineStop = walk(-94, 21);
const schoolStop = walk(81, -55);
export const BRIDGE: Coordinates = [55.93235,54.71303];
export const PAVILION: Coordinates = [55.93495,54.71653];
const slope = walk(0,-190);
const podium = { id: 'geo-stylobate', name: 'Общественный стилобат', floors: 3 } as const;
const square: Coordinates = [55.945829,54.731694];

function track(data: Omit<RouteTrack, 'distanceKm' | 'durationMin'>): RouteTrack {
  return { ...data, ...walkingEstimate(data.path) };
}

function architecture(future: boolean) {
  const stops: RouteTrack['stops'] = [];
  const path: Coordinates[] = [];
  const stop = (buildingId: RouteTrack['stops'][number]['buildingId'], title: string, point: Coordinates) => {
    stops.push({ buildingId, title, pathIndex: path.length });
    path.push(point);
  };
  for (const t of [...TOWERS].sort((a,b) => a.bearing - b.bearing)) {
    stop(t.id, `Башня «${t.name}»`, offset(COURT, 0, 96, t.bearing));
  }
  stop(podium.id, podium.name, walk(0,-94));
  stop('geo-slope', 'Склон к реке Белой', slope);
  if (future) {
    stop('future-quantum-dome', 'Павильон и эко-террасы', PAVILION);
    path.push(walk(-21,-417));
    stop('future-eco-bridge', 'Эко-мост через Белую', BRIDGE);
  }
  return track({
    id: 'route-architecture',
    title: future ? 'Архитектура Уфы 2050' : 'Архитектура «Цветка курая»',
    interest: 'Городская среда и архитектура',
    description: future ? 'От семи башен и стилобата по склону к павильону, эко-террасам и мосту.' : 'Семь строящихся башен, общий стилобат и склон к Белой.',
    recommendedFor: 'architect',
    stops, path,
  });
}

export const ROUTE_TRACKS = [
  track({
    id: 'route-berloga', title: 'Разработка игр «Берлога»',
    interest: 'Видеоигры и робототехника',
    description: 'От площадки Национальной киберфизической платформы в IQ-парке к проекту мастерских в башне «Аристотель».',
    recommendedFor: 'berloga-developer',
    stops: [
      { buildingId: 'iq-park', title: 'IQ-парк · «Берлога»', pathIndex: 0 },
      { buildingId: 'tower-aristotle', title: '«Аристотель» · концепция мастерских', pathIndex: 4 },
    ],
    path: [iqStop, walk(86,164), walk(208,144), walk(217,-52), schoolStop],
  }),
  track({
    id: 'route-uas',
    title: 'БАС и робототехника',
    interest: 'Беспилотные авиационные системы',
    description: 'Лаборатории БАС и робототехники в IQ-парке и проект аэрокосмического кластера в башне «Циолковский».',
    recommendedFor: 'uas-engineer',
    stops: [
      { buildingId: 'iq-park', title: 'IQ-парк · БАС и робототехника', pathIndex: 0 },
      { buildingId: MAIN_TOWER.id, title: '«Циолковский» · проект кластера БАС', pathIndex: 4 },
    ],
    path: [
      iqStop, walk(86,164), walk(-36,184), walk(-46,108), mainStop,
    ],
  }),
  track({
    id: 'route-bio',
    title: 'Биоинженерия и геномика',
    interest: 'Биоинженерия и генетика',
    description: 'Геномный центр, биоинженерия в IQ-парке и проект биомедицинского кластера в башне «Авиценна».',
    recommendedFor: 'bioengineer',
    stops: [
      { buildingId: 'genome-center', title: 'Геномный центр · Заки Валиди, 32/2Б', pathIndex: 0 },
      { buildingId: 'iq-park', title: 'IQ-парк · молекулярная биоинженерия', pathIndex: 4 },
      { buildingId: 'tower-avicenna', title: '«Авиценна» · проект биомедицинского кластера', pathIndex: 8 },
    ],
    path: [
      genomeStop, walk(-98,10), walk(-80,82), walk(-36,184), iqStop,
      walk(86,164), walk(-36,184), walk(-84,88), medicineStop,
    ],
  }),
  architecture(false),
];
export const FUTURE_TRACKS = [...ROUTE_TRACKS.slice(0, 3), architecture(true)];

export const FUTURE_OBJECTS: FutureObject[] = [
  {
    id: 'future-eco-bridge',
    kind: 'eco-bridge',
    title: 'Пешеходно-велосипедный Эко-мост через реку Белую',
    description:
      'Проект пешеходной и велосипедной связи склона кампуса с левым берегом Белой.',
    coordinates: BRIDGE,
  },
  {
    id: 'future-quantum-dome',
    kind: 'quantum-dome',
    title: 'Квантовый купольный павильон',
    description:
      'Павильон с геотермальным отоплением, биофильтрацией дождевой воды и круглогодичными ботаническими оранжереями.',
    coordinates: PAVILION,
  },
  {
    id: 'future-eco-terraces',
    kind: 'eco-terraces',
    title: 'Каскадные эко-террасы на склоне',
    description:
      'Каскадные эко-террасы на склоне к реке Белой с биофильтрацией дождевой воды.',
    coordinates: offset(PAVILION,0,-54,12),
  },
  {
    id: 'future-shuttle-loop',
    kind: 'shuttle-loop',
    title: 'Кольцевая линия беспилотных электро-шаттлов',
    description:
      'Автономный общественный транспорт. Связывает ул. Заки Валиди, сквер Мустая Карима, кампус и обновлённую набережную реки Белой.',
    coordinates: square,
  },
  {
    id: 'future-roof-port',
    kind: 'roof-port',
    title: 'Солнечная обсерватория и дрон-порт экспресс-доставки',
    description: 'На крыше башни «Циолковский» предложены солнечная обсерватория и дрон-порт для доставки образцов в биомедицинский хаб БГМУ.',
    coordinates: MAIN_TOWER.coordinates,
  },
];

export const MARTEN_EGGS: MartenEasterEgg[] = [
  {
    id: 'marten-1',
    place: 'Сквер Мустая Карима',
    hint: 'К северо-востоку от кампуса найдите сквер с памятником поэту Мустаю Кариму.',
    fact: 'В сквере Мустая Карима у Дворца профсоюзов 10 октября 2013 года открыли памятник поэту. Автор скульптуры — Андрей Ковальчук.',
    coordinates: square,
  },
  {
    id: 'marten-2',
    place: IQ_PARK.name,
    hint: 'У входа в IQ-парк со стороны улицы Заки Валиди.',
    fact: 'В IQ-парке находится Евразийский научно-образовательный центр мирового уровня. Здесь вузы Уфы работают вместе с научными организациями и предприятиями.',
    coordinates: iqStop,
  },
  {
    id: 'marten-3',
    place: `Двор у башни «${TOWERS[0].name}»`,
    hint: 'Загляните во двор у самой высокой башни.',
    fact: 'На историческом гербе Уфы, утверждённом в 1782 году, куница бежит по зелёной земле на серебряном фоне.',
    coordinates: COURT,
  },
  {
    id: 'marten-4',
    place: 'Площадь Салавата Юлаева',
    hint: 'К западу от кампуса найдите на карте место памятника Салавату Юлаеву над Белой.',
    fact: '17 ноября 1967 года на высоком берегу Белой открыли памятник Салавату Юлаеву. Автор конной скульптуры — Сосланбек Тавасиев.',
    coordinates: [55.92584,54.71848],
  },
  {
    id: 'marten-5',
    place: 'Склон к реке Белой',
    hint: 'От двора башен двигайтесь на юг к Белой. Остановитесь на склоне над набережной.',
    fact: 'История Уфы связана с высоким берегом Белой. В XVI веке восточнее нынешнего кампуса, у устья Сутолоки, построили деревянную крепость.',
    coordinates: walk(0,-348),
  },
];

export const QUIZ_PROFILES: QuizProfile[] = [
  {
    id: 'architect',
    title: 'Архитектор Уфы',
    description: 'Вам интересны города, среда и архитектура будущего.',
    homeTowerId: 'tower-vernadsky',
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
    homeTowerId: 'tower-aristotle',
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
      { id: 'q5-a', text: 'Вернадский', profile: 'architect' },
      { id: 'q5-b', text: 'Циолковский', profile: 'uas-engineer' },
      { id: 'q5-c', text: 'Аристотель', profile: 'berloga-developer' },
      { id: 'q5-d', text: 'Авиценна', profile: 'bioengineer' },
    ],
  },
];

// Высоты экструзии — отметки над землёй в условном масштабе модели.
const metres = (tower: TowerInfo) => tower.heightUnits / MAIN_TOWER.heightUnits * MAIN_HEIGHT;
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
const IQ_CENTER = IQ_PARK.coordinates;
const IQ_HEIGHT = 28;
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
  ...TOWERS.map((tower) => {
    const center = tower.coordinates;
    return { ...tower, center, ring: petal(center, tower.bearing), height: metres(tower), base: TOWER_LEVELS.stylobate.elevation[1], kind: 'tower' };
  }),
  { ...IQ_PARK, center: IQ_CENTER, height: IQ_HEIGHT, base: 0, kind: 'building', ring: iqOutline },
  { ...GENOME_CENTER, center: GENOME_CENTER.coordinates, height: 16, base: 0, kind: 'building', ring: genomeOutline },
  { ...podium, center: COURT, height: TOWER_LEVELS.stylobate.elevation[1], base: 0, kind: 'podium',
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
  { type:'Feature', properties:{id:IQ_PARK.id,name:IQ_PARK.name,kind:'facade',base:2,height:IQ_HEIGHT-1},
    geometry:{type:'Polygon',coordinates:[[
      ...iqOutline.slice(11,16), [55.93553,54.720409], [55.93589,54.720379], [55.93626,54.720319],
      [55.93661,54.720249], [55.93695,54.720169], iqOutline[11],
    ]]} },
];
for (const [i, { id, name, base, height, center }] of MAP_BUILDINGS.entries()) {
  if (i >= TOWERS.length) break;
  const angle = TOWERS[i].bearing;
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
  ['Площадь Салавата Юлаева', [55.92584,54.71885]], ['УУНиТ', [55.9317,54.72044]],
  [IQ_PARK.name, IQ_CENTER], [GENOME_CENTER.name, GENOME_CENTER.coordinates],
];

const dominant = MAP_BUILDINGS[0];
// OpenMapTiles, poi: Башкирский государственный медицинский университет, корпус № 1.
export const AIR_CORRIDOR = { from: dominant.center, to: [55.9444535,54.7210976] as Coordinates, altitude: dominant.height + 4, landing: 24 };
export const AIR_HUBS = [`Дрон-порт · Башня ${dominant.name}`, 'Биомед-хаб БГМУ'];
export const BRIDGE_CABLES: [Coordinates, Coordinates][] = [];
// Объёмы авторского сценария 2050. Все они появляются на карте вместе с эпохой.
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
dome(offset(dominant.center,0,7),dominant.height,7,5);
volume(oval(offset(dominant.center,0,-6),7,7),dominant.height,dominant.height+1,'#047857');

export const CITY_TOPICS = [
  { title: 'Энергофасады', center: COURT, zoom: 16.7, pitch: 58, bearing: -25,
    text: 'Панели в остеклении семи башен вырабатывают ток. Цель автора — покрыть до 65 % расхода электричества в квартале. Зимой выработку ограничивает короткий световой день.' },
  { title: 'Эко-мост', center: BRIDGE, zoom: 15.6, pitch: 55, bearing: -45,
    text: 'Зелёная аллея соединит набережную с левым берегом Белой. Из Забелья в кампус можно будет пройти пешком или проехать на велосипеде, без потока автомобилей.' },
  { title: 'Шаттлы', center: [55.939,54.7218] as Coordinates, zoom: 13.5, pitch: 52, bearing: 19,
    text: 'От сквера Мустая Карима шаттл идёт к набережной и поднимается к кампусу на улице Заки Валиди. Кольцо поможет тем, кому трудно идти вверх по склону.' },
  { title: 'Эко-террасы', center: PAVILION, zoom: 16.6, pitch: 57, bearing: -35,
    text: 'Три террасы задержат ливневый сток на пути к Белой. После биофильтрации вода пойдёт на полив оранжерей квантового павильона. Зимой купол обогреет тепло грунта.' },
  { title: 'Дрон-порт', center: dominant.center, zoom: 16.8, pitch: 55, bearing: 32,
    text: `${AIR_HUBS.join(' → ')}. В авторском проекте время доставки образцов и наблюдений за Солнцем разделено.` },
];
