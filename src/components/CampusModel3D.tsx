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
  type RefObject,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  BakeShadows,
  ContactShadows,
  Environment,
  Line,
  Lightformer,
  OrbitControls,
} from '@react-three/drei';
import {
  BufferGeometry,
  CapsuleGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PerspectiveCamera,
  Spherical,
  Vector3,
} from 'three';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { ArrowDown, Box, Building2, ChevronLeft, ChevronRight, Layers, Pause, Play, X } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { CAMPUS_ENGINEERING, type EngineeringTopic } from '../data/campusData';
import { buildLandscape, buildTowers, petals, ROOF, type Petal } from './campusGeometry';
import { CampusFuture } from './CampusFuture';

const views = [
  { id: 'overview', label: 'Общий план', icon: Box },
  { id: 'above', label: 'С высоты птичьего полёта', icon: Layers },
  { id: 'alpha', label: 'Башня Альфа', icon: Building2 },
] as const;
type Detail = EngineeringTopic | 'shuttle';
export interface CampusModelHandle {
  reset: () => void;
  inspect: (id: Detail) => void;
}
type View =
  | { mode: 'overview' | 'above' }
  | { mode: 'tower'; petal: Petal }
  | { mode: 'detail'; id: Detail };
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

const Landscape = memo(function Landscape({ winter, future }: Season) {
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
      // Вдоль трассы оставляем просвет для шаттла, перенося внутренний ряд на внешний уступ.
      const r = Math.hypot(x, z);
      const move = future && r > 3.4 && r < 3.8;
      const scale = move ? 3.89 / r : 1;
      const ground = move ? -0.19 : y;
      tree.position.set(x * scale, ground + size * 0.24, z * scale);
      tree.scale.set(size * 0.042, size * 0.49, size * 0.042);
      tree.updateMatrix();
      stems.setMatrixAt(i, tree.matrix);
      tree.position.y = ground + size * 0.68;
      tree.scale.set(size * 0.31, size * (leaf % 2 ? 0.35 : 0.49), size * 0.33);
      tree.rotation.y = i * 2.4;
      tree.updateMatrix();
      leaves.setMatrixAt(i, tree.matrix);
      leaves.setColorAt(i, winter ? greens[leaf].clone().lerp(snow, 0.77) : greens[leaf]);
    });
    stems.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = true;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  }, [site, winter, future]);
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
        <meshStandardMaterial
          color={winter ? '#586e80' : '#3e4143'}
          metalness={0.55}
          roughness={0.21}
          side={DoubleSide}
        />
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
      <instancedMesh
        ref={foliage}
        args={[undefined, undefined, site.trees.length]}
        castShadow
        receiveShadow
      >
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
  reduced: boolean;
};

// Обвязка повторяет наклон кровли. Линии не требуют второго прохода по всей сцене.
function TowerOutline({ petal, accent, reduced }: { petal: Petal; accent: string; reduced: boolean }) {
  const outline = useRef<ComponentRef<typeof Line>>(null);
  const points = useMemo(() => {
    const edge = (x: number, z: number) => new Vector3(x, petal.roofAt(z) + 0.01, z);
    const rim = [edge(0.38, 0.67), edge(-0.38, 0.67)];
    for (let i = 0; i <= 16; i++) {
      const angle = (Math.PI * i) / 16;
      rim.push(edge(-0.38 * Math.cos(angle), -0.28 - 0.38 * Math.sin(angle)));
    }
    const segments = rim.flatMap((point, i) => [point, rim[(i + 1) % rim.length]]);
    for (const index of [0, 1, 2, 10, 18]) {
      const top = rim[index];
      segments.push(top, new Vector3(top.x, 0.06, top.z));
    }
    return segments;
  }, [petal]);
  useFrame(({ invalidate }, dt) => {
    const line = outline.current;
    if (!line || line.material.opacity >= 0.99) return;
    line.material.opacity = reduced ? 1 : MathUtils.damp(line.material.opacity, 1, 10, Math.min(dt, 0.05));
    invalidate();
  });
  return (
    <Line
      ref={outline}
      segments
      points={points}
      position={[petal.x, ROOF, petal.z]}
      rotation-y={petal.yaw}
      color={accent}
      lineWidth={2.8}
      toneMapped={false}
      transparent
      opacity={0}
      depthWrite={false}
      raycast={() => null}
    />
  );
}

