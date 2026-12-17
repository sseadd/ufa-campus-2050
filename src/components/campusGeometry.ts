import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three';
import { TOWERS } from '../data/campusData';

export const ROOF = 0.45;
export const TAU = Math.PI * 2;
export const petals = TOWERS.map((tower, i) => {
  // От доминанты к реке, попеременно по двум сторонам двора.
  const angle = ([0, -34, 34, -69, 69, -109, 109][i] * Math.PI) / 180;
  return { tower, angle, x: 2.6 * Math.sin(angle), z: -2.6 * Math.cos(angle) };
});
export type Petal = (typeof petals)[number];

type Curve = (angle: number) => Vector3;
const point = (x: number, y: number, z: number) => new Vector3(x, y, z);
const stone = new Color('#F1F5F9');
const white = new Color('#FFFFFF');
const wood = new Color('#c0956d');

// Собираем повторяющиеся детали одного материала в один буфер, без Mesh на каждое окно.
class Surface {
  positions: number[] = [];
  colors: number[] = [];

  triangle(a: Vector3, b: Vector3, c: Vector3, color: Color) {
    this.positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    for (let i = 0; i < 3; i++) this.colors.push(color.r, color.g, color.b);
  }

  panel(a: Vector3, b: Vector3, c: Vector3, d: Vector3, color = white) {
    this.triangle(a, b, d, color);
    this.triangle(b, c, d, color);
  }

  strip(lower: Curve, upper: Curve, color = white, segments = 96, start = 0, end = TAU) {
    let a = lower(start),
      b = upper(start);
    for (let i = 1; i <= segments; i++) {
      const t = start + ((end - start) * i) / segments;
      const c = upper(t),
        d = lower(t);
      this.panel(a, b, c, d, color);
      a = d;
      b = c;
    }
  }

  slab(bottom: Curve, top: Curve, center: Vector3, color: Color) {
    this.strip(bottom, top, color);
    this.strip(top, () => center, color);
  }

  geometry() {
    const result = new BufferGeometry();
    result.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    result.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
    result.computeVertexNormals();
    return result;
  }
}

// Смягчённый треугольный в плане лепесток с широкой внешней и узкой дворовой гранью.
function facade(y: number, scale: number, slope = 0): Curve {
  return (t) => {
    const z = Math.sin(t),
      x = Math.cos(t);
    return point(
      scale * 0.46 * x * (1 + 0.24 * z * z - 0.22 * z),
      y - (slope * (1 + z)) / 2,
      scale * 0.57 * z * (1 + 0.16 * x * x),
    );
  };
}

export function buildTower({ floors, heightUnits: h }: Petal['tower']) {
  const shell = new Surface(),
    frame = new Surface(),
    core = new Surface();
  const lights = new Surface(),
    energy = new Surface();
  const pitch = (h - 0.14) / floors;
  const crown = h - 0.14;
  const panes = ['#203c57', '#416c88', '#719db4', '#263c50', '#44687e'].map((s) => new Color(s));
  const line = new Color('#9bb3c3');
  const bays = 32;
  const blue = new Color('#87a9bf');
  for (let i = 0; i < bays; i++) {
    const t = (TAU * i) / bays;
    const tint = blue.clone().multiplyScalar(0.78 + 0.25 * Math.cos(t * 3) + 0.09 * Math.sin(i * 17));
    shell.strip(facade(0, 1), facade(h - 0.03, 1, 0.095), tint, 2, t, t + TAU / bays);
  }
  for (let i = 0; i < floors; i++) {
    const y = pitch * i;
    frame.strip(facade(y, 1.012), facade(y + 0.016, 1.012), i % 5 === 0 ? white : line, bays * 2);
    for (let j = 0; j < bays; j++) {
      const a = (TAU * j) / bays,
        b = (TAU * (j + 1)) / bays;
      const seed = (i * 17 + j * 7 + i * j * 3 + floors) % 41;
      core.strip(facade(y, 0.966), facade(y + pitch, 0.966), panes[seed % panes.length], 1, a, b);
      if (seed < 11)
        lights.strip(
          facade(y + 0.025, 1.004),
          facade(y + pitch - 0.016, 1.004),
          white,
          2,
          a + 0.023,
          b - 0.023,
        );
    }
  }
  for (let j = 0; j < bays; j++) {
    const a = (TAU * j) / bays;
    const main = j % 4 === 0;
    const width = main ? 0.054 : j % 2 === 0 ? 0.022 : 0.008;
    const depth = main ? 1.085 : 1.035;
    const top = facade(h - 0.012, depth, 0.095),
      base = facade(0, depth);
    frame.strip(base, top, j % 2 ? line : white, 2, a - width, a + width);
    for (const t of [a - width, a + width]) {
      frame.panel(base(t), top(t), facade(h - 0.012, 0.99, 0.095)(t), facade(0, 0.99)(t), stone);
    }
    if (main)
      energy.strip(
        facade(0, depth + 0.006),
        facade(h - 0.01, depth + 0.006, 0.095),
        white,
        2,
        a - 0.035,
        a + 0.035,
      );
  }
  frame.strip(facade(0, 1.075), facade(0.052, 1.075));
  frame.strip(facade(crown, 1.05), facade(crown + 0.027, 1.05));
  frame.strip(facade(h - 0.045, 1.085, 0.095), facade(h, 1.085, 0.095));
  frame.strip(facade(h, 1.085, 0.095), facade(h, 0.89, 0.095));
  frame.strip(facade(h - 0.125, 0.89), facade(h, 0.89, 0.095), stone);
  frame.strip(facade(h - 0.124, 0.9), () => point(0, h - 0.124, 0), new Color('#526879'));
  frame.slab(facade(h - 0.124, 0.61), facade(h - 0.067, 0.61), point(0, h - 0.067, 0), stone);
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.065;
    frame.panel(
      point(x, h - 0.066, -0.19),
      point(x, h - 0.066, 0.16),
      point(x + 0.04, h - 0.05, 0.16),
      point(x + 0.04, h - 0.05, -0.19),
      line,
    );
  }
  return {
    shell: shell.geometry(),
    core: core.geometry(),
    frame: frame.geometry(),
    lights: lights.geometry(),
    energy: energy.geometry(),
  };
}

