import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Line, OrbitControls } from '@react-three/drei';
import { Color, DoubleSide, MathUtils, Vector3, type Group, type InstancedMesh, type MeshStandardMaterial } from 'three';
import { MAIN_HEIGHT, MAIN_TOWER, TOWER_LEVELS } from '../../data/campusData';
import type { LevelId, TowerLevel, VisualMode } from '../../types/campus';
import { bounds, buildLevel, flightModel, type Part } from './architecture';
import { Fins, SolarPort } from './TowerFeatures';
import { buildInspectorRoof, END, petals } from '../campusGeometry';

const colors = { '2026': '#2563eb', '2050': '#10b981', winter: '#0284c7' };
const levels = Object.values(TOWER_LEVELS);
// Крыша повторяет уклон макета, но её план подогнан под 29-й этаж разреза.
const roofDepth = 19;
const roofFront = 3.6;
const roofRise = (petals[0].roofAt(-END)-petals[0].roofAt(END))*roofDepth/(2*END);
const overview = new Vector3(0,(MAIN_HEIGHT+roofRise)/2,-roofDepth/4);
const slope = Math.atan(roofRise/roofDepth);
const roofY = (z: number) => MAIN_HEIGHT + (roofFront-z)/roofDepth*roofRise;
const deckDepth = 10.5;
const deckZ = -1.5;
const deckTop = roofY(deckZ-deckDepth/2)+0.15;
const portScale = 0.65;

interface SceneProps {
  selected: TowerLevel;
  hovered: LevelId | null;
  onHover: (id: LevelId | null) => void;
  onSelect: (id: LevelId) => void;
  mode: VisualMode;
  future: boolean;
  reduced: boolean;
  view: { focus: boolean };
}

type Surface = keyof ReturnType<typeof buildLevel>;
const Batch = memo(function Batch({ parts, surface, accent, active, hover, reduced, winter }: {
  parts: Part[]; surface: Surface; accent: string; active: boolean; hover: boolean; reduced: boolean; winter: boolean;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const material = useRef<MeshStandardMaterial>(null);
  const trim = surface === 'trim', lights = surface === 'lights', led = surface === 'leds';
  const opacity = surface === 'windows' ? 0.32 : surface === 'plates' ? 0.94 : 1;
  const bright = active || hover;
  const target = useMemo(() => new Color((trim && bright) || led ? accent : bright ? '#ffffff' : '#d4dfea'), [accent, bright, trim, led]);
  const requestFrame = useThree(s => s.invalidate);
  useLayoutEffect(() => { requestFrame(); }, [requestFrame, target, active, hover]);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    parts.forEach(({matrix, color}, i) => {
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, color);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [parts]);

  useFrame(({ invalidate }, delta) => {
    const m = material.current;
    if (!m) return;
    const light = led ? (bright ? 1.4 : 0.65)
      : lights ? (bright ? 0.84 : 0.24)
      : trim ? (bright ? 0.51 : 0)
      : hover ? 0.14 : active ? 0.09 : 0;
    if (m.color.equals(target) && m.emissiveIntensity === light) return;
    const t = reduced ? 1 : 1-Math.exp(-14*Math.min(0.08,delta));
    m.color.lerp(target,t);
    m.emissiveIntensity = MathUtils.lerp(m.emissiveIntensity, light,t);
    if (Math.abs(m.emissiveIntensity-light) + Math.abs(m.color.r-target.r) + Math.abs(m.color.g-target.g) + Math.abs(m.color.b-target.b) < 0.002) {
      m.emissiveIntensity = light;
      m.color.copy(target);
    } else invalidate();
  });

  // Геометрия, материал и буферы экземпляров принадлежат R3F и освобождаются
  // при удалении узла. За пределами JSX создаются только матрицы и цвета.
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, parts.length]}>
      {surface === 'foliage' ? <icosahedronGeometry args={[0.5, 1]} /> : surface === 'cylinders'
        ? <cylinderGeometry args={[0.5, 0.5, 1, 24]} /> : <boxGeometry />}
      <meshStandardMaterial ref={material} roughness={surface === 'windows' ? 0.16 : 0.69}
        transparent={opacity < 1} opacity={opacity} depthWrite={surface !== 'windows'}
        emissive={lights ? (winter ? '#f59e0b' : '#ffe0a5') : accent} emissiveIntensity={0} />
    </instancedMesh>
  );
});

