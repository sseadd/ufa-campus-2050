import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Compass,
  Dna,
  Download,
  Drone,
  FlaskConical,
  Gamepad2,
  Layers,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Scan,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import {
  BUILD_STATUS,
  CAMPUS_ADDRESS,
  GENOME_ADDRESS,
  GENOME_CENTER,
  IQ_PARK,
  QUIZ_QUESTIONS,
  RESIDENT_PROFILES,
  TOWERS,
  UNIVERSITY_NAMES,
} from '../data/campusData';
import type {
  QuizQuestion,
  ResidentProfileId,
  ResidentQuizProfile,
  TowerInfo,
} from '../types/campus';
import {
  PASS_FILENAME,
  PASS_HEIGHT,
  PASS_QR_URL,
  PASS_THEMES,
  PASS_THEME_ORDER,
  PASS_WIDTH,
  buildPassCode,
  drawResidentPass,
  type PassTheme,
} from './residentPass';
import { KuraiLogo } from './KuraiLogo';
import { SnowCap } from './WinterOverlay';

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const OPTION_LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З'] as const;
const STEP_ADVANCE_MS = 170;
const RESULT_REVEAL_MS = 300;
type FocusTarget = 'pass' | number;

const ANALYSIS_CHAPTERS = [
  { id: 'profile', label: 'Профиль', nextLabel: 'К действующей площадке' },
  { id: 'site', label: 'Старт', nextLabel: 'К башне приписки' },
  { id: 'tower', label: 'Башня', nextLabel: 'К результату' },
  { id: 'outcome', label: 'Результат', nextLabel: 'Оформить пропуск' },
] as const;

const CHAPTER_STAGGER: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.075, delayChildren: 0.06 } },
};

const CHAPTER_ITEM: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.44, ease: EASE } },
};

const SEAL_VARIANTS: Variants = {
  hidden: { opacity: 0, scale: 0.82, rotate: -8 },
  show: {
    opacity: 1,
    scale: 1,
    rotate: 0,
    transition: { type: 'spring', stiffness: 170, damping: 17, mass: 0.9, delay: 0.12 },
  },
};

const PROFILE_ICONS: Record<ResidentProfileId, LucideIcon> = {
  games: Gamepad2,
  uas: Drone,
  bio: Dna,
  materials: FlaskConical,
  ai: Sparkles,
  photonics: Scan,
  architect: Building2,
};

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

function findTower(id: ResidentQuizProfile['homeTowerId']): TowerInfo {
  const tower = TOWERS.find((item) => item.id === id);
  if (tower === undefined) {
    throw new Error(`В campusData.ts не найдена башня ${id}`);
  }
  return tower;
}

/**
 * Первые четыре вопроса набирают баллы семи трекам, а пятый — осознанный выбор
 * проекта с решающим весом. Его вариант одновременно задаёт профиль, башню и
 * практический результат для финальной главы разбора.
 */
function pickResidentProfile(answers: ReadonlyArray<string | null>): ResidentQuizProfile {
  const scores: Record<ResidentProfileId, number> = {
    games: 0,
    uas: 0,
    bio: 0,
    materials: 0,
    ai: 0,
    photonics: 0,
    architect: 0,
  };

  QUIZ_QUESTIONS.forEach((question, questionIndex) => {
    const chosen = question.options.find((option) => option.id === answers[questionIndex]);
    if (chosen?.scores === undefined) {
      return;
    }
    for (const profileId of Object.keys(chosen.scores) as ResidentProfileId[]) {
      scores[profileId] += chosen.scores[profileId] ?? 0;
    }
  });

  let best: ResidentQuizProfile = RESIDENT_PROFILES[0];
  for (const profile of RESIDENT_PROFILES) {
    if (scores[profile.id] > scores[best.id]) {
      best = profile;
    }
  }
  return best;
}

interface ActiveOptionProps {
  question: QuizQuestion;
  questionIndex: number;
  selectedId: string | null;
  reduced: boolean;
  onSelect: (questionIndex: number, optionId: string) => void;
}

