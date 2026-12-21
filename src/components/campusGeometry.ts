import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three';
import { TOWERS } from '../data/campusData';

export const ROOF = 0.45;
export const TAU = Math.PI * 2;
export const HALF = 0.36;
export const END = 0.64;
const RADIUS = 3.33;
const COURT = 1.84;
const point = (x: number, y: number, z: number) => new Vector3(x, y, z);
const stone = new Color('#eff1f0');
const silver = new Color('#d4dce1');
const graphite = new Color('#354554');
const white = new Color('#ffffff');
const brass = new Color('#c6995c');
const reveal = new Color('#775333');

export const petals = TOWERS.map((tower, i) => {
  const angle = tower.bearing * Math.PI / 180;
  const yaw = -angle + (i > 4 ? Math.sign(angle) * 0.45 : 0.09);
  const rise = Math.min(0.83, tower.heightUnits * 0.27);
  // Единая плоскость для кровли, обвязки, переплётов и опор дрон-порта.
  const roofAt = (z: number) => tower.heightUnits - rise * (z + END) / (2 * END);
  return { tower, angle, yaw, roofAt, x: 2.6 * Math.sin(angle), z: -2.6 * Math.cos(angle) };
});
export type Petal = (typeof petals)[number];

// Индексированные панели: четыре вершины на две грани, общие буферы по материалам.
class Surface {
  private positions: number[] = [];
  private colors: number[] = [];
  private indices: number[] = [];
  private offset = new Vector3();
  private sin = 0;
  private cos = 1;

  place({ x, z, yaw }: Petal) {
    this.offset.set(x, ROOF, z);
    this.sin = Math.sin(yaw);
    this.cos = Math.cos(yaw);
  }

  private vertex({ x, y, z }: Vector3, color: Color) {
    this.positions.push(this.offset.x + x * this.cos + z * this.sin, this.offset.y + y,
      this.offset.z - x * this.sin + z * this.cos);
    this.colors.push(color.r, color.g, color.b);
  }

  panel(a: Vector3, b: Vector3, c: Vector3, d: Vector3, color = white) {
    const i = this.positions.length / 3;
    this.vertex(a, color);
    this.vertex(b, color);
    this.vertex(c, color);
    this.vertex(d, color);
    this.indices.push(i, i + 1, i + 3, i + 1, i + 2, i + 3);
  }

