import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import {
  getAsphaltTexture,
  getBillboardTexture,
  getBuildingFacadeTexture,
  getStonePavingTexture
} from './proceduralTextures';

/**
 * InstancedMesh tree grove for smooth performance across the expanded 3D city.
 */
const CityTreeGrove: React.FC<{ positions: Array<[number, number, number]> }> = ({ positions }) => {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    positions.forEach(([x, y, z], i) => {
      const s = 0.8 + (i % 4) * 0.16;
      dummy.position.set(x, y + 1.3 * s, z);
      dummy.scale.set(s, s, s);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, y + 3.2 * s, z);
      dummy.scale.set(s * 1.15, s * 1.05, s * 1.15);
      dummy.updateMatrix();
      crownRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (crownRef.current) crownRef.current.instanceMatrix.needsUpdate = true;
  }, [positions]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, positions.length]} castShadow>
        <cylinderGeometry args={[0.16, 0.28, 2.6, 8]} />
        <meshStandardMaterial color="#5C3A21" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={crownRef} args={[undefined, undefined, positions.length]} castShadow>
        <dodecahedronGeometry args={[1.35, 1]} />
        <meshStandardMaterial color="#15803D" roughness={0.85} />
      </instancedMesh>
    </group>
  );
};

interface CampusEnvironmentProps {
  night: boolean;
  sunset: boolean;
}

const BroadleafTree: React.FC<{
  position: [number, number, number];
  scale?: number;
  variant?: number;
}> = ({ position, scale = 1, variant = 0 }) => {
  const leafPalette = [
    ['#166534', '#15803D', '#22C55E'],
    ['#14532D', '#16A34A', '#4ADE80'],
    ['#365314', '#4D7C0F', '#84CC16'],
    ['#065F46', '#059669', '#34D399']
  ][variant % 4];

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.35, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.28, 2.7, 10]} />
        <meshStandardMaterial color="#5C3A21" roughness={0.92} />
      </mesh>
      <mesh position={[0, 3.2, 0]} castShadow>
        <dodecahedronGeometry args={[1.15, 1]} />
        <meshStandardMaterial color={leafPalette[0]} roughness={0.86} />
      </mesh>
      <mesh position={[-0.7, 2.85, 0.28]} castShadow>
        <dodecahedronGeometry args={[0.8, 1]} />
        <meshStandardMaterial color={leafPalette[1]} roughness={0.84} />
      </mesh>
      <mesh position={[0.68, 2.9, -0.25]} castShadow>
        <dodecahedronGeometry args={[0.82, 1]} />
        <meshStandardMaterial color={leafPalette[2]} roughness={0.84} />
      </mesh>
    </group>
  );
};

const PalmTree: React.FC<{ position: [number, number, number]; scale?: number }> = ({
  position,
  scale = 1
}) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 2.4, 0]} castShadow>
      <cylinderGeometry args={[0.14, 0.24, 4.8, 8]} />
      <meshStandardMaterial color="#7C5A3C" roughness={0.92} />
    </mesh>
    {[0, 1, 2, 3, 4, 5].map((i) => {
      const ang = (i / 6) * Math.PI * 2;
      return (
        <mesh
          key={i}
          position={[Math.cos(ang) * 0.9, 4.65, Math.sin(ang) * 0.9]}
          rotation={[0.35 * Math.sin(ang), -ang, -0.45 * Math.cos(ang)]}
          castShadow
        >
          <boxGeometry args={[1.9, 0.08, 0.42]} />
          <meshStandardMaterial color="#15803D" roughness={0.78} />
        </mesh>
      );
    })}
  </group>
);

