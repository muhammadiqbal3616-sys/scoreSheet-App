import React from 'react';
import {
  Play,
  Sparkles,
  Users,
  ClipboardList,
  Shield,
  CheckCircle2,
} from 'lucide-react';
import {
  getEffectiveRuleSet,
  toggleStarter,
  type MatchMetadata,
  type MatchState,
  type Player,
  type RuleSet,
  type TeamSide,
} from '@shared/index';

interface MatchSetupViewProps {
  match: MatchState;
  onChange: (next: MatchState) => void;
  onStartMatch: () => void;
}

export const MatchSetupView: React.FC<MatchSetupViewProps> = ({
  match,
  onChange,
  onStartMatch,
}) => {
  const updateMetadata = <K extends keyof MatchMetadata>(
    field: K,
    value: MatchMetadata[K]
  ) => {
    onChange({
      ...match,
      metadata: {
        ...match.metadata,
        [field]: value,
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const updateTeamField = (
    side: TeamSide,
    field:
      | 'name'
      | 'coach'
      | 'coachLicenceNo'
      | 'assistantCoach'
      | 'assistantCoachLicenceNo',
    value: string
  ) => {
    const key = side === 'A' ? 'teamA' : 'teamB';
    onChange({
      ...match,
      [key]: {
        ...match[key],
        [field]: value,
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const updatePlayer = (
    side: TeamSide,
    playerId: string,
    patch: Partial<Player>
  ) => {
    const key = side === 'A' ? 'teamA' : 'teamB';
    const team = match[key];
    onChange({
      ...match,
      [key]: {
        ...team,
        players: team.players.map((p) => {
          if (patch.isCaptain && p.id !== playerId) {
            return { ...p, isCaptain: false };
          }
          if (p.id === playerId) {
            return { ...p, ...patch };
          }
          return p;
        }),
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const handleFillDemo = () => {
    const namesA = [
      'Andi Pratama',
      'Budi Santoso',
      'Cahyo Nugroho',
      'Dimas Wijaya',
      'Eko Saputra',
      'Fajar Hidayat',
      'Gilang Ramadhan',
      'Hendra Kusuma',
      'Irfan Hakim',
      'Joko Susilo',
      'Kevin Tanuwijaya',
      'Lukman Hakim',
    ];
    const namesB = [
      'Rizky Mahendra',
      'Satria Putra',
      'Taufik Hidayat',
      'Umar Bakri',
      'Vino Bastian',
      'Wahyu Setiawan',
      'Yoga Pratama',
      'Zaki Firmansyah',
      'Arif Budiman',
      'Bagus Permana',
      'Dedi Kurniawan',
      'Farhan Akbar',
    ];

    onChange({
      ...match,
      metadata: {
        ...match.metadata,
        competition: 'IBASI CUP 2026 — REGULER 5x5',
        gameNo: 'G-01',
        place: 'GOR Sudiang Makassar',
        referee: 'H. Syamsuddin',
        umpire1: 'R. Kurniawan',
        umpire2: 'M. Yusuf',
        scorekeeper: 'A. Iqbal',
        assistantScorekeeper: 'D. Rahmat',
        timekeeper: 'S. Wulandari',
        shotClockOperator: 'F. Ningsih',
      },
      teamA: {
        ...match.teamA,
        name: 'UNHAS EAGLES',
        coach: 'HENDRI, A.',
        coachLicenceNo: '788',
        assistantCoach: 'ARMAN, B.',
        assistantCoachLicenceNo: '555',
        players: match.teamA.players.map((p, idx) => ({
          ...p,
          licenceNo: `00${idx + 1}`.slice(-3),
          name: namesA[idx] ?? '',
          isCaptain: idx === 0,
          isStarter: idx < 5,
        })),
      },
      teamB: {
        ...match.teamB,
        name: 'MAKASSAR SHARKS',
        coach: 'RIDWAN, M.',
        coachLicenceNo: '612',
        assistantCoach: 'FADLI, R.',
        assistantCoachLicenceNo: '409',
        players: match.teamB.players.map((p, idx) => ({
          ...p,
          licenceNo: `01${idx + 1}`.slice(-3),
          name: namesB[idx] ?? '',
          isCaptain: idx === 1,
          isStarter: idx < 5,
        })),
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const renderTeamRoster = (side: TeamSide) => {
    const team = side === 'A' ? match.teamA : match.teamB;
    const starterCount = team.players.filter((p) => p.isStarter).length;
    const accent =
      side === 'A'
        ? 'border-blue-200 bg-blue-50/40'
        : 'border-amber-200 bg-amber-50/40';
    const badge =
      side === 'A'
        ? 'bg-blue-600 text-white'
        : 'bg-amber-600 text-white';

    return (
      <div className={`rounded-xl border ${accent} bg-white p-4 shadow-sm`}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${badge}`}>
              TEAM {side}
            </span>
            <h3 className="font-semibold text-slate-800">Roster & Pelatih</h3>
          </div>
          <span
            className={`text-xs font-medium px-2 py-0.5 rounded-full ${
              starterCount === 5
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            Starter: {starterCount}/5
          </span>
        </div>

        <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Nama Tim {side}
            </label>
            <input
              type="text"
              value={team.name}
              onChange={(e) => updateTeamField(side, 'name', e.target.value)}
              placeholder={`Team ${side}`}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Head Coach
            </label>
            <input
              type="text"
              value={team.coach}
              onChange={(e) => updateTeamField(side, 'coach', e.target.value)}
              placeholder="Nama pelatih kepala"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Assistant Coach
            </label>
            <input
              type="text"
              value={team.assistantCoach}
              onChange={(e) =>
                updateTeamField(side, 'assistantCoach', e.target.value)
              }
              placeholder="Nama asisten pelatih"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-1.5 pr-1 w-14">No.</th>
                <th className="py-1.5 pr-1 w-20">Licence</th>
                <th className="py-1.5 pr-1">Nama Pemain</th>
                <th className="py-1.5 px-1 text-center w-12" title="Kapten Tim">
                  CAP
                </th>
                <th className="py-1.5 pl-1 text-center w-16" title="Starting Five (maks 5)">
                  Starter
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {team.players.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="py-1 pr-1">
                    <input
                      type="text"
                      maxLength={2}
                      value={p.jerseyNo}
                      onChange={(e) =>
                        updatePlayer(side, p.id, {
                          jerseyNo: e.target.value.replace(/[^0-9]/g, ''),
                        })
                      }
                      className="w-12 rounded border border-slate-300 bg-white px-1.5 py-1 text-center font-mono font-bold text-slate-800 focus:border-blue-500 focus:outline-none"
                    />
                  </td>
                  <td className="py-1 pr-1">
                    <input
                      type="text"
                      value={p.licenceNo}
                      onChange={(e) =>
                        updatePlayer(side, p.id, { licenceNo: e.target.value })
                      }
                      placeholder="No. Lisensi"
                      className="w-full rounded border border-slate-200 bg-white px-1.5 py-1 text-slate-700 focus:border-blue-500 focus:outline-none"
                    />
                  </td>
                  <td className="py-1 pr-1">
                    <input
                      type="text"
                      value={p.name}
                      onChange={(e) =>
                        updatePlayer(side, p.id, { name: e.target.value })
                      }
                      placeholder={`Pemain #${p.jerseyNo || p.slotIndex + 1}`}
                      className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-slate-800 focus:border-blue-500 focus:outline-none"
                    />
                  </td>
                  <td className="py-1 px-1 text-center">
                    <input
                      type="radio"
                      name={`cap_${side}`}
                      checked={p.isCaptain}
                      onChange={() =>
                        updatePlayer(side, p.id, { isCaptain: true })
                      }
                      className="h-3.5 w-3.5 accent-amber-600 cursor-pointer"
                    />
                  </td>
                  <td className="py-1 pl-1 text-center">
                    <button
                      type="button"
                      onClick={() => onChange(toggleStarter(match, side, p.id))}
                      className={`inline-flex h-6 w-10 items-center justify-center rounded border text-xs font-bold transition ${
                        p.isStarter
                          ? 'border-red-500 bg-red-50 text-red-600'
                          : 'border-slate-300 bg-white text-slate-400 hover:border-slate-400'
                      }`}
                    >
                      {p.isStarter ? 'Ⓧ' : '—'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Setup Pertandingan Basket Reguler (5x5)
          </h2>
          <p className="text-xs text-slate-500">
            Lengkapi administrasi pertandingan, roster (maks 12 pemain), dan pilih 5 starter sebelum tip-off.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleFillDemo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Sparkles className="h-4 w-4 text-amber-500" />
            Isi Data Contoh
          </button>
          <button
            type="button"
            onClick={onStartMatch}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
          >
            {match.status === 'setup' ? (
              <>
                <Play className="h-4 w-4 fill-current" />
                Mulai Pertandingan (Q1)
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Kembali ke Live Console
              </>
            )}
          </button>
        </div>
      </div>

      {/* Metadata Pertandingan */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-2 text-slate-800">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-blue-600" />
              <h3 className="font-semibold">Informasi Pertandingan</h3>
            </div>
            {/* Switcher Peraturan FIBA 2024 vs 2026 */}
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 text-[11px] font-bold">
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
                      onChange({
                        ...match,
                        ruleSet: rs,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className={`rounded-md px-2.5 py-1 transition ${
                      active
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="col-span-2 sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600">
                Competition
              </label>
              <input
                type="text"
                value={match.metadata.competition}
                onChange={(e) => updateMetadata('competition', e.target.value)}
                placeholder="Nama kompetisi / liga"
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Game No.
              </label>
              <input
                type="text"
                value={match.metadata.gameNo}
                onChange={(e) => updateMetadata('gameNo', e.target.value)}
                placeholder="01"
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Date
              </label>
              <input
                type="date"
                value={match.metadata.date}
                onChange={(e) => updateMetadata('date', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Time
              </label>
              <input
                type="time"
                value={match.metadata.time}
                onChange={(e) => updateMetadata('time', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Place
              </label>
              <input
                type="text"
                value={match.metadata.place}
                onChange={(e) => updateMetadata('place', e.target.value)}
                placeholder="Lokasi / GOR"
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Wasit & Table Officials */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-slate-800">
            <Shield className="h-4 w-4 text-blue-600" />
            <h3 className="font-semibold">Wasit & Ofisial Meja</h3>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Crew Chief
              </label>
              <input
                type="text"
                value={match.metadata.referee}
                onChange={(e) => updateMetadata('referee', e.target.value)}
                placeholder="Crew Chief"
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Umpire 1
              </label>
              <input
                type="text"
                value={match.metadata.umpire1}
                onChange={(e) => updateMetadata('umpire1', e.target.value)}
                placeholder="Umpire 1"
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Umpire 2
              </label>
              <input
                type="text"
                value={match.metadata.umpire2}
                onChange={(e) => updateMetadata('umpire2', e.target.value)}
                placeholder="Umpire 2"
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Scorekeeper
              </label>
              <input
                type="text"
                value={match.metadata.scorekeeper}
                onChange={(e) => updateMetadata('scorekeeper', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Asst. Scorekeeper
              </label>
              <input
                type="text"
                value={match.metadata.assistantScorekeeper}
                onChange={(e) =>
                  updateMetadata('assistantScorekeeper', e.target.value)
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Timekeeper
              </label>
              <input
                type="text"
                value={match.metadata.timekeeper}
                onChange={(e) => updateMetadata('timekeeper', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium text-slate-600">
                24&quot; Operator
              </label>
              <input
                type="text"
                value={match.metadata.shotClockOperator}
                onChange={(e) =>
                  updateMetadata('shotClockOperator', e.target.value)
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Roster Team A & Team B */}
      <div className="flex items-center gap-2 text-slate-700">
        <Users className="h-4 w-4 text-blue-600" />
        <span className="text-sm font-semibold">
          Daftar Pemain (Nomor punggung bebas 00, 0–99; default 4–15)
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {renderTeamRoster('A')}
        {renderTeamRoster('B')}
      </div>
    </div>
  );
};
