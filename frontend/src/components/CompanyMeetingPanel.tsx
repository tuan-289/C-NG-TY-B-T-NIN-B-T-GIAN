import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Square,
  Save,
  Users,
  X,
  AlertTriangle,
  Sparkles,
  FileText
} from 'lucide-react';
import { api } from '../api';
import { Employee, Meeting } from '../types';
import { EmployeeNavState, MeetingPhase } from './three/EmployeeNavigation';
import { createVietnameseRecognition, isVoiceRecognitionSupported } from '../utils/VoiceRecognition';
import { vietnameseSpeech } from '../utils/VietnameseSpeech';

interface CompanyMeetingPanelProps {
  open: boolean;
  meeting: Meeting | null;
  employees: Employee[];
  phase: MeetingPhase;
  navStates: Record<string, EmployeeNavState>;
  speakingEmployeeId: string | null;
  onSetPhase: (phase: MeetingPhase) => void;
  onSetSpeakingEmployee: (empId: string | null) => void;
  onSetChairmanSpeaking: (speaking: boolean) => void;
  onEndMeeting: (notes: string, minutes: string) => Promise<void>;
  onClose: () => void;
  onRefresh: () => void;
}

const CALL_TARGETS = [
  { label: 'Giám đốc', empId: 'emp-duy', deptKey: 'EXEC' },
  { label: 'Phó GĐ', empId: 'emp-chihieu', deptKey: 'EXEC' },
  { label: 'Kinh doanh', empId: 'emp-anna', deptKey: 'SALES' },
  { label: 'Marketing', empId: 'emp-emma', deptKey: 'MKT' },
  { label: 'Tài chính', empId: 'emp-michael', deptKey: 'FIN' },
  { label: 'Nhân sự', empId: 'emp-sophia', deptKey: 'HR' },
  { label: 'Kỹ thuật', empId: 'emp-alex', deptKey: 'TECH' },
  { label: 'CSKH', empId: 'emp-kevin', deptKey: 'CS' }
];

