import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, animate, motion, useInView, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  Clock,
  Leaf,
  MapPinned,
  Sparkles,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import type { EraMode } from '../types/campus';
import { SnowCap } from './WinterOverlay';

type MetricId = 'area' | 'energy' | 'co2' | 'travel' | 'coverage';

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const RU_NUMBER = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });

function formatCount(value: number): string {
  return RU_NUMBER.format(Math.max(0, Math.round(value)));
}

function useCountUp(target: number, active: boolean, reduced: boolean): number {
  const [display, setDisplay] = useState(0);
  const current = useRef(0);

  useEffect(() => {
    if (reduced) {
      current.current = target;
      return undefined;
    }
    if (!active) {
      current.current = 0;
      return undefined;
    }
    const controls = animate(current.current, target, {
      duration: 0.9,
      ease: EASE,
      onUpdate: (value) => {
        current.current = value;
        setDisplay(value);
      },
      onComplete: () => {
        current.current = target;
        setDisplay(target);
      },
    });
    return () => controls.stop();
  }, [target, active, reduced]);

  if (reduced) {
    return target;
  }
  return active ? display : 0;
}

interface MetricProps {
  era: EraMode;
  inView: boolean;
  reduced: boolean;
  index: number;
}

interface MetricShellProps extends MetricProps {
  id: MetricId;
  label: string;
  icon: LucideIcon;
  note: string;
  baseLabel: string;
  targetLabel: string;
  className?: string;
  children: ReactNode;
}

