import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion, type Variants } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { MAIN_TOWER } from '../data/campusData';
import { EraSwitch } from './EraSwitch';
import { KuraiLogo } from './KuraiLogo';

const NAV_ITEMS = [
  { id: 'map', label: '3D-карта' },
  { id: 'tower', label: `Башня ${MAIN_TOWER.name}` },
  { id: 'labs', label: 'Лаборатории' },
] as const;

const UNDERLINE_SPRING = { type: 'spring', stiffness: 420, damping: 26, mass: 0.6 } as const;
const LG_QUERY = '(min-width: 1024px)';
const BLOOM_FIRST_DELAY_MS = 800;
const BLOOM_PERIOD_MS = 6000;
const BLOOM_OPEN_MS = 2600;

const underlineVariants: Variants = {
  rest: { scaleX: 0, transition: { duration: 0.18, ease: 'easeIn' } },
  hover: { scaleX: 1, transition: UNDERLINE_SPRING },
};

function scrollToSection(id: string): void {
  const target = document.getElementById(id);
  if (target === null) {
    return;
  }
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // У документа уже есть scroll-padding под шапку. Для длинных секций выравниваем
  // начало содержимого, чтобы не складывать его с отступами самой секции.
  const start =
    id === 'tower' || id === 'labs' || id === 'simulator'
      ? target.firstElementChild ?? target
      : target;
  start.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}

export function Header() {
  const { era, setEra } = useCampus();
  const [menuOpen, setMenuOpen] = useState(false);
  const [bloom, setBloom] = useState(false);
  const reduceMotion = useReducedMotion();
  const firstRunRef = useRef(true);

  useEffect(() => {
    if (reduceMotion) return undefined;
    const timers: number[] = [];
    let interval: number | undefined;
    const playOnce = () => {
      setBloom(true);
      timers.push(window.setTimeout(() => setBloom(false), BLOOM_OPEN_MS));
    };
    const startDelay = firstRunRef.current ? BLOOM_FIRST_DELAY_MS : 0;
    timers.push(
      window.setTimeout(() => {
        firstRunRef.current = false;
        playOnce();
        interval = window.setInterval(playOnce, BLOOM_PERIOD_MS);
      }, startDelay),
    );
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      if (interval !== undefined) {
        window.clearInterval(interval);
      }
      setBloom(false);
    };
  }, [era, reduceMotion]);

  useEffect(() => {
    const query = window.matchMedia(LG_QUERY);
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setMenuOpen(false);
      }
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!menuOpen) {
      return undefined;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const handleNavigate = useCallback((id: string) => {
    setMenuOpen(false);
    scrollToSection(id);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <header className="fixed inset-x-0 top-0 z-50 px-3 sm:px-5 lg:px-8">
        <div className="relative">
          <div
            data-header-capsule
            className="relative mx-auto mt-4 grid h-16 max-w-7xl grid-cols-[1fr_auto] items-center gap-3 rounded-2xl border border-slate-200/70 bg-white/80 px-3.5 shadow-[0_8px_30px_rgba(15,23,42,0.04)] backdrop-blur-xl sm:px-5 lg:grid-cols-[1fr_auto_1fr] lg:gap-4"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
            >
              <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent" />
              <div className="absolute inset-0 rounded-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(148,163,184,0.12)]" />
              <motion.div
                data-liquid-sheen
                className="absolute -top-4 -bottom-4 left-0 w-1/4 -skew-x-[18deg] bg-gradient-to-r from-transparent via-white/70 to-transparent"
                initial={{ x: '-140%' }}
                animate={{ x: ['-140%', '520%'] }}
                transition={{ duration: 3.2, ease: 'easeInOut', repeat: Infinity, repeatDelay: 7 }}
              />
            </div>

            <motion.a
              href="#top"
              aria-label="Кампус Уфы: в начало страницы"
              initial="rest"
              animate={bloom ? 'bloom' : 'rest'}
              whileHover="hover"
              whileFocus="hover"
              whileTap={{ scale: 0.97 }}
              className="relative flex shrink-0 items-center gap-2.5 justify-self-start rounded-lg"
            >
              <KuraiLogo />
              <span className="flex flex-col leading-none max-md:hidden">
                <span className="text-[15px] font-bold tracking-tight text-slate-900">КАМПУС УФЫ</span>
                <span className="font-mono mt-1.5 text-[10.5px] font-medium tracking-[0.06em] text-slate-500">
                  {era}
                </span>
              </span>
            </motion.a>

            <nav
              data-desktop-nav
              aria-label="Разделы сайта"
              className="relative hidden items-center justify-self-center lg:flex lg:gap-1"
            >
              {NAV_ITEMS.map((item) => (
                <motion.a
                  key={item.id}
                  data-nav-link
                  href={`#${item.id}`}
                  initial="rest"
                  whileHover="hover"
                  whileFocus="hover"
                  whileTap={{ scale: 0.97 }}
                  onClick={(event) => {
                    event.preventDefault();
                    handleNavigate(item.id);
                  }}
                  className="relative rounded-lg px-3.5 py-2 text-sm font-medium whitespace-nowrap text-slate-600 transition-colors duration-200 hover:text-accent-ink focus-visible:text-accent-ink"
                >
                  {item.label}
                  <motion.span
                    data-nav-underline
                    aria-hidden="true"
                    variants={underlineVariants}
                    style={{ originX: 0 }}
                    className="pointer-events-none absolute inset-x-3.5 bottom-0.5 h-0.5 rounded-full bg-accent"
                  />
                </motion.a>
              ))}
            </nav>

            <div className="flex items-center gap-1.5 justify-self-end sm:gap-2">
              <div data-era-bar>
                <EraSwitch era={era} onChange={setEra} idSuffix="header" />
              </div>

              <motion.button
                data-mobile-menu-toggle
                type="button"
                aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
                whileTap={{ scale: 0.92 }}
                onClick={() => setMenuOpen((value) => !value)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 transition-colors duration-200 hover:bg-slate-100 lg:hidden"
              >
                {menuOpen ? <X size={20} strokeWidth={1.75} /> : <Menu size={20} strokeWidth={1.75} />}
              </motion.button>
            </div>
          </div>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                id="mobile-menu"
                key="mobile-menu"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="absolute inset-x-0 top-full mt-2 rounded-2xl border border-slate-200/70 bg-white/90 p-3 shadow-[0_8px_30px_rgba(15,23,42,0.08)] backdrop-blur-xl lg:hidden"
              >
                <nav aria-label="Разделы сайта" className="flex flex-col">
                  {NAV_ITEMS.map((item) => (
                    <a
                      key={item.id}
                      data-mobile-nav-link
                      href={`#${item.id}`}
                      onClick={(event) => {
                        event.preventDefault();
                        handleNavigate(item.id);
                      }}
                      className="flex h-11 items-center rounded-lg px-4 text-[15px] font-medium text-slate-600 transition-colors duration-200 hover:bg-slate-50 hover:text-accent-ink"
                    >
                      {item.label}
                    </a>
                  ))}
                </nav>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>
    </MotionConfig>
  );
}

export default Header;
