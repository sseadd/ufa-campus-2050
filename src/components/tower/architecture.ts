import { Color, Matrix4, Object3D, Vector3 } from 'three';
import { MAIN_HEIGHT, TOWER_LEVELS as levels } from '../../data/campusData';
import type { LevelId, TowerLevel } from '../../types/campus';

// Одна единица разреза — метр. Крыша завершает 29-й этаж.
export function bounds(level: TowerLevel) {
  const [bottom, ceiling] = level.elevation;
  const top = level.id === 'roof' ? ceiling + 7 : ceiling;
  const center = (bottom + top) / 2;
  return { bottom, top, center, halfWidth: level.id === 'stylobate' ? 29 : 21 };
}

export type Part = { matrix: Matrix4; color: Color };
type Point = [number, number, number];
const white = '#ffffff', slab = '#f1f5f9', steel = '#526984', ink = '#243953';
const oak = '#d6975d', birch = '#f8cc8c', teal = '#158a98', mint = '#5ed6bb', blue = '#2563aa';
const glass = '#e0f2fe', green = '#42946a', lamp = '#ffdb8d';

// Матрицы и цвета разбиты по типам поверхности. На весь ярус достаточно
// одного instancedMesh для каждой группы, независимо от числа этажей.
class Parts {
  boxes: Part[] = [];
  windows: Part[] = [];
  cylinders: Part[] = [];
  foliage: Part[] = [];
  lights: Part[] = [];
  leds: Part[] = [];
  plates: Part[] = [];
  trim: Part[] = [];
  #transform = new Object3D();

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string,
    batch = this.boxes, ry = 0, rx = 0, rz = 0) {
    const t = this.#transform;
    t.position.set(x, y, z);
    t.scale.set(w, h, d);
    t.rotation.set(rx, ry, rz);
    t.updateMatrix();
    batch.push({ matrix: t.matrix.clone(), color: new Color(color) });
  }

  rod(a: Point, b: Point, thickness: number, color: string) {
    const start = new Vector3(...a), end = new Vector3(...b);
    const t = this.#transform;
    t.position.lerpVectors(start, end, 0.5);
    t.scale.set(thickness, thickness, start.distanceTo(end));
    t.lookAt(end);
    t.updateMatrix();
    this.boxes.push({ matrix: t.matrix.clone(), color: new Color(color) });
  }
}

function plant(p: Parts, x: number, y: number, z: number, h = 1.9) {
  p.box(x, y + 0.17*h, z, h*0.39, h*0.34, h*0.39, slab, p.cylinders);
  p.box(x, y + 0.48*h, z, 0.1, h*0.48, 0.1, oak);
  for (const dir of [-1, 0, 1]) {
    p.box(x + dir*h*0.14, y + (dir ? 0.61 : 0.75)*h, z, h*0.26, h*0.59, h*0.31,
      dir === 1 ? '#78af59' : green, p.foliage, 0, 0, -dir*0.42);
  }
}

function desk(p: Parts, x: number, y: number, z: number, w: number, screens: number) {
  p.box(x, y + 0.91, z, w, 0.18, 1.44, screens ? white : birch);
  for (const dir of [-1, 1]) p.box(x + dir*(w/2 - 0.3), y + 0.41, z, 0.22, 0.82, 1.2, steel);
  for (let i = 0; i < (screens || 2); i++) {
    const a = x + (i - ((screens || 2)-1)/2) * w/(screens || 2);
    if (screens) {
      p.box(a, y + 1.25, z, 0.15, 0.54, 0.18, steel);
      p.box(a, y + 1.62, z, 1.36, 0.83, 0.18, ink);
      p.box(a, y + 1.62, z + 0.1, 1.14, 0.61, 0.04, i%2 ? teal : blue);
      p.box(a - 0.17, y + 1.73, z + 0.13, 0.6, 0.08, 0.02, mint, p.lights);
    } else p.box(a, y + 1.06, z, 0.79, 0.12, 0.52, white);
    p.box(a + 0.22, y + 0.33, z + 1.05, 0.14, 0.66, 0.15, ink);
    p.box(a + 0.22, y + 0.6, z + 1.05, 0.88, 0.18, 0.87, teal);
    p.box(a + 0.22, y + 0.95, z + 1.44, 0.89, 0.76, 0.17, teal);
  }
}

