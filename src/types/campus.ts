import type { FeatureCollection, Geometry } from 'geojson';

export type EraMode = '2026' | '2050';
export type VisualMode = EraMode | 'winter';
export type AlphaLevelId = 'roof' | 'living' | 'labs' | 'stylobate';

export interface AlphaLevelContent {
  label: string;
  summary: string;
  title: string;
  role: string;
  equipment: readonly string[];
  school: string;
}

export interface AlphaTowerLevel extends AlphaLevelContent {
  id: AlphaLevelId;
  floors: readonly [first: number, last: number];
  elevation: readonly [low: number, high: number];
  futureContent?: AlphaLevelContent;
  future2050: string;
}
export type UniversityId = 'УУНиТ' | 'БГМУ' | 'УГНТУ' | 'БГПУ';
export type LabDirection = 'ai-it' | 'uas' | 'biotech' | 'environment';
export type QuizProfileId = 'architect' | 'uas-engineer' | 'berloga-developer' | 'bioengineer';
export type FutureKind = 'eco-bridge' | 'quantum-dome' | 'eco-terraces' | 'shuttle-loop' | 'roof-port';

/** [долгота, широта] — порядок GeoJSON и MapLibre */
export type Coordinates = [number, number];

export interface TowerInfo {
  id: string;
  name: string;
  floors: number;
  heightUnits: number;
  profile: string;
  universities: UniversityId[];
  schoolPrograms: string[];
  future2050: string;
  coordinates: Coordinates;
}

export interface LabInfo {
  id: string;
  name: string;
  direction: LabDirection;
  specialization: string;
  universities: UniversityId[];
  summary: string;
  schoolOpportunities: string;
  buildingId: string;
}

export interface RouteStop {
  pathIndex?: number;
  buildingId: string;
  title: string;
}

export interface RouteTrack {
  id: string;
  title: string;
  interest: string;
  description: string;
  distanceKm: number;
  durationMin: number;
  recommendedFor: QuizProfileId;
  stops: RouteStop[];
  path: Coordinates[];
}

export interface FutureObject {
  id: string;
  kind: FutureKind;
  title: string;
  description: string;
  coordinates: Coordinates;
}

export interface MartenEasterEgg {
  id: string;
  place: string;
  hint: string;
  fact: string;
  coordinates: Coordinates;
}

export interface QuizProfile {
  id: QuizProfileId;
  title: string;
  description: string;
  homeTowerId: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: Array<{ id: string; text: string; profile: QuizProfileId }>;
}

export interface CampusState {
  era: EraMode;
  foundMartens: string[];
  winterEnabled: boolean;
  selectedObjectId: string | null;
  activeRouteId: string | null;
}

/** Локальный фоллбэк карты (хранится в campusData.ts) */
export type CampusGeoJson = FeatureCollection<
  Geometry,
  { id: string; kind: string; name: string; height?: number; base?: number; floors?: number; restore?: boolean }
>;
