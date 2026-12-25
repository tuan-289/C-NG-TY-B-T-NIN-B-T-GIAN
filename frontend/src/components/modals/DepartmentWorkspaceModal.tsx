import React, { useEffect, useState } from 'react';
import {
  X,
  Users,
  ClipboardList,
  Calendar,
  Bot,
  Activity,
  Plus,
  CheckCircle2,
  Download,
  Server,
  Mic,
  Sparkles,
  FileText,
  TrendingUp,
  CarFront,
  Building2
} from 'lucide-react';
import { api, formatVnd, formatBillionVnd } from '../../api';
import {
  Car,
  Customer,
  Employee,
  FinanceSummary,
  MarketingCampaign,
  Order,
  Room,
  RoomWorkspaceData
} from '../../types';

interface DepartmentWorkspaceModalProps {
  room: Room | null;
  employees: Employee[];
  cars: Car[];
  customers: Customer[];
  orders: Order[];
  campaigns: MarketingCampaign[];
  onClose: () => void;
  onRefresh: () => void;
  onOpenMeeting: () => void;
  onOpenGarage: () => void;
  onOpenVoice: () => void;
  onSelectEmployee: (emp: Employee) => void;
}

type WsTab = 'overview' | 'specialized' | 'staff' | 'tasks' | 'notes' | 'ai' | 'logs';

