import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Layers, MapPinned } from 'lucide-react';
import { MAIN_HEIGHT_LABEL, MAIN_TOWER } from './data/campusData';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CampusProvider, useCampus } from './context/CampusContext';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MartenWidget } from './components/MartenWidget';
import { Preloader } from './components/Preloader';
import { WinterOverlay } from './components/WinterOverlay';
import { LabsCatalog } from './components/LabsCatalog';
import { FutureSimulator } from './components/FutureSimulator';
import { ResidentQuiz } from './components/ResidentQuiz';
import { Footer } from './components/Footer';

const SCENE_SETTLE_TIMEOUT_MS = 3500;
const REVEAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const CampusMap3D = lazy(() => import('./components/CampusMap3D'));
const mapHint = 'Если 3D-карта не загрузилась — перезагрузите страницу';
const TowerInspector3D = lazy(() => import('./components/TowerInspector3D'));

interface AppShellProps {
  isInert?: boolean;
  allowModel: boolean;
  onModelSettled: () => void;
}

function AppShell({ isInert = false, allowModel, onModelSettled }: AppShellProps) {
  const { visualMode, era, winterEnabled } = useCampus();
  const reduced = Boolean(useReducedMotion());
  const [widgetAvoided, setWidgetAvoided] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-era', visualMode);
    document.title = `Кампус ${era} · Уфа`;
  }, [visualMode,era]);

  // На узких экранах плавающая «Куница Уфы» уступает место квизу и подвалу:
  // так она не перекрывает варианты ответов, поле имени и кнопки действий.
  // На широком столе виджет остаётся на месте и не пересекается с карточками.
  useEffect(() => {
    const constrained = window.matchMedia(
      '(max-width: 1434px), (min-width: 1550px) and (max-width: 1620px)',
    );
    let observer: IntersectionObserver | null = null;
    const visibleTargets = new Set<Element>();

    const sync = () => {
      setWidgetAvoided(constrained.matches && visibleTargets.size > 0);
    };

    const start = () => {
      observer?.disconnect();
      observer = null;
      visibleTargets.clear();
      if (!constrained.matches) {
        return;
      }
      const targets = [document.getElementById('quiz'), document.querySelector('[data-footer]')].filter(
        (node): node is HTMLElement => node instanceof HTMLElement,
      );
      if (targets.length === 0) {
        return;
      }
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              visibleTargets.add(entry.target);
            } else {
              visibleTargets.delete(entry.target);
            }
          }
          sync();
        },
        { threshold: 0 },
      );
      targets.forEach((target) => observer?.observe(target));
    };

    const handleMediaChange = () => {
      start();
      sync();
    };

    start();
    constrained.addEventListener('change', handleMediaChange);
    return () => {
      observer?.disconnect();
      constrained.removeEventListener('change', handleMediaChange);
    };
  }, []);

  return (
    <div id="top" inert={isInert || undefined} className="min-h-screen text-[#0F172A]">
      <Header />
      <main className="pt-24">
        <HeroSection allowModel={allowModel} onModelSettled={onModelSettled} />
        <section id="map" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto" aria-labelledby="map-heading" tabIndex={-1}>
          <motion.div
            className="mb-7"
            initial={reduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: reduced ? 0 : 0.45, ease: REVEAL_EASE }}
          >
            <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 font-mono text-[11px] font-semibold text-accent-ink sm:text-xs">
              <MapPinned size={16} aria-hidden className="shrink-0" />
              Схема кампуса · склон реки Белой
            </div>
            <h2 id="map-heading" className="mt-4 text-[clamp(1.85rem,4vw,3.25rem)] leading-[1.08] font-bold tracking-[-0.045em] text-balance">
              3D-карта кампуса и городской среды Уфы
            </h2>
            <p className="mt-3 max-w-[76ch] text-pretty text-ink-muted sm:text-lg">
              {era==='2050' ? 'Авторская концепция: шаттлы связывают кампус с набережной, а эко-мост ведёт на левый берег Белой.' : 'IQ-парк (Заки Валиди, 32/2) и Геномный центр (32/2Б) уже работают. Выберите корпус, чтобы узнать о занятиях для школьников. Башни показаны по проекту.'}
            </p>
          </motion.div>
          <div className="h-[clamp(470px,100svh-204px,860px)]">
            <Suspense fallback={<div className="grid h-full place-content-center gap-3 text-center" role="status">Загрузка 3D-карты…<p className="text-xs text-ink-muted">{mapHint}</p></div>}>
              <CampusMap3D hint={mapHint} />
            </Suspense>
          </div>
        </section>
        <section id="tower" className="scroll-mt-28 pt-20 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto" aria-labelledby="tower-heading" tabIndex={-1}>
          <motion.div
            className="mb-6"
            initial={reduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: reduced ? 0 : 0.45, ease: REVEAL_EASE }}
          >
            <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 font-mono text-[11px] font-semibold text-accent-ink sm:text-xs">
              <Layers size={16} aria-hidden className="shrink-0" />
              Архитектурный разрез · {MAIN_TOWER.floors} этажей · {MAIN_HEIGHT_LABEL}
            </div>
            <h2 id="tower-heading" className="mt-3 text-[clamp(1.75rem,2.82vw,2.5rem)] leading-[1.1] font-bold tracking-[-0.045em] text-balance">
              Башня «{MAIN_TOWER.name}» в разрезе: от стилобата до {era === '2050' ? 'дрон-порта' : 'смотровой'}
            </h2>
            <p className="mt-2 text-pretty text-ink-muted">
              {era==='2026' && 'Башня строится. '}Планировка, оборудование и распределение вузов по этажам — авторская концепция. Высоты ярусов приблизительные.
            </p>
          </motion.div>
          <Suspense fallback={<div className="grid h-[580px] place-items-center" role="status">Загрузка разреза…</div>}>
            <TowerInspector3D />
          </Suspense>
        </section>
        <LabsCatalog />
        <FutureSimulator />
        <ResidentQuiz />
      </main>
      {winterEnabled && <WinterOverlay />}
      <MartenWidget
        className={`fixed right-4 bottom-5 z-40 transition-[opacity,visibility] duration-200 motion-reduce:transition-none ${
          widgetAvoided ? 'pointer-events-none invisible opacity-0' : 'visible opacity-100'
        }`}
      />
      <Footer />
    </div>
  );
}

function App() {
  const [showPreloader, setShowPreloader] = useState(true);
  const [allowModel, setAllowModel] = useState(false);
  const [sceneSettled, setSceneSettled] = useState(false);

  const handlePreloaderIntro = useCallback(() => setAllowModel(true), []);
  const handleSceneSettled = useCallback(() => setSceneSettled(true), []);
  const handlePreloaderComplete = useCallback(() => setShowPreloader(false), []);

  useEffect(() => {
    if (!allowModel || sceneSettled) {
      return undefined;
    }

    // Страховка: WebGL недоступен или сцена не ответила, но экран загрузки всё равно закроется.
    const timeoutId = window.setTimeout(handleSceneSettled, SCENE_SETTLE_TIMEOUT_MS);
    return () => window.clearTimeout(timeoutId);
  }, [allowModel, sceneSettled, handleSceneSettled]);

  return (
    <CampusProvider>
      <AppShell isInert={showPreloader} allowModel={allowModel} onModelSettled={handleSceneSettled} />
      <AnimatePresence>
        {showPreloader && (
          <Preloader
            key="preloader"
            sceneSettled={sceneSettled}
            onIntroComplete={handlePreloaderIntro}
            onComplete={handlePreloaderComplete}
          />
        )}
      </AnimatePresence>
    </CampusProvider>
  );
}

export default App;