function ActiveOptions({ question, questionIndex, selectedId, reduced, onSelect }: ActiveOptionProps) {
  return (
    <div className="mt-5 grid gap-3 md:grid-cols-2">
      {question.options.map((option, optionIndex) => {
        const selected = selectedId === option.id;
        const spanBoth = question.options.length % 2 === 1 && optionIndex === question.options.length - 1;
        return (
          <motion.button
            key={option.id}
            type="button"
            data-quiz-option={option.id}
            aria-pressed={selected}
            onClick={() => onSelect(questionIndex, option.id)}
            whileHover={reduced ? undefined : { y: -2 }}
            whileTap={reduced ? undefined : { scale: 0.985 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className={`group flex min-h-14 w-full min-w-0 items-center gap-3 rounded-2xl border px-3.5 py-3 text-left text-sm leading-snug font-medium transition-colors duration-200 sm:px-4 sm:text-[15px] ${
              selected
                ? 'border-accent bg-accent-soft text-ink'
                : 'border-border bg-page/70 text-ink hover:border-accent/60 hover:bg-accent-soft/40'
            } ${spanBoth ? 'md:col-span-2' : ''}`}
          >
            <span
              aria-hidden="true"
              className={`grid size-8 shrink-0 place-items-center rounded-xl border font-mono text-[11px] font-bold transition-colors duration-200 ${
                selected
                  ? 'border-accent-ink bg-accent-ink text-on-accent'
                  : 'border-border bg-card text-ink-muted group-hover:border-accent/40 group-hover:text-accent-ink'
              }`}
            >
              {OPTION_LETTERS[optionIndex] ?? padTwo(optionIndex + 1)}
            </span>
            <span className="min-w-0 flex-1 text-pretty">{option.text}</span>
            <span
              aria-hidden="true"
              className={`shrink-0 transition-colors duration-200 ${
                selected ? 'text-accent-ink' : 'text-ink-faint group-hover:text-accent-ink'
              }`}
            >
              {selected ? (
                <Check size={18} strokeWidth={2.5} />
              ) : (
                <ArrowRight
                  size={17}
                  className="transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transform-none"
                />
              )}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

interface ChapterRevealProps {
  active: boolean;
  reduced: boolean;
  children: ReactNode;
  className?: string;
}

function ChapterReveal({ active, reduced, children, className = '' }: ChapterRevealProps) {
  return (
    <motion.div
      variants={CHAPTER_STAGGER}
      initial={reduced ? false : 'hidden'}
      animate={reduced || active ? 'show' : 'hidden'}
      className={`flex h-full flex-col justify-center ${className}`}
    >
      {children}
    </motion.div>
  );
}

interface AnalysisCenter {
  name: string;
  address: string;
}

interface AnalysisCeremonyProps {
  profile: ResidentQuizProfile;
  tower: TowerInfo;
  center: AnalysisCenter;
  outcome: string;
  universities: string;
  step: number;
  reduced: boolean;
  onStep: (next: number) => void;
  onRestart: () => void;
  onShowTower: () => void;
  onShowPass: () => void;
}

/**
 * Полноширинный поэтапный разбор. Четыре главы сменяют друг друга внутри
 * одной устойчивой по высоте сцены; в финале появляется вход к пропуску.
 */
function AnalysisCeremony({
  profile,
  tower,
  center,
  outcome,
  universities,
  step,
  reduced,
  onStep,
  onRestart,
  onShowTower,
  onShowPass,
}: AnalysisCeremonyProps) {
  const isLast = step === ANALYSIS_CHAPTERS.length - 1;
  const currentChapter = ANALYSIS_CHAPTERS[step] ?? ANALYSIS_CHAPTERS[0];
  const ProfileIcon = PROFILE_ICONS[profile.id];
  const headingRefs = useRef<Array<HTMLHeadingElement | null>>([]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => headingRefs.current[step]?.focus({ preventScroll: true }));
    return () => window.cancelAnimationFrame(frame);
  }, [step]);

  return (
    <div
      data-analysis-card
      data-analysis-step={step + 1}
      className="relative rounded-[32px] border border-border bg-card p-5 shadow-(--card-shadow) transition-colors duration-300 sm:p-8 lg:p-10"
    >
      <SnowCap segments={12} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold text-accent-ink">
          <Sparkles aria-hidden="true" size={15} className="shrink-0" />
          ЦЕРЕМОНИЯ РАЗБОРА
        </p>
        <p
          data-analysis-counter
          aria-live="polite"
          className="font-mono text-[13px] font-bold tracking-[0.04em] text-ink tabular-nums"
        >
          {padTwo(step + 1)} / {padTwo(ANALYSIS_CHAPTERS.length)}
        </p>
      </div>

      <ol className="mt-4 grid grid-cols-4 gap-2 sm:gap-3" aria-label="Этапы разбора">
        {ANALYSIS_CHAPTERS.map((chapter, index) => {
          const reached = index <= step;
          const current = index === step;
          return (
            <li key={chapter.id} aria-current={current ? 'step' : undefined} className="min-w-0">
              <span aria-hidden="true" className="block h-1.5 overflow-hidden rounded-full bg-border/70">
                <motion.span
                  className="block h-full w-full origin-left rounded-full bg-accent"
                  initial={false}
                  animate={{ scaleX: reached ? 1 : 0 }}
                  transition={{ duration: reduced ? 0 : 0.36, ease: EASE }}
                />
              </span>
              <span
                className={`mt-2 flex items-baseline gap-1.5 font-mono text-[10px] font-semibold sm:text-[10.5px] ${
                  current ? 'text-accent-ink' : reached ? 'text-ink-muted' : 'text-ink-faint'
                }`}
              >
                <span>{padTwo(index + 1)}</span>
                <span className="truncate font-sans">{chapter.label}</span>
              </span>
            </li>
          );
        })}
      </ol>

      <div className="relative mt-4 grid">
        {ANALYSIS_CHAPTERS.map((chapter, index) => {
          const active = index === step;
          return (
            <motion.div
              key={chapter.id}
              data-analysis-chapter={index + 1}
              data-active={active ? 'true' : 'false'}
              aria-hidden={!active}
              inert={active ? undefined : true}
              initial={false}
              animate={{ opacity: active ? 1 : 0, y: active ? 0 : 12 }}
              transition={{ duration: reduced ? 0 : 0.26, ease: EASE }}
              className={`col-start-1 row-start-1 min-w-0 ${
                active ? 'pointer-events-auto z-10' : 'pointer-events-none z-0 select-none'
              }`}
            >
              {index === 0 && (
                <ChapterReveal active={active} reduced={reduced}>
                  <motion.div variants={CHAPTER_ITEM} className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent-soft px-3 py-1.5 font-mono text-[10.5px] font-semibold text-accent-ink">
                      <Sparkles aria-hidden="true" size={13} />
                      ГЛАВА 01 · ПРОФИЛЬ
                    </span>
                  </motion.div>

                  <div className="mt-5 grid items-center gap-7 lg:grid-cols-[minmax(0,1fr)_auto]">
                    <div className="min-w-0">
                      <motion.p variants={CHAPTER_ITEM} className="text-sm font-semibold text-accent-ink">
                        Твой профиль резидента
                      </motion.p>
                      <motion.h3
                        variants={CHAPTER_ITEM}
                        ref={(node) => {
                          headingRefs.current[0] = node;
                        }}
                        tabIndex={-1}
                        className="mt-2 rounded-lg text-[clamp(2rem,4.4vw,3.8rem)] leading-[1.03] font-bold tracking-[-0.055em] text-balance text-ink"
                      >
                        {profile.title}
                      </motion.h3>
                      <motion.p
                        variants={CHAPTER_ITEM}
                        className="mt-4 inline-flex max-w-full items-center gap-2 rounded-xl border border-border bg-page px-3 py-2 text-sm leading-snug font-semibold text-ink"
                      >
                        <ProfileIcon aria-hidden="true" size={17} className="shrink-0 text-accent-ink" />
                        <span>Научный трек: {profile.track}</span>
                      </motion.p>
                      <motion.p
                        variants={CHAPTER_ITEM}
                        className="mt-4 max-w-[58ch] text-base leading-relaxed text-pretty text-ink-muted sm:text-lg"
                      >
                        {profile.description}
                      </motion.p>
                    </div>

                    <motion.div
                      aria-hidden="true"
                      variants={SEAL_VARIANTS}
                      className="relative mx-auto grid size-40 shrink-0 place-items-center rounded-full border border-accent/25 bg-accent-soft sm:size-52 lg:mx-4"
                    >
                      <span className="absolute inset-3 rounded-full border border-dashed border-accent/30" />
                      <motion.div initial="rest" animate={active && !reduced ? 'bloom' : 'rest'}>
                        <KuraiLogo className="h-28 w-24 sm:h-32 sm:w-28" />
                      </motion.div>
                    </motion.div>
                  </div>
                </ChapterReveal>
              )}

              {index === 1 && (
                <ChapterReveal active={active} reduced={reduced}>
                  <motion.div variants={CHAPTER_ITEM} className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent-soft px-3 py-1.5 font-mono text-[10.5px] font-semibold text-accent-ink">
                      <MapPin aria-hidden="true" size={13} />
                      ГЛАВА 02 · СТАРТ В 2026
                    </span>
                  </motion.div>

                  <div className="mt-5 grid items-center gap-7 lg:grid-cols-[minmax(0,1fr)_auto]">
                    <div className="min-w-0">
                      <motion.p variants={CHAPTER_ITEM} className="text-sm font-semibold text-accent-ink">
                        Действующая площадка первой очереди
                      </motion.p>
                      <motion.h3
                        variants={CHAPTER_ITEM}
                        ref={(node) => {
                          headingRefs.current[1] = node;
                        }}
                        tabIndex={-1}
                        className="mt-2 rounded-lg text-[clamp(2rem,4.4vw,3.8rem)] leading-[1.03] font-bold tracking-[-0.055em] text-balance text-ink"
                      >
                        {center.name}
                      </motion.h3>
                      <motion.p variants={CHAPTER_ITEM} className="mt-2 text-xs font-medium text-ink-faint sm:text-sm">
                        {center.address}
                      </motion.p>
                      <motion.p
                        variants={CHAPTER_ITEM}
                        className="mt-4 max-w-[58ch] text-base leading-snug font-semibold text-pretty text-ink sm:text-lg"
                      >
                        {profile.activeVenue}
                      </motion.p>
                      <motion.p
                        variants={CHAPTER_ITEM}
                        className="mt-2 max-w-[62ch] text-sm leading-relaxed text-pretty text-ink-muted sm:text-[15px]"
                      >
                        {profile.activeDetails}
                      </motion.p>
                    </div>

                    <motion.div
                      aria-hidden="true"
                      variants={SEAL_VARIANTS}
                      className="relative mx-auto flex size-40 shrink-0 flex-col items-center justify-center rounded-full border border-accent/25 bg-accent-soft sm:size-52 lg:mx-4"
                    >
                      <span className="absolute inset-3 rounded-full border border-dashed border-accent/30" />
                      <MapPin size={25} className="text-accent-ink" />
                      <span className="mt-1 font-mono text-[clamp(2.4rem,5vw,3.6rem)] leading-none font-extrabold tracking-[-0.07em] text-accent-ink">
                        2026
                      </span>
                      <span className="mt-1.5 font-mono text-[9.5px] font-bold text-accent-ink sm:text-[10px]">
                        РАБОТАЕТ СЕЙЧАС
                      </span>
                    </motion.div>
                  </div>
                </ChapterReveal>
              )}

              {index === 2 && (
                <ChapterReveal active={active} reduced={reduced}>
                  <motion.div variants={CHAPTER_ITEM} className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent-soft px-3 py-1.5 font-mono text-[10.5px] font-semibold text-accent-ink">
                      <Building2 aria-hidden="true" size={13} />
                      ГЛАВА 03 · БАШНЯ ПРИПИСКИ
                    </span>
                  </motion.div>

                  <div className="mt-5 grid items-center gap-7 lg:grid-cols-[minmax(0,1fr)_auto]">
                    <div className="min-w-0">
                      <motion.p variants={CHAPTER_ITEM} className="text-sm font-semibold text-accent-ink">
                        Вторая очередь · авторская концепция резидентов
                      </motion.p>
                      <motion.h3
                        variants={CHAPTER_ITEM}
                        ref={(node) => {
                          headingRefs.current[2] = node;
                        }}
                        tabIndex={-1}
                        className="mt-2 rounded-lg text-[clamp(2rem,4.4vw,3.8rem)] leading-[1.03] font-bold tracking-[-0.055em] text-balance text-ink"
                      >
                        «{tower.name}»
                      </motion.h3>
                      <motion.div variants={CHAPTER_ITEM} className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-accent/45 bg-accent-soft px-2.5 py-1.5 text-[11px] leading-snug font-semibold text-accent-ink">
                          <Layers aria-hidden="true" size={13} className="shrink-0" />
                          концепция резидентов
                        </span>
                      </motion.div>
                      <motion.p
                        variants={CHAPTER_ITEM}
                        className="mt-4 max-w-[62ch] text-sm leading-relaxed text-pretty text-ink-muted sm:text-[15px]"
                      >
                        <strong className="font-semibold text-ink">Проектируемый профиль:</strong> {tower.profile}
                      </motion.p>
                      <motion.p
                        variants={CHAPTER_ITEM}
                        className="mt-2 max-w-[62ch] text-sm leading-relaxed text-pretty text-ink-muted sm:text-[15px]"
                      >
                        <strong className="font-semibold text-ink">Вуз-резидент по концепции:</strong> {universities}
                      </motion.p>
                      <motion.p variants={CHAPTER_ITEM} className="mt-3 max-w-[64ch] text-xs leading-relaxed text-ink-faint">
                        {BUILD_STATUS}
                      </motion.p>
                    </div>

                    <motion.div
                      aria-hidden="true"
                      variants={SEAL_VARIANTS}
                      className="relative mx-auto flex size-40 shrink-0 flex-col items-center justify-center rounded-full border border-accent/25 bg-accent-soft sm:size-52 lg:mx-4"
                    >
                      <span className="absolute inset-3 rounded-full border border-dashed border-accent/30" />
                      <Layers size={23} className="text-accent-ink" />
                      <span className="mt-1 font-mono text-[clamp(3rem,6vw,4.6rem)] leading-none font-extrabold tracking-[-0.07em] text-accent-ink">
                        {tower.floors}
                      </span>
                      <span className="mt-1 font-mono text-[9.5px] font-bold text-accent-ink sm:text-[10px]">
                        ЭТАЖЕЙ
                      </span>
                      {tower.floors === 29 && (
                        <span className="mt-1 font-mono text-[9.5px] font-semibold text-ink-muted">≈ 100 м</span>
                      )}
                    </motion.div>
                  </div>
                </ChapterReveal>
              )}

              {index === 3 && (
                <ChapterReveal active={active} reduced={reduced} className="items-center text-center">
                  <motion.div variants={CHAPTER_ITEM} className="flex justify-center">
                    <span className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent-soft px-3 py-1.5 font-mono text-[10.5px] font-semibold text-accent-ink">
                      <Sparkles aria-hidden="true" size={13} />
                      ГЛАВА 04 · ТВОЙ ПРОЕКТ
                    </span>
                  </motion.div>

                  <motion.h3
                    variants={CHAPTER_ITEM}
                    ref={(node) => {
                      headingRefs.current[3] = node;
                    }}
                    tabIndex={-1}
                    className="mt-4 max-w-[22ch] rounded-lg text-[clamp(2rem,4.4vw,3.8rem)] leading-[1.03] font-bold tracking-[-0.055em] text-balance text-ink"
                  >
                    {outcome}
                  </motion.h3>
                  <motion.p
                    variants={CHAPTER_ITEM}
                    className="mt-4 max-w-[62ch] text-base leading-relaxed text-pretty text-ink-muted sm:text-lg"
                  >
                    Твой выбор в последнем вопросе — этот проект. Профиль по ответам —{' '}
                    <strong className="font-semibold text-ink">«{profile.title}»</strong>, трек «{profile.track}».
                  </motion.p>
                  <motion.p
                    variants={CHAPTER_ITEM}
                    className="mt-3 max-w-[62ch] text-sm leading-relaxed text-pretty text-ink-muted sm:text-[15px]"
                  >
                    Ближайшая точка входа уже работает: <strong className="font-semibold text-ink">{center.name}</strong> — {profile.activeVenue}. {profile.activeDetails}
                  </motion.p>
                  <motion.div
                    variants={CHAPTER_ITEM}
                    className="mt-6 inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent-soft px-4 py-2 text-sm font-semibold text-accent-ink"
                  >
                    <Check aria-hidden="true" size={16} strokeWidth={2.5} className="shrink-0" />
                    Результат готов. Осталось оформить твой именной пропуск.
                  </motion.div>
                </ChapterReveal>
              )}
            </motion.div>
          );
        })}
      </div>

      <div className="mt-6 flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
        <motion.button
          key={isLast ? 'show-pass' : `next-${step}`}
          type="button"
          data-analysis-show-pass={isLast ? 'true' : undefined}
          data-analysis-next={!isLast ? 'true' : undefined}
          onClick={() => {
            if (isLast) {
              onShowPass();
            } else {
              onStep(step + 1);
            }
          }}
          initial={reduced ? false : { opacity: 0, y: 10, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 340, damping: 24, mass: 0.8 }}
          whileHover={reduced ? undefined : { y: -2 }}
          whileTap={reduced ? undefined : { scale: 0.97 }}
          className={`group order-1 inline-flex min-h-[52px] w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-accent-ink px-5 text-sm font-semibold text-on-accent transition-colors duration-200 hover:bg-accent-strong sm:order-2 sm:w-auto ${
            isLast ? 'sm:px-7 sm:text-[15px]' : ''
          }`}
        >
          {isLast ? (
            <>
              <Sparkles
                aria-hidden="true"
                size={17}
                className="shrink-0 transition-transform duration-300 ease-out group-hover:rotate-12 group-hover:scale-110 motion-reduce:transform-none"
              />
              Оформить пропуск
              <ArrowRight
                aria-hidden="true"
                size={17}
                className="shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transform-none"
              />
            </>
          ) : (
            <>
              {currentChapter.nextLabel}
              <ArrowRight
                aria-hidden="true"
                size={17}
                className="shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transform-none"
              />
            </>
          )}
        </motion.button>

        <div className="order-2 flex flex-col gap-2.5 sm:order-1 sm:flex-row sm:flex-wrap sm:items-center">
          <button
            type="button"
            data-analysis-back
            onClick={() => onStep(step - 1)}
            disabled={step === 0}
            className="group inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold text-ink-muted transition-colors duration-200 hover:text-accent-ink disabled:pointer-events-none disabled:opacity-35 sm:w-auto"
          >
            <ArrowLeft
              aria-hidden="true"
              size={16}
              className="shrink-0 transition-transform duration-200 ease-out group-hover:-translate-x-0.5 motion-reduce:transform-none"
            />
            Назад
          </button>

          {step === 2 && (
            <motion.button
              type="button"
              data-quiz-show-tower
              onClick={onShowTower}
              initial={reduced ? false : { opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              whileHover={reduced ? undefined : { y: -1 }}
              whileTap={reduced ? undefined : { scale: 0.985 }}
              transition={reduced ? { duration: 0 } : { duration: 0.24, ease: EASE }}
              className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-accent/30 bg-accent-soft/50 px-4 text-center text-[13px] leading-tight font-semibold text-accent-ink transition-colors duration-200 hover:border-accent/60 hover:bg-accent-soft sm:w-auto sm:text-sm"
            >
              <MapPin
                aria-hidden="true"
                size={16}
                className="shrink-0 transition-transform duration-200 ease-out group-hover:-translate-y-0.5 motion-reduce:transform-none"
              />
              Показать мою башню на 3D-карте
            </motion.button>
          )}

          <button
            type="button"
            data-quiz-restart
            onClick={onRestart}
            className="group inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold text-ink-muted transition-colors duration-200 hover:text-accent-ink sm:w-auto"
          >
            <RotateCcw
              aria-hidden="true"
              size={15}
              className="shrink-0 transition-transform duration-200 ease-out group-hover:-rotate-45 motion-reduce:transform-none"
            />
            Пройти квиз заново
          </button>
        </div>
      </div>
    </div>
  );
}

function normalizePassName(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function isValidPassName(value: string): boolean {
  const normalized = normalizePassName(value);
  const words = normalized.split(' ');
  return normalized.length <= 48
    && words.length >= 2
    && words.every((word) => /^[\p{L}][\p{L}'’-]*$/u.test(word));
}

function isValidPassGrade(value: string): boolean {
  return /^(?:[1-9]|1[01])$/.test(value);
}

interface PassBuilderProps {
  profile: ResidentQuizProfile;
  tower: TowerInfo;
  headingRef: (node: HTMLHeadingElement | null) => void;
  onBackToAnalysis: () => void;
  onRestart: () => void;
}

function PassBuilder({ profile, tower, headingRef, onBackToAnalysis, onRestart }: PassBuilderProps) {
  const { visualMode } = useCampus();
  const reduced = Boolean(useReducedMotion());
  const uid = useId().replace(/:/g, '');
  const [canvasNode, setCanvasNode] = useState<HTMLCanvasElement | null>(null);
  const headingNodeRef = useRef<HTMLHeadingElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const gradeInputRef = useRef<HTMLInputElement | null>(null);
  const returningToFormRef = useRef(false);
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('');
  const [phase, setPhase] = useState<'form' | 'pass'>('form');
  const [touched, setTouched] = useState({ name: false, grade: false });
  const [passTheme, setPassTheme] = useState<PassTheme>(visualMode);
  const [syncedVisualMode, setSyncedVisualMode] = useState<PassTheme>(visualMode);
  const [fontsReady, setFontsReady] = useState(false);
  const [saved, setSaved] = useState(false);

  // Если тема сайта сменилась, пропуск подхватывает её. Ручной выбор оформления
  // сохраняется до следующей смены глобальной темы.
  if (syncedVisualMode !== visualMode) {
    setSyncedVisualMode(visualMode);
    setPassTheme(visualMode);
    setSaved(false);
  }

  useEffect(() => {
    let cancelled = false;
    const prepareFonts = async (): Promise<void> => {
      try {
        await Promise.all([
          document.fonts.load('800 56px "Inter"', 'Айдар Сафиуллин 8 класс'),
          document.fonts.load('700 18px "Inter"', 'МЕЖВУЗОВСКИЙ КАМПУС УФЫ'),
          document.fonts.load('700 14px "JetBrains Mono"', 'UFA-NOC-2050-08'),
        ]);
        await document.fonts.ready;
      } catch {
        // Если локальный шрифт недоступен, Canvas всё равно нарисует пропуск системным.
      } finally {
        if (!cancelled) {
          setFontsReady(true);
        }
      }
    };
    void prepareFonts();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!saved) {
      return undefined;
    }
    const timeoutId = window.setTimeout(() => setSaved(false), 3200);
    return () => window.clearTimeout(timeoutId);
  }, [saved]);

  useEffect(() => {
    if (phase === 'pass') {
      const frame = window.requestAnimationFrame(() => headingNodeRef.current?.focus({ preventScroll: true }));
      return () => window.cancelAnimationFrame(frame);
    }
    return undefined;
  }, [phase]);

  const attachNameInput = useCallback((node: HTMLInputElement | null) => {
    nameInputRef.current = node;
    if (node !== null && returningToFormRef.current) {
      returningToFormRef.current = false;
      window.requestAnimationFrame(() => node.focus({ preventScroll: true }));
    }
  }, []);

  const normalizedName = useMemo(() => normalizePassName(name), [name]);
  const nameValid = isValidPassName(name);
  const gradeValid = isValidPassGrade(grade);
  const profileOrder = useMemo(
    () => Math.max(0, RESIDENT_PROFILES.findIndex((item) => item.id === profile.id)),
    [profile.id],
  );
  const owner = normalizedName.length > 0 && gradeValid ? `${normalizedName} · ${Number(grade)} класс` : '';
  const passCode = useMemo(() => buildPassCode(profileOrder, owner), [owner, profileOrder]);
  const universities = tower.universities.join(' · ');

  useEffect(() => {
    if (!fontsReady || phase !== 'pass') {
      return;
    }
    if (canvasNode === null) {
      return;
    }
    const context = canvasNode.getContext('2d');
    if (context === null) {
      return;
    }
    drawResidentPass(context, {
      theme: passTheme,
      track: profile.track,
      towerName: tower.name,
      towerFloors: tower.floors,
      universities,
      owner,
      code: passCode,
    });
  }, [canvasNode, fontsReady, owner, passCode, passTheme, phase, profile.track, tower.floors, tower.name, universities]);

  const handleDownload = useCallback(() => {
    if (canvasNode === null) {
      return;
    }
    const dataUrl = canvasNode.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = PASS_FILENAME;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setSaved(true);
  }, [canvasNode]);

  const handleGenerate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched({ name: true, grade: true });
    if (!nameValid) {
      nameInputRef.current?.focus();
      return;
    }
    if (!gradeValid) {
      gradeInputRef.current?.focus();
      return;
    }
    setName(normalizedName);
    setGrade(String(Number(grade)));
    setSaved(false);
    setPhase('pass');
  };

  const adjustGrade = (delta: number) => {
    const current = Number(grade);
    const base = gradeValid ? current : delta > 0 ? 0 : 2;
    setGrade(String(Math.min(11, Math.max(1, base + delta))));
    setTouched((previous) => ({ ...previous, grade: true }));
    setSaved(false);
  };

  const nameMessage = !touched.name
    ? ''
    : normalizedName.length === 0
      ? 'Укажи имя и фамилию.'
      : !nameValid
        ? 'Нужны два слова: имя и фамилия, только буквы и дефис.'
        : '';
  const gradeMessage = !touched.grade
    ? ''
    : grade.length === 0
      ? 'Укажи класс цифрами.'
      : !gradeValid
        ? 'Класс — целое число от 1 до 11.'
        : '';
  const gradeHintId = `${uid}-grade-hint`;
  const gradeErrorId = `${uid}-grade-error`;
  const nameErrorId = `${uid}-name-error`;
  const canvasLabel = `Именной пропуск резидента. Владелец: ${normalizedName}, ${Number(grade)} класс. Научный трек: ${profile.track}. Башня приписки по концепции: «${tower.name}», ${tower.floors} этажей. Вуз-резидент по концепции: ${universities}. QR-код ведёт на репозиторий проекта: ${PASS_QR_URL}.`;

  return (
    <article
      data-pass-builder
      data-pass-phase={phase}
      aria-labelledby={`${uid}-pass-title`}
      className="relative rounded-[32px] border border-border bg-card p-5 shadow-(--card-shadow) transition-colors duration-300 sm:p-8 lg:p-10"
    >
      <SnowCap segments={14} />

      <div className="mx-auto flex w-full max-w-[900px] flex-col">
        <div className="flex flex-col items-center text-center">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold text-accent-ink">
            <Sparkles aria-hidden="true" size={15} className="shrink-0" />
            ТВОЙ ПРОПУСК РЕЗИДЕНТА
          </p>
          <h3
            ref={(node) => {
              headingNodeRef.current = node;
              headingRef(node);
            }}
            tabIndex={-1}
            id={`${uid}-pass-title`}
            className="mt-3 rounded-lg text-[clamp(1.75rem,3.2vw,2.75rem)] leading-[1.05] font-bold tracking-[-0.05em] text-balance text-ink"
          >
            Именной пропуск резидента
          </h3>
          <p className="mt-3 max-w-[56ch] text-sm leading-relaxed text-pretty text-ink-muted sm:text-base">
            {phase === 'form'
              ? 'Заполни два поля — и твой пропуск появится здесь.'
              : 'Пропуск готов. Можно сменить оформление и скачать PNG.'}
          </p>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {phase === 'form' ? (
            <motion.form
              key="pass-form"
              data-pass-form
              noValidate
              onSubmit={handleGenerate}
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -10, transition: { duration: 0.18, ease: 'easeIn' } }}
              transition={{ duration: reduced ? 0 : 0.3, ease: EASE }}
              className="mx-auto mt-7 w-full max-w-[720px]"
            >
              <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_220px] sm:items-start">
                <div className="min-w-0">
                  <label htmlFor={`${uid}-name`} className="block text-xs font-semibold text-ink">
                    Имя и фамилия
                  </label>
                  <input
                    ref={attachNameInput}
                    id={`${uid}-name`}
                    data-pass-name-input
                    type="text"
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      setSaved(false);
                    }}
                    onBlur={() => setTouched((previous) => ({ ...previous, name: true }))}
                    maxLength={48}
                    autoComplete="name"
                    autoCapitalize="words"
                    spellCheck={false}
                    placeholder="Например, Айдар Сафиуллин"
                    aria-invalid={nameMessage.length > 0}
                    aria-describedby={nameMessage.length > 0 ? nameErrorId : undefined}
                    className={`mt-2 block min-h-14 w-full rounded-2xl border bg-page px-4 text-base font-medium text-ink transition-colors duration-200 placeholder:text-ink-faint hover:border-accent/40 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      nameMessage.length > 0 ? 'border-rose-400' : 'border-border focus:border-accent'
                    }`}
                  />
                  {nameMessage.length > 0 && (
                    <p id={nameErrorId} role="alert" className="mt-1.5 text-xs leading-relaxed text-rose-600">
                      {nameMessage}
                    </p>
                  )}
                </div>

                <div className="min-w-0">
                  <label htmlFor={`${uid}-grade`} className="block text-xs font-semibold text-ink">
                    Класс
                  </label>
                  <div
                    className={`mt-2 flex min-h-14 items-center gap-1 rounded-2xl border bg-page px-1.5 transition-colors duration-200 ${
                      gradeMessage.length > 0
                        ? 'border-rose-400'
                        : 'border-border hover:border-accent/40 focus-within:border-accent'
                    }`}
                  >
                    <button
                      type="button"
                      aria-label="Предыдущий класс"
                      onClick={() => adjustGrade(-1)}
                      disabled={gradeValid && Number(grade) <= 1}
                      className="grid size-10 shrink-0 place-items-center rounded-xl text-ink-muted transition-colors duration-200 hover:bg-accent-soft hover:text-accent-ink disabled:pointer-events-none disabled:opacity-30"
                    >
                      <Minus aria-hidden="true" size={16} />
                    </button>
                    <input
                      ref={gradeInputRef}
                      id={`${uid}-grade`}
                      data-pass-grade-input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={grade}
                      onChange={(event) => {
                        const digits = event.target.value.replace(/\D/g, '').slice(0, 2).replace(/^0+(?=\d)/, '');
                        setGrade(digits);
                        setSaved(false);
                      }}
                      onBlur={() => setTouched((previous) => ({ ...previous, grade: true }))}
                      maxLength={2}
                      autoComplete="off"
                      placeholder="8"
                      aria-invalid={gradeMessage.length > 0}
                      aria-describedby={gradeMessage.length > 0 ? gradeErrorId : gradeHintId}
                      className="min-h-10 w-0 min-w-0 flex-1 rounded-lg bg-transparent text-center font-mono text-2xl font-extrabold text-ink tabular-nums placeholder:text-ink-faint/55 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    />
                    <span aria-hidden="true" className="shrink-0 pr-1 text-xs font-semibold text-ink-muted">
                      класс
                    </span>
                    <button
                      type="button"
                      aria-label="Следующий класс"
                      onClick={() => adjustGrade(1)}
                      disabled={gradeValid && Number(grade) >= 11}
                      className="grid size-10 shrink-0 place-items-center rounded-xl text-ink-muted transition-colors duration-200 hover:bg-accent-soft hover:text-accent-ink disabled:pointer-events-none disabled:opacity-30"
                    >
                      <Plus aria-hidden="true" size={16} />
                    </button>
                  </div>
                  {gradeMessage.length > 0 ? (
                    <p id={gradeErrorId} role="alert" className="mt-1.5 text-xs leading-relaxed text-rose-600">
                      {gradeMessage}
                    </p>
                  ) : (
                    <p id={gradeHintId} className="mt-1.5 text-xs leading-relaxed text-ink-faint">
                      Только цифры, от 1 до 11.
                    </p>
                  )}
                </div>
              </div>

              <motion.button
                type="submit"
                data-pass-generate
                whileHover={reduced ? undefined : { y: -2 }}
                whileTap={reduced ? undefined : { scale: 0.985 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="group mt-5 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-accent-ink px-5 text-sm font-semibold text-on-accent transition-colors duration-200 hover:bg-accent-strong sm:text-base"
              >
                <Sparkles
                  aria-hidden="true"
                  size={18}
                  className="shrink-0 transition-transform duration-300 ease-out group-hover:rotate-12 group-hover:scale-110 motion-reduce:transform-none"
                />
                Сгенерировать пропуск
                <ArrowRight
                  aria-hidden="true"
                  size={18}
                  className="shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transform-none"
                />
              </motion.button>
            </motion.form>
          ) : (
            <motion.div
              key="pass-ready"
              data-pass-ready
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -12, transition: { duration: 0.18, ease: 'easeIn' } }}
              transition={{ duration: reduced ? 0 : 0.3, ease: EASE }}
              className="mt-6"
            >
              <div className="mx-auto flex w-full max-w-[900px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p id={`${uid}-pass-theme`} className="text-xs font-semibold text-ink">
                  Оформление пропуска
                </p>
                <div
                  role="radiogroup"
                  aria-labelledby={`${uid}-pass-theme`}
                  className="grid w-full grid-cols-3 gap-2 sm:max-w-[360px]"
                >
                  {PASS_THEME_ORDER.map((theme) => {
                    const palette = PASS_THEMES[theme];
                    const selected = passTheme === theme;
                    return (
                      <motion.button
                        key={theme}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-label={palette.label}
                        data-pass-theme-option={theme}
                        onClick={() => {
                          setPassTheme(theme);
                          setSaved(false);
                        }}
                        whileTap={reduced ? undefined : { scale: 0.97 }}
                        className={`flex min-h-12 min-w-0 items-center gap-1.5 rounded-xl border px-2 py-2 text-left transition-colors duration-200 ${
                          selected ? '' : 'border-border bg-page/70 hover:border-accent/50'
                        }`}
                        style={
                          selected
                            ? {
                                borderColor: palette.primary,
                                backgroundColor: palette.tint,
                                boxShadow: `inset 0 0 0 1px ${palette.primary}`,
                              }
                            : undefined
                        }
                      >
                        <span
                          aria-hidden="true"
                          className="relative size-3 shrink-0 rounded-full ring-2 ring-white"
                          style={{ backgroundColor: palette.primary }}
                        >
                          {palette.gold !== null && (
                            <span
                              className="absolute -right-1 -bottom-1 size-2.5 rounded-full ring-2 ring-white"
                              style={{ backgroundColor: palette.gold }}
                            />
                          )}
                        </span>
                        <span className="min-w-0 leading-tight">
                          <span className="block font-mono text-[10.5px] font-bold text-ink">
                            {theme === 'winter' ? 'Новый год' : theme}
                          </span>
                          <span className="block text-[10px] text-ink-muted">{palette.colorName}</span>
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              <motion.div
                data-pass-preview
                className="relative mx-auto mt-5 w-full max-w-[900px]"
                initial={reduced ? false : { opacity: 0, y: 24, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 165, damping: 20, mass: 0.9, delay: 0.08 }}
              >
                <div className="relative overflow-hidden rounded-[26px] shadow-[0_28px_60px_-22px_rgba(15,23,42,0.48)] ring-1 ring-border">
                  <canvas
                    ref={setCanvasNode}
                    data-pass-canvas
                    data-pass-theme={passTheme}
                    width={PASS_WIDTH}
                    height={PASS_HEIGHT}
                    role="img"
                    aria-label={canvasLabel}
                    className={`block h-auto w-full bg-page transition-opacity duration-200 ${
                      fontsReady ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    Именной пропуск резидента: {normalizedName}, {Number(grade)} класс, трек «{profile.track}», башня «{tower.name}», {tower.floors} этажей.
                  </canvas>
                  {!reduced && (
                    <motion.span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                      initial={{ x: '-160%' }}
                      animate={{ x: '420%' }}
                      transition={{ duration: 1.05, ease: 'easeInOut', delay: 0.42 }}
                    />
                  )}
                </div>
              </motion.div>

              <div className="mx-auto mt-6 w-full max-w-[900px]">
                <motion.button
                  type="button"
                  data-pass-download
                  onClick={handleDownload}
                  disabled={!fontsReady}
                  whileHover={reduced || !fontsReady ? undefined : { y: -2 }}
                  whileTap={reduced || !fontsReady ? undefined : { scale: 0.985 }}
                  className="group inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-accent-ink px-5 text-sm font-semibold text-on-accent transition-colors duration-200 hover:bg-accent-strong disabled:cursor-wait disabled:opacity-60 sm:text-base"
                >
                  <Download
                    aria-hidden="true"
                    size={18}
                    className="shrink-0 transition-transform duration-200 ease-out group-hover:translate-y-0.5 motion-reduce:transform-none"
                  />
                  Скачать PNG-пропуск
                </motion.button>
                <p className="mt-3 text-center text-xs leading-relaxed text-ink-faint">
                  Файл <span className="font-mono text-[11px] text-ink-muted">{PASS_FILENAME}</span>, {PASS_WIDTH} × {PASS_HEIGHT} px. Сохраняется локально в браузере. Пропуск сувенирный и не даёт права прохода в кампус.
                </p>
                <p role="status" aria-live="polite" className="mt-1 min-h-4 text-center text-xs font-medium text-accent-ink">
                  {saved ? `Файл ${PASS_FILENAME} сохранён.` : ''}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mx-auto mt-6 flex w-full max-w-[900px] flex-col gap-2.5 border-t border-border pt-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center">
          {phase === 'pass' && (
            <button
              type="button"
              data-pass-edit
              onClick={() => {
                returningToFormRef.current = true;
                setSaved(false);
                setPhase('form');
              }}
              className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-accent/30 bg-accent-soft/50 px-4 text-center text-sm font-semibold text-accent-ink transition-colors duration-200 hover:border-accent/60 hover:bg-accent-soft sm:w-auto"
            >
              <ArrowLeft
                aria-hidden="true"
                size={16}
                className="shrink-0 transition-transform duration-200 ease-out group-hover:-translate-x-0.5 motion-reduce:transform-none"
              />
              Изменить данные
            </button>
          )}

          <button
            type="button"
            data-pass-back-analysis
            onClick={onBackToAnalysis}
            className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 text-sm font-semibold text-ink transition-colors duration-200 hover:border-accent/60 hover:text-accent-ink sm:w-auto"
          >
            <ArrowLeft
              aria-hidden="true"
              size={16}
              className="shrink-0 transition-transform duration-200 ease-out group-hover:-translate-x-0.5 motion-reduce:transform-none"
            />
            Вернуться к разбору
          </button>

          <button
            type="button"
            data-quiz-restart
            onClick={onRestart}
            className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold text-ink-muted transition-colors duration-200 hover:text-accent-ink sm:w-auto"
          >
            <RotateCcw
              aria-hidden="true"
              size={15}
              className="shrink-0 transition-transform duration-200 ease-out group-hover:-rotate-45 motion-reduce:transform-none"
            />
            Пройти квиз заново
          </button>
        </div>
      </div>
    </article>
  );
}
export function ResidentQuiz() {
  const reduced = Boolean(useReducedMotion());
  const { scrollToObjectOnMap } = useCampus();
  const uid = useId().replace(/:/g, '');
  const total = QUIZ_QUESTIONS.length;
  const [answers, setAnswers] = useState<Array<string | null>>(() => QUIZ_QUESTIONS.map(() => null));
  const [step, setStep] = useState(0);
  const [stage, setStage] = useState<'quiz' | 'analysis' | 'pass'>('quiz');
  const [analysisStep, setAnalysisStep] = useState(0);
  const advanceTimerRef = useRef<number | null>(null);
  const pendingFocusRef = useRef<FocusTarget | null>(null);

  const clearAdvanceTimer = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearAdvanceTimer, [clearAdvanceTimer]);

  // AnimatePresence с mode="wait" монтирует следующий экран только после exit.
  // Ref-колбэк ловит фактическое появление заголовка и переносит фокус без скачка скролла.
  const focusWhenPending = useCallback((node: HTMLHeadingElement | null, target: FocusTarget) => {
    if (node !== null && pendingFocusRef.current === target) {
      pendingFocusRef.current = null;
      window.requestAnimationFrame(() => node.focus({ preventScroll: true }));
    }
  }, []);

  const handleSelect = useCallback(
    (questionIndex: number, optionId: string) => {
      if (advanceTimerRef.current !== null) {
        return;
      }
      setAnswers((previous) => previous.map((value, index) => (index === questionIndex ? optionId : value)));
      const isLast = questionIndex === total - 1;
      advanceTimerRef.current = window.setTimeout(
        () => {
          advanceTimerRef.current = null;
          if (isLast) {
            setAnalysisStep(0);
            setStage('analysis');
          } else {
            pendingFocusRef.current = questionIndex + 1;
            setStep(questionIndex + 1);
          }
        },
        reduced ? 0 : isLast ? RESULT_REVEAL_MS : STEP_ADVANCE_MS,
      );
    },
    [reduced, total],
  );

  const handleBack = useCallback(() => {
    clearAdvanceTimer();
    const previous = Math.max(0, step - 1);
    if (previous !== step) {
      pendingFocusRef.current = previous;
      setStep(previous);
    }
  }, [clearAdvanceTimer, step]);

  const handleRestart = useCallback(() => {
    clearAdvanceTimer();
    pendingFocusRef.current = 0;
    setAnswers(QUIZ_QUESTIONS.map(() => null));
    setStep(0);
    setAnalysisStep(0);
    setStage('quiz');
  }, [clearAdvanceTimer]);

  const handleAnalysisStep = useCallback(
    (next: number) => {
      const target = Math.max(0, Math.min(ANALYSIS_CHAPTERS.length - 1, next));
      if (target === analysisStep) {
        return;
      }
      setAnalysisStep(target);
    },
    [analysisStep],
  );

  const resultProfile = useMemo(
    () => (stage === 'quiz' ? null : pickResidentProfile(answers)),
    [answers, stage],
  );
  const resultTower = useMemo(
    () => (resultProfile === null ? null : findTower(resultProfile.homeTowerId)),
    [resultProfile],
  );
  const resultOutcome = useMemo(() => {
    const lastQuestion = QUIZ_QUESTIONS[QUIZ_QUESTIONS.length - 1];
    const chosen = lastQuestion?.options.find((option) => option.id === answers[answers.length - 1]);
    return chosen?.outcome ?? chosen?.text ?? '';
  }, [answers]);

  const handleShowTower = useCallback(() => {
    if (resultTower !== null) {
      scrollToObjectOnMap(resultTower.id);
    }
  }, [resultTower, scrollToObjectOnMap]);

  const handleShowPass = useCallback(() => {
    pendingFocusRef.current = 'pass';
    setStage('pass');
  }, []);

  const handleBackToAnalysis = useCallback(() => {
    setStage('analysis');
  }, []);

  const activeCenter: AnalysisCenter | null =
    resultProfile === null
      ? null
      : resultProfile.activeSiteId === 'iq-park'
        ? { name: IQ_PARK.name, address: CAMPUS_ADDRESS }
        : { name: GENOME_CENTER.name, address: GENOME_ADDRESS };
  const universities =
    resultTower === null ? '' : resultTower.universities.map((university) => UNIVERSITY_NAMES[university]).join(', ');

  return (
    <section
      id="quiz"
      data-section="quiz"
      className="scroll-mt-24 py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto"
      aria-labelledby="quiz-heading"
    >
      <motion.div
        className="mb-8"
        initial={reduced ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: reduced ? 0 : 0.45, ease: EASE }}
      >
        <div className="inline-flex max-w-full items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 font-mono text-[11px] leading-snug font-semibold text-accent-ink transition-colors duration-300 sm:text-xs">
          <Compass aria-hidden="true" size={16} className="shrink-0" />
          ПРОФОРИЕНТАЦИЯ · ТВОЙ ТРЕК В КАМПУСЕ УФЫ
        </div>
        <h2
          id="quiz-heading"
          className="mt-4 max-w-[24ch] text-[clamp(1.75rem,2.82vw,2.5rem)] leading-[1.08] font-bold tracking-[-0.045em] text-balance"
        >
          Квиз резидента: найди свою башню и лабораторию
        </h2>
        <p className="mt-3 text-pretty text-sm leading-relaxed text-ink-muted sm:text-base lg:text-lg">
          Ответь на пять вопросов: подберём направление в кампусе и выпустим персональный пропуск.
        </p>
      </motion.div>

      <AnimatePresence mode="wait">
        {stage === 'quiz' && (
          <motion.div
            key="quiz-card"
            data-quiz-screen="questions"
            initial={reduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            exit={reduced ? undefined : { opacity: 0, y: -10, transition: { duration: 0.22, ease: 'easeIn' } }}
            transition={{ duration: reduced ? 0 : 0.42, ease: EASE }}
          >
            <div
              data-quiz-card
              className="relative rounded-3xl border border-border bg-card p-5 shadow-(--card-shadow) transition-colors duration-300 sm:p-7 lg:p-8"
            >
              <SnowCap segments={10} />

              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-[11px] font-semibold text-accent-ink">ВОПРОС</span>
                <span
                  data-quiz-counter
                  aria-live="polite"
                  className="font-mono text-[13px] font-bold tracking-[0.04em] text-ink tabular-nums"
                >
                  {padTwo(step + 1)} / {padTwo(total)}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Пройдено вопросов"
                aria-valuemin={1}
                aria-valuemax={total}
                aria-valuenow={step + 1}
                aria-valuetext={`Вопрос ${step + 1} из ${total}`}
                className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-border/70"
              >
                <motion.span
                  data-quiz-progress
                  aria-hidden="true"
                  className="block h-full w-full origin-left rounded-full bg-accent"
                  initial={false}
                  animate={{ scaleX: (step + 1) / total }}
                  transition={{ duration: reduced ? 0 : 0.32, ease: EASE }}
                />
              </div>

              {/* Все шаги лежат в одной ячейке сетки: высокая карточка не прыгает между вопросами. */}
              <div className="relative mt-6 grid">
                {QUIZ_QUESTIONS.map((question, questionIndex) => {
                  const active = questionIndex === step;
                  const headingId = `${uid}-question-${question.id}`;
                  return (
                    <motion.div
                      key={question.id}
                      data-quiz-step={questionIndex + 1}
                      data-active={active ? 'true' : 'false'}
                      aria-hidden={!active}
                      inert={active ? undefined : true}
                      initial={false}
                      animate={{
                        opacity: active ? 1 : 0,
                        y: active ? 0 : questionIndex < step ? -10 : 10,
                      }}
                      transition={{ duration: reduced ? 0 : 0.24, ease: EASE }}
                      className={`col-start-1 row-start-1 min-w-0 ${
                        active ? 'pointer-events-auto z-10' : 'pointer-events-none z-0 select-none'
                      }`}
                    >
                      <h3
                        id={headingId}
                        ref={(node) => {
                          focusWhenPending(node, questionIndex);
                        }}
                        tabIndex={-1}
                        className="rounded-lg text-[clamp(1.25rem,2.2vw,1.7rem)] leading-[1.18] font-bold tracking-[-0.03em] text-balance text-ink"
                      >
                        {question.question}
                      </h3>
                      <ActiveOptions
                        question={question}
                        questionIndex={questionIndex}
                        selectedId={answers[questionIndex] ?? null}
                        reduced={reduced}
                        onSelect={handleSelect}
                      />
                    </motion.div>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                <button
                  type="button"
                  data-quiz-back
                  onClick={handleBack}
                  disabled={step === 0}
                  className="group inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-ink-muted transition-colors duration-200 hover:text-accent-ink disabled:pointer-events-none disabled:opacity-35"
                >
                  <ArrowLeft
                    aria-hidden="true"
                    size={17}
                    className="shrink-0 transition-transform duration-200 ease-out group-hover:-translate-x-0.5 motion-reduce:transform-none"
                  />
                  Назад
                </button>
                <p className="text-xs leading-relaxed text-ink-faint">
                  Один вопрос, один выбор. Вернуться можно кнопкой «Назад».
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {stage === 'analysis' && resultProfile !== null && resultTower !== null && activeCenter !== null && (
          <motion.div
            key="analysis"
            data-quiz-screen="analysis"
            data-quiz-result
            data-resident-profile={resultProfile.id}
            data-quiz-outcome={resultOutcome}
            initial={reduced ? false : { opacity: 0, y: 22, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: -16, scale: 0.985, transition: { duration: 0.22, ease: 'easeIn' } }}
            transition={{ duration: reduced ? 0 : 0.4, ease: EASE }}
          >
            <AnalysisCeremony
              profile={resultProfile}
              tower={resultTower}
              center={activeCenter}
              outcome={resultOutcome}
              universities={universities}
              step={analysisStep}
              reduced={reduced}
              onStep={handleAnalysisStep}
              onRestart={handleRestart}
              onShowTower={handleShowTower}
              onShowPass={handleShowPass}
            />
            <p className="mt-5 max-w-[92ch] text-xs leading-relaxed text-ink-faint">
              Квиз подбирает направление по интересам. Привязка профилей, вузов и научных треков к башням: авторская концепция зонирования. Пропуск сувенирный и не даёт права прохода в кампус.
            </p>
          </motion.div>
        )}

        {stage === 'pass' && resultProfile !== null && resultTower !== null && activeCenter !== null && (
          <motion.div
            key="pass"
            data-quiz-screen="pass"
            data-quiz-result
            data-resident-profile={resultProfile.id}
            data-quiz-outcome={resultOutcome}
            initial={reduced ? false : { opacity: 0, y: 36, scale: 0.965 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: -16, scale: 0.98, transition: { duration: 0.2, ease: 'easeIn' } }}
            transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 170, damping: 21, mass: 0.95 }}
          >
            <PassBuilder
              profile={resultProfile}
              tower={resultTower}
              headingRef={(node) => {
                focusWhenPending(node, 'pass');
              }}
              onBackToAnalysis={handleBackToAnalysis}
              onRestart={handleRestart}
            />
            <p className="mx-auto mt-5 max-w-[92ch] text-center text-xs leading-relaxed text-ink-faint">
              Пропуск сувенирный и не даёт права прохода в кампус. Научный трек, башня и вуз-резидент показаны по авторской концепции зонирования.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default ResidentQuiz;
