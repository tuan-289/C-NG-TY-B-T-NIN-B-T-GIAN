import React, { useMemo } from 'react';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import {
  SHOWROOM_CENTER,
  SHOWROOM_DEPTH,
  SHOWROOM_HEIGHT,
  SHOWROOM_LEVEL_HEIGHT,
  SHOWROOM_WIDTH
} from './campusLayout';
import { getBillboardTexture, getMarbleFloorTexture } from './proceduralTextures';

interface LuxuryShowroomProps {
  facadeVisible: boolean;
  night: boolean;
  sunset: boolean;
}

const ShowroomPlant: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    <mesh position={[0, 0.34, 0]} castShadow>
      <cylinderGeometry args={[0.38, 0.28, 0.68, 16]} />
      <meshStandardMaterial color="#1E293B" roughness={0.35} metalness={0.25} />
    </mesh>
    <mesh position={[0, 1.55, 0]} castShadow>
      <dodecahedronGeometry args={[0.58, 1]} />
      <meshStandardMaterial color="#166534" roughness={0.78} />
    </mesh>
  </group>
);

export const LuxuryShowroom: React.FC<LuxuryShowroomProps> = ({
  facadeVisible,
  night,
  sunset
}) => {
  const darkMarble = useMemo(() => getMarbleFloorTexture('dark'), []);
  const ledBanner = useMemo(
    () =>
      getBillboardTexture(
        'ANH TUẤN AUTO',
        'MANHATTAN LUXURY FLAGSHIP SHOWROOM · 22 SIÊU XE',
        '#07111F',
        '#0F3D3E',
        '#22D3EE'
      ),
    []
  );
  const glassOpacity = night ? 0.16 : sunset ? 0.14 : 0.11;

  return (
    <group position={SHOWROOM_CENTER} name="mega-luxury-showroom">
      {/* Ground Level Glossy Dark Marble Floor */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[SHOWROOM_WIDTH, 0.14, SHOWROOM_DEPTH]} />
        <meshPhysicalMaterial
          map={darkMarble}
          roughness={0.12}
          metalness={0.32}
          clearcoat={1}
          clearcoatRoughness={0.05}
        />
      </mesh>
      {/* Glowing gold & cyan exterior podium trim */}
      <mesh position={[0, 0.06, SHOWROOM_DEPTH / 2 + 0.16]}>
        <boxGeometry args={[SHOWROOM_WIDTH + 0.6, 0.14, 0.28]} />
        <meshStandardMaterial color="#D4AF37" metalness={0.9} roughness={0.18} />
      </mesh>

      {/* Level 2 Mezzanine Gallery Slab (fits 8 VIP cars with glass balustrade overlooking Level 1!) */}
      <group position={[0, SHOWROOM_LEVEL_HEIGHT, -3.6]}>
        <mesh receiveShadow castShadow>
          <boxGeometry args={[SHOWROOM_WIDTH - 0.8, 0.28, SHOWROOM_DEPTH - 8.2]} />
          <meshPhysicalMaterial map={darkMarble} roughness={0.14} metalness={0.3} clearcoat={0.9} />
        </mesh>
        {/* Front glass balustrade overlooking Level 1 */}
        <mesh position={[0, 0.68, (SHOWROOM_DEPTH - 8.2) / 2]} renderOrder={5}>
          <boxGeometry args={[SHOWROOM_WIDTH - 1.2, 1.05, 0.08]} />
          <meshPhysicalMaterial color="#22D3EE" transparent opacity={0.22} roughness={0.05} clearcoat={1} depthWrite={false} />
        </mesh>
        <mesh position={[0, 1.2, (SHOWROOM_DEPTH - 8.2) / 2]}>
          <boxGeometry args={[SHOWROOM_WIDTH - 1.1, 0.08, 0.1]} />
          <meshStandardMaterial color="#D4AF37" metalness={0.9} roughness={0.16} />
        </mesh>
        <mesh position={[0, 0.02, (SHOWROOM_DEPTH - 8.2) / 2 + 0.06]}>
          <boxGeometry args={[SHOWROOM_WIDTH - 0.8, 0.12, 0.08]} />
          <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 2.6 : 1.0} />
        </mesh>
      </group>

      {/* Architectural Grand Staircase connecting Level 1 -> Level 2 VIP Gallery */}
      <group position={[SHOWROOM_WIDTH / 2 - 2.6, 0.1, 6.2]}>
        {Array.from({ length: 12 }).map((_, i) => (
          <mesh key={i} position={[0, i * 0.56 + 0.28, -i * 0.72]} castShadow>
            <boxGeometry args={[3.2, 0.14, 0.78]} />
            <meshStandardMaterial color="#0F172A" metalness={0.65} roughness={0.25} />
          </mesh>
        ))}
      </group>

      {/* Solid Rear Wall with Giant Illuminated Showroom LED Billboard */}
      <group position={[0, SHOWROOM_HEIGHT / 2, -SHOWROOM_DEPTH / 2 + 0.22]}>
        <mesh receiveShadow castShadow>
          <boxGeometry args={[SHOWROOM_WIDTH, SHOWROOM_HEIGHT, 0.44]} />
          <meshStandardMaterial color="#07111F" roughness={0.4} metalness={0.35} />
        </mesh>
        <mesh position={[0, 1.2, 0.25]}>
          <planeGeometry args={[20.5, 6.2]} />
          <meshStandardMaterial
            map={ledBanner}
            emissive="#FFFFFF"
            emissiveMap={ledBanner}
            emissiveIntensity={night ? 1.45 : 0.7}
          />
        </mesh>
      </group>

      {/* Structural steel columns */}
      {[-SHOWROOM_WIDTH / 2 + 0.4, -10.5, 0, 10.5, SHOWROOM_WIDTH / 2 - 0.4].map((cx) =>
        [-SHOWROOM_DEPTH / 2 + 0.4, SHOWROOM_DEPTH / 2 - 0.4].map((cz) => (
          <mesh key={`${cx}-${cz}`} position={[cx, SHOWROOM_HEIGHT / 2, cz]} castShadow>
            <boxGeometry args={[0.48, SHOWROOM_HEIGHT, 0.48]} />
            <meshStandardMaterial color="#07111F" metalness={0.86} roughness={0.2} />
          </mesh>
        ))
      )}

      {/* VIP Reception Desk & Consultation Lounge */}
      <group position={[-15.5, 0.08, -10.2]}>
        <mesh position={[0, 0.62, 0]} castShadow>
          <boxGeometry args={[6.2, 1.18, 1.3]} />
          <meshStandardMaterial color="#0F172A" roughness={0.22} metalness={0.3} />
        </mesh>
        <mesh position={[0, 1.24, 0]}>
          <boxGeometry args={[6.4, 0.09, 1.44]} />
          <meshStandardMaterial color="#D4AF37" metalness={0.92} roughness={0.16} />
        </mesh>
        <mesh position={[0, 0.6, 0.68]}>
          <boxGeometry args={[5.8, 0.08, 0.05]} />
          <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={2.0} />
        </mesh>
      </group>

      <ShowroomPlant position={[-20.2, 0.08, -11.5]} />
      <ShowroomPlant position={[20.2, 0.08, -11.5]} />
      <ShowroomPlant position={[-20.2, 0.08, 11.5]} />

      {/* Bright Interior Dealership Lighting (makes cars gleam day & night!) */}
      <pointLight position={[-10, 11.2, 2]} intensity={night ? 32 : 16} distance={34} color="#FFFFFF" />
      <pointLight position={[10, 11.2, 2]} intensity={night ? 32 : 16} distance={34} color="#E0F2FE" />
      <pointLight position={[0, 5.2, 8]} intensity={night ? 26 : 12} distance={30} color="#FEF3C7" />

      {/* Cantilevered Roof Crown + Overhead LED Ring Lights + Giant Sign */}
      <group position={[0, SHOWROOM_HEIGHT, 0]}>
        <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
          <boxGeometry args={[SHOWROOM_WIDTH + 1.8, 0.62, SHOWROOM_DEPTH + 1.8]} />
          <meshStandardMaterial color="#07111F" metalness={0.75} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.16, SHOWROOM_DEPTH / 2 + 0.94]}>
          <boxGeometry args={[SHOWROOM_WIDTH + 1.9, 0.22, 0.12]} />
          <meshStandardMaterial color="#D4AF37" metalness={0.92} roughness={0.14} emissive="#D4AF37" emissiveIntensity={night ? 1.1 : 0.2} />
        </mesh>
        <mesh position={[0, -0.08, SHOWROOM_DEPTH / 2 + 0.9]}>
          <boxGeometry args={[SHOWROOM_WIDTH + 1.7, 0.1, 0.09]} />
          <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 3.0 : 1.2} />
        </mesh>

        {/* Suspended rectangular LED showroom light frames */}
        {[-14, -4.5, 4.5, 14].map((lx) => (
          <mesh key={lx} position={[lx, -0.8, 6]}>
            <boxGeometry args={[6.2, 0.08, 6.2]} />
            <meshStandardMaterial color="#FFFFFF" emissive="#E0F2FE" emissiveIntensity={night ? 2.6 : 1.2} wireframe />
          </mesh>
        ))}

        {/* Rooftop Mega Showroom Sign */}
        <group position={[0, 1.85, SHOWROOM_DEPTH / 2 + 0.4]}>
          <mesh castShadow>
            <boxGeometry args={[28.5, 2.5, 0.56]} />
            <meshStandardMaterial color="#07111F" metalness={0.78} roughness={0.2} />
          </mesh>
          <mesh position={[0, 1.28, 0]}>
            <boxGeometry args={[28.9, 0.14, 0.62]} />
            <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 3.2 : 1.2} />
          </mesh>
          <Text position={[0, 0.24, 0.34]} fontSize={1.32} color="#FDE68A" anchorX="center" anchorY="middle" fontWeight="bold">
            ANH TUẤN AUTO SHOWROOM
          </Text>
          <Text position={[0, -0.68, 0.34]} fontSize={0.44} color="#22D3EE" anchorX="center" anchorY="middle" letterSpacing={0.14}>
            MEGA 2-STORY LUXURY PAVILION · 22 SHOWCASE BAYS
          </Text>
        </group>
      </group>

      {/* Ultra-clear Wrap-Around Glass Facade */}
      {facadeVisible && (
        <group name="mega-showroom-glass">
          <mesh position={[0, SHOWROOM_HEIGHT / 2, SHOWROOM_DEPTH / 2 + 0.02]} renderOrder={6}>
            <planeGeometry args={[SHOWROOM_WIDTH - 0.6, SHOWROOM_HEIGHT - 0.4]} />
            <meshPhysicalMaterial
              color="#7DD3FC"
              transparent
              opacity={glassOpacity}
              roughness={0.04}
              metalness={0.18}
              clearcoat={1}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              position={[side * (SHOWROOM_WIDTH / 2 + 0.02), SHOWROOM_HEIGHT / 2, 0]}
              rotation={[0, Math.PI / 2, 0]}
              renderOrder={6}
            >
              <planeGeometry args={[SHOWROOM_DEPTH - 0.6, SHOWROOM_HEIGHT - 0.4]} />
              <meshPhysicalMaterial
                color="#7DD3FC"
                transparent
                opacity={glassOpacity}
                roughness={0.04}
                metalness={0.18}
                clearcoat={1}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};