function Towers({ active, hover, winter, future, reduced, onHover, onSelect }: TowerProps) {
  const shape = useMemo(() => buildTowers(), []);
  useOwnedGeometry(shape);
  const accent = winter ? '#0284C7' : future ? '#10B981' : '#2563EB';
  const energy = useRef<MeshBasicMaterial>(null);
  useFrame(({ invalidate }, dt) => {
    const band = energy.current;
    if (!band || band.opacity === Number(future)) return;
    band.opacity = reduced
      ? Number(future)
      : MathUtils.damp(band.opacity, Number(future), 7, Math.min(dt, 0.05));
    if (Math.abs(band.opacity - Number(future)) < 0.005) band.opacity = Number(future);
    band.visible = band.opacity > 0;
    invalidate();
  });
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
          <mesh
            key={petal.tower.id}
            geometry={shape.shells[i]}
            castShadow
            receiveShadow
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
              emissiveIntensity={highlighted ? 0.2 : winter ? 0.21 : 0}
            />
          </mesh>
        );
      })}
      <mesh geometry={shape.energy}>
        <meshBasicMaterial
          ref={energy}
          color={winter ? '#F59E0B' : '#10B981'}
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {active && <TowerOutline key={active.tower.id} petal={active} accent={accent} reduced={reduced} />}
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

const ring = [...petals].sort((a, b) => a.angle - b.angle);

// Стойки шести пролётов и опоры озеленения семи фасадов собраны в два инстанса.
function FacadeDetails({ paused }: { paused: boolean }) {
  const frames = useRef<InstancedMesh>(null);
  const planters = useRef<InstancedMesh>(null);
  const reveal = useRef(0);
  useLayoutEffect(() => {
    const part = new Object3D();
    const frame = frames.current!;
    const plants = planters.current!;
    let count = 0;
    for (let i = 1; i < ring.length; i++) {
      const start = ring[i - 1],
        end = ring[i];
      const dx = end.x - start.x,
        dz = end.z - start.z;
      part.rotation.y = -Math.atan2(dz, dx);
      part.scale.set(0.013, 0.18, 0.226);
      for (let n = -2; n <= 2; n++) {
        const u = 0.5 + n * 0.09;
        part.position.set(start.x + u * dx, 1.1, start.z + u * dz);
        part.updateMatrix();
        frame.setMatrixAt(count++, part.matrix);
      }
    }
    count = 0;
    const leaf = new Color();
    for (const petal of petals) {
      part.rotation.y = petal.yaw;
      for (const side of [-1, 1]) {
        for (let i = 0; i < 8; i++) {
          const z = 0.28 + 0.04 * Math.sin(i * 1.5);
          const h = (petal.roofAt(z) - 0.22) / 8;
          part.position.set(
            petal.x + side * 0.38 * Math.cos(petal.yaw) + z * Math.sin(petal.yaw),
            ROOF + 0.13 + (i + 0.5) * h,
            petal.z - side * 0.38 * Math.sin(petal.yaw) + z * Math.cos(petal.yaw),
          );
          part.scale.set(0.035, h * 0.53, 0.09);
          part.updateMatrix();
          plants.setMatrixAt(count, part.matrix);
          plants.setColorAt(count++, leaf.set(i % 2 ? '#73aa58' : '#3e915f'));
        }
      }
    }
    frame.instanceMatrix.needsUpdate = plants.instanceMatrix.needsUpdate = true;
    if (plants.instanceColor) plants.instanceColor.needsUpdate = true;
  }, []);
  useFrame((_, dt) => {
    if (reveal.current === 1) return;
    reveal.current = paused ? 1 : Math.min(1, reveal.current + dt * 1.8);
    const scale = MathUtils.smootherstep(reveal.current, 0, 1);
    frames.current!.scale.y = scale;
    frames.current!.position.y = 1.01 * (1 - scale);
  });
  return (
    <>
      <instancedMesh ref={frames} args={[undefined, undefined, (ring.length - 1) * 5]}>
        <boxGeometry />
        <meshStandardMaterial color="#53717b" />
      </instancedMesh>
      <instancedMesh ref={planters} args={[undefined, undefined, petals.length * 16]}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial flatShading />
      </instancedMesh>
    </>
  );
}

