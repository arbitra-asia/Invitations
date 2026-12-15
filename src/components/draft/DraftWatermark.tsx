import React from 'react';

export const DraftWatermark: React.FC = () => (
  <div
    className="pointer-events-none fixed sm:absolute bottom-3 left-3 z-30 select-none no-print"
    aria-hidden="true"
  >
    <div className="border border-black/15 bg-white/88 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[#1C1826]/75 shadow-sm backdrop-blur-sm">
      Draft Preview · Arbitra
    </div>
  </div>
);
