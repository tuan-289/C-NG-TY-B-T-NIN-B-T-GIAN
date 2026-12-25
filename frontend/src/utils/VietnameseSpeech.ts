/**
 * VietnameseSpeech — Strict Vietnamese (vi-VN) Text-to-Speech controller.
 * - Explicitly loads speechSynthesis.getVoices() & listens to 'voiceschanged'.
 * - Selects ONLY Vietnamese voices (never silently falls back to an English voice!).
 * - Supports rate, volume, cancel/stop, and clear availability status.
 */

export interface SpeechVoiceInfo {
  voice: SpeechSynthesisVoice;
  name: string;
  lang: string;
}

class VietnameseSpeechController {
  private voices: SpeechSynthesisVoice[] = [];
  private selectedVoiceURI: string | null = null;
  private listeners = new Set<() => void>();
  public rate = 1.0;
  public volume = 1.0;
  public muted = false;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.refreshVoices();
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        this.refreshVoices();
        this.listeners.forEach((cb) => cb());
      });
    }
  }

  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  public refreshVoices(): SpeechSynthesisVoice[] {
    if (!this.isSupported()) return [];
    const all = window.speechSynthesis.getVoices() || [];
    // Prefer Vietnamese voices only
    this.voices = all.filter((v) => {
      const lang = (v.lang || '').toLowerCase();
      const name = (v.name || '').toLowerCase();
      return (
        lang === 'vi-vn' ||
        lang.startsWith('vi-') ||
        lang === 'vi' ||
        name.includes('vietnam') ||
        name.includes('tiếng việt') ||
        name.includes('hoaimy') ||
        name.includes('namminh') ||
        name.includes('an - vietnam')
      );
    });

    // Sort best Vietnamese voices first (Microsoft Natural / Google Vietnamese)
    this.voices.sort((a, b) => {
      const score = (v: SpeechSynthesisVoice) => {
        const n = v.name.toLowerCase();
        if (n.includes('natural') || n.includes('neural')) return 4;
        if (n.includes('google')) return 3;
        if (n.includes('hoaimy') || n.includes('namminh') || n.includes('microsoft')) return 2;
        return 1;
      };
      return score(b) - score(a);
    });

    if (!this.selectedVoiceURI && this.voices.length > 0) {
      this.selectedVoiceURI = this.voices[0].voiceURI;
    }
    return this.voices;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public getVietnameseVoices(): SpeechVoiceInfo[] {
    if (this.voices.length === 0) this.refreshVoices();
    return this.voices.map((voice) => ({ voice, name: voice.name, lang: voice.lang }));
  }

  public hasVietnameseVoice(): boolean {
    return this.getVietnameseVoices().length > 0;
  }

  public getSelectedVoice(): SpeechSynthesisVoice | null {
    const list = this.getVietnameseVoices();
    if (list.length === 0) return null;
    const found = list.find((v) => v.voice.voiceURI === this.selectedVoiceURI);
    return (found || list[0]).voice;
  }

  public setSelectedVoice(uri: string) {
    this.selectedVoiceURI = uri;
  }

  public stop() {
    if (this.isSupported()) {
      window.speechSynthesis.cancel();
    }
  }

  /**
   * Speaks text strictly in Vietnamese.
   * Returns { spoken: boolean, reason?: string } so UI can inform user honestly
   * if no Vietnamese voice pack is installed in their OS/browser.
   */
  public speak(
    text: string,
    opts?: {
      onStart?: () => void;
      onEnd?: () => void;
      onError?: (msg: string) => void;
      rate?: number;
      volume?: number;
    }
  ): { spoken: boolean; reason?: string } {
    if (this.muted) {
      opts?.onEnd?.();
      return { spoken: false, reason: 'Âm thanh đang tắt.' };
    }
    if (!this.isSupported()) {
      const reason = 'Trình duyệt không hỗ trợ Speech Synthesis.';
      opts?.onError?.(reason);
      return { spoken: false, reason };
    }

    const vnVoice = this.getSelectedVoice();
    if (!vnVoice) {
      const reason =
        'Trình duyệt/Windows hiện chưa cài giọng đọc tiếng Việt (vi-VN). Đã tạm ngừng tự đọc để tránh phát âm sai bằng tiếng Anh. Bạn có thể cài gói ngôn ngữ Tiếng Việt trong Windows Settings → Speech hoặc dùng Google Chrome.';
      opts?.onError?.(reason);
      return { spoken: false, reason };
    }

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.voice = vnVoice;
      utter.lang = 'vi-VN';
      utter.rate = opts?.rate ?? this.rate;
      utter.volume = opts?.volume ?? this.volume;
      utter.pitch = 1.0;

      utter.onstart = () => opts?.onStart?.();
      utter.onend = () => opts?.onEnd?.();
      utter.onerror = () => {
        opts?.onEnd?.();
        opts?.onError?.('Không thể phát giọng đọc tiếng Việt.');
      };

      window.speechSynthesis.speak(utter);
      return { spoken: true };
    } catch {
      const reason = 'Lỗi khởi tạo giọng đọc tiếng Việt.';
      opts?.onError?.(reason);
      return { spoken: false, reason };
    }
  }
}

export const vietnameseSpeech = new VietnameseSpeechController();
