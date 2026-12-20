import { useCallback, type MouseEvent } from 'react';
import { MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { KuraiLogo } from './KuraiLogo';
import { SnowCap } from './WinterOverlay';

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const FOOTER_NAV = [
  { id: 'campus-model', label: 'Макет 7 башен курая' },
  { id: 'map', label: '3D-карта Уфы' },
  { id: 'tower', label: 'Башня Циолковский' },
  { id: 'labs', label: 'Лаборатории' },
  { id: 'simulator', label: 'Пульс Уфы 2026 → 2050' },
  { id: 'quiz', label: 'Квиз и пропуск' },
] as const;

type FooterSectionId = (typeof FOOTER_NAV)[number]['id'];

const SOURCES = [
  {
    href: 'https://campusufa.ru/',
    title: 'Портал Межвузовского кампуса Евразийского НОЦ',
    domain: 'campusufa.ru',
  },
  {
    href: 'https://pravitelstvorb.ru/',
    title: 'Правительство Республики Башкортостан',
    domain: 'pravitelstvorb.ru',
  },
  {
    href: 'https://nocrb.ru/',
    title: 'НОЦ РБ',
    domain: 'nocrb.ru',
  },
] as const;

const GITHUB_URL = 'https://github.com/sseadd/ufa-campus-2050';
// Заглушка: автор заменит адрес на публичную ссылку Яндекс Диска с материалами проекта.
const YANDEX_DISK_URL = 'https://disk.yandex.ru/';

const PROJECT_LINKS = [
  {
    id: 'github',
    href: GITHUB_URL,
    title: 'GitHub проекта',
    subtitle: 'sseadd/ufa-campus-2050',
    placeholder: false,
  },
  {
    id: 'yandex-disk',
    href: YANDEX_DISK_URL,
    title: 'Яндекс Диск',
    subtitle: 'материалы проекта',
    placeholder: true,
  },
] as const;

const SMOOTH_SECTION_IDS: ReadonlySet<string> = new Set(['tower', 'labs', 'simulator', 'quiz']);

export function Footer() {
  const reduced = Boolean(useReducedMotion());

  const handleNavigate = useCallback((event: MouseEvent<HTMLAnchorElement>, id: FooterSectionId) => {
    const target = document.getElementById(id);
    if (target === null) {
      return;
    }
    event.preventDefault();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = SMOOTH_SECTION_IDS.has(id) ? (target.firstElementChild ?? target) : target;
    start.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    window.history.replaceState(null, '', `#${id}`);
  }, []);

  const handleScrollTop = useCallback(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    window.history.replaceState(null, '', '#top');
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <footer
        data-footer
        aria-label="О проекте, источниках и лицензиях"
        className="relative border-t border-border bg-footer transition-colors duration-300"
      >
        <SnowCap segments={22} />

        <div className="mx-auto max-w-7xl px-4 pt-12 pb-12 sm:px-6 sm:pt-14 lg:px-8">
          <motion.div
            className="grid gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-8"
            initial={reduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: reduced ? 0 : 0.45, ease: EASE }}
          >
            <div className="min-w-0 md:col-span-2 lg:col-span-4">
              <div className="flex items-center gap-3">
                <motion.div
                  aria-hidden="true"
                  className="shrink-0"
                  initial="rest"
                  animate="rest"
                  whileHover="hover"
                >
                  <KuraiLogo />
                </motion.div>
                <p className="min-w-0 text-[19px] leading-tight font-bold tracking-[-0.035em] text-ink">
                  Кампус 2050 · Уфа
                </p>
              </div>

              <p className="mt-5 max-w-[46ch] text-sm leading-relaxed text-pretty text-ink-muted">
                Авторский гид по Межвузовскому кампусу Евразийского НОЦ. Трек «Уфа 2050: Архитектура и среда будущего» городского чемпионата «Уфа Будущего: Цифровой горизонт», 2026.
              </p>

              <div className="mt-5">
                <p className="text-[13px] font-semibold text-ink">Проект и материалы</p>
                <ul className="mt-1 grid gap-0.5">
                  {PROJECT_LINKS.map((link) => (
                    <li key={link.id}>
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-footer-link={link.id}
                        data-link-placeholder={link.placeholder ? 'yandex-disk' : undefined}
                        title={
                          link.placeholder
                            ? 'Заглушка: автор заменит ссылку на материалы проекта'
                            : 'Репозиторий проекта на GitHub'
                        }
                        className="group flex min-h-11 items-start gap-2 rounded-lg py-1.5 text-sm text-ink-muted transition-colors duration-200 hover:text-accent-ink"
                      >
                        <span className="min-w-0">
                          <span className="block leading-snug font-medium text-ink transition-colors duration-200 group-hover:text-accent-ink">
                            {link.title}
                          </span>
                          <span className="mt-0.5 block font-mono text-[11px] leading-tight text-ink-faint">
                            {link.subtitle}
                          </span>
                        </span>
                        <ArrowUpRight
                          aria-hidden="true"
                          size={14}
                          className="mt-1 shrink-0 text-ink-faint transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent-ink motion-reduce:transform-none"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 space-y-1.5 text-[13px] leading-relaxed text-ink-muted">
                <p className="font-semibold text-ink">Действующие корпуса</p>
                <p>IQ-парк: ул. Заки Валиди, 32/2</p>
                <p>Геномный центр: ул. Заки Валиди, 32/2Б</p>
              </div>
            </div>

            <div className="min-w-0 md:col-span-1 lg:col-span-3">
              <h2 className="text-sm font-semibold text-ink">Разделы сайта</h2>
              <nav aria-label="Быстрая навигация по разделам" className="mt-2.5">
                <ul className="grid gap-0.5">
                  {FOOTER_NAV.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        onClick={(event) => handleNavigate(event, item.id)}
                        className="group inline-flex min-h-11 items-center text-sm font-medium text-ink-muted transition-colors duration-200 hover:text-accent-ink"
                      >
                        <span className="relative">
                          {item.label}
                          <span
                            aria-hidden="true"
                            className="absolute inset-x-0 -bottom-1 h-px origin-left scale-x-0 rounded-full bg-accent transition-transform duration-200 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transform-none"
                          />
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>

            <div className="min-w-0 md:col-span-1 lg:col-span-5">
              <h2 className="text-sm font-semibold text-ink">Источники и лицензии</h2>

              <h3 className="mt-4 text-xs font-semibold text-ink-muted">Официальные источники фактов</h3>
              <ul className="mt-1.5 grid gap-0.5">
                {SOURCES.map((source) => (
                  <li key={source.href}>
                    <a
                      href={source.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex min-h-11 items-start gap-2 rounded-lg py-1.5 text-sm text-ink-muted transition-colors duration-200 hover:text-accent-ink"
                    >
                      <span className="min-w-0">
                        <span className="block leading-snug font-medium text-ink transition-colors duration-200 group-hover:text-accent-ink">
                          {source.title}
                        </span>
                        <span className="mt-0.5 block font-mono text-[11px] leading-tight text-ink-faint">
                          {source.domain}
                        </span>
                      </span>
                      <ArrowUpRight
                        aria-hidden="true"
                        size={14}
                        className="mt-1 shrink-0 text-ink-faint transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent-ink motion-reduce:transform-none"
                      />
                    </a>
                  </li>
                ))}
              </ul>

              <h3 className="mt-4 text-xs font-semibold text-ink-muted">Открытый технологический стек</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">
                React, TypeScript, Three.js, MapLibre GL JS. Картографические данные: OpenFreeMap / OpenStreetMap (ODbL).
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-faint">
                Лицензии: React и Three.js (MIT), TypeScript (Apache-2.0), MapLibre GL JS (BSD-3-Clause), OpenFreeMap / OpenStreetMap (ODbL).
              </p>

              <div className="mt-5 flex items-center">
                <motion.button
                  type="button"
                  data-footer-to-top
                  onClick={handleScrollTop}
                  whileHover={reduced ? undefined : { y: -2 }}
                  whileTap={reduced ? undefined : { scale: 0.97 }}
                  className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-accent-ink px-4 text-sm font-semibold text-on-accent transition-colors duration-200 hover:bg-accent-strong"
                >
                  Наверх
                  <ArrowUp
                    aria-hidden="true"
                    size={16}
                    className="shrink-0 transition-transform duration-200 ease-out group-hover:-translate-y-0.5 motion-reduce:transform-none"
                  />
                </motion.button>
              </div>
            </div>
          </motion.div>

          <div className="mt-9 flex flex-col gap-1.5 border-t border-border pt-6 text-xs leading-relaxed text-ink-faint sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <p className="max-w-[78ch]">
              Проект разработан для I Открытого городского чемпионата «Уфа Будущего: Цифровой горизонт» · 2026.
            </p>
            <p className="shrink-0">Факты сверены: 20 декабря 2026</p>
          </div>
        </div>
      </footer>
    </MotionConfig>
  );
}

export default Footer;
