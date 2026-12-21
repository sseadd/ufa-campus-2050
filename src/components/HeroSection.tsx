import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  animate,
  motion,
  MotionConfig,
  useReducedMotion,
  type Variants,
} from 'framer-motion';
import {
  ArrowDown,
  ArrowUpRight,
  Box,
  Building2,
  BusFront,
  FlaskConical,
  GraduationCap,
  Layers,
  MapPin,
  PanelsTopLeft,
  Ruler,
  RotateCcw,
  Scan,
  Sprout,
  Sun,
  Telescope,
  Waypoints,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { BUILD_STATUS, CAMPUS_ENGINEERING, CAMPUS_SHUTTLE, HOUSING_CAPACITY, IQ_SITES, TOWERS, type EngineeringTopic } from '../data/campusData';
import type { CampusModelHandle } from './CampusModel3D';
import { ModelErrorBoundary } from './ModelErrorBoundary';
import { SnowCap } from './WinterOverlay';

const CampusModel3D = lazy(() => import('./CampusModel3D'));
const facts = [
  { value: 142000, plus: true, unit: 'м²', label: 'площадь всего комплекса', icon: Scan },
  { value: TOWERS.length, unit: 'башен', label: 'ансамбль «Цветок курая»', icon: Building2 },
  { value: IQ_SITES, unit: 'площадки', label: 'лаборатории и центры IQ-парка', icon: FlaskConical },
  { value: HOUSING_CAPACITY, unit: 'мест', label: 'для проживания по проекту', icon: Layers },
];

const enter: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.48, ease: [0.2, 0.72, 0.22, 1] } },
};
const format = new Intl.NumberFormat('ru-RU', { useGrouping: 'always' });
const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - 2 ** (-10 * t));

function Counter({ value }: { value: number }) {
  const number = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const node = number.current;
    if (!node || reduced) return;
    const animation = animate(0, value, {
      duration: 1.3,
      ease: easeOutExpo,
      delay: 0.28,
      onUpdate: (n) => {
        node.textContent = format.format(Math.round(n));
      },
    });
    return () => animation.stop();
  }, [value, reduced]);
  return (
    <>
      <span className="sr-only">{format.format(value)}</span>
      <span aria-hidden ref={number}>
        {reduced ? format.format(value) : 0}
      </span>
    </>
  );
}

const topicIcons = { facades: PanelsTopLeft, bridges: Waypoints, roof: Telescope, terraces: Sprout };

