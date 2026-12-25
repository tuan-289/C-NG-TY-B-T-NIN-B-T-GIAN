import React, { useEffect, useState } from 'react';
import {
  X,
  Users,
  Calendar,
  Mic,
  MicOff,
  Sparkles,
  CheckCircle2,
  XCircle,
  Plus,
  Monitor,
  ClipboardList
} from 'lucide-react';
import { api } from '../../api';
import { Department, Employee, Meeting } from '../../types';

interface MeetingRoomModalProps {
  open: boolean;
  employees: Employee[];
  departments: Department[];
  onClose: () => void;
  onRefresh: () => void;
}

export const MeetingRoomModal: React.FC<MeetingRoomModalProps> = ({
  open,
  employees,
  departments,
  onClose,
  onRefresh
}) => {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  // Create form
  const [title, setTitle] = useState('');
  const [meetingType, setMeetingType] = useState<'company' | 'department' | 'quick'>('company');
  const [deptId, setDeptId] = useState('dept-sales');
  const [scheduledAt, setScheduledAt] = useState('2026-12-23 09:00');
  const [agenda, setAgenda] = useState('');

  // Editable meeting fields
  const [notesDraft, setNotesDraft] = useState('');
  const [minutesDraft, setMinutesDraft] = useState('');
  const [actionTitle, setActionTitle] = useState('');
  const [actionAssignee, setActionAssignee] = useState('');
  const [listening, setListening] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const load = async (keepId?: string) => {
    const data = await api.getMeetings();
    setMeetings(data);
    const id = keepId || selectedId || data[0]?.id || null;
    setSelectedId(id);
    const cur = data.find((m) => m.id === id);
    if (cur) {
      setNotesDraft(cur.notes || '');
      setMinutesDraft(cur.minutes || '');
    }
    if (!actionAssignee && employees[0]) setActionAssignee(employees[0].id);
  };

  useEffect(() => {
    if (open) load();
  }, [open]);

  if (!open) return null;

  const current = meetings.find((m) => m.id === selectedId) || null;
  const flash = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const created = await api.createMeeting({
      title: title.trim(),
      meetingType,
      departmentId: meetingType === 'company' ? 'dept-exec' : deptId,
      scheduledAt,
      agenda
    });
    setTitle('');
    setAgenda('');
    setShowCreate(false);
    flash('Đã tạo cuộc họp & gửi thông báo tới thành viên.');
    await load(created.id);
    onRefresh();
  };

  const handleSaveNotes = async () => {
    if (!current) return;
    await api.updateMeeting(current.id, { notes: notesDraft, minutes: minutesDraft });
    flash('Đã lưu ghi chú & biên bản họp vào SQLite.');
    await load(current.id);
  };

  const handleAttendance = async (empId: string, state: 'present' | 'absent') => {
    if (!current) return;
    await api.updateAttendance(current.id, empId, state);
    await load(current.id);
  };

  const handleAddAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!current || !actionTitle.trim() || !actionAssignee) return;
    await api.createMeetingActionItem(current.id, actionTitle.trim(), actionAssignee);
    setActionTitle('');
    flash('Đã chuyển đầu việc thành Nhiệm vụ thật trong hệ thống!');
    await load(current.id);
    onRefresh();
  };

  const handleAiSummarize = async () => {
    if (!current) return;
    await api.updateMeeting(current.id, { notes: notesDraft, minutes: minutesDraft });
    await api.summarizeMeeting(current.id);
    flash('Đã tạo tóm tắt cuộc họp.');
    await load(current.id);
  };

  const toggleVoiceDictation = () => {
    const SpeechRec = (window as unknown as Record<string, new () => { lang: string; onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: () => void; start: () => void }>).SpeechRecognition ||
      (window as unknown as Record<string, new () => { lang: string; onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: () => void; start: () => void }>).webkitSpeechRecognition;

    if (!SpeechRec) {
      flash('Trình duyệt này chưa hỗ trợ Web Speech API (khuyến nghị Chrome/Edge).');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'vi-VN';
    setListening(true);
    rec.onresult = (ev) => {
      const text = ev.results?.[0]?.[0]?.transcript || '';
      if (text) {
        setNotesDraft((prev) => `${prev ? prev + '\n' : ''}[Voice] ${text}`);
        flash('Đã ghi giọng nói vào ghi chú cuộc họp.');
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const totalPresent = current?.participants.filter((p) => p.attendance === 'present').length || 0;
  const totalInvited = current?.participants.length || 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070B14]/75 backdrop-blur-sm p-3 sm:p-6">
      <div className="flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-[#D4AF37]/60 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#071022] via-[#0B1F3A] to-[#1E293B] px-5 py-4 text-white">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#22D3EE]">
              <Monitor className="h-3.5 w-3.5" /> Phòng họp thông minh HĐQT · Tầng 4
            </div>
            <h2 className="text-lg font-extrabold text-[#FDE68A]">ANH TUẤN AUTO – Meeting Room Dashboard</h2>
          </div>
          <div className="flex items-center gap-2">
            {statusMsg && <span className="rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300">{statusMsg}</span>}
            <button
              onClick={() => setShowCreate((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D4AF37] px-3 py-1.5 text-xs font-bold text-[#0B1730]"
            >
              <Plus className="h-3.5 w-3.5" /> Tạo cuộc họp
            </button>
            <button onClick={onClose} className="rounded-xl bg-white/10 p-2 hover:bg-white/20">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 min-h-0 flex-col lg:flex-row">
          {/* Left Meeting History List */}
          <div className="w-full lg:w-80 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50 p-3.5 overflow-y-auto space-y-2">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
              Lịch sử & Lịch họp ({meetings.length})
            </div>
            {meetings.map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  setSelectedId(m.id);
                  setNotesDraft(m.notes || '');
                  setMinutesDraft(m.minutes || '');
                }}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  selectedId === m.id
                    ? 'border-[#D4AF37] bg-[#0B1730] text-white'
                    : 'border-slate-200 bg-white text-[#0B1730] hover:border-[#D4AF37]'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span className="uppercase">{m.meetingType === 'company' ? 'Toàn công ty' : m.meetingType === 'quick' ? 'Họp nhanh' : 'Phòng ban'}</span>
                  <span className={selectedId === m.id ? 'text-[#22D3EE]' : 'text-slate-500'}>{m.scheduledAt}</span>
                </div>
                <div className="mt-1 text-xs font-extrabold">{m.title}</div>
                <div className={`mt-1 text-[10px] ${selectedId === m.id ? 'text-slate-300' : 'text-slate-500'}`}>
                  {m.participants.filter((p) => p.attendance === 'present').length}/{m.participants.length} có mặt · {m.actionItems.length} nhiệm vụ
                </div>
              </button>
            ))}
          </div>

          {/* Right Main Content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {showCreate && (
              <form onSubmit={handleCreate} className="rounded-2xl border border-[#D4AF37]/60 bg-[#FFFBEB] p-4 space-y-3">
                <h3 className="text-xs font-extrabold uppercase text-[#9A7412]">Lên lịch / Họp nhanh mới</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tiêu đề cuộc họp..." className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
                  <select value={meetingType} onChange={(e) => setMeetingType(e.target.value as 'company')} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs">
                    <option value="company">Họp toàn công ty</option>
                    <option value="department">Họp theo phòng ban</option>
                    <option value="quick">Họp nhanh</option>
                  </select>
                  {meetingType === 'department' && (
                    <select value={deptId} onChange={(e) => setDeptId(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs">
                      {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  )}
                  <input value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} placeholder="YYYY-MM-DD HH:mm" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
                </div>
                <textarea value={agenda} onChange={(e) => setAgenda(e.target.value)} rows={2} placeholder="Nội dung chương trình họp..." className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
                <button type="submit" className="rounded-xl bg-[#0B1730] px-4 py-2 text-xs font-bold text-[#FDE68A]">Lưu & Mời thành viên</button>
              </form>
            )}

            {current ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-extrabold text-[#0B1730]">{current.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5 text-[#D4AF37]" /> {current.scheduledAt}</span>
                      <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5 text-[#0284C7]" /> Chuyên cần: {totalPresent}/{totalInvited}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={toggleVoiceDictation}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                        listening ? 'bg-rose-600 text-white animate-pulse' : 'bg-cyan-600 text-white'
                      }`}
                    >
                      {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                      {listening ? 'Đang nghe...' : 'Voice Meeting'}
                    </button>
                    <button
                      onClick={handleAiSummarize}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> AI Tóm tắt
                    </button>
                  </div>
                </div>

                {/* Attendance Checklist */}
                <div className="rounded-2xl border border-slate-200 p-4">
                  <h4 className="text-xs font-extrabold uppercase text-[#0B1730] mb-2.5">Điểm danh thành viên tham dự</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {current.participants.map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[#0B1730]">{p.employeeName}</div>
                          <div className="truncate text-[10px] text-slate-500">{p.employeeRole}</div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => handleAttendance(p.employeeId, 'present')}
                            title="Có mặt"
                            className={`rounded-lg p-1 ${p.attendance === 'present' ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'}`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleAttendance(p.employeeId, 'absent')}
                            title="Vắng mặt"
                            className={`rounded-lg p-1 ${p.attendance === 'absent' ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-500'}`}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Notes, Minutes & AI Summary */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-extrabold text-[#0B1730]">Ghi chú thảo luận (hỗ trợ Voice)</label>
                    <textarea value={notesDraft} onChange={(e) => setNotesDraft(e.target.value)} rows={4} className="w-full rounded-xl border border-slate-300 p-3 text-xs" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-extrabold text-[#0B1730]">Biên bản họp chính thức</label>
                    <textarea value={minutesDraft} onChange={(e) => setMinutesDraft(e.target.value)} rows={4} className="w-full rounded-xl border border-slate-300 p-3 text-xs" />
                  </div>
                </div>
                <button onClick={handleSaveNotes} className="rounded-xl bg-[#0B1730] px-4 py-2 text-xs font-bold text-[#FDE68A]">
                  Lưu ghi chú & Biên bản họp
                </button>

                {current.aiSummary && (
                  <div className="whitespace-pre-line rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-xs text-indigo-950">
                    <div className="font-extrabold text-indigo-700 mb-1">Tóm tắt AI Meeting Assistant</div>
                    {current.aiSummary}
                  </div>
                )}

                {/* Convert Action Items to Real Tasks */}
                <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                  <h4 className="text-xs font-extrabold uppercase text-[#0B1730] flex items-center gap-1.5">
                    <ClipboardList className="h-4 w-4 text-[#D4AF37]" /> Giao nhiệm vụ từ cuộc họp (Đồng bộ Tasks thật)
                  </h4>
                  <form onSubmit={handleAddAction} className="flex flex-wrap gap-2">
                    <input value={actionTitle} onChange={(e) => setActionTitle(e.target.value)} placeholder="Nội dung đầu việc cần giao..." className="flex-1 min-w-[200px] rounded-xl border border-slate-300 px-3 py-2 text-xs" />
                    <select value={actionAssignee} onChange={(e) => setActionAssignee(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-xs">
                      {employees.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.role})</option>)}
                    </select>
                    <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white">+ Giao nhiệm vụ</button>
                  </form>
                  <div className="space-y-1.5">
                    {current.actionItems.map((a) => (
                      <div key={a.id} className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs">
                        <div>
                          <span className="font-bold text-[#0B1730]">{a.title}</span>
                          <span className="ml-2 text-slate-500">→ {a.assigneeName}</span>
                        </div>
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">{a.taskStatus || a.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-sm text-slate-500">Chọn hoặc tạo cuộc họp để bắt đầu.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
