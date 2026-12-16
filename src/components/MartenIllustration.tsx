import { useId } from 'react';
import { motion } from 'framer-motion';

interface MartenIllustrationProps {
  hovered: boolean;
  className?: string;
}

const OUTLINE = '#B45309';
const svgOrigin = (x: number, y: number) =>
  ({ transformBox: 'view-box', transformOrigin: `${x}px ${y}px` }) as const;

const TAIL_PATH =
  'M24 18.5 C18.5 18.5 13.5 16.5 10.2 12.8 C7.4 9.6 6.8 5.6 8.8 3.2 C10.4 1.4 13.6 1.8 14.6 4.4 C15.4 6.6 14.2 8.6 13.8 10.6 C13.4 12.8 14.8 15.2 17.4 16.6 C19.8 19.4 22.2 21.2 25 21.8 Z';
const BODY_PATH =
  'M43 16.5 C40 13 34 12.5 29 14.5 C25 16 22 18.5 21.5 21 C21 23.5 24 25 28 25 C33 25 38 24 41.5 22 C44 20.5 44.8 18.2 43 16.5 Z';
const HEAD_PATH =
  'M41.5 14.5 C44 12 48 10.8 51.5 12.2 C53.5 13 55 14.6 56.6 16.4 L58.6 17.6 L56.4 18.8 C54.6 20.4 51.6 21 49 20.4 C46.6 19.8 44.4 18.6 42.5 17 Z';

const LEGS = [
  { id: 'front-far', d: 'M38.5 22.5 C40.5 25.5 42 28.5 44 31', origin: [39, 21.5], angle: [0, 6, 0], delay: 0 },
  { id: 'hind-far', d: 'M25 21 C20 22.2 15.5 24.6 11.5 27.6', origin: [25.5, 21.5], angle: [0, -6, 0], delay: 0 },
  { id: 'front-near', d: 'M41 21.5 C44.5 23.5 47.5 26 50.5 29.5', origin: [41, 21.5], angle: [0, -7, 0], delay: 0.08 },
  { id: 'hind-near', d: 'M26.5 22 C22 24 17.5 27.5 13.5 31.5', origin: [26.5, 22], angle: [0, 7, 0], delay: 0.08 },
] as const;

export function MartenIllustration({ hovered, className }: MartenIllustrationProps) {
  const uid = useId().replace(/:/g, '');
  const goldId = `marten-gold-${uid}`;
  const gold = `url(#${goldId})`;

  return (
    <motion.svg
      data-marten-illustration
      viewBox="0 0 64 48"
      className={className}
      fill="none"
      aria-hidden="true"
      animate={hovered ? { y: [0, -2.8, 0, -1.2, 0] } : { y: 0 }}
      transition={
        hovered
          ? { duration: 0.85, repeat: Infinity, ease: 'easeInOut' }
          : { type: 'spring', stiffness: 480, damping: 16 }
      }
    >
      <defs>
        <linearGradient id={goldId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="45%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      <motion.g
        data-marten-tail
        style={svgOrigin(24, 20.5)}
        animate={hovered ? { rotate: [-8, 7, -8] } : { rotate: 0 }}
        transition={
          hovered
            ? { duration: 0.8, repeat: Infinity, ease: 'easeInOut' }
            : { type: 'spring', stiffness: 300, damping: 14 }
        }
      >
        <path d={TAIL_PATH} fill={gold} stroke={OUTLINE} strokeWidth="1.1" strokeLinejoin="round" />
      </motion.g>

      {LEGS.slice(0, 2).map((leg) => (
        <motion.g
          key={leg.id}
          style={svgOrigin(leg.origin[0], leg.origin[1])}
          animate={hovered ? { rotate: [...leg.angle] } : { rotate: 0 }}
          transition={
            hovered
              ? { duration: 0.85, repeat: Infinity, ease: 'easeInOut', delay: leg.delay }
              : { duration: 0.2 }
          }
        >
          <path d={leg.d} stroke={OUTLINE} strokeWidth="4.2" strokeLinecap="round" />
          <path d={leg.d} stroke={gold} strokeWidth="2.4" strokeLinecap="round" />
        </motion.g>
      ))}

      <path d="M44.5 12.8 L44 6.8 L40.8 11 Z" fill={gold} stroke={OUTLINE} strokeWidth="1" strokeLinejoin="round" />
      <path d="M48.2 12 L48.6 6.2 L44.6 10.6 Z" fill={gold} stroke={OUTLINE} strokeWidth="1" strokeLinejoin="round" />

      <path data-marten-body d={BODY_PATH} fill={gold} stroke={OUTLINE} strokeWidth="1.1" strokeLinejoin="round" />
      <path d={HEAD_PATH} fill={gold} stroke={OUTLINE} strokeWidth="1.1" strokeLinejoin="round" />

      {LEGS.slice(2).map((leg) => (
        <motion.g
          key={leg.id}
          style={svgOrigin(leg.origin[0], leg.origin[1])}
          animate={hovered ? { rotate: [...leg.angle] } : { rotate: 0 }}
          transition={
            hovered
              ? { duration: 0.85, repeat: Infinity, ease: 'easeInOut', delay: leg.delay }
              : { duration: 0.2 }
          }
        >
          <path d={leg.d} stroke={OUTLINE} strokeWidth="4.4" strokeLinecap="round" />
          <path d={leg.d} stroke={gold} strokeWidth="2.6" strokeLinecap="round" />
        </motion.g>
      ))}

      <circle cx="50.2" cy="15.2" r="0.95" fill="#78350F" />
      <circle cx="58.2" cy="17.6" r="1.05" fill="#78350F" />
      <path d="M56.6 18.8 C55.6 19.4 54.6 19.5 53.6 19.3" stroke="#92400E" strokeWidth="0.55" strokeLinecap="round" />
    </motion.svg>
  );
}
