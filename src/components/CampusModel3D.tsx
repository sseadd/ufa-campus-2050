import {
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type Ref,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  BakeShadows,
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
} from '@react-three/drei';
import {
  BufferGeometry,
  Color,
  DoubleSide,
  InstancedMesh,
  MathUtils,
  Object3D,
  Spherical,
  Vector3,
} from 'three';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { Box, Building2, ChevronDown, Layers, Pause, Play, X } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { buildLandscape, buildTowers, petals, ROOF, type Petal } from './campusGeometry';
import { CampusFuture } from './CampusFuture';

const views = [
  { id: 'overview', label: 'Общий план', icon: Box },
  { id: 'above', label: 'С высоты птичьего полёта', icon: Layers },
  { id: 'alpha', label: 'Башня Альфа', icon: Building2 },
] as const;
type View = { mode: 'overview' | 'above' } | { mode: 'tower'; petal: Petal };
type Season = { winter: boolean; future: boolean };
const glass =
  'glass-panel border border-slate-200/80 bg-white/85 shadow-[0_3px_12px_rgba(15,23,42,0.05)] backdrop-blur-md';

// Геометрии в props создаются вне R3F. Материалы и примитивы JSX освобождает сам Canvas.
function useOwnedGeometry(buffers: Record<string, unknown>) {
  useEffect(
    () => () => {
      for (const item of Object.values(buffers)) {
        if (item instanceof BufferGeometry) item.dispose();
        if (Array.isArray(item)) {
          for (const part of item) if (part instanceof BufferGeometry) part.dispose();
        }
      }
    },
    [buffers],
  );
}

const Landscape = memo(function Landscape({ winter }: { winter: boolean }) {
  const site = useMemo(() => buildLandscape(), []);
  useOwnedGeometry(site);
  const foliage = useRef<InstancedMesh>(null);
  const trunks = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const leaves = foliage.current!,
      stems = trunks.current!;
    const tree = new Object3D();
    const greens = ['#39795a', '#588c4a', '#829d45', '#6d9f59', '#91b967'].map((c) => new Color(c));
    const snow = new Color('#f4fbff');
    site.trees.forEach(({ x, y, z, size, leaf }, i) => {
      tree.position.set(x, y + size * 0.24, z);
      tree.scale.set(size * 0.042, size * 0.49, size * 0.042);
      tree.updateMatrix();
      stems.setMatrixAt(i, tree.matrix);
      tree.position.y = y + size * 0.68;
      tree.scale.set(size * 0.31, size * (leaf % 2 ? 0.35 : 0.49), size * 0.33);
      tree.rotation.y = i * 2.4;
      tree.updateMatrix();
      leaves.setMatrixAt(i, tree.matrix);
      leaves.setColorAt(i, winter ? greens[leaf].clone().lerp(snow, 0.77) : greens[leaf]);
    });
    stems.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = true;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  }, [site, winter]);
  return (
    <>
      <mesh geometry={site.base} castShadow receiveShadow>
        <meshStandardMaterial vertexColors side={DoubleSide} />
      </mesh>
      <mesh geometry={site.lawn} receiveShadow>
        <meshStandardMaterial
          key={String(winter)}
          vertexColors={!winter}
          color={winter ? '#f3faff' : '#ffffff'}
        />
      </mesh>
      <mesh geometry={site.fins} receiveShadow>
        <meshStandardMaterial vertexColors metalness={0.66} roughness={0.3} side={DoubleSide} />
      </mesh>
      <mesh geometry={site.windows} receiveShadow>
        <meshStandardMaterial color={winter ? '#586e80' : '#3e4143'} metalness={0.55} roughness={0.21} side={DoubleSide} />
      </mesh>
      <mesh geometry={site.glow}>
        <meshStandardMaterial
          color={winter ? '#ffd899' : '#92afbb'}
          emissive="#F59E0B"
          emissiveIntensity={winter ? 1.65 : 0.07}
        />
      </mesh>
      <instancedMesh ref={trunks} args={[undefined, undefined, site.trees.length]}>
        <cylinderGeometry args={[0.7, 1, 1, 5]} />
        <meshStandardMaterial color="#735341" />
      </instancedMesh>
      <instancedMesh ref={foliage} args={[undefined, undefined, site.trees.length]} castShadow receiveShadow>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial flatShading />
      </instancedMesh>
    </>
  );
});

