import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  LogOut,
  RotateCcw,
  Timer,
  UserPlus,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  getCoachFoulOptions,
  getEffectiveRuleSet,
  getPeriodLabel,
  getTeamFoulsCountInPeriod,
  getTeamScore,
  isPlayerDisqualified,
  isTeamInPenalty,
  type CoachFoulCode,
  type MatchState,
  type PlayerFoulCode,
  type RemoteAction,
  type TeamSide,
} from '@shared/index';
import type { RemoteConnectionStatus } from '../lib/remoteClient';
import {
  getRadialGeometry,
  RadialQuickSelect,
  resolveRadialSelection,
  type RadialGeometry,
  type RadialOption,
} from './RadialQuickSelect';

export interface MobileLogItem {
  id: string;
  label: string;
  detail?: string;
  synced: boolean;
  timeStr: string;
}

interface RemoteKeypadProps {
  match: MatchState;
  connectionStatus: RemoteConnectionStatus;
  logs: MobileLogItem[];
  canUndo: boolean;
  onSendAction: (action: RemoteAction) => void;
  onLeave: () => void;
}

type TriggerKind =
  | { kind: 'SCORE'; points: 1 | 2 | 3 }
  | { kind: 'PLAYER_FOUL'; code: PlayerFoulCode; label: string }
  | { kind: 'COACH_FOUL' }
  | { kind: 'TIMEOUT' }
  | { kind: 'PLAYER_IN' };

interface ActiveGesture {
  trigger: TriggerKind;
  title: string;
  subtitle: string;
  accentClass: string;
  options: RadialOption[];
  originX: number;
  originY: number;
  pointerX: number;
  pointerY: number;
  pointerId: number;
  geo: RadialGeometry;
  selectedOption: RadialOption | null;
}

type FoulButtonDef =
  | { type: 'PLAYER'; code: PlayerFoulCode; label: string; sub: string }
  | { type: 'COACH'; label: string; sub: string };

const FOUL_BUTTONS_2024: FoulButtonDef[] = [
  { type: 'PLAYER', code: 'P', label: 'P', sub: 'Personal' },
  { type: 'PLAYER', code: 'P1', label: 'P1', sub: '1 FT' },
  { type: 'PLAYER', code: 'P2', label: 'P2', sub: '2 FT' },
  { type: 'PLAYER', code: 'P3', label: 'P3', sub: '3 FT' },
  { type: 'PLAYER', code: 'T1', label: 'T1', sub: 'Tech' },
  { type: 'PLAYER', code: 'U2', label: 'U2', sub: 'Unsport' },
  { type: 'COACH', label: 'C1', sub: 'Staf' },
];

const FOUL_BUTTONS_2026: FoulButtonDef[] = [
  { type: 'PLAYER', code: 'P', label: 'P', sub: 'Personal' },
  { type: 'PLAYER', code: 'P1', label: 'P1', sub: '1 FT' },
  { type: 'PLAYER', code: 'P2', label: 'P2', sub: '2 FT' },
  { type: 'PLAYER', code: 'P3', label: 'P3', sub: '3 FT' },
  { type: 'PLAYER', code: 'T1_C1', label: 'Ⓣ1', sub: 'Tech C1' },
  { type: 'PLAYER', code: 'DI2', label: 'DI2', sub: 'Disrupt' },
  { type: 'PLAYER', code: 'FL2', label: 'ⒻⓁ2', sub: 'Flagrant' },
  { type: 'COACH', label: 'Ⓒ1', sub: 'Staf' },
];

const TIMEOUT_MINUTE_OPTIONS: RadialOption[] = Array.from({ length: 10 }, (_, i) => ({
  id: String(i + 1),
  label: `${i + 1}'`,
  sublabel: 'Menit',
  tone: 'default',
}));

function vibrate(ms: number) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    // Abaikan jika browser tidak mendukung Vibration API
  }
}