  fan(center: Vector3, a: Vector3, b: Vector3, color: Color) {
    const i = this.positions.length / 3;
    this.vertex(center, color);
    this.vertex(a, color);
    this.vertex(b, color);
    this.indices.push(i, i + 1, i + 2);
  }

  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

// Контур D-образного лепестка: торец во двор, два длинных бока и полукруглый нос.
const outline: Vector3[] = [];
for (let i = 0; i < 8; i++) outline.push(point(HALF - i * HALF / 4, 0, END));
for (let i = 0; i < 10; i++) outline.push(point(-HALF, 0, END - i * (2 * END - HALF) / 10));
for (let i = 0; i < 16; i++) {
  const a = Math.PI * i / 16;
  outline.push(point(-HALF * Math.cos(a), 0, HALF - END - HALF * Math.sin(a)));
}
for (let i = 0; i < 10; i++) outline.push(point(HALF, 0, HALF - END + i * (2 * END - HALF) / 10));

// У капсул выступающий металлический кант, тёмный откос и открытая стеклянная середина.
function addCells(frame: Surface, petal: Petal, rounded: boolean) {
  const map = (u: number, y: number, depth: number) => rounded
    ? point((HALF + depth) * Math.sin(u / HALF), y, HALF - END - (HALF + depth) * Math.cos(u / HALF))
    : point(u, y, END + depth);
  const columns = rounded ? 6 : 5;
  const step = rounded ? 0.165 : 0.14;
  const rows = Math.max(2, Math.round(petal.tower.floors / 5));
  for (let col = 0; col < columns; col++) {
    const x = (col - (columns - 1) / 2) * step;
    const top = petal.roofAt(map(Math.abs(x) + step / 2, 0, 0).z) - 0.055;
    let low = 0.09;
    for (let row = 1; row <= rows; row++) {
      const shift = row === rows ? 0 : 0.28 * Math.sin(col * 2.8 + row * 1.6);
      const high = 0.09 + (top - 0.09) * (row + shift) / rows;
      const radius = Math.min(step * 0.485, (high - low - 0.01) / 2);
      function rim(i: number, inset: number, depth: number) {
        const upper = i < 7;
        const a = Math.PI * ((i % 7) / 6 + (upper ? 0 : 1));
        const y = upper ? high - radius - 0.004 : low + radius + 0.004;
        return map(x + (radius - inset) * Math.cos(a), y + (radius - inset) * Math.sin(a), depth);
      }
      for (let i = 0; i < 14; i++) {
        const j = (i + 1) % 14;
        const a = rim(i, 0, 0.028), b = rim(j, 0, 0.028);
        const c = rim(j, 0.018, 0.028), d = rim(i, 0.018, 0.028);
        frame.panel(a, b, c, d, i % 7 === 6 ? silver : white);
        frame.panel(d, c, rim(j, 0.018, 0), rim(i, 0.018, 0), graphite);
        frame.panel(b, a, rim(i, 0, 0), rim(j, 0, 0), silver);
      }
      low = high;
    }
  }
}

type RoofMap = (v: Vector3) => Vector3;
const identityRoof: RoofMap = v => v;

// Одна плоскость ската, раскладка стекла и обвязка для макета и разреза.
function addRoof(shell: Surface, frame: Surface, roofAt: Petal['roofAt'], map: RoofMap = identityRoof) {
  const onRoof = (v: Vector3, dy = 0) => map(point(v.x, roofAt(v.z) + dy, v.z));
  const center = onRoof(point(0, 0, 0), -0.012);
  const roofGlass = new Color('#718b9f');
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i+1)%outline.length];
    shell.fan(center, onRoof(b, -0.012), onRoof(a, -0.012), roofGlass);
    frame.panel(onRoof(a, -0.025), onRoof(a), onRoof(b), onRoof(b, -0.025), silver);
    frame.panel(onRoof(a), onRoof(a.clone().multiplyScalar(0.94)), onRoof(b.clone().multiplyScalar(0.94)), onRoof(b), graphite);
  }
  for (let j = 1; j < 14; j++) {
    const z = -END + 2 * END * j / 14;
    const w = Math.sqrt(HALF ** 2 - Math.max(0, HALF - END - z) ** 2);
    frame.panel(map(point(-w, roofAt(z) - 0.009, z)), map(point(w, roofAt(z) - 0.009, z)),
      map(point(w, roofAt(z + 0.008) - 0.009, z + 0.008)), map(point(-w, roofAt(z + 0.008) - 0.009, z + 0.008)), silver);
  }
}

// В разрезе крыша занимает план 29-го этажа (42×19 м), поэтому масштабы
// по осям разные: ширина и глубина подогнаны под контур башни, а высота
// повторяет уклон макета, чтобы крыша не вырастала в половину здания.
export function buildInspectorRoof() {
  const shell = new Surface(), frame = new Surface(), sides = new Surface();
  const { roofAt } = petals[0];
  const sx = 21 / HALF;
  const sz = 19 / (2 * END);
  const front = 3.6;
  const frontY = roofAt(END);
  const map: RoofMap = v => point(v.x * sx, (v.y - frontY) * sz, front - (END - v.z) * sz);
  addRoof(shell, frame, roofAt, map);
  const rim = outline.map(({x,z}) => map(point(x,roofAt(z)+0.004,z)));
  // Нижняя кромка примыкает к полуэллипсу остекления 29-го этажа.
  const foot = outline.map(({x,z}) => {
    const angle = (END-z)/(2*END)*Math.PI/2;
    return map(point(x*Math.cos(angle),frontY-0.025,END-0.43*Math.sin(angle)));
  });
  const cladding = new Color('#567284');
  for (let i=8;i<rim.length;i++) {
    const j = (i+1)%rim.length;
    sides.panel(foot[i],rim[i],rim[j],foot[j],cladding);
  }
  return {
    shell:shell.geometry(), frame:frame.geometry(), sides:sides.geometry(), rim:[...rim,rim[0]],
    rise:(roofAt(-END)-frontY)*sz, depth:2*END*sz, front,
  };
}

