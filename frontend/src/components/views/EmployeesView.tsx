import React, { useState } from 'react';
import { MessageSquare, MapPin, Sparkles, Activity, UserPlus } from 'lucide-react';
import { api } from '../../api';
import { Department, Employee, Room } from '../../types';

interface EmployeesViewProps {
  employees: Employee[];
  rooms: Room[];
  departments: Department[];
  onSelectEmployee: (emp: Employee) => void;
  onLocateIn3D: (emp: Employee) => void;
  onRefresh: () => Promise<void>;
}

const AVATAR_PALETTE = ['#D4AF37', '#0EA5E9', '#10B981', '#8B5CF6', '#EC4899', '#F59E0B', '#14B8A6'];

export const EmployeesView: React.FC<EmployeesViewProps> = ({
  employees,
  rooms,
  departments,
  onSelectEmployee,
  onLocateIn3D,
  onRefresh
}) => {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [roomId, setRoomId] = useState(rooms[3]?.id || 'room-04');
  const [departmentId, setDepartmentId] = useState(departments[1]?.id || 'dept-sales');
  const [skill1Name, setSkill1Name] = useState('');
  const [skill2Name, setSkill2Name] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [saving, setSaving] = useState(false);

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !role.trim() || saving) return;
    setSaving(true);
    try {
      await api.createEmployee({
        name: name.trim(),
        role: role.trim(),
        roomId,
        departmentId,
        skill1Name: skill1Name.trim() || 'Tư vấn chuyên môn',
        skill2Name: skill2Name.trim() || 'Phân tích & Báo cáo',
        gender,
        avatarColor: AVATAR_PALETTE[employees.length % AVATAR_PALETTE.length]
      });
      setName('');
      setRole('');
      setSkill1Name('');
      setSkill2Name('');
      setShowForm(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#0B1730]">
            Đội ngũ {employees.length} Nhân viên AI ANH TUẤN AUTO
          </h1>
          <p className="text-xs text-slate-600">
            Mỗi nhân viên sở hữu mô hình 3D hiện đại riêng biệt, 2 kỹ năng chuyên môn (tổng {employees.length * 2} kỹ năng) và khung chat trực tiếp.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E8C55A] hover:brightness-105 text-[#0B1730] px-4 py-2.5 text-xs font-extrabold shadow-sm transition"
        >
          <UserPlus className="h-4 w-4" />
          Thêm nhân viên AI
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleAddEmployee}
          className="rounded-2xl bg-white border border-[#D4AF37]/60 p-4 grid grid-cols-1 md:grid-cols-4 gap-3 shadow-sm"
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tên nhân viên (VD: Hoàng Nam)"
            className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
            required
          />
          <input
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Chức vụ (VD: Chuyên viên kinh doanh)"
            className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
            required
          />
          <select
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
          >
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                P.{r.roomNumber} – {r.name} (T{r.floor})
              </option>
            ))}
          </select>
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
          >
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <input
            value={skill1Name}
            onChange={(e) => setSkill1Name(e.target.value)}
            placeholder="Kỹ năng 1 (VD: Chốt đơn VIP)"
            className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
          />
          <input
            value={skill2Name}
            onChange={(e) => setSkill2Name(e.target.value)}
            placeholder="Kỹ năng 2 (VD: Chăm sóc sau bán)"
            className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
          />
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value as 'male' | 'female')}
            className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
          >
            <option value="male">Nam (3D Suit)</option>
            <option value="female">Nữ (3D Blazer)</option>
          </select>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#0B1730] hover:bg-[#132548] text-[#F3D46B] font-extrabold text-xs py-2 disabled:opacity-50"
          >
            {saving ? 'Đang thêm...' : 'Xác nhận thêm vào 3D'}
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {employees.map((emp) => (
          <div
            key={emp.id}
            className="rounded-2xl bg-white border border-slate-200 hover:border-[#D4AF37] p-4 flex flex-col justify-between gap-3 transition shadow-sm"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div
                    className="h-11 w-11 rounded-xl flex items-center justify-center font-extrabold text-sm text-[#0B1730] border border-slate-200 shadow-sm"
                    style={{ backgroundColor: emp.avatarColor }}
                  >
                    {emp.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-extrabold text-[#0B1730]">{emp.name}</h3>
                      <span className="text-[10px] font-mono text-slate-500">{emp.code}</span>
                    </div>
                    <p className="text-xs font-bold text-[#9A7412]">{emp.role}</p>
                    <p className="text-[11px] text-slate-500">{emp.roomName} · Tầng {emp.floor}</p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    emp.status === 'Working'
                      ? 'bg-amber-50 text-amber-700 border-amber-300'
                      : emp.status === 'Online'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      : emp.status === 'Meeting'
                      ? 'bg-purple-50 text-purple-700 border-purple-300'
                      : 'bg-slate-100 text-slate-600 border-slate-300'
                  }`}
                >
                  {emp.status}
                </span>
              </div>

              <div className="mt-3 space-y-1.5">
                {emp.skills.map((sk) => (
                  <div
                    key={sk.id}
                    className="rounded-lg bg-slate-50 border border-slate-200/80 px-2.5 py-1.5 text-[11px]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#0B1730] flex items-center gap-1">
                        <Sparkles className="h-3 w-3 text-[#D4AF37]" />
                        {sk.skillName}
                      </span>
                      <span className="text-emerald-600 font-bold">{sk.proficiency}%</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-3 rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                  <span className="flex items-center gap-1 font-semibold">
                    <Activity className="h-3 w-3 text-[#D4AF37]" />
                    Nhiệm vụ hiện tại
                  </span>
                  <span className="font-bold text-[#9A7412]">{emp.taskProgress}%</span>
                </div>
                <p className="text-xs text-slate-700 line-clamp-2">{emp.currentTask}</p>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#0B1730] to-[#D4AF37]"
                    style={{ width: `${emp.taskProgress}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={() => onSelectEmployee(emp)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B1730] hover:bg-[#132548] text-[#F3D46B] py-2 text-xs font-bold transition"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Chat & Hồ sơ
              </button>
              <button
                onClick={() => onLocateIn3D(emp)}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-slate-50 hover:bg-[#D4AF37]/20 text-[#0B1730] border border-slate-200 hover:border-[#D4AF37] px-3 py-2 text-xs font-bold transition"
              >
                <MapPin className="h-3.5 w-3.5 text-[#D4AF37]" />
                Xem 3D
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