function reader(p: Parts, x: number, y: number, z: number, coat: string) {
  for (const s of [-1, 1]) p.box(x + s*0.13, y + 0.4, z, 0.16, 0.8, 0.24, ink);
  p.box(x, y + 1.11, z, 0.62, 0.82, 0.43, coat, p.cylinders);
  p.box(x, y + 1.64, z, 0.42, 0.48, 0.45, '#cf9167', p.foliage);
  p.box(x, y + 1.79, z - 0.03, 0.45, 0.27, 0.47, ink, p.foliage);
}

function drone(p: Parts, x: number, y: number, z: number, size: number) {
  p.box(x, y, z, 1.45*size, 0.53*size, size, white);
  p.box(x, y - 0.24*size, z + 0.45*size, 0.47*size, 0.47*size, 0.38*size, ink, p.foliage);
  for (const i of [-1, 1]) {
    p.box(x + i*0.52*size, y - 0.43*size, z, 0.13*size, 0.65*size, 0.18*size, ink);
    p.box(x + i*0.52*size, y - 0.74*size, z, 0.14*size, 0.13*size, 1.35*size, ink);
    for (const j of [-1, 1]) {
      const u = x + 1.29*size*i, v = z + size*j;
      p.rod([x, y, z], [u, y + 0.16*size, v], 0.17*size, steel);
      p.box(u, y + 0.24*size, v, 0.36*size, 0.34*size, 0.36*size, j > 0 ? '#f67626' : teal, p.cylinders);
      p.box(u, y + 0.45*size, v, 1.65*size, 0.09*size, 0.18*size, ink, p.boxes, i*j*0.48);
    }
  }
}

function lounge(p: Parts, x: number, y: number, z: number, color: string) {
  p.box(x,y+0.62,z,5.3,1.24,2.35,color);
  p.box(x,y+1.5,z-0.91,5.3,1.48,0.6,color);
  for (const s of [-1,1]) {
    p.box(x+s*2.4,y+1.03,z,0.5,1.7,2.4,color);
    p.box(x+s,y+1.49,z-0.35,1.1,0.99,0.45,birch,p.boxes,0,0,s*0.13);
  }
}

function garden(p: Parts, side: number, y: number) {
  p.box(11.5*side,y+0.3,-1,18,0.6,10,'#709d6e');
  for (const [x,h,z] of [[14,11,-2.3],[18,6.5,0],[5,5,-1]]) {
    p.box(x*side,y+h*0.29,z,0.44,h*0.58,0.44,'#8d5d43',p.cylinders);
    for (const s of [-1,0,1]) {
      p.rod([x*side,y+h*0.3,z],[x*side+s*h*0.2,y+h*0.62,z],0.26,'#8d5d43');
      p.box(x*side+s*h*0.18,y+h*(s ? 0.61 : 0.77),z+s*0.76,h*0.44,h*0.48,h*0.44,
        s===0 ? '#82b84f' : s>0 ? '#369665' : '#267358',p.foliage);
    }
  }
  lounge(p,8*side,y+0.6,1.5,'#c3683b');
  p.box(13*side,y+1.36,2,2.65,0.27,2.65,birch,p.cylinders);
  p.box(13*side,y+0.94,2,0.37,0.83,0.37,steel);
  for (let k=0;k<6;k++) p.box((16+k*0.76)*side,y+1.16,3,1.55,1.6+k%2,1.63,k%2 ? '#84ab50' : green,p.foliage);
}

