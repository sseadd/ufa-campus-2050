import { memo, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, Color, Group, InstancedMesh, MathUtils, Object3D, Vector3 } from 'three';
import { perimeter, petals, ROOF, TAU } from './campusGeometry';
import { useCampus } from '../context/CampusContext';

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

function SolarPort({ paused }: { paused: boolean }) {
  const {winterEnabled} = useCampus();
  const dome = useRef<Group>(null);
  const drone = useRef<Group>(null);
  const time = useRef(0);
  useFrame((_, dt) => {
    if (!dome.current || !drone.current) return;
    if (!paused) time.current += dt;
    const t = time.current;
    dome.current.scale.y = paused ? 1 : MathUtils.damp(dome.current.scale.y, 1, 5, dt);
    drone.current.position.set(Math.sin(t) * 0.68, 0.54 + Math.sin(3 * t) * 0.075, Math.cos(t) * 0.42);
    drone.current.rotation.y = t;
  });
  return (
    <group position={[dominant.x, ROOF + dominant.roofAt(0), dominant.z]} rotation-y={dominant.yaw}>
      <group rotation-x={Math.atan(dominant.roofAt(0) - dominant.roofAt(1))}>
      <mesh position-y={0.006}>
        <cylinderGeometry args={[0.34, 0.34, 0.04, 32]} />
        <meshStandardMaterial color="#acbfc9" metalness={0.55} roughness={0.24} />
      </mesh>
      <group ref={dome} position-y={0.025} scale-y={0.02}>
        <mesh>
          <sphereGeometry args={[0.32, 24, 10, 0, TAU, 0, Math.PI / 2]} />
          <meshPhysicalMaterial color="#399ab3" metalness={0.32} roughness={0.1} transmission={0.22} />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[0.335, 1]} />
          <meshBasicMaterial color="#c4fff0" wireframe />
        </mesh>
      </group>
      </group>
      <group ref={drone} scale={1.35}>
        <mesh scale={[1, 0.62, 1.6]}>
          <sphereGeometry args={[0.075, 12, 8]} />
          <meshStandardMaterial color="#f1f5f9" />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation-y={(i * Math.PI) / 2 + Math.PI / 4}>
            <mesh position-x={0.09}>
              <boxGeometry args={[0.18, 0.018, 0.025]} />
              <meshStandardMaterial color="#263850" />
            </mesh>
            <mesh position={[0.16, 0.016, 0]} rotation-x={Math.PI / 2}>
              <torusGeometry args={[0.062, 0.011, 5, 16]} />
              <meshBasicMaterial color={winterEnabled ? '#F59E0B' : '#10B981'} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

export const CampusFuture = memo(function CampusFuture({ paused }: { paused: boolean }) {
  return (
    <>
      <Galleries />
      <SolarPort paused={paused} />
      <ShuttleLoop paused={paused} />
    </>
  );
});
