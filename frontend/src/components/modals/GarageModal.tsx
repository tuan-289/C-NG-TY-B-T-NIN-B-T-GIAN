import React, { useEffect, useState } from 'react';
import { X, Wrench, Package, Plus, Receipt, CheckCircle2 } from 'lucide-react';
import { api, formatVnd } from '../../api';
import { Customer, Employee, GaragePart, GarageServiceOrder, GarageStatus, GarageZoneType } from '../../types';

interface GarageModalProps {
  open: boolean;
  initialOrderId?: string | null;
  customers: Customer[];
  employees: Employee[];
  onClose: () => void;
  onRefresh: () => void;
}

const GARAGE_STATUSES: GarageStatus[] = [
  'Chờ tiếp nhận',
  'Đang kiểm tra',
  'Chờ duyệt báo giá',
  'Đang sửa chữa',
  'Đang bảo dưỡng',
  'Đang chăm sóc xe',
  'Chờ kiểm tra cuối',
  'Hoàn thành',
  'Đã bàn giao'
];

const GARAGE_ZONES: Array<{ id: GarageZoneType; label: string }> = [
  { id: 'reception', label: '1. Tiếp nhận xe' },
  { id: 'inspection', label: '2. Kiểm tra tổng quát' },
  { id: 'repair', label: '3. Sửa chữa' },
  { id: 'maintenance', label: '4. Bảo dưỡng định kỳ' },
  { id: 'detailing', label: '5. Chăm sóc / Rửa xe' },
  { id: 'parts', label: '6. Khu phụ tùng' },
  { id: 'qc', label: '7. Kiểm tra cuối' },
  { id: 'handover', label: '8. Bàn giao xe' }
];

