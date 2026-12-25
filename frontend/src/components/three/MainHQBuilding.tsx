import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import {
  FLOOR_HEIGHT,
  FLOOR_THEMES,
  HQ_CENTER,
  HQ_DEPTH,
  HQ_HEIGHT,
  HQ_WIDTH,
  TOTAL_FLOORS
} from './campusLayout';

interface MainHQBuildingProps {
  activeFloor: number | null;
  facadeVisible: boolean;
  night: boolean;
  sunset: boolean;
}

const BalconyPlant: React.FC<{ position: [number, number, number]; scale?: number }> = ({
  position,
  scale = 1
}) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.24, 0]} castShadow>
      <boxGeometry args={[0.7, 0.48, 0.7]} />
      <meshStandardMaterial color="#1E293B" roughness={0.55} metalness={0.25} />
    </mesh>
    <mesh position={[0, 0.92, 0]} castShadow>
      <dodecahedronGeometry args={[0.42, 1]} />
      <meshStandardMaterial color="#15803D" roughness={0.82} />
    </mesh>
    <mesh position={[0.22, 0.82, 0.14]} castShadow>
      <dodecahedronGeometry args={[0.26, 0]} />
      <meshStandardMaterial color="#22C55E" roughness={0.85} />
    </mesh>
  </group>
);

/**
 * Furnished modern executive interior for Upper Tower Floors 5–10
 * so looking through the crystal curtain walls reveals active offices everywhere!
 */
const UpperFloorInterior: React.FC<{ floor: number; accent: string; led: string; night: boolean }> = ({
  floor,
  accent,
  led,
  night
}) => {
  const isLounge = floor === 10;
  const isExec = floor >= 8;

  return (
    <group position={[0, 0.1, 0]}>
      {/* Warm luxury floor carpet / stone */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[HQ_WIDTH - 1.2, 0.06, HQ_DEPTH - 1.2]} />
        <meshStandardMaterial
          color={isLounge ? '#0F172A' : isExec ? '#1E293B' : '#162436'}
          roughness={0.45}
          metalness={0.2}
        />
      </mesh>
      {isLounge ? (
        // Floor 10 Sky Lounge bar & sofas overlooking Manhattan
        <group>
          <mesh position={[0, 0.65, -4.5]} castShadow>
            <boxGeometry args={[12, 1.15, 1.4]} />
            <meshStandardMaterial color="#0B1730" roughness={0.25} metalness={0.5} />
          </mesh>
          <mesh position={[0, 1.25, -4.5]}>
            <boxGeometry args={[12.2, 0.08, 1.55]} />
            <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 2.2 : 1.0} />
          </mesh>
          {[-10, -3.5, 3.5, 10].map((sx) => (
            <group key={sx} position={[sx, 0, 3.2]}>
              <mesh position={[0, 0.42, 0]} castShadow>
                <boxGeometry args={[3.4, 0.56, 1.0]} />
                <meshStandardMaterial color="#0F766E" roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.34, 1.2]}>
                <boxGeometry args={[1.6, 0.36, 0.8]} />
                <meshStandardMaterial color="#D4AF37" metalness={0.85} roughness={0.2} />
              </mesh>
            </group>
          ))}
        </group>
      ) : (
        // Workstations & glass conference cluster on Floors 5–9
        <group>
          {[-11.5, -5.8, 0, 5.8, 11.5].map((dx) => (
            <group key={dx} position={[dx, 0, 1.8]}>
              <mesh position={[0, 0.72, 0]} castShadow>
                <boxGeometry args={[2.8, 0.09, 1.2]} />
                <meshStandardMaterial color={isExec ? '#5C3A21' : '#E2E8F0'} roughness={0.3} />
              </mesh>
              <mesh position={[0, 1.04, -0.25]}>
                <boxGeometry args={[1.4, 0.5, 0.05]} />
                <meshStandardMaterial color={led} emissive={led} emissiveIntensity={night ? 1.8 : 0.7} />
              </mesh>
              <mesh position={[0, 0.44, 0.9]}>
                <boxGeometry args={[0.6, 0.78, 0.6]} />
                <meshStandardMaterial color="#0F172A" />
              </mesh>
            </group>
          ))}
          {/* Back executive conference wall screen */}
          <mesh position={[0, 2.2, -HQ_DEPTH / 2 + 0.42]}>
            <planeGeometry args={[10.5, 2.4]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={night ? 1.2 : 0.45} />
          </mesh>
        </group>
      )}
    </group>
  );
};