type TowerProps = Season & {
  active: Petal | null;
  hover: Petal | null;
  onHover: (p: Petal | null) => void;
  onSelect: (p: Petal) => void;
};

function Towers({ active, hover, winter, future, onHover, onSelect }: TowerProps) {
  const shape = useMemo(() => buildTowers(), []);
  useOwnedGeometry(shape);
  const accent = future ? '#10B981' : '#2563EB';
  return (
    <>
      <mesh geometry={shape.core}>
        <meshStandardMaterial vertexColors roughness={0.32} />
      </mesh>
      <mesh geometry={shape.lights} renderOrder={1}>
        <meshStandardMaterial
          transparent
          depthWrite={false}
          opacity={winter ? 0.94 : 0.26}
          color="#ffc475"
          emissive="#F59E0B"
          emissiveIntensity={winter ? 1.65 : 0.27}
        />
      </mesh>
      <mesh geometry={shape.frame} receiveShadow>
        <meshStandardMaterial vertexColors metalness={0.44} roughness={0.27} side={DoubleSide} />
      </mesh>
      {petals.map((petal, i) => {
        const highlighted = active === petal || hover === petal;
        return (
        <mesh key={petal.tower.id} geometry={shape.shells[i]} castShadow receiveShadow
          onPointerOver={(e) => {
            e.stopPropagation();
            if (!e.buttons && e.pointerType !== 'touch') onHover(petal);
          }}
          onPointerOut={() => onHover(null)}
          onClick={(e) => {
            e.stopPropagation();
            if (e.delta < 5) onSelect(petal);
          }}>
          <meshPhysicalMaterial
            vertexColors
            color={winter ? '#BAE6FD' : '#E0F2FE'}
            transmission={0.35}
            roughness={0.15}
            metalness={0.46}
            envMapIntensity={1.35}
            thickness={0.01}
            ior={1.47}
            emissive={highlighted ? accent : '#BAE6FD'}
            emissiveIntensity={highlighted ? 0.39 : winter ? 0.21 : 0}
          />
        </mesh>
        );
      })}
      {future && (
        <mesh geometry={shape.energy}>
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
      )}
    </>
  );
}

const Studio = memo(function Studio() {
  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight
        position={[-5, 8, 4]}
        intensity={1.4}
        color="#fff5e3"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-normalBias={0.012}
        shadow-bias={-0.00015}
        shadow-radius={3}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-camera-far={22}
      />
      <Environment frames={1} resolution={128} environmentIntensity={0.62}>
        <color attach="background" args={['#70849c']} />
        <Lightformer position={[0, 5, 0]} scale={[14, 12]} intensity={1.25} />
        <Lightformer position={[-4, 2, 3]} scale={[1.5, 7]} intensity={4.1} />
        <Lightformer position={[5, 1, -4]} scale={[3, 6]} intensity={2.6} />
        <Lightformer position={[1, 1.4, 5]} scale={[8, 1.85]} intensity={2} color="#ffebc8" />
        <Lightformer position={[0, -3, 0]} scale={[13, 13]} intensity={0.26} color="#819483" />
      </Environment>
      <BakeShadows />
      <ContactShadows
        frames={1}
        position={[0, -0.4, 0]}
        color="#233c59"
        opacity={0.34}
        scale={11}
        blur={4}
        far={1.8}
        resolution={256}
      />
    </>
  );
});

