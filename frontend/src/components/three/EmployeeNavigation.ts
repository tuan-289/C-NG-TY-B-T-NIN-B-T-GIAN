import { Employee, Room } from '../../types';
import { FLOOR_HEIGHT } from './campusLayout';

export type MeetingPhase = 'idle' | 'summoning' | 'ongoing' | 'paused' | 'returning';
export type EmployeeNavState = 'at_desk' | 'walking' | 'elevator' | 'seated' | 'presenting';

export interface Waypoint {
  x: number;
  y: number;
  z: number;
  mode: 'walk' | 'elevator';
}

export interface BoardroomSeat {
  x: number;
  y: number;
  z: number;
  rotationY: number;
  isChairman?: boolean;
}

export const BOARDROOM_FLOOR_Y = 3 * FLOOR_HEIGHT; // 13.8 (Floor 4)
export const BOARDROOM_CENTER_X = 10.5;
export const BOARDROOM_CENTER_Z = 0;

/**
 * Generates deterministic, non-overlapping seat positions around the grand
 * Floor 4 Boardroom conference table (HQ-local coordinates).
 * Seat 0 (head of table) is reserved for Chairman / CEO (emp-duy).
 */
export function getBoardroomSeat(employee: Employee, seatIndex: number): BoardroomSeat {
  const y = BOARDROOM_FLOOR_Y + 0.14;
  if (employee.id === 'emp-duy' || seatIndex === 0) {
    return {
      x: BOARDROOM_CENTER_X,
      y,
      z: -6.4,
      rotationY: 0, // Facing +Z towards everyone
      isChairman: true
    };
  }

  // Remaining employees split cleanly left/right
  const idx = seatIndex - 1;
  const leftSide = idx % 2 === 0;
  const row = Math.floor(idx / 2);

  if (row < 8) {
    return {
      x: leftSide ? BOARDROOM_CENTER_X - 2.95 : BOARDROOM_CENTER_X + 2.95,
      y,
      z: -4.6 + row * 1.38,
      rotationY: leftSide ? Math.PI / 2 : -Math.PI / 2
    };
  }

  // Extra overflow seats at foot of table
  const extraIdx = row - 8;
  return {
    x: BOARDROOM_CENTER_X - 1.5 + (extraIdx * 1.5),
    y,
    z: 6.8,
    rotationY: Math.PI
  };
}

/**
 * Computes an employee's home desk coordinate inside HQ-local space.
 */
export function getEmployeeHomePosition(
  employee: Employee,
  room: Room | undefined,
  slotIndex: number
): { x: number; y: number; z: number } {
  const slotOffsetX = (slotIndex % 3) * 2.1 - 0.6;
  const slotOffsetZ = Math.floor(slotIndex / 3) * 1.6;
  return {
    x: (room?.posX ?? employee.roomX ?? employee.posX) - 0.8 + slotOffsetX,
    y: (room?.posY ?? employee.roomY ?? employee.posY) + 0.14,
    z: (room?.posZ ?? employee.roomZ ?? employee.posZ) + 0.6 + slotOffsetZ
  };
}

/**
 * Builds an obstacle-free corridor + elevator waypoint path from an employee's
 * desk on ANY floor (1..4) into their assigned unique seat inside Boardroom (Floor 4).
 */
export function buildPathToBoardroom(
  home: { x: number; y: number; z: number },
  floor: number,
  seat: BoardroomSeat
): Waypoint[] {
  const floorY = (floor - 1) * FLOOR_HEIGHT + 0.14;
  const aisleX = home.x < 0 ? -5.0 : home.x > 4.5 ? 5.0 : 0.0;
  const rearCorridorZ = -9.9;
  const boardroomDoorX = 5.4;
  const boardroomDoorZ = -7.8;

  const pts: Waypoint[] = [
    { x: home.x, y: floorY, z: home.z, mode: 'walk' }
  ];

  // If employee already lives on Floor 4 inside Boardroom, go straight to seat
  if (floor === 4 && home.x > 4.5) {
    pts.push({ x: seat.x, y: seat.y, z: seat.z, mode: 'walk' });
    return pts;
  }

  // Step out of room into North-South open aisle then back to rear corridor
  pts.push({ x: aisleX, y: floorY, z: home.z, mode: 'walk' });
  pts.push({ x: aisleX, y: floorY, z: rearCorridorZ, mode: 'walk' });

  // Take rear panoramic glass elevator up to Floor 4 if not already on Floor 4
  if (floor < 4) {
    pts.push({ x: 0, y: floorY, z: rearCorridorZ, mode: 'walk' });
    pts.push({ x: 0, y: BOARDROOM_FLOOR_Y + 0.14, z: rearCorridorZ, mode: 'elevator' });
  }

  // Walk along Floor 4 rear corridor into Boardroom doorway
  pts.push({ x: boardroomDoorX, y: BOARDROOM_FLOOR_Y + 0.14, z: rearCorridorZ, mode: 'walk' });
  pts.push({ x: boardroomDoorX, y: BOARDROOM_FLOOR_Y + 0.14, z: boardroomDoorZ, mode: 'walk' });

  // Route cleanly around the grand table to avoid clipping through it
  if (seat.isChairman) {
    pts.push({ x: seat.x, y: seat.y, z: boardroomDoorZ, mode: 'walk' });
    pts.push({ x: seat.x, y: seat.y, z: seat.z, mode: 'walk' });
  } else if (seat.x < BOARDROOM_CENTER_X) {
    // Left side aisle
    pts.push({ x: 6.3, y: seat.y, z: boardroomDoorZ, mode: 'walk' });
    pts.push({ x: 6.3, y: seat.y, z: seat.z, mode: 'walk' });
    pts.push({ x: seat.x, y: seat.y, z: seat.z, mode: 'walk' });
  } else {
    // Right side aisle behind chairman head
    pts.push({ x: 14.8, y: seat.y, z: boardroomDoorZ, mode: 'walk' });
    pts.push({ x: 14.8, y: seat.y, z: seat.z, mode: 'walk' });
    pts.push({ x: seat.x, y: seat.y, z: seat.z, mode: 'walk' });
  }

  return pts;
}

/**
 * Reverses a boardroom path so the employee walks smoothly back to their own desk!
 */
export function buildReturnPath(forwardPath: Waypoint[]): Waypoint[] {
  return [...forwardPath].reverse().map((p, idx, arr) => ({
    ...p,
    mode: idx > 0 && Math.abs(p.y - arr[idx - 1].y) > 1 ? 'elevator' : 'walk'
  }));
}
