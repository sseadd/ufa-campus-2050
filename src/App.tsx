import { useEffect } from 'react';
import { CampusProvider, useCampus } from './context/CampusContext';
import { Header } from './components/Header';
import { MartenWidget } from './components/MartenWidget';

function AppShell() {
  const { visualMode } = useCampus();

  useEffect(() => {
    document.documentElement.setAttribute('data-era', visualMode);
  }, [visualMode]);

  return (
    <div id="top" className="min-h-screen text-[#0F172A]">
      <Header />
      <main className="mx-auto max-w-7xl px-3 pt-32 pb-16 sm:px-5 lg:px-8">
        <h1 className="text-3xl font-semibold tracking-tight">Кампус 2050 · Уфа</h1>
        <p className="mt-3 max-w-2xl text-base text-[#475569]">
          Интерактивный 3D-гид по Межвузовскому студенческому кампусу Евразийского
          НОЦ: навигатор настоящего и архитектура 2050 года.
        </p>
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