const GlassElevatorTower: React.FC<{ visibleTop: number; night: boolean }> = ({
  visibleTop,
  night
}) => {
  const cabinRef = useRef<THREE.Group>(null);
  const maxTravel = Math.max(0.2, visibleTop - 3.6);

  useFrame(({ clock }) => {
    if (!cabinRef.current) return;
    if (visibleTop <= 4.7) {
      cabinRef.current.position.y = 1.6;
      return;
    }
    const wave = (Math.sin(clock.elapsedTime * 0.34) + 1) * 0.5;
    cabinRef.current.position.y = 1.45 + wave * maxTravel;
  });

  const shaftZ = -HQ_DEPTH / 2 - 1.4;
  const shaftW = 5.4;
  const shaftD = 2.6;

  return (
    <group position={[0, 0, shaftZ]}>
      {[-shaftW / 2, shaftW / 2].map((x) =>
        [-shaftD / 2, shaftD / 2].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, visibleTop / 2, z]} castShadow>
            <boxGeometry args={[0.3, visibleTop, 0.3]} />
            <meshStandardMaterial color="#07111F" metalness={0.88} roughness={0.18} />
          </mesh>
        ))
      )}
      <mesh position={[0, visibleTop / 2, -shaftD / 2]} renderOrder={5}>
        <planeGeometry args={[shaftW - 0.1, visibleTop]} />
        <meshPhysicalMaterial
          color="#22D3EE"
          transparent
          opacity={0.16}
          roughness={0.05}
          clearcoat={1}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {[-shaftW / 2 + 0.08, shaftW / 2 - 0.08].map((x) => (
        <mesh key={x} position={[x, visibleTop / 2, -shaftD / 2 - 0.06]}>
          <boxGeometry args={[0.1, visibleTop, 0.08]} />
          <meshStandardMaterial
            color="#22D3EE"
            emissive="#22D3EE"
            emissiveIntensity={night ? 3.0 : 1.1}
          />
        </mesh>
      ))}
      <group ref={cabinRef} position={[0, 1.5, 0]}>
        <mesh castShadow>
          <boxGeometry args={[3.4, 2.75, 1.85]} />
          <meshPhysicalMaterial color="#0B1730" metalness={0.78} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.1, -0.94]}>
          <planeGeometry args={[2.9, 1.8]} />
          <meshStandardMaterial color="#FEF3C7" emissive="#FBBF24" emissiveIntensity={night ? 2.6 : 1.2} />
        </mesh>
        <mesh position={[0, 1.42, 0]}>
          <boxGeometry args={[3.5, 0.14, 1.95]} />
          <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={2.0} />
        </mesh>
      </group>
    </group>
  );
};

