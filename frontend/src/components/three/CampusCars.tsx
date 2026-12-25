import React, { Suspense, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { Car } from '../../types';
import { SHOWROOM_CENTER, SHOWROOM_LEVEL_HEIGHT } from './campusLayout';
import { CarModel3D, ProceduralCarVariant } from './CarModel3D';

export type CarAssetPath = '/assets/3d/sedan-mainstream.glb' | '/assets/3d/ferrari.glb';

export interface CampusCarInfo {
  id: string;
  brand: string;
  model: string;
  variant?: string;
  priceVnd: number;
  color: string;
  colorName?: string;
  position: [number, number, number];
  rotation: [number, number, number];
  targetLength: number;
  asset?: CarAssetPath;
  proceduralVariant?: ProceduralCarVariant;
  turntable?: boolean;
}

const PAINT_NAME_PATTERNS: Record<CarAssetPath, RegExp> = {
  '/assets/3d/sedan-mainstream.glb': /paint_material|coloured_material/i,
  '/assets/3d/ferrari.glb': /^body_color$/i
};

const NON_PAINT_PATTERNS = /glass|window|tyre|tire|wheel|rim|chrome|light|lamp|emiss|interior|leather|carpet|seat|plastic|carbon|exhaust|grille|badge|plate|red_glass|calliper|disk|turn_signal|projector/i;

const L2Y = SHOWROOM_LEVEL_HEIGHT + 0.16;

export const SHOWROOM_LINEUP: CampusCarInfo[] = [
  // === LEVEL 1: BACK ROW (6 Luxury Flagships) ===
  { id: 'slot-01', brand: 'Mercedes-Benz', model: 'S-Class', variant: 'S450 4MATIC', priceVnd: 5199000000, color: '#0F172A', colorName: 'Đen Obsidian', position: [-16.5, 0.08, -7.2], rotation: [0, 0.2, 0], targetLength: 4.35, asset: '/assets/3d/sedan-mainstream.glb' },
  { id: 'slot-02', brand: 'Mercedes-Benz', model: 'GLC 300', variant: '4MATIC AMG', priceVnd: 2799000000, color: '#CBD5E1', colorName: 'Bạc Iridium', position: [-10.0, 0.08, -7.2], rotation: [0, 0.12, 0], targetLength: 4.25, proceduralVariant: 'suv' },
  { id: 'slot-03', brand: 'BMW', model: '5 Series', variant: '530i M Sport', priceVnd: 2989000000, color: '#1D4ED8', colorName: 'Xanh Phytonic', position: [-3.4, 0.08, -7.2], rotation: [0, 0.05, 0], targetLength: 4.35, asset: '/assets/3d/sedan-mainstream.glb' },
  { id: 'slot-04', brand: 'BMW', model: 'X5', variant: 'xDrive40i', priceVnd: 4159000000, color: '#F1F5F9', colorName: 'Trắng Ngọc Trai', position: [3.4, 0.08, -7.2], rotation: [0, -0.05, 0], targetLength: 4.3, proceduralVariant: 'suv' },
  { id: 'slot-05', brand: 'Lexus', model: 'RX 350', variant: 'Luxury AWD', priceVnd: 4330000000, color: '#0F766E', colorName: 'Xanh Ngọc', position: [10.0, 0.08, -7.2], rotation: [0, -0.12, 0], targetLength: 4.25, proceduralVariant: 'suv' },
  { id: 'slot-06', brand: 'Audi', model: 'Q5', variant: '45 TFSI Quattro', priceVnd: 2590000000, color: '#475569', colorName: 'Xám Daytona', position: [16.5, 0.08, -7.2], rotation: [0, -0.2, 0], targetLength: 4.2, proceduralVariant: 'suv' },

  // === LEVEL 1: MIDDLE ROW (6 Popular & Executive Models) ===
  { id: 'slot-07', brand: 'Toyota', model: 'Camry', variant: '2.5HEV Top', priceVnd: 1530000000, color: '#94A3B8', colorName: 'Bạc Titan', position: [-16.5, 0.08, 1.8], rotation: [0, 0.25, 0], targetLength: 4.25, asset: '/assets/3d/sedan-mainstream.glb' },
  { id: 'slot-08', brand: 'Toyota', model: 'Fortuner', variant: 'Legender 4x4', priceVnd: 1350000000, color: '#7F1D1D', colorName: 'Đỏ Đô', position: [-10.0, 0.08, 1.8], rotation: [0, 0.14, 0], targetLength: 4.3, proceduralVariant: 'offroad' },
  { id: 'slot-09', brand: 'Hyundai', model: 'Santa Fe', variant: 'Calligraphy', priceVnd: 1365000000, color: '#C89D3C', colorName: 'Vàng Champagne', position: [-3.4, 0.08, 1.8], rotation: [0, 0.04, 0], targetLength: 4.25, proceduralVariant: 'suv' },
  { id: 'slot-10', brand: 'Honda', model: 'CR-V', variant: 'e:HEV RS', priceVnd: 1259000000, color: '#0369A1', colorName: 'Xanh Đại Dương', position: [3.4, 0.08, 1.8], rotation: [0, -0.06, 0], targetLength: 4.2, proceduralVariant: 'suv' },
  { id: 'slot-11', brand: 'VinFast', model: 'VF 9', variant: 'Plus AWD', priceVnd: 1589000000, color: '#0F2557', colorName: 'Xanh Navy', position: [10.0, 0.08, 1.8], rotation: [0, -0.14, 0], targetLength: 4.35, proceduralVariant: 'suv' },
  { id: 'slot-12', brand: 'Mazda', model: 'CX-5', variant: 'Signature', priceVnd: 869000000, color: '#991B1B', colorName: 'Đỏ Pha Lê', position: [16.5, 0.08, 1.8], rotation: [0, -0.22, 0], targetLength: 4.15, proceduralVariant: 'suv' },

  // === LEVEL 1: 2 HERO ROTATING TURNTABLES ===
  { id: 'slot-13', brand: 'VinFast', model: 'VF 8', variant: 'Lux Plus AWD', priceVnd: 1299000000, color: '#F8FAFC', colorName: 'Trắng Ngọc Trai', position: [-9.0, 0.14, 9.2], rotation: [0, 0.45, 0], targetLength: 4.3, proceduralVariant: 'coupe', turntable: true },
  { id: 'slot-14', brand: 'Porsche', model: '911 Carrera', variant: 'GT Showcase', priceVnd: 8870000000, color: '#DC2626', colorName: 'Đỏ Racing', position: [8.0, 0.14, 9.2], rotation: [0, -0.55, 0], targetLength: 4.35, asset: '/assets/3d/ferrari.glb', turntable: true },

  // === LEVEL 2 MEZZANINE VIP GALLERY (8 Ultra-Luxury Flagships) ===
  { id: 'slot-15', brand: 'Mercedes-Benz', model: 'E-Class', variant: 'E300 AMG', priceVnd: 3209000000, color: '#CBD5E1', colorName: 'Bạc Mojave', position: [-17.0, L2Y, -3.5], rotation: [0, 0.16, 0], targetLength: 4.2, proceduralVariant: 'sedan' },
  { id: 'slot-16', brand: 'Mercedes-Benz', model: 'GLE 450', variant: '4MATIC', priceVnd: 4669000000, color: '#065F46', colorName: 'Xanh Emerald', position: [-12.0, L2Y, -3.5], rotation: [0, 0.1, 0], targetLength: 4.25, proceduralVariant: 'suv' },
  { id: 'slot-17', brand: 'BMW', model: '7 Series', variant: '740i Pure', priceVnd: 6599000000, color: '#111827', colorName: 'Đen Sapphire', position: [-7.0, L2Y, -3.5], rotation: [0, 0.05, 0], targetLength: 4.3, proceduralVariant: 'sedan' },
  { id: 'slot-18', brand: 'BMW', model: 'XM', variant: 'V8 M Hybrid', priceVnd: 10999000000, color: '#0B1F3A', colorName: 'Xanh Navy', position: [-2.0, L2Y, -3.5], rotation: [0, 0.0, 0], targetLength: 4.3, proceduralVariant: 'offroad' },
  { id: 'slot-19', brand: 'Porsche', model: 'Cayenne', variant: 'Coupe S', priceVnd: 6850000000, color: '#94A3B8', colorName: 'Bạc Dolomite', position: [3.0, L2Y, -3.5], rotation: [0, -0.05, 0], targetLength: 4.25, proceduralVariant: 'suv' },
  { id: 'slot-20', brand: 'Porsche', model: 'Taycan', variant: '4S Electric', priceVnd: 5720000000, color: '#F8FAFC', colorName: 'Trắng Carrara', position: [8.0, L2Y, -3.5], rotation: [0, -0.1, 0], targetLength: 4.25, proceduralVariant: 'coupe' },
  { id: 'slot-21', brand: 'Lexus', model: 'LX 600', variant: 'VIP 4 Chỗ', priceVnd: 9610000000, color: '#090D16', colorName: 'Đen Sonic', position: [13.0, L2Y, -3.5], rotation: [0, -0.14, 0], targetLength: 4.35, proceduralVariant: 'offroad' },
  { id: 'slot-22', brand: 'Audi', model: 'RS7', variant: 'Sportback', priceVnd: 7250000000, color: '#64748B', colorName: 'Xám Nardo', position: [17.8, L2Y, -3.5], rotation: [0, -0.2, 0], targetLength: 4.25, proceduralVariant: 'coupe' }
];

class CarLoadBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { failed: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

interface NormalizedGlbCarProps {
  asset: CarAssetPath;
  color: string;
  targetLength: number;
  headlightsOn?: boolean;
}

/**
 * Loads a verified valid GLB vehicle, selectively recolors ONLY its body paint material(s),
 * auto-computes Box3 so its tires rest EXACTLY at y = 0, and scales to targetLength.
 */
const InnerGlbCar: React.FC<NormalizedGlbCarProps> = ({
  asset,
  color,
  targetLength,
  headlightsOn = false
}) => {
  const gltf = useGLTF(asset, '/draco/gltf/');

  const normalized = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const paintRegex = PAINT_NAME_PATTERNS[asset];

    clone.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = true;
      obj.receiveShadow = true;

      const applyColor = (mat: THREE.Material): THREE.Material => {
        const cloned = mat.clone();
        const matName = cloned.name || '';
        const isPaint = paintRegex.test(matName) && !NON_PAINT_PATTERNS.test(matName);

        if (isPaint && (cloned instanceof THREE.MeshStandardMaterial || cloned instanceof THREE.MeshPhysicalMaterial)) {
          cloned.color.set(color);
          cloned.metalness = 0.68;
          cloned.roughness = 0.18;
          if (cloned instanceof THREE.MeshPhysicalMaterial) {
            cloned.clearcoat = 1.0;
            cloned.clearcoatRoughness = 0.06;
          }
        }
        if (headlightsOn && /lightemissive|projector|lamp/i.test(matName) && cloned instanceof THREE.MeshStandardMaterial) {
          cloned.emissive.set('#FFFBEB');
          cloned.emissiveIntensity = 2.6;
        }
        if (headlightsOn && /tail|red_glass/i.test(matName) && cloned instanceof THREE.MeshStandardMaterial) {
          cloned.emissive.set('#EF4444');
          cloned.emissiveIntensity = 1.9;
        }
        return cloned;
      };

      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map(applyColor);
      } else if (obj.material) {
        obj.material = applyColor(obj.material);
      }
    });

    const holder = new THREE.Group();
    holder.add(clone);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    if (size.x > size.z * 1.15) {
      clone.rotation.y = Math.PI / 2;
      clone.updateMatrixWorld(true);
      box.setFromObject(clone);
      box.getSize(size);
      box.getCenter(center);
    }

    const maxHoriz = Math.max(size.x, size.z, 0.001);
    const scaleFactor = targetLength / maxHoriz;
    clone.scale.setScalar(scaleFactor);
    clone.position.set(
      -center.x * scaleFactor,
      -box.min.y * scaleFactor,
      -center.z * scaleFactor
    );
    return holder;
  }, [gltf.scene, asset, color, targetLength, headlightsOn]);

  return <primitive object={normalized} />;
};

