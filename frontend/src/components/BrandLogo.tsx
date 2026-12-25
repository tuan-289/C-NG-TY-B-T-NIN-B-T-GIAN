import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  darkText?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, darkText = true }) => {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#132548] via-[#0B1730] to-[#070B14] border border-[#D4AF37]/70 shadow-[0_4px_14px_rgba(11,23,48,0.22)]">
        <svg viewBox="0 0 64 64" className="h-8 w-8" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M8 38C12 29 22 21 35 21C44 21 51 25 56 32L58 37H50"
            stroke="#D4AF37"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="40" r="4" stroke="#F8FAFC" strokeWidth="2.2" fill="#0B1730" />
          <circle cx="46" cy="40" r="4" stroke="#F8FAFC" strokeWidth="2.2" fill="#0B1730" />
          <text
            x="22"
            y="36"
            fill="#FFFFFF"
            fontFamily="Inter, sans-serif"
            fontWeight="800"
            fontSize="15"
            letterSpacing="-0.5"
          >
            AT
          </text>
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className={`text-sm font-extrabold tracking-wider ${darkText ? 'text-[#0B1730]' : 'text-white'}`}>
              ANH TUẤN
            </span>
            <span className="rounded bg-[#D4AF37]/20 px-1.5 py-0.5 text-[10px] font-bold tracking-widest text-[#9A7412] border border-[#D4AF37]/50">
              AUTO
            </span>
          </div>
          <p className="truncate text-[10px] font-medium tracking-wide text-slate-500">
            Dẫn đầu hành trình – Kiến tạo tương lai
          </p>
        </div>
      )}
    </div>
  );
};
