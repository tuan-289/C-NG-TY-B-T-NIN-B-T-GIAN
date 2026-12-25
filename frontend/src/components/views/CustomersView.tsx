import React, { useState } from 'react';
import { UserPlus, FileSpreadsheet, Wrench, Star } from 'lucide-react';
import { api, formatVnd } from '../../api';
import { Car, Customer, Employee, MaintenanceSchedule, Order } from '../../types';

interface CustomersViewProps {
  customers: Customer[];
  orders: Order[];
  maintenance: MaintenanceSchedule[];
  cars: Car[];
  employees: Employee[];
  onRefresh: () => Promise<void>;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  customers,
  orders,
  maintenance,
  cars,
  onRefresh
}) => {
  const [tab, setTab] = useState<'customers' | 'orders' | 'maintenance'>('customers');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [interestModel, setInterestModel] = useState('VinFast VF 8');
  const [budgetVnd, setBudgetVnd] = useState('1500000000');

  const [orderCustomerId, setOrderCustomerId] = useState(customers[0]?.id || 'cus-01');
  const [orderCarId, setOrderCarId] = useState(cars[0]?.id || 'car-vf9');
  const [discountVnd, setDiscountVnd] = useState('20000000');

  const [mntCustomerId, setMntCustomerId] = useState(customers[0]?.id || 'cus-01');
  const [mntCarModel, setMntCarModel] = useState('VinFast VF 8');
  const [mntPlate, setMntPlate] = useState('30K-999.88');
  const [mntService, setMntService] = useState('Bảo dưỡng định kỳ 10.000 km');

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) return;
    await api.createCustomer({ fullName, phone, interestModel, budgetVnd: Number(budgetVnd) });
    setFullName('');
    setPhone('');
    await onRefresh();
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createOrder({
      customerId: orderCustomerId,
      carId: orderCarId,
      discountVnd: Number(discountVnd),
      status: 'Đã báo giá'
    });
    await onRefresh();
  };

  const handleCreateMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createMaintenance({
      customerId: mntCustomerId,
      carModel: mntCarModel,
      plateNumber: mntPlate,
      serviceType: mntService
    });
    await onRefresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#0B1730]">Khách hàng, Báo giá & Bảo dưỡng Ô tô</h1>
          <p className="text-xs text-slate-600">
            Tiếp nhận khách hàng, lập báo giá / đơn hàng mô phỏng (không thanh toán thực) và quản lý lịch bảo dưỡng kỹ thuật.
          </p>
        </div>
        <div className="flex gap-2">
          {(
            [
              ['customers', `Khách hàng (${customers.length})`],
              ['orders', `Báo giá & Đơn hàng (${orders.length})`],
              ['maintenance', `Lịch bảo dưỡng (${maintenance.length})`]
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                tab === k
                  ? 'bg-[#0B1730] text-[#F3D46B] border-[#D4AF37]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#D4AF37]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {tab === 'customers' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddCustomer}
            className="rounded-2xl bg-white border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-5 gap-3 shadow-sm"
          >
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Họ tên khách hàng..."
              className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Số điện thoại..."
              className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
            />
            <input
              value={interestModel}
              onChange={(e) => setInterestModel(e.target.value)}
              placeholder="Mẫu xe quan tâm..."
              className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
            />
            <input
              type="number"
              value={budgetVnd}
              onChange={(e) => setBudgetVnd(e.target.value)}
              placeholder="Ngân sách (VNĐ)"
              className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E8C55A] text-[#0B1730] font-extrabold text-xs py-2"
            >
              <UserPlus className="h-4 w-4" />
              Tiếp nhận khách
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {customers.map((c) => (
              <div key={c.id} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2 shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0B1730]">{c.fullName}</h3>
                    <p className="text-[11px] text-slate-500">
                      {c.phone} · {c.city}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D4AF37]/20 text-[#9A7412]">
                    {c.stage}
                  </span>
                </div>
                <div className="text-xs text-slate-700">
                  Quan tâm: <strong className="text-[#0B1730]">{c.interestModel}</strong> · Ngân sách:{' '}
                  <strong className="text-[#9A7412]">{formatVnd(c.budgetVnd)}</strong>
                </div>
                <p className="text-[11px] text-slate-500">{c.notes}</p>
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Phụ trách: <strong className="text-[#0B1730]">{c.assignedName}</strong></span>
                  <span className="flex items-center gap-1 text-amber-500 font-bold">
                    <Star className="h-3 w-3 fill-amber-500" />
                    {c.satisfaction}/5
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateOrder}
            className="rounded-2xl bg-white border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-4 gap-3 shadow-sm"
          >
            <select
              value={orderCustomerId}
              onChange={(e) => setOrderCustomerId(e.target.value)}
              className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName}
                </option>
              ))}
            </select>
            <select
              value={orderCarId}
              onChange={(e) => setOrderCarId(e.target.value)}
              className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
            >
              {cars.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.brand} {c.model} ({formatVnd(c.priceVnd)})
                </option>
              ))}
            </select>
            <input
              type="number"
              value={discountVnd}
              onChange={(e) => setDiscountVnd(e.target.value)}
              placeholder="Ưu đãi / Giảm giá (VNĐ)"
              className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E8C55A] text-[#0B1730] font-extrabold text-xs py-2"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Lập báo giá mô phỏng
            </button>
          </form>

          <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Mã đơn</th>
                  <th className="px-4 py-3">Khách hàng</th>
                  <th className="px-4 py-3">Mẫu xe</th>
                  <th className="px-4 py-3">NV Bán hàng</th>
                  <th className="px-4 py-3">Giá báo</th>
                  <th className="px-4 py-3">Ưu đãi</th>
                  <th className="px-4 py-3">Tổng cộng</th>
                  <th className="px-4 py-3">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-mono font-bold text-[#9A7412]">{o.orderCode}</td>
                    <td className="px-4 py-3 text-[#0B1730] font-bold">{o.customerName}</td>
                    <td className="px-4 py-3 text-slate-700">{o.carName}</td>
                    <td className="px-4 py-3 text-slate-700">{o.salesName}</td>
                    <td className="px-4 py-3 text-slate-700">{formatVnd(o.quotedPriceVnd)}</td>
                    <td className="px-4 py-3 text-emerald-600 font-semibold">-{formatVnd(o.discountVnd)}</td>
                    <td className="px-4 py-3 font-extrabold text-[#0B1730]">{formatVnd(o.totalVnd)}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-700">
                        {o.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'maintenance' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateMaintenance}
            className="rounded-2xl bg-white border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-5 gap-3 shadow-sm"
          >
            <select
              value={mntCustomerId}
              onChange={(e) => setMntCustomerId(e.target.value)}
              className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName}
                </option>
              ))}
            </select>
            <input
              value={mntCarModel}
              onChange={(e) => setMntCarModel(e.target.value)}
              placeholder="Mẫu xe..."
              className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
            />
            <input
              value={mntPlate}
              onChange={(e) => setMntPlate(e.target.value)}
              placeholder="Biển số..."
              className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
            />
            <input
              value={mntService}
              onChange={(e) => setMntService(e.target.value)}
              placeholder="Hạng mục bảo dưỡng..."
              className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E8C55A] text-[#0B1730] font-extrabold text-xs py-2"
            >
              <Wrench className="h-4 w-4" />
              Đặt lịch (Alex)
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {maintenance.map((m) => (
              <div key={m.id} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#9A7412]">{m.carModel}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-[#0B1730] border border-slate-200">
                    {m.plateNumber}
                  </span>
                </div>
                <p className="text-xs font-bold text-[#0B1730]">{m.serviceType}</p>
                <p className="text-[11px] text-slate-600">{m.diagnosticNote}</p>
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-600">
                  <span>Khách: {m.customerName} · KTV: {m.technicianName}</span>
                  <span className="font-bold text-emerald-600">{m.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
