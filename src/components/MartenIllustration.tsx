import { useId } from 'react';
import { motion, useReducedMotion, type Transition } from 'framer-motion';

interface MartenIllustrationProps {
  hovered: boolean;
  className?: string;
}

const STROKE = '#7C2D12';
const TEXTURE = '#F59E0B';

/** Силуэт куницы с герба Уфы в системе координат 48×48. */
const SILHOUETTE = {
  ears:
    'M10.6 13.0 C10.4 11.6 11.0 10.6 11.8 10.8 C12.4 11.0 12.7 11.8 12.7 13.0 Z M12.9 13.2 C12.8 11.8 13.4 10.9 14.2 11.2 C14.8 11.5 14.9 12.5 14.7 13.6 Z',
  torso:
    'M4.6 15.6 C4.9 15.3 5.3 15.2 5.6 15.2 C6.2 14.6 7.0 14.4 7.6 14.8 C8.0 13.4 9.0 12.4 10.4 12.2 C11.4 12.1 12.6 12.4 13.4 13.2 C14.8 14.6 15.6 16.6 16.2 19.0 C17.4 20.4 20.2 21.0 23.0 21.2 C26.0 21.4 29.0 21.0 31.6 21.4 C33.4 21.6 35.0 22.0 36.2 23.2 C37.8 24.8 38.4 27.4 37.6 29.4 C36.8 31.2 34.8 32.2 32.4 32.2 C30.4 32.2 28.6 31.8 27.0 31.2 C25.2 31.8 23.0 32.4 20.6 32.4 C18.2 32.4 16.2 31.8 14.8 30.8 C13.6 29.8 12.8 28.4 12.6 26.8 C12.4 25.6 12.6 24.4 13.0 23.4 C13.4 22.2 13.4 20.8 12.8 19.4 C12.4 18.2 11.6 17.4 10.6 17.0 C9.4 16.8 8.2 16.8 7.2 16.8 C6.6 16.9 6.0 16.7 5.6 16.4 C5.2 16.1 5.0 15.8 5.4 15.5 Z',
  frontLegs:
    'M14.6 23.2 C11.8 23.4 8.8 24.2 6.4 25.4 C5.2 26.0 4.2 27.0 3.6 28.0 C3.2 28.8 3.4 29.4 4.0 29.4 C4.6 29.3 5.0 28.8 5.4 28.2 C6.4 27.6 8.0 26.8 10.2 26.4 C11.8 26.1 13.4 25.9 14.6 25.8 Z M14.4 27.6 C11.4 28.4 8.8 29.6 6.8 31.0 C5.6 31.9 4.8 32.8 4.6 33.8 C4.5 34.6 5.1 35.0 5.7 34.6 C6.2 34.2 6.4 33.6 7.0 33.0 C8.6 32.0 10.6 31.2 12.6 30.6 C13.6 30.3 14.4 30.1 15.0 30.0 Z',
  backLegs:
    'M33.6 29.4 C35.0 31.2 36.6 33.6 37.4 36.0 C38.0 38.0 38.2 40.4 38.0 42.2 C37.9 43.2 37.4 43.8 36.8 43.8 C36.2 43.8 36.0 43.0 36.2 42.2 C36.4 40.4 36.2 38.6 35.4 37.0 C34.4 35.0 32.6 32.8 31.2 31.0 Z M36.4 27.6 C38.4 29.0 40.4 31.2 41.8 33.8 C42.8 35.8 43.4 38.2 43.6 40.2 C43.7 41.6 43.2 42.8 42.6 42.8 C42.0 42.8 41.8 42.0 42.0 41.0 C42.2 39.0 42.0 37.2 41.0 35.6 C39.8 33.6 38.0 31.6 35.4 29.8 Z',
  tail:
    'M35.4 23.4 C37.6 22.8 39.8 21.4 41.2 19.4 C42.8 17.2 43.4 14.6 42.8 12.4 C42.2 10.0 40.4 8.4 38.0 7.8 C35.4 7.2 32.4 7.4 29.6 7.0 C26.0 6.6 22.6 5.4 19.6 3.6 C19.2 4.4 19.6 6.0 20.6 7.2 C21.4 8.0 23.0 8.6 24.8 9.0 C27.4 9.4 30.2 9.6 32.6 10.2 C34.0 10.6 35.0 11.4 35.6 12.6 C36.4 14.2 36.4 16.0 35.8 17.8 C35.2 19.4 34.8 21.4 35.4 23.4 Z',
} as const;

