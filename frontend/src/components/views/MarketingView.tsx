import React, { useState } from 'react';
import { Megaphone, Plus } from 'lucide-react';
import { api, formatVnd } from '../../api';
import { MarketingCampaign } from '../../types';

interface MarketingViewProps {
  campaigns: MarketingCampaign[];
  onRefresh: () => Promise<void>;
}

export const MarketingView: React.FC<MarketingViewProps> = ({ campaigns, onRefresh }) => {
  const [name, setName] = useState('');
  const [channel, setChannel] = useState('Facebook & TikTok Ads');
  const [targetModel, setTargetModel] = useState('VinFast VF 9');
  const [budgetVnd] = useState('150000000');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api.createMarketing({ name, channel, targetModel, budgetVnd: Number(budgetVnd) });
    setName('');
    await onRefresh();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-[#0B1730] flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-[#D4AF37]" />
          Quản lý Marketing & Chiến dịch Truyền thông (Emma)
        </h1>
        <p className="text-xs text-slate-600">
          Theo dõi ngân sách, lượt tiếp cận khách hàng tiềm năng (Leads) và hiệu quả chuyển đổi.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-2xl bg-white border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-5 gap-3 shadow-sm"
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Tên chiến dịch mới..."
          className="md:col-span-2 rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
        />
        <input
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
          placeholder="Kênh triển khai"
          className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
        />
        <input
          value={targetModel}
          onChange={(e) => setTargetModel(e.target.value)}
          placeholder="Dòng xe mục tiêu"
          className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E8C55A] text-[#0B1730] font-extrabold text-xs py-2 shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Tạo chiến dịch
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {campaigns.map((c) => {
          const pct = c.budgetVnd ? Math.round((c.spentVnd / c.budgetVnd) * 100) : 0;
          return (
            <div key={c.id} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#9A7412]">{c.channel}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                  {c.status}
                </span>
              </div>
              <h3 className="text-sm font-extrabold text-[#0B1730]">{c.name}</h3>
              <p className="text-xs text-slate-600">Dòng xe: {c.targetModel} · Phụ trách: {c.ownerName}</p>
              <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
                  <div className="text-[10px] text-slate-500">Khách tiềm năng</div>
                  <div className="font-extrabold text-[#0B1730]">{c.leadsGenerated} Leads</div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
                  <div className="text-[10px] text-slate-500">Chuyển đổi</div>
                  <div className="font-extrabold text-emerald-600">{c.conversions} đơn</div>
                </div>
              </div>
              <div className="text-[11px] text-slate-600">
                Ngân sách: {formatVnd(c.spentVnd)} / {formatVnd(c.budgetVnd)} ({pct}%)
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-[#D4AF37]" style={{ width: `${Math.min(100, pct)}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