function Flight({ bottom, reduced }: { bottom: number; reduced: boolean }) {
  const model = useMemo(() => flightModel(), []);
  const drone = useRef<Group>(null);
  const canvas = useThree(s => s.gl.domElement);
  const invalidate = useThree(s => s.invalidate);
  const visible = useRef(false);
  useEffect(() => {
    if (reduced) return;
    const observer = new IntersectionObserver(([entry]) => {
      visible.current = entry.isIntersecting;
      if (visible.current) invalidate();
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [canvas, invalidate, reduced]);
  useFrame(({clock}) => {
    if (!drone.current || reduced || !visible.current) return;
    drone.current.position.y = bottom+11.9+0.62*Math.sin(clock.elapsedTime*1.8);
    invalidate();
  });
  return <group ref={drone} position={[-13,bottom+11.9,-0.65]}>
    {(Object.keys(model) as (keyof typeof model)[]).map(surface => <Batch key={surface}
      surface={surface} parts={model[surface]} accent={colors['2050']} active hover={false} winter={false} reduced={reduced} />)}
  </group>;
}

function MeteoMast() {
  const z = -10;
  const base = roofY(z);
  return <group position={[0,base,z]}>
    <mesh position-y={0.1}>
      <boxGeometry args={[1.1,1.2,1.1]} /><meshStandardMaterial color="#dce8f1" />
    </mesh>
    <mesh position-y={3.6}>
      <cylinderGeometry args={[0.13,0.22,8.8,12]} /><meshStandardMaterial color="#526984" />
    </mesh>
    {[5.4,7].map(y => <group key={y} position-y={y}>
      <mesh><boxGeometry args={[3.4,0.11,0.11]} /><meshStandardMaterial color="#526984" /></mesh>
      {[-1.7,0,1.7].map(x => <mesh key={x} position-x={x}>
        <sphereGeometry args={[0.21,10,8]} /><meshStandardMaterial color="#f8fafc" />
      </mesh>)}
    </group>)}
    <mesh position-y={8.15}><sphereGeometry args={[0.27,12,10]} /><meshBasicMaterial color="#2563eb" /></mesh>
  </group>;
}

function InspectorRoof({ paused, future, accent, active }: {
  paused: boolean; future: boolean; accent: string; active: boolean;
}) {
  const roof = useMemo(() => buildInspectorRoof(), []);
  useEffect(() => () => {
    roof.shell.dispose();
    roof.frame.dispose();
    roof.sides.dispose();
  }, [roof]);
  const supports = [deckZ+deckDepth/2-0.6, deckZ, deckZ-deckDepth/2+0.85];
  return <>
    <group position={[0,MAIN_HEIGHT,0]}>
      <mesh geometry={roof.shell}>
        <meshStandardMaterial vertexColors color="#b4e8ec" roughness={0.2} metalness={0.08} side={DoubleSide} />
      </mesh>
      <mesh geometry={roof.frame}><meshStandardMaterial vertexColors side={DoubleSide} /></mesh>
      <mesh geometry={roof.sides}><meshStandardMaterial vertexColors side={DoubleSide} /></mesh>
      <Line points={roof.rim} color={future || active ? accent : '#94a3b8'}
        lineWidth={active ? 3 : future ? 1.8 : 1.2} toneMapped={false} raycast={() => null} />
      {!future && <group position={[0,0,roofFront-0.06]}>
        <mesh position-y={0.6}>
          <boxGeometry args={[41.6,1.2,0.1]} />
          <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.42} roughness={0.1} />
        </mesh>
        <mesh position-y={1.22}><boxGeometry args={[41.8,0.07,0.14]} /><meshStandardMaterial color="#526984" /></mesh>
      </group>}
      {/* Инженерные павильоны стоят на скате, как слуховые окна. */}
      {!future && [-1,1].map(s => <group key={s} position={[s*12,roofY(-4)-MAIN_HEIGHT,-4]} rotation-x={-slope}>
        <mesh position-y={0.55}><boxGeometry args={[3.4,1.3,2.4]} /><meshStandardMaterial color="#dce8f1" /></mesh>
        <mesh position-y={1.24}><boxGeometry args={[3.6,0.14,2.6]} /><meshStandardMaterial color="#526984" /></mesh>
        <mesh position={[0,0.55,1.22]}>
          <boxGeometry args={[2.5,0.9,0.06]} />
          <meshPhysicalMaterial color="#7dd3fc" transparent opacity={0.45} roughness={0.12} />
        </mesh>
      </group>)}
    </group>
    {!future && <MeteoMast />}
    {future && <>
      {supports.map((z,i) => {
        const h = deckTop-0.6-roofY(z);
        if (h < 0.12) return null;
        return [-1,1].map(s => <mesh key={`${i}-${s}`} position={[s*10.5,roofY(z)+h/2,z]}>
          <boxGeometry args={[0.55,h,0.55]} /><meshStandardMaterial color="#536c81" />
        </mesh>);
      })}
      <mesh position={[0,deckTop-0.3,deckZ]}>
        <boxGeometry args={[24,0.6,deckDepth]} /><meshStandardMaterial color="#dce8f1" />
      </mesh>
      <mesh position={[0,deckTop+0.55,deckZ+deckDepth/2-0.05]}>
        <boxGeometry args={[24,1.1,0.08]} />
        <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.34} roughness={0.08} />
      </mesh>
      {[-1,1].map(s => <mesh key={s} position={[s*11.96,deckTop+0.55,deckZ]}>
        <boxGeometry args={[0.08,1.1,deckDepth]} />
        <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.34} roughness={0.08} />
      </mesh>)}
      <group position={[0,deckTop,deckZ]} scale={portScale}>
        <SolarPort paused={paused} />
      </group>
    </>}
  </>;
}

