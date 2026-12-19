import { createContext, useContext } from 'react';
import type { CampusState, EraMode, VisualMode } from '../types/campus';

export interface CampusContextValue extends CampusState {
  visualMode: VisualMode;
  setEra: (era: EraMode) => void;
  toggleEra: () => void;
  foundMartenCount: number;
  findMarten: (id: string) => void;
  setWinterEnabled: (enabled: boolean) => void;
  setActiveRouteId: (routeId: string | null) => void;
  setSelectedObjectId: (objectId: string | null) => void;
  setSelectedTower: (towerId: string | null) => void;
  mapFocusRequest: number;
  scrollToObjectOnMap: (objectId: string) => void;
}

export const CampusContext = createContext<CampusContextValue | null>(null);

export function useCampus(): CampusContextValue {
  const context = useContext(CampusContext);
  if (context === null) throw new Error('useCampus должен вызываться внутри CampusProvider');
  return context;
}
