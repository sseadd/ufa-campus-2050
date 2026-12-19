import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { CampusProvider, useCampus } from './context/CampusContext';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MartenWidget } from './components/MartenWidget';
import { Preloader } from './components/Preloader';

const SCENE_SETTLE_TIMEOUT_MS = 3500;

interface AppShellProps {
  isInert?: boolean;
  allowModel: boolean;
  onModelSettled: () => void;
}

function AppShell({ isInert = false, allowModel, onModelSettled }: AppShellProps) {
  const { visualMode } = useCampus();

  useEffect(() => {
    document.documentElement.setAttribute('data-era', visualMode);
  }, [visualMode]);

  return (
    <div id="top" inert={isInert || undefined} className="min-h-screen text-[#0F172A]">
      <Header />
      <main className="pt-24">
        <HeroSection allowModel={allowModel} onModelSettled={onModelSettled} />
      </main>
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
