export type CameraPreset =
  | 'overview'
  | 'citywide'
  | 'cinematic'
  | 'building'
  | 'boardroom'
  | 'showroom'
  | 'garage'
  | 'street'
  | 'free';
export type TimeMode = 'day' | 'sunset' | 'night';
export type QualityLevel = 'low' | 'medium' | 'high';

// Separate Service Center / Garage (West Wing)
export const GARAGE_CENTER: [number, number, number] = [-49, 0, -14];
export const GARAGE_WIDTH = 26.0;
export const GARAGE_DEPTH = 22.0;
export const GARAGE_HEIGHT = 8.4;

// Towering 10-Story Manhattan HQ Building (Center)
export const HQ_CENTER: [number, number, number] = [-11, 0, -15];
export const HQ_WIDTH = 35.4;
export const HQ_DEPTH = 21.8;
export const FLOOR_HEIGHT = 4.6;
export const TOTAL_FLOORS = 10;
export const HQ_HEIGHT = FLOOR_HEIGHT * TOTAL_FLOORS; // 46.0m iconic skyscraper!

// MEGA 2-Story Luxury Showroom Pavilion (East Wing — 22 showcase bays!)
export const SHOWROOM_CENTER: [number, number, number] = [34, 0, -14];
export const SHOWROOM_WIDTH = 44.0;
export const SHOWROOM_DEPTH = 28.0;
export const SHOWROOM_LEVEL_HEIGHT = 6.8;
export const SHOWROOM_HEIGHT = SHOWROOM_LEVEL_HEIGHT * 2; // 13.6m 2-story flagship!

export const FLOOR_THEMES: Record<
  number,
  { name: string; primary: string; accent: string; led: string; label: string }
> = {
  1: { name: 'Tầng 1 · Sảnh VIP & Kinh doanh', primary: '#0B1F3A', accent: '#D4AF37', led: '#22D3EE', label: 'T1' },
  2: { name: 'Tầng 2 · Marketing, CSKH & CNTT', primary: '#0F3D3E', accent: '#14B8A6', led: '#22D3EE', label: 'T2' },
  3: { name: 'Tầng 3 · Tài chính, Nhân sự & Điều hành', primary: '#0C2D57', accent: '#38BDF8', led: '#60A5FA', label: 'T3' },
  4: { name: 'Tầng 4 · Ban Giám Đốc & HĐQT', primary: '#111827', accent: '#F59E0B', led: '#FBBF24', label: 'T4' },
  5: { name: 'Tầng 5 · Trung tâm AI & Big Data', primary: '#0B1F3A', accent: '#06B6D4', led: '#22D3EE', label: 'T5' },
  6: { name: 'Tầng 6 · Thiết kế & R&D Xe điện', primary: '#0F3D3E', accent: '#34D399', led: '#2DD4BF', label: 'T6' },
  7: { name: 'Tầng 7 · Tài chính Quốc tế', primary: '#1E293B', accent: '#38BDF8', led: '#60A5FA', label: 'T7' },
  8: { name: 'Tầng 8 · Đối tác Toàn cầu', primary: '#172554', accent: '#D4AF37', led: '#38BDF8', label: 'T8' },
  9: { name: 'Tầng 9 · Chủ tịch & Executive Suite', primary: '#0F172A', accent: '#F59E0B', led: '#FDE68A', label: 'T9' },
  10: { name: 'Tầng 10 · Sky Lounge & Quan sát NYC', primary: '#071022', accent: '#22D3EE', led: '#22D3EE', label: 'T10' }
};

export const CAMERA_PRESETS: Record<
  CameraPreset,
  { position: [number, number, number]; target: [number, number, number] }
> = {
  overview: { position: [24, 46, 98], target: [-2, 14, -10] },
  citywide: { position: [68, 86, 165], target: [-2, 10, -14] },
  cinematic: { position: [-54, 24, 58], target: [2, 16, -12] },
  building: { position: [-8, 28, 48], target: [HQ_CENTER[0], 22, HQ_CENTER[2]] },
  boardroom: { position: [HQ_CENTER[0] + 10.5, 25.5, HQ_CENTER[2] + 18.5], target: [HQ_CENTER[0] + 10.5, 14.6, HQ_CENTER[2]] },
  showroom: { position: [38, 12.5, 26], target: [SHOWROOM_CENTER[0], 3.8, SHOWROOM_CENTER[2]] },
  garage: { position: [-48, 11.5, 16], target: [GARAGE_CENTER[0], 2.8, GARAGE_CENTER[2]] },
  street: { position: [-30, 5.4, 34.5], target: [8, 8.5, -12] },
  free: { position: [24, 46, 98], target: [-2, 14, -10] }
};

export function getFloorCameraGoal(floor: number): {
  position: [number, number, number];
  target: [number, number, number];
} {
  const y = (floor - 1) * FLOOR_HEIGHT;
  return {
    position: [HQ_CENTER[0] + 8, y + 14.5, HQ_CENTER[2] + 30],
    target: [HQ_CENTER[0], y + 2.0, HQ_CENTER[2]]
  };
}

export function getRoomCameraGoal(room: {
  posX: number;
  posY: number;
  posZ: number;
}): { position: [number, number, number]; target: [number, number, number] } {
  const wx = HQ_CENTER[0] + room.posX;
  const wy = HQ_CENTER[1] + room.posY;
  const wz = HQ_CENTER[2] + room.posZ;
  return {
    position: [wx + 4.5, wy + 7.2, wz + 13.0],
    target: [wx, wy + 1.3, wz]
  };
}

export function getShowroomCarGoal(localPos: [number, number, number]): {
  position: [number, number, number];
  target: [number, number, number];
} {
  const wx = SHOWROOM_CENTER[0] + localPos[0];
  const wy = SHOWROOM_CENTER[1] + localPos[1];
  const wz = SHOWROOM_CENTER[2] + localPos[2];
  return {
    position: [wx + 5.2, wy + 3.2, wz + 6.4],
    target: [wx, wy + 0.9, wz]
  };
}
