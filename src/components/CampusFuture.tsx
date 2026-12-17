import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, Group, MathUtils, Vector3 } from 'three';
import { perimeter, petals, ROOF, TAU } from './campusGeometry';

const ring = [...petals].sort((a, b) => a.angle - b.angle);
const alpha = petals[0];

function Galleries() {
  return ring.slice(1).map((end, i) => {
    const start = ring[i];
    const dx = end.x - start.x,
      dz = end.z - start.z;
    const length = Math.hypot(dx, dz) - 0.8;
    return (
      <group
        key={end.tower.id}
        position={[(end.x + start.x) / 2, 1.1, (end.z + start.z) / 2]}
        rotation-y={-Math.atan2(dz, dx)}
      >
        <mesh>
          <boxGeometry args={[length, 0.18, 0.22]} />
          <meshPhysicalMaterial color="#79dbdf" roughness={0.12} transmission={0.55} thickness={0.1} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position-y={side * 0.09}>
            <boxGeometry args={[length, 0.022, 0.24]} />
            <meshStandardMaterial color={side > 0 ? '#f1f5f9' : '#10B981'} />
          </mesh>
        ))}
      </group>
    );
  });
}

function ShuttleLoop({ paused }: { paused: boolean }) {
  const track = useMemo(
    () =>
      new CatmullRomCurve3(
        Array.from({ length: 96 }, (_, i) => perimeter(0.31, 0.32)((TAU * i) / 96)),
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
        <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={0.7} toneMapped={false} />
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
    <group position={[alpha.x, ROOF + alpha.tower.heightUnits - 0.055, alpha.z]}>
      <group ref={dome} scale-y={0.02}>
        <mesh>
          <sphereGeometry args={[0.36, 24, 12, 0, TAU, 0, Math.PI / 2]} />
          <meshPhysicalMaterial color="#399ab3" metalness={0.32} roughness={0.1} transmission={0.22} />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[0.38, 1]} />
          <meshBasicMaterial color="#c4fff0" wireframe />
        </mesh>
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
              <meshBasicMaterial color="#10B981" />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

export function CampusFuture({ paused }: { paused: boolean }) {
  return (
    <>
      <Galleries />
      <SolarPort paused={paused} />
      <ShuttleLoop paused={paused} />
    </>
  );
}
