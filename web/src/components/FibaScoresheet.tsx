import React from 'react';
import {
  getEffectiveRuleSet,
  getPeriodScoreSummary,
  getTeamScore,
  getWinningTeamName,
  resolveCoachFoulDisplay,
  resolvePlayerFoulDisplay,
  type InkColor,
  type MatchState,
  type PeriodEndSnapshot,
  type RunningScoreEntry,
  type TeamData,
  type TeamSide,
} from '@shared/index';

interface FibaScoresheetProps {
  match: MatchState;
}

const INK_HEX: Record<InkColor, string> = {
  red: '#dc2626',
  blue: '#1d4ed8',
};

function inkClass(color: InkColor): string {
  return color === 'red' ? 'text-red-600' : 'text-blue-700';
}

/** Coretan dua garis sejajar (=) untuk kotak Time-out / Team Foul / HCC yang tidak terpakai */
const DoubleStrike: React.FC<{ color?: string }> = ({ color = '#111827' }) => (
  <svg
    viewBox="0 0 24 16"
    className="absolute inset-0 h-full w-full pointer-events-none"
    preserveAspectRatio="none"
  >
    <line x1="2" y1="6" x2="22" y2="6" stroke={color} strokeWidth="1.6" />
    <line x1="2" y1="10" x2="22" y2="10" stroke={color} strokeWidth="1.6" />
  </svg>
);

/** Silang penuh (X) sudut ke sudut untuk kotak Team Fouls (Diagram 12 FIBA 2026) */
const FullBoxCross: React.FC<{ color: InkColor }> = ({ color }) => (
  <svg
    viewBox="0 0 16 16"
    className="absolute inset-0 h-full w-full pointer-events-none"
    preserveAspectRatio="none"
  >
    <line
      x1="1.5"
      y1="1.5"
      x2="14.5"
      y2="14.5"
      stroke={INK_HEX[color]}
      strokeWidth="2.1"
      strokeLinecap="square"
    />
    <line
      x1="14.5"
      y1="1.5"
      x2="1.5"
      y2="14.5"
      stroke={INK_HEX[color]}
      strokeWidth="2.1"
      strokeLinecap="square"
    />
  </svg>
);