function Tier({ level, selected, hovered, onHover, onSelect, mode, future, reduced }: SceneProps & { level: TowerLevel }) {
  const { id } = level;
  const { bottom, top, center, halfWidth } = bounds(level);
  const sloped = id === 'roof';
  const parts = useMemo(() => sloped ? null : buildLevel(id, future), [id, future, sloped]);
  return (
    <group userData={{ id: MAIN_TOWER.id, level: id }}>
      {future && id==='labs' && <Flight bottom={bottom} reduced={reduced} />}
      {future && id==='living' && <group position-y={bottom}><Fins paused={reduced} /></group>}
      {sloped && <InspectorRoof paused={reduced} future={future} accent={colors[mode]} active={selected.id===id || hovered===id} />}
      {parts && (Object.keys(parts) as Surface[]).map(surface => parts[surface].length > 0 && (
        <Batch key={surface} parts={parts[surface]} surface={surface}
          accent={colors[mode]} winter={mode === 'winter'}
          active={selected.id === id} hover={hovered === id} reduced={reduced} />
      ))}
      {/* Один объём для попаданий, включая пустоты между мебелью и перекрытиями. */}
      <mesh position={sloped ? [0,bottom+roofRise/2,roofFront-roofDepth/2] : [0, center, id === 'stylobate' ? 0 : -4]} visible={false}
        onPointerOver={event => { event.stopPropagation(); if (event.pointerType !== 'touch') onHover(id); }}
        onPointerOut={() => onHover(null)}
        onClick={event => {
          event.stopPropagation();
          if (event.delta <= 5) onSelect(id);
        }}>
        <boxGeometry args={[halfWidth * 2 + 1, sloped ? roofRise : top-bottom, sloped ? roofDepth : 16]} />
      </mesh>
    </group>
  );
}

const shadows = <ContactShadows frames={1} position={[0,-1.78,0]} scale={92} far={9} resolution={256} blur={2.5} opacity={0.52} color="#64748b" />;

