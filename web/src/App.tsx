import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  FileText,
  FolderOpen,
  LogOut,
  PlayCircle,
  Plus,
  Printer,
  RefreshCw,
  Settings2,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import {
  applyRemoteAction,
  createEmptyMatch,
  ensureJoinCode,
  formatRemoteActionLabel,
  generateJoinCode,
  getEffectiveRuleSet,
  getPeriodLabel,
  startMatch,
  type MatchState,
  type MatchSummary,
  type RemoteActionEnvelope,
  type RuleSet,
} from '@shared/index';
import {
  deleteMatch,
  listMatches,
  loadMatch,
  saveMatch,
} from './lib/matchStorage';
import {
  createHostRealtimeSync,
  type HostSyncController,
} from './lib/realtimeSync';
import { isSupabaseConfigured } from './lib/supabase';
import { MatchSetupView } from './components/MatchSetupView';
import { LiveConsoleView } from './components/LiveConsoleView';
import { FibaScoresheet } from './components/FibaScoresheet';
import { LoginPage } from './components/LoginPage';
import { clearSession, getSavedSession, type AuthUser } from './lib/auth';

type ActiveTab = 'setup' | 'live' | 'sheet';

export function App() {
  const [authUser, setAuthUser] = useState<AuthUser | null>(() =>
    getSavedSession()
  );

  if (!authUser) {
    return <LoginPage onLoginSuccess={setAuthUser} />;
  }

  return (
    <ScoresheetWorkspace
      user={authUser}
      onLogout={() => {
        clearSession();
        setAuthUser(null);
      }}
    />
  );
}