function duplex(p: Parts, s: number, y: number, flipped: boolean) {
  const floor = flipped ? 7.4 : 15.5, deskX = flipped ? 15.4 : 7.4;
  p.box(11.5*s,y+5.42,-5,18.3,10.6,0.45,flipped ? '#d4a16c' : '#ebcfab');
  p.box(deskX*s,y+5.2,-4.69,7.4,9.15,0.22,'#9ecedd');
  for (const x of [-2,0,2]) p.box((deskX+x)*s,y+5.2,-4.5,0.15,9.15,0.2,white);
  p.box(floor*s,y+5.38,0,10,0.52,7.6,slab,p.plates);
  p.box(floor*s,y+5.14,3.3,9.5,0.16,0.25,lamp,p.lights);
  p.box(floor*s,y+6.07,1.4,6.3,0.88,3,oak);
  p.box(floor*s,y+6.75,1.4,6.25,0.57,3,white);
  p.box((floor+0.98)*s,y+7.08,1.4,4.2,0.36,3.04,flipped ? teal : '#d36746');
  p.box((floor-2)*s,y+7.14,1.4,1.53,0.41,2.56,white);
  p.box(floor*s,y+7,3.56,9.8,2.82,0.1,glass,p.windows);
  p.box(floor*s,y+8.42,3.55,9.8,0.15,0.21,steel);
  for (let k=0;k<10;k++) p.box((deskX+(flipped ? 1 : -1)*(1.98-k*0.48))*s,y+0.55*(k+1),-1.86,0.57,0.26,2.42,oak);
  desk(p,deskX*s,y+0.28,1.2,6.2,flipped ? 2 : 0);
  lounge(p,floor*s,y+0.28,1.38,flipped ? '#537b9d' : teal);
  plant(p,(floor+3.7)*s,y+0.28,1,3.48);
  p.box(floor*s,y+10.31,-0.18,8.56,0.24,1.3,lamp,p.lights);
  for (const offset of [-1.9,0,1.9]) {
    p.box((deskX+offset)*s,y+9.2,2,0.08,3,0.08,steel);
    p.box((deskX+offset)*s,y+7.55,2,1.4,1.03,1.4,lamp,p.foliage);
  }
}

function living(p: Parts, bottom: number) {
  // Глубина антресоли чередуется. Два больших проёма оставлены под деревья.
  for (const s of [-1,1]) {
    const spans = s < 0 ? [0,11,24,35,46] : [0,11,22,33,46];
    spans.forEach((base,i) => {
      const y = bottom+base;
      if (i) p.box(11.5*s,y,-1,18.7,0.56,10,slab,p.plates);
      if ((s<0 && i===1) || (s>0 && i===3)) garden(p,s,y+0.26);
      else duplex(p,s,y,(i%2===0)===(s>0));
    });
  }
}

function lab(p: Parts, y: number) {
  // Слева — полётный объём на два пролёта, над ним галерея операторов.
  p.box(-13,y+15.8,-5.2,13.4,31.6,0.38,'#90b4cc');
  for (const z of [-4.4,3]) {
    for (const x of [-19.6,-6.5]) p.box(x,y+11,z,0.42,21.9,0.4,steel);
    for (const h of [0.7,21.8]) p.box(-13,y+h,z,13.5,0.5,0.42,ink);
    for (let k=1;k<10;k++) p.box(-19.6+k*1.31,y+11.2,z,0.046,21,0.046,steel);
    for (let k=1;k<16;k++) p.box(-13,y+0.7+k*1.32,z,13,0.047,0.047,steel);
  }
  p.box(-13,y+0.5,-0.5,11,0.7,8.1,ink,p.cylinders);
  p.box(-13,y+0.91,-0.5,8,0.16,6.4,white,p.cylinders);
  p.box(-13,y+1.03,-0.5,6.8,0.16,5.3,teal,p.cylinders);
  drone(p,-13,y+11.9,0.1,2.68);
  p.box(-13,y+22.6,-0.4,14,0.63,9,white,p.plates);
  desk(p,-13,y+22.92,0,10.7,3);
  p.box(-13,y+24.16,3.39,13.3,2.7,0.16,glass,p.windows);
  p.box(-13,y+27.9,-4.7,10.1,4.2,0.2,ink);
  for (let i=0;i<14;i++) p.box(-17.4+i*0.68,y+26.36+Math.abs(Math.sin(i))*1.33,-4.49,0.38,0.48+Math.abs(Math.sin(i))*2.66,0.16,mint);

  // Серверные ряды по обе стороны стеклянного ядра.
  for (const s of [-1,1]) for (const x of [3.12,4.95]) {
    for (let k=0;k<3;k++) {
      const base = y+k*10.8;
      p.box(s*x,base+5.48,0,1.72,10.23,4.44,'#17273b');
      for (let j=0;j<12;j++) {
        p.box(s*x,base+1+j*0.77,2.26,1.45,0.45,0.08,'#35485d');
        p.box(s*x-0.34,base+1+j*0.77,2.35,0.35,0.24,0.13,white,p.leds);
      }
    }
  }
  // Справа — вытянутые оптические острова и чистые боксы.
  for (let i=0;i<4;i++) {
    const base = y+i*8.12;
    if (i) p.box(13.2,base,-0.8,14.2,0.5,9.6,white,p.plates);
    p.box(13.2,base+4,-4.7,14.3,7.86,0.24,'#a8ceda');
    p.box(13.2,base+7.47,0,11.3,0.19,1.28,white,p.lights);
    if (i%2===0) {
      p.box(13,base+1.07,0,10.56,1.92,3.6,slab);
      p.box(13,base+2.14,0,12.71,0.47,4,ink);
      for (const x of [8.5,11.5,15.5,17.5]) {
        p.box(x,base+3.26,0.7,0.33,2.2,0.4,steel);
        p.box(x,base+4.48,0.7,0.83,1.84,1.84,blue,p.foliage);
      }
      p.box(13,base+4.48,1.24,9,0.15,0.16,'#f55b33');
    } else {
      desk(p,9.4,base+0.29,0,5.3,2);
      p.box(15.8,base+1.26,0,6,2.2,4.32,steel);
      p.box(15.8,base+3.92,0,6,3.26,4.32,glass,p.windows);
      p.box(15.8,base+5.54,0,6.24,0.42,4.55,white);
      for (const x of [13.1,18.5]) p.box(x,base+3.92,2,0.26,3.26,0.2,white);
      for (let k=0;k<8;k++) p.box(14+k*0.52,base+3.33+Math.sin(k*0.9)*0.53,0.45,0.8,0.17,2.3,teal,p.boxes,0,0,Math.cos(k*0.9)*0.74);
    }
  }
}