function CameraAndLift({ selected, view, mode, reduced, future }: SceneProps) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const cabin = useRef<Group>(null);
  const size = useThree(s => s.size);
  const canvas = useThree(s => s.gl.domElement);
  const requestFrame = useThree(s => s.invalidate);
  const [lost, setLost] = useState(false);
  const flight = useRef(true);
  const first = useRef(true);
  const target = useMemo(() => {
    const { center, bottom, top, halfWidth } = bounds(selected);
    const roof = selected.id === 'roof';
    const sloped = roof;
    const width = future && selected.id==='labs' ? 64 : 2*halfWidth+(selected.id==='living' ? 14 : 8);
    const elevation = view.focus ? (sloped ? 0.36 : selected.id === 'stylobate' ? 0.38 : 0.16) : 0.155;
    const yaw = view.focus ? (sloped ? 0.08 : 0.1) : 0.22;
    const height = sloped ? roofRise*Math.cos(elevation)+roofDepth*Math.sin(elevation)+14 : top-bottom+12;
    const zoom = view.focus ? Math.min(size.width/width,size.height/height) : Math.min(size.height/(future ? MAIN_HEIGHT+roofRise+28 : 124),size.width/73);
    // В крайних положениях оставляем в кадре соседние этажи для навигации.
    const offset = roof ? -0.16 : selected.id === 'stylobate' ? 0.055 : 0;
    const aim = !view.focus ? overview : sloped
      ? new Vector3(0,bottom+roofRise/2-2,roofFront-roofDepth/2)
      : new Vector3(0,center+offset*size.height/zoom,roof ? -3 : 0);
    const eye = new Vector3().setFromSphericalCoords(180, Math.PI/2-elevation,yaw).add(aim);
    const stop = roof ? MAIN_HEIGHT-1.57 : center;
    return { aim, eye, stop, zoom };
  }, [selected, view, size.width, size.height, future]);
  useLayoutEffect(() => {
    flight.current = true;
    requestFrame();
  }, [target, requestFrame]);
  useEffect(() => {
    const fail = () => setLost(true);
    canvas.addEventListener('webglcontextlost', fail);
    return () => canvas.removeEventListener('webglcontextlost', fail);
  }, [canvas]);

  useFrame(({ camera, invalidate }, delta) => {
    const orbit = controls.current, lift = cabin.current;
    if (!orbit || !lift) return;
    const dt = Math.min(delta, 0.05);
    const snap = first.current || reduced;
    first.current = false;
    const t = snap ? 1 : 1-Math.exp(-6.5*dt);
    let moving = false;
    if (flight.current) {
      orbit.target.lerp(target.aim, t);
      camera.position.lerp(target.eye, t);
      if (camera.position.distanceToSquared(target.eye) < 0.0001 && orbit.target.distanceToSquared(target.aim) < 0.0001) {
        orbit.target.copy(target.aim);
        camera.position.copy(target.eye);
        flight.current = false;
      }
      orbit.update();
      moving = flight.current;
    }
    if (camera.zoom !== target.zoom) {
      camera.zoom = MathUtils.lerp(camera.zoom, target.zoom, t);
      if (Math.abs(camera.zoom-target.zoom) < 0.001) camera.zoom = target.zoom;
      camera.updateProjectionMatrix();
      moving = true;
    }
    if (lift.position.y !== target.stop) {
      lift.position.y = MathUtils.lerp(lift.position.y, target.stop, snap ? 1 : 1-Math.exp(-4.6*dt));
      if (Math.abs(lift.position.y-target.stop) < 0.01) lift.position.y = target.stop;
      moving = true;
    }
    if (moving) invalidate();
  });
  if (lost) throw new Error('Потерян контекст WebGL');
  return <>
    <OrbitControls ref={controls} enableZoom={false} enablePan={false} minDistance={120} maxDistance={260}
      minAzimuthAngle={-Math.PI * 0.38} maxAzimuthAngle={Math.PI * 0.38}
      minPolarAngle={0.45} maxPolarAngle={Math.PI * 0.47} enableDamping={true} dampingFactor={0.12}
      rotateSpeed={0.55} onStart={() => { flight.current = false; }} />
    <group ref={cabin}>
      <mesh position={[0,0,3]}><boxGeometry args={[3.18,2.96,2.1]} /><meshStandardMaterial color={colors[mode]} emissive={colors[mode]} emissiveIntensity={0.36} /></mesh>
      {[-0.67,0.67].map(x => <mesh key={x} position={[x,0,4.16]}>
        <boxGeometry args={[1.16,2.19,0.15]} /><meshBasicMaterial color={mode === 'winter' ? '#f59e0b' : '#ffd16c'} />
      </mesh>)}
    </group>
  </>;
}

export default function TowerScene(props: SceneProps) {
  return (
    <Canvas orthographic camera={{ position: [38,83,170], near: 0.1, far: 480 }} dpr={[1, 1.4]} frameloop="demand"
      className="touch-pan-y!" flat gl={{ antialias: true }}>
      <hemisphereLight args={['#fffaf3', '#c4d4ed', 1.68]} />
      <directionalLight position={[-60,112,76]} intensity={1.95} />
      <directionalLight position={[56,35,-65]} intensity={1.07} color="#ceefff" />
      {levels.map(level => <Tier key={level.id} level={level} {...props} />)}
      {shadows}
      <CameraAndLift {...props} />
    </Canvas>
  );
}
