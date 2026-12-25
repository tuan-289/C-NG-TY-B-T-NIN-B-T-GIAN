import React, { useMemo, useState } from 'react';
import { Html, Text } from '@react-three/drei';
import * as THREE from 'three';
import { GarageServiceOrder } from '../../types';
import { GARAGE_CENTER, GARAGE_DEPTH, GARAGE_HEIGHT, GARAGE_WIDTH } from './campusLayout';
import { CarModel3D, ProceduralCarVariant } from './CarModel3D';
import { getMarbleFloorTexture } from './proceduralTextures';

interface ServiceCenter3DProps {
  orders: GarageServiceOrder[];
  facadeVisible: boolean;
  night: boolean;
  sunset: boolean;
  onOpenGarage: (orderId?: string) => void;
}

const BAY_SLOTS: Array<{ pos: [number, number, number]; lift: boolean; color: string; variant: ProceduralCarVariant }> = [
  { pos: [-8.2, 0.08, 2.2], lift: false, color: '#CBD5E1', variant: 'suv' },
  { pos: [-3.0, 0.08, -2.5], lift: true, color: '#1D4ED8', variant: 'sedan' },
  { pos: [2.2, 0.08, -2.5], lift: true, color: '#991B1B', variant: 'suv' },
  { pos: [7.6, 0.08, -2.5], lift: false, color: '#0F766E', variant: 'suv' },
  { pos: [-8.2, 0.08, -4.8], lift: false, color: '#475569', variant: 'sedan' },
  { pos: [7.6, 0.08, 3.8], lift: false, color: '#C89D3C', variant: 'offroad' }
];

const HydraulicLift: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    {[-1.5, 1.5].map((lx) => (
      <group key={lx} position={[lx, 0, 0]}>
        <mesh position={[0, 1.8, 0]} castShadow>
          <boxGeometry args={[0.26, 3.6, 0.28]} />
          <meshStandardMaterial color="#EA580C" metalness={0.55} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.08, 0]}>
          <boxGeometry args={[0.56, 0.16, 0.65]} />
          <meshStandardMaterial color="#0F172A" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
    ))}
  </group>
);

