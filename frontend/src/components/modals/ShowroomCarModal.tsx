import React, { useState } from 'react';
import { X, CarFront, Calendar, Phone, CheckCircle2, Fuel, Gauge, Users, Cog } from 'lucide-react';
import { api, formatVnd } from '../../api';
import { CampusCarInfo } from '../three/CampusCars';
import { Car } from '../../types';

interface ShowroomCarModalProps {
  car: CampusCarInfo | null;
  dbCar?: Car | null;
  onClose: () => void;
  onRefresh: () => void;
}

export const ShowroomCarModal: React.FC<ShowroomCarModalProps> = ({
  car,
  dbCar,
  onClose,
  onRefresh
}) => {
  const [bookingType, setBookingType] = useState<'test_drive' | 'consultation' | 'quote' | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState('2026-12-24 09:30');
  const [notes, setNotes] = useState('');
  const [doneMsg, setDoneMsg] = useState('');

  if (!car) return null;

  const qty = dbCar?.quantity ?? 4;
  const reserved = dbCar?.reserved ?? 1;
  const avail = Math.max(0, qty - reserved);

  const submitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingType || !name.trim() || !phone.trim()) return;
    await api.createBooking({
      customerName: name.trim(),
      phone: phone.trim(),
      carId: dbCar?.id || null,
      carName: `${car.brand} ${car.model}`,
      bookingType,
      preferredDate,
      notes
    });
    setDoneMsg(
      bookingType === 'test_drive'
        ? 'Đã đặt lịch lái thử thành công! Đã đồng bộ Phòng Tư Vấn.'
        : bookingType === 'quote'
        ? 'Đã gửi yêu cầu báo giá thành công!'
        : 'Đã đặt lịch tư vấn thành công!'
    );
    setBookingType(null);
    setName('');
    setPhone('');
    setNotes('');
    onRefresh();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070B14]/70 backdrop-blur-sm p-3 sm:p-6">
      <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-[#D4AF37]/70 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between bg-gradient-to-r from-[#071022] via-[#0B1F3A] to-[#1E293B] p-5 text-white">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#22D3EE]">
              <CarFront className="h-4 w-4 text-[#D4AF37]" />
              Showroom ANH TUẤN AUTO · {dbCar?.year || 2026}
            </div>
            <h2 className="mt-1 text-xl font-extrabold text-[#FDE68A]">
              {car.brand} {car.model}
            </h2>
            <p className="text-xs text-slate-300">{dbCar?.variant || car.variant || 'Phiên bản tiêu chuẩn cao cấp'}</p>
          </div>
          <button onClick={onClose} className="rounded-xl bg-white/10 p-2 hover:bg-white/20">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div>
              <div className="text-[11px] font-bold uppercase text-slate-500">Giá niêm yết</div>
              <div className="text-2xl font-extrabold text-[#9A7412]">{formatVnd(dbCar?.priceVnd || car.priceVnd)}</div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${avail > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                {avail > 0 ? `Còn ${avail} xe sẵn sàng giao` : 'Tạm hết xe sẵn'}
              </span>
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                <span className="h-3 w-3 rounded-full border border-slate-300" style={{ backgroundColor: car.color }} />
                {dbCar?.color || car.colorName || 'Màu trưng bày'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-xl border border-slate-200 p-3">
              <Fuel className="h-4 w-4 text-[#0284C7] mb-1" />
              <div className="text-[10px] text-slate-500 font-bold">Động cơ</div>
              <div className="font-bold text-[#0B1730]">{dbCar?.fuelType || 'Xăng / Hybrid'}</div>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <Gauge className="h-4 w-4 text-[#D4AF37] mb-1" />
              <div className="text-[10px] text-slate-500 font-bold">Công suất</div>
              <div className="font-bold text-[#0B1730]">{dbCar?.powerHp || 258} mã lực</div>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <Users className="h-4 w-4 text-emerald-600 mb-1" />
              <div className="text-[10px] text-slate-500 font-bold">Số chỗ</div>
              <div className="font-bold text-[#0B1730]">{dbCar?.seats || 5} chỗ</div>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <Cog className="h-4 w-4 text-slate-600 mb-1" />
              <div className="text-[10px] text-slate-500 font-bold">Hộp số</div>
              <div className="font-bold text-[#0B1730] truncate">{dbCar?.transmission || 'Tự động'}</div>
            </div>
          </div>

          {dbCar?.specs && (
            <div className="rounded-xl bg-[#FFFBEB] border border-[#D4AF37]/40 p-3 text-xs text-slate-700">
              <strong className="text-[#9A7412]">Trang bị nổi bật:</strong> {dbCar.specs}
            </div>
          )}

          {doneMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> {doneMsg}
            </div>
          )}

          {!bookingType ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button onClick={() => setBookingType('test_drive')} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B1730] px-3 py-2.5 text-xs font-bold text-[#FDE68A] hover:brightness-110">
                <Calendar className="h-3.5 w-3.5" /> Đặt lịch lái thử
              </button>
              <button onClick={() => setBookingType('consultation')} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-cyan-700">
                <Phone className="h-3.5 w-3.5" /> Đặt lịch tư vấn
              </button>
              <button onClick={() => setBookingType('quote')} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#D4AF37] px-3 py-2.5 text-xs font-bold text-[#0B1730] hover:brightness-105">
                Tạo báo giá xe
              </button>
            </div>
          ) : (
            <form onSubmit={submitBooking} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold uppercase text-[#0B1730]">
                  {bookingType === 'test_drive' ? 'Đăng ký lái thử' : bookingType === 'quote' ? 'Yêu cầu báo giá' : 'Đặt lịch tư vấn'}
                </h4>
                <button type="button" onClick={() => setBookingType(null)} className="text-[11px] font-bold text-slate-500">Hủy</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Họ tên khách hàng..." className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
                <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Số điện thoại..." className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
              </div>
              <input value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} placeholder="Thời gian mong muốn" className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
              <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ghi chú thêm..." className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
              <button type="submit" className="w-full rounded-xl bg-[#0B1730] py-2 text-xs font-bold text-[#FDE68A]">
                Xác nhận lưu vào hệ thống
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
