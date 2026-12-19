import { useEffect, useRef, useState } from 'react';
import { MotionConfig, motion } from 'framer-motion';
import { KURAI_CENTER, KURAI_LEAF_PATHS, KURAI_RAYS, KURAI_STEM_PATH } from './kuraiGeometry';

const PROGRESS_DURATION_MS = 1800;
const FINAL_HOLD_MS = 500;

const STATUS_STAGES = [
  { threshold: 0, label: 'Инициализация 3D-макета · Цветок курая' },
  { threshold: 0.27, label: 'Загрузка данных 7 башен НОЦ' },
  { threshold: 0.54, label: 'Синхронизация архитектурной сетки' },
  { threshold: 0.8, label: 'Проверка шрифтов и первого кадра' },
  { threshold: 1, label: 'Запуск 3D-сцены' },
] as const;

const SATELLITE_DOTS = [
  { dx: 0, dy: 0, radius: 0.6 },
  { dx: -2.1, dy: -0.2, radius: 0.45 },
  { dx: 2.1, dy: -0.2, radius: 0.45 },
  { dx: 0, dy: -2.3, radius: 0.45 },
] as const;

const RAY_LINES = KURAI_RAYS.map((ray) => ({
  ...ray,
  path: `M${KURAI_CENTER.x} ${KURAI_CENTER.y}L${ray.x.toFixed(2)} ${ray.y.toFixed(2)}`,
}));

function statusIndexFor(progress: number): number {
  for (let index = STATUS_STAGES.length - 1; index >= 0; index -= 1) {
    if (progress >= STATUS_STAGES[index].threshold) {
      return index;
    }
  }
  return 0;
}

interface PreloaderProps {
  /** Сцена готова, завершилась ошибкой или истёк страховочный таймаут. */
  sceneSettled: boolean;
  /** Анимация и счётчик завершены; App монтирует 3D-сцену. */
  onIntroComplete: () => void;
  /** Сообщает App, что экран можно убирать; exit-анимацию выполняет AnimatePresence. */
  onComplete: () => void;
}

