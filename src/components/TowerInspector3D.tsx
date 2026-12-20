import { lazy, Suspense, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { ArrowDownUp, GraduationCap, MousePointer2, RotateCcw, Sparkles } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { ALPHA_TOWER, ALPHA_TOWER_LEVELS as levels } from '../data/campusData';
import type { AlphaLevelId, AlphaTowerLevel } from '../types/campus';
import { ModelErrorBoundary } from './ModelErrorBoundary';
import { SnowCap } from './WinterOverlay';

const AlphaScene = lazy(() => import('./tower/AlphaScene'));
const stops = Object.values(levels);

function altitude({ elevation: [lo, hi] }: AlphaTowerLevel) {
  return `+${lo}${lo === hi ? '' : `–${hi}`} м`;
}

function floors(level: AlphaTowerLevel) {
  return level.id === 'roof' ? `Крыша · ${level.floors[0]} этаж` : level.label;
}

function content(level: AlphaTowerLevel, future: boolean) {
  return future && level.futureContent ? level.futureContent : level;
}

function LevelCard({ level }: { level: AlphaTowerLevel }) {
  const { era, winterEnabled } = useCampus();
  const reduced = useReducedMotion();
  const info = content(level, era === '2050');
  return (
    <article id="tower-details" aria-live="polite" aria-atomic="true"
      className="relative grow rounded-3xl border border-border bg-card px-4 py-3.5 text-[14px] leading-[1.45] text-ink-muted shadow-(--card-shadow)">
      <SnowCap />
      <AnimatePresence key={era} initial={false} mode="wait">
        <motion.div key={level.id} initial={{opacity: 0, y: reduced ? 0 : 5}} animate={{opacity: 1, y: 0}}
          exit={{opacity: 0}} transition={{duration: reduced ? 0 : 0.11}}>
          <div className="font-mono text-xs font-semibold text-accent-ink">{altitude(level)} · {floors(level)}</div>
          <h3 className="mt-1 text-xl leading-tight font-bold tracking-tight text-ink">{info.title}</h3>
          <p className="mt-1.5">{info.role}</p>
          <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[13px] font-medium text-ink">
            {info.equipment.map(item => <li key={item} className="flex items-center gap-1.5">
              <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-accent" />{item}
            </li>)}
          </ul>
          <div className="mt-2.5 border-t border-border pt-2.5">
            <h4 className="mb-1 flex items-center gap-2 font-semibold text-ink">
              <GraduationCap aria-hidden size={19} className="shrink-0 text-accent-ink" />Для школьников 5–8 классов
            </h4>
            <p>{info.school}</p>
          </div>
          {era === '2050' && <div className="mt-2.5 border-t border-border pt-2.5">
            <h4 className="mb-1 flex items-center gap-2 font-semibold text-accent-ink">
              <Sparkles aria-hidden size={17} className={winterEnabled ? 'shrink-0 text-gold' : 'shrink-0'} />
              Модернизация яруса к 2050 году
            </h4>
            <p>{level.future2050}</p>
          </div>}
        </motion.div>
      </AnimatePresence>
    </article>
  );
}

function LiftPanel({ selected, onSelect }: { selected: AlphaLevelId; onSelect: (id: AlphaLevelId) => void }) {
  const { winterEnabled, era } = useCampus();
  return (
    <div className="relative rounded-3xl border border-border bg-card p-3 shadow-(--card-shadow)">
      <SnowCap />
      <h3 className="mb-1.5 flex items-center gap-2 px-1.5 font-semibold tracking-tight">
        <ArrowDownUp aria-hidden size={19} className="text-accent-ink" />Пульт-лифт башни «{ALPHA_TOWER.name}»
      </h3>
      <div className="relative grid gap-0.5 before:absolute before:inset-y-[12%] before:left-[25px] before:w-px before:bg-slate-300">
        {stops.map((level, index) => {
          const active = selected === level.id;
          const info = content(level, era === '2050');
          return (
            <button key={level.id} type="button" aria-pressed={active} aria-controls="tower-details"
              onClick={() => onSelect(level.id)}
              className="relative grid min-h-12 cursor-pointer grid-cols-[32px_1fr] items-center gap-x-2.5 rounded-xl border border-transparent px-2 py-1.5 text-left transition-colors hover:bg-slate-50 aria-pressed:border-accent aria-pressed:bg-accent-soft">
              <span className={`grid size-[34px] place-items-center rounded-xl border font-mono text-sm font-semibold ${active ? 'border-accent bg-accent-ink text-white' : 'border-border bg-white text-ink-muted'}`}>
                {String(stops.length-index).padStart(2,'0')}
              </span>
              <span className="grid grid-cols-[1fr_auto] items-baseline gap-x-2">
                <span className={`text-[14px] leading-tight font-semibold ${level.id !== 'roof' ? 'font-mono' : ''} ${active ? 'text-accent-ink' : 'text-ink'}`}>{info.label}</span>
                <span className={`font-mono text-xs font-semibold ${active ? 'text-accent-ink' : 'text-ink-muted'} ${active && winterEnabled ? 'underline decoration-gold decoration-2 underline-offset-4' : ''}`}>{altitude(level)}</span>
                <span className="col-span-2 mt-0.5 text-[13px] leading-tight text-ink-muted">{info.summary}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const loading = <div role="status" className="grid h-full place-items-center text-sm text-ink-muted">Загрузка модели башни…</div>;

export default function TowerInspector3D() {
  const { visualMode, era } = useCampus();
  const reduced = Boolean(useReducedMotion());
  const [selected, setSelected] = useState<AlphaLevelId>('labs');
  const [hovered, setHovered] = useState<AlphaLevelId | null>(null);
  const [view, setView] = useState({focus: false});
  const frame = useRef<HTMLDivElement>(null);
  const ready = useInView(frame, { once: true, margin: '350px 0px' });
  const select = (id: AlphaLevelId) => {
    setSelected(id);
    setHovered(null);
    setView({focus: true});
  };
  const shown = levels[hovered ?? selected];
  return (
    <div className="tower-layout mb-10 grid items-start gap-6 lg:grid-cols-12">
      <div ref={frame} className="relative h-[540px] lg:h-[580px] rounded-3xl border border-slate-200 bg-[#F8FAFC] overflow-hidden shadow-sm lg:col-span-7 lg:sticky lg:top-24">
        <ModelErrorBoundary fallback={<>
          <h3 className="text-xl font-semibold">3D-разрез недоступен</h3>
          <p role="status" className="text-ink-muted">Браузер не смог запустить WebGL. Выберите ярус на пульте, чтобы узнать об оборудовании и занятиях для школьников.</p>
        </>}>
          <div className="@container absolute inset-x-3 top-3 z-10 flex items-start justify-between gap-2 sm:inset-x-4 sm:top-4">
            <div className="pointer-events-none flex max-w-[340px] items-start gap-2 rounded-2xl border border-border bg-white/85 px-3 py-2 text-xs leading-relaxed text-ink-muted">
              <MousePointer2 aria-hidden size={16} className="mt-0.5 hidden shrink-0 text-accent-ink @min-[520px]:block" />
              <span className="hidden @min-[520px]:block">Перетаскивайте мышью для осмотра разреза · Нажмите на ярус или кнопку пульта</span>
              <span className="@min-[520px]:hidden">Поверните башню или выберите ярус</span>
            </div>
            <button type="button" className="flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-2xl border border-border bg-white/90 px-2.5 text-xs font-semibold shadow-sm backdrop-blur-md transition-colors hover:bg-accent-soft hover:text-accent-ink sm:px-3" onClick={() => { setHovered(null); setView({focus: false}); }}>
              <RotateCcw aria-hidden size={15} />Сбросить ракурс
            </button>
          </div>
          <div className={`absolute inset-x-0 top-20 bottom-11 sm:top-[76px] ${hovered ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'}`} onPointerLeave={() => setHovered(null)}>
            {ready && <Suspense fallback={loading}>
              <AlphaScene selected={levels[selected]} hovered={hovered} onHover={setHovered} onSelect={select}
                mode={visualMode} future={era === '2050'} reduced={reduced} view={view} />
            </Suspense>}
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-11 items-center justify-center gap-3 border-t border-border bg-white/90 px-3 font-mono text-xs font-semibold text-accent-ink">
            <span>{floors(shown)}</span><span className="h-3 w-px bg-slate-300" /><span>{altitude(shown)}</span>
          </div>
        </ModelErrorBoundary>
      </div>
      <div className="tower-controls flex min-w-0 flex-col gap-4 lg:col-span-5 lg:min-h-[580px]">
        <LiftPanel selected={selected} onSelect={select} />
        <LevelCard level={levels[selected]} />
      </div>
    </div>
  );
}
