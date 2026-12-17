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
import { MARTEN_IDS } from '../data/campusData';

const MARTENS_STORAGE_KEY = 'ufa_campus_martens_v1';
const LEGACY_MARTENS_STORAGE_KEYS = ['ufa-campus-2050:martens:v1'];
const MAP_SECTION_ID = 'map';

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
    for (const legacyKey of LEGACY_MARTENS_STORAGE_KEYS) {
      window.localStorage.removeItem(legacyKey);
    }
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

const FAVICON_BG: Record<EraMode, string> = { '2026': '#2563EB', '2050': '#10B981' };
const FAVICON_BG_WINTER = '#0284C7';
const FAVICON_WING = 'rgba(255,255,255,0.65)';
const FAVICON_WING_WINTER = '#F59E0B';

function buildFaviconHref(era: EraMode, winter: boolean): string {
  const background = winter ? FAVICON_BG_WINTER : FAVICON_BG[era];
  const wing = winter ? FAVICON_WING_WINTER : FAVICON_WING;
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">' +
    `<rect width="32" height="32" rx="9" fill="${background}"/>` +
    `<path d="M6.5 17L10 13.5V25H6.5V17Z" fill="${wing}"/>` +
    `<path d="M25.5 17L22 13.5V25H25.5V17Z" fill="${wing}"/>` +
    '<path d="M16 6L21 15V25H11V15L16 6Z" fill="#FFFFFF"/>' +
    '</svg>';
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function applyFavicon(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (link === null) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.type = 'image/svg+xml';
  link.setAttribute('sizes', '32x32');
  link.href = href;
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

  useEffect(() => {
    applyFavicon(buildFaviconHref(era, winterEnabled));
  }, [era, winterEnabled]);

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
