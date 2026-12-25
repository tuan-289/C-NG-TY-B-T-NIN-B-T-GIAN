import React from 'react';
import { Cloud, ContactShadows, Environment, Lightformer, Sky, Stars } from '@react-three/drei';
import { Car, Employee, GarageServiceOrder, Room } from '../../types';
import { HQ_CENTER, QualityLevel, TimeMode } from './campusLayout';
import { MainHQBuilding } from './MainHQBuilding';
import { LuxuryShowroom } from './LuxuryShowroom';
import { ServiceCenter3D } from './ServiceCenter3D';
import { CampusEnvironment } from './CampusEnvironment';
import { RoomInterior3D } from './RoomInterior3D';
import { CampusCars, CampusCarInfo } from './CampusCars';
import { CampusPeople } from './CampusPeople';
import { EmployeeNavState, MeetingPhase } from './EmployeeNavigation';

interface CampusSceneProps {
  rooms: Room[];
  employees: Employee[];
  cars: Car[];
  garageOrders: GarageServiceOrder[];
  activeFloor: number | null;
  facadeVisible: boolean;
  selectedRoom: Room | null;
  selectedEmployee: Employee | null;
  selectedCarId?: string;
  showLabels: boolean;
  timeMode: TimeMode;
  quality: QualityLevel;
  meetingPhase: MeetingPhase;
  speakingEmployeeId?: string | null;
  chairmanSpeaking?: boolean;
  onSelectRoom: (room: Room) => void;
  onSelectEmployee: (employee: Employee) => void;
  onSelectCar: (car: CampusCarInfo) => void;
  onOpenGarage: (orderId?: string) => void;
  onNavStateChange?: (empId: string, state: EmployeeNavState) => void;
}

