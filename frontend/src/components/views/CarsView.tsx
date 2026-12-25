import React, { useState } from 'react';
import { Car as CarIcon, Plus, Gauge, Users, Fuel } from 'lucide-react';
import { api, formatVnd } from '../../api';
import { Car } from '../../types';

interface CarsViewProps {
  cars: Car[];
  onRefresh: () => Promise<void>;
}

export const CarsView: React.FC<CarsViewProps> = ({ cars, onRefresh }) => {
  const [showAdd, setShowAdd] = useState(false);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [variant, setVariant] = useState('');
  const [category, setCategory] = useState('SUV');
  const [priceVnd, setPriceVnd] = useState('1450000000');
  const [quantity] = useState('4');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brand.trim() || !model.trim()) return;
    await api.createCar({
      brand: brand.trim(),
      model: model.trim(),
      variant: variant.trim() || 'Luxury',
      category,
      priceVnd: Number(priceVnd),
      quantity: Number(quantity)
    });
    setBrand('');
    setModel('');
    setVariant('');
    setShowAdd(false);
    await onRefresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#0B1730]">Quản lý Danh mục Ô tô & Giá bán mẫu</h1>
          <p className="text-xs text-slate-600">
            Danh mục các thương hiệu, dòng xe, thông số kỹ thuật và giá niêm yết mô phỏng tại ANH TUẤN AUTO.
          </p>
        </div>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E8C55A] text-[#0B1730] px-4 py-2 text-xs font-extrabold shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Thêm dòng xe mới
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl bg-white border border-[#D4AF37]/50 p-4 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 shadow-sm"
        >
          <input
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="Thương hiệu (VD: Lexus)"
            className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
          />
          <input
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="Dòng xe (VD: RX 350)"
            className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
          />
          <input
            value={variant}
            onChange={(e) => setVariant(e.target.value)}
            placeholder="Phiên bản"
            className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
          />
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Phân khúc"
            className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
          />
          <input
            type="number"
            value={priceVnd}
            onChange={(e) => setPriceVnd(e.target.value)}
            placeholder="Giá bán (VNĐ)"
            className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-[#0B1730]"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#0B1730] text-[#F3D46B] font-extrabold text-xs py-2"
          >
            Lưu mẫu xe
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {cars.map((car) => (
          <div
            key={car.id}
            className="rounded-2xl bg-white border border-slate-200 hover:border-[#D4AF37] p-4 flex flex-col justify-between gap-3 transition shadow-sm"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#9A7412]">
                  {car.brand} · {car.year}
                </span>
                <span className="h-4 w-4 rounded-full border border-slate-300 shadow-inner" style={{ backgroundColor: car.hexColor }} />
              </div>
              <h3 className="text-base font-extrabold text-[#0B1730]">
                {car.model} <span className="text-xs font-medium text-slate-500">{car.variant}</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">{car.category} · {car.color}</p>

              <div className="mt-3 grid grid-cols-3 gap-1.5 text-[11px]">
                <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-2 text-center">
                  <Gauge className="h-3.5 w-3.5 text-[#D4AF37] mx-auto mb-0.5" />
                  <span className="text-[#0B1730] font-bold">{car.powerHp} HP</span>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-2 text-center">
                  <Users className="h-3.5 w-3.5 text-sky-600 mx-auto mb-0.5" />
                  <span className="text-[#0B1730] font-bold">{car.seats} chỗ</span>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-2 text-center">
                  <Fuel className="h-3.5 w-3.5 text-emerald-600 mx-auto mb-0.5" />
                  <span className="text-[#0B1730] font-bold truncate block">{car.fuelType}</span>
                </div>
              </div>

              <p className="mt-2.5 text-[11px] text-slate-600 line-clamp-2">{car.specs}</p>
            </div>

            <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-[10px] text-slate-500">Giá niêm yết mẫu</div>
                <div className="text-sm font-extrabold text-[#9A7412]">{formatVnd(car.priceVnd)}</div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-[#0B1730] border border-slate-200">
                <CarIcon className="h-3 w-3 text-[#D4AF37]" />
                Tồn: {car.quantity ?? 0}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
