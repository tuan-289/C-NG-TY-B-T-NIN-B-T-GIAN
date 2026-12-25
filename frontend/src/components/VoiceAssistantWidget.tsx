import React, { useRef, useState } from 'react';
import { Mic, MicOff, Send, Volume2, VolumeX, X, Sparkles, Square } from 'lucide-react';
import { api } from '../api';
import { VoiceCommandResponse } from '../types';
import { vietnameseSpeech } from '../utils/VietnameseSpeech';
import { createVietnameseRecognition, isVoiceRecognitionSupported } from '../utils/VoiceRecognition';

interface VoiceAssistantWidgetProps {
  open: boolean;
  onToggle: (open: boolean) => void;
  onAction: (res: VoiceCommandResponse) => void;
}

interface VoiceMsg {
  sender: 'user' | 'ai';
  text: string;
}

type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking';

export const VoiceAssistantWidget: React.FC<VoiceAssistantWidgetProps> = ({
  open,
  onToggle,
  onAction
}) => {
  const [state, setState] = useState<VoiceState>('idle');
  const [muted, setMuted] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [messages, setMessages] = useState<VoiceMsg[]>([
    {
      sender: 'ai',
      text: 'Xin chào! Tôi là Voice AI của ANH TUẤN AUTO. Nhấn micro để nói tiếng Việt hoặc gõ câu lệnh (ví dụ: "Doanh thu là bao nhiêu?", "Có bao nhiêu xe trong kho?", "Tổ chức cuộc họp toàn công ty", "Mở gara").'
    }
  ]);
  const [supportWarning, setSupportWarning] = useState('');
  const recRef = useRef<{ stop: () => void } | null>(null);

  const speak = (text: string) => {
    vietnameseSpeech.muted = muted;
    const res = vietnameseSpeech.speak(text, {
      onStart: () => setState('speaking'),
      onEnd: () => setState('idle'),
      onError: (msg) => {
        setSupportWarning(msg);
        setState('idle');
      }
    });
    if (!res.spoken) {
      setState('idle');
      if (res.reason && !muted) setSupportWarning(res.reason);
    }
  };

  const processTranscript = async (transcript: string) => {
    if (!transcript.trim()) return;
    setMessages((prev) => [...prev, { sender: 'user', text: transcript.trim() }]);
    setState('processing');
    try {
      const res = await api.sendVoiceCommand(transcript.trim());
      setMessages((prev) => [...prev, { sender: 'ai', text: res.reply }]);
      onAction(res);
      speak(res.reply);
    } catch {
      const msg = 'Không thể kết nối máy chủ AI nội bộ.';
      setMessages((prev) => [...prev, { sender: 'ai', text: msg }]);
      setState('idle');
    }
  };

  const startListening = () => {
    setSupportWarning('');
    if (!isVoiceRecognitionSupported()) {
      setSupportWarning('Trình duyệt hiện tại không hỗ trợ Web Speech API (khuyến nghị Chrome/Edge). Bạn có thể nhập lệnh trực tiếp bên dưới.');
      return;
    }
    vietnameseSpeech.stop();
    const rec = createVietnameseRecognition({
      continuous: false,
      onFinal: (t) => processTranscript(t),
      onStateChange: (on) => setState(on ? 'listening' : 'idle'),
      onError: (msg) => {
        setSupportWarning(msg);
        setState('idle');
      }
    });
    recRef.current = rec;
    rec.start();
  };

  const stopAll = () => {
    recRef.current?.stop();
    vietnameseSpeech.stop();
    setState('idle');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    const t = textInput;
    setTextInput('');
    processTranscript(t);
  };

  const stateLabels: Record<VoiceState, { label: string; cls: string }> = {
    idle: { label: 'Sẵn sàng', cls: 'bg-emerald-500/20 text-emerald-300' },
    listening: { label: 'Đang nghe tiếng Việt...', cls: 'bg-rose-500/30 text-rose-200 animate-pulse' },
    processing: { label: 'Đang xử lý dữ liệu...', cls: 'bg-amber-500/30 text-amber-200' },
    speaking: { label: 'Đang trả lời bằng giọng nói...', cls: 'bg-cyan-500/30 text-cyan-200' }
  };

  return (
    <>
      {/* Floating Voice AI Trigger Button */}
      <button
        onClick={() => onToggle(!open)}
        title="Trợ lý giọng nói Voice AI"
        className={`fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full border border-[#D4AF37] px-4 py-3 text-xs font-extrabold shadow-2xl transition hover:scale-105 ${
          state === 'listening'
            ? 'bg-rose-600 text-white animate-pulse'
            : 'bg-gradient-to-r from-[#071022] to-[#0F3D3E] text-[#FDE68A]'
        }`}
      >
        <Mic className="h-4 w-4 text-[#22D3EE]" />
        <span className="hidden sm:inline">Voice AI</span>
      </button>

      {/* Expandable Voice Assistant Panel */}
      {open && (
        <div className="fixed bottom-20 right-5 z-50 flex h-[470px] w-[350px] max-w-[92vw] flex-col overflow-hidden rounded-3xl border border-[#D4AF37]/70 bg-[#071022] text-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 bg-[#0B1F3A] px-4 py-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#FDE68A]">
                <Sparkles className="h-3.5 w-3.5 text-[#22D3EE]" /> AT AUTO Voice AI
              </div>
              <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${stateLabels[state].cls}`}>
                {stateLabels[state].label}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => setMuted((m) => !m)} className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20" title="Bật/tắt giọng nói">
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <button onClick={() => { stopAll(); onToggle(false); }} className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                  m.sender === 'user'
                    ? 'ml-8 bg-[#22D3EE]/20 border border-[#22D3EE]/40 text-cyan-100'
                    : 'mr-6 bg-white/10 border border-white/10 text-slate-100'
                }`}
              >
                {m.text}
              </div>
            ))}
            {supportWarning && (
              <div className="rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-2 text-[11px] text-amber-200">
                {supportWarning}
              </div>
            )}
          </div>

          <div className="border-t border-white/10 bg-[#0B1730] p-3 space-y-2">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {['Doanh thu bao nhiêu?', 'Có bao nhiêu xe?', 'Mở gara', 'Họp toàn công ty'].map((q) => (
                <button
                  key={q}
                  onClick={() => processTranscript(q)}
                  className="shrink-0 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-sky-200 hover:bg-white/15"
                >
                  {q}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {state === 'listening' || state === 'speaking' ? (
                <button
                  onClick={stopAll}
                  className="rounded-xl bg-rose-600 p-2.5 text-white hover:bg-rose-700"
                  title="Dừng"
                >
                  {state === 'listening' ? <MicOff className="h-4 w-4" /> : <Square className="h-4 w-4" />}
                </button>
              ) : (
                <button
                  onClick={startListening}
                  className="rounded-xl bg-[#22D3EE] p-2.5 text-[#071022] hover:brightness-110"
                  title="Nhấn để nói tiếng Việt"
                >
                  <Mic className="h-4 w-4" />
                </button>
              )}
              <form onSubmit={handleSubmit} className="flex flex-1 gap-1.5">
                <input
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Hoặc gõ câu lệnh..."
                  className="flex-1 min-w-0 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs text-white placeholder-slate-400 outline-none focus:border-[#22D3EE]"
                />
                <button type="submit" className="rounded-xl bg-[#D4AF37] px-3 py-2 text-[#0B1730]">
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
            <div className="text-[9px] text-center text-slate-400">
              Bộ phân tích nội bộ SQLite + Web Speech API (sẵn sàng gắn LLM API key mở rộng)
            </div>
          </div>
        </div>
      )}
    </>
  );
};