export function buildTowers() {
  const frame = new Surface(), core = new Surface(), lights = new Surface(), energy = new Surface();
  const tint = new Color('#a7c0d0'), shadow = new Color('#425763');
  const panes = ['#435767', '#5a7380', '#84939b', '#566977', '#b3ab95'].map(s => new Color(s));
  const shells = petals.map(petal => {
    const { tower, roofAt } = petal;
    const shell = new Surface();
    for (const part of [frame, core, lights, energy, shell]) part.place(petal);
    const pitch = (tower.heightUnits - 0.08) / tower.floors;
    const onRoof = (v: Vector3, dy = 0) => point(v.x, roofAt(v.z) + dy, v.z);
    addRoof(shell,frame,roofAt);
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i], b = outline[(i + 1) % outline.length];
      const edge = b.clone().sub(a);
      const outward = point(edge.z, 0, -edge.x).normalize();
      const p = (u: number, y: number, depth = 0) => point(
        a.x + edge.x * u + outward.x * depth, y, a.z + edge.z * u + outward.z * depth,
      );
      const topA = roofAt(a.z), topB = roofAt(b.z);
      const end = i < 8 || (i >= 18 && i < 34);
      const bayColor = tint.clone().multiplyScalar(0.92 + 0.12 * Math.cos(i * 5.3));
      shell.panel(p(0, 0.065), onRoof(a, -0.024), onRoof(b, -0.024), p(1, 0.065), bayColor);
      frame.panel(p(0, 0, -0.025), p(0, 0.067), p(1, 0.067), p(1, 0, -0.025), shadow);
      frame.panel(p(0, 0.06), p(0, 0.076), p(1, 0.076), p(1, 0.06), brass);
      const main = [0, 8, 13, 18, 26, 34, 39].includes(i);
      const width = main ? 0.19 : 0.066;
      const trim = main ? 0.011 : 0.004;
      frame.panel(p(0, 0.066, trim), p(0, topA - 0.018, trim),
        p(width, topA + (topB - topA) * width - 0.018, trim), p(width, 0.066, trim), main ? white : graphite);
      if (main) {
        energy.panel(p(-0.05, 0.07, 0.034), p(-0.05, topA - 0.023, 0.034),
          p(0.22, topA - 0.023, 0.034), p(0.22, 0.07, 0.034));
      }
      core.panel(p(0, 0.07, -0.014), p(0, topA - 0.02, -0.014),
        p(1, topB - 0.02, -0.014), p(1, 0.07, -0.014), panes[(i * 7) % panes.length]);
      for (let floor = 0; floor < tower.floors; floor++) {
        const y = 0.078 + pitch * floor;
        if (y > Math.min(topA, topB) - 0.032) break;
        if (!end || floor % 3 === 0) {
          frame.panel(p(0, y, 0.002), p(0, y + 0.005, 0.002), p(1, y + 0.005, 0.002), p(1, y, 0.002), shadow);
        }
        if ((floor * 13 + i * 7 + floor * i) % 37 < 8 && y + pitch < Math.min(topA, topB) - 0.03) {
          lights.panel(p(0.11, y + 0.02, 0.003), p(0.11, y + pitch - 0.01, 0.003),
            p(0.89, y + pitch - 0.01, 0.003), p(0.89, y + 0.02, 0.003));
        }
      }
    }
    addCells(frame, petal, false);
    addCells(frame, petal, true);
    return shell.geometry();
  });
  return { shells, frame: frame.geometry(), core: core.geometry(), lights: lights.geometry(), energy: energy.geometry() };
}

