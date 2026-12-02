import React, { useState } from 'react';
import { ArrowRight, Loader2, Smartphone, Wifi, WifiOff } from 'lucide-react';
import { normalizeJoinCode } from '@shared/index';
import { isSupabaseConfigured } from '../lib/supabase';

interface JoinScreenProps {
  initialCode?: string;
  loading: boolean;
  error: string | null;
  onJoin: (code: string) => void;
}

export const JoinScreen: React.FC<JoinScreenProps> = ({
  initialCode = '',
  loading,
  error,
  onJoin,
}) => {
  const [code, setCode] = useState(() => normalizeJoinCode(initialCode));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeJoinCode(code);
    if (cleaned.length < 4) return;
    onJoin(cleaned);
  };

  return (
    <div className="flex h-[100dvh] flex-col items-center justify-center bg-slate-950 px-6 text-white">
      <div className="w-full max-w-sm space-y-6">
        {/* Brand */}
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-400/30">
            <Smartphone className="h-7 w-7" />
          </div>
          <h1 className="mt-3 text-xl font-black tracking-tight">
            IBASI <span className="text-sky-400">Remote</span>
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Alat bantu input cepat skor &amp; foul tersinkron ke laptop
          </p>
        </div>

        {/* Form Kode Pertandingan */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl"
        >
          <label
            htmlFor="join-code-input"
            className="block text-center text-[11px] font-bold uppercase tracking-widest text-slate-400"
          >
            Masukkan Kode Pertandingan
          </label>
          <input
            id="join-code-input"
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="characters"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(normalizeJoinCode(e.target.value))}
            placeholder="K7M4P2"
            className="mt-3 w-full rounded-xl border-2 border-slate-700 bg-slate-950 px-4 py-3.5 text-center font-mono text-3xl font-black tracking-[0.28em] text-white placeholder:text-slate-700 focus:border-sky-400 focus:outline-none"
          />

          {error && (
            <div className="mt-3 rounded-lg bg-rose-500/15 px-3 py-2 text-center text-xs font-semibold text-rose-300 ring-1 ring-rose-500/30">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || code.length < 4}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 py-3.5 text-sm font-black text-slate-950 shadow-lg shadow-sky-500/20 transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Menghubungkan...
              </>
            ) : (
              <>
                Hubungkan ke Pertandingan
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {/* Status Supabase */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
          {isSupabaseConfigured ? (
            <>
              <Wifi className="h-3.5 w-3.5 text-emerald-400" />
              <span>Supabase Realtime siap digunakan</span>
            </>
          ) : (
            <>
              <WifiOff className="h-3.5 w-3.5 text-amber-400" />
              <span>Mode lokal (isi mobile/.env untuk sinkron lintas HP-Laptop)</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
