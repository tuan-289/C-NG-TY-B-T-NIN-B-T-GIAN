/**
 * VoiceRecognition — Strict Vietnamese (vi-VN) Speech-to-Text controller
 * wrapping Web Speech API with graceful fallback when unsupported.
 */

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string; confidence: number };
  }>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export function isVoiceRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export interface StartRecognitionOptions {
  continuous?: boolean;
  onInterim?: (text: string) => void;
  onFinal: (text: string) => void;
  onStateChange?: (listening: boolean) => void;
  onError?: (message: string) => void;
}

export function createVietnameseRecognition(options: StartRecognitionOptions): {
  start: () => boolean;
  stop: () => void;
} {
  const w = window as unknown as Record<string, new () => SpeechRecognitionLike>;
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;

  if (!Ctor) {
    return {
      start: () => {
        options.onError?.(
          'Trình duyệt hiện tại chưa hỗ trợ nhận diện giọng nói Web Speech API (khuyến nghị Google Chrome hoặc Microsoft Edge). Bạn có thể nhập văn bản trực tiếp.'
        );
        return false;
      },
      stop: () => {}
    };
  }

  let instance: SpeechRecognitionLike | null = null;

  const start = () => {
    try {
      instance?.abort();
      const rec = new Ctor();
      rec.lang = 'vi-VN';
      rec.continuous = options.continuous ?? false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onstart = () => options.onStateChange?.(true);
      rec.onresult = (ev) => {
        let interim = '';
        let finalText = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const chunk = ev.results[i][0]?.transcript || '';
          if (ev.results[i].isFinal) finalText += chunk;
          else interim += chunk;
        }
        if (interim && options.onInterim) options.onInterim(interim.trim());
        if (finalText.trim()) options.onFinal(finalText.trim());
      };
      rec.onerror = (ev) => {
        const msg =
          ev.error === 'not-allowed'
            ? 'Quyền micro bị từ chối. Hãy cho phép trình duyệt truy cập micro.'
            : ev.error === 'no-speech'
            ? 'Chưa nghe thấy giọng nói. Hãy thử nói lại gần micro hơn.'
            : `Lỗi nhận diện giọng nói (${ev.error}).`;
        options.onError?.(msg);
        options.onStateChange?.(false);
      };
      rec.onend = () => {
        options.onStateChange?.(false);
      };

      instance = rec;
      rec.start();
      return true;
    } catch {
      options.onError?.('Không thể khởi động micro. Vui lòng thử lại.');
      options.onStateChange?.(false);
      return false;
    }
  };

  const stop = () => {
    try {
      instance?.stop();
    } catch {
      // ignore if already stopped
    }
    options.onStateChange?.(false);
  };

  return { start, stop };
}