function circle(r: number, y: number, t: number) {
  return point(r * Math.cos(t), y, r * Math.sin(t));
}

function band(surface: Surface, outer: number, y: number, inner: number, top: number, color: Color,
  start = 0, end = TAU, segments = 128) {
  for (let i = 0; i < segments; i++) {
    const a = start + (end - start) * i / segments, b = start + (end - start) * (i + 1) / segments;
    if (inner === 0) surface.fan(point(0, top, 0), circle(outer, y, b), circle(outer, y, a), color);
    else surface.panel(circle(outer, y, a), circle(inner, top, a), circle(inner, top, b), circle(outer, y, b), color);
  }
}

// Сквозной свод: обе стены, софит и нижние кромки ламелей сходятся по одной дуге.
const gate = (t: number) => Math.max(0, 1 - ((t - Math.PI / 2) / 0.445) ** 2) ** 0.65 * 0.365;

export function perimeter(offset: number, y: number) {
  return (t: number) => circle(RADIUS + offset, y + gate(t) * 0.73, t);
}

function buildRing(base: Surface, fins: Surface, windows: Surface, glow: Surface) {
  const count = 208;
  const soffit = new Color('#aa9580');
  const deck = new Color('#c2b7a7');
  band(base, RADIUS + 0.025, ROOF, COURT - 0.025, ROOF, deck);
  for (const r of [RADIUS, COURT]) {
    const side = r === RADIUS ? 1 : -1;
    const tip = r + 0.044 * side;
    band(fins, tip, ROOF - 0.018, tip, ROOF + 0.015, brass);
    band(base, tip, ROOF + 0.015, tip - side * 0.065, ROOF + 0.015, stone);
    for (let i = 0; i < count; i++) {
      const a = i * TAU / count, b = (i + 1) * TAU / count, c = a + 0.006;
      const low = gate(a), high = gate(b);
      windows.panel(circle(r, low, a), circle(r, ROOF, a), circle(r, ROOF, b), circle(r, high, b), graphite);
      fins.panel(circle(r, low, a), circle(r, ROOF, a), circle(tip, ROOF, a), circle(tip, low, a), reveal);
      fins.panel(circle(tip, low, a), circle(tip, ROOF, a), circle(tip, ROOF, c), circle(tip, gate(c), c), brass);
      fins.panel(circle(tip, gate(c), c), circle(tip, ROOF, c), circle(r, ROOF, c), circle(r, gate(c), c), brass);
      if (r === RADIUS) {
        base.panel(circle(COURT, low, a), circle(RADIUS, low, a), circle(RADIUS, high, b), circle(COURT, high, b), soffit);
        fins.panel(circle(tip, low, a), circle(tip, low + 0.014, a), circle(tip, high + 0.014, b), circle(tip, high, b), brass);
      }
      for (let floor = 0; floor < 3; floor++) {
        const y = floor * ROOF / 3;
        if (y < Math.max(low, high)) continue;
        band(fins, r + 0.003 * side, y, r + 0.003 * side, y + 0.009, graphite, a, b, 1);
        if ((i * 7 + floor * 5) % 13 < 5) {
          band(glow, r + 0.005 * side, y + 0.02, r + 0.005 * side, y + 0.13, white, c, b, 1);
        }
      }
    }
  }
}

