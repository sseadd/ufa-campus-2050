import { useEffect } from 'react';
import { CampusProvider, useCampus } from './context/CampusContext';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MartenWidget } from './components/MartenWidget';

function AppShell() {
  const { visualMode } = useCampus();

  useEffect(() => {
    document.documentElement.setAttribute('data-era', visualMode);
  }, [visualMode]);

  return (
    <div id="top" className="min-h-screen text-[#0F172A]">
      <Header />
      <main className="pt-24">
        <HeroSection />
      </main>
      <MartenWidget />
    </div>
  );
}

function App() {
  return (
    <CampusProvider>
      <AppShell />
    </CampusProvider>
  );
}

export default App;
