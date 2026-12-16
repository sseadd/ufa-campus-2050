import { motion } from 'framer-motion';
import { Compass, Sprout } from 'lucide-react';
import type { EraMode } from '../types/campus';

const ERA_OPTIONS: ReadonlyArray<{
  value: EraMode;
  prefix: string;
  Icon: typeof Compass;
}> = [
  { value: '2026', prefix: 'Сегодня', Icon: Compass },
  { value: '2050', prefix: 'Будущее', Icon: Sprout },
];

const CAPSULE_SPRING = { type: 'spring', stiffness: 460, damping: 30, mass: 0.7 } as const;
const TAP_SPRING = { type: 'spring', stiffness: 520, damping: 32 } as const;

const CAPSULE_CLASS: Record<EraMode, string> = {
  '2026':
    'bg-[linear-gradient(135deg,#3B82F6_0%,#2563EB_48%,#1D4ED8_100%)] shadow-[0_6px_18px_-4px_rgba(37,99,235,0.6),inset_0_1px_0_rgba(255,255,255,0.32)]',
  '2050':
    'bg-[linear-gradient(135deg,#34D399_0%,#10B981_48%,#047857_100%)] shadow-[0_6px_18px_-4px_rgba(16,185,129,0.65),inset_0_1px_0_rgba(255,255,255,0.35)]',
};

interface EraSwitchProps {
  era: EraMode;
  onChange: (era: EraMode) => void;
  idSuffix: string;
}

export function EraSwitch({ era, onChange, idSuffix }: EraSwitchProps) {
  return (
    <div
      data-era-switch
      role="radiogroup"
      aria-label="Машина времени — эпоха"
      title="Машина времени"
      className="relative flex h-11 items-center rounded-2xl border border-slate-200/80 bg-slate-100/70 p-1 shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] lg:h-12"
    >
      {ERA_OPTIONS.map((option) => {
        const selected = option.value === era;
        const isFuture = option.value === '2050';
        const { Icon } = option;

        return (
          <motion.button
            key={option.value}
            data-era-option
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            whileTap={{ scale: 0.96 }}
            transition={TAP_SPRING}
            className={`relative z-10 inline-flex h-9 items-center justify-center gap-1.5 rounded-[11px] px-2.5 text-[11.5px] font-semibold whitespace-nowrap transition-colors duration-200 lg:h-10 lg:gap-2 lg:px-3.5 lg:text-[13px] ${
              selected ? 'text-white' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {selected && isFuture && (
              <>
                <motion.span
                  data-era-halo
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1.5 -z-20 rounded-[15px] bg-emerald-400/50 blur-md"
                  animate={{ opacity: [0.45, 0.85, 0.45], scale: [0.97, 1.04, 0.97] }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                />
                <motion.span
                  data-era-halo-2
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1 -z-20 rounded-[14px] border border-emerald-300/70"
                  animate={{ opacity: [0.2, 0.75, 0.2], scale: [0.98, 1.05, 0.98] }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
                />
              </>
            )}
            {selected && (
              <motion.span
                data-era-capsule
                layoutId={`era-capsule-${idSuffix}`}
                transition={CAPSULE_SPRING}
                className={`absolute inset-0 -z-10 rounded-[11px] ${CAPSULE_CLASS[option.value]}`}
              />
            )}
            <motion.span
              key={`${option.value}-icon`}
              aria-hidden="true"
              className="relative inline-flex"
              initial={{ scale: 0.6, rotate: isFuture ? -24 : 24, opacity: 0.5 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 16 }}
            >
              <Icon size={14} strokeWidth={2.2} />
            </motion.span>
            <span>
              <span className="hidden lg:inline">{option.prefix} · </span>
              <span className="font-mono">{option.value}</span>
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