export const NormalizedGlbCar: React.FC<NormalizedGlbCarProps> = (props) => {
  const fallback = (
    <CarModel3D
      color={props.color}
      variant="sedan"
      scale={props.targetLength / 4.3}
      headlightsOn={props.headlightsOn}
    />
  );
  return (
    <CarLoadBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <InnerGlbCar {...props} />
      </Suspense>
    </CarLoadBoundary>
  );
};

const ShowroomCarSlot: React.FC<{
  car: CampusCarInfo;
  selected: boolean;
  showLabel: boolean;
  night: boolean;
  onSelect: (car: CampusCarInfo) => void;
}> = ({ car, selected, showLabel, night, onSelect }) => {
  const spinRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((_, delta) => {
    if (car.turntable && spinRef.current) {
      spinRef.current.rotation.y += delta * 0.28;
    }
  });

  return (
    <group position={car.position}>
      {car.turntable && (
        <group position={[0, -0.05, 0]}>
          <mesh receiveShadow>
            <cylinderGeometry args={[2.55, 2.7, 0.12, 48]} />
            <meshPhysicalMaterial color="#0F172A" metalness={0.65} roughness={0.18} clearcoat={1} />
          </mesh>
          <mesh position={[0, 0.065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.46, 2.58, 48]} />
            <meshStandardMaterial
              color="#22D3EE"
              emissive="#22D3EE"
              emissiveIntensity={night ? 2.4 : 1.0}
            />
          </mesh>
        </group>
      )}

      <group
        ref={spinRef}
        rotation={car.rotation}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(car);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        {car.asset ? (
          <NormalizedGlbCar
            asset={car.asset}
            color={car.color}
            targetLength={car.targetLength}
            headlightsOn={night}
          />
        ) : (
          <CarModel3D
            color={car.color}
            variant={car.proceduralVariant || 'suv'}
            scale={car.targetLength / 4.35}
            headlightsOn={night}
          />
        )}
      </group>

      {(selected || hovered) && (
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.3, 2.46, 48]} />
          <meshBasicMaterial color={selected ? '#D4AF37' : '#38BDF8'} transparent opacity={0.92} />
        </mesh>
      )}

      {showLabel && (selected || hovered) && (
        <Html position={[0, 2.15, 0]} center distanceFactor={20} zIndexRange={[15, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(car);
            }}
            className="whitespace-nowrap rounded-lg border border-[#D4AF37]/80 bg-[#0B1730]/95 px-2.5 py-1 text-[10px] font-bold text-[#FDE68A] shadow-xl"
          >
            {car.brand} {car.model}
          </button>
        </Html>
      )}
    </group>
  );
};

