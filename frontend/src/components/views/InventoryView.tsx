import React from 'react';
import { Warehouse, Plus, Minus } from 'lucide-react';
import { api, formatVnd } from '../../api';
import { Car } from '../../types';

interface InventoryViewProps {
  cars: Car[];
  onRefresh: () => Promise<void>;
}

export const InventoryView: React.FC<InventoryViewProps> = ({ cars, onRefresh }) => {
  const adjustStock = async (car: Car, delta: number) => {
    if (!car.inventoryId) return;
    const nextQty = Math.max(0, (car.quantity || 0) + delta);
    await api.updateInventory(car.inventoryId, { quantity: nextQty });
    await onRefresh();
  };

  const totalStock = cars.reduce((s, c) => s + (c.quantity || 0), 0);
  const totalReserved = cars.reduce((s, c) => s + (c.reserved || 0), 0);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-[#0B1730] flex items-center gap-2">
          <Warehouse className="h-5 w-5 text-[#D4AF37]" />
          Quản lý Kho xe ANH TUẤN AUTO
        </h1>
        <p className="text-xs text-slate-600">
          Phụ trách: Ryan (Trưởng phòng vận hành) · Tổng tồn: <strong className="text-[#0B1730]">{totalStock}</strong> xe · Đã giữ chỗ:{' '}
          <strong className="text-[#9A7412]">{totalReserved}</strong> xe · Sẵn sàng giao:{' '}
          <strong className="text-emerald-600">{totalStock - totalReserved}</strong> xe
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Mẫu xe</th>
              <th className="px-4 py-3">Mã lô VIN</th>
              <th className="px-4 py-3">Khu vực kho</th>
              <th className="px-4 py-3">Giá bán</th>
              <th className="px-4 py-3 text-center">Tổng kho</th>
              <th className="px-4 py-3 text-center">Đã đặt</th>
              <th className="px-4 py-3 text-center">Sẵn sàng</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Điều chỉnh</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70">
            {cars.map((car) => {
              const avail = Math.max(0, (car.quantity || 0) - (car.reserved || 0));
              return (
                <tr key={car.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-[#0B1730]">
                    {car.brand} {car.model} <span className="font-normal text-slate-500">{car.variant}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-600">{car.vinPrefix}</td>
                  <td className="px-4 py-3 text-slate-600">{car.warehouseZone}</td>
                  <td className="px-4 py-3 text-[#9A7412] font-bold">{formatVnd(car.priceVnd)}</td>
                  <td className="px-4 py-3 text-center font-extrabold text-[#0B1730]">{car.quantity}</td>
                  <td className="px-4 py-3 text-center text-amber-600 font-semibold">{car.reserved}</td>
                  <td className="px-4 py-3 text-center font-extrabold text-emerald-600">{avail}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        car.stockStatus === 'Sắp hết hàng'
                          ? 'bg-amber-100 text-amber-700'
                          : car.stockStatus === 'Hết hàng sẵn sàng'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {car.stockStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => adjustStock(car, -1)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[#0B1730]"
                        title="Xuất kho 1 xe"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => adjustStock(car, 1)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-[#D4AF37] border border-slate-200 text-[#0B1730]"
                        title="Nhập kho 1 xe"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