export const DepartmentWorkspaceModal: React.FC<DepartmentWorkspaceModalProps> = ({
  room,
  employees,
  cars,
  customers,
  orders,
  campaigns,
  onClose,
  onRefresh,
  onOpenMeeting,
  onOpenGarage,
  onOpenVoice,
  onSelectEmployee
}) => {
  const [ws, setWs] = useState<RoomWorkspaceData | null>(null);
  const [finSummary, setFinSummary] = useState<FinanceSummary | null>(null);
  const [tab, setTab] = useState<WsTab>('overview');
  const [loading, setLoading] = useState(false);

  // Task creation state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');

  // Note/Schedule/Approval/Social/Ticket state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteType, setNoteType] = useState<'schedule' | 'note' | 'approval' | 'social' | 'ticket' | 'asset'>('note');

  // Quick Order / Finance / AI Chat state
  const [orderCarId, setOrderCarId] = useState('');
  const [orderCustomerId, setOrderCustomerId] = useState('');
  const [txType, setTxType] = useState<'income' | 'expense' | 'deposit' | 'payroll'>('income');
  const [txCategory, setTxCategory] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [aiInput, setAiInput] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [healthStatus, setHealthStatus] = useState<string>('');
  const [feedback, setFeedback] = useState<string>('');

  const loadWorkspace = async () => {
    if (!room) return;
    setLoading(true);
    try {
      const [data, fs] = await Promise.all([
        api.getRoomWorkspace(room.id),
        api.getFinanceSummary()
      ]);
      setWs(data);
      setFinSummary(fs);
      setTaskAssignee(data.employees[0]?.id || employees[0]?.id || '');
      if (!orderCarId && cars[0]) setOrderCarId(cars[0].id);
      if (!orderCustomerId && customers[0]) setOrderCustomerId(customers[0].id);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (room) {
      setTab('overview');
      setFeedback('');
      setAiReply('');
      loadWorkspace();
    }
  }, [room?.id]);

  if (!room) return null;

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const deptCode = ws?.room.departmentCode || '';
  const rType = room.roomType;

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || !taskAssignee) return;
    await api.createTask({
      title: taskTitle.trim(),
      description: `Giao từ không gian ${room.name}`,
      assigneeId: taskAssignee,
      priority: 'high'
    });
    setTaskTitle('');
    notify('Đã tạo nhiệm vụ và lưu vào cơ sở dữ liệu.');
    await loadWorkspace();
    onRefresh();
  };

  const handleExecuteTask = async (taskId: string) => {
    await api.executeTask(taskId);
    notify('AI đã hoàn tất thực thi nhiệm vụ.');
    await loadWorkspace();
    onRefresh();
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    await api.createDepartmentNote({
      roomId: room.id,
      departmentId: room.departmentId,
      authorName: ws?.employees[0]?.name || 'Quản trị viên',
      noteType,
      title: noteTitle.trim(),
      content: noteContent.trim(),
      status: noteType === 'approval' ? 'pending' : noteType === 'ticket' ? 'open' : 'active'
    });
    setNoteTitle('');
    setNoteContent('');
    notify('Đã lưu ghi chú / lịch làm việc.');
    await loadWorkspace();
  };

  const handleApproveNote = async (id: string, status: string) => {
    await api.updateDepartmentNote(id, { status });
    notify(`Đã cập nhật trạng thái: ${status}`);
    await loadWorkspace();
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderCarId || !orderCustomerId) return;
    await api.createOrder({
      carId: orderCarId,
      customerId: orderCustomerId,
      salesEmployeeId: ws?.employees[0]?.id || 'emp-anna',
      status: 'Đã báo giá'
    });
    notify('Đã tạo báo giá / hồ sơ bán xe mới.');
    onRefresh();
    await loadWorkspace();
  };

  const handleOrderStatus = async (orderId: string, status: string) => {
    await api.updateOrderStatus(orderId, status);
    notify(`Cập nhật đơn hàng -> ${status} (đã đồng bộ kho & doanh thu).`);
    onRefresh();
    await loadWorkspace();
  };

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txCategory.trim() || !txAmount) return;
    await api.createFinanceTransaction({
      txType,
      category: txCategory.trim(),
      departmentId: room.departmentId,
      amountVnd: Number(txAmount),
      description: `Ghi nhận từ ${room.name}`
    });
    setTxCategory('');
    setTxAmount('');
    notify('Đã ghi nhận giao dịch tài chính.');
    await loadWorkspace();
    onRefresh();
  };

  const exportFinanceCsv = () => {
    const rows = ws?.finance || [];
    const header = 'MaGD,Loai,DanhMuc,SoTienVND,MoTa,NgayTao\n';
    const body = rows
      .map((r) => `${r.txCode},${r.txType},"${r.category}",${r.amountVnd},"${r.description}",${r.createdAt}`)
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `anh-tuan-auto-tai-chinh.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Đã xuất file Excel CSV.');
  };

  const handleAskRoomAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;
    const emp = ws?.employees[0] || employees[0];
    if (!emp) return;
    const res = await api.chatWithEmployee(emp.id, aiInput.trim());
    setAiReply(res.reply);
    setAiInput('');
  };

  const checkApiHealth = async () => {
    const start = performance.now();
    const res = await fetch('/api/health');
    const data = await res.json();
    const ms = Math.round(performance.now() - start);
    setHealthStatus(`${data.ok ? 'ONLINE' : 'OFFLINE'} · Phản hồi ${ms}ms · ${data.brand}`);
  };

  const specializedLabel = (() => {
    if (rType === 'executive') return 'Điều hành CEO';
    if (deptCode === 'SALES') return rType === 'consulting' ? 'Lịch hẹn & Tư vấn' : 'Báo giá & Đơn bán xe';
    if (deptCode === 'MKT') return 'Chiến dịch & Social AI';
    if (deptCode === 'FIN') return 'Thu chi & Tài chính';
    if (deptCode === 'CS') return 'Hỗ trợ & Bảo dưỡng';
    if (deptCode === 'HR') return 'Chấm công & Ca trực';
    if (deptCode === 'OPS') return rType === 'logistics' ? 'Điều phối Giao xe' : 'Kho xe & VIN';
    if (deptCode === 'DATA') return 'Hạ tầng IT & API';
    return 'Nghiệp vụ phòng';
  })();

  const tabs: Array<{ id: WsTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Tổng quan', icon: Building2 },
    { id: 'specialized', label: specializedLabel, icon: TrendingUp },
    { id: 'staff', label: `Nhân sự (${ws?.employees.length || 0})`, icon: Users },
    { id: 'tasks', label: `Nhiệm vụ (${ws?.tasks.length || 0})`, icon: ClipboardList },
    { id: 'notes', label: 'Lịch & Ghi chú', icon: Calendar },
    { id: 'ai', label: 'Trợ lý AI & Voice', icon: Bot },
    { id: 'logs', label: 'Lịch sử', icon: Activity }
  ];

  const completedTasks = ws?.tasks.filter((t) => t.status === 'completed').length || 0;
  const pendingTasks = (ws?.tasks.length || 0) - completedTasks;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070B14]/70 backdrop-blur-sm p-3 sm:p-6">
      <div className="flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-[#D4AF37]/50 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#071022] via-[#0B1F3A] to-[#0F3D3E] px-5 py-4 text-white">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#22D3EE]">
              <span>Phòng #{room.roomNumber} · Tầng {room.floor}</span>
              {ws?.room.departmentName && <span>· {ws.room.departmentName}</span>}
            </div>
            <h2 className="mt-0.5 text-lg font-extrabold text-[#FDE68A]">{room.name}</h2>
          </div>
          <div className="flex items-center gap-2">
            {rType === 'executive' && (
              <button
                onClick={() => { onClose(); onOpenMeeting(); }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#D4AF37] px-3 py-1.5 text-xs font-bold text-[#0B1730] hover:brightness-110"
              >
                <Users className="h-3.5 w-3.5" /> Họp toàn công ty
              </button>
            )}
            <button
              onClick={onOpenVoice}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/60 bg-[#22D3EE]/15 px-3 py-1.5 text-xs font-bold text-[#22D3EE] hover:bg-[#22D3EE]/25"
            >
              <Mic className="h-3.5 w-3.5" /> Voice AI
            </button>
            <button onClick={onClose} className="rounded-xl bg-white/10 p-2 text-white hover:bg-white/20">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50 px-4 py-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  tab === t.id
                    ? 'bg-[#0B1730] text-[#FDE68A] shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
          {feedback && (
            <span className="ml-auto shrink-0 rounded-lg bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
              {feedback}
            </span>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="py-12 text-center text-sm font-semibold text-slate-500">Đang tải dữ liệu phòng ban từ SQLite...</div>
          ) : tab === 'overview' ? (
            <div className="space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="text-[11px] font-bold text-slate-500">Nhân sự liên quan</div>
                  <div className="mt-1 text-2xl font-extrabold text-[#0B1730]">{ws?.employees.length || 0}</div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="text-[11px] font-bold text-slate-500">Nhiệm vụ đang xử lý</div>
                  <div className="mt-1 text-2xl font-extrabold text-amber-600">{pendingTasks}</div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="text-[11px] font-bold text-slate-500">Hoàn thành</div>
                  <div className="mt-1 text-2xl font-extrabold text-emerald-600">{completedTasks}</div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="text-[11px] font-bold text-slate-500">Hiệu suất KPI khối</div>
                  <div className="mt-1 text-2xl font-extrabold text-[#0284C7]">{ws?.room.deptPerformance || 95}%</div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <h3 className="text-sm font-extrabold text-[#0B1730]">Mô tả chức năng & Quy trình</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{room.description}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={() => setTab('specialized')}
                    className="rounded-xl bg-[#0B1730] px-3.5 py-2 text-xs font-bold text-[#FDE68A]"
                  >
                    Mở công cụ {specializedLabel}
                  </button>
                  <button
                    onClick={() => { onClose(); onOpenMeeting(); }}
                    className="rounded-xl border border-[#D4AF37] bg-[#FFFBEB] px-3.5 py-2 text-xs font-bold text-[#9A7412]"
                  >
                    Phòng họp thông minh ({ws?.meetingsCount || 0})
                  </button>
                  <button
                    onClick={() => { onClose(); onOpenGarage(); }}
                    className="rounded-xl border border-cyan-500/40 bg-cyan-50 px-3.5 py-2 text-xs font-bold text-cyan-800"
                  >
                    Trung tâm Gara ({ws?.garageCount || 0} phiếu)
                  </button>
                </div>
              </div>
            </div>
          ) : tab === 'specialized' ? (
            <div className="space-y-5">
              {/* EXECUTIVE / CEO */}
              {rType === 'executive' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    <div className="rounded-2xl bg-[#0B1730] p-4 text-white">
                      <div className="text-[11px] text-sky-300 font-bold">Doanh thu & Đặt cọc thực tế</div>
                      <div className="mt-1 text-xl font-extrabold text-[#FDE68A]">
                        {formatBillionVnd((finSummary?.income || 0) + (finSummary?.deposit || 0))}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-[#0F3D3E] p-4 text-white">
                      <div className="text-[11px] text-teal-200 font-bold">Lợi nhuận ròng sổ sách</div>
                      <div className="mt-1 text-xl font-extrabold text-emerald-300">
                        {formatBillionVnd(finSummary?.netProfit || 0)}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-slate-100 p-4 border border-slate-200">
                      <div className="text-[11px] text-slate-500 font-bold">Tổng số xe trong kho</div>
                      <div className="mt-1 text-xl font-extrabold text-[#0B1730]">
                        {cars.reduce((s, c) => s + (c.quantity || 0), 0)} chiếc ({cars.length} dòng xe)
                      </div>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 p-4">
                    <h3 className="text-sm font-extrabold text-[#0B1730] mb-3">Đề xuất chờ Giám đốc phê duyệt</h3>
                    <div className="space-y-2">
                      {(ws?.notes || []).filter((n) => n.noteType === 'approval').map((ap) => (
                        <div key={ap.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                          <div>
                            <div className="text-xs font-bold text-[#0B1730]">{ap.title}</div>
                            <div className="text-[11px] text-slate-600">{ap.content}</div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {ap.status === 'pending' ? (
                              <>
                                <button onClick={() => handleApproveNote(ap.id, 'approved')} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">Phê duyệt</button>
                                <button onClick={() => handleApproveNote(ap.id, 'rejected')} className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white">Từ chối</button>
                              </>
                            ) : (
                              <span className="rounded-lg bg-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700">{ap.status}</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* SALES */}
              {deptCode === 'SALES' && (
                <div className="space-y-4">
                  <form onSubmit={handleCreateOrder} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                    <div>
                      <label className="text-[11px] font-bold text-slate-600">Chọn khách hàng</label>
                      <select value={orderCustomerId} onChange={(e) => setOrderCustomerId(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs">
                        {customers.map((c) => <option key={c.id} value={c.id}>{c.fullName} ({c.phone})</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-600">Chọn mẫu xe</label>
                      <select value={orderCarId} onChange={(e) => setOrderCarId(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs">
                        {cars.map((c) => <option key={c.id} value={c.id}>{c.brand} {c.model} – {formatBillionVnd(c.priceVnd)}</option>)}
                      </select>
                    </div>
                    <button type="submit" className="rounded-xl bg-[#0B1730] px-4 py-2 text-xs font-bold text-[#FDE68A] hover:brightness-110">
                      + Tạo báo giá / Hồ sơ bán xe
                    </button>
                  </form>
                  <div className="overflow-x-auto rounded-2xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-[11px] uppercase text-slate-600">
                        <tr>
                          <th className="px-3 py-2">Mã đơn</th>
                          <th className="px-3 py-2">Khách hàng</th>
                          <th className="px-3 py-2">Xe</th>
                          <th className="px-3 py-2">Giá trị</th>
                          <th className="px-3 py-2">Trạng thái (Đồng bộ kho & thu)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {orders.map((o) => (
                          <tr key={o.id}>
                            <td className="px-3 py-2 font-bold text-[#0B1730]">{o.orderCode}</td>
                            <td className="px-3 py-2">{o.customerName}</td>
                            <td className="px-3 py-2">{o.carName}</td>
                            <td className="px-3 py-2 font-bold text-[#9A7412]">{formatBillionVnd(o.totalVnd)}</td>
                            <td className="px-3 py-2">
                              <select
                                value={o.status}
                                onChange={(e) => handleOrderStatus(o.id, e.target.value)}
                                className="rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-semibold"
                              >
                                {['Đã báo giá', 'Chờ ký hợp đồng', 'Đã đặt cọc', 'Hoàn tất giao xe'].map((s) => (
                                  <option key={s} value={s}>{s}</option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {(ws?.bookings?.length || 0) > 0 && (
                    <div className="rounded-2xl border border-slate-200 p-4">
                      <h4 className="text-xs font-extrabold uppercase text-[#0B1730] mb-2">Lịch hẹn lái thử & Tư vấn từ Showroom</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {ws?.bookings.map((b) => (
                          <div key={b.id} className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-xs">
                            <div className="font-bold text-[#0B1730]">{b.customerName} · {b.phone}</div>
                            <div className="text-[11px] text-slate-600">{b.carName} · {b.bookingType} · {b.preferredDate}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* FINANCE / ACCOUNTING */}
              {deptCode === 'FIN' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1">
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                        <div className="text-[10px] font-bold text-emerald-700">Thu bán xe / DV</div>
                        <div className="text-sm font-extrabold text-emerald-800">{formatBillionVnd(finSummary?.income)}</div>
                      </div>
                      <div className="rounded-xl bg-sky-50 border border-sky-200 p-3">
                        <div className="text-[10px] font-bold text-sky-700">Tiền đặt cọc</div>
                        <div className="text-sm font-extrabold text-sky-800">{formatBillionVnd(finSummary?.deposit)}</div>
                      </div>
                      <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
                        <div className="text-[10px] font-bold text-amber-700">Chi phí & Lương</div>
                        <div className="text-sm font-extrabold text-amber-800">{formatBillionVnd((finSummary?.expense || 0) + (finSummary?.payroll || 0))}</div>
                      </div>
                      <div className="rounded-xl bg-[#0B1730] p-3 text-white">
                        <div className="text-[10px] font-bold text-sky-300">Lợi nhuận ròng</div>
                        <div className="text-sm font-extrabold text-[#FDE68A]">{formatBillionVnd(finSummary?.netProfit)}</div>
                      </div>
                    </div>
                    <button onClick={exportFinanceCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37] bg-[#FFFBEB] px-3 py-2 text-xs font-bold text-[#9A7412]">
                      <Download className="h-3.5 w-3.5" /> Xuất Excel CSV
                    </button>
                  </div>

                  <form onSubmit={handleAddTransaction} className="rounded-2xl border border-slate-200 bg-slate-50 p-3 grid grid-cols-1 md:grid-cols-4 gap-2">
                    <select value={txType} onChange={(e) => setTxType(e.target.value as 'income')} className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs">
                      <option value="income">Khoản thu</option>
                      <option value="deposit">Tiền đặt cọc</option>
                      <option value="expense">Chi phí</option>
                      <option value="payroll">Lương thưởng</option>
                    </select>
                    <input value={txCategory} onChange={(e) => setTxCategory(e.target.value)} placeholder="Danh mục thu/chi..." className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
                    <input value={txAmount} onChange={(e) => setTxAmount(e.target.value)} type="number" placeholder="Số tiền (VNĐ)" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
                    <button type="submit" className="rounded-xl bg-[#0B1730] px-3 py-2 text-xs font-bold text-[#FDE68A]">+ Ghi sổ giao dịch</button>
                  </form>

                  <div className="overflow-x-auto rounded-2xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-[11px] uppercase text-slate-600">
                        <tr>
                          <th className="px-3 py-2">Mã GD</th>
                          <th className="px-3 py-2">Loại</th>
                          <th className="px-3 py-2">Danh mục</th>
                          <th className="px-3 py-2">Số tiền</th>
                          <th className="px-3 py-2">Diễn giải</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(ws?.finance || []).map((tx) => (
                          <tr key={tx.id}>
                            <td className="px-3 py-2 font-bold">{tx.txCode}</td>
                            <td className="px-3 py-2">
                              <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                                tx.txType === 'income' ? 'bg-emerald-100 text-emerald-700' :
                                tx.txType === 'deposit' ? 'bg-sky-100 text-sky-700' : 'bg-rose-100 text-rose-700'
                              }`}>{tx.txType}</span>
                            </td>
                            <td className="px-3 py-2">{tx.category}</td>
                            <td className="px-3 py-2 font-bold">{formatVnd(tx.amountVnd)}</td>
                            <td className="px-3 py-2 text-slate-600">{tx.description}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* MARKETING */}
              {deptCode === 'MKT' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {campaigns.map((c) => (
                      <div key={c.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                        <div className="text-xs font-extrabold text-[#0B1730]">{c.name}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{c.channel} · {c.targetModel}</div>
                        <div className="mt-2 flex justify-between text-[11px] font-bold">
                          <span className="text-[#0284C7]">{c.leadsGenerated} leads</span>
                          <span className="text-emerald-600">{c.conversions} chuyển đổi</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-2xl border border-pink-200 bg-pink-50 p-4 text-xs text-pink-900">
                    <div className="font-extrabold flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-pink-600" /> Gợi ý tạo bài đăng & Slogan quảng cáo
                    </div>
                    <p className="mt-1">Chuyển sang tab <strong>"Lịch & Ghi chú"</strong> (loại: <code>social</code>) để lên lịch bài đăng mạng xã hội thật, hoặc dùng tab <strong>"Trợ lý AI & Voice"</strong> để Emma tạo nội dung quảng cáo.</p>
                  </div>
                </div>
              )}

              {/* IT / DATA */}
              {deptCode === 'DATA' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-2xl bg-[#0B1730] p-4 text-white">
                    <div>
                      <div className="text-xs font-bold text-[#22D3EE] flex items-center gap-1.5"><Server className="h-4 w-4" /> Trạng thái Máy chủ & API Enterprise</div>
                      <div className="mt-1 text-sm font-extrabold">{healthStatus || 'Chưa kiểm tra — nhấn nút bên cạnh'}</div>
                    </div>
                    <button onClick={checkApiHealth} className="rounded-xl bg-[#22D3EE] px-3.5 py-2 text-xs font-bold text-[#071022]">
                      Kiểm tra API Live
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(ws?.notes || []).filter((n) => n.noteType === 'asset').map((a) => (
                      <div key={a.id} className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                        <div className="text-xs font-extrabold text-emerald-900">{a.title}</div>
                        <div className="text-[11px] text-emerald-700 mt-1">{a.content}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* OTHER ROOMS (CS, HR, OPS, TECH) */}
              {rType !== 'executive' && !['SALES', 'FIN', 'MKT', 'DATA'].includes(deptCode) && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-xs text-slate-700 space-y-2">
                  <div className="text-sm font-extrabold text-[#0B1730] flex items-center gap-2">
                    <CarFront className="h-4 w-4 text-[#D4AF37]" /> Công cụ chuyên môn {room.name}
                  </div>
                  <p>Phòng ban này đang đồng bộ dữ liệu thật trực tiếp với kho xe, khách hàng và lịch bảo dưỡng Gara.</p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button onClick={() => setTab('notes')} className="rounded-xl bg-[#0B1730] px-3 py-1.5 font-bold text-[#FDE68A]">Quản lý lịch / ticket / ghi chú</button>
                    {deptCode === 'TECH' && (
                      <button onClick={() => { onClose(); onOpenGarage(); }} className="rounded-xl bg-cyan-600 px-3 py-1.5 font-bold text-white">Mở Tòa nhà Gara Service Center</button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : tab === 'staff' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {(ws?.employees || []).map((emp) => (
                <div key={emp.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#0B1730]">{emp.name} ({emp.code})</span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{emp.status}</span>
                  </div>
                  <div className="text-[11px] font-semibold text-[#9A7412]">{emp.role}</div>
                  <div className="text-[11px] text-slate-600 line-clamp-2">{emp.currentTask}</div>
                  <button
                    onClick={() => { onClose(); onSelectEmployee(emp); }}
                    className="mt-auto self-start rounded-lg bg-[#0B1730] px-3 py-1 text-[11px] font-bold text-[#FDE68A]"
                  >
                    Hồ sơ & Chat AI
                  </button>
                </div>
              ))}
            </div>
          ) : tab === 'tasks' ? (
            <div className="space-y-4">
              <form onSubmit={handleCreateTask} className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <input
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Nhập nhiệm vụ mới cho phòng ban..."
                  className="flex-1 min-w-[200px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <select value={taskAssignee} onChange={(e) => setTaskAssignee(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs">
                  {employees.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.role})</option>)}
                </select>
                <button type="submit" className="inline-flex items-center gap-1 rounded-xl bg-[#0B1730] px-4 py-2 text-xs font-bold text-[#FDE68A]">
                  <Plus className="h-3.5 w-3.5" /> Giao việc
                </button>
              </form>
              <div className="space-y-2">
                {(ws?.tasks || []).map((tk) => (
                  <div key={tk.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
                    <div>
                      <div className="text-xs font-bold text-[#0B1730]">{tk.title}</div>
                      <div className="text-[11px] text-slate-500">Phụ trách: {tk.assigneeName} · Tiến độ {tk.progress}%</div>
                    </div>
                    {tk.status === 'completed' ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Hoàn thành
                      </span>
                    ) : (
                      <button
                        onClick={() => handleExecuteTask(tk.id)}
                        className="rounded-lg bg-[#D4AF37] px-3 py-1 text-[11px] font-bold text-[#0B1730]"
                      >
                        Thực thi AI
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'notes' ? (
            <div className="space-y-4">
              <form onSubmit={handleAddNote} className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select value={noteType} onChange={(e) => setNoteType(e.target.value as 'note')} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs">
                    <option value="note">Ghi chú công việc</option>
                    <option value="schedule">Lịch làm việc / Ca trực</option>
                    <option value="approval">Đề xuất phê duyệt</option>
                    <option value="social">Bài đăng mạng xã hội</option>
                    <option value="ticket">Yêu cầu hỗ trợ CSKH</option>
                    <option value="asset">Thiết bị / Tài sản IT</option>
                  </select>
                  <input value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="Tiêu đề..." className="sm:col-span-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
                </div>
                <textarea value={noteContent} onChange={(e) => setNoteContent(e.target.value)} rows={2} placeholder="Nội dung chi tiết..." className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
                <button type="submit" className="rounded-xl bg-[#0B1730] px-4 py-2 text-xs font-bold text-[#FDE68A]">+ Lưu mục mới</button>
              </form>
              <div className="space-y-2">
                {(ws?.notes || []).map((n) => (
                  <div key={n.id} className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 p-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-700">{n.noteType}</span>
                        <span className="text-xs font-bold text-[#0B1730]">{n.title}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600">{n.content}</p>
                      <div className="mt-1 text-[10px] text-slate-400">{n.authorName} · {n.status}</div>
                    </div>
                    <button onClick={async () => { await api.deleteDepartmentNote(n.id); await loadWorkspace(); }} className="text-[11px] font-bold text-rose-500 hover:underline">Xóa</button>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'ai' ? (
            <div className="space-y-4">
              <form onSubmit={handleAskRoomAi} className="flex gap-2">
                <input
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder={`Hỏi trợ lý AI phụ trách ${room.name}...`}
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs"
                />
                <button type="submit" className="rounded-xl bg-[#0B1730] px-4 py-2 text-xs font-bold text-[#FDE68A]">Gửi AI</button>
                <button type="button" onClick={onOpenVoice} className="inline-flex items-center gap-1 rounded-xl bg-cyan-600 px-3 py-2 text-xs font-bold text-white">
                  <Mic className="h-3.5 w-3.5" /> Nói
                </button>
              </form>
              {aiReply && (
                <div className="whitespace-pre-line rounded-2xl border border-[#D4AF37]/50 bg-[#FFFBEB] p-4 text-xs text-[#0B1730]">
                  {aiReply}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {(ws?.logs || []).map((lg) => (
                <div key={lg.id} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                  <FileText className="h-3.5 w-3.5 text-[#D4AF37] shrink-0" />
                  <span className="font-bold text-[#0B1730]">{lg.actor}</span>
                  <span className="text-slate-600">{lg.action}: {lg.detail}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