function entrance(base: Surface) {
  const concrete = new Color('#d3d2cb');
  for (const side of [-1, 1]) {
    // Два расходящихся пандуса и подпорные стенки по краям центрального марша.
    const ramp = (u: number, t: number, y = -0.225 * t) =>
      point(side * (0.62 + 0.56 * u + t * 0.28), y, 3.27 + 0.91 * t - u * (0.16 + 0.05 * t));
    base.panel(ramp(0, 0), ramp(1, 0), ramp(1, 1), ramp(0, 1), stone);
    for (const u of [0, 1]) {
      base.panel(ramp(u, 0), ramp(u, 1), ramp(u, 1, -0.23), ramp(u, 0, -0.23), concrete);
    }
    base.fan(ramp(0, 0), ramp(0, 1), point(side * 0.62, -0.225, 4.18), concrete);
  }
  for (let i = 0; i < 15; i++) {
    const y = -i * 0.015, z = 3.27 + i * 0.061;
    base.panel(point(-0.62, y, z), point(0.62, y, z), point(0.62, y, z + 0.061), point(-0.62, y, z + 0.061), stone);
    base.panel(point(-0.62, y, z + 0.061), point(0.62, y, z + 0.061), point(0.62, y - 0.015, z + 0.061), point(-0.62, y - 0.015, z + 0.061), concrete);
  }
}

export function buildLandscape() {
  const base = new Surface(), lawn = new Surface(), fins = new Surface();
  const windows = new Surface(), glow = new Surface();
  const trees: { x: number; y: number; z: number; size: number; leaf: number }[] = [];
  const meadow = new Color('#a5c584'), grass = new Color('#799f67');
  let seed = 125;
  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }
  function plant(p: Vector3, size: number) {
    trees.push({ ...p, size: size * (0.68 + 0.6 * random()), leaf: Math.floor(random() * 5) });
  }

  band(base, 4.28, -0.39, 4.28, -0.225, silver);
  band(base, 4.28, -0.225, 0, -0.225, stone);
  band(base, 0, -0.39, 4.28, -0.39, stone);
  band(base, RADIUS, -0.225, RADIUS, -0.002, silver);
  band(base, RADIUS, -0.002, 0, -0.002, stone);
  band(lawn, 4.12, -0.218, 3.82, -0.16, meadow, 2.04, TAU + 1.1);
  band(base, 3.82, -0.16, 3.67, -0.13, stone, 2.04, TAU + 1.1);
  band(lawn, 3.67, -0.13, RADIUS, 0, grass, 2.04, TAU + 1.1);
  for (let i = 0; i < 145; i++) {
    const t = 2.07 + random() * (TAU - 1);
    const r = i % 3 ? 3.84 + random() * 0.24 : 3.5 + random() * 0.14;
    plant(circle(r, r > 3.8 ? -0.195 : -0.1, t), 0.22 + random() * 0.24);
  }
  buildRing(base, fins, windows, glow);
  entrance(base);
  // Двор-парк: радиальные аллеи оставляют свободную ось от арки до амфитеатра.
  band(lawn, 1.04, 0.008, 0, 0.008, meadow);
  for (let i = 0; i < 8; i++) {
    const start = i * TAU / 8 + 0.067, end = (i + 1) * TAU / 8 - 0.067;
    band(lawn, 1.77, 0.007, 1.19, 0.007, i % 2 ? meadow : grass, start, end, 18);
    for (let j = 0; j < 9; j++) {
      const p = circle(1.25 + random() * 0.45, 0.007, start + random() * (end - start));
      if (p.z < 0 || Math.abs(p.x) > 0.33) plant(p, 0.29 + random() * 0.36);
    }
    band(lawn, 1.995, ROOF + 0.005, 1.89, ROOF + 0.005, grass, start, end, 18);
  }
  for (let i = 0; i < 5; i++) {
    const r = 0.96 - i * 0.087, y = 0.015 + (5 - i) * 0.034;
    band(base, r, y, r - 0.087, y, i % 2 ? stone : brass, Math.PI, TAU, 40);
    band(base, r - 0.087, y - 0.035, r - 0.087, y, stone, Math.PI, TAU, 40);
  }
  band(base, 0.48, 0.013, 0, 0.013, stone);
  return { base: base.geometry(), lawn: lawn.geometry(), fins: fins.geometry(),
    windows: windows.geometry(), glow: glow.geometry(), trees };
}