export const FibaScoresheet: React.FC<FibaScoresheetProps> = ({ match }) => {
  const ruleSet = getEffectiveRuleSet(match);
  const scoreA = getTeamScore(match, 'A');
  const scoreB = getTeamScore(match, 'B');
  const periodSummary = getPeriodScoreSummary(match);
  const winningTeam = match.status === 'finished' ? getWinningTeamName(match) : '';
  const isFinished = match.status === 'finished';

  // Map running score untuk pencarian O(1)
  const scoreMapA = new Map<number, RunningScoreEntry>();
  const scoreMapB = new Map<number, RunningScoreEntry>();
  for (const entry of match.runningScore) {
    if (entry.team === 'A') scoreMapA.set(entry.cumulativeScore, entry);
    else scoreMapB.set(entry.cumulativeScore, entry);
  }

  // Map penutup kuarter per angka skor
  const periodEndMapA = new Map<number, PeriodEndSnapshot>();
  const periodEndMapB = new Map<number, PeriodEndSnapshot>();
  for (const snap of match.periodEnds) {
    if (snap.cumulativeA > 0) periodEndMapA.set(snap.cumulativeA, snap);
    if (snap.cumulativeB > 0) periodEndMapB.set(snap.cumulativeB, snap);
  }

  const closedPeriods = new Set(match.periodEnds.map((p) => p.period));
  const h1Closed = closedPeriods.has(2) || isFinished;
  const h2Closed = closedPeriods.has(4) || isFinished;

  const renderTeamBlock = (side: TeamSide, team: TeamData) => {
    const timeoutsH1 = team.timeouts.filter((t) => t.half === 'H1');
    const timeoutsH2 = team.timeouts.filter((t) => t.half === 'H2');
    const timeoutsOT = team.timeouts.filter((t) => t.half === 'OT');

    const getTeamFoulMark = (period: 1 | 2 | 3 | 4, slot: number) =>
      team.teamFouls.find((tf) => tf.period === period && tf.slotIndex === slot);

    // Hitung jumlah pemain terisi untuk aturan garis penutup roster < 12 pemain (B.3.3.3)
    let lastFilledIdx = -1;
    team.players.forEach((p, idx) => {
      if (p.name.trim() !== '') lastFilledIdx = idx;
    });
    const filledPlayerCount = lastFilledIdx + 1;
    const hasEmptyRosterRows = filledPlayerCount > 0 && filledPlayerCount < 12;
    const activeRowsForQ2Line = hasEmptyRosterRows ? filledPlayerCount : 12;

    // Bangun SVG path untuk garis tebal BIRU pembatas akhir Q2 (B.8.7)
    // Koordinat viewBox: lebar 100 (5 kolom foul x 20), tinggi 120 (12 baris x 10)
    let q2StepPath = '';
    if (h1Closed && activeRowsForQ2Line > 0) {
      const counts = team.players
        .slice(0, activeRowsForQ2Line)
        .map((p) => Math.min(5, p.fouls.filter((f) => f.period <= 2).length));

      const pts: string[] = [];
      for (let i = 0; i < counts.length; i++) {
        const x = counts[i] * 20;
        const yTop = i * 10;
        const yBot = (i + 1) * 10;
        if (i === 0) {
          pts.push(`M ${x} ${yTop}`);
          pts.push(`L ${x} ${yBot}`);
        } else {
          pts.push(`L ${x} ${yTop}`);
          pts.push(`L ${x} ${yBot}`);
        }
      }
      q2StepPath = pts.join(' ');
    }

    // Jumlah foul H1 untuk Head Coach (untuk garis pembatas biru Q2 di kotak Head Coach)
    const coachH1Count = Math.min(
      3,
      team.coachFouls.filter((f) => f.period <= 2).length
    );

    return (
      <div className="border border-black">
        {/* Header Team + Time-outs + Team fouls + HCC (Diagram 9 & 12) */}
        <div className="border-b border-black px-1.5 py-1">
          <div className="flex items-baseline gap-1 text-[9px] font-bold">
            <span>Team {side}</span>
            <span className="flex-1 border-b border-black px-1 font-bold uppercase text-black">
              {team.name}
            </span>
          </div>

          <div className="mt-1 grid grid-cols-12 gap-1 text-[7.5px]">
            {/* Time-outs (kiri: H1, H2, OT) */}
            <div className="col-span-4">
              <div className="font-bold leading-tight">Time-outs</div>
              {/* H1: 2 kotak */}
              <div className="mt-0.5 flex items-center gap-1">
                <span className="w-4 font-bold">H1</span>
                <div className="flex">
                  {[0, 1].map((slot) => {
                    const to = timeoutsH1.find((t) => t.slotIndex === slot);
                    return (
                      <div
                        key={`h1_${slot}`}
                        className="relative -ml-[1px] flex h-[13px] w-[17px] items-center justify-center border border-black font-bold text-[8px]"
                      >
                        {to ? (
                          <span className={inkClass(to.color)}>{to.minute}</span>
                        ) : h1Closed ? (
                          <DoubleStrike color="#111827" />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
              {/* H2: 3 kotak */}
              <div className="mt-0.5 flex items-center gap-1">
                <span className="w-4 font-bold">H2</span>
                <div className="flex">
                  {[0, 1, 2].map((slot) => {
                    const to = timeoutsH2.find((t) => t.slotIndex === slot);
                    return (
                      <div
                        key={`h2_${slot}`}
                        className="relative -ml-[1px] flex h-[13px] w-[17px] items-center justify-center border border-black font-bold text-[8px]"
                      >
                        {to ? (
                          <span className={inkClass(to.color)}>{to.minute}</span>
                        ) : h2Closed ? (
                          <DoubleStrike color="#111827" />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
              {/* OT: 3 kotak */}
              <div className="mt-0.5 flex items-center gap-1">
                <span className="w-4 font-bold">OT</span>
                <div className="flex">
                  {[0, 1, 2].map((slot) => {
                    const to = timeoutsOT.find((t) => t.slotIndex === slot);
                    return (
                      <div
                        key={`ot_${slot}`}
                        className="relative -ml-[1px] flex h-[13px] w-[17px] items-center justify-center border border-black font-bold text-[8px]"
                      >
                        {to ? (
                          <span className={inkClass(to.color)}>{to.minute}</span>
                        ) : isFinished ? (
                          <DoubleStrike color="#111827" />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Team fouls (Q1-Q4 dengan angka 1 2 3 4 di dalam kotak) + HCC */}
            <div className="col-span-8">
              <div className="text-right font-bold leading-tight">Team fouls</div>
              {/* Q1 & Q2 */}
              <div className="mt-0.5 flex items-center justify-end gap-1">
                <span className="font-bold">Q1</span>
                <div className="flex">
                  {[0, 1, 2, 3].map((slot) => {
                    const mark = getTeamFoulMark(1, slot);
                    const p1Closed = closedPeriods.has(1) || isFinished;
                    return (
                      <div
                        key={`p1_${slot}`}
                        className="relative -ml-[1px] flex h-[13px] w-[14px] items-center justify-center border border-black font-semibold text-[7.5px]"
                      >
                        <span className="text-slate-700">{slot + 1}</span>
                        {mark ? (
                          <FullBoxCross color={mark.color} />
                        ) : p1Closed ? (
                          <DoubleStrike color="#dc2626" />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
                <span className="ml-1 font-bold">Q2</span>
                <div className="flex">
                  {[0, 1, 2, 3].map((slot) => {
                    const mark = getTeamFoulMark(2, slot);
                    const p2Closed = closedPeriods.has(2) || isFinished;
                    return (
                      <div
                        key={`p2_${slot}`}
                        className="relative -ml-[1px] flex h-[13px] w-[14px] items-center justify-center border border-black font-semibold text-[7.5px]"
                      >
                        <span className="text-slate-700">{slot + 1}</span>
                        {mark ? (
                          <FullBoxCross color={mark.color} />
                        ) : p2Closed ? (
                          <DoubleStrike color="#111827" />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Q3 & Q4 */}
              <div className="mt-0.5 flex items-center justify-end gap-1">
                <span className="font-bold">Q3</span>
                <div className="flex">
                  {[0, 1, 2, 3].map((slot) => {
                    const mark = getTeamFoulMark(3, slot);
                    const p3Closed = closedPeriods.has(3) || isFinished;
                    return (
                      <div
                        key={`p3_${slot}`}
                        className="relative -ml-[1px] flex h-[13px] w-[14px] items-center justify-center border border-black font-semibold text-[7.5px]"
                      >
                        <span className="text-slate-700">{slot + 1}</span>
                        {mark ? (
                          <FullBoxCross color={mark.color} />
                        ) : p3Closed ? (
                          <DoubleStrike color="#dc2626" />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
                <span className="ml-1 font-bold">Q4</span>
                <div className="flex">
                  {[0, 1, 2, 3].map((slot) => {
                    const mark = getTeamFoulMark(4, slot);
                    const p4Closed = isFinished;
                    return (
                      <div
                        key={`p4_${slot}`}
                        className="relative -ml-[1px] flex h-[13px] w-[14px] items-center justify-center border border-black font-semibold text-[7.5px]"
                      >
                        <span className="text-slate-700">{slot + 1}</span>
                        {mark ? (
                          <FullBoxCross color={mark.color} />
                        ) : p4Closed ? (
                          <DoubleStrike color="#111827" />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* HCC (Head Coach's Challenge — B.13) */}
              <div className="mt-0.5 flex items-center justify-start pl-3 gap-1">
                <span className="font-bold">HCC</span>
                <div className="flex">
                  <div className="relative flex h-[13px] w-[18px] items-center justify-center border border-black font-bold text-[7.5px]">
                    {team.hcc ? (
                      <span className={inkClass(team.hcc.color)}>
                        {team.hcc.quarter}
                      </span>
                    ) : isFinished ? (
                      <DoubleStrike color="#111827" />
                    ) : null}
                  </div>
                  <div className="relative -ml-[1px] flex h-[13px] w-[18px] items-center justify-center border border-black font-bold text-[7.5px]">
                    {team.hcc ? (
                      <span className={inkClass(team.hcc.color)}>
                        {team.hcc.minute}
                      </span>
                    ) : isFinished ? (
                      <DoubleStrike color="#111827" />
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Header Tabel Pemain */}
        <div className="grid grid-cols-100 border-b border-black bg-slate-50 text-center text-[7px] font-bold">
          <div className="col-span-11 border-r border-black py-0.5 leading-tight text-[6px]">
            Licence
            <br />
            no.
          </div>
          <div className="col-span-43 border-r border-black flex items-center justify-center text-[8px]">
            Players
          </div>
          <div className="col-span-8 border-r border-black flex items-center justify-center text-[7.5px]">
            No.
          </div>
          <div className="col-span-8 border-r border-black py-0.5 leading-tight text-[6px]">
            Player
            <br />
            in
          </div>
          <div className="col-span-30">
            <div className="border-b border-black text-[7px] leading-tight">
              Fouls
            </div>
            <div className="grid grid-cols-5 text-[6.5px] leading-tight">
              <span className="border-r border-black">1</span>
              <span className="border-r border-black">2</span>
              <span className="border-r border-black">3</span>
              <span className="border-r border-black">4</span>
              <span>5</span>
            </div>
          </div>
        </div>

        {/* Body 12 Baris Pemain + Overlay SVG (Garis Pembatas Q2 Biru & Penutupan Roster < 12) */}
        <div className="relative">
          {team.players.map((p, rowIdx) => {
            const enteredColor: InkColor =
              p.enteredPeriod === 1 || p.enteredPeriod === 3 ? 'red' : 'blue';
            const isEmptyRowBelowLastPlayer =
              hasEmptyRosterRows && rowIdx >= filledPlayerCount;
            const remainingFoulsStart = p.fouls.length;
            const didNotPlay =
              !p.isStarter && p.enteredPeriod === null && p.fouls.length === 0;

            return (
              <div
                key={p.id}
                className="relative grid h-[15px] grid-cols-100 border-b border-black text-[7.5px] leading-none"
              >
                <div className="col-span-11 flex items-center border-r border-black px-0.5 text-[6.8px] truncate text-black">
                  {p.licenceNo}
                </div>
                <div className="col-span-43 flex items-center border-r border-black px-1 font-medium uppercase truncate text-black">
                  {p.name}
                  {p.isCaptain && p.name ? (
                    <span className="ml-0.5 font-bold text-[6.8px]">(CAP)</span>
                  ) : null}
                </div>
                <div className="col-span-8 flex items-center justify-center border-r border-black font-bold">
                  {p.jerseyNo}
                </div>
                <div className="relative col-span-8 flex items-center justify-center border-r border-black font-bold">
                  {p.isStarter ? (
                    <span className="inline-flex h-[11.5px] w-[11.5px] items-center justify-center rounded-full border border-red-600 text-[8px] leading-none text-blue-700">
                      x
                    </span>
                  ) : p.enteredPeriod !== null ? (
                    <span className={`text-[9px] leading-none ${inkClass(enteredColor)}`}>
                      x
                    </span>
                  ) : isFinished && !isEmptyRowBelowLastPlayer && didNotPlay ? (
                    <svg
                      viewBox="0 0 100 10"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
                    >
                      <line
                        x1="15"
                        y1="5"
                        x2="100"
                        y2="5"
                        stroke="#111827"
                        strokeWidth="1.6"
                      />
                    </svg>
                  ) : null}
                </div>

                {/* 5 Kotak Fouls */}
                <div className="relative col-span-30 grid grid-cols-5">
                  {[0, 1, 2, 3, 4].map((fIdx) => {
                    const foul = p.fouls[fIdx];
                    return (
                      <div
                        key={fIdx}
                        className={`relative flex items-center justify-center font-bold text-[7px] leading-none ${
                          fIdx < 4 ? 'border-r border-black' : ''
                        }`}
                      >
                        {foul ? (() => {
                          const resolved = resolvePlayerFoulDisplay(foul, ruleSet);
                          return (
                            <span
                              className={`inline-flex items-center justify-center leading-none ${inkClass(
                                foul.color
                              )} ${
                                resolved.circled
                                  ? `h-[12px] min-w-[12px] rounded-full border px-[1px] ${
                                      foul.color === 'red'
                                        ? 'border-red-600'
                                        : 'border-blue-700'
                                    }`
                                  : ''
                              }`}
                            >
                              {resolved.text}
                              {foul.cancelled ? (
                                <span className="text-[5.5px] lowercase">c</span>
                              ) : null}
                            </span>
                          );
                        })() : null}
                      </div>
                    );
                  })}

                  {/* Garis horizontal tebal HITAM menyambung untuk sisa kotak foul saat End Game (B.8.7) */}
                  {isFinished &&
                    !isEmptyRowBelowLastPlayer &&
                    remainingFoulsStart < 5 && (
                      <svg
                        viewBox="0 0 100 10"
                        preserveAspectRatio="none"
                        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
                      >
                        <line
                          x1={didNotPlay ? 0 : remainingFoulsStart * 20 + 2}
                          y1="5"
                          x2="98"
                          y2="5"
                          stroke="#111827"
                          strokeWidth="1.6"
                        />
                      </svg>
                    )}

                  {/* Overflow GD di luar kolom 5 (Diagram 12: SANCHES #42) */}
                  {p.overflowGD && (
                    <span
                      className={`pointer-events-none absolute -right-3.5 top-1/2 -translate-y-1/2 text-[6.5px] font-extrabold ${inkClass(
                        p.overflowGD.color
                      )}`}
                    >
                      GD
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {/* Overlay Garis Tebal BIRU Pembatas Akhir Q2 (B.8.7) pada area kolom Fouls (30% kanan) */}
          {h1Closed && q2StepPath && (
            <svg
              viewBox="0 0 100 120"
              preserveAspectRatio="none"
              className="pointer-events-none absolute right-0 top-0 z-20 h-full w-[30%]"
            >
              <path
                d={q2StepPath}
                fill="none"
                stroke="#1d4ed8"
                strokeWidth="2.4"
                strokeLinecap="square"
                strokeLinejoin="miter"
              />
            </svg>
          )}

          {/* Overlay Garis Penutup Roster jika Pemain < 12 Orang (B.3.3.3 & Diagram 11) */}
          {hasEmptyRosterRows && (
            <svg
              viewBox="0 0 100 120"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 z-20 h-full w-full"
            >
              {/* Garis horizontal di baris kosong pertama dari Licence s.d. batas Fouls (x=70) */}
              <line
                x1="0"
                y1={filledPlayerCount * 10 + 5}
                x2="70"
                y2={filledPlayerCount * 10 + 5}
                stroke="#111827"
                strokeWidth="1.3"
              />
              {/* Jika pemain < 11, lanjut diagonal ke pojok kanan bawah kolom Fouls */}
              {filledPlayerCount < 11 ? (
                <line
                  x1="70"
                  y1={filledPlayerCount * 10 + 5}
                  x2="100"
                  y2="120"
                  stroke="#111827"
                  strokeWidth="1.3"
                />
              ) : (
                <line
                  x1="70"
                  y1={filledPlayerCount * 10 + 5}
                  x2="100"
                  y2={filledPlayerCount * 10 + 5}
                  stroke="#111827"
                  strokeWidth="1.3"
                />
              )}
            </svg>
          )}
        </div>

        {/* Head Coach (dengan Licence no. + 3 kotak foul + garis Q2 biru) */}
        <div className="grid h-[15.5px] grid-cols-100 border-b border-black text-[7.5px]">
          <div className="col-span-25 flex items-center border-r border-black px-1 font-bold">
            Head coach
          </div>
          <div className="col-span-11 flex items-center justify-center border-r border-black px-0.5 text-[6.8px] text-black">
            {team.coachLicenceNo}
          </div>
          <div className="col-span-46 flex items-center border-r border-black px-1 font-medium uppercase truncate text-black">
            {team.coach}
          </div>
          <div className="relative col-span-18 grid grid-cols-3">
            {[0, 1, 2].map((idx) => {
              const cf = team.coachFouls[idx];
              return (
                <div
                  key={idx}
                  className={`flex items-center justify-center font-bold text-[7px] ${
                    idx < 2 ? 'border-r border-black' : ''
                  }`}
                >
                  {cf ? (() => {
                    const resolved = resolveCoachFoulDisplay(cf, ruleSet);
                    return (
                      <span
                        className={`inline-flex items-center justify-center leading-none ${inkClass(
                          cf.color
                        )} ${
                          resolved.circled
                            ? `h-[12px] min-w-[12px] rounded-full border px-[1px] ${
                                cf.color === 'red'
                                  ? 'border-red-600'
                                  : 'border-blue-700'
                              }`
                            : ''
                        }`}
                      >
                        {resolved.text}
                        {cf.cancelled ? (
                          <span className="text-[5.5px] lowercase">c</span>
                        ) : null}
                      </span>
                    );
                  })() : null}
                </div>
              );
            })}
            {/* Garis pembatas Q2 BIRU untuk kotak foul Head Coach */}
            {h1Closed && (
              <svg
                viewBox="0 0 90 10"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 z-20 h-full w-full"
              >
                <line
                  x1={coachH1Count * 30}
                  y1="0"
                  x2={coachH1Count * 30}
                  y2="10"
                  stroke="#1d4ed8"
                  strokeWidth="2.8"
                />
              </svg>
            )}
            {/* Garis horizontal HITAM penutup sisa kotak foul Head Coach saat End Game */}
            {isFinished && team.coachFouls.length < 3 && (
              <svg
                viewBox="0 0 90 10"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 z-10 h-full w-full"
              >
                <line
                  x1={team.coachFouls.length * 30 + 2}
                  y1="5"
                  x2="88"
                  y2="5"
                  stroke="#111827"
                  strokeWidth="1.6"
                />
              </svg>
            )}
          </div>
        </div>

        {/* First Assistant Coach (Diagram 9 & 12) */}
        <div className="grid h-[15.5px] grid-cols-100 text-[7.5px]">
          <div className="col-span-25 flex items-center border-r border-black px-1 font-bold leading-none text-[6.8px]">
            First assistant coach
          </div>
          <div className="col-span-11 flex items-center justify-center border-r border-black px-0.5 text-[6.8px] text-black">
            {team.assistantCoachLicenceNo}
          </div>
          <div className="col-span-46 flex items-center border-r border-black px-1 font-medium uppercase truncate text-black">
            {team.assistantCoach}
          </div>
          <div className="relative col-span-18 grid grid-cols-3">
            <div className="border-r border-black" />
            <div className="border-r border-black" />
            <div />
            {isFinished && (
              <svg
                viewBox="0 0 90 10"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 z-10 h-full w-full"
              >
                <line
                  x1="2"
                  y1="5"
                  x2="88"
                  y2="5"
                  stroke="#111827"
                  strokeWidth="1.6"
                />
              </svg>
            )}
          </div>
        </div>
      </div>
    );
  };

  /** Render 1 blok Running Score (40 baris: 1-40, 41-80, 81-120, 121-160) */
  const renderRunningScoreBlock = (startNum: number) => {
    const endNum = startNum + 39;
    const rows = Array.from({ length: 40 }, (_, i) => startNum + i);

    const drawEndDiagA =
      isFinished &&
      ((scoreA >= startNum && scoreA < endNum) || (scoreA === 0 && startNum === 1));
    const drawEndDiagB =
      isFinished &&
      ((scoreB >= startNum && scoreB < endNum) || (scoreB === 0 && startNum === 1));

    const diagStartRowA = scoreA === 0 ? 0 : scoreA - startNum + 1;
    const diagStartRowB = scoreB === 0 ? 0 : scoreB - startNum + 1;

    return (
      <div
        key={startNum}
        className="relative flex-1 border-r border-black last:border-r-0"
      >
        {/* Sub-header A | B */}
        <div className="grid grid-cols-4 border-b border-black text-center text-[8px] font-bold leading-[14px]">
          <div className="col-span-2 border-r border-black">A</div>
          <div className="col-span-2">B</div>
        </div>

        {/* 40 Baris Skor */}
        <div className="relative">
          {rows.map((num) => {
            const entryA = scoreMapA.get(num);
            const entryB = scoreMapB.get(num);
            const endA = periodEndMapA.get(num);
            const endB = periodEndMapB.get(num);
            const isFinalA = isFinished && scoreA === num;
            const isFinalB = isFinished && scoreB === num;

            return (
              <div
                key={num}
                className="grid h-[15px] grid-cols-4 border-b border-slate-400 text-center text-[7.5px] leading-none last:border-b-0"
              >
                {/* Kolom No. Pemain A */}
                <div className="relative flex items-center justify-center border-r border-slate-400 font-bold">
                  {entryA && (
                    <span
                      className={`inline-flex items-center justify-center leading-none ${inkClass(
                        entryA.color
                      )} ${
                        entryA.shotType === 'FG3'
                          ? `h-[12px] min-w-[12px] rounded-full border px-0.5 ${
                              entryA.color === 'red'
                                ? 'border-red-600'
                                : 'border-blue-700'
                            }`
                          : ''
                      }`}
                    >
                      {entryA.playerJerseyNo}
                    </span>
                  )}
                  {/* Garis tutup kuarter / 2 garis paralel akhir game (Diagram 14) */}
                  {isFinalA ? (
                    <svg
                      viewBox="0 0 20 15"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                    >
                      <line x1="0" y1="12.5" x2="20" y2="12.5" stroke="#111827" strokeWidth="1.2" />
                      <line x1="0" y1="14.5" x2="20" y2="14.5" stroke="#111827" strokeWidth="1.2" />
                    </svg>
                  ) : endA ? (
                    <svg
                      viewBox="0 0 20 15"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                    >
                      <line
                        x1="0"
                        y1="14"
                        x2="20"
                        y2="14"
                        stroke={INK_HEX[endA.color]}
                        strokeWidth="1.8"
                      />
                    </svg>
                  ) : null}
                </div>

                {/* Kolom Angka Skor A */}
                <div className="relative flex items-center justify-center border-r border-black font-semibold text-slate-800">
                  <span className="relative z-0 text-[7px]">{num}</span>
                  {entryA && (
                    <svg
                      viewBox="0 0 20 15"
                      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
                    >
                      {entryA.shotType === 'FT' ? (
                        <circle
                          cx="10"
                          cy="7.5"
                          r="3.2"
                          fill={INK_HEX[entryA.color]}
                          fillOpacity="0.85"
                        />
                      ) : (
                        <line
                          x1="3"
                          y1="13"
                          x2="17"
                          y2="2"
                          stroke={INK_HEX[entryA.color]}
                          strokeWidth="1.6"
                        />
                      )}
                    </svg>
                  )}
                  {(endA || isFinalA) && (
                    <svg
                      viewBox="0 0 20 15"
                      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                    >
                      <ellipse
                        cx="10"
                        cy="7.5"
                        rx="8.2"
                        ry="6"
                        fill="none"
                        stroke={isFinalA ? '#111827' : INK_HEX[endA!.color]}
                        strokeWidth={isFinalA ? '1.7' : '1.4'}
                      />
                      {isFinalA ? (
                        <>
                          <line x1="0" y1="12.5" x2="20" y2="12.5" stroke="#111827" strokeWidth="1.2" />
                          <line x1="0" y1="14.5" x2="20" y2="14.5" stroke="#111827" strokeWidth="1.2" />
                        </>
                      ) : (
                        <line
                          x1="0"
                          y1="14"
                          x2="20"
                          y2="14"
                          stroke={INK_HEX[endA!.color]}
                          strokeWidth="1.8"
                        />
                      )}
                    </svg>
                  )}
                </div>

                {/* Kolom Angka Skor B */}
                <div className="relative flex items-center justify-center border-r border-slate-400 font-semibold text-slate-800">
                  <span className="relative z-0 text-[7px]">{num}</span>
                  {entryB && (
                    <svg
                      viewBox="0 0 20 15"
                      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
                    >
                      {entryB.shotType === 'FT' ? (
                        <circle
                          cx="10"
                          cy="7.5"
                          r="3.2"
                          fill={INK_HEX[entryB.color]}
                          fillOpacity="0.85"
                        />
                      ) : (
                        <line
                          x1="3"
                          y1="13"
                          x2="17"
                          y2="2"
                          stroke={INK_HEX[entryB.color]}
                          strokeWidth="1.6"
                        />
                      )}
                    </svg>
                  )}
                  {(endB || isFinalB) && (
                    <svg
                      viewBox="0 0 20 15"
                      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                    >
                      <ellipse
                        cx="10"
                        cy="7.5"
                        rx="8.2"
                        ry="6"
                        fill="none"
                        stroke={isFinalB ? '#111827' : INK_HEX[endB!.color]}
                        strokeWidth={isFinalB ? '1.7' : '1.4'}
                      />
                      {isFinalB ? (
                        <>
                          <line x1="0" y1="12.5" x2="20" y2="12.5" stroke="#111827" strokeWidth="1.2" />
                          <line x1="0" y1="14.5" x2="20" y2="14.5" stroke="#111827" strokeWidth="1.2" />
                        </>
                      ) : (
                        <line
                          x1="0"
                          y1="14"
                          x2="20"
                          y2="14"
                          stroke={INK_HEX[endB!.color]}
                          strokeWidth="1.8"
                        />
                      )}
                    </svg>
                  )}
                </div>

                {/* Kolom No. Pemain B */}
                <div className="relative flex items-center justify-center font-bold">
                  {entryB && (
                    <span
                      className={`inline-flex items-center justify-center leading-none ${inkClass(
                        entryB.color
                      )} ${
                        entryB.shotType === 'FG3'
                          ? `h-[12px] min-w-[12px] rounded-full border px-0.5 ${
                              entryB.color === 'red'
                                ? 'border-red-600'
                                : 'border-blue-700'
                            }`
                          : ''
                      }`}
                    >
                      {entryB.playerJerseyNo}
                    </span>
                  )}
                  {isFinalB ? (
                    <svg
                      viewBox="0 0 20 15"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                    >
                      <line x1="0" y1="12.5" x2="20" y2="12.5" stroke="#111827" strokeWidth="1.2" />
                      <line x1="0" y1="14.5" x2="20" y2="14.5" stroke="#111827" strokeWidth="1.2" />
                    </svg>
                  ) : endB ? (
                    <svg
                      viewBox="0 0 20 15"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                    >
                      <line
                        x1="0"
                        y1="14"
                        x2="20"
                        y2="14"
                        stroke={INK_HEX[endB.color]}
                        strokeWidth="1.8"
                      />
                    </svg>
                  ) : null}
                </div>
              </div>
            );
          })}

          {/* Garis DIAGONAL miring penutup akhir pertandingan (Diagram 14 & B.12.3) */}
          {drawEndDiagA && diagStartRowA < 40 && (
            <svg
              className="pointer-events-none absolute left-0 top-0 z-30 h-full w-1/2"
              viewBox="0 0 100 400"
              preserveAspectRatio="none"
            >
              <line
                x1="4"
                y1={diagStartRowA * 10}
                x2="96"
                y2="400"
                stroke="#111827"
                strokeWidth="2.4"
              />
            </svg>
          )}
          {drawEndDiagB && diagStartRowB < 40 && (
            <svg
              className="pointer-events-none absolute right-0 top-0 z-30 h-full w-1/2"
              viewBox="0 0 100 400"
              preserveAspectRatio="none"
            >
              <line
                x1="4"
                y1={diagStartRowB * 10}
                x2="96"
                y2="400"
                stroke="#111827"
                strokeWidth="2.4"
              />
            </svg>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="fiba-sheet-a4 mx-auto w-[794px] bg-white p-4 text-black shadow-lg border border-slate-300 select-none">
      {/* HEADER RESMI FIBA 2026 (Diagram 9 & 10) */}
      <div className="mb-1.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-11 w-11 flex-col items-center justify-center rounded border-2 border-black bg-slate-900 text-white">
            <span className="text-[11px] font-black tracking-tighter leading-none">
              IBASI
            </span>
            <span className="text-[6.5px] font-semibold tracking-wider text-amber-300">
              {ruleSet === 'fiba2026' ? 'FIBA 2026' : 'FIBA 2024'}
            </span>
          </div>
        </div>
        <div className="flex-1 text-center">
          <div className="text-[9.5px] font-bold tracking-wide">
            FEDERATION INTERNATIONALE DE BASKETBALL
          </div>
          <div className="text-[9.5px] font-bold tracking-wide">
            INTERNATIONAL BASKETBALL FEDERATION
          </div>
          <div className="text-[14px] font-black tracking-widest">
            SCORESHEET
          </div>
        </div>
        <div className="w-12 text-right text-[7px] text-slate-500">
          Appendix B
        </div>
      </div>

      {/* Baris Team A & Team B di atas */}
      <div className="mb-1 grid grid-cols-2 gap-3 text-[9.5px] font-bold">
        <div className="flex items-baseline gap-1">
          <span>Team A</span>
          <span className="flex-1 border-b border-black px-1 uppercase text-black">
            {match.teamA.name}
          </span>
        </div>
        <div className="flex items-baseline gap-1">
          <span>Team B</span>
          <span className="flex-1 border-b border-black px-1 uppercase text-black">
            {match.teamB.name}
          </span>
        </div>
      </div>

      {/* Kotak Administrasi Pertandingan (Diagram 10) */}
      <div className="mb-1.5 border border-black px-2 py-1 text-[8.5px]">
        <div className="grid grid-cols-12 gap-2">
          <div className="col-span-4 flex items-baseline gap-1">
            <span className="font-bold">Competition</span>
            <span className="flex-1 border-b border-black px-1 truncate text-black">
              {match.metadata.competition}
            </span>
          </div>
          <div className="col-span-2 flex items-baseline gap-1">
            <span className="font-bold">Date</span>
            <span className="flex-1 border-b border-black px-1 truncate text-black">
              {match.metadata.date}
            </span>
          </div>
          <div className="col-span-2 flex items-baseline gap-1">
            <span className="font-bold">Time</span>
            <span className="flex-1 border-b border-black px-1 truncate text-black">
              {match.metadata.time}
            </span>
          </div>
          <div className="col-span-4 flex items-baseline gap-1">
            <span className="font-bold">Crew chief</span>
            <span className="flex-1 border-b border-black px-1 truncate text-black">
              {match.metadata.referee}
            </span>
          </div>
        </div>
        <div className="mt-1 grid grid-cols-12 gap-2">
          <div className="col-span-3 flex items-baseline gap-1">
            <span className="font-bold">Game No.</span>
            <span className="flex-1 border-b border-black px-1 truncate text-black">
              {match.metadata.gameNo}
            </span>
          </div>
          <div className="col-span-3 flex items-baseline gap-1">
            <span className="font-bold">Place</span>
            <span className="flex-1 border-b border-black px-1 truncate text-black">
              {match.metadata.place}
            </span>
          </div>
          <div className="col-span-3 flex items-baseline gap-1">
            <span className="font-bold">Umpire 1</span>
            <span className="flex-1 border-b border-black px-1 truncate text-black">
              {match.metadata.umpire1}
            </span>
          </div>
          <div className="col-span-3 flex items-baseline gap-1">
            <span className="font-bold">Umpire 2</span>
            <span className="flex-1 border-b border-black px-1 truncate text-black">
              {match.metadata.umpire2}
            </span>
          </div>
        </div>
      </div>

      {/* BODY UTAMA */}
      <div className="grid grid-cols-12 gap-1.5">
        {/* KOLOM KIRI (6/12) */}
        <div className="col-span-6 flex flex-col justify-between gap-1.5">
          {renderTeamBlock('A', match.teamA)}
          {renderTeamBlock('B', match.teamB)}

          {/* Table Officials, Referees, & Protest (Diagram 15) */}
          <div className="border border-black p-1.5 text-[8.2px]">
            <div className="space-y-1">
              <div className="flex items-baseline gap-1">
                <span className="w-28 font-bold">Scorer</span>
                <span className="flex-1 border-b border-black px-1 uppercase text-black">
                  {match.metadata.scorekeeper}
                </span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="w-28 font-bold">Assistant scorer</span>
                <span className="flex-1 border-b border-black px-1 uppercase text-black">
                  {match.metadata.assistantScorekeeper}
                </span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="w-28 font-bold">Timer</span>
                <span className="flex-1 border-b border-black px-1 uppercase text-black">
                  {match.metadata.timekeeper}
                </span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="w-28 font-bold">Shot clock operator</span>
                <span className="flex-1 border-b border-black px-1 uppercase text-black">
                  {match.metadata.shotClockOperator}
                </span>
              </div>
            </div>

            <div className="my-1.5 border-t border-black" />

            <div className="space-y-1">
              <div className="flex items-baseline gap-1">
                <span className="w-20 font-bold">Crew Chief</span>
                <span className="flex-1 border-b border-black px-1 text-black">
                  {match.metadata.referee}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-baseline gap-1">
                  <span className="font-bold">Umpire 1</span>
                  <span className="flex-1 border-b border-black px-1 truncate text-black">
                    {match.metadata.umpire1}
                  </span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="font-bold">Umpire 2</span>
                  <span className="flex-1 border-b border-black px-1 truncate text-black">
                    {match.metadata.umpire2}
                  </span>
                </div>
              </div>
            </div>

            <div className="my-1.5 border-t border-black" />

            <div className="flex items-baseline gap-1 text-[7.8px]">
              <span className="font-bold">
                Captain&apos;s signature in case of protest
              </span>
              <span className="flex-1 border-b border-black px-1 text-black">
                {match.metadata.protestCaptainName}
              </span>
            </div>
          </div>
        </div>

        {/* KOLOM KANAN (6/12): RUNNING SCORE + RINGKASAN SKOR */}
        <div className="col-span-6 flex flex-col justify-between gap-1.5">
          {/* RUNNING SCORE */}
          <div className="border border-black">
            <div className="border-b border-black py-0.5 text-center text-[10px] font-black tracking-wider">
              RUNNING SCORE
            </div>
            <div className="flex">
              {renderRunningScoreBlock(1)}
              {renderRunningScoreBlock(41)}
              {renderRunningScoreBlock(81)}
              {renderRunningScoreBlock(121)}
            </div>
          </div>

          {/* RINGKASAN SKOR (Diagram 15) */}
          <div className="border border-black p-2 text-[8.8px]">
            <div className="grid grid-cols-12 gap-y-0.5">
              <div className="col-span-3 font-bold">Scores</div>
              <div className="col-span-9 space-y-0.5">
                <div className="flex items-center justify-between">
                  <span className="w-24 font-bold">Quarter ①</span>
                  <span>
                    A{' '}
                    <span className="inline-block w-10 border-b border-black text-center font-bold text-red-600">
                      {periodSummary.q1A ?? ''}
                    </span>
                  </span>
                  <span>
                    B{' '}
                    <span className="inline-block w-10 border-b border-black text-center font-bold text-red-600">
                      {periodSummary.q1B ?? ''}
                    </span>
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="w-24 font-bold">Quarter ②</span>
                  <span>
                    A{' '}
                    <span className="inline-block w-10 border-b border-black text-center font-bold text-blue-700">
                      {periodSummary.q2A ?? ''}
                    </span>
                  </span>
                  <span>
                    B{' '}
                    <span className="inline-block w-10 border-b border-black text-center font-bold text-blue-700">
                      {periodSummary.q2B ?? ''}
                    </span>
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="w-24 font-bold">Quarter ③</span>
                  <span>
                    A{' '}
                    <span className="inline-block w-10 border-b border-black text-center font-bold text-red-600">
                      {periodSummary.q3A ?? ''}
                    </span>
                  </span>
                  <span>
                    B{' '}
                    <span className="inline-block w-10 border-b border-black text-center font-bold text-red-600">
                      {periodSummary.q3B ?? ''}
                    </span>
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="w-24 font-bold">Quarter ④</span>
                  <span>
                    A{' '}
                    <span className="inline-block w-10 border-b border-black text-center font-bold text-blue-700">
                      {periodSummary.q4A ?? ''}
                    </span>
                  </span>
                  <span>
                    B{' '}
                    <span className="inline-block w-10 border-b border-black text-center font-bold text-blue-700">
                      {periodSummary.q4B ?? ''}
                    </span>
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="w-24 font-bold">Overtimes</span>
                  <span>
                    A{' '}
                    <span className="inline-block w-10 border-b border-black text-center font-bold text-black">
                      {periodSummary.otA !== null
                        ? periodSummary.otA
                        : isFinished
                          ? '/'
                          : ''}
                    </span>
                  </span>
                  <span>
                    B{' '}
                    <span className="inline-block w-10 border-b border-black text-center font-bold text-black">
                      {periodSummary.otB !== null
                        ? periodSummary.otB
                        : isFinished
                          ? '/'
                          : ''}
                    </span>
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-2 border-t border-black pt-1.5 flex items-center justify-between font-bold text-[9.5px]">
              <span>Final Score</span>
              <span>
                Team A{' '}
                <span className="inline-block w-11 border-b border-black text-center font-black text-black">
                  {isFinished ? scoreA : ''}
                </span>
              </span>
              <span>
                Team B{' '}
                <span className="inline-block w-11 border-b border-black text-center font-black text-black">
                  {isFinished ? scoreB : ''}
                </span>
              </span>
            </div>

            <div className="mt-1.5 flex items-baseline gap-2 text-[9px] font-bold">
              <span>Name of winning team</span>
              <span className="flex-1 border-b border-black px-1 text-center uppercase text-black">
                {winningTeam}
              </span>
            </div>

            <div className="mt-1.5 border-t border-black pt-1 flex items-baseline gap-2 text-[8.5px] font-bold">
              <span>Game ended at (hh:mm)</span>
              <span className="w-20 border-b border-black px-1 text-center text-black">
                {match.metadata.gameEndedAt}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