function EngineeringReview({
  topic,
  onChange,
  onInspect,
  available,
}: {
  topic: EngineeringTopic;
  onChange: (id: EngineeringTopic) => void;
  onInspect: CampusModelHandle['inspect'];
  available: boolean;
}) {
  const reduced = useReducedMotion();
  const item = CAMPUS_ENGINEERING.find((entry) => entry.id === topic)!;
  return (
    <motion.section
      id="campus-engineering"
      tabIndex={-1}
      aria-labelledby="engineering-heading"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.38, ease: [0.22, 0.74, 0.28, 1] }}
      className="overflow-clip outline-none!"
    >
      <div className="min-h-[calc(100svh-8rem)] pt-4 pb-16">
        <p className="mb-2 text-sm font-semibold text-emerald-700">Авторская концепция модернизации</p>
        <h2
          id="engineering-heading"
          className="text-[clamp(26px,3.3vw,44px)] leading-tight font-semibold tracking-[-0.045em] text-balance"
        >
          Архитектура и инженерия кампуса{' '}
          <span className="font-mono whitespace-nowrap text-emerald-700">· 2050</span>
        </h2>
        <div
          role="tablist"
          aria-label="Элементы кампуса"
          className="mt-6 grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3"
        >
          {CAMPUS_ENGINEERING.map(({ id, label }, i) => {
            const Icon = topicIcons[id];
            const selected = topic === id;
            return (
              <button
                key={id}
                id={`tab-${id}`}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls={`panel-${id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => onChange(id)}
                onKeyDown={(event) => {
                  const count = CAMPUS_ENGINEERING.length;
                  const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: count - 1 }[event.key];
                  if (next === undefined) return;
                  event.preventDefault();
                  const target = CAMPUS_ENGINEERING[(next + count) % count].id;
                  onChange(target);
                  document.getElementById(`tab-${target}`)?.focus({ preventScroll: true });
                }}
                className={`relative flex min-h-14 cursor-pointer flex-wrap items-center gap-x-2 rounded-xl border px-2 py-2 text-left text-xs font-semibold motion-safe:transition-colors sm:px-4 sm:text-sm lg:gap-x-3 lg:py-4 lg:text-base ${selected ? 'border-emerald-600 bg-emerald-50 text-emerald-900' : 'border-border bg-white text-ink-muted hover:border-emerald-400 hover:text-emerald-800'}`}
              >
                <span className="font-mono text-xs text-emerald-700">0{i + 1}</span>
                {label}
                <Icon size={19} aria-hidden className="ml-auto hidden lg:block" />
                {selected && (
                  <motion.span
                    layoutId="engineering-marker"
                    className="absolute inset-x-4 bottom-0 h-0.5 bg-emerald-500"
                  />
                )}
              </button>
            );
          })}
        </div>
        {CAMPUS_ENGINEERING.map(({ id }) => (
          <div
            key={id}
            role="tabpanel"
            id={`panel-${id}`}
            aria-labelledby={`tab-${id}`}
            hidden={id !== topic}
            tabIndex={0}
            className="mt-4 rounded-2xl"
          >
            {id === topic && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduced ? 0 : 0.25 }}
                className="overflow-hidden rounded-2xl border border-border bg-white shadow-(--card-shadow)"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-[linear-gradient(#94a3b812_1px,transparent_1px),linear-gradient(90deg,#94a3b812_1px,transparent_1px)] bg-size-[20px_20px] p-5 lg:px-7 lg:py-6">
                  <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">{item.title}</h3>
                  {available && (
                    <button
                      type="button"
                      onClick={() => onInspect(id)}
                      className="group flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 motion-safe:transition-transform active:scale-[0.98]"
                    >
                      <Box size={17} aria-hidden /> {item.focus}
                      <ArrowUpRight
                        size={16}
                        aria-hidden
                        className="motion-safe:transition-transform group-hover:-translate-y-0.5"
                      />
                    </button>
                  )}
                </div>
                <div className="grid divide-y divide-border lg:grid-cols-3 lg:divide-x lg:divide-y-0">
                  {[
                    { title: 'Инженерное и архитектурное устройство', text: item.structure, icon: Ruler },
                    { title: 'Какие задачи науки и учёбы решает', text: item.study, icon: GraduationCap },
                    {
                      title: 'Как оценить эффект к 2050 году',
                      text: item.effect,
                      icon: Scan,
                      metric: item.metric,
                    },
                  ].map(({ title, text, icon: Icon, metric }, index) => (
                    <motion.div
                      key={title}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: reduced ? 0 : 0.24, delay: reduced ? 0 : 0.05 * index }}
                      className="p-5 lg:p-7"
                    >
                      <h4 className="flex items-start gap-3 leading-snug font-semibold tracking-tight text-balance lg:min-h-11">
                        <Icon size={20} aria-hidden className="mt-0.5 shrink-0 text-emerald-700" />
                        {title}
                      </h4>
                      {metric && (
                        <div className="mt-4 font-mono text-xl font-bold tracking-tight text-emerald-700">
                          {metric}
                        </div>
                      )}
                      <p className="mt-3 text-[15px] leading-relaxed text-pretty text-ink-muted">{text}</p>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        ))}
        <button
          type="button"
          disabled={!available}
          onClick={() => onInspect('shuttle')}
          className="group mt-4 flex w-full items-center gap-4 rounded-2xl border border-border bg-white p-5 text-left shadow-(--card-shadow) enabled:cursor-pointer enabled:hover:border-emerald-500 motion-safe:transition motion-safe:enabled:hover:-translate-y-0.5 lg:px-7"
        >
          <BusFront className="hidden shrink-0 text-emerald-700 sm:block" aria-hidden size={26} />
          <span className="flex flex-1 flex-wrap items-center justify-between gap-3">
            <span className="basis-full lg:basis-3/4">
              <strong className="font-semibold">{CAMPUS_SHUTTLE.title}</strong>
              <span className="mt-1 block text-sm leading-relaxed text-ink-muted">
                {CAMPUS_SHUTTLE.description}
              </span>
            </span>
            {available && (
              <span className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                К шаттлу на макете{' '}
                <ArrowUpRight
                  size={17}
                  aria-hidden
                  className="motion-safe:transition-transform group-hover:-translate-y-0.5"
                />
              </span>
            )}
          </span>
        </button>
      </div>
    </motion.section>
  );
}

interface HeroSectionProps {
  allowModel: boolean;
  onModelSettled: () => void;
}

// Фиксируем положение до изменения DOM и восстанавливаем его до отрисовки.
// Так появление разбора над картой не запускает вторую анимацию высоты страницы.
class SectionScrollAnchor extends Component<{ children: ReactNode; future: boolean }> {
  getSnapshotBeforeUpdate(previous: Readonly<{ future: boolean }>) {
    if (previous.future === this.props.future) return null;
    for (const id of ['map', 'tower']) {
      const section = document.getElementById(id);
      if (!section) continue;
      const { top, bottom } = section.getBoundingClientRect();
      if (top < window.innerHeight && bottom > 96) return { section, top };
    }
    return null;
  }

  componentDidUpdate(_: unknown, __: unknown, snapshot: { section: HTMLElement; top: number } | null) {
    if (!snapshot) return;
    const delta = snapshot.section.getBoundingClientRect().top - snapshot.top;
    if (Math.abs(delta) > 0.5) window.scrollBy({ top: delta, behavior: 'instant' });
  }

  render() { return this.props.children; }
}

export function HeroSection({ allowModel, onModelSettled }: HeroSectionProps) {
  const { era, toggleEra } = useCampus();
  const reduced = useReducedMotion();
  const model = useRef<CampusModelHandle>(null);
  const [topic, setTopic] = useState<EngineeringTopic>('facades');
  const [available, setAvailable] = useState(false);
  const future = era === '2050';
  const EraIcon = future ? RotateCcw : Sun;

  const scrollTo = useCallback(
    (id: string) => {
      const target = document.getElementById(id);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' });
    },
    [reduced],
  );

  const previousEra = useRef(era);
  useLayoutEffect(() => {
    if (previousEra.current === era) return;
    previousEra.current = era;
    // Смена эпохи в навигаторе не должна возвращать зрителя на первый экран.
    const section = document.getElementById('map');
    const map = section?.getBoundingClientRect();
    if (document.fullscreenElement || (map && map.top < window.innerHeight)) return;
    const frame = document.getElementById('campus-model')?.getBoundingClientRect();
    if (frame && (frame.bottom < 96 || (future && frame.bottom > window.innerHeight - 76))) {
      const id = requestAnimationFrame(() => scrollTo('campus-model'));
      return () => cancelAnimationFrame(id);
    }
  }, [era, future, scrollTo]);

  function launch() {
    const map = document.getElementById('map-section') ?? document.getElementById('map');
    if (!map) model.current?.reset();
    scrollTo(map?.id ?? 'campus-model');
  }

  return (
    <MotionConfig reducedMotion="user">
      {/* main уже оставляет 96 px под шапкой. Учитываем половину этого отступа здесь. */}
      <section aria-labelledby="hero-heading" className="mx-auto -mt-12 max-w-7xl px-4 pt-24 pb-12 sm:px-6">
        <div className="grid min-h-[calc(100svh-9rem)] grid-cols-1 content-start items-start gap-x-10 gap-y-10 pb-24 min-[880px]:grid-cols-[5fr_7fr] min-[880px]:content-center min-[880px]:gap-y-0">
          <motion.div
            className="@container min-w-0 min-[880px]:col-start-1 min-[880px]:row-start-1"
            initial={reduced ? false : 'hidden'}
            animate="visible"
            variants={{ visible: { transition: { staggerChildren: 0.075 } } }}
          >
            <motion.div
              variants={enter}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[clamp(11px,3cqw,12px)] font-medium text-slate-600"
            >
              <MapPin aria-hidden size={15} className="shrink-0 text-accent" />
              Евразийский НОЦ · Уфа · ул. Заки Валиди
            </motion.div>
            <motion.h1
              variants={enter}
              id="hero-heading"
              className="mt-5 text-[clamp(32px,11.7cqw,59px)] leading-[1.03] font-[720] tracking-[-0.055em]"
            >
              Межвузовский <br />
              кампус Уфы:{' '}
              <span className="mt-2 block text-[clamp(24px,8.85cqw,45px)] leading-[1.1] font-[610] tracking-[-0.05em]">
                {future ? <>архитектура <span className="text-accent-ink">2050 года</span></> : <>семь башен<br /><span className="text-accent-ink">«Цветка курая»</span></>}
              </span>
            </motion.h1>
            <motion.p
              variants={enter}
              className="mt-4 max-w-[60ch] text-[clamp(14px,3.15cqw,17px)] leading-[1.55] tracking-[-0.015em] text-pretty text-ink-muted"
            >
              {future ? 'Авторская концепция. Выберите башню и узнайте, как могут измениться её фасады, крыша и переходы между корпусами.' : `IQ-парк и Геномный центр уже принимают студентов и школьников. ${BUILD_STATUS}`}
            </motion.p>
            <motion.div
              variants={enter}
              className="mt-6 grid gap-2.5 text-[clamp(12px,2.85cqw,14px)] font-semibold tracking-[-0.015em] @min-[400px]:grid-cols-2"
            >
              <motion.button
                type="button"
                onClick={launch}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                className="group flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent-ink px-2 text-white shadow-[0_6px_16px_var(--accent-soft)]"
              >
                Запустить 3D-навигатор{' '}
                <ArrowDown
                  aria-hidden
                  size={17}
                  className="motion-safe:transition-transform motion-safe:group-hover:translate-y-0.5"
                />
              </motion.button>
              <motion.button
                type="button"
                onClick={toggleEra}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-2 text-slate-800 shadow-xs hover:border-accent"
              >
                <EraIcon size={17} aria-hidden className="text-accent-ink" />
                {future ? 'Вернуться в 2026' : 'Заглянуть в будущее'}
              </motion.button>
            </motion.div>
            <dl className="mt-6 grid grid-cols-2 gap-4">
              {facts.map(({ label, value, plus, unit, icon: Icon }) => (
                <motion.div
                  key={label}
                  variants={enter}
                  className="relative flex flex-col-reverse justify-end gap-1.5 rounded-2xl border border-border bg-white p-3 shadow-(--card-shadow) @min-[450px]:px-4 @min-[450px]:py-3.5"
                >
                  <SnowCap segments={5} />
                  <dt className="text-[clamp(11px,2.52cqw,12.5px)] leading-snug tracking-[-0.015em] text-ink-muted">
                    {label}
                  </dt>
                  <dd className="flex flex-wrap items-baseline gap-x-1.5 text-[clamp(12px,3cqw,15px)] font-medium tracking-tight">
                    <span className="font-mono text-[clamp(21px,5.6cqw,28px)] leading-tight font-bold tracking-[-0.065em] tabular-nums">
                      <Counter value={value} />
                      {plus && '+'}
                    </span>
                    {unit}
                    <Icon
                      aria-hidden
                      size={18}
                      strokeWidth={1.65}
                      className="ml-auto hidden self-center text-accent @min-[465px]:block"
                    />
                  </dd>
                </motion.div>
              ))}
            </dl>
          </motion.div>
          {!future && <div className="-mt-6 text-xs leading-relaxed text-ink-muted min-[880px]:col-start-1 min-[880px]:row-start-2 min-[880px]:mt-4">
            <p>Имена башен и высотные группы опубликованы. Их привязка на схеме, научные профили и распределение вузов — авторская концепция.</p>
            <details className="mt-1 [&_a]:text-accent-ink [&_a]:underline">
              <summary className="w-fit cursor-pointer py-1 font-semibold text-accent-ink">Источники и сроки строительства</summary>
              <p>На сайте кампуса: <a href="https://campusufa.ru/news/1726" target="_blank" rel="noreferrer">имена башен и площадь</a>,{' '}
                <a href="https://campusufa.ru/news/1878" target="_blank" rel="noreferrer">лаборатории и центры</a>,{' '}
                <a href="https://campusufa.ru/news/1882" target="_blank" rel="noreferrer">ход стройки на 11 декабря 2026 года</a>.</p>
              <p className="mt-1">В модели использованы <a href="https://www.bashinform.ru/news/obrazovanie/2025-07-24/stroitelstvo-vtoroy-ocheredi-mezhvuzovskogo-kampusa-ufy-idet-po-planu-4324976" target="_blank" rel="noreferrer">четыре группы этажности</a>. Стилобат показан трёхэтажным. Поэтажная схема условная.</p>
              <p className="mt-1"><a href="https://ufa.bfm.ru/news/68117" target="_blank" rel="noreferrer">План заселения</a> объявили в апреле 2026 года. В разделе <a href="https://campusufa.ru/infrastructure" target="_blank" rel="noreferrer">«Инфраструктура»</a> для ввода комплекса указан другой срок — декабрь 2028 года. Даты могут измениться.</p>
            </details>
          </div>}
          <motion.div
            id="campus-model"
            tabIndex={-1}
            role="region"
            aria-label="Архитектурный макет кампуса"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: reduced ? 0 : 0.5 }}
            className="relative isolate h-[clamp(490px,72svh,630px)] min-w-0 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_24px_60px_rgba(15,23,42,0.08)] outline-none! min-[880px]:top-[52px] min-[880px]:col-start-2 min-[880px]:row-start-1 min-[880px]:h-[clamp(500px,70svh,660px)]"
          >
            {allowModel && (
              <ModelErrorBoundary
                onError={() => {
                  setAvailable(false);
                  onModelSettled();
                }}
              >
                <Suspense
                  fallback={
                    <div
                      role="status"
                      className="flex h-full items-center justify-center gap-2 text-sm text-ink-muted"
                    >
                      <Box className="text-accent" size={20} />
                      Загрузка макета…
                    </div>
                  }
                >
                  <CampusModel3D
                    ref={model}
                    onReady={() => {
                      setAvailable(true);
                      onModelSettled();
                    }}
                    onReview={(id) => {
                      if (id) setTopic(id);
                      scrollTo('campus-engineering');
                    }}
                  />
                </Suspense>
              </ModelErrorBoundary>
            )}
          </motion.div>
        </div>
        <SectionScrollAnchor future={future}>
          {future && (
            <EngineeringReview
              key="engineering"
              topic={topic}
              onChange={setTopic}
              available={available}
              onInspect={(id) => {
                model.current?.inspect(id);
                scrollTo('campus-model');
              }}
            />
          )}
        </SectionScrollAnchor>
      </section>
    </MotionConfig>
  );
}