function MetricShell({
  id,
  index,
  label,
  icon: Icon,
  note,
  baseLabel,
  targetLabel,
  era,
  reduced,
  className = '',
  children,
}: MetricShellProps) {
  const isFuture = era === '2050';
  const headingId = `sim-metric-${id}`;

  return (
    <motion.article
      aria-labelledby={headingId}
      data-metric-card={id}
      initial={reduced ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      whileHover={reduced ? undefined : { y: -3, transition: { duration: 0.18, ease: 'easeOut' } }}
      transition={{
        duration: reduced ? 0 : 0.45,
        ease: EASE,
        delay: reduced ? 0 : index * 0.05,
      }}
      className={`@container relative flex h-full flex-col rounded-[28px] border border-border bg-card p-5 shadow-(--card-shadow) transition-colors duration-300 sm:p-6 ${className}`}
    >
      <SnowCap segments={5} />

      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent-ink transition-colors duration-300"
        >
          <Icon size={19} strokeWidth={1.85} />
        </span>
        <div className="min-w-0 pt-0.5">
          <p className="font-mono text-[10px] leading-none font-semibold tracking-[0.16em] text-ink-faint">
            {String(index + 1).padStart(2, '0')}
          </p>
          <h3
            id={headingId}
            className="mt-1.5 text-[13.5px] leading-snug font-semibold tracking-[-0.015em] text-ink"
          >
            {label}
          </h3>
        </div>
      </div>

      <div className="mt-5 flex flex-1 flex-col justify-end">{children}</div>

      <p className="mt-3 text-xs leading-snug text-ink-muted">{note}</p>

      <div className="mt-4 flex items-start justify-between gap-2 border-t border-border pt-3 font-mono text-[10.5px] leading-tight">
        <span
          data-metric-base
          className={`min-w-0 ${isFuture ? 'text-ink-faint' : 'font-semibold text-ink'}`}
        >
          {baseLabel}
        </span>
        <ArrowRight aria-hidden="true" size={13} className="mt-0.5 shrink-0 text-ink-faint" />
        <span
          data-metric-target
          className={`min-w-0 text-right ${isFuture ? 'font-semibold text-accent-ink' : 'text-ink-faint'}`}
        >
          {targetLabel}
        </span>
      </div>
    </motion.article>
  );
}

function AreaCard({ era, inView, reduced, index }: MetricProps) {
  const isFuture = era === '2050';
  const area = useCountUp(142000, inView && isFuture, reduced);
  const bars = [60, 52, 52, 40, 40, 30, 30];

  return (
    <MetricShell
      id="area"
      index={index}
      icon={Building2}
      label="Площадь и инфраструктура кампуса"
      note="Полный комплекс 142 000+ м² и 7 башен"
      baseLabel="IQ-парк + Геномный центр"
      targetLabel="142 000+ м² · 7 башен"
      era={era}
      inView={inView}
      reduced={reduced}
      className="md:col-span-3"
    >
      <div className="flex min-h-[124px] flex-col justify-end gap-4 min-[440px]:flex-row min-[440px]:items-end min-[440px]:justify-between">
        <div className="min-w-0 flex-1">
          <AnimatePresence mode="wait" initial={false}>
            {isFuture ? (
              <motion.div
                key="area-2050"
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: reduced ? 0 : 0.22, ease: EASE }}
              >
                <p
                  data-metric-value
                  aria-hidden="true"
                  className="flex flex-wrap items-baseline gap-x-1.5"
                >
                  <span className="font-mono-num text-[clamp(2.25rem,11cqw,3.5rem)] leading-[0.92] font-bold tracking-[-0.055em] tabular-nums text-ink">
                    {formatCount(area)}+
                  </span>
                  <span className="text-base font-semibold text-ink-muted">м²</span>
                </p>
                <p className="mt-2 font-mono text-[10.5px] leading-none font-medium text-accent-ink">
                  7 башен · общий стилобат
                </p>
                <span className="sr-only">Полный комплекс 142 000+ м² и 7 башен</span>
              </motion.div>
            ) : (
              <motion.div
                key="area-2026"
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: reduced ? 0 : 0.22, ease: EASE }}
              >
                <p
                  data-metric-value
                  className="text-[clamp(1.25rem,6.2cqw,1.65rem)] leading-[1.15] font-bold tracking-[-0.04em] text-ink"
                >
                  IQ-парк
                  <br />
                  + Геномный центр
                </p>
                <p className="mt-2 font-mono text-[10.5px] leading-none font-medium text-accent-ink">
                  2 действующие площадки
                </p>
                <span className="sr-only">IQ-парк и Геномный центр</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div
          aria-hidden="true"
          className="flex h-[78px] shrink-0 items-end gap-1.5 rounded-2xl border border-border bg-page px-3 py-2.5 sm:h-[92px] sm:gap-2 sm:px-3.5 sm:py-3"
        >
          {bars.map((height, barIndex) => {
            const filled = isFuture || barIndex < 2;
            return (
              <span
                key={barIndex}
                className="relative block w-2.5 overflow-hidden rounded-full bg-border/70 sm:w-3"
                style={{ height }}
              >
                <motion.span
                  data-area-bar={barIndex}
                  className="absolute inset-0 rounded-full bg-accent"
                  style={{ transformOrigin: 'bottom' }}
                  initial={false}
                  animate={{ scaleY: filled ? 1 : 0, opacity: filled ? 1 : 0.25 }}
                  transition={{
                    duration: reduced ? 0 : 0.55,
                    ease: EASE,
                    delay: reduced ? 0 : isFuture ? barIndex * 0.045 : barIndex * 0.025,
                  }}
                />
              </span>
            );
          })}
        </div>
      </div>
    </MetricShell>
  );
}

