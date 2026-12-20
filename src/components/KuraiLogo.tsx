import { motion, type Variants } from 'framer-motion';
import { KURAI_CENTER, KURAI_LEAF_PATHS, KURAI_RAYS, KURAI_STEM_PATH } from './kuraiGeometry';

const RAY_SPRING = { type: 'spring', stiffness: 340, damping: 11, mass: 0.7 } as const;

const BLOOM_SPRING = { type: 'spring', stiffness: 90, damping: 14, mass: 1 } as const;

const rayVariants: Variants = {
  rest: { rotate: 0, transition: { type: 'spring', stiffness: 110, damping: 18 } },
  hover: (offset: number) => ({ rotate: offset * 4.5, transition: RAY_SPRING }),
  bloom: (offset: number) => ({ rotate: offset * 7, transition: BLOOM_SPRING }),
};

const umbelletVariants: Variants = {
  rest: { scale: 1 },
  hover: { scale: 1.28, transition: RAY_SPRING },
  bloom: { scale: 1.3, transition: BLOOM_SPRING },
};

const SVG_ORIGIN = {
  transformBox: 'view-box',
  transformOrigin: `${KURAI_CENTER.x}px ${KURAI_CENTER.y}px`,
} as const;

export function KuraiLogo({ className = 'h-10 w-9' }: { className?: string }) {
  return (
    <svg
      data-kurai-logo
      viewBox="0 0 40 48"
      className={`${className} shrink-0 overflow-visible text-accent-strong`}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {KURAI_LEAF_PATHS.map((path) => (
        <path
          key={path}
          data-kurai-leaf
          d={path}
          strokeWidth="1.3"
          fill="currentColor"
          fillOpacity="0.14"
        />
      ))}
      <path data-kurai-stem d={KURAI_STEM_PATH} strokeWidth="1.6" />
      <circle cx={KURAI_CENTER.x} cy={KURAI_CENTER.y} r="1.5" fill="currentColor" stroke="none" />
      {KURAI_RAYS.map((ray) => (
        <motion.g
          key={ray.index}
          data-kurai-ray
          custom={ray.offset}
          variants={rayVariants}
          style={SVG_ORIGIN}
        >
          <line
            x1={KURAI_CENTER.x}
            y1={KURAI_CENTER.y}
            x2={ray.x}
            y2={ray.y}
            strokeWidth="1"
          />
          <motion.g
            data-kurai-umbellet
            variants={umbelletVariants}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          >
            <circle cx={ray.x} cy={ray.y} r="1.7" fill="currentColor" fillOpacity="0.2" strokeWidth="0.9" />
            <circle cx={ray.x} cy={ray.y} r="0.6" fill="currentColor" stroke="none" />
            <circle cx={ray.x - 2.1} cy={ray.y - 0.2} r="0.45" fill="currentColor" stroke="none" />
            <circle cx={ray.x + 2.1} cy={ray.y - 0.2} r="0.45" fill="currentColor" stroke="none" />
            <circle cx={ray.x} cy={ray.y - 2.3} r="0.45" fill="currentColor" stroke="none" />
          </motion.g>
        </motion.g>
      ))}
    </svg>
  );
}