const FlowerBed: React.FC<{
  position: [number, number, number];
  size: [number, number];
  colors: string[];
}> = ({ position, size, colors }) => (
  <group position={position}>
    <mesh position={[0, 0.14, 0]} receiveShadow castShadow>
      <boxGeometry args={[size[0], 0.28, size[1]]} />
      <meshStandardMaterial color="#CBD5E1" roughness={0.65} />
    </mesh>
    <mesh position={[0, 0.29, 0]} receiveShadow>
      <boxGeometry args={[size[0] - 0.35, 0.06, size[1] - 0.35]} />
      <meshStandardMaterial color="#166534" roughness={0.92} />
    </mesh>
    {colors.map((c, idx) => {
      const x = -size[0] / 2 + 0.65 + (idx * (size[0] - 1.3)) / Math.max(1, colors.length - 1);
      return (
        <group key={idx}>
          <mesh position={[x, 0.42, -0.22]}>
            <dodecahedronGeometry args={[0.24, 0]} />
            <meshStandardMaterial color={c} roughness={0.8} />
          </mesh>
          <mesh position={[x + 0.2, 0.39, 0.24]}>
            <dodecahedronGeometry args={[0.2, 0]} />
            <meshStandardMaterial color={colors[(idx + 1) % colors.length]} roughness={0.8} />
          </mesh>
        </group>
      );
    })}
  </group>
);

const StreetLamp: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  night: boolean;
}> = ({ position, rotationY = 0, night }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 3.0, 0]} castShadow>
      <cylinderGeometry args={[0.06, 0.11, 6.0, 10]} />
      <meshStandardMaterial color="#0F172A" metalness={0.85} roughness={0.22} />
    </mesh>
    <mesh position={[0, 5.9, 0.55]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.045, 0.045, 1.1, 8]} />
      <meshStandardMaterial color="#0F172A" metalness={0.85} roughness={0.22} />
    </mesh>
    <mesh position={[0, 5.76, 1.02]}>
      <boxGeometry args={[0.42, 0.12, 0.6]} />
      <meshStandardMaterial
        color="#FFFBEB"
        emissive="#FDE68A"
        emissiveIntensity={night ? 3.5 : 0.4}
      />
    </mesh>
    {night && (
      <pointLight position={[0, 5.2, 1.1]} intensity={8} distance={14} color="#FEF08A" />
    )}
  </group>
);

const TrafficLight: React.FC<{
  position: [number, number, number];
  rotationY?: number;
}> = ({ position, rotationY = 0 }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 2.8, 0]} castShadow>
      <cylinderGeometry args={[0.08, 0.12, 5.6, 10]} />
      <meshStandardMaterial color="#1E293B" metalness={0.82} roughness={0.25} />
    </mesh>
    <mesh position={[0.9, 5.3, 0]}>
      <boxGeometry args={[1.9, 0.14, 0.14]} />
      <meshStandardMaterial color="#1E293B" metalness={0.82} roughness={0.25} />
    </mesh>
    <group position={[1.55, 4.9, 0.12]}>
      <mesh>
        <boxGeometry args={[0.42, 1.15, 0.28]} />
        <meshStandardMaterial color="#090D16" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.34, 0.15]}>
        <circleGeometry args={[0.11, 14]} />
        <meshBasicMaterial color="#EF4444" />
      </mesh>
      <mesh position={[0, 0, 0.15]}>
        <circleGeometry args={[0.11, 14]} />
        <meshBasicMaterial color="#F59E0B" />
      </mesh>
      <mesh position={[0, -0.34, 0.15]}>
        <circleGeometry args={[0.11, 14]} />
        <meshBasicMaterial color="#22C55E" />
      </mesh>
    </group>
  </group>
);