interface MovingCarSpec {
  id: string;
  asset?: CarAssetPath;
  variant?: ProceduralCarVariant;
  color: string;
  z: number;
  dir: 1 | -1;
  speed: number;
  offset: number;
  length: number;
}

const MOVING_CARS: MovingCarSpec[] = [
  { id: 'mv-1', variant: 'taxi', color: '#FACC15', z: 27.6, dir: 1, speed: 10.5, offset: -55, length: 4.3 },
  { id: 'mv-2', variant: 'suv', color: '#0F2557', z: 27.6, dir: 1, speed: 9.5, offset: -5, length: 4.4 },
  { id: 'mv-3', variant: 'taxi', color: '#FACC15', z: 32.8, dir: -1, speed: 11.2, offset: 52, length: 4.3 },
  { id: 'mv-4', variant: 'offroad', color: '#1E293B', z: 32.8, dir: -1, speed: 8.8, offset: -18, length: 4.45 },
  { id: 'mv-5', variant: 'coupe', color: '#DC2626', z: 27.6, dir: 1, speed: 12.0, offset: 48, length: 4.25 },
  { id: 'mv-6', variant: 'taxi', color: '#FACC15', z: 32.8, dir: -1, speed: 10.0, offset: -72, length: 4.3 },
  { id: 'mv-7', variant: 'sedan', color: '#E2E8F0', z: 27.6, dir: 1, speed: 9.2, offset: -95, length: 4.35 }
];