export function Preloader({ sceneSettled, onIntroComplete, onComplete }: PreloaderProps) {
  const [exiting, setExiting] = useState(false);
  const [statusIndex, setStatusIndex] = useState(0);
  const percentRef = useRef<HTMLSpanElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const sceneSettledRef = useRef(sceneSettled);

  useEffect(() => {
    sceneSettledRef.current = sceneSettled;
  }, [sceneSettled]);

  useEffect(() => {
    const { body, documentElement } = document;
    const previousBodyOverflow = body.style.overflow;
    const previousRootOverflow = documentElement.style.overflow;

    body.style.overflow = 'hidden';
    documentElement.style.overflow = 'hidden';

    return () => {
      body.style.overflow = previousBodyOverflow;
      documentElement.style.overflow = previousRootOverflow;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let frameId = 0;
    let leaveFrameId = 0;
    let startedAt = 0;
    let fontsReady = false;
    let lastPercent = -1;
    let lastStatus = 0;
    let introDoneAt: number | null = null;
    let holdStartedAt: number | null = null;

    const handleFontsReady = () => {
      fontsReady = true;
    };

    if (document.fonts !== undefined) {
      document.fonts.ready.then(handleFontsReady).catch(handleFontsReady);
    } else {
      fontsReady = true;
    }

    const finish = () => {
      cancelled = true;
      setExiting(true);
      leaveFrameId = window.requestAnimationFrame(() => {
        onComplete();
      });
    };

    const tick = (now: number) => {
      if (cancelled) {
        return;
      }

      const elapsed = now - startedAt;
      const progress = Math.min(Math.max(elapsed / PROGRESS_DURATION_MS, 0), 1);
      const percent = Math.round(progress * 100);

      if (percent !== lastPercent) {
        lastPercent = percent;
        if (percentRef.current !== null) {
          percentRef.current.textContent = String(percent);
        }
        if (fillRef.current !== null) {
          fillRef.current.style.transform = `scaleX(${progress})`;
        }
        if (progressBarRef.current !== null) {
          progressBarRef.current.setAttribute('aria-valuenow', String(percent));
        }
      }

      const nextStatus = statusIndexFor(progress);
      if (nextStatus !== lastStatus) {
        lastStatus = nextStatus;
        setStatusIndex(nextStatus);
      }

      if (progress === 1 && fontsReady) {
        if (introDoneAt === null) {
          introDoneAt = now;
          onIntroComplete();
        }

        if (sceneSettledRef.current) {
          if (holdStartedAt === null) {
            holdStartedAt = now;
          } else if (now - holdStartedAt >= FINAL_HOLD_MS) {
            finish();
            return;
          }
        }
      }

      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame((now) => {
      startedAt = now;
      tick(now);
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
      window.cancelAnimationFrame(leaveFrameId);
    };
  }, [onComplete, onIntroComplete]);

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        data-preloader
        data-preloader-state={exiting ? 'exiting' : 'loading'}
        role="status"
        aria-live="polite"
        aria-label="Загрузка сайта"
        aria-hidden={exiting ? true : undefined}
        exit={{
          opacity: 0,
          scale: 1.012,
          transition: { duration: 0.5, ease: [0.4, 0, 0.2, 1] },
        }}
        className={`fixed inset-0 z-[100] flex w-screen items-center justify-center overflow-hidden bg-page px-4 sm:px-6 ${
          exiting ? 'pointer-events-none' : ''
        }`}
      >
        <div className="relative flex w-full max-w-[336px] flex-col items-center">
          <div className="relative h-[160px] w-[160px] rounded-2xl border border-slate-200 bg-white sm:h-[180px] sm:w-[180px]">
            <svg
              aria-hidden="true"
              viewBox="0 0 40 48"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="absolute inset-0 m-auto h-[120px] w-[100px] text-[#2563EB] sm:h-[136px] sm:w-[113px]"
            >
              <g className="preloader-soft" stroke="none" style={{ animationDelay: '320ms' }}>
                {KURAI_LEAF_PATHS.map((path) => (
                  <path key={path} d={path} fill="currentColor" fillOpacity="0.14" />
                ))}
              </g>

              <g className="preloader-soft" stroke="none" style={{ animationDelay: '380ms' }}>
                <circle cx={KURAI_CENTER.x} cy={KURAI_CENTER.y} r="1.5" fill="currentColor" />
                {KURAI_RAYS.map((ray) => (
                  <g
                    key={ray.index}
                    className="preloader-soft"
                    style={{ animationDelay: `${450 + ray.index * 55}ms` }}
                  >
                    <circle
                      cx={ray.x}
                      cy={ray.y}
                      r="1.7"
                      fill="currentColor"
                      fillOpacity="0.2"
                    />
                    {SATELLITE_DOTS.map((dot) => (
                      <circle
                        key={`${dot.dx}:${dot.dy}`}
                        cx={ray.x + dot.dx}
                        cy={ray.y + dot.dy}
                        r={dot.radius}
                        fill="currentColor"
                      />
                    ))}
                  </g>
                ))}
              </g>

              <g stroke="currentColor" fill="none">
                <path
                  className="preloader-draw"
                  pathLength={1}
                  d={KURAI_STEM_PATH}
                  strokeWidth="1.6"
                />
                {KURAI_LEAF_PATHS.map((path, index) => (
                  <path
                    key={path}
                    className="preloader-draw"
                    style={{ animationDelay: `${80 + index * 90}ms` }}
                    pathLength={1}
                    d={path}
                    strokeWidth="1.3"
                  />
                ))}
                {RAY_LINES.map((ray) => (
                  <path
                    key={ray.index}
                    className="preloader-draw"
                    style={{ animationDelay: `${220 + ray.index * 60}ms` }}
                    pathLength={1}
                    d={ray.path}
                    strokeWidth="1"
                  />
                ))}
                {KURAI_RAYS.map((ray) => (
                  <circle
                    key={ray.index}
                    className="preloader-draw"
                    style={{ animationDelay: `${310 + ray.index * 60}ms` }}
                    pathLength={1}
                    cx={ray.x}
                    cy={ray.y}
                    r="1.7"
                    strokeWidth="0.9"
                  />
                ))}
              </g>
            </svg>
          </div>

          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 text-center leading-none whitespace-nowrap sm:mt-7"
          >
            <span className="text-[clamp(22px,5vw,30px)] font-bold tracking-[-0.035em] text-[#0F172A]">
              КАМПУС УФЫ
            </span>{' '}
            <span className="mx-1 text-[clamp(18px,4vw,24px)] text-slate-400">·</span>{' '}
            <span className="font-mono text-[clamp(11px,2.6vw,13px)] font-medium tracking-[0.04em] text-slate-500">
              2026 — 2050
            </span>
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 w-full"
          >
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
              <div className="relative min-h-[1.5em] min-w-0 text-[clamp(11.5px,3vw,13px)]">
                {STATUS_STAGES.map((stage, index) => {
                  const active = index === statusIndex;
                  return (
                    <motion.span
                      key={stage.label}
                      data-preloader-status
                      aria-hidden={active ? undefined : true}
                      initial={false}
                      animate={{
                        opacity: active ? 1 : 0,
                        y: active ? 0 : index < statusIndex ? -4 : 4,
                      }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                      className="absolute inset-x-0 top-0 block leading-[1.5] font-medium tracking-[-0.01em] whitespace-nowrap text-slate-600"
                    >
                      {stage.label}
                    </motion.span>
                  );
                })}
              </div>
              <p
                aria-hidden="true"
                className="flex min-w-[4.2ch] items-baseline justify-end font-mono text-[13px] leading-none font-semibold tabular-nums text-[#0F172A]"
              >
                <span ref={percentRef}>0</span>
                <span className="text-[11px] font-medium text-slate-400">%</span>
              </p>
            </div>

            <div
              ref={progressBarRef}
              role="progressbar"
              aria-label="Загрузка 3D-макета"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={0}
              className="mt-3 h-0.5 w-full overflow-hidden rounded-full bg-slate-200"
            >
              <span
                ref={fillRef}
                className="preloader-progress block h-full w-full rounded-full bg-[#2563EB]"
              />
            </div>
          </motion.div>
        </div>
      </motion.div>
    </MotionConfig>
  );
}
