import React, { useEffect, useState } from 'react';
import { Send, Bot, Sparkles, CheckCircle2, Loader2, Clock } from 'lucide-react';
import { api } from '../../api';
import { ChatMessage, Task } from '../../types';

interface AiDispatchViewProps {
  tasks: Task[];
  onRefresh: () => Promise<void>;
}

const SAMPLE_PROMPTS = [
  'Anh Tuấn, hãy lập kế hoạch kinh doanh tháng này.',
  'Chí Hiếu, hãy điều phối vận hành toàn khối doanh nghiệp.',
  'Quang, hãy tổng hợp công việc của toàn bộ nhân viên.',
  'Anna, hãy lập báo cáo doanh số.',
  'David, hãy tư vấn khách hàng mua ô tô.',
  'Lisa, hãy lập báo cáo kế toán.',
  'Michael, hãy phân tích chi phí.',
  'Sophia, hãy kiểm tra hiệu suất nhân viên.',
  'Daniel, hãy phân tích dữ liệu kinh doanh.',
  'Emma, hãy xây dựng chiến dịch marketing.',
  'Ryan, hãy kiểm tra kho xe.',
  'Alex, hãy lập lịch bảo dưỡng.',
  'Kevin, hãy tổng hợp phản hồi khách hàng.',
  'Linh, hãy điều phối đón tiếp khách hàng showroom.',
  'Minh, hãy kiểm tra hạ tầng và nhật ký hệ thống.',
  'Trang, hãy kiểm tra mã VIN và phân bổ kho bãi.'
];

export const AiDispatchView: React.FC<AiDispatchViewProps> = ({ tasks, onRefresh }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [prompt, setPrompt] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadChat = async () => {
    const rows = await api.getCentralChat();
    setMessages(rows);
  };

  useEffect(() => {
    loadChat();
  }, []);

  useEffect(() => {
    const hasActive = tasks.some((t) => t.status === 'pending' || t.status === 'in_progress');
    if (!hasActive) return;
    const timer = setInterval(() => {
      loadChat();
      onRefresh();
    }, 900);
    return () => clearInterval(timer);
  }, [tasks]);

  const handleDispatch = async (text?: string) => {
    const finalPrompt = (text ?? prompt).trim();
    if (!finalPrompt || submitting) return;
    setSubmitting(true);
    try {
      await api.dispatchAiCommand(finalPrompt);
      if (!text) setPrompt('');
      await loadChat();
      await onRefresh();
    } finally {
      setSubmitting(false);
    }
  };

  const recentTasks = tasks.slice(0, 6);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 h-[calc(100vh-7rem)]">
      <div className="lg:col-span-2 flex flex-col rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm min-h-0">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#0B1730] border border-[#D4AF37] flex items-center justify-center">
              <Bot className="h-5 w-5 text-[#F3D46B]" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#0B1730]">
                Trung tâm Giao việc AI – Giám đốc Anh Tuấn
              </h2>
              <p className="text-xs text-slate-600">
                Nhập yêu cầu tiếng Việt → Anh Tuấn phân tích → Tự động chia việc → Thực thi 2 kỹ năng trên Database → Báo cáo kết quả
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F9FBFD]">
          {messages.map((m) => {
            const isUser = m.sender === 'Người điều hành';
            return (
              <div
                key={m.id}
                className={`rounded-2xl p-3.5 text-sm whitespace-pre-wrap leading-relaxed shadow-sm ${
                  isUser
                    ? 'ml-12 bg-[#0B1730] text-white'
                    : 'mr-8 bg-white border border-slate-200 text-[#0B1730]'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-xs font-bold ${isUser ? 'text-[#F3D46B]' : 'text-[#9A7412]'}`}>
                    {m.sender}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {new Date(m.createdAt).toLocaleTimeString('vi-VN')}
                  </span>
                </div>
                {m.message}
              </div>
            );
          })}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleDispatch();
          }}
          className="p-3.5 border-t border-slate-200 bg-white flex gap-2"
        >
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Nhập lệnh tiếng Việt (VD: Anna, hãy lập báo cáo doanh số và Ryan kiểm tra kho xe)..."
            className="flex-1 rounded-xl bg-slate-50 border border-slate-300 px-4 py-2.5 text-sm text-[#0B1730] focus:outline-none focus:border-[#D4AF37]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E8C55A] hover:brightness-105 text-[#0B1730] px-5 py-2.5 text-sm font-extrabold flex items-center gap-2 transition disabled:opacity-50 shadow-sm"
          >
            <Send className="h-4 w-4" />
            Giao việc
          </button>
        </form>
      </div>

      <div className="flex flex-col gap-4 min-h-0 overflow-y-auto">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#9A7412] flex items-center gap-1.5 mb-2.5">
            <Sparkles className="h-4 w-4" />
            Lệnh mẫu cho Nhân viên AI ANH TUẤN AUTO
          </h3>
          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
            {SAMPLE_PROMPTS.map((sp) => (
              <button
                key={sp}
                onClick={() => handleDispatch(sp)}
                disabled={submitting}
                className="w-full text-left rounded-lg bg-slate-50 hover:bg-[#0B1730] hover:text-white border border-slate-200 hover:border-[#D4AF37] px-3 py-2 text-xs text-[#0B1730] font-medium transition"
              >
                {sp}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 flex-1 shadow-sm">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B1730] mb-3">
            Tiến độ Nhiệm vụ Trực tiếp
          </h3>
          <div className="space-y-2.5">
            {recentTasks.map((t) => (
              <div key={t.id} className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#0B1730] truncate">{t.assigneeName}</span>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      t.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-700'
                        : t.status === 'in_progress'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {t.status === 'completed' ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : t.status === 'in_progress' ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                    {t.progress}%
                  </span>
                </div>
                <p className="text-slate-700 mt-1 line-clamp-2">{t.title}</p>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#0B1730] to-[#D4AF37] transition-all duration-300"
                    style={{ width: `${t.progress}%` }}
                  />
                </div>
                {t.resultSummary && (
                  <p className="mt-2 text-[11px] text-emerald-700 border-t border-slate-200 pt-1.5">
                    {t.resultSummary}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