export const ServiceCenter3D: React.FC<ServiceCenter3DProps> = ({
  orders,
  facadeVisible,
  night,
  sunset,
  onOpenGarage
}) => {
  const floorTex = useMemo(() => getMarbleFloorTexture('light'), []);
  const [hoveredOrder, setHoveredOrder] = useState<string | null>(null);

  return (
    <group position={GARAGE_CENTER} name="service-center-garage">
      {/* Industrial epoxy concrete floor slab */}
      <mesh
        position={[0, 0.02, 0]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onOpenGarage();
        }}
      >
        <boxGeometry args={[GARAGE_WIDTH, 0.12, GARAGE_DEPTH]} />
        <meshStandardMaterial map={floorTex} color="#334155" roughness={0.42} metalness={0.18} />
      </mesh>

      {/* Painted safety bay floor markings */}
      {[-8.2, -3.0, 2.2, 7.6].map((bx) => (
        <mesh key={bx} position={[bx, 0.09, -2.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.1, 2.2, 4]} />
          <meshStandardMaterial color="#F59E0B" roughness={0.6} />
        </mesh>
      ))}

      {/* Back solid structural wall + Spare Parts shelving zone */}
      <group position={[0, GARAGE_HEIGHT / 2, -GARAGE_DEPTH / 2 + 0.25]}>
        <mesh receiveShadow castShadow>
          <boxGeometry args={[GARAGE_WIDTH, GARAGE_HEIGHT, 0.45]} />
          <meshStandardMaterial color="#1E293B" roughness={0.58} metalness={0.3} />
        </mesh>
        {/* Amber & cyan industrial accent stripes */}
        <mesh position={[0, 1.8, 0.26]}>
          <boxGeometry args={[GARAGE_WIDTH - 0.6, 0.22, 0.08]} />
          <meshStandardMaterial color="#F97316" emissive="#EA580C" emissiveIntensity={night ? 1.5 : 0.3} />
        </mesh>
        {/* Spare Parts Rack on left back */}
        {[-9.2, -7.2, -5.2].map((rx) => (
          <group key={rx} position={[rx, -2.1, 1.1]}>
            <mesh castShadow>
              <boxGeometry args={[1.6, 3.2, 0.8]} />
              <meshStandardMaterial color="#0F172A" metalness={0.75} roughness={0.32} />
            </mesh>
            {[0.4, -0.4, -1.2].map((sy) => (
              <mesh key={sy} position={[0, sy, 0.42]}>
                <boxGeometry args={[1.35, 0.35, 0.1]} />
                <meshStandardMaterial color="#38BDF8" roughness={0.5} />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* Side structural steel frames */}
      {[-GARAGE_WIDTH / 2 + 0.35, -5.6, 0.0, 5.6, GARAGE_WIDTH / 2 - 0.35].map((cx) =>
        [-GARAGE_DEPTH / 2 + 0.35, GARAGE_DEPTH / 2 - 0.35].map((cz) => (
          <mesh key={`${cx}-${cz}`} position={[cx, GARAGE_HEIGHT / 2, cz]} castShadow>
            <boxGeometry args={[0.45, GARAGE_HEIGHT, 0.45]} />
            <meshStandardMaterial color="#0F172A" metalness={0.82} roughness={0.25} />
          </mesh>
        ))
      )}

      {/* Side transparent glass walls (Wash/Care bay gets cyan tint) */}
      {facadeVisible &&
        [-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * (GARAGE_WIDTH / 2 + 0.02), GARAGE_HEIGHT / 2, 0]}
            rotation={[0, Math.PI / 2, 0]}
            renderOrder={6}
          >
            <planeGeometry args={[GARAGE_DEPTH - 0.4, GARAGE_HEIGHT - 0.8]} />
            <meshPhysicalMaterial
              color={side > 0 ? '#22D3EE' : '#94A3B8'}
              transparent
              opacity={0.14}
              roughness={0.08}
              clearcoat={1}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}

      {/* Large Open Rolling Doors on Front Facade */}
      {[-8.2, -3.0, 2.2, 7.6].map((dx, i) => (
        <group key={dx} position={[dx, 0, GARAGE_DEPTH / 2 - 0.1]}>
          {/* Partially rolled shutter at top */}
          <mesh position={[0, 4.9, 0]} castShadow>
            <boxGeometry args={[4.4, 1.3, 0.24]} />
            <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.28} />
          </mesh>
          <mesh position={[0, 4.2, 0.14]}>
            <boxGeometry args={[4.5, 0.14, 0.08]} />
            <meshStandardMaterial color={i === 3 ? '#22D3EE' : '#F97316'} emissive={i === 3 ? '#22D3EE' : '#F97316'} emissiveIntensity={night ? 2.0 : 0.6} />
          </mesh>
        </group>
      ))}

      {/* Customer Service Lounge Partition (front-left crystal booth) */}
      <group position={[-9.2, 0.1, 6.2]}>
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[3.2, 0.52, 0.9]} />
          <meshStandardMaterial color="#0F766E" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.34, 1.1]} castShadow>
          <boxGeometry args={[1.6, 0.38, 0.7]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.25} />
        </mesh>
      </group>

      {/* Live Service Vehicles synced from GarageServiceOrders */}
      {BAY_SLOTS.map((slot, idx) => {
        const ord = orders[idx];
        return (
          <group key={idx} position={slot.pos}>
            {slot.lift && <HydraulicLift position={[0, 0, 0]} />}
            <group
              position={[0, slot.lift ? 0.55 : 0, 0]}
              onClick={(e) => {
                e.stopPropagation();
                onOpenGarage(ord?.id);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredOrder(ord?.id || `bay-${idx}`);
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                setHoveredOrder(null);
                document.body.style.cursor = 'auto';
              }}
            >
              <CarModel3D
                color={slot.color}
                variant={slot.variant}
                scale={0.94}
                headlightsOn={night}
              />
            </group>
            {ord && hoveredOrder === ord.id && (
              <Html position={[0, 2.35, 0]} center distanceFactor={24} zIndexRange={[15, 0]}>
                <div className="whitespace-nowrap rounded-lg border border-cyan-400 bg-[#071022]/95 px-2.5 py-1 text-[10px] font-bold text-white shadow-xl">
                  {ord.carModel} · {ord.status} ({ord.progress}%)
                </div>
              </Html>
            )}
          </group>
        );
      })}

      {/* Interior night/sunset lighting */}
      {(night || sunset) && (
        <>
          <pointLight position={[-5, 6.2, 0]} intensity={night ? 22 : 10} distance={20} color="#E0F2FE" />
          <pointLight position={[5, 6.2, 0]} intensity={night ? 22 : 10} distance={20} color="#FDE68A" />
        </>
      )}

      {/* Cantilevered Roof & Bold Service Center Sign */}
      <group
        position={[0, GARAGE_HEIGHT, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onOpenGarage();
        }}
      >
        <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
          <boxGeometry args={[GARAGE_WIDTH + 1.4, 0.55, GARAGE_DEPTH + 1.4]} />
          <meshStandardMaterial color="#0F172A" metalness={0.72} roughness={0.26} />
        </mesh>
        {/* Orange & Cyan Service Center accent bands */}
        <mesh position={[0, 0.14, GARAGE_DEPTH / 2 + 0.74]}>
          <boxGeometry args={[GARAGE_WIDTH + 1.5, 0.2, 0.1]} />
          <meshStandardMaterial color="#F97316" emissive="#EA580C" emissiveIntensity={night ? 1.8 : 0.4} />
        </mesh>
        <mesh position={[0, -0.05, GARAGE_DEPTH / 2 + 0.7]}>
          <boxGeometry args={[GARAGE_WIDTH + 1.3, 0.09, 0.08]} />
          <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 2.4 : 0.9} />
        </mesh>

        {/* Rooftop Illuminated Sign */}
        <group position={[0, 1.35, GARAGE_DEPTH / 2 + 0.3]}>
          <mesh castShadow>
            <boxGeometry args={[20.8, 1.75, 0.48]} />
            <meshStandardMaterial color="#071022" metalness={0.75} roughness={0.22} />
          </mesh>
          <Text
            position={[0, 0.16, 0.28]}
            fontSize={0.86}
            color="#FFFFFF"
            anchorX="center"
            anchorY="middle"
            fontWeight="bold"
          >
            ANH TUẤN AUTO SERVICE CENTER
          </Text>
          <Text
            position={[0, -0.5, 0.28]}
            fontSize={0.34}
            color="#FB923C"
            anchorX="center"
            anchorY="middle"
            letterSpacing={0.14}
          >
            SỬA CHỮA · BẢO DƯỠNG · CHĂM SÓC XE
          </Text>
        </group>
      </group>
    </group>
  );
};