export const MainHQBuilding: React.FC<MainHQBuildingProps> = ({
  activeFloor,
  facadeVisible,
  night,
  sunset
}) => {
  const allFloors = Array.from({ length: TOTAL_FLOORS }, (_, i) => i + 1);
  const floorsToRender = activeFloor ? [activeFloor] : allFloors;
  const visibleTop = activeFloor ? activeFloor * FLOOR_HEIGHT : HQ_HEIGHT;
  const glassOpacity = night ? 0.19 : sunset ? 0.15 : 0.12;
  const glassTint = night ? '#22D3EE' : sunset ? '#BAE6FD' : '#7DD3FC';

  return (
    <group position={HQ_CENTER} name="main-hq-building">
      {/* Grand granite Manhattan podium plinth */}
      <mesh position={[0, -0.06, 0.8]} receiveShadow castShadow>
        <boxGeometry args={[HQ_WIDTH + 3.6, 0.18, HQ_DEPTH + 4.8]} />
        <meshStandardMaterial color="#0B1728" roughness={0.5} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.04, 0.8]} receiveShadow>
        <boxGeometry args={[HQ_WIDTH + 2.4, 0.05, HQ_DEPTH + 3.4]} />
        <meshStandardMaterial color="#1E293B" roughness={0.35} metalness={0.3} />
      </mesh>

      {/* Rear panoramic glass elevator shaft climbing all 10 stories */}
      <GlassElevatorTower visibleTop={visibleTop} night={night} />

      {/* Render all 10 floors cleanly with crystal-clear curtain wall glass */}
      {floorsToRender.map((floor) => {
        const y0 = (floor - 1) * FLOOR_HEIGHT;
        const theme = FLOOR_THEMES[floor] || FLOOR_THEMES[1];
        const midY = y0 + FLOOR_HEIGHT / 2;

        return (
          <group key={floor} name={`hq-floor-${floor}`}>
            {/* Structural Floor Slab */}
            <mesh position={[0, y0 - 0.04, 0]} receiveShadow castShadow>
              <boxGeometry args={[HQ_WIDTH, 0.22, HQ_DEPTH]} />
              <meshStandardMaterial color="#1E293B" roughness={0.4} metalness={0.25} />
            </mesh>

            {/* Architectural Spandrel Fascia + Cyan LED Ribbon */}
            <group position={[0, y0 + 0.06, 0]}>
              <mesh position={[0, 0, HQ_DEPTH / 2 + 0.12]} castShadow>
                <boxGeometry args={[HQ_WIDTH + 0.65, 0.56, 0.36]} />
                <meshStandardMaterial color={theme.primary} metalness={0.62} roughness={0.24} />
              </mesh>
              <mesh position={[0, -0.18, HQ_DEPTH / 2 + 0.33]}>
                <boxGeometry args={[HQ_WIDTH + 0.72, 0.13, 0.08]} />
                <meshStandardMaterial
                  color={theme.accent}
                  metalness={0.88}
                  roughness={0.18}
                  emissive={theme.accent}
                  emissiveIntensity={night ? 0.65 : 0.1}
                />
              </mesh>
              <mesh position={[0, 0.22, HQ_DEPTH / 2 + 0.32]}>
                <boxGeometry args={[HQ_WIDTH + 0.68, 0.09, 0.07]} />
                <meshStandardMaterial
                  color={theme.led}
                  emissive={theme.led}
                  emissiveIntensity={night ? 2.8 : sunset ? 1.6 : 0.9}
                />
              </mesh>

              {/* Left & Right edge fascia */}
              {[-1, 1].map((side) => (
                <group key={side} position={[side * (HQ_WIDTH / 2 + 0.12), 0, 0]}>
                  <mesh castShadow>
                    <boxGeometry args={[0.36, 0.56, HQ_DEPTH + 0.5]} />
                    <meshStandardMaterial color={theme.primary} metalness={0.6} roughness={0.26} />
                  </mesh>
                  <mesh position={[side * 0.2, 0.22, 0]}>
                    <boxGeometry args={[0.06, 0.09, HQ_DEPTH + 0.5]} />
                    <meshStandardMaterial color={theme.led} emissive={theme.led} emissiveIntensity={night ? 2.2 : 0.75} />
                  </mesh>
                </group>
              ))}
              <mesh position={[0, 0, -HQ_DEPTH / 2 - 0.12]}>
                <boxGeometry args={[HQ_WIDTH + 0.65, 0.56, 0.34]} />
                <meshStandardMaterial color={theme.primary} metalness={0.58} roughness={0.28} />
              </mesh>
            </group>

            {/* Warm ceiling light strips visible through crystal glass */}
            {[-11, 0, 11].map((lx) => (
              <mesh key={lx} position={[lx, y0 + FLOOR_HEIGHT - 0.22, 2.5]}>
                <boxGeometry args={[7.2, 0.06, 0.45]} />
                <meshStandardMaterial
                  color="#FFFBEB"
                  emissive={floor >= 9 ? '#FDE68A' : '#E0F2FE'}
                  emissiveIntensity={night ? 2.4 : 0.95}
                />
              </mesh>
            ))}

            {/* Key glowing interior lighting on alternating floors at night */}
            {night && (floor === 1 || floor === 4 || floor === 7 || floor === 10) && (
              <pointLight
                position={[0, y0 + 3.0, 4]}
                intensity={22}
                distance={28}
                color={floor === 4 || floor === 10 ? '#FDE68A' : '#22D3EE'}
              />
            )}

            {/* Upper Tower Floors (5–10) real interior offices */}
            {floor >= 5 && (
              <group position={[0, y0, 0]}>
                <UpperFloorInterior floor={floor} accent={theme.accent} led={theme.led} night={night} />
              </group>
            )}

            {/* Structural columns */}
            {[-HQ_WIDTH / 2 + 0.35, -5.3, 5.3, HQ_WIDTH / 2 - 0.35].map((cx) =>
              [-HQ_DEPTH / 2 + 0.35, HQ_DEPTH / 2 - 0.35].map((cz) => (
                <mesh key={`${cx}-${cz}`} position={[cx, midY, cz]} castShadow>
                  <boxGeometry args={[0.42, FLOOR_HEIGHT, 0.42]} />
                  <meshStandardMaterial color="#07111F" metalness={0.86} roughness={0.2} />
                </mesh>
              ))
            )}

            {/* Subtle dark architectural back wall */}
            <mesh position={[0, midY, -HQ_DEPTH / 2 + 0.14]} receiveShadow>
              <boxGeometry args={[HQ_WIDTH - 0.8, FLOOR_HEIGHT - 0.24, 0.28]} />
              <meshStandardMaterial color="#0F1B2E" roughness={0.55} metalness={0.25} />
            </mesh>

            {/* Left pier with crisp cyan floor number plaque */}
            <group position={[-HQ_WIDTH / 2 - 0.45, midY, HQ_DEPTH / 2 - 0.4]}>
              <mesh castShadow>
                <boxGeometry args={[1.15, FLOOR_HEIGHT, 1.35]} />
                <meshStandardMaterial color={theme.primary} metalness={0.58} roughness={0.25} />
              </mesh>
              <Text position={[0, 0, 0.72]} fontSize={0.44} color={theme.led} anchorX="center" anchorY="middle" fontWeight="bold">
                {theme.label}
              </Text>
            </group>

            {/* Right champagne vertical illuminated rib */}
            <group position={[HQ_WIDTH / 2 + 0.45, midY, HQ_DEPTH / 2 - 0.4]}>
              <mesh castShadow>
                <boxGeometry args={[0.85, FLOOR_HEIGHT, 1.4]} />
                <meshStandardMaterial color={theme.accent} metalness={0.82} roughness={0.2} />
              </mesh>
              <mesh position={[0.44, 0, 0.72]}>
                <boxGeometry args={[0.1, FLOOR_HEIGHT, 0.1]} />
                <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 2.6 : 0.9} />
              </mesh>
            </group>

            {/* Sky-Garden Balconies on Floors 3, 6, 9 */}
            {(floor === 3 || floor === 6 || floor === 9) && (
              <group position={[floor === 6 ? 11 : -11, y0 + 0.1, HQ_DEPTH / 2 + 1.05]}>
                <mesh receiveShadow castShadow>
                  <boxGeometry args={[9.4, 0.2, 2.0]} />
                  <meshStandardMaterial color="#1E293B" roughness={0.4} metalness={0.2} />
                </mesh>
                <mesh position={[0, 0.62, 0.96]} renderOrder={5}>
                  <boxGeometry args={[9.3, 1.02, 0.06]} />
                  <meshPhysicalMaterial color="#22D3EE" transparent opacity={0.22} roughness={0.05} clearcoat={1} depthWrite={false} />
                </mesh>
                <BalconyPlant position={[-3.4, 0.1, 0.2]} scale={1.1} />
                <BalconyPlant position={[0, 0.1, 0.3]} scale={0.9} />
                <BalconyPlant position={[3.4, 0.1, 0.2]} scale={1.15} />
              </group>
            )}

            {/* Ultra-clear curtain wall glass */}
            {facadeVisible && (
              <group name={`hq-glass-floor-${floor}`}>
                <mesh position={[0, midY + 0.12, HQ_DEPTH / 2 + 0.04]} renderOrder={6}>
                  <planeGeometry args={[HQ_WIDTH - 0.5, FLOOR_HEIGHT - 0.68]} />
                  <meshPhysicalMaterial
                    color={glassTint}
                    transparent
                    opacity={glassOpacity}
                    roughness={0.04}
                    metalness={0.18}
                    clearcoat={1}
                    depthWrite={false}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                {[-14.2, -10.8, -7.4, -4.0, 0, 4.0, 7.4, 10.8, 14.2].map((mx) => (
                  <mesh key={mx} position={[mx, midY + 0.1, HQ_DEPTH / 2 + 0.1]}>
                    <boxGeometry args={[0.1, FLOOR_HEIGHT - 0.6, 0.16]} />
                    <meshStandardMaterial color="#07111F" metalness={0.86} roughness={0.18} />
                  </mesh>
                ))}
                {[-1, 1].map((side) => (
                  <mesh
                    key={side}
                    position={[side * (HQ_WIDTH / 2 + 0.02), midY + 0.12, 0]}
                    rotation={[0, Math.PI / 2, 0]}
                    renderOrder={6}
                  >
                    <planeGeometry args={[HQ_DEPTH - 0.5, FLOOR_HEIGHT - 0.68]} />
                    <meshPhysicalMaterial
                      color={glassTint}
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
      })}

      {/* Grand Ground Entrance Canopy */}
      {(!activeFloor || activeFloor === 1) && (
        <group position={[0, 0, HQ_DEPTH / 2 + 2.4]}>
          <mesh position={[0, 4.3, 0.1]} castShadow receiveShadow>
            <boxGeometry args={[13.6, 0.36, 5.0]} />
            <meshStandardMaterial color="#07111F" metalness={0.78} roughness={0.2} />
          </mesh>
          <mesh position={[0, 4.14, 2.52]}>
            <boxGeometry args={[13.2, 0.1, 0.1]} />
            <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 3.2 : 1.2} />
          </mesh>
          {[-5.9, 5.9].map((x) => (
            <mesh key={x} position={[x, 2.15, 2.0]} castShadow>
              <cylinderGeometry args={[0.24, 0.3, 4.3, 20]} />
              <meshStandardMaterial color="#D4AF37" metalness={0.9} roughness={0.16} />
            </mesh>
          ))}
          <Text position={[0, 4.76, 2.48]} fontSize={0.58} color="#FDE68A" anchorX="center" anchorY="middle" fontWeight="bold">
            ANH TUẤN AUTO · HQ TOWER
          </Text>
        </group>
      )}

      {/* Iconic Manhattan Rooftop Crown, Helipad, Spire & Giant Logo (Full 10-Story View) */}
      {!activeFloor && (
        <group position={[0, HQ_HEIGHT, 0]} name="hq-rooftop">
          <mesh position={[0, 0.25, 0]} receiveShadow castShadow>
            <boxGeometry args={[HQ_WIDTH + 1.2, 0.55, HQ_DEPTH + 1.2]} />
            <meshStandardMaterial color="#07111F" metalness={0.68} roughness={0.24} />
          </mesh>
          <mesh position={[0, 0.5, HQ_DEPTH / 2 + 0.65]}>
            <boxGeometry args={[HQ_WIDTH + 1.3, 0.16, 0.12]} />
            <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 3.2 : 1.3} />
          </mesh>

          {/* Helipad Deck with glowing ring & H */}
          <group position={[9.5, 0.56, -1]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[5.4, 32]} />
              <meshStandardMaterial color="#1E293B" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[4.5, 4.9, 32]} />
              <meshStandardMaterial color="#FACC15" emissive="#FACC15" emissiveIntensity={night ? 1.8 : 0.4} />
            </mesh>
            <Text position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={4.2} color="#FFFFFF" anchorX="center" anchorY="middle" fontWeight="bold">
              H
            </Text>
          </group>

          {/* Architectural Stepped Crown + Antenna Spire */}
          <mesh position={[-5.5, 1.8, -1.5]} castShadow>
            <boxGeometry args={[18, 2.8, 12]} />
            <meshStandardMaterial color="#0B1F3A" metalness={0.72} roughness={0.25} />
          </mesh>
          <mesh position={[-5.5, 9.2, -1.5]}>
            <cylinderGeometry args={[0.14, 0.48, 12.6, 12]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.18} />
          </mesh>
          <mesh position={[-5.5, 15.6, -1.5]}>
            <sphereGeometry args={[0.35, 12, 12]} />
            <meshBasicMaterial color="#EF4444" />
          </mesh>

          {/* Giant Illuminated Brand Crown Sign */}
          <group position={[0, 2.9, HQ_DEPTH / 2 - 0.1]}>
            <mesh castShadow>
              <boxGeometry args={[28.5, 3.6, 0.65]} />
              <meshStandardMaterial color="#07111F" metalness={0.78} roughness={0.2} />
            </mesh>
            <mesh position={[0, 1.84, 0]}>
              <boxGeometry args={[28.9, 0.16, 0.72]} />
              <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 3.4 : 1.3} />
            </mesh>
            <mesh position={[0, -1.84, 0]}>
              <boxGeometry args={[28.9, 0.16, 0.72]} />
              <meshStandardMaterial color="#D4AF37" emissive="#D4AF37" emissiveIntensity={night ? 2.4 : 0.9} />
            </mesh>
            <Text position={[0, 0.35, 0.4]} fontSize={2.0} color="#FDE68A" anchorX="center" anchorY="middle" fontWeight="bold">
              ANH TUẤN AUTO
            </Text>
            <Text position={[0, -1.0, 0.4]} fontSize={0.55} color="#22D3EE" anchorX="center" anchorY="middle" letterSpacing={0.14}>
              NEW YORK LUXURY HEADQUARTERS
            </Text>
          </group>
        </group>
      )}
    </group>
  );
};
