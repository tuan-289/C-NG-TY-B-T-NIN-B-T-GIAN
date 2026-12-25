import React, { useEffect, useState } from 'react';
import {
  RotateCcw,
  Eye,
  EyeOff,
  Layers,
  DoorOpen,
  Users,
  Sparkles,
  Sun,
  Sunset,
  Moon,
  CarFront,
  Building2,
  ScanEye,
  Wrench,
  Monitor,
  ExternalLink,
  Maximize2,
  Minimize2,
  Mic
} from 'lucide-react';
import { Car, Employee, GarageServiceOrder, Room } from '../../types';
import { BuildingScene3D, CameraPreset } from '../three/BuildingScene3D';
import { CampusCarInfo } from '../three/CampusCars';
import { EmployeeNavState, MeetingPhase } from '../three/EmployeeNavigation';
import {
  CAMERA_PRESETS,
  getFloorCameraGoal,
  getRoomCameraGoal,
  getShowroomCarGoal
} from '../three/campusLayout';

interface Office3DViewProps {
  rooms: Room[];
  employees: Employee[];
  cars: Car[];
  garageOrders: GarageServiceOrder[];
  initialRoomId?: string | null;
  initialEmployeeId?: string | null;
  externalPreset?: CameraPreset | null;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  meetingPhase: MeetingPhase;
  speakingEmployeeId: string | null;
  chairmanSpeaking: boolean;
  onStartCompanyMeeting: () => void;
  onNavStateChange: (empId: string, state: EmployeeNavState) => void;
  onClearExternalPreset?: () => void;
  onSelectEmployee: (emp: Employee) => void;
  onOpenRoomWorkspace: (room: Room) => void;
  onOpenMeeting: () => void;
  onOpenGarage: (orderId?: string) => void;
  onInspectCar: (car: CampusCarInfo) => void;
  selectedEmployee: Employee | null;
}