function EnergyCard({ era, inView, reduced, index }: MetricProps) {
  const isFuture = era === '2050';
  const target = isFuture ? 76 : 18;
  const value = useCountUp(target, inView, reduced);
  const radius = 46;
  const circumference = 2 * Math.PI * radius;

  return (
    <MetricShell
      id="energy"
      index={index}
      icon={Zap}
      label="Энергоавтономность комплекса"
      note="Энергофасады и солнечные панели"
      baseLabel="18%"
      targetLabel="76%"
      era={era}
      inView={inView}
      reduced={reduced}
      className="md:col-span-3"
    >
      <div className="flex min-h-[124px] items-center justify-between gap-4">
        <div className="min-w-0">
          <p
            data-metric-value
            aria-hidden="true"
            className="flex items-baseline font-mono-num text-[clamp(2.9rem,13cqw,4.5rem)] leading-[0.9] font-bold tracking-[-0.06em] tabular-nums text-ink"
          >
            {Math.round(value)}
            <span className="ml-1 text-[0.42em] font-semibold tracking-[-0.02em] text-ink-muted">%</span>
          </p>
          <p className="mt-2.5 font-mono text-[10.5px] leading-none font-medium text-accent-ink">
            {isFuture ? 'энергофасады + солнце' : 'стартовый уровень'}
          </p>
          <span className="sr-only">
            {isFuture
              ? 'Энергоавтономность комплекса 76 процентов'
              : 'Энергоавтономность комплекса 18 процентов'}
          </span>
        </div>

        <div className="relative size-[116px] shrink-0 sm:size-[136px]">
          <svg viewBox="0 0 112 112" className="size-full -rotate-90" aria-hidden="true">
            <circle
              cx="56"
              cy="56"
              r={radius}
              fill="none"
              stroke="var(--color-border)"
              strokeWidth="10"
            />
            <motion.circle
              data-energy-ring
              cx="56"
              cy="56"
              r={radius}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={false}
              animate={{
                strokeDashoffset: inView ? circumference * (1 - target / 100) : circumference,
              }}
              transition={{ duration: reduced ? 0 : 0.9, ease: EASE }}
            />
          </svg>
          <span aria-hidden="true" className="absolute inset-0 grid place-items-center">
            <span className="font-mono text-[10px] font-semibold tracking-[0.1em] text-ink-faint">
              {isFuture ? '2050' : '2026'}
            </span>
          </span>
        </div>
      </div>
    </MetricShell>
  );
}

function Co2Card({ era, inView, reduced, index }: MetricProps) {
  const isFuture = era === '2050';
  const value = useCountUp(4850, inView && isFuture, reduced);

  return (
    <MetricShell
      id="co2"
      index={index}
      icon={Leaf}
      label="Снижение выбросов CO₂ в квартале"
      note="Эко-мост и электро-шаттлы"
      baseLabel="Базовый уровень"
      targetLabel="−4 850 т/год"
      era={era}
      inView={inView}
      reduced={reduced}
      className="md:col-span-2"
    >
      <div className="flex min-h-[112px] flex-col justify-end gap-4">
        <div className="flex min-h-[64px] items-end">
          <AnimatePresence mode="wait" initial={false}>
            {isFuture ? (
              <motion.p
                key="co2-2050"
                data-metric-value
                aria-hidden="true"
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: reduced ? 0 : 0.22, ease: EASE }}
                className="flex flex-wrap items-baseline gap-x-2"
              >
                <span className="font-mono-num text-[clamp(2.35rem,11cqw,3.35rem)] leading-[0.95] font-bold tracking-[-0.055em] tabular-nums text-ink">
                  −{formatCount(value)}
                </span>
                <span className="text-sm font-semibold text-ink-muted">т/год</span>
              </motion.p>
            ) : (
              <motion.p
                key="co2-2026"
                data-metric-value
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: reduced ? 0 : 0.22, ease: EASE }}
                className="text-[clamp(1.45rem,6.2cqw,1.85rem)] leading-[1.08] font-bold tracking-[-0.04em] text-ink"
              >
                Базовый уровень
              </motion.p>
            )}
          </AnimatePresence>
          <span className="sr-only">
            {isFuture
              ? 'Снижение выбросов CO₂ на 4 850 тонн в год'
              : 'Базовый уровень выбросов CO₂'}
          </span>
        </div>

        <div
          aria-hidden="true"
          className="relative h-2 w-full overflow-hidden rounded-full bg-border/60"
        >
          <motion.div
            data-co2-bar
            className="h-full w-full origin-left rounded-full bg-accent"
            initial={false}
            animate={{ scaleX: inView && isFuture ? 1 : 0 }}
            transition={{ duration: reduced ? 0 : 0.85, ease: EASE }}
          />
        </div>
      </div>
    </MetricShell>
  );
}

