import { Component, lazy, Suspense, useEffect, useRef, type ReactNode } from 'react';
import { animate, motion, MotionConfig, useReducedMotion, type Variants } from 'framer-motion';
import { ArrowDown, Box, Building2, FlaskConical, Layers, MapPin, RotateCcw, Scan, Sun } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { TOWERS } from '../data/campusData';

const CampusModel3D = lazy(() => import('./CampusModel3D'));
const facts = [
  { value: 142000, unit: 'м²', label: 'площадь научного кластера', icon: Scan },
  { value: TOWERS.length, unit: 'башен', label: 'ансамбль «Цветок курая»', icon: Building2 },
  { value: 20, plus: true, unit: 'лабораторий', label: 'резиденты Евразийского НОЦ', icon: FlaskConical },
  { value: 4300, plus: true, unit: 'мест', label: 'жилые модули и коворкинги', icon: Layers },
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

class ModelErrorBoundary extends Component<{ children: ReactNode; onError?: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid h-full content-center gap-3 px-6 sm:px-12">
        <h2 className="text-xl font-semibold">Цветок курая</h2>
        <p role="status" className="text-sm text-ink-muted">
          Не удалось открыть 3D-макет. Проверьте поддержку WebGL в браузере.
        </p>
        <ul className="divide-y divide-border text-sm">
          {TOWERS.map((t) => (
            <li key={t.id} className="flex justify-between py-1.5">
              {t.name}
              <span className="font-mono">{t.floors} эт.</span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="w-fit cursor-pointer rounded-xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent-ink"
          onClick={() => this.setState({ failed: false })}
        >
          Попробовать снова
        </button>
      </div>
    );
  }
}

interface HeroSectionProps {
  allowModel: boolean;
  onModelSettled: () => void;
}

export function HeroSection({ allowModel, onModelSettled }: HeroSectionProps) {
  const { era, toggleEra } = useCampus();
  const reduced = useReducedMotion();
  const model = useRef<{ reset: () => void }>(null);
  const future = era === '2050';
  const EraIcon = future ? RotateCcw : Sun;

  function launch() {
    const map = document.getElementById('map-section') ?? document.getElementById('map');
    const target = map ?? document.getElementById('campus-model');
    if (!map) model.current?.reset();
    target?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' });
    target?.focus({ preventScroll: true });
  }

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-labelledby="hero-heading"
        className="mx-auto grid min-h-[86vh] max-w-7xl grid-cols-1 items-center gap-8 px-4 pt-6 pb-16 sm:px-6 lg:grid-cols-12 lg:gap-10"
      >
        <motion.div
          className="@container min-w-0 lg:col-span-5"
          initial={reduced ? false : 'hidden'}
          animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.075 } } }}
        >
          <motion.div
            variants={enter}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[clamp(11px,3cqw,12px)] font-medium text-slate-600"
          >
            <MapPin aria-hidden size={15} className="shrink-0 text-accent" />
            г. Уфа · ул. Заки Валиди — Набережная Белой
          </motion.div>
          <motion.h1
            variants={enter}
            id="hero-heading"
            className="mt-5 text-[clamp(32px,11.7cqw,59px)] leading-[1.03] font-[720] tracking-[-0.055em]"
          >
            Межвузовский <br />
            кампус Уфы:{' '}
            <span className="mt-2 block text-[clamp(24px,8.85cqw,45px)] leading-[1.1] font-[610] tracking-[-0.05em]">
              навигатор настоящего
              <br /> и <span className="text-accent-ink">архитектура 2050</span>
            </span>
          </motion.h1>
          <motion.p
            variants={enter}
            className="mt-4 max-w-[60ch] text-[clamp(14px,3.15cqw,17px)] leading-[1.55] tracking-[-0.015em] text-pretty text-ink-muted"
          >
            Интерактивный 3D-путеводитель по лабораториям Евразийского НОЦ сегодня и объёмная модель
            эко-квартала будущего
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
              {future ? 'Вернуться в 2026' : 'Включить горизонт 2050'}
            </motion.button>
          </motion.div>
          <dl className="mt-6 grid grid-cols-2 gap-2.5">
            {facts.map(({ label, value, plus, unit, icon: Icon }) => (
              <motion.div
                key={label}
                variants={enter}
                className="flex flex-col-reverse justify-end gap-1.5 rounded-2xl border border-border bg-white p-3 shadow-(--card-shadow) @min-[450px]:px-4 @min-[450px]:py-3.5"
              >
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
        <motion.div
          id="campus-model"
          tabIndex={-1}
          role="region"
          aria-label="Архитектурный макет кампуса"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduced ? 0 : 0.5 }}
          className="relative isolate h-[500px] min-w-0 overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 shadow-[0_24px_60px_rgba(15,23,42,0.08)] backdrop-blur-md max-lg:mb-8 sm:h-[580px] lg:col-span-7 lg:h-[clamp(580px,49vw,628px)]"
        >
          {allowModel && (
            <ModelErrorBoundary onError={onModelSettled}>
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
                <CampusModel3D ref={model} onReady={onModelSettled} />
              </Suspense>
            </ModelErrorBoundary>
          )}
        </motion.div>
      </section>
    </MotionConfig>
  );
}
