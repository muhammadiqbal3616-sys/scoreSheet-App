import React, { useMemo, useState } from 'react';
import {
  Undo2,
  Redo2,
  Flag,
  StepForward,
  AlertTriangle,
  Clock,
  UserCheck,
  X,
  Printer,
  Video,
  Trash2,
  Pencil,
  ListOrdered,
  Sparkles,
} from 'lucide-react';
import {
  addCoachFoul,
  addPlayerFoul,
  addScore,
  addTimeout,
  deleteCoachFoul,
  deleteHeadCoachChallenge,
  deletePlayerFoul,
  deleteScoreEntry,
  deleteTimeout,
  endCurrentPeriod,
  finishMatch,
  getCoachFoulOptions,
  getEffectiveRuleSet,
  getInkColorForPeriod,
  getMaxTimeoutsForHalf,
  getPeriodLabel,
  getPlayerFoulOptions,
  getTeamFoulsCountInPeriod,
  getTeamScore,
  getTimeoutHalfForPeriod,
  isCoachDisqualified,
  isPlayerDisqualified,
  isTeamInPenalty,
  markPlayerIn,
  recordHeadCoachChallenge,
  resolveCoachFoulDisplay,
  resolvePlayerFoulDisplay,
  updateScoreEntry,
  type CoachFoulCode,
  type InkColor,
  type MatchState,
  type PeriodNumber,
  type Player,
  type PlayerFoulCode,
  type ShotType,
  type TeamSide,
} from '@shared/index';

interface LiveConsoleViewProps {
  match: MatchState;
  canUndo: boolean;
  canRedo: boolean;
  onDispatch: (next: MatchState) => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenSheet: () => void;
}

