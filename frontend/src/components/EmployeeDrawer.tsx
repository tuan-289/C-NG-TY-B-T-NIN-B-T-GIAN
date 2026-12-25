import React, { useEffect, useState } from 'react';
import { X, Send, Sparkles, Clock, CheckCircle2, Activity, MapPin } from 'lucide-react';
import { api } from '../api';
import { ChatMessage, Employee, Task, TaskHistoryItem } from '../types';

interface EmployeeDrawerProps {
  employee: Employee | null;
  onClose: () => void;
  onUpdated: () => void;
}

export const EmployeeDrawer: React.FC<EmployeeDrawerProps> = ({ employee, onClose, onUpdated }) => {
  const [detail, setDetail] = useState<(Employee & { tasks: Task[]; history: TaskHistoryItem[]; chat: ChatMessage[] }) | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [sending, setSending] = useState(false);

  const loadDetail = async (id: string) => {
    try {
      const data = await api.getEmployeeDetail(id);
      setDetail(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (employee) {
      loadDetail(employee.id);
    } else {
      setDetail(null);
    }
  }, [employee?.id, employee?.taskProgress, employee?.status]);

  if (!employee) return null;

  const active = detail || employee;

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || sending) return;
    setSending(true);
    try {
      await api.chatWithEmployee(employee.id, chatInput.trim());
      setChatInput('');
      await loadDetail(employee.id);
      onUpdated();
    } finally {
      setSending(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    await api.updateEmployeeStatus(employee.id, newStatus);
    await loadDetail(employee.id);
    onUpdated();
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white/95 backdrop-blur-xl border-l border-slate-200 shadow-2xl flex flex-col">
      {/* Header */}
      <div className="flex items-start justify-between p-4 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center gap-3">
          <div
            className="h-12 w-12 rounded-xl flex items-center justify-center text-lg font-extrabold text-[#0B1730] shadow-md border border-white"
            style={{ backgroundColor: active.avatarColor }}
          >
            {active.name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-extrabold text-[#0B1730]">{active.name}</h3>
              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#0B1730] text-[#F3D46B]">
                {active.code}
              </span>
            </div>
            <p className="text-xs text-[#9A7412] font-bold">{active.role}</p>
            <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
              <MapPin className="h-3 w-3 text-[#D4AF37]" />
              {active.roomName || 'Văn phòng AT AUTO'} · Tầng {active.floor || 1}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-500 hover:text-[#0B1730] hover:bg-slate-200 transition"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Status switcher */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#0B1730]">Trạng thái làm việc</span>
            <span className="text-xs text-[#9A7412] font-bold">KPI: {active.performanceScore}/100</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {(['Online', 'Working', 'Meeting', 'Idle'] as const).map((st) => (
              <button
                key={st}
                onClick={() => handleStatusChange(st)}
                className={`py-1.5 rounded-lg text-xs font-bold border transition ${
                  active.status === st
                    ? 'bg-[#0B1730] text-[#F3D46B] border-[#D4AF37]'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-[#D4AF37]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Current task & progress */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-[#0B1730] flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-[#D4AF37]" />
              Nhiệm vụ hiện tại
            </span>
            <span className="text-xs font-extrabold text-[#9A7412]">{active.taskProgress}%</span>
          </div>
          <p className="text-xs text-slate-700 mb-2 leading-relaxed">{active.currentTask}</p>
          <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#0B1730] to-[#D4AF37] transition-all duration-500"
              style={{ width: `${active.taskProgress}%` }}
            />
          </div>
        </div>

        {/* 2 Specialized Skills */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
          <h4 className="text-xs font-bold text-[#0B1730] flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
            Kỹ năng chuyên môn (2 Skills)
          </h4>
          {(active.skills || []).map((sk) => (
            <div key={sk.id} className="rounded-lg bg-white border border-slate-200 p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#0B1730]">{sk.skillName}</span>
                <span className="text-[11px] text-emerald-600 font-bold">{sk.proficiency}%</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">{sk.description}</p>
            </div>
          ))}
        </div>

        {/* Direct 1-on-1 Chat */}
        <div className="rounded-xl bg-white border border-[#D4AF37]/50 p-3 flex flex-col shadow-sm">
          <h4 className="text-xs font-bold text-[#0B1730] mb-2">
            Chat trực tiếp với {active.name}
          </h4>
          <div className="space-y-2 max-h-52 overflow-y-auto pr-1 mb-2">
            {(!detail?.chat || detail.chat.length === 0) && (
              <p className="text-xs text-slate-500 italic">
                Hãy nhắn tin để trao đổi nghiệp vụ trực tiếp với {active.name} dựa trên dữ liệu ANH TUẤN AUTO.
              </p>
            )}
            {detail?.chat?.map((m) => {
              const isUser = m.sender === 'Người dùng';
              return (
                <div
                  key={m.id}
                  className={`rounded-xl p-2.5 text-xs whitespace-pre-wrap ${
                    isUser
                      ? 'bg-[#0B1730] text-white ml-6'
                      : 'bg-slate-50 text-slate-800 mr-4 border border-slate-200'
                  }`}
                >
                  <div className={`text-[10px] font-bold mb-0.5 ${isUser ? 'text-[#F3D46B]' : 'text-[#9A7412]'}`}>
                    {m.sender}
                  </div>
                  {m.message}
                </div>
              );
            })}
          </div>
          <form onSubmit={handleSendChat} className="flex gap-2">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={`Nhắn cho ${active.name}...`}
              className="flex-1 rounded-lg bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730] focus:outline-none focus:border-[#D4AF37]"
            />
            <button
              type="submit"
              disabled={sending}
              className="rounded-lg bg-[#0B1730] hover:bg-[#132548] text-[#F3D46B] px-3 py-2 text-xs font-bold flex items-center gap-1 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>

        {/* Task History */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
          <h4 className="text-xs font-bold text-[#0B1730] flex items-center gap-1.5 mb-2">
            <Clock className="h-3.5 w-3.5 text-[#D4AF37]" />
            Lịch sử công việc gần đây
          </h4>
          <div className="space-y-2">
            {(detail?.history || []).slice(0, 6).map((h) => (
              <div key={h.id} className="flex items-start gap-2 text-[11px] border-l-2 border-[#D4AF37] pl-2.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[#0B1730]">
                    {h.action} ({h.progress}%)
                  </div>
                  <div className="text-slate-600">{h.detail}</div>
                </div>
              </div>
            ))}
            {(!detail?.history || detail.history.length === 0) && (
              <p className="text-xs text-slate-500">Chưa có lịch sử xử lý mới.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