function ScoresheetWorkspace({
  user,
  onLogout,
}: {
  user: AuthUser;
  onLogout: () => void;
}) {
  const [match, setMatch] = useState<MatchState>(() => createEmptyMatch());
  const [past, setPast] = useState<MatchState[]>([]);
  const [future, setFuture] = useState<MatchState[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>('setup');

  const [syncState, setSyncState] = useState<'idle' | 'saving' | 'cloud' | 'local'>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);

  const [showMatchesModal, setShowMatchesModal] = useState(false);
  const [savedMatches, setSavedMatches] = useState<MatchSummary[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(false);

  // Remote Mobile Companion Pairing & Realtime Sync
  const [showRemoteModal, setShowRemoteModal] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [remoteCount, setRemoteCount] = useState(0);
  const [remoteChannelStatus, setRemoteChannelStatus] = useState<
    'connecting' | 'connected' | 'local'
  >('connecting');
  const [remoteToast, setRemoteToast] = useState<string | null>(null);

  const saveTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const syncControllerRef = useRef<HostSyncController | null>(null);
  const matchRef = useRef<MatchState>(match);
  const pastRef = useRef<MatchState[]>(past);

  matchRef.current = match;
  pastRef.current = past;

  const showToast = (text: string) => {
    setRemoteToast(text);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setRemoteToast(null);
    }, 3200);
  };

  // Realtime sync dengan Mobile Companion berdasarkan joinCode
  useEffect(() => {
    const code = match.joinCode;
    if (!code) return;

    const controller = createHostRealtimeSync(code, {
      onRemoteAction: (envelope: RemoteActionEnvelope) => {
        const current = matchRef.current;
        if (envelope.action.type === 'UNDO') {
          const prevStack = pastRef.current;
          if (prevStack.length === 0) {
            controller.broadcastState(current, envelope.actionId);
            return;
          }
          const previous = prevStack[prevStack.length - 1];
          setPast((prev) => prev.slice(0, -1));
          setFuture((prev) => [current, ...prev]);
          setMatch(previous);
          controller.broadcastState(previous, envelope.actionId);
          showToast(`HP • ${formatRemoteActionLabel(current, envelope.action)}`);
          return;
        }

        const next = applyRemoteAction(current, envelope.action);
        setPast((prev) => [...prev.slice(-49), current]);
        setFuture([]);
        setMatch(next);
        controller.broadcastState(next, envelope.actionId);
        showToast(`HP • ${formatRemoteActionLabel(current, envelope.action)}`);
      },
      onSyncRequested: () => {
        controller.broadcastState(matchRef.current);
      },
      onRemoteCountChange: (count) => {
        setRemoteCount(count);
      },
      onChannelStatusChange: (status) => {
        setRemoteChannelStatus(status);
      },
    });

    syncControllerRef.current = controller;
    return () => {
      controller.destroy();
      syncControllerRef.current = null;
      setRemoteCount(0);
    };
  }, [match.joinCode]);

  // Broadcast state terbaru ke Mobile setiap kali match berubah di laptop
  useEffect(() => {
    syncControllerRef.current?.broadcastState(match);
  }, [match]);

  // Autosave (debounced 400ms) ke localStorage & Supabase
  useEffect(() => {
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    setSyncState('saving');
    saveTimerRef.current = window.setTimeout(async () => {
      const res = await saveMatch(match);
      if (res.syncedToCloud) {
        setSyncState('cloud');
        setSyncError(null);
      } else {
        setSyncState('local');
        setSyncError(res.error ?? null);
      }
    }, 400);

    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [match]);

  // Dispatch dengan riwayat Undo/Redo untuk aksi selama pertandingan
  const dispatchWithHistory = (next: MatchState) => {
    setPast((prev) => [...prev.slice(-49), match]);
    setFuture([]);
    setMatch(next);
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((prev) => prev.slice(0, -1));
    setFuture((prev) => [match, ...prev]);
    setMatch(previous);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((prev) => prev.slice(1));
    setPast((prev) => [...prev, match]);
    setMatch(next);
  };

  const handleStartMatch = () => {
    if (match.status === 'setup') {
      dispatchWithHistory(startMatch(match));
    }
    setActiveTab('live');
  };

  const handleNewMatch = () => {
    if (
      window.confirm(
        'Buat pertandingan baru? Pertandingan saat ini sudah tersimpan otomatis.'
      )
    ) {
      setMatch(createEmptyMatch());
      setPast([]);
      setFuture([]);
      setActiveTab('setup');
    }
  };

  const openSavedMatches = async () => {
    setShowMatchesModal(true);
    setLoadingMatches(true);
    const res = await listMatches();
    setSavedMatches(res.items);
    setLoadingMatches(false);
  };

  const handleSelectMatch = async (id: string) => {
    const loaded = await loadMatch(id);
    if (loaded) {
      setMatch(ensureJoinCode(loaded));
      setPast([]);
      setFuture([]);
      setActiveTab(loaded.status === 'setup' ? 'setup' : 'live');
      setShowMatchesModal(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(match.joinCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Abaikan jika clipboard diblokir
    }
  };

  const handleRegenerateCode = () => {
    if (
      !window.confirm(
        'Buat kode pertandingan baru? HP yang terhubung dengan kode lama harus memasukkan kode baru.'
      )
    ) {
      return;
    }
    setMatch((prev) => ({
      ...prev,
      joinCode: generateJoinCode(),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleDeleteMatch = async (id: string) => {
    if (!window.confirm('Hapus pertandingan ini secara permanen?')) return;
    await deleteMatch(id);
    setSavedMatches((prev) => prev.filter((m) => m.id !== id));
  };

  const handlePrintPdf = () => {
    if (activeTab !== 'sheet') {
      setActiveTab('sheet');
      setTimeout(() => window.print(), 150);
    } else {
      window.print();
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* TOP NAVBAR (disembunyikan saat print PDF) */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 font-black text-amber-400 text-xs tracking-tighter">
              IBASI
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-slate-900 leading-tight">
                IBASI Basketball Scoresheet
              </h1>
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span>FIBA Reguler 5x5</span>
                <span>•</span>
                {isSupabaseConfigured ? (
                  <span
                    className={`inline-flex items-center gap-1 font-medium ${
                      syncState === 'cloud'
                        ? 'text-emerald-600'
                        : 'text-amber-600'
                    }`}
                    title={syncError ?? 'Tersinkronisasi ke Supabase'}
                  >
                    <Cloud className="h-3 w-3" />
                    {syncState === 'saving'
                      ? 'Menyimpan...'
                      : syncState === 'cloud'
                        ? 'Supabase Online'
                        : 'Backup Lokal'}
                  </span>
                ) : (
                  <span
                    className="inline-flex items-center gap-1 text-slate-500"
                    title="Isi VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY di web/.env untuk mengaktifkan sinkronisasi cloud"
                  >
                    <CloudOff className="h-3 w-3" />
                    Autosave Lokal (.env Supabase belum diisi)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Center Tabs */}
          <nav className="flex items-center rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('setup')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                activeTab === 'setup'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Settings2 className="h-3.5 w-3.5" />
              1. Setup
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('live')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                activeTab === 'live'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PlayCircle className="h-3.5 w-3.5" />
              2. Live Console
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sheet')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                activeTab === 'sheet'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              3. Scoresheet A4
            </button>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowRemoteModal(true)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                remoteCount > 0
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
              }`}
              title="Kode Pairing untuk Aplikasi Remote HP"
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span className="font-mono tracking-wider">{match.joinCode}</span>
              {remoteCount > 0 && (
                <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              )}
            </button>
            <button
              type="button"
              onClick={openSavedMatches}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              Daftar Match
            </button>
            <button
              type="button"
              onClick={handleNewMatch}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Baru
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Keluar dari akun ${user.username}?`)) {
                  onLogout();
                }
              }}
              title={`Logout (${user.username})`}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="print-sheet-wrapper mx-auto max-w-7xl px-4 py-5">
        {activeTab === 'setup' && (
          <div className="no-print">
            <MatchSetupView
              match={match}
              onChange={setMatch}
              onStartMatch={handleStartMatch}
            />
          </div>
        )}

        {activeTab === 'live' && (
          <div className="no-print">
            <LiveConsoleView
              match={match}
              canUndo={past.length > 0}
              canRedo={future.length > 0}
              onDispatch={dispatchWithHistory}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onOpenSheet={() => setActiveTab('sheet')}
            />
          </div>
        )}

        {activeTab === 'sheet' && (
          <div className="space-y-4">
            <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <div className="text-xs text-slate-600">
                <strong className="text-slate-900">Pratinjau FIBA Scoresheet (A4 Portrait)</strong>{' '}
                — Ubah peraturan di kanan untuk langsung mencetak format <strong>FIBA 2024</strong> atau <strong>FIBA 2026</strong>.
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs font-bold">
                  {(
                    [
                      ['fiba2024', 'FIBA 2024 (Lama)'],
                      ['fiba2026', 'FIBA 2026 (Baru)'],
                    ] as [RuleSet, string][]
                  ).map(([rs, label]) => {
                    const active = getEffectiveRuleSet(match) === rs;
                    return (
                      <button
                        key={rs}
                        type="button"
                        onClick={() =>
                          setMatch((prev) => ({
                            ...prev,
                            ruleSet: rs,
                            updatedAt: new Date().toISOString(),
                          }))
                        }
                        className={`rounded-md px-2.5 py-1 transition ${
                          active
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
                >
                  <Printer className="h-4 w-4" />
                  Print / Save as PDF (A4)
                </button>
              </div>
            </div>
            <div className="overflow-x-auto pb-8">
              <FibaScoresheet match={match} />
            </div>
          </div>
        )}
      </main>

      {/* MODAL KODE PAIRING APLIKASI HP */}
      {showRemoteModal && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                  <Smartphone className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Hubungkan Alat Bantu HP
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Masukkan kode ini di aplikasi Mobile Companion
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowRemoteModal(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/60 p-5 text-center">
              <div className="text-[11px] font-bold uppercase tracking-widest text-indigo-600">
                Kode Pertandingan
              </div>
              <div className="mt-1 font-mono text-4xl font-black tracking-[0.25em] text-slate-900 select-all">
                {match.joinCode}
              </div>
              <div className="mt-3 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  {copiedCode ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Salin Kode
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleRegenerateCode}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Ganti Kode
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700">Status Sinkronisasi</span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    remoteChannelStatus === 'connected'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      remoteChannelStatus === 'connected'
                        ? 'bg-emerald-500'
                        : 'bg-amber-500'
                    }`}
                  />
                  {remoteChannelStatus === 'connected'
                    ? 'Supabase Realtime Aktif'
                    : 'Mode Lokal (Isi .env Supabase untuk lintas perangkat)'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700">HP Terhubung</span>
                <span className="font-bold text-slate-900">
                  {remoteCount > 0 ? `${remoteCount} perangkat aktif` : 'Menunggu koneksi...'}
                </span>
              </div>
              <p className="pt-1 text-[11px] leading-relaxed text-slate-500">
                Pengaturan roster, nama tim, kuarter, dan cetak PDF tetap dilakukan di
                laptop ini. Input skor & foul dari HP akan langsung masuk ke scoresheet
                secara real-time.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TOAST NOTIFIKASI INPUT DARI HP */}
      {remoteToast && (
        <div className="no-print fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-lg ring-1 ring-white/10">
          <Smartphone className="h-4 w-4 text-emerald-400" />
          <span>{remoteToast}</span>
        </div>
      )}

      {/* MODAL DAFTAR PERTANDINGAN */}
      {showMatchesModal && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl rounded-xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Daftar Pertandingan Tersimpan
                </h3>
                <p className="text-xs text-slate-500">
                  {isSupabaseConfigured
                    ? 'Menampilkan data dari Supabase Cloud (dengan backup lokal).'
                    : 'Menampilkan data dari penyimpanan lokal browser.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMatchesModal(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {loadingMatches ? (
              <div className="py-8 text-center text-sm text-slate-500">
                Memuat daftar pertandingan...
              </div>
            ) : savedMatches.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">
                Belum ada pertandingan tersimpan.
              </div>
            ) : (
              <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
                {savedMatches.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2.5 hover:bg-slate-50 px-2 rounded"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectMatch(item.id)}
                      className="flex-1 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">
                          {item.teamAName} ({item.scoreA}) vs ({item.scoreB}){' '}
                          {item.teamBName}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            item.status === 'finished'
                              ? 'bg-emerald-100 text-emerald-700'
                              : item.status === 'live'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {item.status === 'live'
                            ? `LIVE ${getPeriodLabel(item.currentPeriod)}`
                            : item.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {item.competition || 'Tanpa nama kompetisi'} • Game{' '}
                        {item.gameNo || '-'} • {item.date || '-'}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMatch(item.id)}
                      className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Hapus pertandingan"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
