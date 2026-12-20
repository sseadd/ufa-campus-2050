import type { Coordinates } from '../types/campus';

// Длина линии на сфере. Перепады рельефа, остановки и доступность проходов не учитываются.
export function walkingEstimate(path: Coordinates[]) {
  const rad = Math.PI / 180;
  const km = path.reduce((total, [lon, lat], i) => {
    if (!i) return total;
    const [x, y] = path[i - 1];
    const a = Math.sin((lat - y) * rad / 2) ** 2
      + Math.cos(y * rad) * Math.cos(lat * rad) * Math.sin((lon - x) * rad / 2) ** 2;
    return total + 2 * 6371.0088 * Math.asin(Math.sqrt(a));
  }, 0);
  return { distanceKm: Number(km.toFixed(2)), durationMin: Math.round(km * 60 / 4) };
}

// Локальная плоскость квартала: размеры в метрах, азимут от севера по часовой стрелке.
export function offset([lon, lat]: Coordinates, x: number, y: number, bearing = 0): Coordinates {
  const a = bearing * Math.PI / 180;
  return [lon + (x * Math.cos(a) + y * Math.sin(a)) / (111320 * Math.cos(lat * Math.PI / 180)),
    lat + (y * Math.cos(a) - x * Math.sin(a)) / 111320];
}

export function arc(center: Coordinates, radius: number, from: number, to: number) {
  return Array.from({ length: 49 }, (_, i) => offset(center, 0, radius, from + (to - from) * i / 48));
}

export function oval(center: Coordinates, x: number, y: number, count = 36) {
  const points = Array.from({ length: count }, (_, i) => {
    const angle = 2 * Math.PI * i / count;
    return offset(center, x * Math.cos(angle), y * Math.sin(angle));
  });
  return [...points, points[0]];
}

export function rectangle(center: Coordinates, width: number, depth: number, bearing: number) {
  return [[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([x, y]) => offset(center, width*x/2, depth*y/2, bearing));
}

export function petal(center: Coordinates, bearing: number) {
  const point = (x: number, y: number) => offset(center,x,y,bearing);
  const nose = Array.from({ length: 13 }, (_, i) => point(12*Math.cos(i*Math.PI/12), 8+12*Math.sin(i*Math.PI/12)));
  return [point(-10,-19), point(10,-19), ...nose, point(-10,-19)];
}
