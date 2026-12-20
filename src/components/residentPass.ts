import type { VisualMode } from '../types/campus';
import { KURAI_CENTER, KURAI_LEAF_PATHS, KURAI_RAYS, KURAI_STEM_PATH } from './kuraiGeometry';

export type PassTheme = VisualMode;

export interface PassPalette {
  label: string;
  colorName: string;
  tag: string;
  primary: string;
  deep: string;
  ink: string;
  tint: string;
  glow: string;
  codeColor: string;
  gold: string | null;
}

export const PASS_WIDTH = 900;
export const PASS_HEIGHT = 540;
export const PASS_FILENAME = 'ufa-campus-pass.png';

export const PASS_TITLE = 'МЕЖВУЗОВСКИЙ КАМПУС УФЫ · ПРОПУСК РЕЗИДЕНТА';
export const PASS_FOOTER = 'Уфа Будущего: Цифровой горизонт · 2026';

/**
 * Три настроения пропуска. Глубокий фон, крупное белое имя и белый знак курая
 * повторяют систему сайта: синий 2026, изумрудный 2050 и сапфир с янтарём зимой.
 */
export const PASS_THEMES: Record<PassTheme, PassPalette> = {
  '2026': {
    label: '2026, синий',
    colorName: 'синий',
    tag: '2026 · СИНИЙ',
    primary: '#2563EB',
    deep: '#1E3A8A',
    ink: '#BFDBFE',
    tint: '#EFF6FF',
    glow: '#93C5FD',
    codeColor: '#FFFFFF',
    gold: null,
  },
  '2050': {
    label: '2050, изумрудный',
    colorName: 'изумрудный',
    tag: '2050 · ИЗУМРУДНЫЙ',
    primary: '#10B981',
    deep: '#064E3B',
    ink: '#A7F3D0',
    tint: '#ECFDF5',
    glow: '#6EE7B7',
    codeColor: '#FFFFFF',
    gold: null,
  },
  winter: {
    label: 'Новогодний, сапфир и янтарь',
    colorName: 'сапфир',
    tag: 'НОВОГОДНИЙ · САПФИР',
    primary: '#0284C7',
    deep: '#0C4A6E',
    ink: '#BAE6FD',
    tint: '#E0F2FE',
    glow: '#FCD34D',
    codeColor: '#FDE68A',
    gold: '#F59E0B',
  },
};

export const PASS_THEME_ORDER: readonly PassTheme[] = ['2026', '2050', 'winter'];

const WHITE = '#FFFFFF';

export interface PassOwner {
  name: string;
  meta: string;
}