export const RemoteKeypad: React.FC<RemoteKeypadProps> = ({
  match,
  connectionStatus,
  logs,
  canUndo,
  onSendAction,
  onLeave,
}) => {
  const [selectedTeam, setSelectedTeam] = useState<TeamSide>('A');
  const [gesture, setGesture] = useState<ActiveGesture | null>(null);
  const lastSelectedIdRef = useRef<string | null>(null);

  // Screen Wake Lock agar layar HP tidak mati saat pertandingan berlangsung
  useEffect(() => {
    let wakeLock: { release: () => Promise<void> } | null = null;
    const requestWakeLock = async () => {
      try {
        const nav = navigator as Navigator & {
          wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
        };
        if (nav.wakeLock) {
          wakeLock = await nav.wakeLock.request('screen');
        }
      } catch {
        // Tidak semua browser mendukung Wake Lock
      }
    };
    requestWakeLock();
    const handleVis = () => {
      if (document.visibilityState === 'visible') {
        requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVis);
    return () => {
      document.removeEventListener('visibilitychange', handleVis);
      wakeLock?.release().catch(() => {});
    };
  }, []);

  const teamData = selectedTeam === 'A' ? match.teamA : match.teamB;
  const teamLabel =
    teamData.name?.trim() || (selectedTeam === 'A' ? 'TIM A' : 'TIM B');

  const scoreA = getTeamScore(match, 'A');
  const scoreB = getTeamScore(match, 'B');
  const tfA = getTeamFoulsCountInPeriod(match.teamA, match.currentPeriod);
  const tfB = getTeamFoulsCountInPeriod(match.teamB, match.currentPeriod);
  const penaltyA = isTeamInPenalty(match.teamA, match.currentPeriod);
  const penaltyB = isTeamInPenalty(match.teamB, match.currentPeriod);
  const isFinished = match.status === 'finished';

  // Susun opsi radial pemain dari roster tim aktif
  const playerRadialOptions = useMemo<RadialOption[]>(() => {
    const validPlayers = teamData.players.filter(
      (p) => p.jerseyNo.trim() !== '' || p.name.trim() !== ''
    );
    const list = validPlayers.length > 0 ? validPlayers : teamData.players;
    return list.map((p) => {
      const dq = isPlayerDisqualified(p);
      const foulCount = p.fouls.length;
      return {
        id: p.id,
        label: p.jerseyNo.trim() || `#${p.slotIndex + 1}`,
        sublabel: dq
          ? 'DQ'
          : foulCount >= 4
            ? `F${foulCount}`
            : p.name.trim()
              ? p.name.trim().split(' ')[0].slice(0, 6)
              : undefined,
        disabled: dq,
        tone: dq ? 'danger' : foulCount >= 4 ? 'warning' : 'default',
      };
    });
  }, [teamData.players]);

  const ruleSet = getEffectiveRuleSet(match);
  const foulButtons = ruleSet === 'fiba2026' ? FOUL_BUTTONS_2026 : FOUL_BUTTONS_2024;

  const coachRadialOptions = useMemo<RadialOption[]>(() => {
    return getCoachFoulOptions(ruleSet).map((opt) => ({
      id: opt.code,
      label: opt.label,
      sublabel:
        opt.code === 'C1' || opt.code === 'C'
          ? 'Coach'
          : opt.code.startsWith('BD')
            ? 'Deleg.'
            : opt.code.startsWith('D')
              ? 'DQ'
              : 'Bench',
      tone: 'staff',
    }));
  }, [ruleSet]);

  const startGesture = (
    e: React.PointerEvent<HTMLButtonElement>,
    trigger: TriggerKind
  ) => {
    if (isFinished) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    const geo = getRadialGeometry(window.innerWidth, window.innerHeight);
    let title = '';
    let accentClass = 'bg-slate-200 text-slate-900';
    let options: RadialOption[] = playerRadialOptions;

    if (trigger.kind === 'SCORE') {
      title = `+${trigger.points}`;
      accentClass = 'bg-slate-200 text-slate-900';
      options = playerRadialOptions;
    } else if (trigger.kind === 'PLAYER_FOUL') {
      title = trigger.label;
      accentClass = 'bg-purple-500 text-white';
      options = playerRadialOptions;
    } else if (trigger.kind === 'COACH_FOUL') {
      title = 'STAF';
      accentClass = 'bg-purple-500 text-white';
      options = coachRadialOptions;
    } else if (trigger.kind === 'TIMEOUT') {
      title = 'TO';
      accentClass = 'bg-amber-400 text-slate-950';
      options = TIMEOUT_MINUTE_OPTIONS;
    } else if (trigger.kind === 'PLAYER_IN') {
      title = 'IN';
      accentClass = 'bg-emerald-400 text-slate-950';
      options = playerRadialOptions;
    }

    lastSelectedIdRef.current = null;
    vibrate(10);

    setGesture({
      trigger,
      title,
      subtitle: teamLabel,
      accentClass,
      options,
      originX: e.clientX,
      originY: e.clientY,
      pointerX: e.clientX,
      pointerY: e.clientY,
      pointerId: e.pointerId,
      geo,
      selectedOption: null,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!gesture || e.pointerId !== gesture.pointerId) return;
    e.preventDefault();

    const nextSelected = resolveRadialSelection(
      gesture.options,
      gesture.originX,
      gesture.originY,
      e.clientX,
      e.clientY,
      gesture.geo
    );

    const nextId = nextSelected?.id ?? null;
    if (nextId !== lastSelectedIdRef.current) {
      lastSelectedIdRef.current = nextId;
      if (nextId) vibrate(12);
    }

    setGesture((prev) =>
      prev
        ? {
            ...prev,
            pointerX: e.clientX,
            pointerY: e.clientY,
            selectedOption: nextSelected,
          }
        : null
    );
  };

  const finishGesture = (e: React.PointerEvent<HTMLButtonElement>, cancelled = false) => {
    if (!gesture || e.pointerId !== gesture.pointerId) return;
    e.preventDefault();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const chosen = cancelled
      ? null
      : resolveRadialSelection(
          gesture.options,
          gesture.originX,
          gesture.originY,
          e.clientX,
          e.clientY,
          gesture.geo
        );

    const currentTrigger = gesture.trigger;
    setGesture(null);
    lastSelectedIdRef.current = null;

    if (!chosen) return;

    vibrate(25);

    if (currentTrigger.kind === 'SCORE') {
      onSendAction({
        type: 'SCORE',
        team: selectedTeam,
        playerId: chosen.id,
        points: currentTrigger.points,
      });
    } else if (currentTrigger.kind === 'PLAYER_FOUL') {
      onSendAction({
        type: 'PLAYER_FOUL',
        team: selectedTeam,
        playerId: chosen.id,
        code: currentTrigger.code,
      });
    } else if (currentTrigger.kind === 'COACH_FOUL') {
      onSendAction({
        type: 'COACH_FOUL',
        team: selectedTeam,
        code: chosen.id as CoachFoulCode,
      });
    } else if (currentTrigger.kind === 'TIMEOUT') {
      onSendAction({
        type: 'TIMEOUT',
        team: selectedTeam,
        minute: chosen.id,
      });
    } else if (currentTrigger.kind === 'PLAYER_IN') {
      onSendAction({
        type: 'PLAYER_IN',
        team: selectedTeam,
        playerId: chosen.id,
      });
    }
  };

  // Pastikan selalu ada 6 slot log agar layout sesuai wireframe
  const visibleLogs: Array<MobileLogItem | null> = Array.from({ length: 6 }, (_, idx) => {
    return logs[idx] ?? null;
  });

  return (
    <div className="mx-auto flex h-[100dvh] w-full max-w-md flex-col bg-slate-950 px-3 pt-2 pb-3 text-white">
      {/* 1. HEADER MINI */}
      <header className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-slate-900 px-2.5 py-1.5 ring-1 ring-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onLeave}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-300 active:bg-slate-700"
            title="Keluar / Ganti Kode"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-xs font-black tracking-wider text-sky-400">
                {match.joinCode}
              </span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                {getPeriodLabel(match.currentPeriod)}
              </span>
              {connectionStatus === 'connected' ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400">
                  <Wifi className="h-3 w-3" />
                  Live
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-400">
                  <WifiOff className="h-3 w-3" />
                  {connectionStatus === 'connecting' ? 'Sync' : 'Wait'}
                </span>
              )}
            </div>
            <div className="truncate text-[11px] font-bold text-slate-300">
              {match.teamA.name || 'TIM A'} <span className="text-white">{scoreA}</span> –{' '}
              <span className="text-white">{scoreB}</span> {match.teamB.name || 'TIM B'}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={!canUndo || isFinished}
          onClick={() => {
            vibrate(18);
            onSendAction({ type: 'UNDO' });
          }}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-100 ring-1 ring-slate-700 active:bg-slate-700 disabled:opacity-35"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Undo
        </button>
      </header>

      {/* 2. AREA LOG (6 KOTAK MERAH SESUAI WIREFRAME) */}
      <section className="flex flex-1 flex-col gap-1.5 min-h-0">
        {visibleLogs.map((item, idx) => {
          const isNewest = idx === 0 && item !== null;
          return (
            <div
              key={item ? item.id : `empty_${idx}`}
              className={`flex flex-1 items-center justify-between gap-2 rounded-lg px-3 transition-all ${
                item
                  ? isNewest
                    ? 'bg-red-600 text-white ring-2 ring-sky-400 shadow-md shadow-red-950/50'
                    : 'bg-red-600/85 text-white/95'
                  : 'bg-red-950/35 text-red-200/40 ring-1 ring-red-900/40'
              }`}
            >
              {item ? (
                <>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-extrabold tracking-tight">
                      {item.label}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 text-[10px] font-bold">
                    {item.detail && (
                      <span className="rounded bg-black/25 px-1.5 py-0.5">{item.detail}</span>
                    )}
                    <span className="opacity-80">{item.timeStr}</span>
                    {item.synced ? (
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                    ) : (
                      <Clock className="h-3 w-3 animate-pulse text-amber-200" />
                    )}
                  </div>
                </>
              ) : (
                <span className="text-[11px] font-medium">
                  {idx === 0
                    ? 'Tahan & geser tombol skor / foul di bawah untuk input cepat'
                    : '—'}
                </span>
              )}
            </div>
          );
        })}
      </section>

      {/* 3. PEMILIH TIM (2 TOMBOL BIRU) + TOMBOL CEPAT TO & IN */}
      <section className="mt-2.5 flex items-stretch gap-2">
        <button
          type="button"
          onClick={() => {
            vibrate(8);
            setSelectedTeam('A');
          }}
          className={`flex-1 rounded-xl px-3 py-2 text-left transition ${
            selectedTeam === 'A'
              ? 'bg-sky-500 text-slate-950 ring-2 ring-white shadow-lg shadow-sky-500/25'
              : 'bg-sky-950/70 text-sky-200 ring-1 ring-sky-800/80'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="truncate text-xs font-black uppercase">
              {match.teamA.name || 'TIM A'}
            </span>
            <span className="text-base font-black leading-none">{scoreA}</span>
          </div>
          <div className="mt-0.5 flex items-center justify-between text-[10px] font-bold opacity-80">
            <span>Tim A</span>
            <span>{penaltyA ? 'BONUS (4)' : `TF ${tfA}/4`}</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            vibrate(8);
            setSelectedTeam('B');
          }}
          className={`flex-1 rounded-xl px-3 py-2 text-left transition ${
            selectedTeam === 'B'
              ? 'bg-sky-500 text-slate-950 ring-2 ring-white shadow-lg shadow-sky-500/25'
              : 'bg-sky-950/70 text-sky-200 ring-1 ring-sky-800/80'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="truncate text-xs font-black uppercase">
              {match.teamB.name || 'TIM B'}
            </span>
            <span className="text-base font-black leading-none">{scoreB}</span>
          </div>
          <div className="mt-0.5 flex items-center justify-between text-[10px] font-bold opacity-80">
            <span>Tim B</span>
            <span>{penaltyB ? 'BONUS (4)' : `TF ${tfB}/4`}</span>
          </div>
        </button>

        {/* Tombol bantu kompak: Timeout (TO) & Pemain Masuk (IN) */}
        <div className="flex flex-col gap-1">
          <button
            type="button"
            disabled={isFinished}
            onPointerDown={(e) => startGesture(e, { kind: 'TIMEOUT' })}
            onPointerMove={handlePointerMove}
            onPointerUp={(e) => finishGesture(e, false)}
            onPointerCancel={(e) => finishGesture(e, true)}
            className="gesture-pad flex flex-1 items-center justify-center gap-1 rounded-lg bg-amber-500/20 px-2.5 text-[10px] font-black text-amber-300 ring-1 ring-amber-400/40 active:bg-amber-400 active:text-slate-950 disabled:opacity-40"
            title="Tahan & geser untuk pilih menit Timeout"
          >
            <Timer className="h-3 w-3" />
            TO
          </button>
          <button
            type="button"
            disabled={isFinished}
            onPointerDown={(e) => startGesture(e, { kind: 'PLAYER_IN' })}
            onPointerMove={handlePointerMove}
            onPointerUp={(e) => finishGesture(e, false)}
            onPointerCancel={(e) => finishGesture(e, true)}
            className="gesture-pad flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 text-[10px] font-black text-emerald-300 ring-1 ring-emerald-400/40 active:bg-emerald-400 active:text-slate-950 disabled:opacity-40"
            title="Tahan & geser ke nomor punggung pemain masuk (IN)"
          >
            <UserPlus className="h-3 w-3" />
            IN
          </button>
        </div>
      </section>

      {/* 4. TOMBOL SKOR (3 KOTAK ABU-ABU: +1, +2, +3) */}
      <section className="mt-2.5 grid grid-cols-3 gap-2">
        {([1, 2, 3] as const).map((pts) => (
          <button
            key={pts}
            type="button"
            disabled={isFinished}
            onPointerDown={(e) => startGesture(e, { kind: 'SCORE', points: pts })}
            onPointerMove={handlePointerMove}
            onPointerUp={(e) => finishGesture(e, false)}
            onPointerCancel={(e) => finishGesture(e, true)}
            className="gesture-pad flex h-20 flex-col items-center justify-center rounded-xl bg-slate-200 text-slate-900 shadow-sm transition active:scale-[0.97] active:bg-white disabled:opacity-40"
          >
            <span className="text-2xl font-black leading-none">+{pts}</span>
            <span className="mt-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
              {pts === 1 ? 'Free Throw' : pts === 2 ? '2 Points' : '3 Points'}
            </span>
          </button>
        ))}
      </section>

      {/* 5. TOMBOL FOULS (dinamis mengikuti peraturan FIBA 2024 / 2026) */}
      <section className="mt-2.5 grid grid-cols-4 gap-2">
        {foulButtons.map((btn) => (
          <button
            key={btn.label}
            type="button"
            disabled={isFinished}
            onPointerDown={(e) =>
              startGesture(
                e,
                btn.type === 'COACH'
                  ? { kind: 'COACH_FOUL' }
                  : { kind: 'PLAYER_FOUL', code: btn.code, label: btn.label }
              )
            }
            onPointerMove={handlePointerMove}
            onPointerUp={(e) => finishGesture(e, false)}
            onPointerCancel={(e) => finishGesture(e, true)}
            className="gesture-pad flex h-14 flex-col items-center justify-center rounded-xl bg-purple-600 text-white shadow-sm transition active:scale-[0.97] active:bg-purple-500 disabled:opacity-40"
          >
            <span className="text-lg font-black leading-none">{btn.label}</span>
            <span className="mt-0.5 text-[10px] font-semibold text-purple-200">
              {btn.sub}
            </span>
          </button>
        ))}
      </section>

      {/* RADIAL QUICK-SELECT OVERLAY (PUBG-STYLE HOLD & DRAG) */}
      {gesture && (
        <RadialQuickSelect
          actionTitle={gesture.title}
          actionSubtitle={gesture.subtitle}
          accentClass={gesture.accentClass}
          options={gesture.options}
          originX={gesture.originX}
          originY={gesture.originY}
          pointerX={gesture.pointerX}
          pointerY={gesture.pointerY}
          selectedOption={gesture.selectedOption}
          geo={gesture.geo}
        />
      )}
    </div>
  );
};