function atrium(p: Parts) {
  // Центральный проход раскрывает сцену. Торцы каждой ступени видны спереди.
  for (let row=0;row<6;row++) {
    const radius=5+row*1.66, h=0.73*(row+1);
    for (let k=0;k<32;k++) {
      if (Math.abs(k-15.5)<1.5+row*1.18) continue;
      const a=(k-15.5)*Math.PI/32, x=radius*Math.sin(a), z=-3+radius*Math.cos(a);
      p.box(x,h/2,z,0.112*radius,h,1.75,row%2 ? '#bb7141' : oak,p.boxes,a);
      p.box(x,h,z+0.06,0.11*radius,0.16,1.78,birch,p.boxes,a);
      if (row%2 && k%4===0) p.box(x,h+0.18,z,0.1*radius,0.23,0.88,teal,p.boxes,a);
    }
  }
  p.box(0,6.5,-6.5,5.6,13,1.26,steel);
  p.box(0,8.68,-5.9,27.2,8.33,0.35,ink);
  p.box(-7.8,8.76,-5.26,10.2,7.04,0.18,'#21659b');
  for (let k=0;k<7;k++) {
    const h=[2,3,4,5.7,4.5,3.25,2.5][k];
    p.box(-11.8+k*1.34,5.85+h/2,-5.09,0.91,h,0.15,k===3 ? lamp : '#8edee5');
  }
  for (const s of [-1,1]) {
    if (s>0) {
      p.box(7.8,8.68,-5.53,10.9,7.61,0.42,'#21659b');
      for (let k=0;k<20;k++) {
        const x=3.18+k*0.48;
        p.box(x,8.68+Math.sin(k*0.49)*1.45,-5.25,0.68,0.33,0.15,mint,p.boxes,0,0,Math.cos(k*0.49));
      }
    }
    for (const y of [5,10]) {
      p.box(s*21.5,y,0,14.8,0.56,9,white,p.plates);
      p.box(s*21.5,y+1.28,4.35,14.7,2.3,0.13,glass,p.windows);
      p.box(s*21.5,y+2.46,4.36,14.8,0.15,0.21,steel);
      p.box(s*21.5,y-0.31,4.4,14.8,0.13,0.22,lamp,p.lights);
      plant(p,s*25,y+0.3,1,3.62);
      reader(p,s*17,y+0.3,2,teal);
    }
    for (const x of [17,23]) {
      p.box(x*s,0.94,3,4.8,1.88,4.8,white,p.cylinders);
      p.box(x*s,1.94,3,4.85,0.19,4.85,white,p.leds);
      if (x===17) drone(p,x*s,2.87,3,1.04);
      else p.box(x*s,2.96,3,1.6,1.6,1.6,teal,p.boxes,0.68,0.68);
    }
    reader(p,14*s,0,6,'#d55c31');
  }
}

