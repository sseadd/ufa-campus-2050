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

interface EraSwitchProps {
  era: EraMode;
  onChange: (era: EraMode) => void;
  idSuffix: string;
  expanded?: boolean;
}

export function EraSwitch({ era, onChange, idSuffix, expanded = false }: EraSwitchProps) {
  return (
    <div
      data-era-switch
      role="radiogroup"
      aria-label="Машина времени — эпоха"
      title="Машина времени"
      className={`relative ${expanded ? 'flex' : 'grid grid-cols-2 grid-rows-1'} h-10 items-center rounded-2xl border border-slate-200/80 bg-slate-100/70 p-1 shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)]`}
    >
      {!expanded && <span data-era-capsule aria-hidden="true"
        className="pointer-events-none absolute top-[3px] left-1 h-8 w-[calc(50%-4px)] rounded-[11px] transition-transform duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        style={{ transform: `translateX(${era === '2050' ? 100 : 0}%)` }} />}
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
            aria-label={expanded && isFuture ? 'Уфа 2050 · Будущее' : `${option.prefix} · ${option.value}`}
            onClick={() => onChange(option.value)}
            whileTap={expanded ? { scale: 0.96 } : undefined}
            transition={TAP_SPRING}
            className={`relative z-10 inline-flex h-8 items-center justify-center gap-1.5 rounded-[11px] px-2.5 text-[12.5px] font-semibold whitespace-nowrap transition-colors duration-200 sm:px-3 sm:text-[13px] ${
              selected ? 'text-white' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {expanded && selected && (
              <motion.span
                data-era-capsule
                layoutId={`era-capsule-${idSuffix}`}
                transition={CAPSULE_SPRING}
                className="absolute inset-0 -z-10 rounded-[11px]"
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
              <Icon size={15} strokeWidth={2.2} />
            </motion.span>
            <span>
              {expanded && (isFuture ? 'Уфа ' : 'Сегодня · ')}
              <span className="font-mono">{option.value}</span>
              {expanded && isFuture && ' · Будущее'}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