// CampusFuture владеет анимацией. Читаем положение той же машины, без второго таймера и копии пути.
function FutureScene({ paused, shuttle }: { paused: boolean; shuttle: RefObject<Object3D | null> }) {
  const group = useRef<Group>(null);
  useLayoutEffect(() => {
    group.current?.traverse((node) => {
      if (!shuttle.current && node instanceof Mesh && node.geometry instanceof CapsuleGeometry) {
        shuttle.current = node.parent;
      }
    });
    return () => {
      shuttle.current = null;
    };
  }, [shuttle]);
  return (
    <group ref={group}>
      <CampusFuture paused={paused} />
      <FacadeDetails paused={paused} />
      {/* Горизонтальная площадка на нижнем краю наклонной кровли «Альфы». */}
      <group
        position={[petals[0].x, ROOF + petals[0].roofAt(0.28), petals[0].z]}
        rotation-y={petals[0].yaw}
      >
        <mesh position={[0, -0.065, 0.475]}>
          <cylinderGeometry args={[0.18, 0.16, 0.14, 24]} />
          <meshStandardMaterial color="#4c687c" />
        </mesh>
        <mesh position={[0, 0.007, 0.475]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.12, 0.137, 32]} />
          <meshBasicMaterial color="#ebfff4" />
        </mesh>
      </group>
      {/* Две ступени оранжерей на свободном участке кровли над входом. */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.94, ROOF, 2.44]} rotation-y={side * 0.36}>
          {[0, 1].map((row) => (
            <group key={row} position={[0, 0.01, row * 0.36]}>
              <mesh position-y={0.035}>
                <boxGeometry args={[1.01, 0.07, 0.32]} />
                <meshStandardMaterial color="#639b56" />
              </mesh>
              <group position-y={0.07} rotation-z={Math.PI / 2} scale-x={row ? 0.8 : 1.25}>
                <mesh>
                  <cylinderGeometry args={[0.16, 0.16, 1, 12, 1, false, 0, Math.PI]} />
                  <meshStandardMaterial color="#a2e1d5" transparent opacity={0.65} roughness={0.18} />
                </mesh>
                <mesh>
                  <cylinderGeometry args={[0.161, 0.161, 1, 6, 5, true, 0, Math.PI]} />
                  <meshBasicMaterial color="#e9fffc" wireframe />
                </mesh>
              </group>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

function CameraRig({
  view,
  paused,
  reduced,
  onDrag,
  shuttle,
}: {
  view: View;
  paused: boolean;
  reduced: boolean;
  onDrag: () => void;
  shuttle: RefObject<Object3D | null>;
}) {
  const camera = useThree((s) => s.camera);
  const { width, height } = useThree((s) => s.size);
  const aspect = width / height;
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const idle = useRef(0);
  const moving = useRef(false);
  const initialized = useRef(false);
  const tracking = useRef(false);
  const flight = useRef({
    from: new Spherical(),
    to: new Spherical(),
    current: new Spherical(),
    origin: new Vector3(),
    target: new Vector3(),
    offset: new Vector3(),
    startOffset: new Vector3(),
    endOffset: new Vector3(),
    time: 1,
  });
  useLayoutEffect(() => {
    const orbit = controls.current!;
    const f = flight.current;
    const tower = view.mode === 'tower' ? view.petal : null;
    const high = view.mode === 'above';
    const narrow = width < 580;
    let distance = Math.max(high ? 24 : 20.8, 20.2 / aspect);
    let angle = high ? -0.14 : 0.18;
    let polar = high ? 0.32 : 1.24;
    f.startOffset.copy(f.offset);
    f.endOffset.set(0, 0, 0);
    tracking.current = false;
    if (tower) {
      const h = tower.tower.heightUnits;
      // На узком экране оставляем место снизу, на широком — слева от башни.
      const short = narrow && height < 550;
      f.endOffset.set(narrow ? 0 : -width * 0.21, narrow ? height * 0.15 : 0, 0);
      distance = Math.max(7.6, (h + 0.75) * (short ? 5.85 : narrow ? 4.95 : 2.95), 5.5 / aspect);
      f.target.set(tower.x, ROOF + h * 0.5, tower.z);
      polar = 1.27;
      if (tower.angle !== 0) angle = Math.sign(tower.angle) * (Math.abs(tower.angle) > 1 ? 1.45 : -0.17);
    } else if (view.mode === 'detail') {
      const [alpha, left] = petals;
      switch (view.id) {
        case 'facades':
          f.target.set(left.x, 1.93, left.z);
          angle = 0.1;
          polar = 1.26;
          distance = Math.max(8.9, 5 / aspect);
          break;
        case 'bridges':
          f.target.set((alpha.x + left.x) / 2, 1.1, (alpha.z + left.z) / 2);
          angle = 0.32;
          polar = 1.33;
          distance = Math.max(4.2, 3.5 / aspect);
          break;
        case 'roof':
          f.target.set(alpha.x, ROOF + alpha.roofAt(0) + 0.16, alpha.z);
          distance = Math.max(4.1, 4 / aspect);
          polar = 1.02;
          angle = 0.65;
          break;
        case 'terraces':
          f.target.set(0.9, 0.56, 2.63);
          distance = Math.max(5.6, 5 / aspect);
          polar = 0.83;
          angle = 0.75;
          break;
        case 'shuttle':
          tracking.current = true;
          f.target.copy(shuttle.current?.position ?? new Vector3(0, 0.22, 3.53));
          angle = Math.atan2(f.target.x, f.target.z) - 0.45;
          polar = 0.89;
          distance = Math.max(3.4, 2.6 / aspect);
          break;
      }
    } else f.target.set(0, high ? 0.52 : 1.12, 0);
    f.origin.copy(orbit.target);
    f.from.setFromVector3(camera.position.clone().sub(orbit.target));
    const turn = MathUtils.euclideanModulo(angle - f.from.theta + Math.PI, 2 * Math.PI) - Math.PI;
    f.to.set(distance, polar, f.from.theta + turn);
    f.time = initialized.current && !reduced ? 0 : 1;
    if (f.time === 1) {
      orbit.target.copy(f.target);
      camera.position.setFromSpherical(f.to).add(f.target);
      f.offset.copy(f.endOffset);
      if (camera instanceof PerspectiveCamera)
        camera.setViewOffset(width, height, f.offset.x, f.offset.y, width, height);
      orbit.update();
    }
    initialized.current = true;
    idle.current = 0;
  }, [view, aspect, width, height, camera, reduced, shuttle]);

  useFrame(({ invalidate }, dt) => {
    const orbit = controls.current!;
    const f = flight.current;
    if (!moving.current && !paused) idle.current += dt;
    orbit.autoRotate =
      !moving.current && !paused && idle.current > 4 && (view.mode === 'overview' || view.mode === 'above');
    orbit.autoRotateSpeed = 0.16 * Math.min(3, dt * 60);
    if (tracking.current && shuttle.current) {
      f.target.copy(shuttle.current.position);
      f.target.y += 0.09;
      const angle = Math.atan2(f.target.x, f.target.z) - 0.45;
      f.to.theta += MathUtils.euclideanModulo(angle - f.to.theta + Math.PI, 2 * Math.PI) - Math.PI;
    } else if (f.time >= 1) return;
    f.time = Math.min(1, f.time + Math.min(dt, 0.06) / 1.05);
    const t = MathUtils.smootherstep(f.time, 0, 1);
    if (!f.offset.equals(f.endOffset) && camera instanceof PerspectiveCamera) {
      f.offset.lerpVectors(f.startOffset, f.endOffset, t);
      camera.setViewOffset(width, height, f.offset.x, f.offset.y, width, height);
    }
    orbit.target.lerpVectors(f.origin, f.target, t);
    f.current.set(
      MathUtils.lerp(f.from.radius, f.to.radius, t),
      MathUtils.lerp(f.from.phi, f.to.phi, t),
      MathUtils.lerp(f.from.theta, f.to.theta, t),
    );
    camera.position.setFromSpherical(f.current).add(orbit.target);
    if (f.time < 1) invalidate();
  }, -2);

  return (
    <OrbitControls
      ref={controls}
      enableDamping
      dampingFactor={0.095}
      enablePan={false}
      zoomSpeed={0.65}
      rotateSpeed={0.65}
      minDistance={view.mode === 'detail' ? 1.9 : 5.3}
      maxDistance={Math.max(27, 23 / aspect)}
      minPolarAngle={0.1}
      maxPolarAngle={1.43}
      onStart={() => {
        moving.current = true;
        tracking.current = false;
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
function TowerCard({
  petal,
  future,
  close,
  select,
  onReview,
}: {
  petal: Petal;
  future: boolean;
  close: () => void;
  select: (p: Petal) => void;
  onReview: (id?: EngineeringTopic) => void;
}) {
  const { tower } = petal;
  const { floors } = tower;
  const plural = floorPlural.select(floors);
  const ending = plural === 'one' ? 'этаж' : plural === 'few' ? 'этажа' : 'этажей';
  const reduced = useReducedMotion();
  const index = petals.indexOf(petal);
  const topic = CAMPUS_ENGINEERING.find((item) => item.towers.some((id) => id === tower.id));
  const control =
    'grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-accent-ink active:scale-95';
  return (
    <motion.aside
      data-tower-card
      aria-label={`Башня «${tower.name}»`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.18 }}
      className={`${glass} absolute bottom-4 left-4 z-10 w-[320px] max-w-[calc(100%-2rem)] rounded-2xl px-4 pt-2 pb-3 text-[13px] leading-[1.45] text-ink-muted`}
    >
      <div className="flex items-center">
        <h3 className="mr-auto text-base font-semibold tracking-tight text-ink">{tower.name}</h3>
        <button
          type="button"
          className={control}
          aria-label="Предыдущая башня"
          onClick={() => select(petals[(index - 1 + petals.length) % petals.length])}
        >
          <ChevronLeft size={17} />
        </button>
        <button
          type="button"
          className={control}
          aria-label="Следующая башня"
          onClick={() => select(petals[(index + 1) % petals.length])}
        >
          <ChevronRight size={17} />
        </button>
        <button type="button" className={control} aria-label="Закрыть карточку башни" onClick={close}>
          <X size={17} />
        </button>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${tower.id}-${future}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.13 }}
          >
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="font-mono text-accent-ink">
                {floors} {ending}
              </span>
              {future && (
                <span className="rounded-md bg-emerald-100 px-2 py-1 text-emerald-800">
                  Новая роль в 2050
                </span>
              )}
            </div>
            <p className="mt-2">{future ? tower.future2050 : tower.profile}</p>
            {!future && tower.universities.length > 0 && (
              <p className="mt-2 font-semibold text-ink">{tower.universities.join(' · ')}</p>
            )}
            {future && (
              <button
                type="button"
                onClick={() => onReview(topic?.id)}
                className="mt-1 -mb-1 min-h-9 cursor-pointer font-semibold text-emerald-700 underline-offset-4 hover:underline"
              >
                К разбору кампуса 2050 ↓
              </button>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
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

// При частичной прокрутке макета фиксированный виджет может попасть ровно на ссылку.
// Уступаем место только на время пересечения, сохраняя доступ к коллекции.
function useModelClearance(container: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const root = container.current;
    const widget = document.querySelector<HTMLElement>('[data-marten-widget]');
    if (!root || !widget) return;
    let frame = 0;
    const place = () => {
      frame = 0;
      const control = root.querySelector<HTMLElement>('[data-tower-card], [data-review-link]');
      const rect = control?.getBoundingClientRect();
      const bottom = widget.offsetTop + widget.offsetHeight;
      const overlaps =
        rect &&
        rect.right + 8 > widget.offsetLeft &&
        rect.top < bottom + 8 &&
        rect.bottom > widget.offsetTop - 8;
      const shift = overlaps ? Math.ceil(bottom - rect.top + 10) : 0;
      widget.style.translate = shift ? `0 -${shift}px` : '';
      // Открытая коллекция остаётся в пределах экрана даже при поднятой кнопке.
      const dialog = widget.querySelector<HTMLElement>('[data-marten-card]');
      if (dialog) dialog.style.maxHeight = shift ? `calc(100dvh - 11rem - ${shift}px)` : '';
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    const resize = new ResizeObserver(schedule);
    const observeControls = () => {
      resize.disconnect();
      resize.observe(root);
      root
        .querySelectorAll('[data-tower-card], [data-review-link]')
        .forEach((node) => resize.observe(node));
      schedule();
    };
    const observer = new MutationObserver(observeControls);
    observer.observe(root, { childList: true });
    observer.observe(widget, { childList: true });
    observeControls();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      observer.disconnect();
      resize.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
      widget.style.translate = '';
      widget.querySelector<HTMLElement>('[data-marten-card]')?.style.removeProperty('max-height');
    };
  }, [container]);
}

export default function CampusModel3D({
  ref,
  onReady,
  onReview,
}: {
  ref?: Ref<CampusModelHandle>;
  onReady?: () => void;
  onReview: (id?: EngineeringTopic) => void;
}) {
  const { era, winterEnabled } = useCampus();
  const reduced = !!useReducedMotion();
  const container = useRef<HTMLDivElement>(null);
  useModelClearance(container);
  const shuttle = useRef<Object3D | null>(null);
  const visible = useInView(container, { initial: true });
  const [motionOverride, setMotionOverride] = useState<boolean>();
  const paused = motionOverride ?? reduced;
  const [view, setView] = useState<View>({ mode: 'overview' });
  const [hover, setHover] = useState<Petal | null>(null);
  const [manual, setManual] = useState(false);
  const selected = view.mode === 'tower' ? view.petal : null;
  const future = era === '2050';
  function go(next: View) {
    setManual(false);
    setHover(null);
    setView(next);
  }
  const reset = () => go({ mode: 'overview' });
  const select = (petal: Petal) => go({ mode: 'tower', petal });
  useImperativeHandle(ref, () => ({ reset, inspect: (id) => go({ mode: 'detail', id }) }));
  if (!future && view.mode === 'detail') reset();

  return (
    <div
      ref={container}
      id="tower" tabIndex={-1}
      onFocus={event => { if (event.target === event.currentTarget) select(petals[0]); }}
      className="@container relative h-full bg-[linear-gradient(160deg,#eff6fc_0%,#fff_57%,#f1f6fa_100%)]"
      onWheelCapture={(event) => {
        // Колесо прокручивает страницу; с Ctrl или при жесте масштабирования работает OrbitControls.
        if (!event.ctrlKey && !event.metaKey) event.stopPropagation();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') reset();
      }}
    >
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(#789abe12_1px,transparent_1px),linear-gradient(90deg,#789abe12_1px,transparent_1px)] bg-size-[32px_32px] mask-[linear-gradient(to_bottom,#000,transparent_88%)]" />
      <Canvas
        className={`touch-pan-y! ${hover ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'}`}
        camera={{ fov: 26, near: 0.35, far: 90, position: [4, 8, 15] }}
        shadows="percentage"
        dpr={[1, 1.4]}
        frameloop={!visible ? 'never' : paused || (selected && !future) ? 'demand' : 'always'}
        onCreated={({ gl }) => {
          gl.transmissionResolutionScale = 0.65 / gl.getPixelRatio();
        }}
        onPointerMissed={(e) => {
          if ((selected || view.mode === 'detail') && e.type === 'click') reset();
        }}
      >
        <ContextGuard />
        <SceneReady onReady={onReady} />
        <Studio />
        <CameraRig
          view={view}
          shuttle={shuttle}
          paused={paused || !!hover}
          reduced={reduced}
          onDrag={() => {
            setManual(true);
            setHover(null);
          }}
        />
        <Landscape winter={winterEnabled} future={visible && future} />
        <Towers
          active={selected}
          hover={hover}
          winter={winterEnabled}
          future={future}
          reduced={reduced}
          onHover={setHover}
          onSelect={select}
        />
        {visible && future && <FutureScene shuttle={shuttle} paused={paused} />}
      </Canvas>
      <div className="pointer-events-none absolute inset-x-3 top-3 z-10 @min-[570px]:inset-x-4 @min-[570px]:top-4">
        <div className="flex min-w-0 items-start justify-between gap-2 @max-[300px]:flex-wrap">
          <div
            className={`${glass} flex min-h-9 min-w-0 items-center gap-2 rounded-xl px-2 py-1 text-[11px] leading-snug font-medium tracking-[-0.01em] text-slate-700 @min-[400px]:px-3 @min-[520px]:text-xs`}
          >
            <span className="size-1.5 shrink-0 rounded-full bg-accent ring-4 ring-accent-soft" />
            Архитектурный макет · Цветок курая
          </div>
          <div
            role="group"
            aria-label="Камера и движение"
            className={`${glass} pointer-events-auto ml-auto flex max-w-full shrink-0 gap-0 rounded-xl p-1 @min-[400px]:gap-1`}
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
        <div className="mt-2">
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
      </div>
      <AnimatePresence mode="wait">
        {selected ? (
          <TowerCard
            key="tower"
            petal={selected}
            future={future}
            select={select}
            close={reset}
            onReview={onReview}
          />
        ) : (
          future && (
            <motion.button
              key="review"
              type="button"
              data-review-link
              aria-controls="campus-engineering"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.22 }}
              onClick={() => onReview()}
              className="group absolute bottom-4 left-1/2 flex min-h-12 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-white/95 px-4 py-2 text-[13px] leading-snug font-semibold text-balance text-emerald-800 shadow-md hover:border-emerald-500 hover:bg-emerald-50"
            >
              <ArrowDown
                size={18}
                aria-hidden
                className="shrink-0 motion-safe:transition-transform group-hover:translate-y-0.5"
              />
              Что изменится в кампусе к 2050 году (инженерный разбор)
            </motion.button>
          )
        )}
      </AnimatePresence>
    </div>
  );
}