export const domeCenter: Point = [-10, MAIN_HEIGHT + 0.55, -2.2];
export const domeRadius = 6.3;

function rooftop(p: Parts, y: number, future: boolean) {
  p.box(0, y + 0.76, 3.55, 37.8, 1.52, 0.17, glass, p.windows);
  p.box(0, y + 1.55, 3.55, 37.8, 0.12, 0.17, steel);
  for (let x = -18; x <= 18; x += 3) p.box(x, y+0.74, 3.55, 0.1, 1.48, 0.12, steel);
  if (!future) {
    for (const x of [-14,-8]) {
      p.box(x,y+1.1,-7,5.3,2.2,3.7,slab);
      p.box(x,y+2.3,-7,3.3,0.2,3.3,steel,p.cylinders);
      for (let j=0;j<4;j++) p.box(x,y+0.5+j*0.38,-5.12,4.5,0.16,0.12,steel);
    }
    p.box(12, y + 3.6, -3, 0.28, 7.2, 0.28, steel);
    p.box(12, y + 6, -3, 5, 0.19, 0.19, steel);
    for (const x of [9.5, 14.5]) p.box(x, y + 6.4, -3, 0.78, 0.71, 0.78, '#f4803b', p.foliage);
    p.box(13, y + 6.97, -3, 2.14, 0.72, 0.15, '#f4803b');
    for (const x of [2, 6]) reader(p, x, y, 1.8, x === 2 ? teal : oak);
    for (const x of [-16, -6, 15]) plant(p, x, y, 1.1, 2.3);
    return;
  }
  const [cx, cy, cz] = domeCenter;
  p.box(cx, y + 0.18, cz, 12.85, 0.36, 12.85, white, p.cylinders);
  p.box(cx, y + 1.64, cz, 0.82, 3.28, 0.82, steel, p.cylinders);
  p.box(cx, y + 3.52, cz, 1.49, 5.1, 1.49, white, p.cylinders, 0, 0, 0.87);
  p.box(cx-1.93, y + 5.12, cz, 1.71, 0.52, 1.71, ink, p.cylinders, 0, 0, 0.87);
  // Смещённые кольца формируют треугольную сетку купола.
  function point(row: number, col: number): Point {
    const k = row * Math.PI/10, a = (col + 0.5*row) * Math.PI/8;
    return [cx+domeRadius*Math.cos(k)*Math.sin(a), cy+domeRadius*Math.sin(k), cz+domeRadius*Math.cos(k)*Math.cos(a)];
  }
  for (let r = 0; r < 5; r++) for (let c = 0; c < 16; c++) {
    const v = point(r,c);
    p.rod(v, point(r,c+1), 0.117, white);
    p.rod(v, point(r+1,c), 0.117, white);
    if (r < 4) p.rod(v, point(r+1,c-1), 0.117, white);
  }
  for (const z of [-8.3, -4, 0.3]) for (const x of [-1.12, 2.45]) {
    p.box(x, y+0.68, z, 0.26, 1.36, 0.28, steel);
    p.box(x, y+1.51, z, 3.36, 0.21, 3.85, '#21477b', p.boxes, 0, 0.48);
    for (const d of [-0.86, 0, 0.86]) p.box(x+d, y+1.62, z+0.06, 0.053, 0.05, 3.85, '#8eaac5', p.boxes, 0, 0.48);
    p.box(x, y+0.66, z+1.78, 3.28, 0.19, 0.13, white, p.leds);
  }
  for (const [w, h, color] of [[12,0.5,ink],[10.8,0.55,white],[10,0.59,teal]] as const) {
    p.box(11, y+h/2, -2, w, h, w, color, p.cylinders);
  }
  for (const x of [9,13]) p.box(x, y+0.61, -2, 0.6, 0.09, 5.7, white);
  p.box(11, y+0.61, -2, 4, 0.09, 0.6, white);
  for (let k=0;k<16;k++) {
    const a = Math.PI*k/8;
    p.box(11+5.76*Math.cos(a),y+0.6,-2+5.76*Math.sin(a),0.39,0.27,0.39,white,p.leds);
  }
  drone(p, 11, y+2.58, -2, 2.55);
}

