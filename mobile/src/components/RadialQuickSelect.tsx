import React from 'react';

export interface RadialOption {
  id: string;
  label: string; // misal "7" atau "C1"
  sublabel?: string; // misal nama singkat / "F4" / "DQ"
  disabled?: boolean;
  tone?: 'default' | 'warning' | 'danger' | 'staff';
}

export interface RadialGeometry {
  cx: number;
  cy: number;
  outerRadius: number;
  badgeRadius: number;
  deadZone: number;
}

export function getRadialGeometry(viewportW: number, viewportH: number): RadialGeometry {
  const minDim = Math.min(viewportW, viewportH);
  const outerRadius = Math.max(104, Math.min(132, Math.round(minDim * 0.33)));
  const badgeRadius = outerRadius <= 112 ? 22 : 25;
  return {
    cx: viewportW / 2,
    cy: Math.max(outerRadius + 46, Math.min(viewportH * 0.42, viewportH - outerRadius - 140)),
    outerRadius,
    badgeRadius,
    deadZone: 26,
  };
}

/**
 * Menghitung posisi (x, y) tiap item melingkar mulai dari jam 12 (-90°) searah jarum jam.
 */
export function getOptionPosition(
  index: number,
  total: number,
  geo: RadialGeometry
): { x: number; y: number; angleRad: number } {
  const step = (Math.PI * 2) / Math.max(1, total);
  const angleRad = -Math.PI / 2 + index * step;
  return {
    x: geo.cx + Math.cos(angleRad) * geo.outerRadius,
    y: geo.cy + Math.sin(angleRad) * geo.outerRadius,
    angleRad,
  };
}

/**
 * Menentukan item terpilih berdasarkan:
 * 1) Dead zone (< 26px dari titik awal sentuh) -> null (BATAL)
 * 2) Jika jari berada tepat di atas salah satu lingkaran badge -> langsung pilih badge tsb
 * 3) Selain itu, gunakan sudut arah geser (PUBG flick-and-release) dari titik awal sentuh
 */
