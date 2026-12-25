import React, { useState } from 'react';
import { Plus, Play, History, CheckCircle2, Loader2, Clock } from 'lucide-react';
import { api } from '../../api';
import { Employee, Task, TaskHistoryItem } from '../../types';

interface TasksViewProps {
  tasks: Task[];
  employees: Employee[];
  onRefresh: () => Promise<void>;
}

export const TasksView: React.FC<TasksViewProps> = ({ tasks, employees, onRefresh }) => {
  const [filter, setFilter] = useState<'all' | 'completed' | 'in_progress' | 'pending'>('all');
  const [title, setTitle] = useState('');
  const [assigneeId, setAssigneeId] = useState(employees[0]?.id || 'emp-anna');
  const [expandedHistory, setExpandedHistory] = useState<Record<string, TaskHistoryItem[]>>({});

  const filtered = filter === 'all' ? tasks : tasks.filter((t) => t.status === filter);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await api.createTask({ title: title.trim(), assigneeId, priority: 'high' });
    setTitle('');
    await onRefresh();
  };

  const handleExecute = async (taskId: string) => {
    await api.executeTask(taskId);
    await onRefresh();
    const hist = await api.getTaskHistory(taskId);
    setExpandedHistory((prev) => ({ ...prev, [taskId]: hist }));
  };

  const toggleHistory = async (taskId: string) => {
    if (expandedHistory[taskId]) {
      setExpandedHistory((prev) => {
        const copy = { ...prev };
        delete copy[taskId];
        return copy;
      });
    } else {
      const hist = await api.getTaskHistory(taskId);
      setExpandedHistory((prev) => ({ ...prev, [taskId]: hist }));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#0B1730]">Quản lý Nhiệm vụ & Lịch sử Xử lý</h1>
          <p className="text-xs text-slate-600">
            Theo dõi tiến độ thực tế, người giao, người thực hiện, kỹ năng sử dụng và kết quả lưu trong SQLite.
          </p>
        </div>
        <div className="flex gap-1.5">
          {(
            [
              ['all', 'Tất cả'],
              ['completed', 'Hoàn thành'],
              ['in_progress', 'Đang xử lý'],
              ['pending', 'Chờ thực hiện']
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                filter === k
                  ? 'bg-[#0B1730] text-[#F3D46B] border-[#D4AF37]'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-[#D4AF37]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col md:flex-row gap-3 shadow-sm"
      >
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nhập tên nhiệm vụ mới..."
          className="flex-1 rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2 text-xs text-[#0B1730] focus:outline-none focus:border-[#D4AF37]"
        />
        <select
          value={assigneeId}
          onChange={(e) => setAssigneeId(e.target.value)}
          className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
        >
          {employees.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name} – {e.role}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E8C55A] text-[#0B1730] px-4 py-2 text-xs font-extrabold shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Tạo nhiệm vụ
        </button>
      </form>

      <div className="space-y-3">
        {filtered.map((t) => (
          <div key={t.id} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-extrabold text-[#0B1730]">{t.title}</h3>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      t.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-700'
                        : t.status === 'in_progress'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {t.status === 'completed' ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : t.status === 'in_progress' ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                    {t.status} ({t.progress}%)
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Người giao: <strong className="text-[#0B1730]">{t.assignedBy}</strong> · Thực hiện:{' '}
                  <strong className="text-[#9A7412]">{t.assigneeName}</strong> ({t.departmentName}) · Kỹ năng:{' '}
                  <span className="text-sky-700 font-semibold">{t.skillUsed}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {t.status !== 'completed' && (
                  <button
                    onClick={() => handleExecute(t.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF37] hover:brightness-105 text-[#0B1730] px-3 py-1.5 text-xs font-extrabold"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Thực thi ngay
                  </button>
                )}
                <button
                  onClick={() => toggleHistory(t.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-[#0B1730] border border-slate-200 px-3 py-1.5 text-xs font-bold"
                >
                  <History className="h-3.5 w-3.5 text-[#D4AF37]" />
                  Lịch sử
                </button>
              </div>
            </div>

            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#0B1730] to-[#D4AF37] transition-all"
                style={{ width: `${t.progress}%` }}
              />
            </div>

            {t.resultSummary && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900">
                <strong className="text-emerald-700">Kết quả nghiệp vụ:</strong> {t.resultSummary}
              </div>
            )}

            {expandedHistory[t.id] && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1.5">
                {expandedHistory[t.id].map((h) => (
                  <div key={h.id} className="text-[11px] flex justify-between gap-2 text-slate-700 border-b border-slate-200 pb-1 last:border-0">
                    <span>
                      <strong className="text-[#9A7412]">{h.action}</strong> ({h.progress}%): {h.detail}
                    </span>
                    <span className="text-slate-400 shrink-0">{new Date(h.createdAt).toLocaleTimeString('vi-VN')}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