export const LiveConsoleView: React.FC<LiveConsoleViewProps> = ({
  match,
  canUndo,
  canRedo,
  onDispatch,
  onUndo,
  onRedo,
  onOpenSheet,
}) => {
  const [foulModal, setFoulModal] = useState<{
    side: TeamSide;
    player: Player;
  } | null>(null);
  const [foulCancelled, setFoulCancelled] = useState(false);

  const [coachFoulModal, setCoachFoulModal] = useState<TeamSide | null>(null);
  const [coachFoulCancelled, setCoachFoulCancelled] = useState(false);

  const [timeoutModal, setTimeoutModal] = useState<TeamSide | null>(null);
  const [timeoutMinute, setTimeoutMinute] = useState('5');

  const [hccModal, setHccModal] = useState<TeamSide | null>(null);
  const [hccMinute, setHccMinute] = useState('5');

  type LogFilter = 'all' | 'score' | 'foul' | 'other';
  type ActivityLogItem =
    | {
        uid: string;
        kind: 'score';
        timestamp: number;
        period: PeriodNumber;
        color: InkColor;
        side: TeamSide;
        entryId: string;
        playerId: string;
        playerJerseyNo: string;
        playerName: string;
        shotType: ShotType;
        cumulativeScore: number;
      }
    | {
        uid: string;
        kind: 'player_foul';
        timestamp: number;
        period: PeriodNumber;
        color: InkColor;
        side: TeamSide;
        playerId: string;
        playerJerseyNo: string;
        playerName: string;
        foulId: string;
        displayText: string;
        circled: boolean;
        cancelled?: boolean;
      }
    | {
        uid: string;
        kind: 'coach_foul';
        timestamp: number;
        period: PeriodNumber;
        color: InkColor;
        side: TeamSide;
        foulId: string;
        displayText: string;
        circled: boolean;
        cancelled?: boolean;
      }
    | {
        uid: string;
        kind: 'timeout';
        timestamp: number;
        period: PeriodNumber;
        color: InkColor;
        side: TeamSide;
        timeoutId: string;
        half: string;
        minute: string;
      }
    | {
        uid: string;
        kind: 'hcc';
        timestamp: number;
        period: PeriodNumber;
        color: InkColor;
        side: TeamSide;
        quarter: string;
        minute: string;
      };

  const [logFilter, setLogFilter] = useState<LogFilter>('all');
  const [selectedLogUid, setSelectedLogUid] = useState<string | null>(null);

  // Kumpulkan seluruh aktivitas pertandingan secara kronologis
  const activityLogs = useMemo<ActivityLogItem[]>(() => {
    const items: ActivityLogItem[] = [];

    const playerNameMap = new Map<string, string>();
    for (const p of [...match.teamA.players, ...match.teamB.players]) {
      playerNameMap.set(p.id, p.name || `Pemain #${p.jerseyNo || p.slotIndex + 1}`);
    }

    for (const s of match.runningScore) {
      items.push({
        uid: `score:${s.id}`,
        kind: 'score',
        timestamp: s.timestamp,
        period: s.period,
        color: s.color,
        side: s.team,
        entryId: s.id,
        playerId: s.playerId,
        playerJerseyNo: s.playerJerseyNo,
        playerName: playerNameMap.get(s.playerId) ?? '',
        shotType: s.shotType,
        cumulativeScore: s.cumulativeScore,
      });
    }

    const collectTeamEvents = (side: TeamSide) => {
      const team = side === 'A' ? match.teamA : match.teamB;
      for (const p of team.players) {
        for (const f of p.fouls) {
          if (f.code === 'GD') continue; // GD otomatis mengikuti foul pemicunya
          items.push({
            uid: `pf:${f.id}`,
            kind: 'player_foul',
            timestamp: f.timestamp,
            period: f.period,
            color: f.color,
            side,
            playerId: p.id,
            playerJerseyNo: p.jerseyNo || '-',
            playerName: p.name || `Pemain #${p.jerseyNo || p.slotIndex + 1}`,
            foulId: f.id,
            displayText: f.displayText || f.code,
            circled: f.circled,
            cancelled: f.cancelled,
          });
        }
      }
      for (const cf of team.coachFouls) {
        if (cf.code === 'GD') continue;
        items.push({
          uid: `cf:${cf.id}`,
          kind: 'coach_foul',
          timestamp: cf.timestamp,
          period: cf.period,
          color: cf.color,
          side,
          foulId: cf.id,
          displayText: cf.displayText || cf.code,
          circled: cf.circled,
          cancelled: cf.cancelled,
        });
      }
      team.timeouts.forEach((to, idx) => {
        items.push({
          uid: `to:${to.id}`,
          kind: 'timeout',
          timestamp: to.period * 1_000_000 + idx,
          period: to.period,
          color: to.color,
          side,
          timeoutId: to.id,
          half: to.half,
          minute: to.minute,
        });
      });
      if (team.hcc) {
        const qNum = Number(team.hcc.quarter.replace('Q', '')) || 5;
        items.push({
          uid: `hcc:${side}`,
          kind: 'hcc',
          timestamp: qNum * 1_000_000 + 500,
          period: (qNum <= 4 ? qNum : 5) as PeriodNumber,
          color: team.hcc.color,
          side,
          quarter: team.hcc.quarter,
          minute: team.hcc.minute,
        });
      }
    };

    collectTeamEvents('A');
    collectTeamEvents('B');

    // Urutkan kronologis (periode lalu timestamp)
    items.sort((a, b) => a.period - b.period || a.timestamp - b.timestamp);
    return items;
  }, [match]);

  const filteredLogs = useMemo(() => {
    const withSeq = activityLogs.map((item, idx) => ({ item, seq: idx + 1 }));
    const filtered = withSeq.filter(({ item }) => {
      if (logFilter === 'all') return true;
      if (logFilter === 'score') return item.kind === 'score';
      if (logFilter === 'foul')
        return item.kind === 'player_foul' || item.kind === 'coach_foul';
      return item.kind === 'timeout' || item.kind === 'hcc';
    });
    // Tampilkan terbaru di paling atas agar langsung terlihat saat live input
    return filtered.reverse();
  }, [activityLogs, logFilter]);

  const selectedLog = useMemo(
    () => activityLogs.find((x) => x.uid === selectedLogUid) ?? null,
    [activityLogs, selectedLogUid]
  );

  const handleDeleteSelected = (item: ActivityLogItem) => {
    if (item.kind === 'score') {
      onDispatch(deleteScoreEntry(match, item.entryId));
    } else if (item.kind === 'player_foul') {
      onDispatch(deletePlayerFoul(match, item.side, item.playerId, item.foulId));
    } else if (item.kind === 'coach_foul') {
      onDispatch(deleteCoachFoul(match, item.side, item.foulId));
    } else if (item.kind === 'timeout') {
      onDispatch(deleteTimeout(match, item.side, item.timeoutId));
    } else if (item.kind === 'hcc') {
      onDispatch(deleteHeadCoachChallenge(match, item.side));
    }
    setSelectedLogUid(null);
  };

  const ruleSet = getEffectiveRuleSet(match);
  const playerFoulOptions = getPlayerFoulOptions(ruleSet);
  const coachFoulOptions = getCoachFoulOptions(ruleSet);

  const scoreA = getTeamScore(match, 'A');
  const scoreB = getTeamScore(match, 'B');
  const inkColor = getInkColorForPeriod(match.currentPeriod);
  const isFinished = match.status === 'finished';

  const handlePlayerFoulSelect = (code: PlayerFoulCode) => {
    if (!foulModal) return;
    onDispatch(
      addPlayerFoul(match, foulModal.side, foulModal.player.id, code, foulCancelled)
    );
    setFoulModal(null);
    setFoulCancelled(false);
  };

  const handleCoachFoulSelect = (code: CoachFoulCode) => {
    if (!coachFoulModal) return;
    onDispatch(addCoachFoul(match, coachFoulModal, code, coachFoulCancelled));
    setCoachFoulModal(null);
    setCoachFoulCancelled(false);
  };

  const handleConfirmTimeout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!timeoutModal) return;
    onDispatch(addTimeout(match, timeoutModal, timeoutMinute));
    setTimeoutModal(null);
    setTimeoutMinute('5');
  };

  const handleConfirmHcc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hccModal) return;
    onDispatch(recordHeadCoachChallenge(match, hccModal, hccMinute));
    setHccModal(null);
    setHccMinute('5');
  };

  const handleEndPeriod = () => {
    const label = getPeriodLabel(match.currentPeriod);
    const extraNote =
      match.currentPeriod === 2
        ? ' Garis pembatas biru akhir babak 1 (B.8.7) akan otomatis digambar di kolom Fouls.'
        : '';
    if (
      window.confirm(
        `Tutup ${label} dan lanjut ke periode berikutnya? Skor akhir ${label} akan dilingkari otomatis di scoresheet.${extraNote}`
      )
    ) {
      onDispatch(endCurrentPeriod(match));
    }
  };

  const handleFinishMatch = () => {
    if (
      window.confirm(
        'Selesaikan pertandingan sekarang? Scoresheet akan ditutup (garis ganda, garis diagonal sisa skor, jam selesai, dan coretan kotak kosong).'
      )
    ) {
      onDispatch(finishMatch(match));
    }
  };

  /** Tombol sementara untuk mengisi data dummy realistis sesuai kuarter aktif */
  const handleFillDummyQuarter = () => {
    if (isFinished) return;
    let next = match;
    const p = next.currentPeriod;
    const rs = getEffectiveRuleSet(next);
    const techCode: PlayerFoulCode = rs === 'fiba2026' ? 'T1_C1' : 'T1';
    const unsportCode: PlayerFoulCode = rs === 'fiba2026' ? 'FL2' : 'U2';
    const disruptCode: PlayerFoulCode = rs === 'fiba2026' ? 'DI2' : 'U2';

    const pId = (side: TeamSide, slot: number) =>
      (side === 'A' ? next.teamA.players : next.teamB.players)[slot]?.id;

    const score = (side: TeamSide, slot: number, shot: ShotType) => {
      const id = pId(side, slot);
      if (id) next = addScore(next, side, id, shot);
    };
    const pf = (side: TeamSide, slot: number, code: PlayerFoulCode) => {
      const id = pId(side, slot);
      if (id) next = addPlayerFoul(next, side, id, code);
    };
    const subIn = (side: TeamSide, slot: number) => {
      const id = pId(side, slot);
      if (id) next = markPlayerIn(next, side, id);
    };

    if (p === 1) {
      score('A', 0, 'FG2');
      score('B', 0, 'FG2');
      score('A', 0, 'FG3');
      pf('B', 0, 'P2');
      score('A', 1, 'FT');
      score('A', 1, 'FT');
      score('B', 1, 'FG3');
      pf('A', 2, 'P2');
      score('B', 2, 'FT');
      score('A', 2, 'FG2');
      pf('A', 3, 'P');
      score('B', 3, 'FG2');
      pf('B', 1, techCode);
      score('A', 4, 'FG2');
      pf('B', 3, 'P1');
      next = addTimeout(next, 'A', '4');
    } else if (p === 2) {
      subIn('A', 5);
      subIn('B', 5);
      score('A', 5, 'FG2');
      pf('A', 0, 'P1');
      score('B', 5, 'FG3');
      score('A', 2, 'FG3');
      pf('A', 2, 'P');
      score('B', 1, 'FG2');
      pf('B', 1, disruptCode);
      subIn('A', 6);
      score('A', 6, 'FT');
      score('A', 6, 'FT');
      score('B', 4, 'FG2');
      pf('B', 4, 'P2');
      next = addTimeout(next, 'A', '7');
      next = addTimeout(next, 'B', '3');
    } else if (p === 3) {
      score('A', 0, 'FG2');
      score('B', 0, 'FG3');
      pf('B', 0, 'P');
      score('A', 2, 'FG3');
      pf('A', 2, 'P1');
      subIn('B', 6);
      score('B', 6, 'FG2');
      score('B', 6, 'FT');
      score('A', 3, 'FT');
      pf('A', 3, unsportCode);
      subIn('A', 7);
      score('A', 7, 'FG2');
      score('B', 2, 'FG2');
      pf('B', 2, 'P2');
      next = addCoachFoul(next, 'B', 'C1');
      next = recordHeadCoachChallenge(next, 'A', '6');
      next = addTimeout(next, 'B', '5');
    } else {
      score('A', 0, 'FG3');
      score('B', 0, 'FG2');
      score('A', 1, 'FG2');
      score('A', 1, 'FT');
      score('B', 1, 'FG3');
      score('A', 5, 'FG2');
      pf('A', 5, 'P2');
      score('B', 5, 'FG2');
      pf('B', 5, 'P1');
      score('A', 0, 'FG2');
      score('B', 0, 'FG2');
      next = addTimeout(next, 'A', '2');
      next = addTimeout(next, 'B', '1');
    }

    onDispatch(next);
  };

  const renderTeamPanel = (side: TeamSide) => {
    const team = side === 'A' ? match.teamA : match.teamB;
    const teamFoulsCount = getTeamFoulsCountInPeriod(team, match.currentPeriod);
    const inPenalty = isTeamInPenalty(team, match.currentPeriod);
    const half = getTimeoutHalfForPeriod(match.currentPeriod);
    const maxTo = getMaxTimeoutsForHalf(half);
    const usedTo = team.timeouts.filter((t) => t.half === half);
    const coachOut = isCoachDisqualified(team.coachFouls);

    const headerBg =
      side === 'A'
        ? 'bg-blue-700 text-white'
        : 'bg-amber-600 text-white';

    return (
      <div className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {/* Team Header */}
        <div className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 ${headerBg}`}>
          <div>
            <div className="text-[10px] uppercase tracking-wider opacity-85">
              Team {side}
            </div>
            <div className="text-base font-bold leading-tight">
              {team.name || `TEAM ${side}`}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Team Fouls indicator */}
            <div className="flex flex-col items-end">
              <span className="text-[10px] uppercase opacity-90">
                Team Fouls ({match.currentPeriod > 4 ? 'Q4/OT' : `Q${match.currentPeriod}`})
              </span>
              <div className="mt-0.5 flex items-center gap-1">
                {[0, 1, 2, 3].map((idx) => (
                  <span
                    key={idx}
                    className={`flex h-5 w-5 items-center justify-center rounded border text-xs font-extrabold ${
                      idx < teamFoulsCount
                        ? 'border-white bg-red-600 text-white'
                        : 'border-white/50 bg-white/15 text-white/70'
                    }`}
                  >
                    {idx < teamFoulsCount ? 'X' : idx + 1}
                  </span>
                ))}
                {inPenalty && (
                  <span className="ml-1 rounded bg-red-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    BONUS
                  </span>
                )}
              </div>
            </div>

            {/* Timeout button */}
            <button
              type="button"
              disabled={isFinished || usedTo.length >= maxTo}
              onClick={() => setTimeoutModal(side)}
              className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/25 disabled:opacity-40"
            >
              <Clock className="h-3.5 w-3.5" />
              TO ({usedTo.length}/{maxTo})
            </button>

            {/* HCC button (B.13) */}
            <button
              type="button"
              disabled={isFinished || team.hcc !== null}
              onClick={() => setHccModal(side)}
              title="Head Coach's Challenge (maks 1 per game)"
              className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/25 disabled:opacity-40"
            >
              <Video className="h-3.5 w-3.5" />
              {team.hcc ? `HCC ${team.hcc.quarter}:${team.hcc.minute}'` : 'HCC'}
            </button>
          </div>
        </div>

        {/* Player Rows */}
        <div className="divide-y divide-slate-100">
          {team.players.map((p) => {
            const dq = isPlayerDisqualified(p);
            const hasEntered = p.enteredPeriod !== null;

            return (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-2 px-3 py-1.5 text-sm ${
                  dq ? 'bg-red-50/70 opacity-75' : 'hover:bg-slate-50'
                }`}
              >
                {/* Left: Jersey + Name + Status */}
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="flex h-7 w-8 shrink-0 items-center justify-center rounded bg-slate-900 font-mono text-xs font-bold text-white">
                    {p.jerseyNo || '-'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="truncate font-medium text-slate-800">
                        {p.name || `Pemain #${p.jerseyNo || p.slotIndex + 1}`}
                      </span>
                      {p.isCaptain && (
                        <span className="rounded bg-amber-100 px-1 text-[10px] font-bold text-amber-800">
                          CAP
                        </span>
                      )}
                      {p.isStarter ? (
                        <span className="text-xs font-bold text-red-600" title="Starter">
                          Ⓧ
                        </span>
                      ) : hasEntered ? (
                        <span
                          className={`text-xs font-bold ${
                            p.enteredPeriod === 1 || p.enteredPeriod === 3
                              ? 'text-red-600'
                              : 'text-blue-700'
                          }`}
                          title={`Masuk di Q${p.enteredPeriod}`}
                        >
                          x
                        </span>
                      ) : null}
                    </div>
                    {/* Fouls badges */}
                    <div className="mt-0.5 flex flex-wrap items-center gap-1">
                      {p.fouls.map((f) => {
                        const resolved = resolvePlayerFoulDisplay(f, ruleSet);
                        return (
                          <span
                            key={f.id}
                            className={`inline-flex items-center justify-center px-1 text-[10px] font-bold ${
                              resolved.circled ? 'rounded-full border' : 'rounded'
                            } ${
                              f.color === 'red'
                                ? 'bg-red-100 text-red-700 border-red-500'
                                : 'bg-blue-100 text-blue-800 border-blue-600'
                            }`}
                          >
                            {resolved.text}
                            {f.cancelled ? 'c' : ''}
                          </span>
                        );
                      })}
                      {p.overflowGD && (
                        <span className="rounded bg-red-600 px-1 text-[10px] font-bold text-white">
                          GD
                        </span>
                      )}
                      {dq && (
                        <span className="rounded bg-red-600 px-1.5 text-[10px] font-bold text-white">
                          OUT / GD
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Fast action buttons */}
                <div className="flex shrink-0 items-center gap-1">
                  {!hasEntered && !isFinished && (
                    <button
                      type="button"
                      onClick={() => onDispatch(markPlayerIn(match, side, p.id))}
                      title="Tandai pemain masuk (x)"
                      className="rounded border border-slate-300 bg-white px-1.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isFinished || dq}
                    onClick={() => onDispatch(addScore(match, side, p.id, 'FT'))}
                    className="rounded bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700 border border-emerald-200 hover:bg-emerald-100 disabled:opacity-35"
                    title="Free Throw (+1)"
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    disabled={isFinished || dq}
                    onClick={() => onDispatch(addScore(match, side, p.id, 'FG2'))}
                    className="rounded bg-blue-50 px-2 py-1 text-xs font-bold text-blue-700 border border-blue-200 hover:bg-blue-100 disabled:opacity-35"
                    title="2-Point Field Goal (+2)"
                  >
                    +2
                  </button>
                  <button
                    type="button"
                    disabled={isFinished || dq}
                    onClick={() => onDispatch(addScore(match, side, p.id, 'FG3'))}
                    className="rounded bg-indigo-50 px-2 py-1 text-xs font-bold text-indigo-700 border border-indigo-200 hover:bg-indigo-100 disabled:opacity-35"
                    title="3-Point Field Goal (+3)"
                  >
                    +3
                  </button>
                  <button
                    type="button"
                    disabled={isFinished || dq}
                    onClick={() => {
                      setFoulCancelled(false);
                      setFoulModal({ side, player: p });
                    }}
                    className="rounded bg-rose-50 px-2 py-1 text-xs font-bold text-rose-700 border border-rose-200 hover:bg-rose-100 disabled:opacity-35"
                    title="Catat Foul Pemain"
                  >
                    F ({p.fouls.length})
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Coach Foul Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-3 py-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-600">
              Head Coach: {team.coach || '-'}
            </span>
            <div className="flex items-center gap-1">
              {team.coachFouls.map((cf) => {
                const resolved = resolveCoachFoulDisplay(cf, ruleSet);
                return (
                  <span
                    key={cf.id}
                    className={`inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold ${
                      resolved.circled ? 'rounded-full border' : 'rounded'
                    } ${
                      cf.color === 'red'
                        ? 'bg-red-100 text-red-700 border-red-500'
                        : 'bg-blue-100 text-blue-800 border-blue-600'
                    }`}
                  >
                    {resolved.text}
                    {cf.cancelled ? 'c' : ''}
                  </span>
                );
              })}
              {coachOut && (
                <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  EJECTED
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            disabled={isFinished || coachOut}
            onClick={() => {
              setCoachFoulCancelled(false);
              setCoachFoulModal(side);
            }}
            className="rounded border border-rose-300 bg-white px-2 py-1 font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-40"
          >
            + Coach/Bench Foul
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Live Scoreboard & Controls */}
      <div className="rounded-xl border border-slate-200 bg-slate-900 p-4 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Score Display */}
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="text-right">
              <div className="text-xs font-medium text-blue-300">TEAM A</div>
              <div className="max-w-[140px] truncate text-sm font-bold sm:text-base">
                {match.teamA.name || 'TEAM A'}
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 font-mono text-3xl font-black tracking-tight sm:text-4xl">
              <span className="text-blue-400">{scoreA}</span>
              <span className="text-slate-500 text-2xl">:</span>
              <span className="text-amber-400">{scoreB}</span>
            </div>
            <div className="text-left">
              <div className="text-xs font-medium text-amber-300">TEAM B</div>
              <div className="max-w-[140px] truncate text-sm font-bold sm:text-base">
                {match.teamB.name || 'TEAM B'}
              </div>
            </div>
          </div>

          {/* Period & Ink Badge */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-1.5">
              <span className="text-xs text-slate-400">Periode:</span>
              <span className="font-mono text-sm font-black text-white">
                {isFinished ? 'FINAL' : getPeriodLabel(match.currentPeriod)}
              </span>
              {!isFinished && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    inkColor === 'red'
                      ? 'bg-red-600/30 text-red-300 border border-red-500/40'
                      : 'bg-blue-600/30 text-blue-300 border border-blue-500/40'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      inkColor === 'red' ? 'bg-red-500' : 'bg-blue-400'
                    }`}
                  />
                  Tinta {inkColor === 'red' ? 'Merah' : 'Biru'}
                </span>
              )}
            </div>

            {/* Undo / Redo */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={!canUndo}
                onClick={onUndo}
                title="Undo"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-35"
              >
                <Undo2 className="h-4 w-4" />
                Undo
              </button>
              <button
                type="button"
                disabled={!canRedo}
                onClick={onRedo}
                title="Redo"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-35"
              >
                <Redo2 className="h-4 w-4" />
              </button>
            </div>

            {/* Period / Finish actions */}
            {!isFinished ? (
              <>
                <button
                  type="button"
                  onClick={handleFillDummyQuarter}
                  title={`Isi data dummy pengujian untuk ${getPeriodLabel(match.currentPeriod)}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Dummy {getPeriodLabel(match.currentPeriod)}
                </button>
                <button
                  type="button"
                  onClick={handleEndPeriod}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  <StepForward className="h-4 w-4" />
                  Tutup {getPeriodLabel(match.currentPeriod)}
                </button>
                <button
                  type="button"
                  onClick={handleFinishMatch}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <Flag className="h-4 w-4" />
                  End Game
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onOpenSheet}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                <Printer className="h-4 w-4" />
                Lihat & Cetak PDF Scoresheet
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Two-Team Panels */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {renderTeamPanel('A')}
        {renderTeamPanel('B')}
      </div>

      {/* Log Aktivitas Bersusun (Row-by-Row + Select untuk Edit/Hapus) */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <ListOrdered className="h-4 w-4 text-blue-600" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Log Aktivitas Pertandingan ({activityLogs.length})
            </h4>
            <span className="hidden text-[11px] text-slate-400 sm:inline">
              • Klik baris untuk edit atau hapus jika salah input
            </span>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-0.5 text-[11px] font-semibold">
            {(
              [
                ['all', 'Semua'],
                ['score', 'Poin'],
                ['foul', 'Foul'],
                ['other', 'TO / HCC'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setLogFilter(key)}
                className={`rounded-md px-2.5 py-1 transition ${
                  logFilter === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Action Bar Koreksi untuk Baris yang Di-Select */}
        {selectedLog && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-200 bg-blue-50 px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded bg-blue-600 px-2 py-0.5 font-bold text-white">
                <Pencil className="h-3 w-3" />
                Aktivitas Dipilih
              </span>
              <span className="font-semibold text-slate-800">
                {getPeriodLabel(selectedLog.period)} • Team {selectedLog.side}
                {selectedLog.kind === 'score' &&
                  ` • #${selectedLog.playerJerseyNo} ${selectedLog.playerName}`}
                {selectedLog.kind === 'player_foul' &&
                  ` • #${selectedLog.playerJerseyNo} ${selectedLog.playerName} (Foul ${selectedLog.displayText})`}
                {selectedLog.kind === 'coach_foul' &&
                  ` • Head Coach (Foul ${selectedLog.displayText})`}
                {selectedLog.kind === 'timeout' &&
                  ` • Time-out ${selectedLog.half} (${selectedLog.minute}')`}
                {selectedLog.kind === 'hcc' &&
                  ` • HCC ${selectedLog.quarter}:${selectedLog.minute}'`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Koreksi cepat khusus Poin: ubah +1/+2/+3 atau ganti pemain */}
              {selectedLog.kind === 'score' && (
                <>
                  <div className="flex items-center gap-1">
                    {(['FT', 'FG2', 'FG3'] as ShotType[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() =>
                          onDispatch(
                            updateScoreEntry(match, selectedLog.entryId, {
                              shotType: st,
                            })
                          )
                        }
                        className={`rounded border px-2 py-1 font-bold ${
                          selectedLog.shotType === st
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {st === 'FT' ? '+1' : st === 'FG2' ? '+2' : '+3'}
                      </button>
                    ))}
                  </div>
                  <select
                    value={selectedLog.playerId}
                    onChange={(e) =>
                      onDispatch(
                        updateScoreEntry(match, selectedLog.entryId, {
                          playerId: e.target.value,
                        })
                      )
                    }
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
                    title="Ganti pemain pencetak poin"
                  >
                    {(selectedLog.side === 'A'
                      ? match.teamA.players
                      : match.teamB.players
                    ).map((p) => (
                      <option key={p.id} value={p.id}>
                        #{p.jerseyNo || '-'} {p.name || `Pemain #${p.slotIndex + 1}`}
                      </option>
                    ))}
                  </select>
                </>
              )}

              <button
                type="button"
                onClick={() => handleDeleteSelected(selectedLog)}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1 font-bold text-white hover:bg-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus Aktivitas
              </button>
              <button
                type="button"
                onClick={() => setSelectedLogUid(null)}
                className="rounded border border-slate-300 bg-white px-2 py-1 font-semibold text-slate-600 hover:bg-slate-100"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        {/* Tabel Log Bersusun Per Baris */}
        {filteredLogs.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-slate-400">
            Belum ada aktivitas tercatat pada kategori ini.
          </div>
        ) : (
          <div className="max-h-72 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-100 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-1.5 pl-4 pr-2 w-10">#</th>
                  <th className="py-1.5 px-2 w-16">Periode</th>
                  <th className="py-1.5 px-2 w-36">Tim</th>
                  <th className="py-1.5 px-2">Pemain / Ofisial</th>
                  <th className="py-1.5 px-2">Aktivitas</th>
                  <th className="py-1.5 pl-2 pr-4 text-right w-16">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map(({ item, seq }) => {
                  const isSelected = selectedLogUid === item.uid;
                  const teamName =
                    item.side === 'A'
                      ? match.teamA.name || 'TEAM A'
                      : match.teamB.name || 'TEAM B';

                  return (
                    <tr
                      key={item.uid}
                      onClick={() =>
                        setSelectedLogUid(isSelected ? null : item.uid)
                      }
                      className={`cursor-pointer transition ${
                        isSelected
                          ? 'bg-blue-50 ring-1 ring-inset ring-blue-400'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2 pl-4 pr-2 font-mono text-slate-400">
                        {seq}
                      </td>
                      <td className="py-2 px-2">
                        <span
                          className={`inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                            item.color === 'red'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {getPeriodLabel(item.period)}
                        </span>
                      </td>
                      <td className="py-2 px-2">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            item.side === 'A'
                              ? 'text-blue-700'
                              : 'text-amber-700'
                          }`}
                        >
                          <span className="font-mono text-[10px] opacity-75">
                            [{item.side}]
                          </span>
                          <span className="max-w-[100px] truncate">
                            {teamName}
                          </span>
                        </span>
                      </td>
                      <td className="py-2 px-2 font-medium text-slate-800">
                        {item.kind === 'score' || item.kind === 'player_foul' ? (
                          <span className="inline-flex items-center gap-1.5">
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                              #{item.playerJerseyNo}
                            </span>
                            <span>{item.playerName}</span>
                          </span>
                        ) : item.kind === 'coach_foul' ? (
                          <span>Head Coach / Bench</span>
                        ) : (
                          <span className="text-slate-500">Tim {item.side}</span>
                        )}
                      </td>
                      <td className="py-2 px-2">
                        {item.kind === 'score' && (
                          <span className="inline-flex items-center gap-1.5 font-bold">
                            <span
                              className={
                                item.color === 'red'
                                  ? 'text-red-600'
                                  : 'text-blue-700'
                              }
                            >
                              {item.shotType === 'FT'
                                ? '+1 FT (•)'
                                : item.shotType === 'FG2'
                                  ? '+2 FG (/)'
                                  : '+3 FG (◯)'}
                            </span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-800 border border-slate-200">
                              Skor → {item.cumulativeScore}
                            </span>
                          </span>
                        )}
                        {item.kind === 'player_foul' && (
                          <span className="inline-flex items-center gap-1.5 font-bold text-rose-700">
                            Foul
                            <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px]">
                              {item.displayText}
                              {item.cancelled ? 'c' : ''}
                            </span>
                          </span>
                        )}
                        {item.kind === 'coach_foul' && (
                          <span className="inline-flex items-center gap-1.5 font-bold text-rose-700">
                            Coach/Bench Foul
                            <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px]">
                              {item.displayText}
                              {item.cancelled ? 'c' : ''}
                            </span>
                          </span>
                        )}
                        {item.kind === 'timeout' && (
                          <span className="font-semibold text-slate-700">
                            Time-out ({item.half}) — Menit {item.minute}&apos;
                          </span>
                        )}
                        {item.kind === 'hcc' && (
                          <span className="font-semibold text-indigo-700">
                            Head Coach&apos;s Challenge ({item.quarter} • Menit{' '}
                            {item.minute}&apos;)
                          </span>
                        )}
                      </td>
                      <td className="py-2 pl-2 pr-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteSelected(item);
                          }}
                          title="Hapus aktivitas ini"
                          className="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Player Foul (FIBA 2026 B.8) */}
      {foulModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-rose-600" />
                <div>
                  <h3 className="font-bold text-slate-900">
                    Catat Foul ({ruleSet === 'fiba2026' ? 'FIBA 2026' : 'FIBA 2024'}) — #{foulModal.player.jerseyNo}{' '}
                    {foulModal.player.name || 'Pemain'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Team {foulModal.side} • Foul ke-{foulModal.player.fouls.length + 1} dari 5
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFoulModal(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <label className="mb-3 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={foulCancelled}
                onChange={(e) => setFoulCancelled(e.target.checked)}
                className="h-4 w-4 accent-blue-600"
              />
              Equal penalties cancelled — tambahkan huruf <code className="font-bold">c</code> (B.8.5)
            </label>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {playerFoulOptions.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => handlePlayerFoulSelect(opt.code)}
                  className="flex flex-col items-start rounded-lg border border-slate-200 p-2 text-left hover:border-rose-400 hover:bg-rose-50"
                >
                  <span className="font-mono text-sm font-black text-rose-700">
                    {opt.label}
                  </span>
                  <span className="text-[10.5px] leading-tight text-slate-600">
                    {opt.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Coach Foul (FIBA 2026 B.8.6) */}
      {coachFoulModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">
                Foul Head Coach / Bench — Team {coachFoulModal}
              </h3>
              <button
                type="button"
                onClick={() => setCoachFoulModal(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-2 text-xs text-slate-500">
              Sesuai FIBA 2026 (Art. 36.3.1), foul Coach/Bench tidak menambah Team Fouls.
            </p>
            <label className="mb-3 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={coachFoulCancelled}
                onChange={(e) => setCoachFoulCancelled(e.target.checked)}
                className="h-4 w-4 accent-blue-600"
              />
              Equal penalties cancelled (<code className="font-bold">c</code>)
            </label>
            <div className="space-y-1.5">
              {coachFoulOptions.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => handleCoachFoulSelect(opt.code)}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left hover:border-rose-400 hover:bg-rose-50"
                >
                  <span className="font-mono text-sm font-black text-rose-700">
                    {opt.label}
                  </span>
                  <span className="text-xs text-slate-600">{opt.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Timeout */}
      {timeoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleConfirmTimeout}
            className="w-full max-w-xs rounded-xl bg-white p-5 shadow-xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">
                Time-out — Team {timeoutModal}
              </h3>
              <button
                type="button"
                onClick={() => setTimeoutModal(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <label className="block text-xs font-medium text-slate-600">
              Menit ke berapa pada game clock? (misal: 1–10)
            </label>
            <input
              type="text"
              autoFocus
              maxLength={2}
              value={timeoutMinute}
              onChange={(e) => setTimeoutMinute(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-center font-mono text-lg font-bold focus:border-blue-500 focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTimeoutModal(null)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
              >
                Simpan Time-out
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Head Coach's Challenge (B.13) */}
      {hccModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleConfirmHcc}
            className="w-full max-w-xs rounded-xl bg-white p-5 shadow-xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">
                Head Coach&apos;s Challenge — Team {hccModal}
              </h3>
              <button
                type="button"
                onClick={() => setHccModal(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-2 text-xs text-slate-500">
              Periode otomatis: <strong>{getPeriodLabel(match.currentPeriod)}</strong>. Masukkan menit pada game clock:
            </p>
            <input
              type="text"
              autoFocus
              maxLength={2}
              value={hccMinute}
              onChange={(e) => setHccMinute(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-center font-mono text-lg font-bold focus:border-blue-500 focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setHccModal(null)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
              >
                Simpan HCC
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