const PlazaFountain: React.FC<{ night: boolean }> = ({ night }) => {
  const jetGroupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!jetGroupRef.current) return;
    const pulse = 1 + Math.sin(clock.elapsedTime * 3.8) * 0.14;
    jetGroupRef.current.scale.y = pulse;
  });

  return (
    <group position={[0, 0, 12.2]} name="plaza-fountain">
      {/* Outer circular stone basin */}
      <mesh position={[0, 0.26, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[3.4, 3.7, 0.52, 48]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.32} metalness={0.1} />
      </mesh>
      {/* Glowing cyan underwater ring */}
      <mesh position={[0, 0.53, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.7, 2.95, 48]} />
        <meshStandardMaterial
          color="#22D3EE"
          emissive="#22D3EE"
          emissiveIntensity={night ? 2.4 : 0.7}
        />
      </mesh>
      {/* Crystal blue water surface */}
      <mesh position={[0, 0.48, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.05, 48]} />
        <meshPhysicalMaterial
          color="#0EA5E9"
          roughness={0.05}
          metalness={0.2}
          clearcoat={1}
          transparent
          opacity={0.86}
        />
      </mesh>
      {/* Sculptural tiered gold & marble centerpiece */}
      <mesh position={[0, 0.95, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.58, 1.25, 24]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.28} />
      </mesh>
      <mesh position={[0, 1.48, 0]} castShadow>
        <cylinderGeometry args={[1.28, 0.46, 0.28, 32]} />
        <meshStandardMaterial color="#D4AF37" metalness={0.88} roughness={0.18} />
      </mesh>
      <mesh position={[0, 2.05, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.34, 1.0, 20]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.28} />
      </mesh>
      {/* Animated rising crystal water jets */}
      <group ref={jetGroupRef} position={[0, 0.5, 0]}>
        <mesh position={[0, 2.6, 0]}>
          <cylinderGeometry args={[0.08, 0.16, 1.5, 12]} />
          <meshBasicMaterial color="#BAE6FD" transparent opacity={0.78} />
        </mesh>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const ang = (i / 8) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(ang) * 1.45, 0.72, Math.sin(ang) * 1.45]}
              rotation={[0.42 * Math.sin(ang), 0, -0.42 * Math.cos(ang)]}
            >
              <cylinderGeometry args={[0.03, 0.05, 1.75, 8]} />
              <meshBasicMaterial color="#E0F2FE" transparent opacity={0.7} />
            </mesh>
          );
        })}
      </group>
      {/* Surrounding flower arc */}
      {[-1, 1].map((side) => (
        <FlowerBed
          key={side}
          position={[side * 5.6, 0, 0]}
          size={[3.4, 2.2]}
          colors={['#EC4899', '#F59E0B', '#F8FAFC']}
        />
      ))}
    </group>
  );
};

interface CityTowerSpec {
  id: string;
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  base: string;
  glass: string;
  mullion: string;
  accent: string;
  cols: number;
  rows: number;
}