export function resolveRadialSelection(
  options: RadialOption[],
  originX: number,
  originY: number,
  pointerX: number,
  pointerY: number,
  geo: RadialGeometry
): RadialOption | null {
  if (options.length === 0) return null;

  const dxOrigin = pointerX - originX;
  const dyOrigin = pointerY - originY;
  const distFromOrigin = Math.hypot(dxOrigin, dyOrigin);

  // Dead zone di titik awal jari: melepas di sini membatalkan aksi
  if (distFromOrigin < geo.deadZone) {
    return null;
  }

  // Cek apakah jari tepat berada di atas salah satu badge visual di layar
  let closestDirect: { opt: RadialOption; dist: number } | null = null;
  for (let i = 0; i < options.length; i++) {
    const pos = getOptionPosition(i, options.length, geo);
    const d = Math.hypot(pointerX - pos.x, pointerY - pos.y);
    if (d <= geo.badgeRadius + 10 && (!closestDirect || d < closestDirect.dist)) {
      closestDirect = { opt: options[i], dist: d };
    }
  }
  if (closestDirect) {
    return closestDirect.opt;
  }

  // PUBG-style angle flick dari titik awal sentuh
  const step = (Math.PI * 2) / options.length;
  // Geser sudut agar 0 rad = jam 12 (-PI/2)
  let normalized = Math.atan2(dyOrigin, dxOrigin) + Math.PI / 2 + step / 2;
  normalized = ((normalized % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const idx = Math.floor(normalized / step) % options.length;
  return options[idx] ?? null;
}

interface RadialQuickSelectProps {
  actionTitle: string;
  actionSubtitle: string;
  accentClass: string;
  options: RadialOption[];
  originX: number;
  originY: number;
  pointerX: number;
  pointerY: number;
  selectedOption: RadialOption | null;
  geo: RadialGeometry;
}

export const RadialQuickSelect: React.FC<RadialQuickSelectProps> = ({
  actionTitle,
  actionSubtitle,
  accentClass,
  options,
  originX,
  originY,
  pointerX,
  pointerY,
  selectedOption,
  geo,
}) => {
  const dx = pointerX - originX;
  const dy = pointerY - originY;
  const dist = Math.hypot(dx, dy);
  const clampedJoystick = Math.min(dist, 34);
  const joyX = dist > 0 ? (dx / dist) * clampedJoystick : 0;
  const joyY = dist > 0 ? (dy / dist) * clampedJoystick : 0;

  const selectedIndex = selectedOption
    ? options.findIndex((o) => o.id === selectedOption.id)
    : -1;

  // Buat path SVG wedge untuk highlight potongan terpilih
  let wedgePath = '';
  if (selectedIndex >= 0 && options.length > 0) {
    const step = (Math.PI * 2) / options.length;
    const startAngle = -Math.PI / 2 + selectedIndex * step - step / 2;
    const endAngle = startAngle + step;
    const innerR = 46;
    const outerR = geo.outerRadius + geo.badgeRadius + 6;
    const x1 = geo.cx + Math.cos(startAngle) * outerR;
    const y1 = geo.cy + Math.sin(startAngle) * outerR;
    const x2 = geo.cx + Math.cos(endAngle) * outerR;
    const y2 = geo.cy + Math.sin(endAngle) * outerR;
    const x3 = geo.cx + Math.cos(endAngle) * innerR;
    const y3 = geo.cy + Math.sin(endAngle) * innerR;
    const x4 = geo.cx + Math.cos(startAngle) * innerR;
    const y4 = geo.cy + Math.sin(startAngle) * innerR;
    const largeArc = step > Math.PI ? 1 : 0;
    wedgePath = [
      `M ${x1} ${y1}`,
      `A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2} ${y2}`,
      `L ${x3} ${y3}`,
      `A ${innerR} ${innerR} 0 ${largeArc} 0 ${x4} ${y4}`,
      'Z',
    ].join(' ');
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-[2px]">
      {/* Banner instruksi atas */}
      <div className="absolute top-3 left-0 right-0 flex justify-center px-4">
        <div className="rounded-full bg-slate-900/90 px-3.5 py-1 text-[11px] font-semibold text-slate-200 ring-1 ring-white/15">
          {selectedOption
            ? 'Lepas jari untuk input • Geser ke tengah untuk batal'
            : 'Geser jari ke arah nomor tujuan lalu lepas'}
        </div>
      </div>

      {/* SVG Ring & Highlight Wedge */}
      <svg className="absolute inset-0 h-full w-full">
        {/* Ring latar belakang */}
        <circle
          cx={geo.cx}
          cy={geo.cy}
          r={geo.outerRadius + geo.badgeRadius + 6}
          fill="rgba(15, 23, 42, 0.72)"
          stroke="rgba(148, 163, 184, 0.25)"
          strokeWidth={1.5}
        />
        <circle
          cx={geo.cx}
          cy={geo.cy}
          r={46}
          fill="rgba(15, 23, 42, 0.95)"
          stroke="rgba(148, 163, 184, 0.35)"
          strokeWidth={1.5}
        />

        {/* Wedge sektor aktif */}
        {wedgePath && (
          <path
            d={wedgePath}
            fill="rgba(56, 189, 248, 0.24)"
            stroke="rgba(56, 189, 248, 0.7)"
            strokeWidth={1.5}
          />
        )}

        {/* Garis arah flick halus dari titik sentuh */}
        {dist >= 10 && (
          <line
            x1={originX}
            y1={originY}
            x2={originX + joyX * 1.4}
            y2={originY + joyY * 1.4}
            stroke="rgba(255,255,255,0.45)"
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        )}
        <circle
          cx={originX}
          cy={originY}
          r={geo.deadZone}
          fill="rgba(255,255,255,0.06)"
          stroke="rgba(255,255,255,0.22)"
          strokeDasharray="4 4"
        />
        <circle
          cx={originX + joyX}
          cy={originY + joyY}
          r={9}
          fill={selectedOption ? '#38bdf8' : '#94a3b8'}
        />
      </svg>

      {/* Lingkaran Tengah (Preview Pilihan atau BATAL) */}
      <div
        style={{
          left: geo.cx,
          top: geo.cy,
          width: 92,
          height: 92,
        }}
        className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center rounded-full text-center"
      >
        <span
          className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wide ${accentClass}`}
        >
          {actionTitle}
        </span>
        {selectedOption ? (
          <>
            <span className="mt-0.5 text-2xl font-black leading-none text-white">
              {selectedOption.label}
            </span>
            {selectedOption.sublabel && (
              <span className="mt-0.5 max-w-[78px] truncate text-[9px] font-semibold text-sky-300">
                {selectedOption.sublabel}
              </span>
            )}
          </>
        ) : (
          <>
            <span className="mt-1 text-xs font-extrabold text-slate-400">BATAL</span>
            <span className="max-w-[78px] truncate text-[9px] text-slate-500">
              {actionSubtitle}
            </span>
          </>
        )}
      </div>

      {/* Badge Pilihan Melingkar */}
      {options.map((opt, idx) => {
        const pos = getOptionPosition(idx, options.length, geo);
        const isSelected = selectedOption?.id === opt.id;
        const size = geo.badgeRadius * 2;

        let toneClasses = 'bg-slate-800 text-white border-slate-600';
        if (opt.tone === 'staff') {
          toneClasses = 'bg-purple-900/90 text-purple-100 border-purple-400/60';
        } else if (opt.tone === 'danger' || opt.disabled) {
          toneClasses = 'bg-rose-950/90 text-rose-300 border-rose-500/60 opacity-75';
        } else if (opt.tone === 'warning') {
          toneClasses = 'bg-amber-950/90 text-amber-200 border-amber-400/60';
        }

        if (isSelected) {
          toneClasses =
            'bg-sky-400 text-slate-950 border-white scale-115 shadow-[0_0_20px_rgba(56,189,248,0.75)]';
        }

        return (
          <div
            key={opt.id}
            style={{
              left: pos.x,
              top: pos.y,
              width: size,
              height: size,
            }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center rounded-full border-2 transition-transform duration-75 ${toneClasses}`}
          >
            <span className="text-sm font-black leading-none">{opt.label}</span>
            {opt.sublabel && (
              <span
                className={`mt-0.5 max-w-[40px] truncate text-[8px] font-bold leading-none ${
                  isSelected ? 'text-slate-900' : 'text-slate-300'
                }`}
              >
                {opt.sublabel}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};