function TravelCard({ era, inView, reduced, index }: MetricProps) {
  const isFuture = era === '2050';
  const target = isFuture ? 14 : 38;
  const minutes = useCountUp(target, inView, reduced);
  const barScale = target / 38;

  return (
    <MetricShell
      id="travel"
      index={index}
      icon={Clock}
      label="Время пути из Забелья и центра до кампуса"
      note="Вантовый Эко-мост"
      baseLabel="38 мин"
      targetLabel="14 мин"
      era={era}
      inView={inView}
      reduced={reduced}
      className="md:col-span-2"
    >
      <div className="flex min-h-[112px] flex-col justify-end gap-4">
        <div className="flex min-h-[64px] items-end">
          <p data-metric-value aria-hidden="true" className="flex items-baseline gap-2">
            <span className="font-mono-num text-[clamp(2.9rem,13.5cqw,4rem)] leading-[0.9] font-bold tracking-[-0.06em] tabular-nums text-ink">
              {Math.round(minutes)}
            </span>
            <span className="text-sm font-semibold text-ink-muted">мин</span>
          </p>
          <span className="sr-only">{`Время пути ${target} минут`}</span>
        </div>

        <div
          aria-hidden="true"
          className="relative h-2 w-full overflow-hidden rounded-full bg-border/60"
        >
          <motion.div
            data-travel-bar
            className="h-full w-full origin-left rounded-full bg-accent"
            initial={false}
            animate={{ scaleX: inView ? barScale : 0 }}
            transition={{ duration: reduced ? 0 : 0.85, ease: EASE }}
          />
        </div>
      </div>
    </MetricShell>
  );
}

function CoverageCard({ era, inView, reduced, index }: MetricProps) {
  const isFuture = era === '2050';
  const target = isFuture ? 18000 : 6500;
  const value = useCountUp(target, inView, reduced);
  const barScale = target / 18000;

  return (
    <MetricShell
      id="coverage"
      index={index}
      icon={Users}
      label="Доступность лабораторий для школьников и студентов"
      note="Экскурсии, кружки и проектные смены"
      baseLabel="6 500 чел./год"
      targetLabel="18 000 чел./год"
      era={era}
      inView={inView}
      reduced={reduced}
      className="md:col-span-2"
    >
      <div className="flex min-h-[112px] flex-col justify-end gap-4">
        <div className="flex min-h-[64px] items-end">
          <p
            data-metric-value
            aria-hidden="true"
            className="flex flex-wrap items-baseline gap-x-2"
          >
            <span className="font-mono-num text-[clamp(2.35rem,11cqw,3.35rem)] leading-[0.95] font-bold tracking-[-0.055em] tabular-nums text-ink">
              {formatCount(value)}
            </span>
            <span className="text-[13px] font-semibold text-ink-muted">чел./год</span>
          </p>
          <span className="sr-only">
            {`${isFuture ? '18 000' : '6 500'} человек в год`}
          </span>
        </div>

        <div
          aria-hidden="true"
          className="relative h-2 w-full overflow-hidden rounded-full bg-border/60"
        >
          <motion.div
            data-coverage-bar
            className="h-full w-full origin-left rounded-full bg-accent"
            initial={false}
            animate={{ scaleX: inView ? barScale : 0 }}
            transition={{ duration: reduced ? 0 : 0.85, ease: EASE }}
          />
        </div>
      </div>
    </MetricShell>
  );
}