function CameraRig({
  view,
  paused,
  reduced,
  onDrag,
}: {
  view: View;
  paused: boolean;
  reduced: boolean;
  onDrag: () => void;
}) {
  const camera = useThree((s) => s.camera);
  const aspect = useThree((s) => s.size.width / s.size.height);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const idle = useRef(0);
  const moving = useRef(false);
  const initialized = useRef(false);
  const flight = useRef({
    from: new Spherical(),
    to: new Spherical(),
    current: new Spherical(),
    origin: new Vector3(),
    target: new Vector3(),
    time: 1,
  });
  useLayoutEffect(() => {
    const orbit = controls.current!;
    const f = flight.current;
    const tower = view.mode === 'tower' ? view.petal : null;
    const high = view.mode === 'above';
    const distance = tower
      ? Math.max(7.6, (tower.tower.heightUnits + 1.5) * 2.35, 7 / aspect)
      : Math.max(high ? 23.6 : 19.5, 20.2 / aspect);
    if (tower) {
      f.target.set(tower.x, ROOF + tower.tower.heightUnits * 0.58, tower.z);
    } else f.target.set(0, high ? 0.52 : 1.07, 0);
    f.origin.copy(orbit.target);
    f.from.setFromVector3(camera.position.clone().sub(orbit.target));
    // У боковых лепестков взгляд из двора перекрывается противоположным крылом.
    let angle = high ? -0.14 : 0.18;
    if (tower && tower.angle !== 0) {
      angle = Math.sign(tower.angle) * (Math.abs(tower.angle) > 1 ? 1.45 : -0.17);
    }
    const turn = MathUtils.euclideanModulo(angle - f.from.theta + Math.PI, 2 * Math.PI) - Math.PI;
    f.to.set(distance, tower ? 1.27 : high ? 0.32 : 1.24, f.from.theta + turn);
    f.time = initialized.current && !reduced ? 0 : 1;
    if (f.time === 1) {
      orbit.target.copy(f.target);
      camera.position.setFromSpherical(f.to).add(f.target);
      orbit.update();
    }
    initialized.current = true;
    idle.current = 0;
  }, [view, aspect, camera, reduced]);

  useFrame(({ invalidate }, dt) => {
    const orbit = controls.current!;
    const f = flight.current;
    if (!moving.current && !paused) idle.current += dt;
    orbit.autoRotate = !moving.current && !paused && idle.current > 4 && view.mode !== 'tower';
    orbit.autoRotateSpeed = 0.16 * Math.min(3, dt * 60);
    if (f.time >= 1) return;
    f.time = Math.min(1, f.time + Math.min(dt, 0.06) / 1.05);
    const t = MathUtils.smootherstep(f.time, 0, 1);
    orbit.target.lerpVectors(f.origin, f.target, t);
    f.current.set(
      MathUtils.lerp(f.from.radius, f.to.radius, t),
      MathUtils.lerp(f.from.phi, f.to.phi, t),
      MathUtils.lerp(f.from.theta, f.to.theta, t),
    );
    camera.position.setFromSpherical(f.current).add(orbit.target);
    invalidate();
  }, -2);

  return (
    <OrbitControls
      ref={controls}
      enableDamping
      dampingFactor={0.095}
      enablePan={false}
      zoomSpeed={0.65}
      rotateSpeed={0.65}
      minDistance={view.mode === 'tower' ? 6.1 : 5.3}
      maxDistance={Math.max(27, 23 / aspect)}
      minPolarAngle={0.1}
      maxPolarAngle={1.43}
      onStart={() => {
        moving.current = true;
        flight.current.time = 1;
        idle.current = 0;
        onDrag();
      }}
      onEnd={() => {
        moving.current = false;
        idle.current = 0;
      }}
    />
  );
}

const floorPlural = new Intl.PluralRules('ru');
function TowerCard({ petal, pinned, close }: { petal: Petal; pinned: boolean; close: () => void }) {
  const { tower } = petal;
  const { floors } = tower;
  const plural = floorPlural.select(floors);
  const ending = plural === 'one' ? 'этаж' : plural === 'few' ? 'этажа' : 'этажей';
  return (
      <div
        role="status"
        className={`${glass} relative col-start-1 row-start-1 max-h-[154px] w-full min-w-0 max-w-[252px] justify-self-end overflow-y-auto overscroll-contain rounded-2xl p-3 text-[13px] leading-snug text-ink-muted [overflow-wrap:anywhere] @min-[570px]:col-start-2 @min-[570px]:max-h-[240px] @min-[570px]:p-4 ${pinned ? 'pointer-events-auto' : ''}`}
      >
        {pinned && (
          <button
            type="button"
            aria-label="Закрыть карточку башни"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              close();
            }}
            className="pointer-events-auto absolute top-1 right-1 grid size-9 cursor-pointer place-items-center rounded-xl hover:bg-slate-100"
          >
            <X size={16} />
          </button>
        )}
        <div className="pr-5 text-base font-semibold text-ink">{tower.name}</div>
        <div className="mt-0.5 font-mono text-xs font-semibold text-accent-ink">
          {floors} {ending}
        </div>
        <p className="mt-2">{tower.profile}</p>
        {!!tower.universities.length && (
          <p className="mt-2 font-semibold text-ink">{tower.universities.join(' · ')}</p>
        )}
      </div>
  );
}

