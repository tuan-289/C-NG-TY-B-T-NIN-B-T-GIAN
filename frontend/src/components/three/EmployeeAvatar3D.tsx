import React, { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { Employee } from '../../types';
import {
  buildPathToBoardroom,
  buildReturnPath,
  EmployeeNavState,
  getBoardroomSeat,
  getEmployeeHomePosition,
  MeetingPhase,
  Waypoint
} from './EmployeeNavigation';
import { applyHumanPose, HumanPoseMode } from './EmployeeAnimation';

interface EmployeeAvatar3DProps {
  employee: Employee;
  room?: import('../../types').Room;
  slotIndex: number;
  seatIndex: number;
  isSelected: boolean;
  onSelect: (employee: Employee) => void;
  showBadges: boolean;
  meetingPhase: MeetingPhase;
  isSpeaking?: boolean;
  chairmanSpeaking?: boolean;
  onNavStateChange?: (empId: string, state: EmployeeNavState) => void;
}

const SKIN_TONES = ['#F3C9A3', '#E8B892', '#F5D0B2', '#DFAF86'];

export const EmployeeAvatar3D: React.FC<EmployeeAvatar3DProps> = ({
  employee,
  room,
  slotIndex,
  seatIndex,
  isSelected,
  onSelect,
  showBadges,
  meetingPhase,
  isSpeaking = false,
  chairmanSpeaking = false,
  onNavStateChange
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftForearmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftShinRef = useRef<THREE.Group>(null);
  const rightShinRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const [hovered, setHovered] = useState(false);

  const home = getEmployeeHomePosition(employee, room, slotIndex);
  const floor = room?.floor ?? employee.floor ?? 1;
  const seat = getBoardroomSeat(employee, seatIndex);

  const curPos = useRef(new THREE.Vector3(home.x, home.y, home.z));
  const curRotY = useRef(Math.PI);
  const pathRef = useRef<Waypoint[]>([]);
  const pathIdx = useRef(0);
  const delayRef = useRef(0);
  const lastReported = useRef<EmployeeNavState>('at_desk');
  const forwardCache = useRef<Waypoint[]>([]);

  const report = (next: EmployeeNavState) => {
    if (lastReported.current !== next) {
      lastReported.current = next;
      onNavStateChange?.(employee.id, next);
    }
  };

  // Trigger waypoint navigation whenever meetingPhase changes
  useEffect(() => {
    if (meetingPhase === 'summoning') {
      const forward = buildPathToBoardroom(home, floor, seat);
      forwardCache.current = forward;
      pathRef.current = forward;
      pathIdx.current = 1; // start heading to first corridor waypoint
      delayRef.current = Math.min(seatIndex * 0.42, 6.2); // staggered natural departure
      report('walking');
    } else if (meetingPhase === 'returning') {
      const fwd = forwardCache.current.length > 1 ? forwardCache.current : buildPathToBoardroom(home, floor, seat);
      pathRef.current = buildReturnPath(fwd);
      pathIdx.current = 1;
      delayRef.current = Math.min(seatIndex * 0.35, 5.0);
      report('walking');
    } else if (meetingPhase === 'idle') {
      curPos.current.set(home.x, home.y, home.z);
      pathRef.current = [];
      report('at_desk');
    }
  }, [meetingPhase]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime() + seatIndex * 0.63;
    if (!rootRef.current) return;

    if (ringRef.current) {
      ringRef.current.rotation.z = t * (isSpeaking ? 2.5 : 0.8);
    }

    let pose: HumanPoseMode = 'idle';

    // Handle active navigation along waypoints
    if (
      (meetingPhase === 'summoning' || meetingPhase === 'returning') &&
      pathRef.current.length > 0 &&
      pathIdx.current < pathRef.current.length
    ) {
      if (delayRef.current > 0) {
        delayRef.current -= dt;
        pose = 'idle';
      } else {
        const target = pathRef.current[pathIdx.current];
        const targetVec = new THREE.Vector3(target.x, target.y, target.z);
        const diff = targetVec.clone().sub(curPos.current);
        const dist = diff.length();

        const speed = target.mode === 'elevator' ? 5.2 : 4.2;
        if (dist <= speed * dt + 0.08) {
          curPos.current.copy(targetVec);
          pathIdx.current += 1;
          if (pathIdx.current >= pathRef.current.length) {
            if (meetingPhase === 'summoning') {
              curRotY.current = seat.rotationY;
              report('seated');
            } else {
              curRotY.current = Math.PI;
              report('at_desk');
            }
          }
        } else {
          diff.normalize();
          curPos.current.addScaledVector(diff, speed * dt);
          if (target.mode === 'elevator') {
            pose = 'elevator';
            report('elevator');
          } else {
            pose = 'walking';
            report('walking');
            const lookYaw = Math.atan2(diff.x, diff.z);
            let deltaAngle = lookYaw - curRotY.current;
            while (deltaAngle > Math.PI) deltaAngle -= Math.PI * 2;
            while (deltaAngle < -Math.PI) deltaAngle += Math.PI * 2;
            curRotY.current += deltaAngle * Math.min(1, dt * 10);
          }
        }
      }
    } else if (meetingPhase === 'summoning' || meetingPhase === 'ongoing' || meetingPhase === 'paused') {
      // Arrived at Boardroom seat
      curPos.current.set(seat.x, seat.y, seat.z);
      curRotY.current = THREE.MathUtils.lerp(curRotY.current, seat.rotationY, 0.14);
      if (isSpeaking) {
        pose = 'presenting';
        report('presenting');
      } else if (chairmanSpeaking && !seat.isChairman) {
        pose = 'listening';
        report('seated');
      } else {
        pose = 'sitting';
        report('seated');
      }
    } else {
      // Normal desk work pose
      curPos.current.set(home.x, home.y, home.z);
      pose =
        employee.status === 'Working'
          ? 'typing'
          : employee.status === 'Meeting'
          ? 'meeting'
          : 'idle';
      report('at_desk');
    }

    rootRef.current.position.copy(curPos.current);
    rootRef.current.rotation.y = curRotY.current;

    applyHumanPose(
      {
        leftArm: leftArmRef.current,
        rightArm: rightArmRef.current,
        leftForearm: leftForearmRef.current,
        rightForearm: rightForearmRef.current,
        leftLeg: leftLegRef.current,
        rightLeg: rightLegRef.current,
        leftShin: leftShinRef.current,
        rightShin: rightShinRef.current,
        head: headRef.current,
        torso: torsoRef.current
      },
      pose,
      t
    );
  });

  const skinColor = SKIN_TONES[seatIndex % SKIN_TONES.length];
  const isFemale = employee.gender === 'female';
  const isChairman = employee.id === 'emp-duy';

  return (
    <group
      ref={rootRef}
      position={[home.x, home.y, home.z]}
      scale={isFemale ? 0.96 : 1.02}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(employee);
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
      {/* Subtle Selection / Speaker Ground Ring */}
      <mesh ref={ringRef} position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.36, isSpeaking ? 0.56 : 0.44, 32]} />
        <meshBasicMaterial
          color={isSpeaking ? '#22D3EE' : isSelected || isChairman ? '#D4AF37' : hovered ? '#38BDF8' : employee.avatarColor}
          transparent
          opacity={isSpeaking ? 0.98 : isSelected || hovered || isChairman ? 0.85 : 0.42}
        />
      </mesh>

      {/* Anatomically Balanced Lower Body (Upper thigh + Knee + Shin + Tailored Shoes) */}
      <group ref={torsoRef} position={[0, 1.0, 0]}>
        {/* Hips / Pelvis */}
        <mesh position={[0, -0.2, 0]} castShadow>
          <boxGeometry args={[isFemale ? 0.34 : 0.32, 0.14, 0.2]} />
          <meshStandardMaterial color={isFemale ? '#1E293B' : '#111827'} roughness={0.55} />
        </mesh>

        {/* Left Leg */}
        <group ref={leftLegRef} position={[-0.1, -0.24, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.072, 0.28, 8, 12]} />
            <meshStandardMaterial color={isFemale ? '#1E293B' : '#111827'} roughness={0.5} />
          </mesh>
          <group ref={leftShinRef} position={[0, -0.4, 0]}>
            <mesh position={[0, -0.18, 0]} castShadow>
              <capsuleGeometry args={[0.058, 0.26, 8, 12]} />
              <meshStandardMaterial color={isFemale ? '#1E293B' : '#111827'} roughness={0.5} />
            </mesh>
            {/* Dress Shoe */}
            <mesh position={[0, -0.34, 0.06]} castShadow>
              <boxGeometry args={[0.11, 0.075, 0.23]} />
              <meshStandardMaterial color="#090D16" roughness={0.28} metalness={0.35} />
            </mesh>
          </group>
        </group>

        {/* Right Leg */}
        <group ref={rightLegRef} position={[0.1, -0.24, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.072, 0.28, 8, 12]} />
            <meshStandardMaterial color={isFemale ? '#1E293B' : '#111827'} roughness={0.5} />
          </mesh>
          <group ref={rightShinRef} position={[0, -0.4, 0]}>
            <mesh position={[0, -0.18, 0]} castShadow>
              <capsuleGeometry args={[0.058, 0.26, 8, 12]} />
              <meshStandardMaterial color={isFemale ? '#1E293B' : '#111827'} roughness={0.5} />
            </mesh>
            <mesh position={[0, -0.34, 0.06]} castShadow>
              <boxGeometry args={[0.11, 0.075, 0.23]} />
              <meshStandardMaterial color="#090D16" roughness={0.28} metalness={0.35} />
            </mesh>
          </group>
        </group>

        {/* Tailored Suit Torso (Tapered shoulders + waist) */}
        <mesh position={[0, 0.08, 0]} castShadow>
          <cylinderGeometry args={[isFemale ? 0.19 : 0.22, isFemale ? 0.15 : 0.17, 0.46, 16]} />
          <meshStandardMaterial color={employee.suitColor} roughness={0.42} metalness={0.18} />
        </mesh>
        {/* Crisp White Dress Shirt V-Insert */}
        <mesh position={[0, 0.18, 0.155]}>
          <boxGeometry args={[0.12, 0.24, 0.06]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
        </mesh>
        {/* Role Accent Tie / Scarf */}
        <mesh position={[0, 0.12, 0.19]}>
          <boxGeometry args={[0.045, 0.25, 0.02]} />
          <meshStandardMaterial color={isChairman ? '#D4AF37' : employee.avatarColor} emissive={isChairman ? '#D4AF37' : '#000000'} emissiveIntensity={isChairman ? 0.4 : 0} />
        </mesh>
        {/* Gold Lapel Pin */}
        <mesh position={[0.11, 0.21, 0.185]}>
          <sphereGeometry args={[0.018, 8, 8]} />
          <meshStandardMaterial color="#D4AF37" metalness={0.95} roughness={0.15} />
        </mesh>

        {/* Left Articulated Arm */}
        <group ref={leftArmRef} position={[isFemale ? -0.22 : -0.25, 0.26, 0]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <capsuleGeometry args={[0.052, 0.22, 6, 10]} />
            <meshStandardMaterial color={employee.suitColor} roughness={0.42} />
          </mesh>
          <group ref={leftForearmRef} position={[0, -0.28, 0]}>
            <mesh position={[0, -0.12, 0]} castShadow>
              <capsuleGeometry args={[0.044, 0.18, 6, 10]} />
              <meshStandardMaterial color={employee.suitColor} roughness={0.42} />
            </mesh>
            <mesh position={[0, -0.24, 0]}>
              <sphereGeometry args={[0.042, 10, 10]} />
              <meshStandardMaterial color={skinColor} roughness={0.5} />
            </mesh>
          </group>
        </group>

        {/* Right Articulated Arm */}
        <group ref={rightArmRef} position={[isFemale ? 0.22 : 0.25, 0.26, 0]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <capsuleGeometry args={[0.052, 0.22, 6, 10]} />
            <meshStandardMaterial color={employee.suitColor} roughness={0.42} />
          </mesh>
          <group ref={rightForearmRef} position={[0, -0.28, 0]}>
            <mesh position={[0, -0.12, 0]} castShadow>
              <capsuleGeometry args={[0.044, 0.18, 6, 10]} />
              <meshStandardMaterial color={employee.suitColor} roughness={0.42} />
            </mesh>
            <mesh position={[0, -0.24, 0]}>
              <sphereGeometry args={[0.042, 10, 10]} />
              <meshStandardMaterial color={skinColor} roughness={0.5} />
            </mesh>
          </group>
        </group>

        {/* Neck */}
        <mesh position={[0, 0.36, 0]}>
          <cylinderGeometry args={[0.055, 0.064, 0.11, 12]} />
          <meshStandardMaterial color={skinColor} roughness={0.48} />
        </mesh>

        {/* Sculpted Natural Head + Face + Hair */}
        <group ref={headRef} position={[0, 0.52, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.155, 24, 24]} />
            <meshStandardMaterial color={skinColor} roughness={0.45} />
          </mesh>
          {/* Subtle jawline */}
          <mesh position={[0, -0.06, 0.04]}>
            <sphereGeometry args={[0.115, 18, 14]} />
            <meshStandardMaterial color={skinColor} roughness={0.45} />
          </mesh>
          {/* Eyes */}
          {[-0.055, 0.055].map((ex) => (
            <group key={ex} position={[ex, 0.015, 0.138]}>
              <mesh>
                <sphereGeometry args={[0.018, 10, 10]} />
                <meshStandardMaterial color="#0F172A" />
              </mesh>
              <mesh position={[0, 0.048, 0]}>
                <boxGeometry args={[0.05, 0.01, 0.01]} />
                <meshStandardMaterial color={employee.hairColor} />
              </mesh>
            </group>
          ))}
          {/* Natural nose & mouth */}
          <mesh position={[0, -0.015, 0.155]}>
            <coneGeometry args={[0.018, 0.045, 8]} />
            <meshStandardMaterial color={skinColor} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.075, 0.14]}>
            <boxGeometry args={[0.055, 0.012, 0.012]} />
            <meshStandardMaterial color="#9F5F4A" roughness={0.6} />
          </mesh>
          {/* Ears */}
          {[-0.152, 0.152].map((ex) => (
            <mesh key={ex} position={[ex, -0.005, 0]}>
              <sphereGeometry args={[0.032, 10, 10]} />
              <meshStandardMaterial color={skinColor} roughness={0.5} />
            </mesh>
          ))}
          {/* Styled Hair */}
          <mesh position={[0, 0.05, -0.015]}>
            <sphereGeometry args={[0.162, 20, 18, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            <meshStandardMaterial color={employee.hairColor} roughness={0.65} />
          </mesh>
          {isFemale ? (
            <>
              <mesh position={[0, -0.05, -0.1]} castShadow>
                <capsuleGeometry args={[0.11, 0.18, 8, 12]} />
                <meshStandardMaterial color={employee.hairColor} roughness={0.65} />
              </mesh>
              <mesh position={[-0.13, -0.02, 0.01]}>
                <capsuleGeometry args={[0.042, 0.15, 6, 8]} />
                <meshStandardMaterial color={employee.hairColor} roughness={0.65} />
              </mesh>
              <mesh position={[0.13, -0.02, 0.01]}>
                <capsuleGeometry args={[0.042, 0.15, 6, 8]} />
                <meshStandardMaterial color={employee.hairColor} roughness={0.65} />
              </mesh>
            </>
          ) : (
            <mesh position={[0, 0.135, 0.05]} rotation={[0.22, 0, 0]}>
              <boxGeometry args={[0.2, 0.055, 0.14]} />
              <meshStandardMaterial color={employee.hairColor} roughness={0.65} />
            </mesh>
          )}
        </group>
      </group>

      {/* Clean Floating Badge when selected, speaking, or in meeting */}
      {(showBadges || isSpeaking || hovered) && (
        <Html position={[0, 1.98, 0]} center distanceFactor={20} zIndexRange={[20, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(employee);
            }}
            className={`whitespace-nowrap rounded-lg border px-2 py-0.5 text-[10px] font-bold shadow-lg transition ${
              isSpeaking
                ? 'border-cyan-400 bg-cyan-950 text-cyan-200 scale-105'
                : isChairman
                ? 'border-[#D4AF37] bg-[#0B1730] text-[#FDE68A]'
                : 'border-slate-200 bg-white/95 text-[#0B1730]'
            }`}
          >
            {isSpeaking ? '🎙 ' : isChairman ? '👑 ' : ''}{employee.name}
          </button>
        </Html>
      )}
    </group>
  );
};
