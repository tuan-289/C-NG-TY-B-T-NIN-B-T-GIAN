import React, { useState } from 'react';
import { Settings, Save, Check } from 'lucide-react';
import { api } from '../../api';
import { BrandLogo } from '../BrandLogo';

interface SettingsViewProps {
  slogan: string;
  onRefresh: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ slogan: initialSlogan, onRefresh }) => {
  const [slogan, setSlogan] = useState(initialSlogan || 'Dẫn đầu hành trình – Kiến tạo tương lai');
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.updateSettings({ slogan });
    await onRefresh();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-extrabold text-[#0B1730] flex items-center gap-2">
          <Settings className="h-5 w-5 text-[#D4AF37]" />
          Cài đặt Thương hiệu & Hệ thống ANH TUẤN AUTO
        </h1>
        <p className="text-xs text-slate-600">
          Quản lý bộ nhận diện thương hiệu doanh nghiệp ô tô 3D và cấu hình cơ sở dữ liệu SQLite.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5 shadow-sm">
        <BrandLogo />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          {[
            ['Đen Obsidian', '#070B14'],
            ['Xanh Navy', '#0B1730'],
            ['Trắng Ngọc Trai', '#FFFFFF'],
            ['Vàng Ánh Kim', '#D4AF37']
          ].map(([name, hex]) => (
            <div key={hex} className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center gap-2.5">
              <span className="h-6 w-6 rounded-lg border border-slate-300 shrink-0" style={{ backgroundColor: hex }} />
              <div>
                <div className="text-xs font-bold text-[#0B1730]">{name}</div>
                <div className="text-[10px] font-mono text-slate-500">{hex}</div>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleSave} className="space-y-4 pt-2 border-t border-slate-200">
          <div>
            <label className="block text-xs font-bold text-[#0B1730] mb-1.5">Khẩu hiệu doanh nghiệp</label>
            <input
              value={slogan}
              onChange={(e) => setSlogan(e.target.value)}
              className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-sm text-[#0B1730] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E8C55A] text-[#0B1730] px-5 py-2.5 text-xs font-extrabold shadow-sm transition"
          >
            {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {saved ? 'Đã lưu cài đặt' : 'Lưu thay đổi'}
          </button>
        </form>
      </div>
    </div>
  );
};
