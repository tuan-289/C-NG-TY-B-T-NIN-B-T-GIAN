import React from 'react';
import { ScrollText } from 'lucide-react';
import { ActivityLog } from '../../types';

interface LogsViewProps {
  logs: ActivityLog[];
}

export const LogsView: React.FC<LogsViewProps> = ({ logs }) => {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-[#0B1730] flex items-center gap-2">
          <ScrollText className="h-5 w-5 text-[#D4AF37]" />
          Lịch sử Hoạt động Hệ thống
        </h1>
        <p className="text-xs text-slate-600">
          Nhật ký kiểm toán toàn bộ thao tác giao việc, cập nhật kho xe, tư vấn và tương tác AI.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Thời gian</th>
              <th className="px-4 py-3">Tác nhân</th>
              <th className="px-4 py-3">Hành động</th>
              <th className="px-4 py-3">Đối tượng</th>
              <th className="px-4 py-3">Chi tiết</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70">
            {logs.map((l) => (
              <tr key={l.id} className="hover:bg-slate-50">
                <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                  {new Date(l.createdAt).toLocaleString('vi-VN')}
                </td>
                <td className="px-4 py-2.5 font-bold text-[#9A7412]">{l.actor}</td>
                <td className="px-4 py-2.5 font-bold text-[#0B1730]">{l.action}</td>
                <td className="px-4 py-2.5 text-sky-700 font-semibold">{l.targetType}</td>
                <td className="px-4 py-2.5 text-slate-600">{l.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
