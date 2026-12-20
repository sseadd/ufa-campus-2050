import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import { Color, DoubleSide, MathUtils, Vector3, type Group, type InstancedMesh, type MeshStandardMaterial } from 'three';
import { ALPHA_HEIGHT, ALPHA_TOWER, ALPHA_TOWER_LEVELS } from '../../data/campusData';
import type { AlphaLevelId, AlphaTowerLevel, VisualMode } from '../../types/campus';
import { bounds, buildLevel, domeCenter, domeRadius, type Part } from './architecture';

const colors = { '2026': '#2563eb', '2050': '#10b981', winter: '#0284c7' };
const overview = new Vector3(0, 55, -2);
const levels = Object.values(ALPHA_TOWER_LEVELS);

interface SceneProps {
  selected: AlphaTowerLevel;
  hovered: AlphaLevelId | null;
  onHover: (id: AlphaLevelId | null) => void;
  onSelect: (id: AlphaLevelId) => void;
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

function Tier({ level, selected, hovered, onHover, onSelect, mode, future, reduced }: SceneProps & { level: AlphaTowerLevel }) {
  const { id } = level;
  const { bottom, top, center, halfWidth } = bounds(level);
  const parts = useMemo(() => buildLevel(id, future), [id, future]);
  const roof = id === 'roof';
  const platform = useRef<Group>(null);
  const requestFrame = useThree(s => s.invalidate);
  useLayoutEffect(() => {
    if (!platform.current || !roof) return;
    platform.current.scale.y = future && !reduced ? 0.015 : 1;
    requestFrame();
  }, [roof, future, reduced, requestFrame]);
  useFrame(({invalidate},dt) => {
    const group = platform.current;
    if (!roof || !group || group.scale.y === 1) return;
    group.scale.y = MathUtils.lerp(group.scale.y,1,1-Math.exp(-6*Math.min(dt,0.05)));
    if (group.scale.y > 0.999) group.scale.y = 1;
    else invalidate();
  });
  return (
    <group userData={{ id: ALPHA_TOWER.id, level: id }}>
      <group ref={platform} position-y={bottom}>
        <group position-y={-bottom}>
          {(Object.keys(parts) as Surface[]).map(surface => parts[surface].length > 0 && (
            <Batch key={surface} parts={parts[surface]} surface={surface}
              accent={surface === 'leds' && roof ? colors['2050'] : colors[mode]} winter={mode === 'winter'}
              active={selected.id === id} hover={hovered === id} reduced={reduced} />
          ))}
          {roof && future && <mesh position={domeCenter}>
            <sphereGeometry args={[domeRadius, 32, 12, 0, Math.PI*2, 0, Math.PI/2]} />
            <meshPhysicalMaterial color="#a7deec" side={DoubleSide} roughness={0.12} transparent opacity={0.31} depthWrite={false} />
          </mesh>}
        </group>
      </group>
      {/* Один объём для попаданий, включая пустоты между мебелью и перекрытиями. */}
      <mesh position={[0, center, level.id === 'stylobate' ? 0 : -4]} visible={false}
        onPointerOver={event => { event.stopPropagation(); if (event.pointerType !== 'touch') onHover(id); }}
        onPointerOut={() => onHover(null)}
        onClick={event => {
          event.stopPropagation();
          if (event.delta <= 5) onSelect(id);
        }}>
        <boxGeometry args={[halfWidth * 2 + 1, top-bottom, 16]} />
      </mesh>
    </group>
  );
}

const shadows = <ContactShadows frames={1} position={[0,-1.78,0]} scale={92} far={9} resolution={256} blur={2.5} opacity={0.52} color="#64748b" />;

function CameraAndLift({ selected, view, mode, reduced }: SceneProps) {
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
    const zoom = view.focus ? Math.min(size.width/(2*halfWidth+8), size.height/(top-bottom+12)) : Math.min(size.height/124, size.width/73);
    const elevation = view.focus ? (roof ? 0.54 : selected.id === 'stylobate' ? 0.38 : 0.16) : 0.155;
    const yaw = view.focus ? (roof ? -0.21 : 0.1) : 0.22;
    // В крайних положениях оставляем в кадре соседние этажи для навигации.
    const offset = roof ? -0.16 : selected.id === 'stylobate' ? 0.055 : 0;
    const aim = view.focus ? new Vector3(0,center+offset*size.height/zoom,roof ? -3 : 0) : overview;
    const eye = new Vector3().setFromSphericalCoords(180, Math.PI/2-elevation,yaw).add(aim);
    const stop = roof ? ALPHA_HEIGHT-1.57 : center;
    return { aim, eye, stop, zoom };
  }, [selected, view, size.width, size.height]);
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

export default function AlphaScene(props: SceneProps) {
  return (
    <Canvas orthographic camera={{ position: [38,83,170], near: 0.1, far: 480 }} dpr={[1, 1.4]} frameloop="demand"
      className="touch-pan-y!" flat gl={{ antialias: true, alpha: true }}>
      <hemisphereLight args={['#fffaf3', '#c4d4ed', 1.68]} />
      <directionalLight position={[-60,112,76]} intensity={1.95} />
      <directionalLight position={[56,35,-65]} intensity={1.07} color="#ceefff" />
      {levels.map(level => <Tier key={level.id} level={level} {...props} />)}
      {shadows}
      <CameraAndLift {...props} />
    </Canvas>
  );
}