export function FutureSimulator() {
  const { era, setEra } = useCampus();
  const reduced = Boolean(useReducedMotion());
  const gridRef = useRef<HTMLDivElement>(null);
  const inView = useInView(gridRef, { once: true, amount: 0.15 });
  const isFuture = era === '2050';
  const [scrollRequest, setScrollRequest] = useState(0);

  // Прокручиваем после коммита эпохи 2050: блоки выше карты меняют высоту,
  // и синхронный scrollIntoView до перерисовки остановился бы выше цели.
  useEffect(() => {
    if (scrollRequest === 0) return undefined;
    let inner = 0;
    const outer = window.requestAnimationFrame(() => {
      inner = window.requestAnimationFrame(() => {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        document.getElementById('map')?.scrollIntoView({
          behavior: reduceMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      });
    });
    return () => {
      window.cancelAnimationFrame(outer);
      window.cancelAnimationFrame(inner);
    };
  }, [scrollRequest]);

  const revealOnMap = () => {
    setEra('2050');
    setScrollRequest((value) => value + 1);
  };

  const metricProps: MetricProps = { era, inView, reduced, index: 0 };

  return (
    <section
      id="simulator"
      className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8"
      aria-labelledby="simulator-heading"
    >
      <motion.div
        className="mb-7"
        initial={reduced ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: reduced ? 0 : 0.45, ease: EASE }}
      >
        <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 font-mono text-[11px] font-semibold text-accent-ink transition-colors duration-300 sm:text-xs">
          <Sparkles aria-hidden="true" size={16} className="shrink-0" />
          ПУЛЬС РАЗВИТИЯ УФЫ · 2026 → 2050
        </div>
        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <h2
            id="simulator-heading"
            className="max-w-[20ch] text-[clamp(1.75rem,2.82vw,2.5rem)] leading-[1.08] font-bold tracking-[-0.045em] text-balance"
          >
            Пульс развития Уфы: 2026 → 2050
          </h2>
          <p className="max-w-[58ch] text-pretty text-sm leading-relaxed text-ink-muted sm:text-base lg:text-right">
            {isFuture
              ? 'К 2050 году кампус становится полным комплексом из семи башен, а энергофасады, эко-мост и шаттлы меняют среду квартала. Числа — авторские ориентиры, не официальный прогноз.'
              : 'Сегодня работают IQ-парк и Геномный центр, а семь башен готовятся принять резидентов. Пять показателей фиксируют старт, от которого авторский сценарий ведёт Уфу к 2050 году.'}
          </p>
        </div>
      </motion.div>

      <div className="relative rounded-[34px] border border-border bg-card p-3 shadow-(--card-shadow) sm:p-5">
        <SnowCap segments={18} />

        <div className="flex flex-wrap items-center justify-between gap-3 px-2 pt-1.5 pb-4">
          <div className="flex flex-wrap items-center gap-2.5" aria-label="Сравнение эпох">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-300 ${
                isFuture
                  ? 'border-border bg-page text-ink-faint'
                  : 'border-accent/30 bg-accent-soft text-accent-ink'
              }`}
            >
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${isFuture ? 'bg-border' : 'bg-accent'}`}
              />
              Было в 2026
            </span>
            <ArrowRight aria-hidden="true" size={15} className="text-ink-faint" />
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-300 ${
                isFuture
                  ? 'border-accent/30 bg-accent-soft text-accent-ink'
                  : 'border-border bg-page text-ink-faint'
              }`}
            >
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${isFuture ? 'bg-accent' : 'bg-border'}`}
              />
              Станет к 2050
            </span>
          </div>
          <span className="font-mono text-[10.5px] font-medium tracking-[0.04em] text-ink-faint">
            5 ориентиров · авторская модель
          </span>
        </div>

        <div
          ref={gridRef}
          className="grid grid-cols-1 items-stretch gap-3.5 md:grid-cols-6 md:gap-4"
        >
          <AreaCard {...metricProps} index={0} />
          <EnergyCard {...metricProps} index={1} />
          <Co2Card {...metricProps} index={2} />
          <TravelCard {...metricProps} index={3} />
          <CoverageCard {...metricProps} index={4} />
        </div>

        <div className="mt-5 flex flex-col items-start justify-between gap-4 border-t border-border px-1 pt-5 sm:flex-row sm:items-center">
          <p className="max-w-[55ch] text-xs leading-relaxed text-ink-faint">
            {isFuture
              ? 'На 3D-карте уже открыт сценарий 2050 года: энергофасады, эко-мост, электро-шаттлы и коридор БАС.'
              : 'Кнопка переключит карту в 2050 год и покажет энергофасады, эко-мост, электро-шаттлы и коридор БАС.'}
          </p>
          <motion.button
            type="button"
            onClick={revealOnMap}
            whileHover={reduced ? undefined : { y: -2 }}
            whileTap={reduced ? undefined : { scale: 0.985 }}
            className="group inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-accent-ink px-5 text-sm font-semibold text-on-accent transition-colors duration-300 hover:bg-accent-strong sm:w-auto"
          >
            <MapPinned
              aria-hidden="true"
              size={17}
              className="shrink-0 transition-transform duration-200 ease-out group-hover:-rotate-6 motion-reduce:transform-none"
            />
            Увидеть трансформацию на 3D-карте
            <ArrowRight
              aria-hidden="true"
              size={16}
              className="shrink-0 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transform-none"
            />
          </motion.button>
        </div>
      </div>
    </section>
  );
}

export default FutureSimulator;