export const GarageModal: React.FC<GarageModalProps> = ({
  open,
  initialOrderId,
  customers,
  employees,
  onClose,
  onRefresh
}) => {
  const [tab, setTab] = useState<'orders' | 'parts'>('orders');
  const [orders, setOrders] = useState<GarageServiceOrder[]>([]);
  const [parts, setParts] = useState<GaragePart[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [msg, setMsg] = useState('');

  // New Service Order form
  const [customerId, setCustomerId] = useState('');
  const [carModel, setCarModel] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [zoneType, setZoneType] = useState<GarageZoneType>('reception');
  const [condition, setCondition] = useState('');
  const [workItems, setWorkItems] = useState('');
  const [cost, setCost] = useState('2500000');
  const [techId, setTechId] = useState('emp-alex');

  const load = async () => {
    const [o, p] = await Promise.all([api.getGarageOrders(), api.getGarageParts()]);
    setOrders(o);
    setParts(p);
    if (!customerId && customers[0]) setCustomerId(customers[0].id);
  };

  useEffect(() => {
    if (open) {
      setTab('orders');
      load();
    }
  }, [open, initialOrderId]);

  if (!open) return null;

  const flash = (text: string) => {
    setMsg(text);
    setTimeout(() => setMsg(''), 3500);
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!carModel.trim()) return;
    await api.createGarageOrder({
      customerId,
      carModel: carModel.trim(),
      plateNumber: plateNumber.trim() || '30H-888.66',
      bayName: GARAGE_ZONES.find((z) => z.id === zoneType)?.label || 'Khoang tiếp nhận',
      zoneType,
      initialCondition: condition,
      workItems,
      technicianId: techId,
      estimatedCostVnd: Number(cost)
    });
    setCarModel('');
    setPlateNumber('');
    setCondition('');
    setWorkItems('');
    setShowNew(false);
    flash('Đã tạo phiếu tiếp nhận xe & đồng bộ lịch bảo dưỡng.');
    await load();
    onRefresh();
  };

  const handleStatusChange = async (id: string, status: GarageStatus) => {
    await api.updateGarageOrder(id, { status });
    flash(`Đã cập nhật trạng thái -> ${status}`);
    await load();
    onRefresh();
  };

  const handleInvoice = async (order: GarageServiceOrder) => {
    const res = await api.createGarageInvoice(order.id, order.estimatedCostVnd);
    flash(`Đã xuất hóa đơn ${res.txCode} (${formatVnd(res.amount)}) & ghi doanh thu kế toán!`);
    await load();
    onRefresh();
  };

  const handlePartQty = async (part: GaragePart, delta: number) => {
    await api.updateGaragePartQty(part.id, Math.max(0, part.quantity + delta));
    await load();
  };

  const totalServiceRev = orders
    .filter((o) => o.invoiceCreated)
    .reduce((s, o) => s + (o.finalCostVnd || o.estimatedCostVnd), 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070B14]/75 backdrop-blur-sm p-3 sm:p-6">
      <div className="flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-cyan-500/60 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#071022] via-[#0C3547] to-[#0F766E] px-5 py-4 text-white">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
              <Wrench className="h-3.5 w-3.5" /> Tòa nhà riêng biệt · 8 Khu chức năng dịch vụ
            </div>
            <h2 className="text-lg font-extrabold text-white">ANH TUẤN AUTO SERVICE CENTER (GARA Ô TÔ)</h2>
          </div>
          <div className="flex items-center gap-2">
            {msg && <span className="rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-200">{msg}</span>}
            <button onClick={() => setShowNew((v) => !v)} className="inline-flex items-center gap-1.5 rounded-xl bg-[#FDE68A] px-3 py-1.5 text-xs font-bold text-[#0B1730]">
              <Plus className="h-3.5 w-3.5" /> Tiếp nhận xe mới
            </button>
            <button onClick={onClose} className="rounded-xl bg-white/10 p-2 hover:bg-white/20">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Sub-toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-2.5">
          <div className="flex gap-2">
            <button
              onClick={() => setTab('orders')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                tab === 'orders' ? 'bg-[#0B1730] text-[#FDE68A]' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              <Wrench className="h-3.5 w-3.5" /> Phiếu sửa chữa & Bảo dưỡng ({orders.length})
            </button>
            <button
              onClick={() => setTab('parts')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                tab === 'parts' ? 'bg-[#0B1730] text-[#FDE68A]' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              <Package className="h-3.5 w-3.5" /> Kho phụ tùng ({parts.length})
            </button>
          </div>
          <div className="text-xs font-bold text-slate-700">
            Doanh thu dịch vụ đã xuất HĐ: <span className="text-emerald-700">{formatVnd(totalServiceRev)}</span>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {showNew && (
            <form onSubmit={handleCreateOrder} className="rounded-2xl border border-cyan-300 bg-cyan-50/70 p-4 space-y-3">
              <h3 className="text-xs font-extrabold uppercase text-cyan-900">Tạo phiếu tiếp nhận xe mới</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs">
                  {customers.map((c) => <option key={c.id} value={c.id}>{c.fullName} ({c.phone})</option>)}
                </select>
                <input value={carModel} onChange={(e) => setCarModel(e.target.value)} placeholder="Dòng xe (vd: Mercedes GLC 300)" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
                <input value={plateNumber} onChange={(e) => setPlateNumber(e.target.value)} placeholder="Biển số (vd: 30K-123.45)" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
                <select value={zoneType} onChange={(e) => setZoneType(e.target.value as GarageZoneType)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs">
                  {GARAGE_ZONES.map((z) => <option key={z.id} value={z.id}>{z.label}</option>)}
                </select>
                <select value={techId} onChange={(e) => setTechId(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs">
                  {employees.map((e) => <option key={e.id} value={e.id}>KTV: {e.name}</option>)}
                </select>
                <input value={cost} onChange={(e) => setCost(e.target.value)} type="number" placeholder="Báo giá dự kiến (VNĐ)" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
              </div>
              <input value={condition} onChange={(e) => setCondition(e.target.value)} placeholder="Tình trạng xe ban đầu..." className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
              <input value={workItems} onChange={(e) => setWorkItems(e.target.value)} placeholder="Hạng mục bảo dưỡng/sửa chữa..." className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
              <button type="submit" className="rounded-xl bg-[#0B1730] px-4 py-2 text-xs font-bold text-[#FDE68A]">Tạo phiếu & Chuyển vào khoang</button>
            </form>
          )}

          {tab === 'orders' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {orders.map((o) => {
                const highlighted = initialOrderId === o.id;
                let items: string[] = [];
                try { items = JSON.parse(o.workItemsJson || '[]'); } catch { items = []; }
                return (
                  <div
                    key={o.id}
                    className={`rounded-2xl border p-4 space-y-2.5 transition ${
                      highlighted ? 'border-[#D4AF37] bg-[#FFFBEB] ring-2 ring-[#D4AF37]/40' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-bold text-cyan-700">{o.orderCode} · {o.bayName}</div>
                        <h3 className="text-sm font-extrabold text-[#0B1730]">{o.carModel} <span className="text-slate-500">({o.plateNumber})</span></h3>
                        <div className="text-[11px] text-slate-600">Khách: {o.customerName || 'Khách hàng'} · KTV: {o.technicianName || 'Alex'}</div>
                      </div>
                      <span className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-extrabold text-[#0B1730]">{o.progress}%</span>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div className="h-full bg-gradient-to-r from-cyan-500 to-emerald-500" style={{ width: `${o.progress}%` }} />
                    </div>

                    {o.initialCondition && <p className="text-[11px] text-slate-600">{o.initialCondition}</p>}
                    {items.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {items.map((it, idx) => (
                          <span key={idx} className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">• {it}</span>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <select
                        value={o.status}
                        onChange={(e) => handleStatusChange(o.id, e.target.value as GarageStatus)}
                        className="rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-bold"
                      >
                        {GARAGE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-[#9A7412]">{formatVnd(o.finalCostVnd || o.estimatedCostVnd)}</span>
                        {o.invoiceCreated ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2 py-1 text-[10px] font-bold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" /> Đã xuất HĐ
                          </span>
                        ) : (
                          <button
                            onClick={() => handleInvoice(o)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0B1730] px-2.5 py-1 text-[11px] font-bold text-[#FDE68A]"
                          >
                            <Receipt className="h-3 w-3" /> Xuất HĐ
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-[11px] uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-2">Mã VT</th>
                    <th className="px-3 py-2">Tên phụ tùng</th>
                    <th className="px-3 py-2">Nhóm</th>
                    <th className="px-3 py-2">Đơn giá</th>
                    <th className="px-3 py-2">Tồn kho</th>
                    <th className="px-3 py-2">Điều chỉnh</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {parts.map((pt) => {
                    const low = pt.quantity <= pt.minStock;
                    return (
                      <tr key={pt.id}>
                        <td className="px-3 py-2 font-bold">{pt.partCode}</td>
                        <td className="px-3 py-2 font-semibold text-[#0B1730]">{pt.name}</td>
                        <td className="px-3 py-2 text-slate-600">{pt.category}</td>
                        <td className="px-3 py-2 font-bold text-[#9A7412]">{formatVnd(pt.unitPriceVnd)}</td>
                        <td className="px-3 py-2">
                          <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${low ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                            {pt.quantity} {low ? '(Sắp hết)' : ''}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex gap-1">
                            <button onClick={() => handlePartQty(pt, -1)} className="rounded bg-slate-200 px-2 py-0.5 font-bold">-</button>
                            <button onClick={() => handlePartQty(pt, 5)} className="rounded bg-[#0B1730] px-2 py-0.5 font-bold text-[#FDE68A]">+5</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