export const CompanyMeetingPanel: React.FC<CompanyMeetingPanelProps> = ({
  open,
  meeting,
  employees,
  phase,
  navStates,
  speakingEmployeeId,
  onSetPhase,
  onSetSpeakingEmployee,
  onSetChairmanSpeaking,
  onEndMeeting,
  onClose,
  onRefresh
}) => {
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [pendingTranscript, setPendingTranscript] = useState('');
  const [notes, setNotes] = useState('');
  const [minutes, setMinutes] = useState('');
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1.0);
  const [volume, setVolume] = useState(1.0);
  const [vnVoices, setVnVoices] = useState(vietnameseSpeech.getVietnameseVoices());
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [speechNotice, setSpeechNotice] = useState('');
  const [activeReport, setActiveReport] = useState<{ speaker: string; text: string } | null>(null);
  const [showLog, setShowLog] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');

  const recRef = useRef<{ start: () => boolean; stop: () => void } | null>(null);

  useEffect(() => {
    const sync = () => {
      const list = vietnameseSpeech.getVietnameseVoices();
      setVnVoices(list);
      if (!selectedVoiceURI && list[0]) setSelectedVoiceURI(list[0].voice.voiceURI);
    };
    sync();
    return vietnameseSpeech.subscribe(sync);
  }, []);

  useEffect(() => {
    if (meeting) {
      setNotes(meeting.notes || '');
      setMinutes(meeting.minutes || '');
    }
  }, [meeting?.id]);

  if (!open) return null;

  const arrivedCount = employees.filter((e) => {
    const st = navStates[e.id];
    return st === 'seated' || st === 'presenting';
  }).length;

  const flash = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3200);
  };

  const speakVietnamese = (text: string) => {
    vietnameseSpeech.muted = muted;
    vietnameseSpeech.rate = rate;
    vietnameseSpeech.volume = volume;
    if (selectedVoiceURI) vietnameseSpeech.setSelectedVoice(selectedVoiceURI);
    const res = vietnameseSpeech.speak(text, {
      onError: (err) => setSpeechNotice(err)
    });
    if (!res.spoken && res.reason) {
      setSpeechNotice(res.reason);
    } else {
      setSpeechNotice('');
    }
  };

  const callDepartmentReport = async (target: { label: string; empId: string; deptKey: string }) => {
    onSetSpeakingEmployee(target.empId);
    onSetChairmanSpeaking(false);
    try {
      const res = await api.requestDepartmentReport(meeting?.id || 'live', {
        employeeId: target.empId,
        deptKey: target.deptKey
      });
      const speakerName = res.employee?.name || target.label;
      setActiveReport({ speaker: `${speakerName} (${target.label})`, text: res.report });
      setNotes((prev) => `${prev ? prev + '\n' : ''}[${speakerName} báo cáo]: ${res.report}`);
      speakVietnamese(res.report);
      flash(`${speakerName} đang đứng lên báo cáo!`);
    } catch {
      flash('Không tải được báo cáo phòng ban.');
    }
  };

  const handleConfirmChairmanSpeech = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setPendingTranscript('');
    setInterimText('');
    onSetChairmanSpeaking(true);
    onSetSpeakingEmployee(null);
    setNotes((prev) => `${prev ? prev + '\n' : ''}[Chủ tịch phát biểu]: ${clean}`);

    const lower = clean.toLowerCase();
    // Auto-detect Chairman calling a department head by voice!
    const matched = CALL_TARGETS.find(
      (t) =>
        lower.includes(t.label.toLowerCase()) ||
        (t.deptKey === 'EXEC' && (lower.includes('giám đốc') || lower.includes('chí hiếu') || lower.includes('anh tuấn'))) ||
        (t.deptKey === 'TECH' && lower.includes('gara'))
    );
    if (matched) {
      await callDepartmentReport(matched);
      return;
    }

    if (lower.includes('kết thúc họp') || lower.includes('tan họp')) {
      await onEndMeeting(notes, minutes);
      return;
    }

    if (meeting?.id) {
      await api.updateMeeting(meeting.id, { notes: `${notes ? notes + '\n' : ''}[Chủ tịch]: ${clean}` });
      onRefresh();
    }
    setTimeout(() => onSetChairmanSpeaking(false), 3000);
    flash('Đã ghi nhận phát biểu của Chủ tịch.');
  };

  const toggleMic = () => {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      onSetChairmanSpeaking(false);
      return;
    }
    if (!isVoiceRecognitionSupported()) {
      setSpeechNotice('Trình duyệt chưa hỗ trợ Web Speech API (hãy dùng Google Chrome / Edge hoặc nhập văn bản trực tiếp).');
      return;
    }
    setSpeechNotice('');
    const controller = createVietnameseRecognition({
      continuous: false,
      onInterim: (t) => setInterimText(t),
      onFinal: (t) => {
        setInterimText('');
        setPendingTranscript(t);
        setListening(false);
      },
      onStateChange: (on) => {
        setListening(on);
        onSetChairmanSpeaking(on);
      },
      onError: (err) => setSpeechNotice(err)
    });
    recRef.current = controller;
    controller.start();
  };

  const handleSaveNotes = async () => {
    if (!meeting?.id) return;
    await api.updateMeeting(meeting.id, { notes, minutes });
    flash('Đã lưu nội dung cuộc họp vào SQLite.');
    onRefresh();
  };

  const phaseBadge: Record<MeetingPhase, { text: string; cls: string }> = {
    idle: { text: 'Chưa bắt đầu', cls: 'bg-slate-600' },
    summoning: { text: 'Đang triệu tập di chuyển...', cls: 'bg-amber-600 animate-pulse' },
    ongoing: { text: 'Đang họp', cls: 'bg-emerald-600' },
    paused: { text: 'Tạm dừng', cls: 'bg-orange-600' },
    returning: { text: 'Đang về vị trí làm việc...', cls: 'bg-sky-600 animate-pulse' }
  };

  return (
    <div className="fixed right-4 top-16 bottom-4 z-40 flex w-[360px] max-w-[94vw] flex-col overflow-hidden rounded-3xl border border-[#D4AF37]/80 bg-[#071022]/96 text-white shadow-2xl backdrop-blur-md">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-[#0B1F3A] to-[#0F3D3E] px-4 py-3">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#22D3EE]">
            <Users className="h-3.5 w-3.5" /> Họp toàn thể nhân viên
          </div>
          <h3 className="text-sm font-extrabold text-[#FDE68A]">
            {meeting?.title || 'Họp toàn thể ANH TUẤN AUTO'}
          </h3>
          <div className="mt-1 flex items-center gap-2 text-[10px]">
            <span className={`rounded-full px-2 py-0.5 font-bold ${phaseBadge[phase].cls}`}>
              {phaseBadge[phase].text}
            </span>
            <span className="font-bold text-slate-200">
              {arrivedCount}/{employees.length} đã đến
            </span>
          </div>
        </div>
        <button onClick={onClose} className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
        {/* Phase Control Buttons */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            onClick={() => onSetPhase('ongoing')}
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-[11px] font-bold hover:bg-emerald-500"
          >
            <Play className="h-3 w-3" /> Bắt đầu
          </button>
          <button
            onClick={() => onSetPhase(phase === 'paused' ? 'ongoing' : 'paused')}
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-amber-600 py-2 text-[11px] font-bold hover:bg-amber-500"
          >
            <Pause className="h-3 w-3" /> Tạm dừng
          </button>
          <button
            onClick={() => onEndMeeting(notes, minutes)}
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-rose-600 py-2 text-[11px] font-bold hover:bg-rose-500"
          >
            <Square className="h-3 w-3" /> Kết thúc
          </button>
        </div>

        {statusMsg && (
          <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/40 px-3 py-1.5 text-[11px] font-bold text-emerald-200">
            {statusMsg}
          </div>
        )}

        {/* Vietnamese Voice Control Suite */}
        <div className="rounded-2xl border border-cyan-500/40 bg-white/5 p-3 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-extrabold text-[#22D3EE]">
            <span>🎙 Điều khiển giọng nói (vi-VN)</span>
            <span className="text-[10px] font-normal text-slate-300">
              {vnVoices.length > 0 ? `${vnVoices.length} giọng Việt` : 'Chưa có giọng Việt'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={toggleMic}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-bold ${
                listening ? 'bg-rose-600 animate-pulse' : 'bg-[#22D3EE] text-[#071022]'
              }`}
            >
              {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              {listening ? 'Dừng micro' : 'Bật micro'}
            </button>
            <button
              onClick={() => {
                setMuted((m) => {
                  const next = !m;
                  vietnameseSpeech.muted = next;
                  if (next) vietnameseSpeech.stop();
                  return next;
                });
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 py-2 text-[11px] font-bold"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-300" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-300" />}
              {muted ? 'Tắt âm thanh' : 'Phát giọng nói'}
            </button>
          </div>

          {vnVoices.length > 0 && (
            <select
              value={selectedVoiceURI}
              onChange={(e) => {
                setSelectedVoiceURI(e.target.value);
                vietnameseSpeech.setSelectedVoice(e.target.value);
              }}
              className="w-full rounded-lg border border-white/20 bg-[#0B1730] px-2 py-1 text-[10px] text-white"
            >
              {vnVoices.map((v) => (
                <option key={v.voice.voiceURI} value={v.voice.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          )}

          <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-300">
            <label>
              Tốc độ: {rate.toFixed(1)}x
              <input type="range" min="0.7" max="1.4" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full accent-cyan-400" />
            </label>
            <label>
              Âm lượng: {Math.round(volume * 100)}%
              <input type="range" min="0.1" max="1" step="0.1" value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="w-full accent-amber-400" />
            </label>
          </div>

          {speechNotice && (
            <div className="flex items-start gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 p-2 text-[10px] text-amber-200">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>{speechNotice}</span>
            </div>
          )}

          {(interimText || pendingTranscript) && (
            <div className="space-y-1.5 rounded-xl border border-white/15 bg-[#0B1730] p-2">
              <div className="text-[10px] text-cyan-300 font-bold">Nội dung nhận diện:</div>
              <textarea
                value={pendingTranscript || interimText}
                onChange={(e) => setPendingTranscript(e.target.value)}
                rows={2}
                className="w-full rounded-lg bg-white/10 p-1.5 text-[11px] text-white outline-none"
              />
              {pendingTranscript && (
                <button
                  onClick={() => handleConfirmChairmanSpeech(pendingTranscript)}
                  className="w-full rounded-lg bg-[#D4AF37] py-1 text-[11px] font-bold text-[#0B1730]"
                >
                  Xác nhận & Phát biểu
                </button>
              )}
            </div>
          )}

          <div className="flex gap-1.5">
            <input
              placeholder="Hoặc nhập lệnh Chủ tịch (tiếng Việt)..."
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                  handleConfirmChairmanSpeech(e.currentTarget.value);
                  e.currentTarget.value = '';
                }
              }}
              className="flex-1 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-[11px] text-white placeholder-slate-400 outline-none focus:border-cyan-400"
            />
          </div>
        </div>

        {/* Call Department Heads to Stand Up & Report */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-3 space-y-2">
          <div className="text-[11px] font-extrabold text-[#FDE68A] flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" /> Gọi báo cáo phòng ban
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CALL_TARGETS.map((t) => {
              const active = speakingEmployeeId === t.empId;
              return (
                <button
                  key={t.label}
                  onClick={() => callDepartmentReport(t)}
                  className={`rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                    active
                      ? 'border-cyan-400 bg-cyan-600 text-white'
                      : 'border-white/15 bg-white/10 text-slate-100 hover:border-[#D4AF37]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          {activeReport && (
            <div className="rounded-xl border border-cyan-400/40 bg-cyan-950/60 p-2.5 text-[11px] text-cyan-100">
              <div className="font-bold text-cyan-300 mb-0.5">🎙 {activeReport.speaker}</div>
              <div>{activeReport.text}</div>
            </div>
          )}
        </div>

        {/* Transcript / Minutes Save */}
        <div className="space-y-1.5">
          <button
            onClick={() => setShowLog((v) => !v)}
            className="flex w-full items-center justify-between text-[11px] font-bold text-slate-300"
          >
            <span className="inline-flex items-center gap-1"><FileText className="h-3.5 w-3.5" /> Nội dung & Biên bản cuộc họp</span>
            <span>{showLog ? 'Ẩn' : 'Hiện'}</span>
          </button>
          {showLog && (
            <>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Ghi chú / phát biểu cuộc họp..."
                className="w-full rounded-xl border border-white/15 bg-white/10 p-2 text-[11px] text-white outline-none"
              />
              <button
                onClick={handleSaveNotes}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#D4AF37] py-1.5 text-[11px] font-extrabold text-[#0B1730]"
              >
                <Save className="h-3.5 w-3.5" /> Lưu nội dung cuộc họp
              </button>
            </>
          )}
        </div>

        {/* Live Participant Arrival Table */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-3 space-y-1.5">
          <div className="text-[11px] font-bold text-slate-200">
            Danh sách tham dự ({arrivedCount}/{employees.length} đã đến)
          </div>
          <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
            {employees.map((e) => {
              const st = navStates[e.id] || 'at_desk';
              const label =
                speakingEmployeeId === e.id || st === 'presenting'
                  ? 'Đang báo cáo'
                  : st === 'seated'
                  ? phase === 'ongoing'
                    ? 'Đang họp'
                    : 'Đã đến'
                  : st === 'elevator'
                  ? 'Thang máy → T4'
                  : st === 'walking'
                  ? 'Đang di chuyển'
                  : 'Tại vị trí';
              const cls =
                st === 'presenting' || speakingEmployeeId === e.id
                  ? 'bg-cyan-500/30 text-cyan-200'
                  : st === 'seated'
                  ? 'bg-emerald-500/25 text-emerald-200'
                  : st === 'walking' || st === 'elevator'
                  ? 'bg-amber-500/25 text-amber-200'
                  : 'bg-white/10 text-slate-300';
              return (
                <div key={e.id} className="flex items-center justify-between gap-2 rounded-lg bg-white/5 px-2 py-1 text-[10px]">
                  <span className="truncate font-bold">{e.id === 'emp-duy' ? '👑 ' : ''}{e.name}</span>
                  <span className={`shrink-0 rounded px-1.5 py-0.5 font-semibold ${cls}`}>{label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
