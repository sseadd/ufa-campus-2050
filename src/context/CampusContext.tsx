import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { EraMode, VisualMode } from '../types/campus';
const MARTENS_STORAGE_KEY = 'ufa-campus-2050:martens:v1';
const MAP_SECTION_ID = 'map';
const MARTEN_IDS: readonly string[] = ['marten-1', 'marten-2', 'marten-3', 'marten-4', 'marten-5'];

interface CampusContextValue {
  era: EraMode;
  visualMode: VisualMode;
  foundMartens: string[];
  winterEnabled: boolean;
  selectedObjectId: string | null;
  activeRouteId: string | null;
  setEra: (era: EraMode) => void;
  toggleEra: () => void;
  foundMartenCount: number;
  findMarten: (id: string) => void;
  setWinterEnabled: (enabled: boolean) => void;
  setActiveRouteId: (routeId: string | null) => void;
  setSelectedObjectId: (objectId: string | null) => void;
  scrollToObjectOnMap: (objectId: string) => void;
}

const CampusContext = createContext<CampusContextValue | null>(null);

const MAX_MARTENS = 5;

function isKnownMartenId(value: unknown): value is string {
  return typeof value === 'string' && MARTEN_IDS.includes(value);
}

function loadFoundMartens(): string[] {
  try {
    const raw = window.localStorage.getItem(MARTENS_STORAGE_KEY);
    if (raw === null) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const result: string[] = [];
    for (const item of parsed) {
      if (isKnownMartenId(item) && !result.includes(item)) {
        result.push(item);
      }
      if (result.length >= MAX_MARTENS) {
        break;
      }
    }
    return result;
  } catch {
    return [];
  }
}

function saveFoundMartens(martens: string[]): void {
  try {
    window.localStorage.setItem(MARTENS_STORAGE_KEY, JSON.stringify(martens));
  } catch {
    // Приватный режим или запрет хранилища не должен ломать приложение.
  }
}

export function CampusProvider({ children }: { children: ReactNode }) {
  const [era, setEraState] = useState<EraMode>('2026');
  const [foundMartens, setFoundMartens] = useState<string[]>(loadFoundMartens);
  const [winterEnabled, setWinterEnabled] = useState<boolean>(false);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [activeRouteId, setActiveRouteId] = useState<string | null>(null);

  useEffect(() => {
    saveFoundMartens(foundMartens);
  }, [foundMartens]);

  const setEra = useCallback((next: EraMode) => {
    setEraState(next);
  }, []);

  const toggleEra = useCallback(() => {
    setEraState((prev) => (prev === '2026' ? '2050' : '2026'));
  }, []);

  const findMarten = useCallback((id: string) => {
    if (!isKnownMartenId(id)) {
      return;
    }
    setFoundMartens((prev) => {
      if (prev.includes(id) || prev.length >= MAX_MARTENS) {
        return prev;
      }
      return [...prev, id];
    });
  }, []);

  const scrollToObjectOnMap = useCallback((objectId: string) => {
    setSelectedObjectId(objectId);
    const section = document.getElementById(MAP_SECTION_ID);
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const visualMode: VisualMode = winterEnabled ? 'winter' : era;

  const value = useMemo<CampusContextValue>(
    () => ({
      era,
      visualMode,
      foundMartens,
      winterEnabled,
      selectedObjectId,
      activeRouteId,
      setEra,
      toggleEra,
      foundMartenCount: foundMartens.length,
      findMarten,
      setWinterEnabled,
      setActiveRouteId,
      setSelectedObjectId,
      scrollToObjectOnMap,
    }),
    [
      era,
      visualMode,
      foundMartens,
      winterEnabled,
      selectedObjectId,
      activeRouteId,
      setEra,
      toggleEra,
      findMarten,
      scrollToObjectOnMap,
    ],
  );

  return <CampusContext.Provider value={value}>{children}</CampusContext.Provider>;
}

export function useCampus(): CampusContextValue {
  const context = useContext(CampusContext);
  if (context === null) {
    throw new Error('useCampus должен вызываться внутри CampusProvider');
  }
  return context;
}
