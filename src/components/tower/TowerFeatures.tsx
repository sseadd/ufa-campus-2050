import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide, MathUtils, type Group, type InstancedMesh } from 'three';
import { TOWER_LEVELS } from '../../data/campusData';
import { petals } from '../campusGeometry';
import { domeCenter, domeRadius, flightModel, solarFins, solarPort, type Part } from './architecture';

const [base, top] = TOWER_LEVELS.living.elevation;

// Одна геометрия на тип деталей, независимо от масштаба макета.
function Parts({ items, shape = 'box', lit = false }: {
  items: Part[]; shape?: 'box' | 'cylinder' | 'sphere'; lit?: boolean;
}) {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const batch = mesh.current!;
    items.forEach(({ matrix, color }, i) => {
      batch.setMatrixAt(i, matrix);
      batch.setColorAt(i, color);
    });
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    batch.computeBoundingSphere();
  }, [items]);
  return <instancedMesh ref={mesh} args={[undefined, undefined, items.length]}>
    {shape === 'cylinder' ? <cylinderGeometry args={[0.5,0.5,1,32]} /> :
      shape === 'sphere' ? <icosahedronGeometry args={[0.5,1]} /> : <boxGeometry />}
    {lit ? <meshBasicMaterial color="#10b981" toneMapped={false} /> : <meshStandardMaterial roughness={0.56} />}
  </instancedMesh>;
}

export function Fins({ paused }: { paused: boolean }) {
  const parts = useMemo(() => solarFins(top-base), []);
  const left = useRef<Group>(null), right = useRef<Group>(null);
  useFrame(({invalidate},dt) => {
    if (!left.current || !right.current || right.current.scale.x === 1) return;
    const x = paused ? 1 : MathUtils.damp(right.current.scale.x,1,6,Math.min(dt,0.05));
    right.current.scale.x = x > 0.999 ? 1 : x;
    left.current.scale.x = -right.current.scale.x;
    if (x <= 0.999) invalidate();
  });
  return <>{[-1,1].map(s => <group key={s} ref={s<0 ? left : right} position-x={21*s} scale-x={s*0.01}>
    <Parts items={parts} />
  </group>)}</>;
}

export function RoofDeck({ paused }: { paused: boolean }) {
  const platform = useRef<Group>(null);
  const { roofAt } = petals[0];
  const z = 0.27;
  const deck = roofAt(z-0.22)+0.015;
  useFrame(({invalidate}, dt) => {
    const group = platform.current;
    if (!group || group.scale.y === 1) return;
    group.scale.y = paused ? 1 : MathUtils.damp(group.scale.y,1,6,Math.min(dt,0.05));
    if (group.scale.y > 0.999) group.scale.y = 1;
    else invalidate();
  });
  return <>
    {[0.11,0.32].map(at => {
      const h = deck-roofAt(at)+0.018;
      return <mesh key={at} position={[0,deck-h/2,at]}>
        <boxGeometry args={[0.64,h,0.055]} /><meshStandardMaterial color="#536c81" />
      </mesh>;
    })}
    <mesh position={[0,deck-0.014,z-0.06]}>
      <boxGeometry args={[0.72,0.028,0.32]} /><meshStandardMaterial color="#dce8f1" />
    </mesh>
    <group position={[0,deck,z]} scale={0.0205}>
      <group ref={platform} scale-y={0.015}><SolarPort paused={paused} /></group>
    </group>
  </>;
}

export function SolarPort({ paused }: { paused: boolean }) {
  const port = useMemo(() => solarPort(), []);
  const drone = useMemo(() => flightModel(), []);
  const aircraft = useRef<Group>(null);
  const time = useRef(0);
  // В разрезе кадры запрашивает полётный куб, в Hero — цикл макета.
  useFrame((_, dt) => {
    if (paused || !aircraft.current) return;
    time.current += Math.min(dt,0.05);
    const phase = (1-Math.cos(time.current*0.85))/2;
    aircraft.current.position.set(11+3*phase, 2.45+6*phase, -2+1.8*phase);
    aircraft.current.rotation.y = phase*0.65;
  });
  return <>
    <Parts items={port.boxes} />
    <Parts items={port.cylinders} shape="cylinder" />
    <Parts items={port.leds} lit />
    <mesh position={domeCenter}>
      <sphereGeometry args={[domeRadius,32,12,0,Math.PI*2,0,Math.PI/2]} />
      <meshPhysicalMaterial color="#399ab3" side={DoubleSide} roughness={0.12} transparent opacity={0.36} depthWrite={false} />
    </mesh>
    <group ref={aircraft} position={[11,2.45,-2]}>
      <Parts items={drone.boxes} />
      <Parts items={drone.cylinders} shape="cylinder" />
      <Parts items={drone.foliage} shape="sphere" />
    </group>
  </>;
}
