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
import { MartenGlyphIcon, MartenIllustration } from './MartenIllustration';

const TOTAL_MARTENS = MARTEN_EGGS.length;
const MAP_SECTION_ID = 'map';
const RING_RADIUS = 26;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function scrollToMap(): void {
  const target = document.querySelector('.campus-map') ?? document.getElementById(MAP_SECTION_ID);
  if (target === null) {
    return;
  }
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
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

  useEffect(() => {
    const widget = widgetRef.current;
    const section = document.getElementById(MAP_SECTION_ID);
    if (!widget || !section) return;
    // Когда фиксированная кнопка попадает на карту, закрепляем её под картой.
    const position = () => {
      const bounds = section.getBoundingClientRect();
      const dock = bounds.top + 64 < window.innerHeight && bounds.bottom > window.innerHeight - 84;
      widget.toggleAttribute('data-docked', dock);
      if (dock) widget.style.setProperty('--marten-dock', `${bounds.bottom + window.scrollY - 88}px`);
    };
    const observer = new ResizeObserver(position);
    observer.observe(document.body);
    window.addEventListener('scroll',position,{passive:true});
    window.addEventListener('resize',position);
    position();
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll',position);
      window.removeEventListener('resize',position);
    };
  },[]);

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
    window.dispatchEvent(new Event('campus:search-marten'));
  }, []);

  const handleToWinter = useCallback(() => {
    setWinterEnabled(!winterEnabled);
    setOpen(false);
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
              className="absolute right-0 bottom-full mb-3 w-[min(340px,calc(100vw-2.5rem))] max-h-[calc(100dvh-11rem)] overflow-y-auto overflow-x-hidden rounded-2xl border border-slate-200/70 bg-white/90 shadow-[0_24px_60px_-16px_rgba(15,23,42,0.28)] backdrop-blur-xl"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
              />

              <div className="flex items-center justify-between gap-3 border-b border-slate-200/70 py-2 pr-3 pl-4">
                <h2 className="text-[14px] font-semibold text-slate-900">Куница Уфы — гербовая коллекция</h2>
                <button
                  type="button"
                  aria-label="Закрыть коллекцию"
                  onClick={() => setOpen(false)}
                  className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  <X size={16} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>

              <div className="flex gap-1 px-3.5 pt-2" aria-hidden="true">
                {MARTEN_EGGS.map((marten) => {
                  const found = foundMartens.includes(marten.id);
                  return (
                    <span
                      key={marten.id}
                      className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                        found ? 'bg-accent' : 'bg-slate-200'
                      }`}
                    />
                  );
                })}
              </div>

              <ul className="grid auto-rows-fr gap-1 px-3.5 py-2">
                {MARTEN_EGGS.map((marten, index) => {
                  const found = foundMartens.includes(marten.id);
                  return (
                    <li
                      key={marten.id}
                      data-marten-slot
                      className={`flex items-center gap-2.5 rounded-xl border px-2.5 py-1.5 ${
                        found ? 'border-accent bg-accent-soft' : 'border-slate-200/80 bg-white/60'
                      }`}
                    >
                      <span
                        className={`relative flex size-9 shrink-0 items-center justify-center rounded-xl border ${
                          found
                            ? 'border-amber-300 bg-gradient-to-br from-amber-100 to-amber-200/70'
                            : 'border-dashed border-slate-300 bg-slate-50'
                        }`}
                      >
                        <MartenGlyphIcon found={found} className="size-8" />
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
                        <p className="flex items-start justify-between gap-2 text-[13px] font-semibold text-slate-900">
                          <span className="min-w-0">{found ? marten.place : `Куница ${index + 1}`}</span>
                          {found && (
                            <span className="ml-auto shrink-0 pt-px text-[10px] font-semibold tracking-wider text-amber-700 uppercase">
                              найдена
                            </span>
                          )}
                        </p>
                        <p className="text-[12px] leading-[1.3] text-slate-600 max-sm:min-h-[3.9em] sm:min-h-[2.6em]">
                          {found ? marten.fact : marten.hint}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="border-t border-slate-200/70 bg-white/60 px-3.5 py-2">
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
                      className="relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-accent-ink px-4 text-[13px] leading-tight font-semibold text-white hover:brightness-110 sm:text-sm"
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
                  <><button
                    type="button"
                    onClick={handleGoToMap}
                    className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white/80 text-[13px] font-semibold text-slate-700 transition-[background-color,border-color,transform] duration-200 hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98]"
                  >
                    <MapPin size={15} strokeWidth={2} aria-hidden="true" />
                    Искать куниц на 3D-карте
                  </button>
                  <button type="button" data-winter-button aria-pressed={winterEnabled} onClick={handleToWinter}
                    className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent-soft text-[13px] font-semibold text-accent-ink hover:brightness-95">
                    <Snowflake size={16} aria-hidden/>{winterEnabled ? 'Выключить новогодний режим' : 'Демо-режим для жюри'}
                  </button></>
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
            <MartenIllustration hovered={hovered || open} className="relative size-9" />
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