const TAIL_FUR = [
  'M22.2 5.6 C23.0 7.0 23.6 8.2 23.4 9.4',
  'M24.4 6.2 C25.2 7.4 25.8 8.6 25.6 9.6',
  'M26.8 6.6 C27.6 7.8 28.2 9.0 28.0 10.0',
  'M29.4 6.9 C30.4 8.0 31.0 9.2 31.0 10.4',
  'M32.0 7.3 C33.2 8.4 34.0 9.6 34.2 10.8',
  'M34.6 8.2 C36.0 9.4 36.8 10.6 37.2 11.8',
  'M37.0 9.8 C38.4 10.8 39.4 12.0 40.0 13.4',
  'M39.2 12.0 C40.4 13.0 41.2 14.4 41.4 15.8',
  'M40.4 15.4 C41.2 16.4 41.4 17.6 40.8 18.8',
] as const;

const BODY_FUR = [
  'M33.4 24.2 C32.4 25.8 31.4 27.4 30.0 28.8',
  'M31.4 23.8 C30.4 25.4 29.4 27.0 28.2 28.6',
  'M29.4 23.6 C28.6 25.2 27.6 26.8 26.6 28.4',
  'M27.4 23.6 C26.8 25.2 26.0 26.8 25.4 28.4',
  'M25.4 23.8 C25.0 25.4 24.4 27.0 24.0 28.6',
  'M13.6 14.6 C14.8 15.8 15.6 17.2 16.0 18.6',
  'M12.6 15.8 C13.8 17.0 14.6 18.4 15.0 19.8',
  'M12.0 17.4 C13.0 18.6 13.8 20.0 14.0 21.4',
  'M11.4 19.2 C12.4 20.4 13.0 21.8 13.2 23.2',
  'M32.0 25.6 C33.4 26.8 34.6 28.2 35.6 29.6',
  'M33.2 25.0 C34.4 26.2 35.4 27.4 36.2 28.6',
] as const;

const LEG_FUR = [
  'M13.2 24.8 C11.6 25.0 10.0 25.4 8.6 25.8',
  'M13.2 25.6 C11.8 25.8 10.4 26.2 9.2 26.6',
  'M12.8 29.4 C11.4 29.8 10.0 30.3 8.8 30.9',
] as const;

const svgOrigin = (x: number, y: number) =>
  ({ transformBox: 'view-box', transformOrigin: `${x}px ${y}px` }) as const;

const FLIP = 'translate(48 0) scale(-1 1)';

const REST = { rotate: 0, x: 0, y: 0 } as const;
const SETTLE = { duration: 0.22, ease: 'easeOut' } as const;

/** 0% — присед, 45% — толчок и полёт, 75–90% — снижение и опора на передние лапы, 100% — присед. */
const JUMP: Transition = {
  duration: 0.8,
  times: [0, 0.45, 0.75, 0.9, 1],
  ease: ['easeOut', 'easeInOut', 'easeIn', 'easeOut'],
  repeat: Infinity,
};

/** Кадры записаны в экранных координатах (морда вправо); корневая группа отзеркалена, поэтому rotate и x инвертируются. */
const flip = (values: number[]) => values.map((v) => -v);
const JUMP_FRONT_LEGS = { rotate: flip([22, -36, -6, 28, 22]), y: [0, -1.5, 0, 2.2, 0.5] };
const JUMP_FRONT_TRANSITION: Transition = { ...JUMP, ease: 'easeInOut' };
const JUMP_BACK_LEGS = { rotate: flip([-26, 28, 6, -18, -26]) };
const JUMP_TAIL = { rotate: flip([6, -12, -2, 8, 6]) };
const JUMP_TORSO = {
  rotate: flip([4, -6, -1, 6, 4]),
  x: flip([-1.5, 2.5, 1.5, 0.5, -1.5]),
  y: [1.5, -2.2, -0.4, 1, 1.5],
};

function Eye() {
  return (
    <>
      <ellipse cx="9.8" cy="14.4" rx="1" ry="0.68" fill="#FDE68A" stroke="#92400E" strokeWidth="0.35" />
      <circle cx="9.5" cy="14.4" r="0.4" fill="#78350F" />
    </>
  );
}