export const CampusScene: React.FC<CampusSceneProps> = ({
  rooms,
  employees,
  cars,
  garageOrders,
  activeFloor,
  facadeVisible,
  selectedRoom,
  selectedEmployee,
  selectedCarId,
  showLabels,
  timeMode,
  quality,
  meetingPhase,
  speakingEmployeeId,
  chairmanSpeaking,
  onSelectRoom,
  onSelectEmployee,
  onSelectCar,
  onOpenGarage,
  onNavStateChange
}) => {
  const night = timeMode === 'night';
  const sunset = timeMode === 'sunset';
  const visibleFloors = activeFloor ? [activeFloor] : [1, 2, 3, 4];
  const visibleRooms = rooms.filter((room) => visibleFloors.includes(room.floor));
  const shadowSize = quality === 'high' ? 2048 : quality === 'medium' ? 1024 : 512;

  return (
    <>
      {/* Sky / Atmosphere */}
      {timeMode === 'day' && (
        <>
          <Sky
            distance={450000}
            sunPosition={[55, 42, 35]}
            turbidity={4.5}
            rayleigh={1.35}
            mieCoefficient={0.004}
            mieDirectionalG={0.82}
          />
          <Cloud position={[-38, 36, -55]} scale={4.2} opacity={0.45} speed={0.08} />
          <Cloud position={[36, 32, -52]} scale={3.6} opacity={0.4} speed={0.06} />
        </>
      )}
      {timeMode === 'sunset' && (
        <color attach="background" args={['#E2A478']} />
      )}
      {timeMode === 'night' && (
        <>
          <color attach="background" args={['#06101F']} />
          <Stars radius={160} depth={45} count={1800} factor={3.2} saturation={0.4} fade speed={0.4} />
        </>
      )}

      {/* Atmospheric distance fog pushed outward so full expanded city stays crisp */}
      <fog
        attach="fog"
        args={[night ? '#06101F' : sunset ? '#D99E76' : '#CFE6F7', 165, 420]}
      />

      {/* Offline procedural HDR Environment for photorealistic glass, chrome & clearcoat cars */}
      <Environment resolution={256} frames={1} environmentIntensity={night ? 0.55 : sunset ? 0.78 : 0.92}>
        <Lightformer
          form="rect"
          intensity={night ? 0.6 : 2.1}
          position={[0, 18, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[60, 60, 1]}
          color={night ? '#1E3A8A' : sunset ? '#FDE68A' : '#E0F2FE'}
        />
        <Lightformer
          form="ring"
          intensity={night ? 0.8 : 1.6}
          position={[18, 12, 22]}
          scale={18}
          color={sunset ? '#FB923C' : '#FFFFFF'}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          position={[-22, 8, -14]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[30, 14, 1]}
          color={night ? '#22D3EE' : '#BAE6FD'}
        />
      </Environment>

      {/* Primary lighting rig */}
      <ambientLight
        intensity={night ? 0.34 : sunset ? 0.52 : 0.62}
        color={night ? '#7BA2CC' : '#FFFDF8'}
      />
      <hemisphereLight
        args={[
          night ? '#1E3A8A' : sunset ? '#FDBA74' : '#E0F2FE',
          night ? '#0F172A' : '#475569',
          night ? 0.65 : 0.95
        ]}
      />
      <directionalLight
        position={sunset ? [-45, 22, 35] : [48, 56, 40]}
        intensity={night ? 0.55 : sunset ? 1.65 : 1.85}
        color={sunset ? '#FFD4A3' : night ? '#93C5FD' : '#FFFDF5'}
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-85}
        shadow-camera-right={85}
        shadow-camera-top={75}
        shadow-camera-bottom={-65}
        shadow-camera-near={5}
        shadow-camera-far={220}
        shadow-bias={-0.0004}
      />

      {/* Full Urban Landscape, Roads, Fountain, Trees & Skyline */}
      <CampusEnvironment night={night} sunset={sunset} />

      {/* Separate Service Center / Gara Building (West Wing) */}
      <ServiceCenter3D
        orders={garageOrders}
        facadeVisible={facadeVisible}
        night={night}
        sunset={sunset}
        onOpenGarage={onOpenGarage}
      />

      {/* Rebuilt 4-Story Glass Headquarters (Zero solid enclosing box!) */}
      <MainHQBuilding
        activeFloor={activeFloor}
        facadeVisible={facadeVisible}
        night={night}
        sunset={sunset}
      />

      {/* Rebuilt Crystal-Glass Luxury Car Showroom Pavilion */}
      <LuxuryShowroom
        facadeVisible={facadeVisible}
        night={night}
        sunset={sunset}
      />

      {/* All 18 Detailed Room Interiors positioned accurately inside HQ */}
      <group position={HQ_CENTER} name="hq-room-interiors">
        {visibleRooms.map((room) => (
          <RoomInterior3D
            key={room.id}
            room={room}
            isSelected={selectedRoom?.id === room.id}
            showLabels={showLabels}
            activeFloor={activeFloor}
            onSelect={onSelectRoom}
          />
        ))}
      </group>

      {/* 9 Real GLB Showroom Vehicles + Parked Lot Cars + Live Boulevard Traffic */}
      <CampusCars
        cars={cars}
        showLabels={showLabels}
        night={night}
        selectedCarId={selectedCarId}
        onSelectCar={onSelectCar}
      />

      {/* Tailored AI Staff inside HQ (with real meeting waypoint navigation) + Pedestrians */}
      <CampusPeople
        employees={employees}
        rooms={rooms}
        activeFloor={activeFloor}
        showLabels={showLabels}
        meetingPhase={meetingPhase}
        speakingEmployeeId={speakingEmployeeId}
        chairmanSpeaking={chairmanSpeaking}
        selectedEmployeeId={selectedEmployee?.id}
        onSelectEmployee={onSelectEmployee}
        onNavStateChange={onNavStateChange}
      />

      <ContactShadows
        position={[0, 0.04, -2]}
        opacity={night ? 0.25 : 0.34}
        scale={115}
        blur={2.2}
        far={22}
        frames={1}
      />
    </>
  );
};
