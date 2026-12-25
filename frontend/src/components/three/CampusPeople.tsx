import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Employee, Room } from '../../types';
import { EmployeeAvatar3D } from './EmployeeAvatar3D';
import { EmployeeNavState, MeetingPhase } from './EmployeeNavigation';
import { HQ_CENTER } from './campusLayout';

interface CampusPeopleProps {
  employees: Employee[];
  rooms: Room[];
  activeFloor: number | null;
  showLabels: boolean;
  meetingPhase: MeetingPhase;
  speakingEmployeeId?: string | null;
  chairmanSpeaking?: boolean;
  onSelectEmployee: (employee: Employee) => void;
  onNavStateChange?: (empId: string, state: EmployeeNavState) => void;
  selectedEmployeeId?: string;
}

interface PedestrianSpec {
  id: string;
  startX: number;
  z: number;
  minX: number;
  maxX: number;
  speed: number;
  suitColor: string;
  hairColor: string;
  dir: 1 | -1;
}

const PEDESTRIANS: PedestrianSpec[] = [
  { id: 'ped-1', startX: -28, z: 21.8, minX: -58, maxX: 58, speed: 1.5, suitColor: '#0F766E', hairColor: '#1E1B18', dir: 1 },
  { id: 'ped-2', startX: 12, z: 22.8, minX: -58, maxX: 58, speed: 1.35, suitColor: '#1D4ED8', hairColor: '#3B2314', dir: -1 },
  { id: 'ped-3', startX: -6, z: 20.8, minX: -54, maxX: 54, speed: 1.15, suitColor: '#BE185D', hairColor: '#1C1917', dir: 1 },
  { id: 'ped-4', startX: 35, z: 21.9, minX: -58, maxX: 58, speed: 1.45, suitColor: '#334155', hairColor: '#27272A', dir: -1 },
  { id: 'ped-5', startX: -42, z: 38.2, minX: -60, maxX: 60, speed: 1.3, suitColor: '#B45309', hairColor: '#18181B', dir: 1 },
  { id: 'ped-6', startX: 24, z: 38.6, minX: -60, maxX: 60, speed: 1.25, suitColor: '#4338CA', hairColor: '#27272A', dir: -1 }
];

const StrollingPedestrian: React.FC<{ spec: PedestrianSpec }> = ({ spec }) => {
  const rootRef = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Mesh>(null);
  const rightLeg = useRef<THREE.Mesh>(null);
  const xRef = useRef(spec.startX);

  useFrame(({ clock }, delta) => {
    if (!rootRef.current) return;
    xRef.current += spec.dir * spec.speed * Math.min(delta, 0.05);
    if (spec.dir === 1 && xRef.current > spec.maxX) xRef.current = spec.minX;
    if (spec.dir === -1 && xRef.current < spec.minX) xRef.current = spec.maxX;
    rootRef.current.position.x = xRef.current;

    const swing = Math.sin(clock.elapsedTime * 5.2 + spec.startX) * 0.35;
    if (leftLeg.current) leftLeg.current.rotation.x = swing;
    if (rightLeg.current) rightLeg.current.rotation.x = -swing;
  });

  return (
    <group
      ref={rootRef}
      position={[spec.startX, 0.14, spec.z]}
      rotation={[0, spec.dir === 1 ? Math.PI / 2 : -Math.PI / 2, 0]}
      scale={0.86}
    >
      <mesh ref={leftLeg} position={[-0.09, 0.36, 0]} castShadow>
        <capsuleGeometry args={[0.068, 0.48, 6, 10]} />
        <meshStandardMaterial color="#1E293B" roughness={0.65} />
      </mesh>
      <mesh ref={rightLeg} position={[0.09, 0.36, 0]} castShadow>
        <capsuleGeometry args={[0.068, 0.48, 6, 10]} />
        <meshStandardMaterial color="#1E293B" roughness={0.65} />
      </mesh>
      <mesh position={[0, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.19, 0.15, 0.48, 12]} />
        <meshStandardMaterial color={spec.suitColor} roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.48, 0]} castShadow>
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshStandardMaterial color="#F1C27D" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.54, -0.015]}>
        <sphereGeometry args={[0.155, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
        <meshStandardMaterial color={spec.hairColor} roughness={0.65} />
      </mesh>
    </group>
  );
};

export const CampusPeople: React.FC<CampusPeopleProps> = ({
  employees,
  rooms,
  activeFloor,
  showLabels,
  meetingPhase,
  speakingEmployeeId,
  chairmanSpeaking,
  onSelectEmployee,
  onNavStateChange,
  selectedEmployeeId
}) => {
  const roomMap = useMemo(() => {
    const map = new Map<string, Room>();
    rooms.forEach((r) => map.set(r.id, r));
    return map;
  }, [rooms]);

  // Sort deterministically so emp-duy (Chairman) always gets seat 0 at head of table
  const orderedEmployees = useMemo(() => {
    const sorted = [...employees].sort((a, b) => {
      if (a.id === 'emp-duy') return -1;
      if (b.id === 'emp-duy') return 1;
      return a.code.localeCompare(b.code);
    });
    const slotCounts = new Map<string, number>();
    return sorted.map((emp, seatIndex) => {
      const room = roomMap.get(emp.roomId);
      const slotIndex = slotCounts.get(emp.roomId) ?? 0;
      slotCounts.set(emp.roomId, slotIndex + 1);
      return { employee: emp, room, slotIndex, seatIndex };
    });
  }, [employees, roomMap]);

  return (
    <group name="campus-people">
      <group position={HQ_CENTER}>
        {orderedEmployees.map(({ employee, room, slotIndex, seatIndex }) => {
          const empFloor = room?.floor ?? employee.floor ?? 1;
          // During any active company meeting, ALL employees remain visible so user watches them move from Floors 1..4 to Floor 4 Boardroom!
          const hiddenByFloorFilter =
            meetingPhase === 'idle' && activeFloor !== null && empFloor !== activeFloor;
          if (hiddenByFloorFilter) return null;

          return (
            <EmployeeAvatar3D
              key={employee.id}
              employee={employee}
              room={room}
              slotIndex={slotIndex}
              seatIndex={seatIndex}
              isSelected={selectedEmployeeId === employee.id}
              onSelect={onSelectEmployee}
              showBadges={
                showLabels &&
                (selectedEmployeeId === employee.id ||
                  activeFloor !== null ||
                  meetingPhase !== 'idle')
              }
              meetingPhase={meetingPhase}
              isSpeaking={speakingEmployeeId === employee.id}
              chairmanSpeaking={chairmanSpeaking}
              onNavStateChange={onNavStateChange}
            />
          );
        })}
      </group>

      {PEDESTRIANS.map((spec) => (
        <StrollingPedestrian key={spec.id} spec={spec} />
      ))}
    </group>
  );
};
