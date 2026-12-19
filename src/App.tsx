import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { MapPinned } from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import { CampusProvider, useCampus } from './context/CampusContext';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MartenWidget } from './components/MartenWidget';
import { Preloader } from './components/Preloader';
import { WinterOverlay } from './components/WinterOverlay';

const SCENE_SETTLE_TIMEOUT_MS = 3500;
const CampusMap3D = lazy(() => import('./components/CampusMap3D'));

interface AppShellProps {
  isInert?: boolean;
  allowModel: boolean;
  onModelSettled: () => void;
}

function AppShell({ isInert = false, allowModel, onModelSettled }: AppShellProps) {
  const { visualMode, era, winterEnabled } = useCampus();

  useEffect(() => {
    document.documentElement.setAttribute('data-era', visualMode);
    document.title = `Кампус ${era} · Уфа`;
  }, [visualMode,era]);

  return (
    <div id="top" inert={isInert || undefined} className="min-h-screen text-[#0F172A]">
      <Header />
      <main className="pt-24">
        <HeroSection allowModel={allowModel} onModelSettled={onModelSettled} />
        <section id="map" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto" aria-labelledby="map-heading" tabIndex={-1}>
          <div className="mb-7">
            <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 font-mono text-[11px] font-semibold text-accent-ink sm:text-xs">
              <MapPinned size={16} aria-hidden className="shrink-0" />
              ГЕОИНФОРМАЦИОННЫЙ ДВОЙНИК · СКЛОН Р. БЕЛОЙ
            </div>
            <h2 id="map-heading" className="mt-4 text-[clamp(1.85rem,4vw,3.25rem)] leading-[1.08] font-bold tracking-[-0.045em] text-balance">
              3D-карта кампуса и городской среды Уфы
            </h2>
            <p className="mt-3 max-w-[76ch] text-pretty text-ink-muted sm:text-lg">
              {era==='2050' ? 'Посмотрите, как шаттлы свяжут кампус с набережной, а Эко-мост откроет путь в Забелье.' : 'Выберите маршрут или нажмите на корпус, чтобы узнать о лабораториях и программах для школьников.'}
            </p>
          </div>
          <div className="h-[clamp(470px,100svh-204px,860px)]">
            <Suspense fallback={<div className="grid h-full place-items-center" role="status">Загрузка 3D-карты…</div>}>
              <CampusMap3D />
            </Suspense>
          </div>
        </section>
      </main>
      {winterEnabled && <WinterOverlay />}
      <MartenWidget />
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
