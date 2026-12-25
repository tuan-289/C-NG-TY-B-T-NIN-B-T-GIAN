import React, { useMemo } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { Room } from '../../types';
import { getDashboardScreenTexture, getMarbleFloorTexture } from './proceduralTextures';
import { NormalizedGlbCar } from './CampusCars';
import { CarModel3D } from './CarModel3D';

interface RoomInterior3DProps {
  room: Room;
  isSelected: boolean;
  showLabels: boolean;
  activeFloor: number | null;
  onSelect: (room: Room) => void;
}

const DeskSet: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  screenColor?: string;
  deskColor?: string;
  chairColor?: string;
  executive?: boolean;
}> = ({
  position,
  rotationY = 0,
  screenColor = '#0EA5E9',
  deskColor = '#F8FAFC',
  chairColor = '#1E293B',
  executive = false
}) => {
  const w = executive ? 2.5 : 1.7;
  const d = executive ? 1.1 : 0.85;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.08, d]} />
        <meshStandardMaterial color={deskColor} roughness={0.28} metalness={0.14} />
      </mesh>
      <mesh position={[-w / 2 + 0.1, 0.38, 0]} castShadow>
        <boxGeometry args={[0.07, 0.76, d - 0.12]} />
        <meshStandardMaterial color={executive ? '#D4AF37' : '#334155'} metalness={0.82} roughness={0.22} />
      </mesh>
      <mesh position={[w / 2 - 0.1, 0.38, 0]} castShadow>
        <boxGeometry args={[0.07, 0.76, d - 0.12]} />
        <meshStandardMaterial color={executive ? '#D4AF37' : '#334155'} metalness={0.82} roughness={0.22} />
      </mesh>
      {/* Monitor */}
      <mesh position={[0, 1.07, -d / 4]} castShadow>
        <boxGeometry args={[executive ? 1.12 : 0.78, 0.44, 0.04]} />
        <meshStandardMaterial color="#0F172A" metalness={0.82} />
      </mesh>
      <mesh position={[0, 1.07, -d / 4 + 0.025]}>
        <planeGeometry args={[executive ? 1.02 : 0.72, 0.38]} />
        <meshStandardMaterial color={screenColor} emissive={screenColor} emissiveIntensity={0.8} />
      </mesh>
      {/* Ergonomic chair */}
      <group position={[0, 0, d / 2 + 0.46]}>
        <mesh position={[0, 0.46, 0]} castShadow>
          <boxGeometry args={[0.56, 0.09, 0.52]} />
          <meshStandardMaterial color={chairColor} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.84, 0.24]} castShadow>
          <boxGeometry args={[0.52, 0.68, 0.09]} />
          <meshStandardMaterial color={chairColor} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.44, 10]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.85} />
        </mesh>
      </group>
    </group>
  );
};

const FilingCabinet: React.FC<{ position: [number, number, number]; color?: string }> = ({
  position,
  color = '#E2E8F0'
}) => (
  <group position={position}>
    <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.1, 1.8, 0.55]} />
      <meshStandardMaterial color={color} metalness={0.22} roughness={0.38} />
    </mesh>
    {[0.45, 0.95, 1.45].map((y, idx) => (
      <mesh key={idx} position={[0, y, 0.285]}>
        <boxGeometry args={[0.88, 0.04, 0.025]} />
        <meshStandardMaterial color="#D4AF37" metalness={0.88} roughness={0.2} />
      </mesh>
    ))}
  </group>
);

const PottedPlant: React.FC<{ position: [number, number, number]; scale?: number }> = ({
  position,
  scale = 1
}) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.26, 0]} castShadow>
      <cylinderGeometry args={[0.26, 0.2, 0.52, 12]} />
      <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.85, 0]} castShadow>
      <dodecahedronGeometry args={[0.42, 0]} />
      <meshStandardMaterial color="#15803D" roughness={0.82} />
    </mesh>
  </group>
);

const SofaSet: React.FC<{
  position: [number, number, number];
  sofaColor?: string;
  tableColor?: string;
}> = ({ position, sofaColor = '#0F766E', tableColor = '#D4AF37' }) => (
  <group position={position}>
    <mesh position={[0, 0.34, -0.8]} castShadow>
      <boxGeometry args={[2.9, 0.44, 0.82]} />
      <meshStandardMaterial color={sofaColor} roughness={0.72} />
    </mesh>
    <mesh position={[0, 0.68, -1.1]} castShadow>
      <boxGeometry args={[2.9, 0.44, 0.22]} />
      <meshStandardMaterial color={sofaColor} roughness={0.72} />
    </mesh>
    <mesh position={[0, 0.26, 0.28]} castShadow>
      <boxGeometry args={[1.6, 0.36, 0.78]} />
      <meshPhysicalMaterial color={tableColor} roughness={0.18} metalness={0.55} clearcoat={0.8} />
    </mesh>
  </group>
);