/** Статичный гербовый силуэт для слотов коллекции: серый контур или золотисто-терракотовая заливка. */
export function MartenGlyphIcon({ found, className }: { found: boolean; className?: string }) {
  const uid = useId().replace(/:/g, '');
  const gradId = `marten-glyph-${uid}`;
  const fill = found ? `url(#${gradId})` : '#F8FAFC';
  const stroke = found ? STROKE : '#94A3B8';
  const fur = found ? TEXTURE : '#CBD5E1';

  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#881337" />
          <stop offset="55%" stopColor="#9A3412" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <g transform={FLIP}>
        <g fill={fill} stroke={stroke} strokeWidth="0.8" strokeLinejoin="round">
          <path d={SILHOUETTE.backLegs} />
          <path d={SILHOUETTE.frontLegs} />
          <path d={SILHOUETTE.ears} />
          <path d={SILHOUETTE.torso} />
          <path d={SILHOUETTE.tail} />
        </g>
        <g stroke={fur} strokeWidth="0.5" strokeLinecap="round" opacity={found ? 0.85 : 0.9}>
          {[...TAIL_FUR, ...BODY_FUR, ...LEG_FUR].map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        {found ? (
          <Eye />
        ) : (
          <ellipse cx="9.8" cy="14.4" rx="1" ry="0.68" fill="none" stroke={stroke} strokeWidth="0.4" />
        )}
      </g>
    </svg>
  );
}

export function MartenIllustration({ hovered, className }: MartenIllustrationProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `marten-herb-${uid}`;
  const reduceMotion = useReducedMotion();
  const running = hovered && !reduceMotion;
  const fill = `url(#${gradId})`;

  return (
    <motion.svg
      data-marten-illustration
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#881337" />
          <stop offset="55%" stopColor="#9A3412" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>

      <g transform={FLIP}>
        <motion.g
          data-marten-back-legs
          style={svgOrigin(34, 28.6)}
          animate={running ? JUMP_BACK_LEGS : REST}
          transition={running ? JUMP : SETTLE}
        >
          <path d={SILHOUETTE.backLegs} fill={fill} stroke={STROKE} strokeWidth="0.7" strokeLinejoin="round" />
        </motion.g>

        <motion.g
          data-marten-front-legs
          style={svgOrigin(14.6, 25.4)}
          animate={running ? JUMP_FRONT_LEGS : REST}
          transition={running ? JUMP_FRONT_TRANSITION : SETTLE}
        >
          <path d={SILHOUETTE.frontLegs} fill={fill} stroke={STROKE} strokeWidth="0.7" strokeLinejoin="round" />
          <g stroke={TEXTURE} strokeWidth="0.45" strokeLinecap="round" opacity="0.85">
            {LEG_FUR.map((d) => (
              <path key={d} d={d} />
            ))}
          </g>
        </motion.g>

        <motion.g
          data-marten-torso
          style={svgOrigin(24, 26)}
          animate={running ? JUMP_TORSO : REST}
          transition={running ? JUMP : SETTLE}
        >
          <g fill={fill} stroke={STROKE} strokeWidth="0.7" strokeLinejoin="round">
            <path d={SILHOUETTE.ears} />
            <path d={SILHOUETTE.torso} />
          </g>
          <g stroke={TEXTURE} strokeWidth="0.45" strokeLinecap="round" opacity="0.85">
            {BODY_FUR.map((d) => (
              <path key={d} d={d} />
            ))}
          </g>
          <Eye />
        </motion.g>

        <motion.g
          data-marten-tail
          style={svgOrigin(35.4, 22.8)}
          animate={running ? JUMP_TAIL : REST}
          transition={running ? { ...JUMP, delay: 0.06 } : SETTLE}
        >
          <path d={SILHOUETTE.tail} fill={fill} stroke={STROKE} strokeWidth="0.7" strokeLinejoin="round" />
          <g stroke={TEXTURE} strokeWidth="0.45" strokeLinecap="round" opacity="0.85">
            {TAIL_FUR.map((d) => (
              <path key={d} d={d} />
            ))}
          </g>
        </motion.g>
      </g>
    </motion.svg>
  );
}