/** Одно поле хранит имя, фамилию и класс. Разделитель «·» отделяет крупную строку от подписи. */
export function splitPassOwner(value: string): PassOwner {
  const normalized = value.replace(/\s+/g, ' ').trim();
  if (normalized.length === 0) {
    return { name: '', meta: '' };
  }

  const dotParts = normalized.split('·');
  if (dotParts.length > 1) {
    const name = dotParts[0]?.trim() ?? '';
    const meta = dotParts.slice(1).join(' · ').trim();
    if (name.length > 0) {
      return { name, meta };
    }
  }

  const classMatch = normalized.match(/^(.*?)[\s,]+(\d{1,2}\s*класс(?:а)?)$/i);
  if (classMatch?.[1] && classMatch[2]) {
    return { name: classMatch[1].trim(), meta: classMatch[2].trim() };
  }

  return { name: normalized, meta: '' };
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Код меняется вместе с именем, треком и классом. Формат совпадает с примером
 * из ТЗ: UFA-NOC-2050-XX. Это сувенирный идентификатор, а не средство доступа.
 */
export function buildPassCode(profileOrder: number, owner: string): string {
  const normalized = owner.replace(/\s+/g, ' ').trim().toLocaleLowerCase('ru-RU');
  const classMatch = normalized.match(/(\d{1,2})\s*класс/);
  const classNumber = classMatch?.[1] ? Number(classMatch[1]) : 0;
  const personHash = hashString(`${profileOrder + 1}|${normalized}`) % 100;
  const number = ((profileOrder + 1) * 17 + classNumber * 11 + personHash) % 100;
  return `UFA-NOC-2050-${String(number).padStart(2, '0')}`;
}

export interface ResidentPassData {
  theme: PassTheme;
  track: string;
  towerName: string;
  towerFloors: number;
  universities: string;
  owner: string;
  code: string;
}

type FontRole = 'sans' | 'mono';

function fontStack(role: FontRole): string {
  return role === 'mono' ? '"JetBrains Mono", monospace' : '"Inter", sans-serif';
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  weight: number,
  maxSize: number,
  minSize: number,
  role: FontRole,
  color: string,
): void {
  const stack = fontStack(role);
  let size = maxSize;
  let content = text;

  ctx.font = `${weight} ${size}px ${stack}`;
  const initialWidth = ctx.measureText(content).width;
  if (initialWidth > maxWidth) {
    size = Math.max(minSize, Math.floor(maxSize * (maxWidth / initialWidth)));
    ctx.font = `${weight} ${size}px ${stack}`;
    while (size > minSize && ctx.measureText(content).width > maxWidth) {
      size -= 1;
      ctx.font = `${weight} ${size}px ${stack}`;
    }
    if (ctx.measureText(content).width > maxWidth) {
      let cut = content;
      while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
        cut = cut.slice(0, -1);
      }
      content = `${cut.trimEnd()}…`;
    }
  }

  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(content, x, y);
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function withAlpha(hex: string, alpha: number): string {
  const value = Number.parseInt(hex.replace('#', ''), 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Фирменный знак курая из KuraiLogo: два листа, стебель, семь лучей и умбеллеты.
 * На пропуске знак белый; зимой наконечники-умбеллеты становятся янтарными.
 */
function drawKuraiBrandMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  tipColor: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const pathSource of KURAI_LEAF_PATHS) {
    const leaf = new Path2D(pathSource);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fill(leaf);
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 1.3;
    ctx.stroke(leaf);
  }

  ctx.strokeStyle = WHITE;
  ctx.lineWidth = 1.6;
  ctx.stroke(new Path2D(KURAI_STEM_PATH));

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 1;
  for (const ray of KURAI_RAYS) {
    ctx.beginPath();
    ctx.moveTo(KURAI_CENTER.x, KURAI_CENTER.y);
    ctx.lineTo(ray.x, ray.y);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(KURAI_CENTER.x, KURAI_CENTER.y, 1.5, 0, Math.PI * 2);
  ctx.fillStyle = WHITE;
  ctx.fill();

  const fillTint = tipColor === WHITE ? 'rgba(255, 255, 255, 0.2)' : withAlpha(tipColor, 0.22);
  for (const ray of KURAI_RAYS) {
    ctx.beginPath();
    ctx.arc(ray.x, ray.y, 1.7, 0, Math.PI * 2);
    ctx.fillStyle = fillTint;
    ctx.fill();
    ctx.strokeStyle = tipColor;
    ctx.lineWidth = 0.95;
    ctx.stroke();

    ctx.fillStyle = tipColor;
    for (const [dx, dy, radius] of [
      [0, 0, 0.62],
      [-2.1, -0.2, 0.46],
      [2.1, -0.2, 0.46],
      [0, -2.3, 0.46],
    ] as const) {
      ctx.beginPath();
      ctx.arc(ray.x + dx, ray.y + dy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/** Стилизованный матричный QR-паттерн. Он не кодирует ссылку и не требует сети. */
function drawMatrixQr(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  seedText: string,
  palette: PassPalette,
): void {
  const modules = 25;
  const cell = size / modules;
  const random = mulberry32(hashString(seedText));

  ctx.save();
  roundedRectPath(ctx, x - 7, y - 7, size + 14, size + 14, 14);
  ctx.fillStyle = WHITE;
  ctx.fill();

  const finderZone = (row: number, col: number): boolean =>
    (row < 8 && col < 8) ||
    (row < 8 && col >= modules - 8) ||
    (row >= modules - 8 && col < 8);

  ctx.fillStyle = palette.deep;
  for (let row = 0; row < modules; row += 1) {
    for (let col = 0; col < modules; col += 1) {
      if (finderZone(row, col) || random() >= 0.46) {
        continue;
      }
      const inset = cell * 0.09;
      ctx.fillRect(x + col * cell + inset, y + row * cell + inset, cell - inset * 2, cell - inset * 2);
    }
  }

  const drawFinder = (left: number, top: number): void => {
    ctx.fillStyle = palette.deep;
    ctx.fillRect(x + left * cell, y + top * cell, 7 * cell, 7 * cell);
    ctx.fillStyle = WHITE;
    ctx.fillRect(x + (left + 1) * cell, y + (top + 1) * cell, 5 * cell, 5 * cell);
    ctx.fillStyle = palette.deep;
    ctx.fillRect(x + (left + 2) * cell, y + (top + 2) * cell, 3 * cell, 3 * cell);
  };

  drawFinder(0, 0);
  drawFinder(modules - 7, 0);
  drawFinder(0, modules - 7);
  ctx.restore();
}

/**
 * Рисует пропуск 900×540 целиком локально: без изображений, сетки на фоне,
 * градиентов и внешних шрифтов. После document.fonts.ready результат готов к toDataURL.
 */
export function drawResidentPass(ctx: CanvasRenderingContext2D, data: ResidentPassData): void {
  const { theme, track, towerName, towerFloors, universities, owner, code } = data;
  const palette = PASS_THEMES[theme];
  const ownerParts = splitPassOwner(owner);
  const labelColor = palette.ink;

  ctx.save();
  ctx.clearRect(0, 0, PASS_WIDTH, PASS_HEIGHT);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  // Глубокий фирменный фон без клетки. Правая панель отделена мягкой плашкой.
  ctx.fillStyle = palette.deep;
  ctx.fillRect(0, 0, PASS_WIDTH, PASS_HEIGHT);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
  ctx.fillRect(620, 0, 280, PASS_HEIGHT);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.fillRect(620, 0, 1, PASS_HEIGHT);

  // Круглый медальон под фирменным знаком.
  ctx.beginPath();
  ctx.arc(760, 196, 122, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(760, 196, 136, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Прорезь для ленты: узнаваемая деталь физического бейджа.
  roundedRectPath(ctx, 421, 24, 58, 10, 5);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Шапка пропуска.
  drawFittedText(ctx, PASS_TITLE, 48, 58, 548, 700, 17.5, 13, 'sans', 'rgba(255, 255, 255, 0.95)');
  roundedRectPath(ctx, 48, 77, 56, 3, 1.5);
  ctx.fillStyle = palette.glow;
  ctx.fill();

  // Владелец: имя читается с первого взгляда, класс стоит отдельной строкой.
  drawFittedText(ctx, 'ВЛАДЕЛЕЦ ПРОПУСКА', 48, 111, 320, 700, 11.5, 10, 'mono', 'rgba(255, 255, 255, 0.72)');
  drawFittedText(
    ctx,
    ownerParts.name.length > 0 ? ownerParts.name : 'Имя Фамилия',
    48,
    169,
    548,
    800,
    58,
    30,
    'sans',
    ownerParts.name.length > 0 ? WHITE : 'rgba(255, 255, 255, 0.36)',
  );
  if (ownerParts.meta.length > 0) {
    drawFittedText(ctx, ownerParts.meta, 48, 203, 548, 600, 20, 16, 'sans', 'rgba(255, 255, 255, 0.82)');
  }

  roundedRectPath(ctx, 48, 220, 72, 4, 2);
  ctx.fillStyle = palette.glow;
  ctx.fill();

  drawFittedText(ctx, 'НАУЧНЫЙ ТРЕК', 48, 256, 320, 700, 11.5, 10, 'mono', labelColor);
  drawFittedText(ctx, track, 48, 291, 548, 700, 26.5, 19, 'sans', WHITE);

  drawFittedText(ctx, 'БАШНЯ ПРИПИСКИ · КОНЦЕПЦИЯ', 48, 329, 380, 700, 11.5, 10, 'mono', labelColor);
  drawFittedText(ctx, `«${towerName}» · ${towerFloors} этажей`, 48, 363, 548, 700, 24, 18, 'sans', WHITE);

  drawFittedText(ctx, 'ВУЗ-РЕЗИДЕНТ · КОНЦЕПЦИЯ', 48, 400, 360, 700, 11.5, 10, 'mono', labelColor);
  drawFittedText(ctx, universities, 48, 431, 548, 600, 21, 15, 'sans', 'rgba(255, 255, 255, 0.92)');

  // Нижняя строка занимает всю высоту: в пропуске не остаётся пустой подошвы.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(48, 466, 548, 1);
  drawFittedText(ctx, PASS_FOOTER, 48, 499, 548, 600, 15.5, 12, 'sans', 'rgba(255, 255, 255, 0.95)');
  drawFittedText(ctx, 'Сувенирный пропуск · не является документом для прохода', 48, 522, 548, 500, 10.5, 10, 'sans', 'rgba(255, 255, 255, 0.7)');

  // Правая панель: тег настроения, белый курай, QR-паттерн и код.
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.fillStyle = palette.codeColor;
  ctx.textAlign = 'right';
  ctx.fillText(palette.tag, 874, 52);
  ctx.textAlign = 'left';

  const logoScale = 4.25;
  const logoWidth = 40 * logoScale;
  drawKuraiBrandMark(
    ctx,
    760 - logoWidth / 2,
    94,
    logoScale,
    palette.gold !== null ? palette.glow : WHITE,
  );

  drawMatrixQr(ctx, 704, 354, 112, `${code}|${track.slice(0, 1)}`, palette);

  ctx.font = '700 14.5px "JetBrains Mono", monospace';
  ctx.fillStyle = palette.codeColor;
  ctx.textAlign = 'center';
  ctx.fillText(code, 760, 497);

  ctx.restore();
}