const CITY_TOWERS: CityTowerSpec[] = [
  // Rear skyline framing Service Center + 4-Story HQ + Expanded Showroom
  { id: 't1', x: -78, z: -48, w: 14, h: 38, d: 13, base: '#1E293B', glass: '#38BDF8', mullion: '#0F172A', accent: '#22D3EE', cols: 6, rows: 14 },
  { id: 't2', x: -54, z: -56, w: 16, h: 48, d: 14, base: '#0F2942', glass: '#0EA5E9', mullion: '#082F49', accent: '#F59E0B', cols: 7, rows: 18 },
  { id: 't3', x: -24, z: -60, w: 18, h: 56, d: 15, base: '#115E59', glass: '#5EEAD4', mullion: '#134E4A', accent: '#2DD4BF', cols: 8, rows: 20 },
  { id: 't4', x: 6, z: -58, w: 16, h: 46, d: 14, base: '#1E3A5F', glass: '#93C5FD', mullion: '#172554', accent: '#FDE68A', cols: 7, rows: 16 },
  { id: 't5', x: 34, z: -56, w: 17, h: 52, d: 14, base: '#312E81', glass: '#A5B4FC', mullion: '#1E1B4B', accent: '#38BDF8', cols: 7, rows: 19 },
  { id: 't6', x: 62, z: -50, w: 15, h: 42, d: 13, base: '#7C2D12', glass: '#FDBA74', mullion: '#431407', accent: '#FBBF24', cols: 6, rows: 15 },
  { id: 't7', x: 86, z: -42, w: 14, h: 34, d: 13, base: '#0F172A', glass: '#67E8F9', mullion: '#1E293B', accent: '#22D3EE', cols: 6, rows: 12 },
  // Outer North High-Rise Ring (Expansive metropolitan depth)
  { id: 't16', x: -118, z: -92, w: 20, h: 62, d: 16, base: '#0F172A', glass: '#38BDF8', mullion: '#082F49', accent: '#22D3EE', cols: 8, rows: 22 },
  { id: 't17', x: -84, z: -98, w: 18, h: 48, d: 15, base: '#1E3A8A', glass: '#93C5FD', mullion: '#172554', accent: '#FBBF24', cols: 7, rows: 18 },
  { id: 't18', x: -46, z: -102, w: 22, h: 68, d: 17, base: '#134E4A', glass: '#5EEAD4', mullion: '#042F2E', accent: '#2DD4BF', cols: 8, rows: 24 },
  { id: 't19', x: -8, z: -104, w: 20, h: 58, d: 16, base: '#1E293B', glass: '#BAE6FD', mullion: '#0F172A', accent: '#D4AF37', cols: 8, rows: 20 },
  { id: 't20', x: 30, z: -100, w: 19, h: 52, d: 16, base: '#4C1D95', glass: '#C4B5FD', mullion: '#2E1065', accent: '#38BDF8', cols: 7, rows: 18 },
  { id: 't21', x: 70, z: -96, w: 20, h: 60, d: 16, base: '#0C4A6E', glass: '#7DD3FC', mullion: '#082F49', accent: '#F59E0B', cols: 8, rows: 20 },
  { id: 't22', x: 112, z: -88, w: 18, h: 46, d: 15, base: '#7C2D12', glass: '#FDBA74', mullion: '#431407', accent: '#FBBF24', cols: 7, rows: 16 },
  // Left commercial district outside West cross street (X=-68)
  { id: 't8', x: -88, z: -18, w: 14, h: 26, d: 15, base: '#334155', glass: '#CBD5E1', mullion: '#1E293B', accent: '#F59E0B', cols: 5, rows: 10 },
  { id: 't9', x: -86, z: 6, w: 15, h: 20, d: 14, base: '#065F46', glass: '#6EE7B7', mullion: '#064E3B', accent: '#34D399', cols: 6, rows: 8 },
  { id: 't10', x: -84, z: 48, w: 16, h: 28, d: 14, base: '#1E3A8A', glass: '#93C5FD', mullion: '#172554', accent: '#38BDF8', cols: 6, rows: 11 },
  { id: 't23', x: -124, z: -12, w: 18, h: 36, d: 16, base: '#1E293B', glass: '#67E8F9', mullion: '#0F172A', accent: '#22D3EE', cols: 7, rows: 13 },
  { id: 't24', x: -124, z: 24, w: 17, h: 28, d: 15, base: '#0F766E', glass: '#99F6E4', mullion: '#115E59', accent: '#F59E0B', cols: 6, rows: 11 },
  // Right commercial district outside East cross street (X=+68)
  { id: 't11', x: 88, z: -16, w: 14, h: 28, d: 15, base: '#1E293B', glass: '#7DD3FC', mullion: '#0F172A', accent: '#D4AF37', cols: 6, rows: 11 },
  { id: 't12', x: 88, z: 8, w: 14, h: 19, d: 13, base: '#3F3F46', glass: '#E4E4E7', mullion: '#27272A', accent: '#F43F5E', cols: 5, rows: 8 },
  { id: 't13', x: 84, z: 48, w: 16, h: 24, d: 14, base: '#0C4A6E', glass: '#38BDF8', mullion: '#082F49', accent: '#22D3EE', cols: 6, rows: 9 },
  { id: 't25', x: 124, z: -18, w: 18, h: 38, d: 16, base: '#312E81', glass: '#A5B4FC', mullion: '#1E1B4B', accent: '#38BDF8', cols: 7, rows: 14 },
  { id: 't26', x: 124, z: 22, w: 17, h: 26, d: 15, base: '#9A3412', glass: '#FED7AA', mullion: '#431407', accent: '#FBBF24', cols: 6, rows: 10 },
  // Opposite side of boulevard: Commercial plazas & residential mid-rises
  { id: 't14', x: -42, z: 54, w: 18, h: 12, d: 12, base: '#334155', glass: '#BAE6FD', mullion: '#1E293B', accent: '#F59E0B', cols: 7, rows: 5 },
  { id: 't15', x: 42, z: 54, w: 18, h: 12, d: 12, base: '#0F766E', glass: '#99F6E4', mullion: '#115E59', accent: '#2DD4BF', cols: 7, rows: 5 },
  { id: 't27', x: -12, z: 58, w: 16, h: 10, d: 11, base: '#334155', glass: '#FDE68A', mullion: '#1E293B', accent: '#F59E0B', cols: 6, rows: 4 },
  { id: 't28', x: 14, z: 58, w: 16, h: 10, d: 11, base: '#0C4A6E', glass: '#7DD3FC', mullion: '#082F49', accent: '#22D3EE', cols: 6, rows: 4 },
  { id: 't29', x: -82, z: 96, w: 20, h: 22, d: 14, base: '#475569', glass: '#E2E8F0', mullion: '#1E293B', accent: '#F43F5E', cols: 7, rows: 9 },
  { id: 't30', x: 82, z: 96, w: 20, h: 20, d: 14, base: '#1E3A5F', glass: '#93C5FD', mullion: '#172554', accent: '#38BDF8', cols: 7, rows: 8 }
];

