import { motion, type Variants } from 'framer-motion';

const RAY_COUNT = 7;
const CENTER_X = 20;
const CENTER_Y = 19;
const RAY_LENGTH = 12.5;
const SPREAD_DEG = 25;

const RAYS = Array.from({ length: RAY_COUNT }, (_, index) => {
  const offset = index - (RAY_COUNT - 1) / 2;
  const angle = (-90 + offset * SPREAD_DEG) * (Math.PI / 180);
  return {
    index,
    offset,
    x: CENTER_X + Math.cos(angle) * RAY_LENGTH,
    y: CENTER_Y + Math.sin(angle) * RAY_LENGTH,
  };
});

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

const SVG_ORIGIN = { transformBox: 'view-box', transformOrigin: `${CENTER_X}px ${CENTER_Y}px` } as const;

export function KuraiLogo() {
  return (
    <svg
      data-kurai-logo
      viewBox="0 0 40 48"
      className="h-10 w-9 shrink-0 overflow-visible text-accent-strong"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path data-kurai-leaf d="M20 45C19 41 13 40 8.5 31.5C14.5 33 18.5 36 20 41" strokeWidth="1.3" fill="currentColor" fillOpacity="0.14" />
      <path data-kurai-leaf d="M20 45C21 40 27 38.5 32 29.5C25.5 31 21.5 34.5 20 40" strokeWidth="1.3" fill="currentColor" fillOpacity="0.14" />
      <path data-kurai-stem d="M20 46V19.5" strokeWidth="1.6" />
      <circle cx={CENTER_X} cy={CENTER_Y} r="1.5" fill="currentColor" stroke="none" />
      {RAYS.map((ray) => (
        <motion.g
          key={ray.index}
          data-kurai-ray
          custom={ray.offset}
          variants={rayVariants}
          style={SVG_ORIGIN}
        >
          <line x1={CENTER_X} y1={CENTER_Y} x2={ray.x} y2={ray.y} strokeWidth="1" />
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
