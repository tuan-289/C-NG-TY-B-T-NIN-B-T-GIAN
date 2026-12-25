import React from 'react';
import { Building2, DoorOpen, Box, Users } from 'lucide-react';
import { Department, Employee, Room } from '../../types';
import { formatBillionVnd } from '../../api';

interface DepartmentsViewProps {
  departments: Department[];
  rooms: Room[];
  employees: Employee[];
  onGoToRoom3D: (roomId: string) => void;
  onOpenRoomWorkspace: (room: Room) => void;
}

export const DepartmentsView: React.FC<DepartmentsViewProps> = ({
  departments,
  rooms,
  employees,
  onGoToRoom3D,
  onOpenRoomWorkspace
}) => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-[#0B1730]">Phòng ban & 18 Khu vực Tòa nhà ANH TUẤN AUTO</h1>
        <p className="text-xs text-slate-600">
          Cơ cấu 9 khối phòng ban và toàn bộ 18 khu vực chức năng trong tòa nhà 3D 4 tầng.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {departments.map((d) => (
          <div key={d.id} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#D4AF37]/15 text-[#9A7412] border border-[#D4AF37]/40">
                {d.code} · Tầng {d.floor}
              </span>
              <span className="text-xs font-bold text-emerald-600">{d.performanceScore}% KPI</span>
            </div>
            <h3 className="text-sm font-extrabold text-[#0B1730] flex items-center gap-1.5">
              <Building2 className="h-4 w-4 text-[#D4AF37]" />
              {d.name}
            </h3>
            <p className="text-xs text-slate-600">{d.description}</p>
            <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-600">
              <span>Trưởng khối: <strong className="text-[#0B1730]">{d.headName}</strong></span>
              <span>Ngân sách: <strong className="text-[#9A7412]">{formatBillionVnd(d.budgetVnd)}</strong></span>
            </div>
          </div>
        ))}
      </div>

      <div>
        <h2 className="text-sm font-extrabold text-[#0B1730] uppercase tracking-wider mb-3 flex items-center gap-2">
          <DoorOpen className="h-4 w-4 text-[#D4AF37]" />
          Danh sách 18 Khu vực Văn phòng 3D
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {rooms.map((rm) => {
            const staff = employees.filter((e) => e.roomId === rm.id);
            return (
              <div
                key={rm.id}
                className="rounded-xl bg-white border border-slate-200 hover:border-[#D4AF37] p-3.5 flex flex-col justify-between gap-2 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#0B1730]">
                      {rm.roomNumber}. {rm.name}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-[#9A7412] font-bold">
                      Tầng {rm.floor}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1">{rm.description}</p>
                  {staff.length > 0 && (
                    <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-700 font-medium">
                      <Users className="h-3.5 w-3.5 text-[#D4AF37]" />
                      {staff.map((s) => `${s.name} (${s.role})`).join(', ')}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    onClick={() => onOpenRoomWorkspace(rm)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] hover:brightness-105 px-3 py-1.5 text-xs font-bold text-[#0B1730] transition"
                  >
                    <Building2 className="h-3.5 w-3.5" />
                    Mở quản lý phòng
                  </button>
                  <button
                    onClick={() => onGoToRoom3D(rm.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1730] hover:bg-[#132548] px-3 py-1.5 text-xs font-bold text-[#F3D46B] transition"
                  >
                    <Box className="h-3.5 w-3.5" />
                    Vào 3D
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
