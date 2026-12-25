import React from 'react';
import {
  Users,
  Wifi,
  Cpu,
  Building2,
  ClipboardList,
  CheckCircle2,
  Loader2,
  Clock,
  Car,
  TrendingUp,
  AlertTriangle,
  FileText,
  Box
} from 'lucide-react';
import { DashboardData, NavTab } from '../../types';
import { formatBillionVnd, formatVnd } from '../../api';

interface OverviewViewProps {
  data: DashboardData | null;
  onNavigate: (tab: NavTab) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({ data, onNavigate }) => {
  if (!data) {
    return <div className="p-8 text-slate-500">Đang tải dữ liệu điều hành ANH TUẤN AUTO...</div>;
  }

  const { kpis, charts, alerts, recentReports } = data;
  const maxRev = Math.max(...charts.salesByBrand.map((b) => b.revenueVnd), 1);

  const statCards = [
    { label: 'Tổng nhân viên AI', value: kpis.totalEmployees, icon: Users, accent: 'text-[#9A7412]' },
    { label: 'Nhân viên Online', value: kpis.onlineEmployees, icon: Wifi, accent: 'text-emerald-600' },
    { label: 'Đang Working', value: kpis.workingEmployees, icon: Cpu, accent: 'text-amber-600' },
    { label: 'Phòng ban / 18 Khu', value: `${kpis.totalDepartments} / ${kpis.totalRooms}`, icon: Building2, accent: 'text-sky-600' },
    { label: 'Tổng nhiệm vụ', value: kpis.totalTasks, icon: ClipboardList, accent: 'text-indigo-600' },
    { label: 'Hoàn thành', value: kpis.completedTasks, icon: CheckCircle2, accent: 'text-emerald-600' },
    { label: 'Đang xử lý', value: kpis.inProgressTasks, icon: Loader2, accent: 'text-amber-600' },
    { label: 'Chờ thực hiện', value: kpis.pendingTasks, icon: Clock, accent: 'text-slate-600' },
    { label: 'Tổng xe trong kho', value: `${kpis.totalCarsInStock} xe`, icon: Car, accent: 'text-cyan-700' },
    { label: 'Doanh số mô phỏng', value: formatBillionVnd(kpis.simulatedRevenueVnd), icon: TrendingUp, accent: 'text-[#9A7412]' }
  ];

  return (
    <div className="space-y-6">
      {/* Executive Luxury Pearl & Gold Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-white via-[#FAFBFD] to-[#FDF8EA] border border-[#D4AF37]/45 p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 px-3 py-1 text-xs font-bold text-[#9A7412] mb-2">
            <span>ANH TUẤN AUTO (AT AUTO)</span>
            <span>·</span>
            <span>Dữ liệu thời gian thực từ SQLite</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#0B1730] tracking-tight">
            Bảng Điều Hành Doanh Nghiệp Ô Tô AI 3D
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            “{data.company?.slogan || 'Dẫn đầu hành trình – Kiến tạo tương lai'}” — Giám sát 18 khu vực, {kpis.totalEmployees} nhân viên AI, {kpis.totalEmployees * 2} kỹ năng & kho xe.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => onNavigate('office3d')}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E8C55A] hover:brightness-105 text-[#0B1730] px-4 py-2.5 text-sm font-extrabold shadow-md transition"
          >
            <Box className="h-4 w-4" />
            Vào Văn phòng 3D
          </button>
          <button
            onClick={() => onNavigate('ai-dispatch')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B1730] hover:bg-[#132548] text-[#F3D46B] border border-[#D4AF37]/50 px-4 py-2.5 text-sm font-bold shadow-sm transition"
          >
            Giao việc AI cho Anh Tuấn
          </button>
        </div>
      </div>

      {/* 10 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="rounded-xl bg-white border border-slate-200/90 hover:border-[#D4AF37]/70 p-4 shadow-sm transition"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-500">{c.label}</span>
                <Icon className={`h-4 w-4 ${c.accent}`} />
              </div>
              <div className="text-xl font-extrabold text-[#0B1730]">{c.value}</div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#0B1730]">Biểu đồ Doanh số Mô phỏng theo Mẫu xe</h2>
            <span className="text-xs text-[#9A7412] font-bold">
              Tổng: {formatVnd(kpis.simulatedRevenueVnd)}
            </span>
          </div>
          <div className="space-y-3">
            {charts.salesByBrand.map((item) => {
              const pct = Math.max(4, Math.round((item.revenueVnd / maxRev) * 100));
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-[#0B1730]">{item.label}</span>
                    <span className="text-slate-500">
                      {item.orderCount} đơn · <strong className="text-[#9A7412]">{formatBillionVnd(item.revenueVnd)}</strong>
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#0B1730] via-[#1D4ED8] to-[#D4AF37]"
                      style={{ width: `${item.revenueVnd > 0 ? pct : 3}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#0B1730]">Biểu đồ Hiệu suất {charts.employeePerformance.length} Nhân viên AI</h2>
            <span className="text-xs text-slate-500">Điểm KPI / 100</span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
            {charts.employeePerformance.map((emp) => (
              <div key={emp.id} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-[#0B1730] truncate">
                    {emp.name} <span className="text-[10px] text-slate-500">({emp.status})</span>
                  </span>
                  <span className="text-[#9A7412] font-bold">{emp.performanceScore}</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-[#D4AF37]"
                    style={{ width: `${emp.performanceScore}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Department Performance + Alerts + Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <h2 className="text-sm font-bold text-[#0B1730] mb-3">Hiệu suất Phòng ban</h2>
          <div className="space-y-2.5">
            {charts.departmentPerformance.map((d) => (
              <div key={d.id} className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-[#0B1730]">{d.name}</span>
                  <span className="font-bold text-emerald-600">{d.performanceScore}%</span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-500 mt-1">
                  <span>Tầng {d.floor} · {d.staffCount} nhân sự</span>
                  <span>{d.taskCount} nhiệm vụ</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <h2 className="text-sm font-bold text-[#0B1730] mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            Cảnh báo Hệ thống
          </h2>
          <div className="space-y-2.5">
            {alerts.map((a) => (
              <div
                key={a.id}
                className={`rounded-xl border p-3 text-xs ${
                  a.level === 'warning'
                    ? 'bg-amber-50 border-amber-200'
                    : a.level === 'success'
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex justify-between font-bold text-[#0B1730]">
                  <span>{a.title}</span>
                  <span className="text-[10px] text-slate-500">{a.source}</span>
                </div>
                <p className="text-slate-600 mt-1">{a.message}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <h2 className="text-sm font-bold text-[#0B1730] mb-3 flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#D4AF37]" />
            Báo cáo Hoạt động Mới nhất
          </h2>
          <div className="space-y-2.5">
            {recentReports.map((r) => (
              <div key={r.id} className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs">
                <div className="font-bold text-[#0B1730]">{r.title}</div>
                <div className="text-[11px] text-[#9A7412] font-medium mt-0.5">
                  {r.authorName} · {r.departmentName}
                </div>
                <p className="text-slate-600 mt-1.5 line-clamp-3">{r.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