const upgrades = [
  {
    title: 'Энергогенерирующие фасады 7 башен',
    text: 'Прозрачные солнечные панели и вертикальное озеленение лепестков покрывают до 65% потребностей квартала в электроэнергии.',
  },
  {
    title: 'Парящие стеклянные скай-мостики',
    text: 'Тёплые крытые галереи связывают корпуса на высоте. Между лабораториями можно пройти без ступеней в любую погоду.',
  },
  {
    title: 'Солнечный купол дрон-порта на башне «Альфа»',
    text: 'На крыше 29-этажной башни работает автономная посадочная площадка для экспресс-доставки и мониторинга БАС.',
  },
];

function Transformation({ reduced }: { reduced: boolean }) {
  const [open, setOpen] = useState(true);
  return (
    <motion.aside
      aria-label="Трансформация кампуса · 2050"
      initial={{ opacity: 0, y: reduced ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: reduced ? 0 : 8 }}
      transition={{ duration: reduced ? 0 : 0.22 }}
      className={`${glass} pointer-events-auto col-start-1 row-start-2 flex max-h-[158px] w-full min-w-0 max-w-[344px] flex-col overflow-hidden rounded-2xl [overflow-wrap:anywhere] @min-[570px]:row-start-1 @min-[570px]:max-h-[330px]`}
    >
      <button type="button" aria-expanded={open} onClick={() => setOpen(value => !value)}
        className="flex shrink-0 cursor-pointer items-center justify-between gap-1 px-3.5 py-3 text-left text-[13px] leading-tight font-semibold text-ink focus-visible:-outline-offset-2">
        <span>Трансформация кампуса · <span className="font-mono text-emerald-700">2050</span></span>
        <ChevronDown size={16} className={`shrink-0 text-slate-600 motion-safe:transition-transform ${open ? '' : 'rotate-180'}`} aria-hidden />
      </button>
      {open && (
        <ul tabIndex={0} aria-label="Изменения к 2050 году"
          className="min-h-0 divide-y divide-slate-200/80 overflow-y-auto overscroll-contain border-t border-slate-200/80 px-3.5 pb-1 text-xs leading-[1.4] text-ink-muted focus-visible:-outline-offset-2">
          {upgrades.map(({ title, text }) => (
            <li key={title} className="py-2">
              <h3 className="mb-0.5 font-semibold text-ink">{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      )}
    </motion.aside>
  );
}

function ContextGuard() {
  const canvas = useThree((s) => s.gl.domElement);
  const [lost, setLost] = useState(false);
  useEffect(() => {
    const handleLoss = () => setLost(true);
    canvas.addEventListener('webglcontextlost', handleLoss);
    return () => canvas.removeEventListener('webglcontextlost', handleLoss);
  }, [canvas]);
  if (lost) throw new Error('Потерян контекст WebGL');
  return null;
}

function SceneReady({ onReady }: { onReady?: () => void }) {
  const reported = useRef(false);
  const onReadyRef = useRef(onReady);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  const report = useCallback(() => {
    if (reported.current) {
      return;
    }
    reported.current = true;
    onReadyRef.current?.();
  }, []);

  useFrame(report);

  // Страховка для кадра, который не придёт при frameloop="never" (карточка вне экрана).
  useEffect(() => {
    let innerFrameId = 0;
    const outerFrameId = window.requestAnimationFrame(() => {
      innerFrameId = window.requestAnimationFrame(report);
    });
    return () => {
      window.cancelAnimationFrame(outerFrameId);
      window.cancelAnimationFrame(innerFrameId);
    };
  }, [report]);

  return null;
}

export default function CampusModel3D({
  ref,
  onReady,
}: {
  ref?: Ref<{ reset: () => void }>;
  onReady?: () => void;
}) {
  const { era, winterEnabled } = useCampus();
  const reduced = !!useReducedMotion();
  const container = useRef<HTMLDivElement>(null);
  const visible = useInView(container, { initial: true });
  const [motionOverride, setMotionOverride] = useState<boolean>();
  const paused = motionOverride ?? reduced;
  const [view, setView] = useState<View>({ mode: 'overview' });
  const [hover, setHover] = useState<Petal | null>(null);
  const [manual, setManual] = useState(false);
  const selected = view.mode === 'tower' ? view.petal : null;
  const active = selected ?? hover;
  const future = era === '2050';
  function go(next: View) {
    setManual(false);
    setHover(null);
    setView(next);
  }
  const reset = () => go({ mode: 'overview' });
  useImperativeHandle(ref, () => ({ reset }));

  return (
    <div
      ref={container}
      className="@container relative h-full bg-[linear-gradient(160deg,#eff6fc_0%,#fff_57%,#f1f6fa_100%)]"
      onKeyDown={(e) => {
        if (e.key === 'Escape') reset();
      }}
    >
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(#789abe12_1px,transparent_1px),linear-gradient(90deg,#789abe12_1px,transparent_1px)] bg-size-[32px_32px] mask-[linear-gradient(to_bottom,#000,transparent_88%)]" />
      <Canvas
        className={hover ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'}
        camera={{ fov: 26, near: 0.35, far: 90, position: [4, 8, 15] }}
        shadows="percentage"
        dpr={[1, 1.4]}
        frameloop={!visible ? 'never' : paused || (selected && !future) ? 'demand' : 'always'}
        onCreated={({ gl }) => {
          gl.transmissionResolutionScale = 0.65 / gl.getPixelRatio();
        }}
        onPointerMissed={(e) => {
          if (selected && e.type === 'click') reset();
        }}
      >
        <ContextGuard />
        <SceneReady onReady={onReady} />
        <Studio />
        <CameraRig
          view={view}
          paused={paused || !!hover}
          reduced={reduced}
          onDrag={() => {
            setManual(true);
            setHover(null);
          }}
        />
        <Landscape winter={winterEnabled} />
        <Towers active={active} hover={hover} winter={winterEnabled} future={future}
          onHover={setHover} onSelect={(petal) => go({ mode: 'tower', petal })} />
        {future && <CampusFuture paused={paused} />}
      </Canvas>
      {/* Общий поток интерфейса: шапка, свободное место камеры и отдельные ячейки для карточек. */}
      <div className="pointer-events-none absolute inset-3 z-10 grid grid-rows-[auto_minmax(0,1fr)_auto] gap-2 @min-[570px]:inset-5">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
        <div
          className={`${glass} flex min-h-9 min-w-0 items-center gap-2 rounded-xl px-3 py-1 text-[11px] font-medium tracking-[-0.01em] text-slate-700 [overflow-wrap:anywhere] @min-[520px]:text-xs`}
        >
          <span className="size-1.5 shrink-0 rounded-full bg-accent ring-4 ring-accent-soft" />
          Архитектурный макет · Цветок курая
        </div>
        <div
          role="group"
          aria-label="Камера и движение"
          className={`${glass} pointer-events-auto ml-auto flex max-w-full flex-wrap gap-1 rounded-xl p-1`}
        >
          {views.map(({ id, label, icon: Icon }) => {
            const current = !manual && (view.mode === id || (id === 'alpha' && selected === petals[0]));
            return (
              <button
                type="button"
                key={id}
                title={label}
                aria-label={label}
                aria-pressed={current}
                onClick={() => go(id === 'alpha' ? { mode: 'tower', petal: petals[0] } : { mode: id })}
                className={`grid size-9 cursor-pointer place-items-center rounded-lg motion-safe:transition-transform active:scale-90 ${current ? 'bg-accent-soft text-accent-ink' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                <Icon size={18} aria-hidden strokeWidth={1.8} />
              </button>
            );
          })}
        <button
          type="button"
          title={paused ? 'Возобновить движение' : 'Остановить движение'}
          aria-label={paused ? 'Возобновить движение' : 'Остановить движение'}
          onClick={() => setMotionOverride(!paused)}
          className="grid size-9 cursor-pointer place-items-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-accent-ink"
        >
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
        </div>
      </div>
      <div className="row-start-2 min-h-0 self-start">
      <div className="sr-only focus-within:not-sr-only focus-within:pointer-events-auto focus-within:flex focus-within:gap-2 focus-within:overflow-x-auto focus-within:rounded-xl focus-within:bg-white focus-within:p-2">
        {petals.map((p) => (
          <button
            type="button"
            key={p.tower.id}
            className="shrink-0 p-1 text-sm"
            onClick={() => go({ mode: 'tower', petal: p })}
          >
            {p.tower.name}
          </button>
        ))}
      </div>
      </div>
      <div className="row-start-3 grid min-w-0 grid-cols-[minmax(0,1fr)] items-end gap-2 @min-[570px]:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] @min-[570px]:gap-3">
        <AnimatePresence>
          {future && <Transformation key="future" reduced={reduced} />}
        </AnimatePresence>
        {active && <TowerCard petal={active} pinned={!!selected} close={reset} />}
      </div>
      </div>
    </div>
  );
}
