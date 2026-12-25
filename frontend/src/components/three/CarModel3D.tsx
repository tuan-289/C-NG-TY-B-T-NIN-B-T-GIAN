import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

export type ProceduralCarVariant = 'sedan' | 'coupe' | 'suv' | 'offroad' | 'taxi';

interface CarModel3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  color?: string;
  scale?: number;
  variant?: ProceduralCarVariant;
  rotateSlowly?: boolean;
  headlightsOn?: boolean;
  onClick?: () => void;
}

export const CarModel3D: React.FC<CarModel3DProps> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  color = '#0F2557',
  scale = 1,
  variant = 'suv',
  rotateSlowly = false,
  headlightsOn = false,
  onClick
}) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (rotateSlowly && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.35;
    }
  });

  const isTaxi = variant === 'taxi';
  const isOffroad = variant === 'offroad';
  const isCoupe = variant === 'coupe';
  const isSuv = variant === 'suv' || isOffroad;

  const wheelRadius = isOffroad ? 0.39 : isSuv ? 0.35 : isCoupe ? 0.3 : 0.31;
  const bodyW = isOffroad ? 1.92 : isSuv ? 1.88 : isCoupe ? 1.88 : 1.82;
  const bodyH = isOffroad ? 0.78 : isSuv ? 0.68 : isCoupe ? 0.48 : 0.56;
  const bodyL = isOffroad ? 4.48 : isSuv ? 4.38 : isCoupe ? 4.35 : 4.35;
  const bodyY = wheelRadius + bodyH / 2 + (isOffroad ? 0.08 : isCoupe ? -0.02 : 0.02);

  const cabinH = isOffroad ? 0.72 : isSuv ? 0.62 : isCoupe ? 0.44 : 0.52;
  const cabinL = isOffroad ? 2.75 : isSuv ? 2.45 : isCoupe ? 1.8 : 2.1;
  const cabinZ = isOffroad ? -0.35 : isSuv ? -0.28 : isCoupe ? -0.26 : -0.22;
  const cabinY = bodyY + bodyH / 2 + cabinH / 2 - 0.06;

  const paintColor = isTaxi ? '#FACC15' : color;

  const wheelPositions: [number, number, number][] = [
    [-bodyW / 2 + 0.08, wheelRadius, bodyL * 0.3],
    [bodyW / 2 - 0.08, wheelRadius, bodyL * 0.3],
    [-bodyW / 2 + 0.08, wheelRadius, -bodyL * 0.3],
    [bodyW / 2 - 0.08, wheelRadius, -bodyL * 0.3]
  ];

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={rotation}
      scale={scale}
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick();
        }
      }}
    >
      {/* Underbody chassis skirt */}
      <mesh position={[0, wheelRadius + 0.03, 0]} castShadow receiveShadow>
        <boxGeometry args={[bodyW - 0.14, 0.13, bodyL - 0.34]} />
        <meshStandardMaterial color="#090D16" roughness={0.7} metalness={0.35} />
      </mesh>

      {/* Main sculpted metallic body shell */}
      <RoundedBox
        args={[bodyW, bodyH, bodyL]}
        radius={isOffroad ? 0.12 : 0.19}
        smoothness={4}
        position={[0, bodyY, 0]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          color={paintColor}
          metalness={isTaxi ? 0.35 : 0.78}
          roughness={isTaxi ? 0.32 : 0.15}
          clearcoat={1}
          clearcoatRoughness={0.05}
        />
      </RoundedBox>

      {/* Sculpted hood crease & sport rear diffuser / spoiler */}
      <RoundedBox
        args={[bodyW - 0.3, 0.08, bodyL * 0.36]}
        radius={0.04}
        smoothness={2}
        position={[0, bodyY + bodyH / 2 + 0.01, bodyL * 0.28]}
      >
        <meshPhysicalMaterial color={paintColor} metalness={0.75} roughness={0.16} clearcoat={1} />
      </RoundedBox>

      {isCoupe && (
        <mesh position={[0, bodyY + bodyH / 2 + 0.09, -bodyL / 2 + 0.26]} castShadow>
          <boxGeometry args={[bodyW - 0.22, 0.06, 0.28]} />
          <meshStandardMaterial color="#0F172A" metalness={0.85} roughness={0.18} />
        </mesh>
      )}

      {/* NYC Taxi Illuminated Roof Sign */}
      {isTaxi && (
        <mesh position={[0, cabinY + cabinH / 2 + 0.16, cabinZ + 0.2]}>
          <boxGeometry args={[0.72, 0.2, 0.28]} />
          <meshStandardMaterial color="#FFFBEB" emissive="#FDE047" emissiveIntensity={headlightsOn ? 2.8 : 0.9} />
        </mesh>
      )}

      {/* Panoramic dark glass cabin */}
      <RoundedBox
        args={[bodyW - 0.22, cabinH, cabinL]}
        radius={0.1}
        smoothness={3}
        position={[0, cabinY, cabinZ]}
        castShadow
      >
        <meshPhysicalMaterial color="#0A1424" metalness={0.58} roughness={0.05} clearcoat={1} />
      </RoundedBox>
      <mesh position={[0, cabinY - 0.03, cabinZ + cabinL / 2 + 0.2]} rotation={[isCoupe ? -0.78 : -0.65, 0, 0]}>
        <boxGeometry args={[bodyW - 0.28, cabinH + 0.08, 0.14]} />
        <meshPhysicalMaterial color="#0A1424" metalness={0.62} roughness={0.05} clearcoat={1} />
      </mesh>
      <mesh position={[0, cabinY - 0.03, cabinZ - cabinL / 2 - 0.15]} rotation={[isOffroad ? 0.2 : isCoupe ? 0.72 : 0.48, 0, 0]}>
        <boxGeometry args={[bodyW - 0.28, cabinH + 0.02, 0.14]} />
        <meshPhysicalMaterial color="#0A1424" metalness={0.62} roughness={0.05} clearcoat={1} />
      </mesh>

      {/* Roof panel + SUV rails */}
      <RoundedBox
        args={[bodyW - 0.26, 0.07, cabinL - 0.1]}
        radius={0.03}
        smoothness={2}
        position={[0, cabinY + cabinH / 2 + 0.02, cabinZ]}
        castShadow
      >
        <meshPhysicalMaterial color={paintColor} metalness={0.8} roughness={0.15} clearcoat={1} />
      </RoundedBox>

      {/* Chrome grille & DRL LED Headlights */}
      <mesh position={[0, bodyY - 0.04, bodyL / 2 + 0.015]}>
        <boxGeometry args={[bodyW * 0.56, bodyH * 0.46, 0.06]} />
        <meshStandardMaterial color="#090D16" metalness={0.88} roughness={0.22} />
      </mesh>
      {[-bodyW * 0.36, bodyW * 0.36].map((hx) => (
        <mesh key={`hl-${hx}`} position={[hx, bodyY + 0.11, bodyL / 2 + 0.02]}>
          <boxGeometry args={[0.4, 0.12, 0.05]} />
          <meshStandardMaterial
            color="#FFFBEB"
            emissive="#FEF3C7"
            emissiveIntensity={headlightsOn ? 3.8 : 1.2}
          />
        </mesh>
      ))}
      <mesh position={[0, bodyY + 0.12, -bodyL / 2 - 0.02]}>
        <boxGeometry args={[bodyW * 0.86, 0.09, 0.045]} />
        <meshStandardMaterial
          color="#DC2626"
          emissive="#EF4444"
          emissiveIntensity={headlightsOn ? 3.0 : 1.3}
        />
      </mesh>

      {/* Mirrors & handles */}
      {[-1, 1].map((side) => (
        <group key={`side-${side}`}>
          <mesh position={[side * (bodyW / 2 + 0.08), cabinY - 0.15, 0.65]}>
            <boxGeometry args={[0.2, 0.12, 0.22]} />
            <meshPhysicalMaterial color={paintColor} metalness={0.82} roughness={0.15} clearcoat={1} />
          </mesh>
          <mesh position={[side * (bodyW / 2 + 0.015), bodyY + 0.13, 0.22]}>
            <boxGeometry args={[0.03, 0.045, 0.24]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.94} roughness={0.14} />
          </mesh>
        </group>
      ))}

      {/* Alloy Wheels + Brake Calipers */}
      {wheelPositions.map((wp, idx) => {
        const outDir = wp[0] > 0 ? 1 : -1;
        return (
          <group key={idx} position={wp}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[wheelRadius, wheelRadius, 0.25, 24]} />
              <meshStandardMaterial color="#090D16" roughness={0.78} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]} position={[outDir * 0.125, 0, 0]}>
              <cylinderGeometry args={[wheelRadius * 0.66, wheelRadius * 0.66, 0.03, 18]} />
              <meshStandardMaterial color="#E2E8F0" metalness={0.94} roughness={0.12} />
            </mesh>
            {[0, 1, 2, 3, 4].map((spoke) => (
              <mesh
                key={spoke}
                position={[outDir * 0.142, 0, 0]}
                rotation={[(spoke * Math.PI * 2) / 5, 0, 0]}
              >
                <boxGeometry args={[0.022, wheelRadius * 1.18, 0.04]} />
                <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.16} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
};
