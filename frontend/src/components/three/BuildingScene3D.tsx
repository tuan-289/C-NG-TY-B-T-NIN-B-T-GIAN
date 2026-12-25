import React, { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Car, Employee, GarageServiceOrder, Room } from '../../types';
import { CampusScene } from './CampusScene';
import { CampusCarInfo } from './CampusCars';
import { CAMERA_PRESETS, CameraPreset, QualityLevel, TimeMode } from './campusLayout';
import { EmployeeNavState, MeetingPhase } from './EmployeeNavigation';

export type { CameraPreset };

interface SceneErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class SceneErrorBoundary extends React.Component<
  { children: React.ReactNode },
  SceneErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): SceneErrorBoundaryState {
    return { hasError: true, message: error.message || 'Lỗi hiển thị WebGL 3D' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl bg-[#0B1730] p-6 text-center text-white">
          <p className="text-sm font-bold text-[#FDE68A]">Không thể khởi tạo khung cảnh 3D</p>
          <p className="mt-1 text-xs text-slate-300">{this.state.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

interface BuildingScene3DProps {
  rooms: Room[];
  employees: Employee[];
  cars: Car[];
  garageOrders: GarageServiceOrder[];
  activeFloor: number | null;
  facadeVisible: boolean;
  selectedRoom: Room | null;
  selectedEmployee: Employee | null;
  selectedCarId?: string;
  cameraGoal: { position: [number, number, number]; target: [number, number, number] } | null;
  showLabels: boolean;
  timeMode: TimeMode;
  quality: QualityLevel;
  cameraPreset: CameraPreset;
  meetingPhase: MeetingPhase;
  speakingEmployeeId?: string | null;
  chairmanSpeaking?: boolean;
  onSelectRoom: (room: Room) => void;
  onSelectEmployee: (emp: Employee) => void;
  onSelectCar: (car: CampusCarInfo) => void;
  onOpenGarage: (orderId?: string) => void;
  onNavStateChange?: (empId: string, state: EmployeeNavState) => void;
  onClearCameraGoal: () => void;
}

const CameraRig: React.FC<{
  cameraGoal: { position: [number, number, number]; target: [number, number, number] } | null;
  cameraPreset: CameraPreset;
  onDone: () => void;
}> = ({ cameraGoal, cameraPreset, onDone }) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const goalPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.position));
  const goalTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target));
  const animating = useRef(false);

  useEffect(() => {
    const goal = cameraGoal || CAMERA_PRESETS[cameraPreset];
    if (!goal) return;
    if (cameraPreset === 'free' && !cameraGoal) return;
    goalPos.current.set(...goal.position);
    goalTarget.current.set(...goal.target);
    animating.current = true;
  }, [cameraGoal, cameraPreset]);

  useFrame((_, delta) => {
    if (!animating.current || !controlsRef.current) return;
    const step = Math.min(1, delta * 4.5);
    camera.position.lerp(goalPos.current, step);
    controlsRef.current.target.lerp(goalTarget.current, step);
    controlsRef.current.update();
    if (
      camera.position.distanceTo(goalPos.current) < 0.16 &&
      controlsRef.current.target.distanceTo(goalTarget.current) < 0.16
    ) {
      animating.current = false;
      onDone();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      enablePan
      screenSpacePanning
      minDistance={5}
      maxDistance={260}
      minPolarAngle={0.06}
      maxPolarAngle={Math.PI / 2 - 0.03}
      target={CAMERA_PRESETS.overview.target}
      onStart={() => {
        animating.current = false;
      }}
    />
  );
};

export const BuildingScene3D: React.FC<BuildingScene3DProps> = ({
  rooms,
  employees,
  cars,
  garageOrders,
  activeFloor,
  facadeVisible,
  selectedRoom,
  selectedEmployee,
  selectedCarId,
  cameraGoal,
  showLabels,
  timeMode,
  quality,
  cameraPreset,
  meetingPhase,
  speakingEmployeeId,
  chairmanSpeaking,
  onSelectRoom,
  onSelectEmployee,
  onSelectCar,
  onOpenGarage,
  onNavStateChange,
  onClearCameraGoal
}) => (
  <SceneErrorBoundary>
    <Canvas
      shadows
      dpr={quality === 'high' ? [1, 1.75] : quality === 'medium' ? [0.85, 1.25] : [0.65, 0.9]}
      gl={{
        antialias: quality !== 'low',
        alpha: false,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06
      }}
      camera={{
        position: CAMERA_PRESETS.overview.position,
        fov: 42,
        near: 0.4,
        far: 950
      }}
      className="h-full w-full rounded-2xl"
    >
      <CampusScene
        rooms={rooms}
        employees={employees}
        cars={cars}
        garageOrders={garageOrders}
        activeFloor={activeFloor}
        facadeVisible={facadeVisible}
        selectedRoom={selectedRoom}
        selectedEmployee={selectedEmployee}
        selectedCarId={selectedCarId}
        showLabels={showLabels}
        timeMode={timeMode}
        quality={quality}
        meetingPhase={meetingPhase}
        speakingEmployeeId={speakingEmployeeId}
        chairmanSpeaking={chairmanSpeaking}
        onSelectRoom={onSelectRoom}
        onSelectEmployee={onSelectEmployee}
        onSelectCar={onSelectCar}
        onOpenGarage={onOpenGarage}
        onNavStateChange={onNavStateChange}
      />
      <CameraRig cameraGoal={cameraGoal} cameraPreset={cameraPreset} onDone={onClearCameraGoal} />
    </Canvas>
  </SceneErrorBoundary>
);