export const Office3DView: React.FC<Office3DViewProps> = ({
  rooms,
  employees,
  cars,
  garageOrders,
  initialRoomId,
  initialEmployeeId,
  externalPreset,
  isFullscreen,
  onToggleFullscreen,
  meetingPhase,
  speakingEmployeeId,
  chairmanSpeaking,
  onStartCompanyMeeting,
  onNavStateChange,
  onClearExternalPreset,
  onSelectEmployee,
  onOpenRoomWorkspace,
  onOpenMeeting,
  onOpenGarage,
  onInspectCar,
  selectedEmployee
}) => {
  const [activeFloor, setActiveFloor] = useState<number | null>(null);
  const [facadeVisible, setFacadeVisible] = useState(true);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [timeMode, setTimeMode] = useState<'day' | 'sunset' | 'night'>('day');
  const [quality, setQuality] = useState<'low' | 'medium' | 'high'>('high');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [selectedCar, setSelectedCar] = useState<CampusCarInfo | null>(null);
  const [cameraGoal, setCameraGoal] = useState<{
    position: [number, number, number];
    target: [number, number, number];
  } | null>(null);

  const focusRoom = (room: Room) => {
    setSelectedRoom(room);
    setSelectedCar(null);
    setActiveFloor(room.floor);
    setCameraGoal(getRoomCameraGoal(room));
  };

  const resetOverview = () => {
    setActiveFloor(null);
    setSelectedRoom(null);
    setSelectedCar(null);
    setFacadeVisible(true);
    setCameraPreset('overview');
    setCameraGoal(CAMERA_PRESETS.overview);
  };

  const selectFloor = (floor: number | null) => {
    setActiveFloor(floor);
    setSelectedRoom(null);
    setSelectedCar(null);
    if (floor === null) {
      resetOverview();
    } else {
      setCameraGoal(getFloorCameraGoal(floor));
    }
  };

  const handleSelectCar = (car: CampusCarInfo) => {
    setSelectedCar(car);
    setSelectedRoom(null);
    setCameraGoal(getShowroomCarGoal(car.position));
  };

  useEffect(() => {
    if (initialRoomId) {
      const rm = rooms.find((r) => r.id === initialRoomId);
      if (rm) focusRoom(rm);
    }
  }, [initialRoomId]);

  useEffect(() => {
    if (initialEmployeeId) {
      const emp = employees.find((e) => e.id === initialEmployeeId);
      if (emp) {
        const rm = rooms.find((r) => r.id === emp.roomId);
        if (rm) focusRoom(rm);
      }
    }
  }, [initialEmployeeId]);

  useEffect(() => {
    if (externalPreset) {
      setCameraPreset(externalPreset);
      setCameraGoal(CAMERA_PRESETS[externalPreset]);
      onClearExternalPreset?.();
    }
  }, [externalPreset]);

  const roomEmployees = selectedRoom ? employees.filter((e) => e.roomId === selectedRoom.id) : [];

  return (
    <div className={isFullscreen ? 'fixed inset-0 z-30 flex h-screen w-screen flex-col bg-[#071022]' : 'flex flex-col h-[calc(100vh-7rem)] gap-4'}>
      {/* Top 3D Control Toolbar (compact minimal overlay when in Fullscreen Panorama mode!) */}
      {isFullscreen ? (
        <div className="absolute left-4 top-4 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-[#D4AF37]/60 bg-[#071022]/85 px-3 py-2 text-white shadow-2xl backdrop-blur-md">
          {([
            ['citywide', 'Toàn thành phố'],
            ['overview', 'Khuôn viên'],
            ['building', 'Tòa nhà'],
            ['boardroom', 'Phòng họp'],
            ['showroom', 'Showroom'],
            ['garage', 'Gara']
          ] as Array<[CameraPreset, string]>).map(([preset, label]) => (
            <button
              key={preset}
              onClick={() => { setCameraPreset(preset); setCameraGoal(CAMERA_PRESETS[preset]); }}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                cameraPreset === preset ? 'border-[#D4AF37] bg-[#D4AF37] text-[#0B1730]' : 'border-white/20 bg-white/10 text-white hover:border-[#D4AF37]'
              }`}
            >
              {label}
            </button>
          ))}
          <button
            onClick={onStartCompanyMeeting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1 text-[11px] font-extrabold text-white hover:bg-rose-500"
          >
            <Mic className="h-3.5 w-3.5" /> HỌP TOÀN CÔNG TY
          </button>
          <button
            onClick={onToggleFullscreen}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#22D3EE] px-3 py-1 text-[11px] font-extrabold text-[#071022]"
          >
            <Minimize2 className="h-3.5 w-3.5" /> Thoát toàn màn hình (ESC)
          </button>
        </div>
      ) : (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200 px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#9A7412] flex items-center gap-1.5 mr-2">
            <Layers className="h-4 w-4" />
            Chọn tầng:
          </span>
          <button
            onClick={() => selectFloor(null)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition border ${
              activeFloor === null
                ? 'bg-[#0B1730] text-[#F3D46B] border-[#D4AF37]'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#D4AF37]'
            }`}
          >
            Toàn tòa nhà
          </button>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((f) => (
            <button
              key={f}
              onClick={() => selectFloor(f)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition border ${
                activeFloor === f
                  ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.3)]'
                  : 'bg-[#0B1728] text-slate-300 border-cyan-500/25 hover:border-cyan-400'
              }`}
            >
              T{f}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setFacadeVisible((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              facadeVisible
                ? 'bg-slate-50 text-[#0B1730] border-slate-200 hover:border-[#D4AF37]'
                : 'bg-[#0B1730] text-[#22D3EE] border-[#22D3EE]'
            }`}
          >
            {facadeVisible ? <Building2 className="h-3.5 w-3.5 text-[#0284C7]" /> : <ScanEye className="h-3.5 w-3.5 text-[#22D3EE]" />}
            {facadeVisible ? 'Ẩn mặt tiền (Cắt lớp)' : 'Hiện mặt kính'}
          </button>
          <button
            onClick={() => setShowLabels((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-50 text-[#0B1730] border border-slate-200 hover:border-[#D4AF37]"
          >
            {showLabels ? <Eye className="h-3.5 w-3.5 text-[#D4AF37]" /> : <EyeOff className="h-3.5 w-3.5" />}
            {showLabels ? 'Ẩn nhãn' : 'Hiện nhãn'}
          </button>
          <button
            onClick={onStartCompanyMeeting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-gradient-to-r from-rose-600 to-amber-500 text-white shadow-sm hover:brightness-110 transition"
          >
            <Mic className="h-3.5 w-3.5" />
            HỌP TOÀN CÔNG TY
          </button>
          <button
            onClick={onToggleFullscreen}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-[#0B1730] text-[#22D3EE] border border-[#22D3EE]/60 shadow-sm hover:bg-[#132548] transition"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            TOÀN CẢNH TOÀN MÀN HÌNH
          </button>
          <button
            onClick={resetOverview}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-[#D4AF37] to-[#E8C55A] text-[#0B1730] border border-[#D4AF37] shadow-sm hover:brightness-105 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Trở về toàn cảnh
          </button>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
          <span className="text-[11px] font-bold text-slate-500">Góc nhìn:</span>
          {([
            ['overview', 'Toàn cảnh'],
            ['cinematic', 'Điện ảnh'],
            ['building', 'Tòa nhà'],
            ['showroom', 'Showroom'],
            ['garage', 'Gara'],
            ['street', 'Đường phố'],
            ['free', 'Tự do']
          ] as Array<[CameraPreset, string]>).map(([preset, label]) => (
            <button
              key={preset}
              onClick={() => {
                setCameraPreset(preset);
                setCameraGoal(preset === 'free' ? null : CAMERA_PRESETS[preset]);
                if (preset === 'overview') {
                  setActiveFloor(null);
                  setSelectedRoom(null);
                }
              }}
              className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                cameraPreset === preset
                  ? 'border-[#D4AF37] bg-[#0B1730] text-[#F3D46B]'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-[#D4AF37]'
              }`}
            >
              {label}
            </button>
          ))}
          <span className="ml-2 text-[11px] font-bold text-slate-500">Thời gian:</span>
          {([
            ['day', Sun, 'Ban ngày'],
            ['sunset', Sunset, 'Hoàng hôn'],
            ['night', Moon, 'Ban đêm']
          ] as const).map(([mode, Icon, label]) => (
            <button
              key={mode}
              onClick={() => setTimeMode(mode)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold ${
                timeMode === mode
                  ? 'border-[#D4AF37] bg-[#FFF7DC] text-[#8A6811]'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            >
              <Icon className="h-3 w-3" />
              {label}
            </button>
          ))}
          <span className="ml-2 text-[11px] font-bold text-slate-500">Chất lượng:</span>
          {(['low', 'medium', 'high'] as const).map((level) => (
            <button
              key={level}
              onClick={() => setQuality(level)}
              className={`rounded-lg border px-2 py-1 text-[11px] font-bold ${
                quality === level
                  ? 'border-[#D4AF37] bg-[#0B1730] text-[#F3D46B]'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            >
              {level === 'high' ? 'Cao' : level === 'medium' ? 'Trung bình' : 'Tiết kiệm'}
            </button>
          ))}
          <button
            onClick={onOpenMeeting}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-800 hover:bg-indigo-100"
          >
            <Monitor className="h-3.5 w-3.5" /> Phòng họp
          </button>
          <button
            onClick={() => onOpenGarage()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-orange-800 hover:bg-orange-100"
          >
            <Wrench className="h-3.5 w-3.5" /> Gara Service
          </button>
        </div>
      </div>
      )}

      {/* Main 3D Viewport + Side Room Directory */}
      <div className={isFullscreen ? 'relative flex-1 h-full w-full' : 'flex-1 grid grid-cols-1 lg:grid-cols-4 gap-4 min-h-0'}>
        {/* 3D Canvas */}
        <div className={isFullscreen ? 'h-full w-full relative bg-[#071022]' : 'lg:col-span-3 relative rounded-2xl border border-[#D4AF37]/40 overflow-hidden shadow-md min-h-[460px] bg-[#0B1730]'}>
          <BuildingScene3D
            rooms={rooms}
            employees={employees}
            cars={cars}
            garageOrders={garageOrders}
            activeFloor={activeFloor}
            facadeVisible={facadeVisible}
            selectedRoom={selectedRoom}
            selectedEmployee={selectedEmployee}
            selectedCarId={selectedCar?.id}
            cameraGoal={cameraGoal}
            showLabels={showLabels}
            timeMode={timeMode}
            quality={quality}
            cameraPreset={cameraPreset}
            meetingPhase={meetingPhase}
            speakingEmployeeId={speakingEmployeeId}
            chairmanSpeaking={chairmanSpeaking}
            onSelectRoom={focusRoom}
            onSelectEmployee={(emp) => {
              const rm = rooms.find((r) => r.id === emp.roomId);
              if (rm) focusRoom(rm);
              onSelectEmployee(emp);
            }}
            onSelectCar={handleSelectCar}
            onOpenGarage={onOpenGarage}
            onNavStateChange={onNavStateChange}
            onClearCameraGoal={() => setCameraGoal(null)}
          />

          <div className="pointer-events-none absolute bottom-3 left-3 rounded-xl bg-white/90 backdrop-blur border border-slate-200 px-3 py-1.5 text-[11px] font-medium text-[#0B1730] shadow-sm">
            Kéo chuột xoay 360° · Cuộn để phóng to/thu nhỏ · Click phòng, nhân viên hoặc xe showroom để tương tác
          </div>

          {selectedRoom && (
            <div className="absolute top-3 left-3 max-w-sm rounded-xl bg-white/95 backdrop-blur-md border border-[#D4AF37]/60 p-3.5 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A7412]">
                  Khu vực #{selectedRoom.roomNumber} · Tầng {selectedRoom.floor}
                </span>
                <button
                  onClick={() => setSelectedRoom(null)}
                  className="text-xs text-slate-400 hover:text-[#0B1730]"
                >
                  Đóng
                </button>
              </div>
              <h3 className="text-sm font-extrabold text-[#0B1730] mt-0.5">{selectedRoom.name}</h3>
              <p className="text-xs text-slate-600 mt-1">{selectedRoom.description}</p>
              <button
                onClick={() =>
                  selectedRoom.roomType === 'boardroom'
                    ? onOpenMeeting()
                    : selectedRoom.roomType === 'service'
                    ? onOpenGarage()
                    : onOpenRoomWorkspace(selectedRoom)
                }
                className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B1730] px-3 py-1.5 text-xs font-bold text-[#FDE68A] hover:brightness-110"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {selectedRoom.roomType === 'boardroom'
                  ? 'Mở Phòng họp thông minh'
                  : selectedRoom.roomType === 'service'
                  ? 'Mở Tòa nhà Gara Service Center'
                  : 'Mở Quản lý Phòng ban'}
              </button>
              <div className="mt-2.5 pt-2 border-t border-slate-200">
                <div className="text-[11px] font-bold text-slate-500 mb-1.5 flex items-center gap-1">
                  <Users className="h-3 w-3 text-[#D4AF37]" />
                  Nhân viên trong phòng ({roomEmployees.length}):
                </div>
                {roomEmployees.length === 0 ? (
                  <p className="text-[11px] text-slate-500">Khu vực dùng chung / tiếp đón</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {roomEmployees.map((emp) => (
                      <button
                        key={emp.id}
                        onClick={() => onSelectEmployee(emp)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1730] hover:bg-[#D4AF37] hover:text-[#0B1730] px-2.5 py-1 text-xs font-bold text-[#F3D46B] transition"
                      >
                        <Sparkles className="h-3 w-3" />
                        {emp.name} ({emp.status})
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {selectedCar && (
            <div className="absolute right-3 top-3 w-64 rounded-xl border border-[#D4AF37]/70 bg-[#0B1730]/95 p-3.5 text-white shadow-xl backdrop-blur-md">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#F3D46B]">
                  <CarFront className="h-3.5 w-3.5" />
                  Xe trưng bày Showroom
                </span>
                <button onClick={() => setSelectedCar(null)} className="text-xs text-slate-300 hover:text-white">
                  Đóng
                </button>
              </div>
              <h3 className="mt-1 text-sm font-extrabold">
                {selectedCar.brand} {selectedCar.model}
              </h3>
              {selectedCar.variant && (
                <p className="text-[11px] text-sky-300">{selectedCar.variant}</p>
              )}
              <p className="mt-1.5 text-xs font-bold text-[#FDE68A]">
                {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
                  selectedCar.priceVnd
                )}
              </p>
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-[11px] text-slate-200">
                <span
                  className="h-3 w-3 rounded-full border border-white/40 shrink-0"
                  style={{ backgroundColor: selectedCar.color }}
                />
                <span>{selectedCar.colorName || 'Sẵn sàng giao xe'}</span>
              </div>
              <button
                onClick={() => onInspectCar(selectedCar)}
                className="mt-2.5 w-full rounded-xl bg-[#D4AF37] py-1.5 text-xs font-extrabold text-[#0B1730] hover:brightness-105"
              >
                Xem chi tiết & Đặt lái thử
              </button>
            </div>
          )}
        </div>

        {/* 18 Rooms Directory (hidden in Fullscreen Panorama mode) */}
        {!isFullscreen && (
        <div className="rounded-2xl bg-white border border-slate-200 p-3.5 flex flex-col min-h-0 shadow-sm">
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B1730] flex items-center gap-1.5">
              <DoorOpen className="h-4 w-4 text-[#D4AF37]" />
              18 Khu vực Tòa nhà
            </h3>
            <span className="text-[11px] text-slate-500 font-semibold">{rooms.length} phòng</span>
          </div>
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {rooms.map((rm) => {
              const staff = employees.filter((e) => e.roomId === rm.id);
              const active = selectedRoom?.id === rm.id;
              return (
                <button
                  key={rm.id}
                  onClick={() => focusRoom(rm)}
                  className={`w-full text-left rounded-xl p-2.5 border transition ${
                    active
                      ? 'bg-[#0B1730] border-[#D4AF37] text-white shadow-sm'
                      : 'bg-slate-50 border-slate-200/80 text-[#0B1730] hover:border-[#D4AF37]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="truncate">
                      {rm.roomNumber}. {rm.name}
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                        active ? 'bg-[#D4AF37] text-[#0B1730]' : 'bg-white text-[#9A7412] border border-slate-200'
                      }`}
                    >
                      T{rm.floor}
                    </span>
                  </div>
                  {staff.length > 0 && (
                    <div className={`mt-1 text-[11px] truncate ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                      Phụ trách: {staff.map((s) => `${s.name} (${s.status})`).join(', ')}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        )}
      </div>
    </div>
  );
};
