import type { FeatureCollection, Geometry } from 'geojson';

export type EraMode = '2026' | '2050';
export type VisualMode = EraMode | 'winter';
export type LevelId = 'roof' | 'living' | 'labs' | 'stylobate';

export interface LevelContent {
  label: string;
  summary: string;
  title: string;
  role: string;
  equipment: readonly string[];
  school: string;
}

export interface TowerLevel extends LevelContent {
  id: LevelId;
  floors: readonly [first: number, last: number];
  elevation: readonly [low: number, high: number];
  futureContent?: LevelContent;
  future2050: string;
}
export type UniversityId = 'УУНиТ' | 'БГМУ' | 'УГНТУ' | 'БГПУ им. М. Акмуллы' | 'БГАУ';
export type TowerId = 'tower-tsiolkovsky' | 'tower-mendeleev' | 'tower-vernadsky' | 'tower-avicenna'
  | 'tower-shen-ko' | 'tower-pythagoras' | 'tower-aristotle';
export type CenterId = 'iq-park' | 'genome-center';
export type LabStatus = 'active' | 'project';
export type QuizProfileId = 'architect' | 'uas-engineer' | 'berloga-developer' | 'bioengineer';
export type ResidentProfileId =
  | 'games'
  | 'uas'
  | 'bio'
  | 'materials'
  | 'ai'
  | 'photonics'
  | 'architect';
export type QuizHorizon = 'now' | 'future';
export type QuizScoreMap = Partial<Record<ResidentProfileId, number>>;
export type FutureKind = 'eco-bridge' | 'quantum-dome' | 'eco-terraces' | 'shuttle-loop' | 'roof-port';

/** [долгота, широта] — порядок GeoJSON и MapLibre */
export type Coordinates = [number, number];

export interface BuildingInfo {
  id: TowerId | CenterId;
  name: string;
  floors: number;
  profile: string;
  universities: UniversityId[];
  schoolPrograms: string[];
  future2050: string;
  coordinates: Coordinates;
}

export interface TowerInfo extends BuildingInfo {
  id: TowerId;
  floors: 11 | 18 | 26 | 29;
  heightUnits: number;
  bearing: number;
}

export interface LabEraInfo {
  /** Короткая метка места: действующая площадка в 2026 или форма к 2050. */
  place: string;
  /** Ровно два предложения о том, что здесь происходит. */
  summary: string;
  /** Одна короткая строка для школьников 5–8 классов. */
  school: string;
}

export interface LabInfo {
  id: string;
  name: string;
  /** active — подтверждённая площадка в 2026; project — концепция башни. */
  status: LabStatus;
  /** Действующий корпус для кнопки «Показать на 3D-карте». */
  buildingId?: CenterId;
  /** Проектируемая башня для проектных направлений. */
  towerId?: TowerId;
  now: LabEraInfo;
  future: LabEraInfo;
}

export interface RouteStop {
  pathIndex: number;
  buildingId: TowerId | CenterId | 'geo-stylobate' | 'geo-slope' | 'future-quantum-dome' | 'future-eco-bridge';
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
  homeTowerId: TowerId;
}

/** Расширенный профиль для квиза этапа 9: семь научных треков и семь башен. */
export interface ResidentQuizProfile {
  id: ResidentProfileId;
  title: string;
  track: string;
  description: string;
  homeTowerId: TowerId;
  activeSiteId: CenterId;
  activeVenue: string;
  activeDetails: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: Array<{
    id: string;
    text: string;
    scores?: QuizScoreMap;
    horizon?: QuizHorizon;
  }>;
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
