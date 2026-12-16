import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useAnimationControls,
  useReducedMotion,
} from 'framer-motion';
import { Check, ChevronUp, MapPin, Snowflake, Sparkles, X } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { MARTEN_EGGS } from '../data/campusData';
import { MartenIllustration } from './MartenIllustration';

const TOTAL_MARTENS = 5;
const MAP_SECTION_ID = 'map';
const RING_RADIUS = 26;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function scrollToMap(): void {
  const target = document.getElementById(MAP_SECTION_ID);
  if (target === null) {
    return;
  }
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}

function MartenGlyph({ found }: { found: boolean }) {
  return (
    <svg
      viewBox="0 0 32 20"
      className={`h-5 w-8 ${found ? 'text-amber-600' : 'text-slate-300'}`}
      aria-hidden="true"
    >
      <polygon
        points="1,15 6,9 12,8 19,8 23,6 25,3 27,6 31,9 29,11 25,11 24,15 22,15 21,12 15,12 14,16 12,16 11,12 7,13 3,16"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
        fill={found ? 'currentColor' : 'none'}
      />
    </svg>
  );
}

export function MartenWidget() {
  const { foundMartens, foundMartenCount, winterEnabled, setWinterEnabled } = useCampus();
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const widgetRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const controls = useAnimationControls();
  const reduceMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const ringGradId = `marten-ring-${uid}`;

  const allFound = foundMartenCount >= TOTAL_MARTENS;

  const prevCountRef = useRef(foundMartenCount);
  useEffect(() => {
    if (foundMartenCount > prevCountRef.current && !reduceMotion) {
      void controls.start(
        { y: [0, -8, 0], scale: [1, 1.06, 1] },
        { duration: 0.55, ease: 'easeOut' },
      );
    }
    prevCountRef.current = foundMartenCount;
  }, [foundMartenCount, controls, reduceMotion]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const onPointerDown = (event: PointerEvent) => {
      const node = event.target;
      if (node instanceof Node && !widgetRef.current?.contains(node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleGoToMap = useCallback(() => {
    setOpen(false);
    scrollToMap();
  }, []);

  const handleToWinter = useCallback(() => {
    setWinterEnabled(!winterEnabled);
  }, [setWinterEnabled, winterEnabled]);

  return (
    <MotionConfig reducedMotion="user">
      <div ref={widgetRef} data-marten-widget className="fixed right-5 bottom-5 z-40">
        <AnimatePresence>
          {open && (
            <motion.div
              id="marten-collection"
              data-marten-card
              key="marten-collection"
              role="dialog"
              aria-label="Коллекция куниц Уфы"
              initial={{ opacity: 0, y: 12, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96, transition: { duration: 0.14, ease: 'easeIn' } }}
              transition={{ type: 'spring', stiffness: 420, damping: 30, mass: 0.8 }}
              style={{ transformOrigin: 'bottom right' }}
              className="absolute right-0 bottom-full mb-3 w-[min(360px,calc(100vw-2.5rem))] overflow-hidden rounded-2xl border border-slate-200/70 bg-white/90 shadow-[0_24px_60px_-16px_rgba(15,23,42,0.28)] backdrop-blur-xl"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
              />

              <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 px-4 pt-4 pb-3">
                <div>
                  <h2 className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
                    <span className="flex size-6 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                      <Sparkles size={13} strokeWidth={2.2} aria-hidden="true" />
                    </span>
                    Куница Уфы
                  </h2>
                  <p className="mt-1 text-[12px] text-slate-500">
                    Гербовая коллекция · найдено{' '}
                    <span className="font-mono font-semibold text-slate-800">
                      {foundMartenCount} из {TOTAL_MARTENS}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Закрыть коллекцию"
                  onClick={() => setOpen(false)}
                  className="-mr-1 inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  <X size={16} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>

              <div className="flex gap-1 px-4 pt-3" aria-hidden="true">
                {MARTEN_EGGS.map((marten) => {
                  const found = foundMartens.includes(marten.id);
                  return (
                    <span
                      key={marten.id}
                      className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                        found ? 'bg-gradient-to-r from-amber-300 to-amber-500' : 'bg-slate-200'
                      }`}
                    />
                  );
                })}
              </div>

              <ul className="flex max-h-[min(54vh,440px)] flex-col gap-2 overflow-y-auto px-4 py-3">
                {MARTEN_EGGS.map((marten, index) => {
                  const found = foundMartens.includes(marten.id);
                  return (
                    <li
                      key={marten.id}
                      data-marten-slot
                      className={`flex items-start gap-3 rounded-xl border p-2.5 ${
                        found ? 'border-amber-200 bg-amber-50/70' : 'border-slate-200/80 bg-white/60'
                      }`}
                    >
                      <span
                        className={`relative flex size-10 shrink-0 items-center justify-center rounded-xl border ${
                          found
                            ? 'border-amber-300 bg-gradient-to-br from-amber-100 to-amber-200/70'
                            : 'border-dashed border-slate-300 bg-slate-50'
                        }`}
                      >
                        <MartenGlyph found={found} />
                        {found ? (
                          <span className="absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full bg-emerald-500 text-white">
                            <Check size={10} strokeWidth={3} aria-hidden="true" />
                          </span>
                        ) : (
                          <span className="font-mono absolute -top-1.5 -left-1.5 flex size-4 items-center justify-center rounded-full bg-slate-200 text-[9px] font-bold text-slate-600">
                            {index + 1}
                          </span>
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-900">
                          {found ? marten.place : `Куница ${index + 1}`}
                          {found && (
                            <span className="text-[10px] font-semibold tracking-wider text-amber-700 uppercase">
                              найдена
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-[12.5px] leading-snug text-slate-600">
                          {found ? marten.fact : marten.hint}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="border-t border-slate-200/70 bg-white/60 px-4 py-3">
                {allFound ? (
                  <>
                    <p className="mb-2 flex items-center justify-center gap-1.5 text-[12px] font-semibold text-emerald-700">
                      <Sparkles size={13} strokeWidth={2.2} aria-hidden="true" />
                      Все пять гербовых куниц найдены!
                    </p>
                    <motion.button
                      data-winter-button
                      type="button"
                      onClick={handleToWinter}
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.97 }}
                      className="relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-[linear-gradient(120deg,#0EA5E9_0%,#0284C7_45%,#1D4ED8_100%)] px-4 text-[13px] leading-tight font-semibold text-white shadow-[0_10px_24px_-8px_rgba(2,132,199,0.7),inset_0_1px_0_rgba(255,255,255,0.3)] transition-[filter] duration-200 hover:brightness-110 sm:text-sm"
                    >
                      <motion.span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 w-1/4 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-transparent"
                        animate={{ x: ['-150%', '420%'] }}
                        transition={{
                          duration: 2.6,
                          ease: 'easeInOut',
                          repeat: Infinity,
                          repeatDelay: 1.2,
                        }}
                      />
                      <Snowflake size={18} strokeWidth={2} className="relative shrink-0" aria-hidden="true" />
                      <span className="relative">
                        {winterEnabled
                          ? 'Выключить Новогодний ледяной режим'
                          : 'Запустить Новогодний ледяной режим'}
                      </span>
                    </motion.button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleGoToMap}
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white/80 text-[13px] font-semibold text-slate-700 transition-[background-color,border-color,transform] duration-200 hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98]"
                  >
                    <MapPin size={15} strokeWidth={2} aria-hidden="true" />
                    Искать куниц на 3D-карте
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          ref={triggerRef}
          data-marten-trigger
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls="marten-collection"
          aria-label={`Куница Уфы: найдено ${foundMartenCount} из ${TOTAL_MARTENS}. ${
            open ? 'Скрыть коллекцию' : 'Открыть коллекцию'
          }`}
          onClick={() => setOpen((value) => !value)}
          onHoverStart={() => setHovered(true)}
          onHoverEnd={() => setHovered(false)}
          onFocus={() => setHovered(true)}
          onBlur={() => setHovered(false)}
          animate={controls}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 480, damping: 26 }}
          className="relative flex h-16 items-center gap-3 rounded-full border border-slate-200/70 bg-white/80 pr-3.5 pl-1.5 text-left shadow-[0_12px_34px_-10px_rgba(15,23,42,0.22)] backdrop-blur-xl transition-colors duration-200 hover:border-amber-300/80"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
          />

          <span className="relative flex size-[52px] shrink-0 items-center justify-center">
            {allFound && (
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1 rounded-full bg-amber-300/60 blur-md"
                animate={{ opacity: [0.35, 0.85, 0.35], scale: [0.94, 1.06, 0.94] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}
            <svg viewBox="0 0 64 64" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
              <defs>
                <linearGradient id={ringGradId} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FDE68A" />
                  <stop offset="50%" stopColor="#F59E0B" />
                  <stop offset="100%" stopColor="#D97706" />
                </linearGradient>
              </defs>
              <circle cx="32" cy="32" r={RING_RADIUS} fill="rgba(255,255,255,0.75)" stroke="#E2E8F0" strokeWidth="3" />
              <motion.circle
                data-marten-ring
                cx="32"
                cy="32"
                r={RING_RADIUS}
                fill="none"
                stroke={`url(#${ringGradId})`}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                initial={false}
                animate={{
                  strokeDashoffset: RING_CIRCUMFERENCE * (1 - foundMartenCount / TOTAL_MARTENS),
                }}
                transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              />
            </svg>
            <svg viewBox="0 0 64 64" className="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
              <g stroke="#CBD5E1" strokeWidth="1.4" strokeLinecap="round">
                <line x1="32" y1="1.5" x2="32" y2="3.5" />
                <line x1="32" y1="60.5" x2="32" y2="62.5" />
                <line x1="1.5" y1="32" x2="3.5" y2="32" />
                <line x1="60.5" y1="32" x2="62.5" y2="32" />
              </g>
            </svg>
            <MartenIllustration hovered={hovered || open} className="relative h-auto w-[36px]" />
          </span>

          <span className="flex flex-col leading-none">
            <span className="text-[9.5px] font-semibold tracking-[0.14em] text-slate-500 uppercase">
              Куница Уфы
            </span>
            <span
              data-marten-counter
              className={`font-mono mt-1.5 text-[15px] font-bold ${
                allFound ? 'text-amber-600' : 'text-slate-900'
              }`}
            >
              {foundMartenCount}/{TOTAL_MARTENS}
            </span>
          </span>

          <motion.span
            aria-hidden="true"
            className="ml-0.5 inline-flex text-slate-400"
            animate={{ rotate: open ? 180 : 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
          >
            <ChevronUp size={16} strokeWidth={2.2} />
          </motion.span>
        </motion.button>
      </div>
    </MotionConfig>
  );
}

export default MartenWidget;