const MovingStreetCar: React.FC<{ spec: MovingCarSpec; night: boolean }> = ({ spec, night }) => {
  const ref = useRef<THREE.Group>(null);
  const posX = useRef(spec.offset);
  const minX = -68;
  const maxX = 68;

  useFrame((_, delta) => {
    if (!ref.current) return;
    posX.current += spec.dir * spec.speed * Math.min(delta, 0.05);
    if (spec.dir === 1 && posX.current > maxX) posX.current = minX;
    if (spec.dir === -1 && posX.current < minX) posX.current = maxX;
    ref.current.position.x = posX.current;
  });

  return (
    <group
      ref={ref}
      position={[spec.offset, 0.04, spec.z]}
      rotation={[0, spec.dir === 1 ? Math.PI / 2 : -Math.PI / 2, 0]}
    >
      {spec.asset ? (
        <NormalizedGlbCar
          asset={spec.asset}
          color={spec.color}
          targetLength={spec.length}
          headlightsOn={night}
        />
      ) : (
        <CarModel3D
          color={spec.color}
          variant={spec.variant || 'suv'}
          scale={spec.length / 4.35}
          headlightsOn={night}
        />
      )}
    </group>
  );
};

export const CampusCars: React.FC<{
  cars: Car[];
  showLabels: boolean;
  night: boolean;
  onSelectCar: (car: CampusCarInfo) => void;
  selectedCarId?: string;
}> = ({ cars, showLabels, night, onSelectCar, selectedCarId }) => {
  const showroomCars = useMemo<CampusCarInfo[]>(() => {
    if (!cars.length) return SHOWROOM_LINEUP;
    return SHOWROOM_LINEUP.map((slot, index) => {
      const live = cars[index];
      if (!live) return slot;
      const cat = live.category || '';
      const isCoupe = /thể thao|coupe|fastback|sport/i.test(cat);
      const isSedan = /sedan/i.test(cat);
      const asset: CarAssetPath | undefined =
        slot.turntable && index === 13
          ? '/assets/3d/ferrari.glb'
          : isSedan && index < 12
          ? '/assets/3d/sedan-mainstream.glb'
          : undefined;
      const proceduralVariant: ProceduralCarVariant = isCoupe
        ? 'coupe'
        : isSedan
        ? 'sedan'
        : /offroad|bán tải|7 chỗ|siêu sang/i.test(cat)
        ? 'offroad'
        : 'suv';
      return {
        ...slot,
        id: live.id,
        brand: live.brand,
        model: live.model,
        variant: live.variant,
        priceVnd: live.priceVnd,
        color: live.hexColor || slot.color,
        colorName: live.color || slot.colorName,
        asset,
        proceduralVariant
      };
    });
  }, [cars]);

  const parkedCars: Array<{
    pos: [number, number, number];
    rot: number;
    asset?: CarAssetPath;
    variant?: ProceduralCarVariant;
    color: string;
    len: number;
  }> = [
    { pos: [-29.2, 0.04, 12.2], rot: 0, asset: '/assets/3d/sedan-mainstream.glb', color: '#E2E8F0', len: 4.3 },
    { pos: [-25.0, 0.04, 12.2], rot: 0, variant: 'suv', color: '#1D4ED8', len: 4.35 },
    { pos: [-20.8, 0.04, 12.2], rot: 0, variant: 'offroad', color: '#334155', len: 4.4 },
    { pos: [19.8, 0.04, 12.2], rot: 0, asset: '/assets/3d/sedan-mainstream.glb', color: '#0F172A', len: 4.35 },
    { pos: [24.0, 0.04, 12.2], rot: 0, variant: 'suv', color: '#0D9488', len: 4.35 },
    { pos: [28.2, 0.04, 12.2], rot: 0, variant: 'suv', color: '#B45309', len: 4.3 }
  ];

  return (
    <group name="campus-cars">
      <group position={SHOWROOM_CENTER}>
        {showroomCars.map((car) => (
          <ShowroomCarSlot
            key={car.id}
            car={car}
            selected={selectedCarId === car.id}
            showLabel={showLabels}
            night={night}
            onSelect={onSelectCar}
          />
        ))}
      </group>

      {parkedCars.map((p, idx) => (
        <group key={`park-${idx}`} position={p.pos} rotation={[0, p.rot, 0]}>
          {p.asset ? (
            <NormalizedGlbCar
              asset={p.asset}
              color={p.color}
              targetLength={p.len}
              headlightsOn={false}
            />
          ) : (
            <CarModel3D color={p.color} variant={p.variant || 'suv'} scale={p.len / 4.35} />
          )}
        </group>
      ))}

      {MOVING_CARS.map((spec) => (
        <MovingStreetCar key={spec.id} spec={spec} night={night} />
      ))}
    </group>
  );
};
