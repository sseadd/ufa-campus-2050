import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, FlaskConical, GraduationCap, Layers, MapPin } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { LABS } from '../data/campusData';
import type { EraMode, LabInfo } from '../types/campus';
import { SnowCap } from './WinterOverlay';

const EASE: [number, number, number, number] = [0.2, 0.72, 0.22, 1];

function mapObjectId(lab: LabInfo): string | null {
  return lab.buildingId ?? lab.towerId ?? null;
}

interface LabCardProps {
  lab: LabInfo;
  index: number;
  era: EraMode;
  reduced: boolean;
  onShow: () => void;
}

function LabCard({ lab, index, era, reduced, onShow }: LabCardProps) {
  const isFuture = era === '2050';
  const isProject = !isFuture && lab.status === 'project';
  const content = isFuture ? lab.future : lab.now;
  const titleId = `${lab.id}-title`;

  const badgeClass = isProject
    ? 'border-dashed border-border bg-page text-ink-muted'
    : 'border-accent/30 bg-accent-soft text-accent-ink';
  const schoolClass = isFuture
    ? 'border-accent/20 bg-accent-soft/50'
    : 'border-border bg-page';

  return (
    <motion.article
      aria-labelledby={titleId}
      data-lab-id={lab.id}
      data-status={lab.status}
      initial={reduced ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      whileHover={reduced ? undefined : { y: -3, transition: { duration: 0.18, ease: 'easeOut' } }}
      transition={{
        duration: reduced ? 0 : 0.42,
        ease: EASE,
        delay: reduced ? 0 : index * 0.05,
      }}
      className={`relative flex h-full flex-col justify-between rounded-3xl border bg-card p-5 shadow-(--card-shadow) transition-colors duration-500 sm:p-6 ${
        isFuture ? 'border-accent/30' : 'border-border'
      }`}
    >
      <SnowCap segments={6} />

      <div className="shrink-0">
        <div className="flex items-center justify-between gap-3">
          <span
            data-lab-badge
            className={`inline-flex min-h-7 max-w-[calc(100%-2rem)] items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[10.5px] leading-none font-semibold transition-colors duration-500 ${badgeClass}`}
          >
            {isProject ? (
              <Layers aria-hidden="true" size={12} className="shrink-0" />
            ) : (
              <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />
            )}
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={`${era}-${content.place}`}
                initial={reduced ? false : { opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: reduced ? 0 : 0.16, ease: 'easeOut' }}
                className="truncate"
              >
                {content.place}
              </motion.span>
            </AnimatePresence>
          </span>
          <span
            aria-hidden="true"
            className={`font-mono text-[11px] font-semibold tracking-[0.08em] transition-colors duration-500 ${
              isFuture ? 'text-accent-ink' : 'text-ink-faint'
            }`}
          >
            {String(index + 1).padStart(2, '0')}
          </span>
        </div>

        <h3
          id={titleId}
          className="mt-4 min-h-[2.16em] text-[clamp(1.5rem,2.25vw,1.75rem)] leading-[1.08] font-bold tracking-[-0.045em] text-ink text-balance"
        >
          {lab.name}
        </h3>
      </div>

      <div
        data-lab-summary
        className="mt-4 min-h-[7rem] flex-1 lg:min-h-[8.4rem] xl:min-h-[7rem]"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={`${era}-${lab.id}-summary`}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: reduced ? 0 : 0.2, ease: EASE }}
            className="text-[14px] leading-[1.6] text-ink-muted"
          >
            {content.summary}
          </motion.p>
        </AnimatePresence>
      </div>

      <p
        data-lab-school
        className={`mt-4 flex min-h-12 shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-[11px] leading-tight text-ink-muted transition-colors duration-500 sm:text-xs ${schoolClass}`}
      >
        <GraduationCap aria-hidden="true" size={15} className="shrink-0 text-accent-ink" />
        <span>
          <strong className="font-semibold text-ink">Школьникам</strong> · {content.school}
        </span>
      </p>

      <div className="mt-5 shrink-0">
        <motion.button
          type="button"
          data-lab-action
          onClick={onShow}
          whileHover={reduced ? undefined : { y: -1 }}
          whileTap={reduced ? undefined : { scale: 0.985 }}
          className="group/btn inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-accent-ink px-4 text-sm font-semibold text-on-accent transition-colors duration-300 hover:bg-accent-strong"
        >
          <MapPin
            aria-hidden="true"
            size={16}
            className="shrink-0 transition-transform duration-200 ease-out group-hover/btn:-translate-y-0.5 motion-reduce:transform-none"
          />
          Показать на 3D-карте
          <ArrowRight
            aria-hidden="true"
            size={16}
            className="shrink-0 transition-transform duration-200 ease-out group-hover/btn:translate-x-1 motion-reduce:transform-none"
          />
        </motion.button>
      </div>
    </motion.article>
  );
}

export function LabsCatalog() {
  const { era, scrollToObjectOnMap } = useCampus();
  const reduced = Boolean(useReducedMotion());
  const isFuture = era === '2050';

  return (
    <section
      id="labs"
      className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8"
      aria-labelledby="labs-heading"
    >
      <motion.div
        className="mb-8"
        initial={reduced ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: reduced ? 0 : 0.45, ease: EASE }}
      >
        <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 font-mono text-[11px] font-semibold text-accent-ink transition-colors duration-300 sm:text-xs">
          <FlaskConical aria-hidden="true" size={16} className="shrink-0" />
          06 НАПРАВЛЕНИЙ · {isFuture ? 'ГОРИЗОНТ 2050' : 'СЕГОДНЯ И ПРОЕКТЫ БАШЕН'}
        </div>
        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <h2
            id="labs-heading"
            className="max-w-[18ch] text-[clamp(1.75rem,2.82vw,2.5rem)] leading-[1.08] font-bold tracking-[-0.045em] text-balance"
          >
            Шесть направлений кампуса
          </h2>
          <p className="max-w-[62ch] text-pretty text-sm leading-relaxed text-ink-muted sm:text-base lg:text-right">
            {isFuture
              ? 'К 2050 году те же лаборатории вырастают в городскую инфраструктуру — от дрон-порта до биопечати. Это авторский сценарий, не официальный прогноз.'
              : 'Четыре направления уже идут в IQ-парке и Геномном центре, два готовятся в башнях второй очереди. Выберите лабораторию и покажите её на 3D-карте.'}
          </p>
        </div>
      </motion.div>

      <div
        id="labs-grid"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch"
      >
        {LABS.map((lab, index) => (
          <LabCard
            key={lab.id}
            lab={lab}
            index={index}
            era={era}
            reduced={reduced}
            onShow={() => {
              const objectId = mapObjectId(lab);
              if (objectId !== null) {
                scrollToObjectOnMap(objectId);
              }
            }}
          />
        ))}
      </div>
    </section>
  );
}

export default LabsCatalog;