const CityTower: React.FC<{ spec: CityTowerSpec; night: boolean }> = ({ spec, night }) => {
  const tex = useMemo(
    () =>
      getBuildingFacadeTexture(
        spec.id,
        spec.base,
        spec.glass,
        spec.mullion,
        night,
        spec.cols,
        spec.rows
      ),
    [spec, night]
  );

  return (
    <group position={[spec.x, 0, spec.z]}>
      <mesh position={[0, spec.h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[spec.w, spec.h, spec.d]} />
        <meshStandardMaterial
          map={tex}
          emissive={night ? '#FFFFFF' : '#000000'}
          emissiveMap={night ? tex : undefined}
          emissiveIntensity={night ? 0.55 : 0}
          roughness={0.32}
          metalness={0.35}
        />
      </mesh>
      {/* Stepped architectural crown + LED accent halo */}
      <mesh position={[0, spec.h + 0.9, 0]}>
        <boxGeometry args={[spec.w * 0.72, 1.8, spec.d * 0.72]} />
        <meshStandardMaterial color={spec.mullion} metalness={0.75} roughness={0.28} />
      </mesh>
      <mesh position={[0, spec.h + 0.12, 0]}>
        <boxGeometry args={[spec.w + 0.3, 0.24, spec.d + 0.3]} />
        <meshStandardMaterial
          color={spec.accent}
          emissive={spec.accent}
          emissiveIntensity={night ? 2.2 : 0.45}
        />
      </mesh>
      {/* Roof antenna spire on taller towers */}
      {spec.h >= 38 && (
        <mesh position={[0, spec.h + 4.4, 0]}>
          <cylinderGeometry args={[0.08, 0.16, 5.4, 8]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.2} />
        </mesh>
      )}
    </group>
  );
};

const ParkingLot: React.FC<{ startX: number; z: number; bays: number; night: boolean }> = ({
  startX,
  z,
  bays,
  night
}) => (
  <group position={[startX, 0.02, z]}>
    {/* Asphalt parking pad */}
    <mesh position={[(bays * 4.2) / 2 - 2.1, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[bays * 4.2 + 1.2, 6.8]} />
      <meshStandardMaterial color="#27303F" roughness={0.88} />
    </mesh>
    {/* White bay divider stripes & wheel stops */}
    {Array.from({ length: bays + 1 }).map((_, i) => (
      <mesh key={i} position={[i * 4.2 - 2.1, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.14, 5.8]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.5} />
      </mesh>
    ))}
    {/* EV Charging Pedestal with cyan/emerald glow */}
    <group position={[0, 0, -3.5]}>
      <mesh position={[0, 0.85, 0]} castShadow>
        <boxGeometry args={[0.45, 1.7, 0.35]} />
        <meshStandardMaterial color="#0F172A" metalness={0.7} roughness={0.25} />
      </mesh>
      <mesh position={[0, 1.18, 0.19]}>
        <boxGeometry args={[0.28, 0.45, 0.03]} />
        <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={night ? 2.5 : 1.0} />
      </mesh>
    </group>
  </group>
);

export const CampusEnvironment: React.FC<CampusEnvironmentProps> = ({ night, sunset }) => {
  const asphaltTex = useMemo(() => getAsphaltTexture(14, 2), []);
  const pavingTex = useMemo(() => getStonePavingTexture(12, 8), []);

  return (
    <group name="campus-environment">
      {/* Expansive metropolitan ground base (zero floating island edge!) */}
      <mesh position={[0, -0.18, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[540, 500]} />
        <meshStandardMaterial color={night ? '#08101C' : '#64748B'} roughness={0.95} />
      </mesh>

      {/* Outer Ring Road Network */}
      {[-76, 76].map((rz) => (
        <mesh key={`ring-h-${rz}`} position={[0, 0.015, rz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[360, 12]} />
          <meshStandardMaterial color="#1F2937" roughness={0.88} />
        </mesh>
      ))}
      {[-108, 108].map((rx) => (
        <mesh key={`ring-v-${rx}`} position={[rx, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[12, 300]} />
          <meshStandardMaterial color="#1F2937" roughness={0.88} />
        </mesh>
      ))}

      {/* West & East Landscaped City Parks with emerald ponds */}
      {[-88, 88].map((px) => (
        <group key={`park-${px}`} position={[px, -0.04, 26]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[28, 30]} />
            <meshStandardMaterial color={night ? '#143322' : '#2E7D46'} roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[6.5, 32]} />
            <meshPhysicalMaterial color="#0EA5E9" roughness={0.08} clearcoat={1} />
          </mesh>
        </group>
      ))}

      {/* High-efficiency InstancedMesh outer tree forest */}
      <CityTreeGrove
        positions={[
          [-98, 0, 16], [-94, 0, 34], [-80, 0, 36], [-78, 0, 18], [-104, 0, 56], [-96, 0, -34], [-72, 0, -38],
          [98, 0, 16], [94, 0, 34], [80, 0, 36], [78, 0, 18], [104, 0, 56], [96, 0, -34], [72, 0, -38],
          [-64, 0, 62], [-28, 0, 66], [0, 0, 66], [28, 0, 66], [64, 0, 62],
          [-40, 0, -40], [-14, 0, -40], [16, 0, -40], [44, 0, -40]
        ]}
      />

      {/* Lush campus lawn surround */}
      <mesh position={[0, -0.09, -6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[162, 70]} />
        <meshStandardMaterial color={night ? '#0F271B' : '#2D6A43'} roughness={0.92} />
      </mesh>

      {/* Paved granite campus plaza uniting Service Center, 10-Story HQ & 2-Story Mega Showroom */}
      <mesh position={[0, 0.002, -4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[142, 54]} />
        <meshStandardMaterial map={pavingTex} color="#334155" roughness={0.62} metalness={0.14} />
      </mesh>

      {/* Main East-West dark asphalt boulevard (Z = 24.5 to 36.5) */}
      <mesh position={[0, 0.02, 30.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[240, 12.2]} />
        <meshStandardMaterial map={asphaltTex} roughness={0.84} />
      </mesh>

      {/* North-South cross streets on East & West */}
      {[-74, 74].map((rx) => (
        <mesh key={rx} position={[rx, 0.018, 4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10.5, 160]} />
          <meshStandardMaterial color="#1F2937" roughness={0.88} />
        </mesh>
      ))}

      {/* Double yellow boulevard center lines */}
      {[-0.22, 0.22].map((dz) => (
        <mesh key={dz} position={[0, 0.032, 30.2 + dz]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[178, 0.16]} />
          <meshStandardMaterial color="#FACC15" roughness={0.5} />
        </mesh>
      ))}

      {/* Dashed white lane dividers along boulevard */}
      {Array.from({ length: 22 }).map((_, i) => (
        <React.Fragment key={i}>
          <mesh position={[-80 + i * 7.6, 0.03, 27.2]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[3.4, 0.16]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.5} />
          </mesh>
          <mesh position={[-80 + i * 7.6, 0.03, 33.2]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[3.4, 0.16]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.5} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Zebra pedestrian crosswalks at campus entrance & intersections */}
      {[-40, 0, 40].map((cx) => (
        <group key={cx} position={[cx, 0.033, 30.2]}>
          {[-4.4, -2.6, -0.8, 1.0, 2.8, 4.4].map((dz) => (
            <mesh key={dz} position={[0, 0, dz]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[3.2, 0.65]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Raised stone sidewalks along front boulevard */}
      <mesh position={[0, 0.07, 22.0]} receiveShadow>
        <boxGeometry args={[180, 0.14, 4.2]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.07, 38.4]} receiveShadow>
        <boxGeometry args={[180, 0.14, 4.2]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.78} />
      </mesh>

      {/* Grand Entrance Brand Portal / Gate */}
      <group position={[0, 0, 21.6]} name="entrance-gate">
        {[-11.5, 11.5].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh position={[0, 3.3, 0]} castShadow>
              <boxGeometry args={[0.9, 6.6, 0.9]} />
              <meshStandardMaterial color="#0B1730" metalness={0.8} roughness={0.22} />
            </mesh>
            <mesh position={[0, 3.3, 0.48]}>
              <boxGeometry args={[0.14, 6.2, 0.08]} />
              <meshStandardMaterial
                color="#22D3EE"
                emissive="#22D3EE"
                emissiveIntensity={night ? 2.6 : 1.0}
              />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 6.55, 0]} castShadow>
          <boxGeometry args={[24.4, 1.35, 1.1]} />
          <meshStandardMaterial color="#0B1730" metalness={0.76} roughness={0.24} />
        </mesh>
        <mesh position={[0, 5.9, 0.56]}>
          <boxGeometry args={[24.2, 0.14, 0.1]} />
          <meshStandardMaterial
            color="#D4AF37"
            emissive="#D4AF37"
            emissiveIntensity={night ? 1.8 : 0.4}
            metalness={0.9}
          />
        </mesh>
        <Text
          position={[0, 6.6, 0.62]}
          fontSize={0.78}
          color="#FDE68A"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
        >
          ANH TUẤN AUTO
        </Text>
      </group>

      {/* Courtyard Centerpiece Water Fountain (NO robot anywhere!) */}
      <PlazaFountain night={night} />

      {/* Clearly Marked West (Garage) & East (Mega Showroom) Parking Lots */}
      <ParkingLot startX={-55.0} z={10.2} bays={4} night={night} />
      <ParkingLot startX={25.0} z={12.4} bays={5} night={night} />

      {/* Colorful Landscaping positioned cleanly outside all 3 buildings */}
      {[
        [-64, 0, 18], [-64, 0, 4], [-64, 0, -10], [-64, 0, -24],
        [61, 0, 18], [61, 0, 4], [61, 0, -10], [61, 0, -24],
        [-18, 0, 20.8], [18, 0, 20.8], [-32, 0, 38.6], [32, 0, 38.6]
      ].map((pos, idx) => (
        <BroadleafTree
          key={`tree-${idx}`}
          position={pos as [number, number, number]}
          scale={0.88 + (idx % 3) * 0.14}
          variant={idx}
        />
      ))}

      {[-14, 14, -28, 28].map((px) => (
        <PalmTree key={`palm-${px}`} position={[px, 0, 21.0]} scale={0.96} />
      ))}

      <FlowerBed position={[-10.5, 0, 17.5]} size={[7.2, 1.8]} colors={['#F43F5E', '#FBBF24', '#FFFFFF']} />
      <FlowerBed position={[10.5, 0, 17.5]} size={[7.2, 1.8]} colors={['#A855F7', '#38BDF8', '#FDE68A']} />

      {/* Outdoor wooden benches along the central plaza */}
      {[-8.5, 8.5].map((bx) => (
        <group key={bx} position={[bx, 0, 12.2]} rotation={[0, bx < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          <mesh position={[0, 0.44, 0]} castShadow>
            <boxGeometry args={[2.0, 0.12, 0.56]} />
            <meshStandardMaterial color="#92400E" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.72, -0.24]} castShadow>
            <boxGeometry args={[2.0, 0.46, 0.1]} />
            <meshStandardMaterial color="#92400E" roughness={0.75} />
          </mesh>
        </group>
      ))}

      {/* Street Lamps along both sides of boulevard */}
      {[-40, -24, -8, 8, 24, 40].map((lx) => (
        <StreetLamp key={`sl-n-${lx}`} position={[lx, 0, 23.4]} night={night} />
      ))}
      {[-34, -14, 14, 34].map((lx) => (
        <StreetLamp key={`sl-s-${lx}`} position={[lx, 0, 37.2]} rotationY={Math.PI} night={night} />
      ))}

      {/* Traffic lights at both intersections */}
      <TrafficLight position={[-42, 0, 23.8]} />
      <TrafficLight position={[42, 0, 36.6]} rotationY={Math.PI} />

      {/* Subtle warm sunset bounce */}
      {sunset && <hemisphereLight args={['#FDBA74', '#1E293B', 0.4]} />}

      {/* Rich Urban Skyline with Lit Glass Curtain-Wall Facades */}
      <group name="urban-skyline">
        {CITY_TOWERS.map((spec) => (
          <CityTower key={spec.id} spec={spec} night={night} />
        ))}
      </group>

      {/* Times Square / Manhattan Glowing LED Billboards */}
      <NycBillboards night={night} />
    </group>
  );
};

const NycBillboards: React.FC<{ night: boolean }> = ({ night }) => {
  const b1 = useMemo(() => getBillboardTexture('AT AUTO', 'FLAGSHIP MANHATTAN', '#07111F', '#0C4A6E', '#22D3EE'), []);
  const b2 = useMemo(() => getBillboardTexture('PORSCHE 911', 'TEST DRIVE TODAY', '#450A0A', '#7F1D1D', '#FDE68A'), []);
  const b3 = useMemo(() => getBillboardTexture('EV FUTURE', 'VINFAST · TAYCAN · XM', '#042F2E', '#0F766E', '#34D399'), []);
  const b4 = useMemo(() => getBillboardTexture('NYC LUXURY', 'MERCEDES · BMW · LEXUS', '#1E1B4B', '#312E81', '#F59E0B'), []);

  const boards: Array<{ pos: [number, number, number]; rot: number; tex: THREE.CanvasTexture; size: [number, number] }> = [
    { pos: [-54, 24, -48.6], rot: 0, tex: b2, size: [14, 7] },
    { pos: [-24, 30, -52.2], rot: 0, tex: b1, size: [16, 8] },
    { pos: [34, 28, -48.6], rot: 0, tex: b3, size: [15, 7.5] },
    { pos: [62, 22, -43.2], rot: 0, tex: b4, size: [13, 6.5] },
    { pos: [-80, 14, -18], rot: Math.PI / 2, tex: b1, size: [13, 6.5] },
    { pos: [80, 16, -16], rot: -Math.PI / 2, tex: b2, size: [13, 6.5] }
  ];

  return (
    <group name="nyc-led-billboards">
      {boards.map((b, i) => (
        <mesh key={i} position={b.pos} rotation={[0, b.rot, 0]}>
          <planeGeometry args={b.size} />
          <meshStandardMaterial
            map={b.tex}
            emissive="#FFFFFF"
            emissiveMap={b.tex}
            emissiveIntensity={night ? 1.85 : 0.75}
          />
        </mesh>
      ))}
    </group>
  );
};
