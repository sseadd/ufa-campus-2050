export const KURAI_CENTER = { x: 20, y: 19 } as const;

export interface KuraiRay {
  index: number;
  offset: number;
  x: number;
  y: number;
}

const RAY_COUNT = 7;
const RAY_LENGTH = 12.5;
const SPREAD_DEG = 25;

export const KURAI_RAYS: ReadonlyArray<KuraiRay> = Array.from(
  { length: RAY_COUNT },
  (_, index) => {
    const offset = index - (RAY_COUNT - 1) / 2;
    const angle = (-90 + offset * SPREAD_DEG) * (Math.PI / 180);
    return {
      index,
      offset,
      x: KURAI_CENTER.x + Math.cos(angle) * RAY_LENGTH,
      y: KURAI_CENTER.y + Math.sin(angle) * RAY_LENGTH,
    };
  },
);

export const KURAI_LEAF_PATHS = [
  'M20 45C19 41 13 40 8.5 31.5C14.5 33 18.5 36 20 41',
  'M20 45C21 40 27 38.5 32 29.5C25.5 31 21.5 34.5 20 40',
] as const;

export const KURAI_STEM_PATH = 'M20 46V19.5';