export const RoomInterior3D: React.FC<RoomInterior3DProps> = ({
  room,
  isSelected,
  showLabels,
  activeFloor,
  onSelect
}) => {
  const { posX, posY, posZ, width, depth, roomType, accentColor } = room;

  const lobbyMarble = useMemo(() => getMarbleFloorTexture('light'), []);
  const kpiTex = useMemo(
    () => getDashboardScreenTexture('DOANH SỐ & HIỆU SUẤT AI', accentColor || '#38BDF8', 'bars'),
    [accentColor]
  );
  const cmdTex = useMemo(
    () => getDashboardScreenTexture('TRUNG TÂM ĐIỀU HÀNH AI 3D', '#22D3EE', 'command'),
    []
  );
  const brandTex = useMemo(
    () => getDashboardScreenTexture('ANH TUẤN AUTO', '#FDE68A', 'brand'),
    []
  );

  const floorColors: Record<string, string> = {
    lobby: '#F8FAFC',
    executive: '#E7D8C5',
    boardroom: '#DCE4F0',
    service: '#CBD5E1',
    lounge: '#EFE5D8',
    creative: '#FCE7F3',
    support: '#CCFBF1',
    it: '#E0E7FF',
    analytics: '#EDE9FE',
    finance: '#DBEAFE',
    hr: '#F3E8FF',
    command: '#0F172A'
  };
  const floorColor = floorColors[roomType] || '#F1F5F9';

  return (
    <group position={[posX, posY, posZ]}>
      {/* Room Floor */}
      <mesh
        position={[0, 0.09, 0]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelect(room);
        }}
      >
        <boxGeometry args={[width - 0.18, 0.08, depth - 0.18]} />
        <meshStandardMaterial
          map={roomType === 'lobby' ? lobbyMarble : undefined}
          color={isSelected ? '#DBEAFE' : floorColor}
          roughness={roomType === 'lobby' ? 0.12 : 0.42}
          metalness={roomType === 'lobby' ? 0.2 : 0.08}
        />
      </mesh>

      {/* Colored front accent threshold strip */}
      <mesh position={[0, 0.14, depth / 2 - 0.14]}>
        <boxGeometry args={[width - 0.28, 0.04, 0.1]} />
        <meshStandardMaterial
          color={isSelected ? '#FBBF24' : accentColor}
          emissive={isSelected ? '#F59E0B' : accentColor}
          emissiveIntensity={isSelected ? 1.2 : 0.2}
        />
      </mesh>

      {/* Crystal-clear interior glass partition walls (depthWrite: false so nothing gets obscured!) */}
      <mesh position={[-width / 2 + 0.06, 2.0, 0]} renderOrder={4}>
        <planeGeometry args={[depth - 0.25, 3.85]} />
        <meshPhysicalMaterial
          color="#BAE6FD"
          transparent
          opacity={0.11}
          roughness={0.05}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[width / 2 - 0.06, 2.0, 0]} renderOrder={4}>
        <planeGeometry args={[depth - 0.25, 3.85]} />
        <meshPhysicalMaterial
          color="#BAE6FD"
          transparent
          opacity={0.11}
          roughness={0.05}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* --- FLOOR 1: GRAND LOBBY --- */}
      {roomType === 'lobby' && (
        <group>
          {/* Curved luxury reception counter */}
          <mesh position={[0, 0.65, -7.2]} castShadow receiveShadow>
            <boxGeometry args={[5.8, 1.15, 1.3]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.16} metalness={0.1} />
          </mesh>
          <mesh position={[0, 1.25, -7.2]}>
            <boxGeometry args={[6.0, 0.08, 1.44]} />
            <meshStandardMaterial color="#D4AF37" metalness={0.92} roughness={0.16} />
          </mesh>
          {/* Glowing AT AUTO Brand Wall */}
          <mesh position={[0, 2.35, -9.55]}>
            <planeGeometry args={[7.2, 2.4]} />
            <meshStandardMaterial
              map={brandTex}
              emissive="#FFFFFF"
              emissiveMap={brandTex}
              emissiveIntensity={0.65}
            />
          </mesh>
          {/* Digital info totem */}
          <mesh position={[-3.6, 1.35, -3.6]} castShadow>
            <boxGeometry args={[0.9, 2.3, 0.16]} />
            <meshStandardMaterial color="#0F172A" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[-3.6, 1.42, -3.51]}>
            <planeGeometry args={[0.78, 1.7]} />
            <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={0.75} />
          </mesh>
          {/* Single Hero Luxury GLB Car on central marble turntable */}
          <group position={[0, 0.14, 2.4]}>
            <mesh receiveShadow>
              <cylinderGeometry args={[2.55, 2.7, 0.12, 48]} />
              <meshPhysicalMaterial color="#0F172A" roughness={0.12} metalness={0.45} clearcoat={1} />
            </mesh>
            <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[2.46, 2.58, 48]} />
              <meshStandardMaterial color="#D4AF37" emissive="#D4AF37" emissiveIntensity={0.8} />
            </mesh>
            <group position={[0, 0.08, 0]} rotation={[0, 0.55, 0]}>
              <NormalizedGlbCar
                asset="/assets/3d/sedan-mainstream.glb"
                color="#D4AF37"
                targetLength={3.9}
              />
            </group>
          </group>
          <SofaSet position={[-2.9, 0.14, 7.6]} sofaColor="#0B1730" tableColor="#D4AF37" />
          <SofaSet position={[2.9, 0.14, 7.6]} sofaColor="#0F766E" tableColor="#CBD5E1" />
          <PottedPlant position={[-4.0, 0.14, -8.2]} />
          <PottedPlant position={[4.0, 0.14, -8.2]} />
        </group>
      )}

      {/* --- FLOOR 4: EXECUTIVE CEO & VP --- */}
      {roomType === 'executive' && (
        <group>
          <DeskSet
            position={[0, 0.13, -1.6]}
            executive
            deskColor="#5C3A21"
            chairColor="#0F172A"
            screenColor="#F59E0B"
          />
          <mesh position={[0, 2.15, -depth / 2 + 0.35]}>
            <planeGeometry args={[5.2, 2.0]} />
            <meshStandardMaterial map={kpiTex} emissive="#FFFFFF" emissiveMap={kpiTex} emissiveIntensity={0.5} />
          </mesh>
          <FilingCabinet position={[-width / 2 + 1.15, 0.13, -depth / 2 + 0.9]} color="#334155" />
          <FilingCabinet position={[width / 2 - 1.15, 0.13, -depth / 2 + 0.9]} color="#334155" />
          <SofaSet position={[0, 0.13, 3.0]} sofaColor="#1E293B" tableColor="#D4AF37" />
          <PottedPlant position={[-width / 2 + 1.0, 0.13, depth / 2 - 1.2]} scale={1.2} />
        </group>
      )}

      {/* --- FLOOR 4: EXPANDED 16-SEAT EXECUTIVE BOARDROOM --- */}
      {roomType === 'boardroom' && (
        <group>
          {/* Grand walnut conference table sized cleanly for all 16 AI staff + Chairman */}
          <mesh position={[0, 0.78, 0.2]} castShadow receiveShadow>
            <boxGeometry args={[4.2, 0.12, 12.2]} />
            <meshStandardMaterial color="#5C341E" roughness={0.22} metalness={0.18} />
          </mesh>
          <mesh position={[0, 0.38, 0.2]} castShadow>
            <boxGeometry args={[2.2, 0.72, 9.8]} />
            <meshStandardMaterial color="#0F172A" roughness={0.4} metalness={0.5} />
          </mesh>
          {/* Sleek conference tabletop microphone pods */}
          {[-4.2, -1.4, 1.4, 4.2].map((mz) => (
            <mesh key={mz} position={[0, 0.87, mz]}>
              <cylinderGeometry args={[0.14, 0.16, 0.06, 12]} />
              <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={0.65} />
            </mesh>
          ))}
          {/* Large Presentation LED Wall + Brand Logo */}
          <mesh position={[0, 2.25, -depth / 2 + 0.3]}>
            <planeGeometry args={[7.4, 2.75]} />
            <meshStandardMaterial map={cmdTex} emissive="#FFFFFF" emissiveMap={cmdTex} emissiveIntensity={0.75} />
          </mesh>
          {/* Chairman Executive High-Back Chair at Head of Table (z = -6.4) */}
          <group position={[0, 0.14, -6.55]}>
            <mesh position={[0, 0.48, 0]} castShadow>
              <boxGeometry args={[0.72, 0.1, 0.68]} />
              <meshStandardMaterial color="#0B1730" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.96, -0.3]} castShadow>
              <boxGeometry args={[0.7, 0.96, 0.12]} />
              <meshStandardMaterial color="#0B1730" roughness={0.45} />
            </mesh>
            <mesh position={[0, 1.46, -0.3]}>
              <boxGeometry args={[0.72, 0.07, 0.14]} />
              <meshStandardMaterial color="#D4AF37" metalness={0.9} roughness={0.18} />
            </mesh>
          </group>
          {/* 16 Unique Side Chairs matching exact getBoardroomSeat() coordinates */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((row) => {
            const cz = -4.6 + row * 1.38;
            return (
              <React.Fragment key={row}>
                <group position={[-2.95, 0.14, cz]}>
                  <mesh position={[0, 0.45, 0]} castShadow>
                    <boxGeometry args={[0.56, 0.08, 0.56]} />
                    <meshStandardMaterial color="#1E293B" roughness={0.55} />
                  </mesh>
                  <mesh position={[-0.25, 0.8, 0]} castShadow>
                    <boxGeometry args={[0.09, 0.68, 0.54]} />
                    <meshStandardMaterial color="#1E293B" roughness={0.55} />
                  </mesh>
                </group>
                <group position={[2.95, 0.14, cz]}>
                  <mesh position={[0, 0.45, 0]} castShadow>
                    <boxGeometry args={[0.56, 0.08, 0.56]} />
                    <meshStandardMaterial color="#1E293B" roughness={0.55} />
                  </mesh>
                  <mesh position={[0.25, 0.8, 0]} castShadow>
                    <boxGeometry args={[0.09, 0.68, 0.54]} />
                    <meshStandardMaterial color="#1E293B" roughness={0.55} />
                  </mesh>
                </group>
              </React.Fragment>
            );
          })}
          <PottedPlant position={[-width / 2 + 0.9, 0.13, depth / 2 - 1.1]} scale={1.15} />
          <PottedPlant position={[width / 2 - 0.9, 0.13, depth / 2 - 1.1]} scale={1.15} />
        </group>
      )}

      {/* --- FLOOR 1: TECHNICAL SERVICE BAY --- */}
      {roomType === 'service' && (
        <group>
          {/* Realistic two-post hydraulic car lift */}
          {[-1.55, 1.55].map((lx) => (
            <group key={lx} position={[lx, 0.13, -0.8]}>
              <mesh position={[0, 1.4, 0]} castShadow>
                <boxGeometry args={[0.26, 2.8, 0.26]} />
                <meshStandardMaterial color="#DC2626" metalness={0.6} roughness={0.3} />
              </mesh>
            </group>
          ))}
          <group position={[0, 0.62, -0.8]} rotation={[0, 0, 0]}>
            <CarModel3D color="#B91C1C" variant="suv" scale={0.88} />
          </group>
          {/* Rolling red tool cabinet */}
          <mesh position={[-3.6, 0.72, -2.8]} castShadow>
            <boxGeometry args={[1.3, 1.15, 0.65]} />
            <meshStandardMaterial color="#B91C1C" metalness={0.55} roughness={0.28} />
          </mesh>
          <DeskSet position={[3.0, 0.13, 2.4]} screenColor="#EF4444" deskColor="#CBD5E1" />
        </group>
      )}

      {/* --- FLOOR 1: LOGISTICS / DELIVERY --- */}
      {roomType === 'logistics' && (
        <group>
          <DeskSet position={[-2.6, 0.13, -2.2]} screenColor="#06B6D4" />
          <group position={[2.0, 0.13, 0.8]} rotation={[0, -0.45, 0]}>
            <NormalizedGlbCar
              asset="/assets/3d/sedan-mainstream.glb"
              color="#F8FAFC"
              targetLength={3.8}
            />
          </group>
          <FilingCabinet position={[3.6, 0.13, -3.2]} color="#0F172A" />
        </group>
      )}

      {/* --- FLOOR 2: STAFF LOUNGE --- */}
      {roomType === 'lounge' && (
        <group>
          {/* Espresso coffee bar counter */}
          <mesh position={[0, 0.62, -3.0]} castShadow>
            <boxGeometry args={[4.6, 1.0, 0.92]} />
            <meshStandardMaterial color="#7C4A2D" roughness={0.42} />
          </mesh>
          <mesh position={[0, 1.16, -3.0]}>
            <boxGeometry args={[4.75, 0.08, 1.05]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.2} />
          </mesh>
          <SofaSet position={[-2.0, 0.13, 1.4]} sofaColor="#0D9488" tableColor="#D4AF37" />
          <SofaSet position={[2.0, 0.13, 1.4]} sofaColor="#EA580C" tableColor="#F8FAFC" />
          <PottedPlant position={[3.6, 0.13, -3.0]} scale={1.2} />
        </group>
      )}

      {/* --- FLOOR 2: IT SERVER ROOM --- */}
      {roomType === 'it' && (
        <group>
          {[-3.4, -1.7, 0].map((sx, idx) => (
            <group key={idx} position={[sx, 1.15, -depth / 2 + 1.0]}>
              <mesh castShadow>
                <boxGeometry args={[1.0, 2.05, 0.82]} />
                <meshStandardMaterial color="#0F172A" metalness={0.8} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0.4, 0.42]}>
                <boxGeometry args={[0.72, 0.08, 0.02]} />
                <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={2.0} />
              </mesh>
              <mesh position={[0, 0.0, 0.42]}>
                <boxGeometry args={[0.72, 0.08, 0.02]} />
                <meshStandardMaterial color="#34D399" emissive="#34D399" emissiveIntensity={2.0} />
              </mesh>
            </group>
          ))}
          <DeskSet position={[2.4, 0.13, 0.8]} screenColor="#6366F1" deskColor="#1E293B" chairColor="#0F172A" />
        </group>
      )}

      {/* --- FLOOR 3: CENTRAL AI COMMAND CENTER --- */}
      {roomType === 'command' && (
        <group>
          <mesh position={[0, 2.15, -depth / 2 + 0.35]}>
            <planeGeometry args={[7.4, 2.5]} />
            <meshStandardMaterial map={cmdTex} emissive="#FFFFFF" emissiveMap={cmdTex} emissiveIntensity={0.9} />
          </mesh>
          <DeskSet position={[-2.2, 0.13, -0.4]} screenColor="#22D3EE" deskColor="#1E293B" chairColor="#0F172A" />
          <DeskSet position={[2.2, 0.13, -0.4]} screenColor="#FBBF24" deskColor="#1E293B" chairColor="#0F172A" />
        </group>
      )}

      {/* --- OTHER DIVERSE OFFICE ROOMS --- */}
      {['office', 'consulting', 'creative', 'support', 'finance', 'hr', 'inventory', 'analytics'].includes(
        roomType
      ) && (
        <group>
          <DeskSet
            position={[-2.2, 0.13, -1.2]}
            screenColor={accentColor}
            deskColor={roomType === 'creative' ? '#FDF2F8' : roomType === 'finance' ? '#EFF6FF' : '#F8FAFC'}
            chairColor={roomType === 'support' ? '#0F766E' : '#1E293B'}
          />
          <DeskSet
            position={[2.2, 0.13, -1.2]}
            screenColor={accentColor}
            deskColor={roomType === 'hr' ? '#F5F3FF' : '#F8FAFC'}
            chairColor={roomType === 'creative' ? '#9D174D' : '#1E293B'}
          />
          <FilingCabinet position={[-width / 2 + 1.1, 0.13, -depth / 2 + 0.9]} />
          <FilingCabinet position={[width / 2 - 1.1, 0.13, -depth / 2 + 0.9]} />
          {(roomType === 'analytics' || roomType === 'office' || roomType === 'creative') && (
            <mesh position={[0, 2.0, -depth / 2 + 0.32]}>
              <planeGeometry args={[4.4, 1.8]} />
              <meshStandardMaterial map={kpiTex} emissive="#FFFFFF" emissiveMap={kpiTex} emissiveIntensity={0.55} />
            </mesh>
          )}
          <PottedPlant position={[0, 0.13, 2.6]} scale={0.9} />
        </group>
      )}

      {/* Clean, non-cluttered room label (shown when selected or when viewing a single floor) */}
      {showLabels && (isSelected || activeFloor !== null) && (
        <Html position={[0, 3.25, 0]} center distanceFactor={28} zIndexRange={[10, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(room);
            }}
            className={`whitespace-nowrap rounded-lg border px-2 py-0.5 text-[10px] font-bold shadow-md transition ${
              isSelected
                ? 'scale-105 border-[#0B1730] bg-[#D4AF37] text-[#070B14]'
                : 'border-[#D4AF37]/60 bg-white/95 text-[#0B1730] hover:bg-[#0B1730] hover:text-white'
            }`}
          >
            P.{room.roomNumber} · {room.name}
          </button>
        </Html>
      )}
    </group>
  );
};
