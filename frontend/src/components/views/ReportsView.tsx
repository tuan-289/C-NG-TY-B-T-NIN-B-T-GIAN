import React from 'react';
import { FileBarChart } from 'lucide-react';
import { Report } from '../../types';

interface ReportsViewProps {
  reports: Report[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({ reports }) => {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-[#0B1730] flex items-center gap-2">
          <FileBarChart className="h-5 w-5 text-[#D4AF37]" />
          Báo cáo Hoạt động & Kết quả AI
        </h1>
        <p className="text-xs text-slate-600">
          Toàn bộ báo cáo tổng hợp được sinh ra từ dữ liệu thực tế sau khi nhân viên AI hoàn thành nhiệm vụ.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {reports.map((r) => (
          <div key={r.id} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#9A7412]">
                {r.departmentName}
              </span>
              <span className="text-[11px] text-slate-400">
                {new Date(r.createdAt).toLocaleString('vi-VN')}
              </span>
            </div>
            <h3 className="text-sm font-extrabold text-[#0B1730]">{r.title}</h3>
            <p className="text-xs text-slate-700 leading-relaxed">{r.summary}</p>
            <div className="text-[11px] text-slate-500 pt-1">
              Tác giả: <strong className="text-[#0B1730]">{r.authorName}</strong> ({r.authorRole})
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
