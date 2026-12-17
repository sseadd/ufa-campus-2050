import {
  memo,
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
  Html,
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
import { useInView, useReducedMotion } from 'framer-motion';
import { Box, Building2, Layers, Mouse, Pause, Play, X } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { buildLandscape, buildTower, petals, ROOF, type Petal } from './campusGeometry';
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
      <mesh geometry={site.water}>
        <meshStandardMaterial vertexColors roughness={0.19} metalness={0.15} />
      </mesh>
      <mesh geometry={site.windows} receiveShadow>
        <meshStandardMaterial color={winter ? '#516c80' : '#42617a'} roughness={0.21} side={DoubleSide} />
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
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial flatShading />
      </instancedMesh>
    </>
  );
});

type TowerProps = Season & {
  petal: Petal;
  active: boolean;
  onHover: (p: Petal | null) => void;
  onSelect: (p: Petal) => void;
};

function Tower({ petal, active, winter, future, onHover, onSelect }: TowerProps) {
  const { x, z, angle, tower } = petal;
  const shape = useMemo(() => buildTower(tower), [tower]);
  useOwnedGeometry(shape);
  const accent = future ? '#10B981' : '#2563EB';
  return (
    <group position={[x, ROOF, z]} rotation-y={-angle}>
      <mesh geometry={shape.core} castShadow receiveShadow>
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
      <group
        onPointerOver={(e) => {
          e.stopPropagation();
          if (!e.buttons && e.pointerType !== 'touch') onHover(petal);
        }}
        onPointerOut={() => onHover(null)}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta < 5) onSelect(petal);
        }}
      >
        <mesh geometry={shape.shell} receiveShadow>
          <meshPhysicalMaterial
            vertexColors
            color={winter ? '#BAE6FD' : '#E0F2FE'}
            transmission={0.35}
            roughness={0.15}
            thickness={0.01}
            ior={1.47}
            emissive={active ? accent : '#BAE6FD'}
            emissiveIntensity={active ? 0.26 : winter ? 0.21 : 0}
          />
        </mesh>
        <mesh geometry={shape.frame} receiveShadow>
          <meshStandardMaterial
            vertexColors
            roughness={0.39}
            side={DoubleSide}
            emissive={accent}
            emissiveIntensity={active ? 0.36 : 0}
          />
        </mesh>
      </group>
      {(future || active) && (
        <mesh geometry={shape.energy}>
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
      )}
    </group>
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
        shadow-mapSize={[1536, 1536]}
        shadow-normalBias={0.012}
        shadow-bias={-0.00015}
        shadow-radius={3}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-camera-far={22}
      />
      <Environment frames={1} resolution={64} environmentIntensity={0.48}>
        <color attach="background" args={['#7b94b2']} />
        <Lightformer position={[0, 5, 0]} scale={[12, 10]} intensity={1.1} />
        <Lightformer position={[-4, 2, 3]} scale={[1.5, 7]} intensity={3.4} />
        <Lightformer position={[5, 1, -4]} scale={[3, 6]} intensity={2.2} />
      </Environment>
      <BakeShadows />
      <ContactShadows
        frames={1}
        position={[0, -0.61, 0]}
        color="#233c59"
        opacity={0.34}
        scale={11}
        blur={4}
        far={1.8}
        resolution={512}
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
      : Math.max(high ? 23.6 : 19.5, 19.5 / aspect);
    if (tower) {
      f.target.set(tower.x, ROOF + tower.tower.heightUnits * 0.58, tower.z);
    } else f.target.set(0, high ? 0.52 : 0.86, 0);
    f.origin.copy(orbit.target);
    f.from.setFromVector3(camera.position.clone().sub(orbit.target));
    // У боковых лепестков взгляд из двора перекрывается противоположным крылом.
    let angle = high ? -0.14 : 0.18;
    if (tower && tower.angle !== 0) {
      angle = Math.sign(tower.angle) * (Math.abs(tower.angle) > 1 ? 1.12 : -0.17);
    }
    const turn = MathUtils.euclideanModulo(angle - f.from.theta + Math.PI, 2 * Math.PI) - Math.PI;
    f.to.set(distance, tower ? 1.27 : high ? 0.32 : 1.18, f.from.theta + turn);
    f.time = initialized.current && !reduced ? 0 : 1;
    if (f.time === 1) {
      orbit.target.copy(f.target);
      camera.position.setFromSpherical(f.to).add(f.target);
      orbit.update();
    }
    initialized.current = true;
    idle.current = 0;
  }, [view, aspect, camera, reduced]);

  useFrame((_, dt) => {
    const orbit = controls.current!;
    const f = flight.current;
    if (!moving.current && !paused) idle.current += dt;
    orbit.autoRotate = !moving.current && !paused && idle.current > 4 && view.mode !== 'tower';
    orbit.autoRotateSpeed = 0.16 * Math.min(3, dt * 60);
    if (f.time >= 1) return;
    f.time = Math.min(1, f.time + dt / 1.05);
    const t = MathUtils.smootherstep(f.time, 0, 1);
    orbit.target.lerpVectors(f.origin, f.target, t);
    f.current.set(
      MathUtils.lerp(f.from.radius, f.to.radius, t),
      MathUtils.lerp(f.from.phi, f.to.phi, t),
      MathUtils.lerp(f.from.theta, f.to.theta, t),
    );
    camera.position.setFromSpherical(f.current).add(orbit.target);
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

const projected = new Vector3();
const floorPlural = new Intl.PluralRules('ru');
function TowerCard({ petal, pinned, close }: { petal: Petal; pinned: boolean; close: () => void }) {
  const { tower, x, z } = petal;
  const { floors } = tower;
  const plural = floorPlural.select(floors);
  const ending = plural === 'one' ? 'этаж' : plural === 'few' ? 'этажа' : 'этажей';
  return (
    <Html
      position={[x, ROOF + tower.heightUnits * 0.76, z]}
      zIndexRange={[9, 8]}
      wrapperClass="pointer-events-none"
      calculatePosition={(object, camera, size) => {
        const p = object.getWorldPosition(projected).project(camera);
        const left = (size.width * (1 + p.x)) / 2;
        const top = (size.height * (1 - p.y)) / 2;
        if (size.width < 570) return [(size.width - 252) / 2, size.height - (pinned ? 173 : 230)];
        const rightHalf = pinned ? x < 0 : left > size.width / 2;
        return [
          MathUtils.clamp(left + (rightHalf ? -345 : 93), 14, size.width - 266),
          MathUtils.clamp(top - 52, 80, size.height - 225),
        ];
      }}
    >
      <div
        role="status"
        className={`${glass} w-[252px] rounded-2xl p-4 text-[13px] leading-snug text-ink-muted`}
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
    </Html>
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

export default function CampusModel3D({ ref }: { ref?: Ref<{ reset: () => void }> }) {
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
        dpr={[1, 1.75]}
        frameloop={visible ? 'always' : 'never'}
        onCreated={({ gl }) => {
          gl.transmissionResolutionScale = 0.65;
        }}
        onPointerMissed={(e) => {
          if (selected && e.type === 'click') reset();
        }}
      >
        <ContextGuard />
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
        {petals.map((p) => (
          <Tower
            key={p.tower.id}
            petal={p}
            active={p === active || p === hover}
            winter={winterEnabled}
            future={future}
            onHover={setHover}
            onSelect={(petal) => go({ mode: 'tower', petal })}
          />
        ))}
        {future && <CampusFuture paused={paused} />}
        {active && <TowerCard petal={active} pinned={active === selected} close={reset} />}
      </Canvas>
      <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-center justify-between gap-2 @min-[500px]:inset-x-5 @min-[500px]:top-5">
        <div
          className={`${glass} flex min-h-9 items-center gap-2 rounded-xl px-3 text-[11px] font-medium tracking-[-0.01em] text-slate-700 @min-[520px]:text-xs`}
        >
          <span className="size-1.5 rounded-full bg-accent ring-4 ring-accent-soft" />
          Архитектурный макет · Цветок курая
        </div>
        <div
          role="group"
          aria-label="Ракурсы камеры"
          className={`${glass} pointer-events-auto ml-auto flex gap-1 rounded-xl p-1`}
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
        </div>
      </div>
      <div
        className={`pointer-events-none absolute inset-x-3 bottom-4 z-10 items-center gap-2 @min-[500px]:inset-x-5 @min-[500px]:bottom-5 ${selected ? 'hidden @min-[570px]:flex' : 'flex'}`}
      >
        <button
          type="button"
          title={paused ? 'Возобновить движение' : 'Остановить движение'}
          aria-label={paused ? 'Возобновить движение' : 'Остановить движение'}
          onClick={() => setMotionOverride(!paused)}
          className={`${glass} pointer-events-auto grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl text-slate-600 hover:text-accent-ink`}
        >
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
        <div
          className={`${glass} flex min-h-10 items-center gap-2 rounded-xl px-3 py-2 text-[11px] leading-snug font-medium text-slate-600 @min-[560px]:text-xs`}
        >
          <Mouse size={16} aria-hidden className="hidden shrink-0 @min-[520px]:block" />
          <span className="hidden @min-[500px]:inline">
            Вращайте и приближайте мышкой · Кликните по башне для осмотра
          </span>
          <span className="@min-[500px]:hidden">
            Вращайте и приближайте пальцами · Нажмите на башню для осмотра
          </span>
        </div>
      </div>
      <div className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:inset-x-4 focus-within:top-24 focus-within:z-20 focus-within:flex focus-within:flex-wrap focus-within:gap-2 focus-within:rounded-xl focus-within:bg-white focus-within:p-3">
        {petals.map((p) => (
          <button
            type="button"
            key={p.tower.id}
            className="p-1 text-sm"
            onClick={() => go({ mode: 'tower', petal: p })}
          >
            {p.tower.name}
          </button>
        ))}
      </div>
    </div>
  );
}