function circle(radius: number, y: number, x = 0, z = 0): Curve {
  return (t) => point(x + radius * Math.cos(t), y, z + radius * Math.sin(t));
}

// Одна кривая задаёт границу трёх этажей, парапеты и маршрут транспорта.
export function perimeter(offset: number, y: number): Curve {
  return (t) => {
    const r = 3.26 + offset + 0.085 * Math.cos(7 * (t + Math.PI / 2)) + 0.075 * Math.sin(3 * t);
    const front = Math.max(0, Math.sin(t));
    return point(r * Math.cos(t), y, r * Math.sin(t) * (1 - 0.36 * front ** 2));
  };
}

function shore(layer: number, y: number): Curve {
  return (t) => {
    const wave = Math.sin(t);
    const r = 3.86 + 0.08 * Math.cos(5 * t) + 0.08 * Math.sin(2 * t);
    return point(
      (r + layer * 0.045) * Math.cos(t),
      y,
      r * wave + Math.max(0, wave) ** 2 * (layer * 0.175 - 1.3),
    );
  };
}

export function buildLandscape() {
  const base = new Surface(),
    lawn = new Surface(),
    water = new Surface(),
    windows = new Surface();
  const glow = new Surface(),
    trees: { x: number; y: number; z: number; size: number; leaf: number }[] = [];
  const meadow = new Color('#b0d58e'),
    grass = new Color('#76af69'),
    pale = new Color('#DCFCE7');
  const pine = new Color('#10B981'),
    pool = new Color('#78c4e1');
  const bank = new Color('#d5dcd8');
  let seed = 125;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function plant(p: Vector3, size: number) {
    trees.push({ ...p, size: size * (0.65 + 0.6 * random()), leaf: Math.floor(random() * 5) });
  }

  // Срез макета, вода и ступени склона с пешеходной набережной.
  base.slab(shore(10, -0.58), shore(10, -0.41), point(0, -0.41, 0), stone);
  base.strip(() => point(0, -0.58, 0), shore(10, -0.58), stone);
  water.strip(shore(10, -0.4), shore(5, -0.4), pool);
  for (let i = 0; i < 110; i++) {
    const a = random() * Math.PI,
      l = 5.2 + random() * 4.55;
    water.strip(shore(l, -0.392), shore(l + 0.103, -0.392), i % 2 ? pale : white, 4, a, a + random() * 0.09);
  }
  for (let i = 5; i >= 0; i--) {
    const y = -i * 0.075;
    base.strip(shore(i, y - 0.076), shore(i, y), bank);
    if (i === 0) lawn.strip(shore(i, y), () => point(0, y, 0), meadow);
    else
      (i === 5 || i === 2 ? base : lawn).strip(
        shore(i, y),
        shore(i - 1, y),
        i === 5 || i === 2 ? stone : grass,
      );
    if (i === 4 || i === 1) {
      for (let j = 0; j < 45; j++) {
        const t = random() * 2.1 + 0.5;
        if (Math.abs(t - Math.PI / 2) > 0.13) plant(shore(i - 0.5, y)(t), 0.15);
      }
    }
  }
  for (let i = 0; i < 21; i++) {
    const y = 0.014 - i * 0.018;
    const l = i * 0.24;
    base.strip(shore(l + 0.24, y), shore(l, y), stone, 10, 1.48, 1.66);
    base.strip(shore(l + 0.24, y - 0.02), shore(l + 0.24, y), bank, 10, 1.48, 1.66);
  }
  for (let i = 0; i < 180; i++) {
    const t = random() * TAU;
    if (Math.abs(t - Math.PI / 2) > 0.16) plant(shore(-random() * 1.75, 0)(t), 0.18 + random() * 0.16);
  }

  // Непрерывная галерея с двумя фасадами вокруг открытого двора.
  for (let i = 0; i < 3; i++) {
    const y = i * 0.15,
      d = (2 - i) * 0.085;
    windows.strip(perimeter(d - 0.08, y), perimeter(d - 0.08, y + 0.13));
    windows.strip(circle(1.28, y), circle(1.28, y + 0.13));
    for (let j = 0; j < 112; j++) {
      const t = (TAU * j) / 112;
      base.strip(perimeter(d - 0.04, y), perimeter(d - 0.04, y + 0.13), white, 1, t, t + 0.007);
      if (random() < 0.45)
        glow.strip(
          perimeter(d - 0.069, y + 0.017),
          perimeter(d - 0.069, y + 0.114),
          white,
          1,
          t + 0.008,
          t + 0.05,
        );
    }
    base.strip(perimeter(d, y + 0.117), perimeter(d, y + 0.15));
    base.strip(perimeter(d, y + 0.15), perimeter(d - 0.18, y + 0.15), stone);
    if (i < 2) lawn.strip(perimeter(d - 0.024, y + 0.152), perimeter(d - 0.105, y + 0.152), meadow);
    base.strip(circle(1.23, y + 0.117), circle(1.23, y + 0.15));
    base.strip(circle(1.41, y + 0.15), circle(1.23, y + 0.15), stone);
    base.strip(perimeter(d, y + 0.117), circle(1.23, y + 0.117), stone);
  }
  lawn.strip(perimeter(-0.075, ROOF + 0.003), circle(1.32, ROOF + 0.003), grass);
  base.strip(perimeter(0, ROOF), perimeter(0, ROOF + 0.039), stone);
  base.strip(perimeter(0, ROOF + 0.039), perimeter(-0.032, ROOF + 0.039));
  base.strip(perimeter(-0.14, 0.458), perimeter(-0.21, 0.458), stone);
  base.strip(circle(1.92, 0.458), circle(1.74, 0.458), stone);
  for (let i = 0; i < 14; i++) {
    const t = ((i + 0.5) * TAU) / 14;
    base.strip(perimeter(-0.16, 0.459), circle(1.3, 0.459), stone, 5, t - 0.034, t + 0.034);
    lawn.strip(circle(1.68, 0.463), circle(1.44, 0.463), i % 3 ? meadow : pine, 12, t + 0.074, t + 0.39);
    for (let j = 0; j < 4; j++) plant(circle(1.54 + random() * 0.13, 0.463)(t + 0.09 + j * 0.087), 0.135);
    for (let j = 0; j < 6; j++) {
      const p = perimeter(-0.25 - random() * 0.37, 0.455)(t + 0.055 + 0.32 * random());
      if (petals.every(({ x, z }) => Math.hypot(x - p.x, z - p.z) > 0.61)) plant(p, 0.145);
    }
  }
  // Амфитеатр с деревянными скамьями и круглой площадкой внизу.
  base.slab(circle(1.3, 0), circle(1.3, 0.038), point(0, 0.038, 0), stone);
  for (let i = 0; i < 9; i++) {
    const y = 0.45 - i * 0.045,
      r = 1.24 - i * 0.082;
    base.strip(circle(r, y), circle(r - 0.082, y), i % 2 ? stone : wood, 68, -3.37, 0.23);
    base.strip(circle(r - 0.082, y - 0.046), circle(r - 0.082, y), stone, 68, -3.37, 0.23);
  }
  base.slab(circle(0.41, 0.039), circle(0.41, 0.064), point(0, 0.064, 0), wood);
  for (let i = 0; i < 35; i++) plant(circle(0.97 + random() * 0.18, 0.04)(0.33 + random() * 2.45), 0.25);
  return {
    base: base.geometry(),
    lawn: lawn.geometry(),
    water: water.geometry(),
    windows: windows.geometry(),
    glow: glow.geometry(),
    trees,
  };
}
