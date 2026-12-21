import { memo, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, Color, Group, InstancedMesh, Object3D, Vector3 } from 'three';
import { perimeter, petals, ROOF, TAU } from './campusGeometry';
import { useCampus } from '../context/CampusContext';
import { Fins, RoofDeck } from './tower/TowerFeatures';
import { TOWER_LEVELS } from '../data/campusData';

const ring = [...petals].sort((a, b) => a.angle - b.angle);
const dominant = petals[0];

const Galleries = memo(function Galleries() {
  const {winterEnabled} = useCampus();
  const glazing = useRef<InstancedMesh>(null);
  const slabs = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const bridge = new Object3D();
    const glass = glazing.current!, decks = slabs.current!;
    const silver = new Color('#f1f5f9'), trim = new Color(winterEnabled ? '#F59E0B' : '#10B981');
    ring.slice(1).forEach((end, i) => {
      const start = ring[i];
      const dx = end.x - start.x, dz = end.z - start.z;
      // Заводим торцы галереи внутрь обоих фасадов, включая повёрнутые крайние корпуса.
      const length = Math.hypot(dx, dz) - 0.54;
      bridge.position.set((end.x + start.x) / 2, 1.1, (end.z + start.z) / 2);
      bridge.rotation.y = -Math.atan2(dz, dx);
      bridge.scale.set(length, 0.18, 0.22);
      bridge.updateMatrix();
      glass.setMatrixAt(i, bridge.matrix);
      bridge.scale.set(length, 0.022, 0.24);
      for (let j = 0; j < 2; j++) {
        bridge.position.y = 1.01 + j * 0.18;
        bridge.updateMatrix();
        decks.setMatrixAt(i * 2 + j, bridge.matrix);
        decks.setColorAt(i * 2 + j, j ? silver : trim);
      }
    });
    glass.instanceMatrix.needsUpdate = decks.instanceMatrix.needsUpdate = true;
    if (decks.instanceColor) decks.instanceColor.needsUpdate = true;
  }, [winterEnabled]);
  return (
    <>
      <instancedMesh ref={glazing} args={[undefined, undefined, ring.length - 1]}>
        <boxGeometry />
        <meshPhysicalMaterial color="#79dbdf" roughness={0.12} transmission={0.55} thickness={0.1} />
      </instancedMesh>
      <instancedMesh ref={slabs} args={[undefined, undefined, (ring.length - 1) * 2]}>
        <boxGeometry />
        <meshStandardMaterial />
      </instancedMesh>
    </>
  );
});

function ShuttleLoop({ paused }: { paused: boolean }) {
  const accent = useCampus().winterEnabled ? '#0284C7' : '#10B981';
  const track = useMemo(
    () =>
      new CatmullRomCurve3(
        Array.from({ length: 96 }, (_, i) => perimeter(0.2, 0.22)((TAU * i) / 96)),
        true,
      ),
    [],
  );
  const vehicles = useRef<Group>(null);
  const direction = useMemo(() => new Vector3(), []);
  const phase = useRef(0);
  useFrame((_, dt) => {
    if (!paused) phase.current = (phase.current + dt * 0.045) % 1;
    vehicles.current?.children.forEach((vehicle, i) => {
      const u = (phase.current + i / 3) % 1;
      track.getPointAt(u, vehicle.position);
      track.getPointAt((u + 0.004) % 1, direction);
      vehicle.lookAt(direction);
    });
  });
  return (
    <>
      <mesh>
        <tubeGeometry args={[track, 160, 0.028, 6, true]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.7} toneMapped={false} />
      </mesh>
      <group ref={vehicles}>
        {[0, 1, 2].map((i) => (
          <group key={i} scale={1.24}>
            <mesh position-y={0.073} rotation-x={Math.PI / 2}>
              <capsuleGeometry args={[0.065, 0.2, 4, 10]} />
              <meshStandardMaterial color="white" />
            </mesh>
            <mesh position-y={0.085} scale={[1, 0.46, 1]} rotation-x={Math.PI / 2}>
              <capsuleGeometry args={[0.069, 0.2, 4, 10]} />
              <meshStandardMaterial color="#224756" metalness={0.4} roughness={0.18} />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
}

function DominantFeatures({ paused }: { paused: boolean }) {
  const [base, top] = TOWER_LEVELS.living.elevation;
  const podium = TOWER_LEVELS.labs.elevation[0];
  const unit = dominant.roofAt(0.64)/(top-podium);
  return (
    <group position={[dominant.x, ROOF, dominant.z]} rotation-y={dominant.yaw}>
      <RoofDeck paused={paused} />
      <group position={[0,(base-podium)*unit,0.32]} scale={[0.018,unit,0.085]}>
        <Fins paused={paused} />
      </group>
      {/* Два озеленённых пролёта на высоте зимних садов разреза. */}
      {[-1,1].map(side => <group key={side} position={[side*0.19,(base-podium+(side<0 ? 10 : 30))*unit,0.66]}>
        <mesh position-y={0.14}><boxGeometry args={[0.29,0.28,0.095]} /><meshStandardMaterial color="#b1dfed" transparent opacity={0.26} depthWrite={false} /></mesh>
        <mesh position-y={0.013}><boxGeometry args={[0.29,0.026,0.075]} /><meshBasicMaterial color="#10b981" /></mesh>
        {[-1,0,1].map(i => <mesh key={i} position={[0.085*i,0.095,0]} scale={[0.055,i ? 0.08 : 0.13,0.047]}>
          <icosahedronGeometry args={[1,1]} /><meshStandardMaterial color={i ? '#78af59' : '#369665'} />
        </mesh>)}
        <mesh position-y={0.28}><boxGeometry args={[0.29,0.014,0.04]} /><meshBasicMaterial color="#ffdb8d" /></mesh>
      </group>)}
    </group>
  );
}

export const CampusFuture = memo(function CampusFuture({ paused }: { paused: boolean }) {
  return (
    <>
      <Galleries />
      <DominantFeatures paused={paused} />
      <ShuttleLoop paused={paused} />
    </>
  );
});