export function buildLevel(id: LevelId, future: boolean) {
  const p = new Parts();
  const level = levels[id];
  const { bottom, top, halfWidth: w } = bounds(level);
  const roof = id === 'roof', h = roof ? 1.6 : top-bottom;
  // Лепесток раскрыт по хорде z=3.6. Стекло огибает пилоны по полуэллипсу.
  for (let j = 0; j < 24; j++) {
    const a = j*Math.PI/24, b = (j+1)*Math.PI/24;
    const x = w*Math.cos(a), z = 3.6 - 19*Math.sin(a);
    const dx = w*Math.cos(b)-x, dz = 3.6 - 19*Math.sin(b)-z;
    p.box(x+dx/2, bottom+h/2, z+dz/2, Math.hypot(dx,dz), h, 0.22, glass, p.windows, -Math.atan2(dz,dx));
    p.box(x, bottom+h/2, z, 0.47, h, 0.47, j%2 ? '#94b6cd' : white);
    if (future && !roof && (j === 1 || j === 23)) {
      for (let y = bottom; y < top-1; y+=2) p.box(x, y+1, z, 1.4, 2.8, 2.9, green, p.foliage);
    }
  }
  for (const s of [-1, 1]) {
    p.box(s*w, bottom+h/2, 3.6, 0.87, h, 0.85, white);
    p.box(s*w, bottom+h/2, 4.09, 0.73, h, 0.56, white, p.trim);
    if (!roof) {
      p.box(s*1.94,bottom+h/2,4.5,0.25,h,0.29,white);
      p.box(s*1.72,bottom+h/2,4.6,0.12,h,0.15,'#84e3ee');
      p.box(s*1.86,bottom+h/2,2.65,0.13,h,3.41,glass,p.windows);
    }
  }
  // Соседние профили не лежат в одной плоскости на стыках ярусов.
  for (const y of [bottom+0.28, bottom+h-0.28]) p.box(0,y,4.12,2*w+0.52,0.55,0.48,white,p.trim);
  if (!roof) {
    p.box(0,bottom+h/2,4.44,3.68,h,0.09,'#8fdbff',p.windows);
    p.box(0,bottom+h/2,0.85,3.68,h,0.16,'#76a7be',p.windows);
    for (const x of [-1.2,1.2]) p.box(x,bottom+h/2,1.28,0.1,h,0.1,steel);
    // На фасаде сохраняется ритм всех 29 этажей, внутри — укрупнённые пролёты.
    const count = level.floors[1]-level.floors[0]+1;
    for (let i=0;i<count;i++) {
      const y = bottom+i*h/count;
      for (const s of [-1,1]) p.box(s*(w-0.54),y,0.88,0.82,0.21,5.2,steel);
      p.box(0,y,1.04,3.7,0.14,0.22,white);
    }
  }
  p.box(0,bottom-0.17,0,2*w,0.58,7.6,slab,p.plates);
  for (let j=0;j<6;j++) {
    const depth = -4.6-j*1.93;
    const extent = w*Math.sqrt(1-((depth-3.6)/19)**2);
    p.box(0,bottom-0.17,depth,extent*2,0.58,1.95,slab,p.plates);
  }
  if (id==='living') {
    // Укрупнённые интерьеры занимали 57 м. Вписываем их под новую отметку кровли.
    const interior = new Parts();
    living(interior, 0);
    const fit = new Matrix4().makeScale(1, h / 57, 1).setPosition(0, bottom, 0);
    for (const key of ['boxes','windows','cylinders','foliage','lights','leds','plates','trim'] as const) {
      for (const item of interior[key]) {
        item.matrix.premultiply(fit);
        p[key].push(item);
      }
    }
  }
  if (id==='labs') lab(p,bottom);
  if (roof) rooftop(p,bottom+0.14,future);
  if (id === 'stylobate') {
    atrium(p);
    p.box(0,-0.68,-2,60,1.16,32,slab);
    p.box(0,-1.47,-2,63,0.52,35,'#c6d4e2');
    for (const s of [-1,1]) {
      p.box(s*25,top,-2,8.3,0.62,12,white);
      p.box(s*25,top+0.37,-2,7.8,0.24,11.4,green);
      for (const z of [-4,1]) plant(p,s*25,top+0.48,z,3);
      for (const z of [6,10]) plant(p,s*24,0,z,5);
    }
  }
  const { boxes, windows, cylinders, foliage, lights, leds, plates, trim } = p;
  return { boxes, windows, cylinders, foliage, lights, leds, plates, trim };
}
