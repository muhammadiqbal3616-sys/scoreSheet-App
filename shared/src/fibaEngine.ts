import type {
  CoachFoulCode,
  CoachFoulEntry,
  InkColor,
  MatchState,
  PeriodEndSnapshot,
  PeriodNumber,
  Player,
  PlayerFoulCode,
  PlayerFoulEntry,
  RemoteAction,
  RuleSet,
  RunningScoreEntry,
  ShotType,
  TeamData,
  TeamSide,
  TimeoutHalf,
} from './types';

export const MAX_PLAYERS_PER_TEAM = 12;
export const MAX_PLAYER_FOULS = 5;
export const MAX_COACH_FOULS = 3;
export const MAX_TEAM_FOULS_PER_PERIOD = 4;
export const MAX_RUNNING_SCORE = 160;

export const DEFAULT_JERSEY_NUMBERS = [
  '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15',
] as const;

export interface PlayerFoulOption {
  code: PlayerFoulCode;
  displayText: string;
  circled: boolean;
  label: string;
  desc: string;
}

export const PLAYER_FOUL_OPTIONS_2024: PlayerFoulOption[] = [
  { code: 'P', displayText: 'P', circled: false, label: 'P', desc: 'Personal Foul (tanpa FT)' },
  { code: 'P1', displayText: 'P1', circled: false, label: 'P1', desc: 'Personal Foul (1 FT)' },
  { code: 'P2', displayText: 'P2', circled: false, label: 'P2', desc: 'Personal Foul (2 FT)' },
  { code: 'P3', displayText: 'P3', circled: false, label: 'P3', desc: 'Personal Foul (3 FT)' },
  { code: 'T1', displayText: 'T1', circled: false, label: 'T1', desc: 'Technical Foul (1 FT)' },
  { code: 'U1', displayText: 'U1', circled: false, label: 'U1', desc: 'Unsportsmanlike Foul (1 FT)' },
  { code: 'U2', displayText: 'U2', circled: false, label: 'U2', desc: 'Unsportsmanlike Foul (2 FT)' },
  { code: 'U3', displayText: 'U3', circled: false, label: 'U3', desc: 'Unsportsmanlike Foul (3 FT)' },
  { code: 'D', displayText: 'D', circled: false, label: 'D', desc: 'Disqualifying Foul' },
  { code: 'D2', displayText: 'D2', circled: false, label: 'D2', desc: 'Disqualifying Foul (2 FT)' },
  { code: 'F', displayText: 'F', circled: false, label: 'F', desc: 'Fighting' },
];

export const PLAYER_FOUL_OPTIONS_2026: PlayerFoulOption[] = [
  { code: 'P', displayText: 'P', circled: false, label: 'P', desc: 'Personal Foul (tanpa FT)' },
  { code: 'P1', displayText: 'P1', circled: false, label: 'P1', desc: 'Personal Foul (1 FT)' },
  { code: 'P2', displayText: 'P2', circled: false, label: 'P2', desc: 'Personal Foul (2 FT)' },
  { code: 'P3', displayText: 'P3', circled: false, label: 'P3', desc: 'Personal Foul (3 FT)' },
  { code: 'T1_C1', displayText: 'T1', circled: true, label: 'Ⓣ1 (Cat.1)', desc: 'Technical Cat. 1 (dilingkari, GD)' },
  { code: 'T1_C2', displayText: 'T1', circled: false, label: 'T1 (Cat.2)', desc: 'Technical Cat. 2 (non-GD)' },
  { code: 'DI1', displayText: 'DI1', circled: false, label: 'DI1', desc: 'Disruptive Foul (1 FT)' },
  { code: 'DI2', displayText: 'DI2', circled: false, label: 'DI2', desc: 'Disruptive Foul (2 FT)' },
  { code: 'DI3', displayText: 'DI3', circled: false, label: 'DI3', desc: 'Disruptive Foul (3 FT)' },
  { code: 'FL1', displayText: 'FL1', circled: true, label: 'ⒻⓁ1', desc: 'Flagrant Foul (1 FT, dilingkari)' },
  { code: 'FL2', displayText: 'FL2', circled: true, label: 'ⒻⓁ2', desc: 'Flagrant Foul (2 FT, dilingkari)' },
  { code: 'FL3', displayText: 'FL3', circled: true, label: 'ⒻⓁ3', desc: 'Flagrant Foul (3 FT, dilingkari)' },
  { code: 'D', displayText: 'D', circled: false, label: 'D', desc: 'Disqualifying Foul' },
  { code: 'D2', displayText: 'D2', circled: false, label: 'D2', desc: 'Disqualifying Foul (2 FT)' },
  { code: 'F', displayText: 'F', circled: false, label: 'F', desc: 'Fighting' },
];

export const PLAYER_FOUL_OPTIONS: PlayerFoulOption[] = PLAYER_FOUL_OPTIONS_2024;

export interface CoachFoulOption {
  code: CoachFoulCode;
  displayText: string;
  circled: boolean;
  label: string;
  desc: string;
}

export const COACH_FOUL_OPTIONS_2024: CoachFoulOption[] = [
  { code: 'C1', displayText: 'C1', circled: false, label: 'C1', desc: 'Coach Technical pribadi (1 FT)' },
  { code: 'B1', displayText: 'B1', circled: false, label: 'B1', desc: 'Bench Technical (1 FT)' },
  { code: 'B2', displayText: 'B2', circled: false, label: 'B2', desc: 'Bench Disqualifying Technical (2 FT)' },
  { code: 'C', displayText: 'C', circled: false, label: 'C', desc: 'Coach Technical (tanpa angka)' },
  { code: 'B', displayText: 'B', circled: false, label: 'B', desc: 'Bench Technical (tanpa angka)' },
  { code: 'D', displayText: 'D', circled: false, label: 'D', desc: 'Disqualifying Coach' },
  { code: 'D2', displayText: 'D2', circled: false, label: 'D2', desc: 'Disqualifying Coach (2 FT)' },
];

export const COACH_FOUL_OPTIONS_2026: CoachFoulOption[] = [
  { code: 'C1', displayText: 'C1', circled: true, label: 'Ⓒ1', desc: 'Coach Technical pribadi (1 FT, dilingkari)' },
  { code: 'B1', displayText: 'B1', circled: true, label: 'Ⓑ1', desc: 'Bench Technical (1 FT, dilingkari)' },
  { code: 'B2', displayText: 'B2', circled: true, label: 'Ⓑ2', desc: 'Bench Disqualifying Technical (2 FT, dilingkari)' },
  { code: 'BD1', displayText: 'BD1', circled: true, label: 'ⒷⒹ1', desc: 'Delegation Technical (1 FT, dilingkari)' },
  { code: 'BD2', displayText: 'BD2', circled: true, label: 'ⒷⒹ2', desc: 'Delegation Disqualifying (2 FT, dilingkari)' },
  { code: 'D2', displayText: 'D2', circled: false, label: 'D2', desc: 'Disqualifying Coach langsung (2 FT)' },
];

export const COACH_FOUL_OPTIONS: CoachFoulOption[] = COACH_FOUL_OPTIONS_2024;

export function getEffectiveRuleSet(match: Pick<MatchState, 'ruleSet'>): RuleSet {
  return match.ruleSet ?? 'fiba2024';
}

export function getPlayerFoulOptions(ruleSet: RuleSet): PlayerFoulOption[] {
  return ruleSet === 'fiba2026' ? PLAYER_FOUL_OPTIONS_2026 : PLAYER_FOUL_OPTIONS_2024;
}

export function getCoachFoulOptions(ruleSet: RuleSet): CoachFoulOption[] {
  return ruleSet === 'fiba2026' ? COACH_FOUL_OPTIONS_2026 : COACH_FOUL_OPTIONS_2024;
}

/**
 * Menerjemahkan tampilan kode foul pemain secara dinamis mengikuti ruleSet aktif,
 * sehingga 1 pertandingan bisa dicetak dalam format FIBA 2024 lalu langsung diubah ke FIBA 2026 (atau sebaliknya).
 */
export function resolvePlayerFoulDisplay(
  foul: Pick<PlayerFoulEntry, 'code' | 'displayText' | 'circled'>,
  ruleSet: RuleSet
): { text: string; circled: boolean } {
  const code = foul.code;
  if (code === 'GD') return { text: 'GD', circled: false };

  if (ruleSet === 'fiba2024') {
    // Mode FIBA 2024: tidak ada lingkaran, DI/FL -> U, T1_C1/T1_C2 -> T1
    if (code === 'T1_C1' || code === 'T1_C2' || code === 'T1') {
      return { text: 'T1', circled: false };
    }
    if (code === 'DI1' || code === 'FL1' || code === 'U1') {
      return { text: 'U1', circled: false };
    }
    if (code === 'DI2' || code === 'FL2' || code === 'U2') {
      return { text: 'U2', circled: false };
    }
    if (code === 'DI3' || code === 'FL3' || code === 'U3') {
      return { text: 'U3', circled: false };
    }
    return { text: foul.displayText || code, circled: false };
  }

  // Mode FIBA 2026: Cat 1 Tech & Flagrant dilingkari, U -> FL (dilingkari)
  if (code === 'T1' || code === 'T1_C1') {
    return { text: 'T1', circled: true };
  }
  if (code === 'T1_C2') {
    return { text: 'T1', circled: false };
  }
  if (code === 'U1' || code === 'FL1') {
    return { text: 'FL1', circled: true };
  }
  if (code === 'U2' || code === 'FL2') {
    return { text: 'FL2', circled: true };
  }
  if (code === 'U3' || code === 'FL3') {
    return { text: 'FL3', circled: true };
  }
  if (code === 'DI1' || code === 'DI2' || code === 'DI3') {
    return { text: code, circled: false };
  }
  return { text: foul.displayText || code, circled: false };
}

/**
 * Menerjemahkan tampilan kode foul Coach/Bench secara dinamis mengikuti ruleSet aktif.
 */
export function resolveCoachFoulDisplay(
  foul: Pick<CoachFoulEntry, 'code' | 'displayText' | 'circled'>,
  ruleSet: RuleSet
): { text: string; circled: boolean } {
  const code = foul.code;
  if (code === 'GD') return { text: 'GD', circled: false };

  if (ruleSet === 'fiba2024') {
    if (code === 'BD1') return { text: 'B1', circled: false };
    if (code === 'BD2') return { text: 'B2', circled: false };
    return { text: foul.displayText || code, circled: false };
  }

  // Mode FIBA 2026: C, B, BD dilingkari (B.8.3)
  if (
    code === 'C' ||
    code === 'C1' ||
    code === 'B' ||
    code === 'B1' ||
    code === 'B2' ||
    code === 'BD1' ||
    code === 'BD2'
  ) {
    return { text: foul.displayText || code, circled: true };
  }
  return { text: foul.displayText || code, circled: false };
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

const JOIN_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Menghasilkan kode pertandingan 6 karakter (tanpa huruf/angka rancu seperti 0/O/1/I/L)
 * untuk pairing aplikasi Mobile Companion.
 */
export function generateJoinCode(length = 6): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += JOIN_CODE_CHARS[Math.floor(Math.random() * JOIN_CODE_CHARS.length)];
  }
  return code;
}

export function normalizeJoinCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function ensureJoinCode(match: MatchState): MatchState {
  if (match.joinCode && match.joinCode.length >= 4) {
    return match;
  }
  return {
    ...match,
    joinCode: generateJoinCode(),
  };
}

/**
 * FIBA Appendix B.2 Note 1:
 * Q1 & Q3 menggunakan tinta MERAH.
 * Q2, Q4, dan semua Overtime menggunakan tinta BIRU (sesuai preferensi user).
 */
export function getInkColorForPeriod(period: PeriodNumber): InkColor {
  return period === 1 || period === 3 ? 'red' : 'blue';
}

export function getPeriodLabel(period: PeriodNumber): string {
  if (period <= 4) return `Q${period}`;
  return `OT${period - 4}`;
}

export function getTimeoutHalfForPeriod(period: PeriodNumber): TimeoutHalf {
  if (period <= 2) return 'H1';
  if (period <= 4) return 'H2';
  return 'OT';
}

export function getMaxTimeoutsForHalf(half: TimeoutHalf): number {
  if (half === 'H1') return 2;
  return 3;
}

export function createDefaultPlayers(team: TeamSide): Player[] {
  return DEFAULT_JERSEY_NUMBERS.map((num, idx) => ({
    id: `${team}_p_${idx}`,
    slotIndex: idx,
    licenceNo: '',
    name: '',
    jerseyNo: num,
    isCaptain: false,
    isStarter: false,
    enteredPeriod: null,
    fouls: [],
  }));
}

export function createEmptyTeam(team: TeamSide): TeamData {
  return {
    name: team === 'A' ? 'TEAM A' : 'TEAM B',
    coach: '',
    coachLicenceNo: '',
    assistantCoach: '',
    assistantCoachLicenceNo: '',
    coachFouls: [],
    players: createDefaultPlayers(team),
    timeouts: [],
    teamFouls: [],
    hcc: null,
  };
}

export function createEmptyMatch(id?: string): MatchState {
  const now = new Date();
  const isoDate = now.toISOString().slice(0, 10);
  const timeStr = now.toTimeString().slice(0, 5);
  return {
    id: id ?? uid('match'),
    joinCode: generateJoinCode(),
    ruleSet: 'fiba2024',
    status: 'setup',
    currentPeriod: 1,
    metadata: {
      competition: '',
      date: isoDate,
      time: timeStr,
      gameNo: '',
      place: '',
      referee: '',
      umpire1: '',
      umpire2: '',
      scorekeeper: '',
      assistantScorekeeper: '',
      timekeeper: '',
      shotClockOperator: '',
      protestRequested: false,
      protestCaptainName: '',
      gameEndedAt: '',
    },
    teamA: createEmptyTeam('A'),
    teamB: createEmptyTeam('B'),
    runningScore: [],
    periodEnds: [],
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
}

export function getTeamScore(state: MatchState, team: TeamSide): number {
  const entries = state.runningScore.filter((e) => e.team === team);
  if (entries.length === 0) return 0;
  return entries[entries.length - 1].cumulativeScore;
}

function isPlayerGdCountingFoul(code: string): boolean {
  return (
    code === 'T1' ||
    code === 'U1' ||
    code === 'U2' ||
    code === 'U3' ||
    code === 'T1_C1' ||
    code === 'FL1' ||
    code === 'FL2' ||
    code === 'FL3'
  );
}

/**
 * FIBA 2024:
 * Pemain didiskualifikasi (GD) jika:
 * - 5 fouls total
 * - Mendapat Disqualifying foul (D / D2)
 * - 2 fouls kombinasi Technical (T1) dan/atau Unsportsmanlike (U1/U2/U3)
 */
export function isPlayerDisqualified(player: Player): boolean {
  if (player.fouls.length >= MAX_PLAYER_FOULS) return true;
  if (player.overflowGD) return true;
  if (player.fouls.some((f) => f.code === 'D' || f.code === 'D2' || f.code === 'GD')) {
    return true;
  }
  const tuCount = player.fouls.filter((f) => isPlayerGdCountingFoul(f.code)).length;
  return tuCount >= 2;
}

/**
 * FIBA 2024:
 * Head Coach didiskualifikasi (GD) jika:
 * - Mendapat D / D2
 * - 2x Technical pribadi ('C' / 'C1')
 * - 3x kombinasi Technical ('C', 'C1', 'B', 'B1', 'B2')
 */
export function isCoachDisqualified(coachFouls: CoachFoulEntry[]): boolean {
  if (coachFouls.length >= MAX_COACH_FOULS) return true;
  if (coachFouls.some((f) => f.code === 'D' || f.code === 'D2' || f.code === 'GD')) {
    return true;
  }
  const cCount = coachFouls.filter((f) => f.code === 'C' || f.code === 'C1').length;
  if (cCount >= 2) return true;
  const bcCount = coachFouls.filter(
    (f) =>
      f.code === 'C' ||
      f.code === 'C1' ||
      f.code === 'B' ||
      f.code === 'B1' ||
      f.code === 'B2'
  ).length;
  return bcCount >= 3;
}

export function getTeamFoulsCountInPeriod(team: TeamData, period: PeriodNumber): number {
  const targetPeriod = (period > 4 ? 4 : period) as 1 | 2 | 3 | 4;
  return team.teamFouls.filter((f) => f.period === targetPeriod).length;
}

export function isTeamInPenalty(team: TeamData, period: PeriodNumber): boolean {
  return getTeamFoulsCountInPeriod(team, period) >= MAX_TEAM_FOULS_PER_PERIOD;
}

export function getWinningTeamName(state: MatchState): string {
  const scoreA = getTeamScore(state, 'A');
  const scoreB = getTeamScore(state, 'B');
  if (scoreA > scoreB) return state.teamA.name || 'Team A';
  if (scoreB > scoreA) return state.teamB.name || 'Team B';
  return '';
}

export interface PeriodScoreSummary {
  q1A: number | null;
  q1B: number | null;
  q2A: number | null;
  q2B: number | null;
  q3A: number | null;
  q3B: number | null;
  q4A: number | null;
  q4B: number | null;
  otA: number | null;
  otB: number | null;
}

export function getPeriodScoreSummary(state: MatchState): PeriodScoreSummary {
  const byPeriod = new Map<PeriodNumber, PeriodEndSnapshot>();
  for (const snap of state.periodEnds) {
    byPeriod.set(snap.period, snap);
  }

  const otSnaps = state.periodEnds.filter((s) => s.period >= 5);
  const otA = otSnaps.length > 0 ? otSnaps.reduce((acc, s) => acc + s.periodScoreA, 0) : null;
  const otB = otSnaps.length > 0 ? otSnaps.reduce((acc, s) => acc + s.periodScoreB, 0) : null;

  return {
    q1A: byPeriod.get(1)?.periodScoreA ?? null,
    q1B: byPeriod.get(1)?.periodScoreB ?? null,
    q2A: byPeriod.get(2)?.periodScoreA ?? null,
    q2B: byPeriod.get(2)?.periodScoreB ?? null,
    q3A: byPeriod.get(3)?.periodScoreA ?? null,
    q3B: byPeriod.get(3)?.periodScoreB ?? null,
    q4A: byPeriod.get(4)?.periodScoreA ?? null,
    q4B: byPeriod.get(4)?.periodScoreB ?? null,
    otA,
    otB,
  };
}

function getTeamKey(side: TeamSide): 'teamA' | 'teamB' {
  return side === 'A' ? 'teamA' : 'teamB';
}

export function startMatch(state: MatchState): MatchState {
  const markStarters = (team: TeamData): TeamData => ({
    ...team,
    players: team.players.map((p) => ({
      ...p,
      enteredPeriod: p.isStarter ? 1 : p.enteredPeriod,
    })),
  });

  return {
    ...state,
    status: 'live',
    currentPeriod: 1,
    teamA: markStarters(state.teamA),
    teamB: markStarters(state.teamB),
    updatedAt: new Date().toISOString(),
  };
}

export function toggleStarter(state: MatchState, side: TeamSide, playerId: string): MatchState {
  const key = getTeamKey(side);
  const team = state[key];
  const target = team.players.find((p) => p.id === playerId);
  if (!target) return state;

  const currentStarters = team.players.filter((p) => p.isStarter).length;
  if (!target.isStarter && currentStarters >= 5) {
    return state;
  }

  return {
    ...state,
    [key]: {
      ...team,
      players: team.players.map((p) =>
        p.id === playerId
          ? {
              ...p,
              isStarter: !p.isStarter,
              enteredPeriod: !p.isStarter && state.status === 'live' ? 1 : p.enteredPeriod,
            }
          : p
      ),
    },
    updatedAt: new Date().toISOString(),
  };
}

export function markPlayerIn(state: MatchState, side: TeamSide, playerId: string): MatchState {
  const key = getTeamKey(side);
  const team = state[key];
  return {
    ...state,
    [key]: {
      ...team,
      players: team.players.map((p) =>
        p.id === playerId && p.enteredPeriod === null
          ? { ...p, enteredPeriod: state.currentPeriod }
          : p
      ),
    },
    updatedAt: new Date().toISOString(),
  };
}

export function addScore(
  state: MatchState,
  side: TeamSide,
  playerId: string,
  shotType: ShotType
): MatchState {
  if (state.status === 'finished') return state;

  const key = getTeamKey(side);
  const team = state[key];
  const player = team.players.find((p) => p.id === playerId);
  if (!player) return state;

  const points: 1 | 2 | 3 = shotType === 'FT' ? 1 : shotType === 'FG2' ? 2 : 3;
  const currentScore = getTeamScore(state, side);
  const nextScore = currentScore + points;
  if (nextScore > MAX_RUNNING_SCORE) return state;

  const color = getInkColorForPeriod(state.currentPeriod);
  const entry: RunningScoreEntry = {
    id: uid('sc'),
    team: side,
    points,
    shotType,
    cumulativeScore: nextScore,
    playerId: player.id,
    playerJerseyNo: player.jerseyNo || '-',
    period: state.currentPeriod,
    color,
    timestamp: Date.now(),
  };

  const updatedPlayers = team.players.map((p) =>
    p.id === playerId && p.enteredPeriod === null
      ? { ...p, enteredPeriod: state.currentPeriod }
      : p
  );

  return {
    ...state,
    [key]: {
      ...team,
      players: updatedPlayers,
    },
    runningScore: [...state.runningScore, entry],
    updatedAt: new Date().toISOString(),
  };
}

export function addPlayerFoul(
  state: MatchState,
  side: TeamSide,
  playerId: string,
  code: PlayerFoulCode,
  cancelled = false
): MatchState {
  if (state.status === 'finished') return state;

  const key = getTeamKey(side);
  const team = state[key];
  const player = team.players.find((p) => p.id === playerId);
  if (!player || isPlayerDisqualified(player)) return state;
  if (player.fouls.length >= MAX_PLAYER_FOULS) return state;

  const ruleSet = getEffectiveRuleSet(state);
  const opt = getPlayerFoulOptions(ruleSet).find((o) => o.code === code) ??
    PLAYER_FOUL_OPTIONS_2026.find((o) => o.code === code) ??
    PLAYER_FOUL_OPTIONS_2024.find((o) => o.code === code);
  const displayText = opt ? opt.displayText : code;
  const circled = opt ? opt.circled : false;

  const color = getInkColorForPeriod(state.currentPeriod);
  const newFoul: PlayerFoulEntry = {
    id: uid('pf'),
    code,
    displayText,
    circled,
    cancelled,
    period: state.currentPeriod,
    color,
    timestamp: Date.now(),
  };

  const nextFouls: PlayerFoulEntry[] = [...player.fouls, newFoul];
  let overflowGD = player.overflowGD;

  // Cek aturan FIBA 2024:
  // 2 foul kombinasi Technical (T1) dan/atau Unsportsmanlike (U1/U2/U3) -> tulis 'GD' di kotak berikutnya
  // atau di luar kolom 5 jika ini adalah foul ke-5
  const tuCount = nextFouls.filter((f) => isPlayerGdCountingFoul(f.code)).length;
  if (tuCount >= 2 && code !== 'D' && code !== 'D2') {
    if (nextFouls.length < MAX_PLAYER_FOULS) {
      nextFouls.push({
        id: uid('gd'),
        code: 'GD',
        displayText: 'GD',
        circled: false,
        period: state.currentPeriod,
        color,
        timestamp: Date.now() + 1,
      });
    } else {
      overflowGD = { color };
    }
  }

  // Team Fouls (B.9.2): personal, technical, disruptive, flagrant, atau disqualifying foul pemain
  // masuk ke 4 kotak team fouls kuarter berjalan (OT lanjut Q4). Fighting ('F') tidak masuk.
  const targetPeriod = (state.currentPeriod > 4 ? 4 : state.currentPeriod) as 1 | 2 | 3 | 4;
  const currentPeriodTeamFouls = team.teamFouls.filter((tf) => tf.period === targetPeriod);
  const nextTeamFouls = [...team.teamFouls];
  if (code !== 'F' && currentPeriodTeamFouls.length < MAX_TEAM_FOULS_PER_PERIOD) {
    nextTeamFouls.push({
      id: uid('tf'),
      period: targetPeriod,
      slotIndex: currentPeriodTeamFouls.length,
      color,
    });
  }

  return {
    ...state,
    [key]: {
      ...team,
      players: team.players.map((p) =>
        p.id === playerId
          ? {
              ...p,
              enteredPeriod: p.enteredPeriod === null ? state.currentPeriod : p.enteredPeriod,
              fouls: nextFouls,
              overflowGD,
            }
          : p
      ),
      teamFouls: nextTeamFouls,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function addCoachFoul(
  state: MatchState,
  side: TeamSide,
  code: CoachFoulCode,
  cancelled = false
): MatchState {
  if (state.status === 'finished') return state;

  const key = getTeamKey(side);
  const team = state[key];
  if (isCoachDisqualified(team.coachFouls) || team.coachFouls.length >= MAX_COACH_FOULS) {
    return state;
  }

  const ruleSet = getEffectiveRuleSet(state);
  const opt = getCoachFoulOptions(ruleSet).find((o) => o.code === code) ??
    COACH_FOUL_OPTIONS_2026.find((o) => o.code === code) ??
    COACH_FOUL_OPTIONS_2024.find((o) => o.code === code);
  const displayText = opt ? opt.displayText : code;
  const circled = opt ? opt.circled : false;

  const color = getInkColorForPeriod(state.currentPeriod);
  const nextCoachFouls: CoachFoulEntry[] = [
    ...team.coachFouls,
    {
      id: uid('cf'),
      code,
      displayText,
      circled,
      cancelled,
      period: state.currentPeriod,
      color,
      timestamp: Date.now(),
    },
  ];

  const cCount = nextCoachFouls.filter((f) => f.code === 'C' || f.code === 'C1').length;
  if (cCount >= 2 && nextCoachFouls.length < MAX_COACH_FOULS) {
    nextCoachFouls.push({
      id: uid('cgd'),
      code: 'GD',
      displayText: 'GD',
      circled: false,
      period: state.currentPeriod,
      color,
      timestamp: Date.now() + 1,
    });
  }

  return {
    ...state,
    [key]: {
      ...team,
      coachFouls: nextCoachFouls,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function addTimeout(state: MatchState, side: TeamSide, minute: string): MatchState {
  if (state.status === 'finished') return state;

  const key = getTeamKey(side);
  const team = state[key];
  const half = getTimeoutHalfForPeriod(state.currentPeriod);
  const maxSlots = getMaxTimeoutsForHalf(half);
  const usedInHalf = team.timeouts.filter((t) => t.half === half);

  if (usedInHalf.length >= maxSlots) return state;

  const color = getInkColorForPeriod(state.currentPeriod);
  return {
    ...state,
    [key]: {
      ...team,
      timeouts: [
        ...team.timeouts,
        {
          id: uid('to'),
          half,
          slotIndex: usedInHalf.length,
          minute: minute.trim() || '-',
          period: state.currentPeriod,
          color,
        },
      ],
    },
    updatedAt: new Date().toISOString(),
  };
}

export function recordHeadCoachChallenge(
  state: MatchState,
  side: TeamSide,
  minute: string
): MatchState {
  if (state.status === 'finished') return state;
  const key = getTeamKey(side);
  const team = state[key];
  if (team.hcc !== null) return state; // maksimal 1 HCC per game (F.4.2)

  const color = getInkColorForPeriod(state.currentPeriod);
  const quarter = state.currentPeriod <= 4 ? `Q${state.currentPeriod}` : 'OT';

  return {
    ...state,
    [key]: {
      ...team,
      hcc: {
        quarter,
        minute: minute.trim() || '-',
        color,
      },
    },
    updatedAt: new Date().toISOString(),
  };
}

export function endCurrentPeriod(state: MatchState): MatchState {
  if (state.status === 'finished') return state;

  const currentA = getTeamScore(state, 'A');
  const currentB = getTeamScore(state, 'B');
  const prevEnd = state.periodEnds[state.periodEnds.length - 1];
  const prevA = prevEnd ? prevEnd.cumulativeA : 0;
  const prevB = prevEnd ? prevEnd.cumulativeB : 0;

  const snapshot: PeriodEndSnapshot = {
    period: state.currentPeriod,
    cumulativeA: currentA,
    cumulativeB: currentB,
    periodScoreA: currentA - prevA,
    periodScoreB: currentB - prevB,
    color: getInkColorForPeriod(state.currentPeriod),
  };

  const filteredEnds = state.periodEnds.filter((e) => e.period !== state.currentPeriod);
  const nextEnds = [...filteredEnds, snapshot].sort((a, b) => a.period - b.period);

  const nextPeriod = (
    state.currentPeriod < 7 ? state.currentPeriod + 1 : state.currentPeriod
  ) as PeriodNumber;

  return {
    ...state,
    periodEnds: nextEnds,
    currentPeriod: nextPeriod,
    updatedAt: new Date().toISOString(),
  };
}

export function finishMatch(state: MatchState): MatchState {
  const alreadyClosed = state.periodEnds.some((e) => e.period === state.currentPeriod);
  let nextEnds = state.periodEnds;

  if (!alreadyClosed) {
    const currentA = getTeamScore(state, 'A');
    const currentB = getTeamScore(state, 'B');
    const prevEnd = state.periodEnds[state.periodEnds.length - 1];
    const prevA = prevEnd ? prevEnd.cumulativeA : 0;
    const prevB = prevEnd ? prevEnd.cumulativeB : 0;

    nextEnds = [
      ...state.periodEnds,
      {
        period: state.currentPeriod,
        cumulativeA: currentA,
        cumulativeB: currentB,
        periodScoreA: currentA - prevA,
        periodScoreB: currentB - prevB,
        color: getInkColorForPeriod(state.currentPeriod),
      },
    ].sort((a, b) => a.period - b.period);
  }

  const nowTime = new Date().toTimeString().slice(0, 5);

  return {
    ...state,
    status: 'finished',
    periodEnds: nextEnds,
    metadata: {
      ...state.metadata,
      gameEndedAt: state.metadata.gameEndedAt || nowTime,
    },
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Menerapkan RemoteAction dari Mobile Companion ke MatchState
 * menggunakan fungsi engine resmi yang sama dengan Web Console.
 */
export function applyRemoteAction(state: MatchState, action: RemoteAction): MatchState {
  if (action.type === 'UNDO') return state;
  // Jika pertandingan masih berstatus 'setup', otomatis aktifkan ke 'live' saat remote mulai input
  const baseState = state.status === 'setup' ? startMatch(state) : state;

  switch (action.type) {
    case 'SCORE': {
      const shotType: ShotType =
        action.points === 1 ? 'FT' : action.points === 2 ? 'FG2' : 'FG3';
      return addScore(baseState, action.team, action.playerId, shotType);
    }
    case 'PLAYER_FOUL':
      return addPlayerFoul(
        baseState,
        action.team,
        action.playerId,
        action.code,
        Boolean(action.cancelled)
      );
    case 'COACH_FOUL':
      return addCoachFoul(
        baseState,
        action.team,
        action.code,
        Boolean(action.cancelled)
      );
    case 'TIMEOUT':
      return addTimeout(baseState, action.team, action.minute);
    case 'PLAYER_IN':
      return markPlayerIn(baseState, action.team, action.playerId);
    default:
      return baseState;
  }
}

export function formatRemoteActionLabel(state: MatchState, action: RemoteAction): string {
  const periodLabel = getPeriodLabel(state.currentPeriod);
  if (action.type === 'UNDO') {
    return `${periodLabel} • UNDO aksi terakhir`;
  }

  const teamData = action.team === 'A' ? state.teamA : state.teamB;
  const teamLabel = teamData.name?.trim() || (action.team === 'A' ? 'TIM A' : 'TIM B');

  if (action.type === 'SCORE') {
    const player = teamData.players.find((p) => p.id === action.playerId);
    const jersey = player?.jerseyNo ? `#${player.jerseyNo}` : '#?';
    return `${periodLabel} • ${teamLabel} • ${jersey} +${action.points}`;
  }

  if (action.type === 'PLAYER_FOUL') {
    const player = teamData.players.find((p) => p.id === action.playerId);
    const jersey = player?.jerseyNo ? `#${player.jerseyNo}` : '#?';
    const opt = PLAYER_FOUL_OPTIONS.find((o) => o.code === action.code);
    return `${periodLabel} • ${teamLabel} • ${jersey} ${opt?.displayText ?? action.code}`;
  }

  if (action.type === 'COACH_FOUL') {
    const opt = COACH_FOUL_OPTIONS.find((o) => o.code === action.code);
    return `${periodLabel} • ${teamLabel} • Staf ${opt?.displayText ?? action.code}`;
  }

  if (action.type === 'TIMEOUT') {
    return `${periodLabel} • ${teamLabel} • Timeout (${action.minute}')`;
  }

  if (action.type === 'PLAYER_IN') {
    const player = teamData.players.find((p) => p.id === action.playerId);
    const jersey = player?.jerseyNo ? `#${player.jerseyNo}` : '#?';
    return `${periodLabel} • ${teamLabel} • ${jersey} Masuk (IN)`;
  }

  return `${periodLabel} • ${teamLabel}`;
}

/**
 * Menghitung ulang cumulativeScore pada seluruh runningScore dan
 * menyinkronkan ulang snapshot periodEnds setelah ada edit/hapus poin.
 */
function recalculateRunningScoreAndSnapshots(
  state: MatchState,
  nextRunningScore: RunningScoreEntry[]
): MatchState {
  let sumA = 0;
  let sumB = 0;
  const recalculated: RunningScoreEntry[] = nextRunningScore.map((entry) => {
    if (entry.team === 'A') {
      sumA += entry.points;
      return { ...entry, cumulativeScore: sumA };
    } else {
      sumB += entry.points;
      return { ...entry, cumulativeScore: sumB };
    }
  });

  // Sinkronkan ulang periodEnds agar skor per kuarter tetap 100% akurat
  let prevCumA = 0;
  let prevCumB = 0;
  const nextPeriodEnds: PeriodEndSnapshot[] = state.periodEnds.map((snap) => {
    const upToPeriodA = recalculated
      .filter((e) => e.team === 'A' && e.period <= snap.period)
      .reduce((acc, e) => acc + e.points, 0);
    const upToPeriodB = recalculated
      .filter((e) => e.team === 'B' && e.period <= snap.period)
      .reduce((acc, e) => acc + e.points, 0);

    const periodScoreA = upToPeriodA - prevCumA;
    const periodScoreB = upToPeriodB - prevCumB;
    prevCumA = upToPeriodA;
    prevCumB = upToPeriodB;

    return {
      ...snap,
      cumulativeA: upToPeriodA,
      cumulativeB: upToPeriodB,
      periodScoreA,
      periodScoreB,
    };
  });

  return {
    ...state,
    runningScore: recalculated,
    periodEnds: nextPeriodEnds,
    updatedAt: new Date().toISOString(),
  };
}

export function deleteScoreEntry(state: MatchState, entryId: string): MatchState {
  const nextRunningScore = state.runningScore.filter((e) => e.id !== entryId);
  if (nextRunningScore.length === state.runningScore.length) return state;
  return recalculateRunningScoreAndSnapshots(state, nextRunningScore);
}

export function updateScoreEntry(
  state: MatchState,
  entryId: string,
  patch: { playerId?: string; shotType?: ShotType }
): MatchState {
  const target = state.runningScore.find((e) => e.id === entryId);
  if (!target) return state;

  const team = target.team === 'A' ? state.teamA : state.teamB;
  const nextPlayer = patch.playerId
    ? team.players.find((p) => p.id === patch.playerId)
    : undefined;
  const nextShotType = patch.shotType ?? target.shotType;
  const nextPoints: 1 | 2 | 3 =
    nextShotType === 'FT' ? 1 : nextShotType === 'FG2' ? 2 : 3;

  const nextRunningScore = state.runningScore.map((e) =>
    e.id === entryId
      ? {
          ...e,
          shotType: nextShotType,
          points: nextPoints,
          playerId: nextPlayer ? nextPlayer.id : e.playerId,
          playerJerseyNo: nextPlayer ? nextPlayer.jerseyNo || '-' : e.playerJerseyNo,
        }
      : e
  );

  // Validasi tidak melebihi batas 160 poin
  const totalForTeam = nextRunningScore
    .filter((e) => e.team === target.team)
    .reduce((acc, e) => acc + e.points, 0);
  if (totalForTeam > MAX_RUNNING_SCORE) return state;

  return recalculateRunningScoreAndSnapshots(state, nextRunningScore);
}

export function deletePlayerFoul(
  state: MatchState,
  side: TeamSide,
  playerId: string,
  foulId: string
): MatchState {
  const key = getTeamKey(side);
  const team = state[key];
  const player = team.players.find((p) => p.id === playerId);
  if (!player) return state;

  const targetFoul = player.fouls.find((f) => f.id === foulId);
  if (!targetFoul) return state;

  // Hapus foul yang dipilih; jika foul T/U yang tersisa < 2, bersihkan juga GD otomatis
  let nextFouls = player.fouls.filter((f) => f.id !== foulId);
  const remainingTU = nextFouls.filter((f) => isPlayerGdCountingFoul(f.code)).length;
  let nextOverflowGD = player.overflowGD;
  if (remainingTU < 2) {
    nextFouls = nextFouls.filter((f) => f.code !== 'GD');
    nextOverflowGD = undefined;
  }

  // Kurangi 1 Team Foul pada kuarter terkait (kecuali F / GD) lalu rapikan slotIndex
  const nextTeamFouls = [...team.teamFouls];
  if (targetFoul.code !== 'F' && targetFoul.code !== 'GD') {
    const targetPeriod = (targetFoul.period > 4 ? 4 : targetFoul.period) as 1 | 2 | 3 | 4;
    const lastIdxInPeriod = nextTeamFouls
      .map((tf, idx) => ({ tf, idx }))
      .filter((x) => x.tf.period === targetPeriod)
      .pop()?.idx;

    if (lastIdxInPeriod !== undefined) {
      nextTeamFouls.splice(lastIdxInPeriod, 1);
    }
  }

  // Re-index slotIndex per period
  const periodCounters: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const normalizedTeamFouls = nextTeamFouls.map((tf) => {
    const slot = periodCounters[tf.period]++;
    return { ...tf, slotIndex: slot };
  });

  return {
    ...state,
    [key]: {
      ...team,
      players: team.players.map((p) =>
        p.id === playerId
          ? { ...p, fouls: nextFouls, overflowGD: nextOverflowGD }
          : p
      ),
      teamFouls: normalizedTeamFouls,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function deleteCoachFoul(
  state: MatchState,
  side: TeamSide,
  foulId: string
): MatchState {
  const key = getTeamKey(side);
  const team = state[key];
  let nextCoachFouls = team.coachFouls.filter((f) => f.id !== foulId);
  const cCount = nextCoachFouls.filter((f) => f.code === 'C' || f.code === 'C1').length;
  if (cCount < 2) {
    nextCoachFouls = nextCoachFouls.filter((f) => f.code !== 'GD');
  }

  return {
    ...state,
    [key]: {
      ...team,
      coachFouls: nextCoachFouls,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function deleteTimeout(
  state: MatchState,
  side: TeamSide,
  timeoutId: string
): MatchState {
  const key = getTeamKey(side);
  const team = state[key];
  const remaining = team.timeouts.filter((t) => t.id !== timeoutId);

  // Re-index slotIndex per half (H1, H2, OT)
  const counters: Record<string, number> = { H1: 0, H2: 0, OT: 0 };
  const normalized = remaining.map((t) => ({
    ...t,
    slotIndex: counters[t.half]++,
  }));

  return {
    ...state,
    [key]: {
      ...team,
      timeouts: normalized,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function deleteHeadCoachChallenge(
  state: MatchState,
  side: TeamSide
): MatchState {
  const key = getTeamKey(side);
  return {
    ...state,
    [key]: {
      ...state[key],
      hcc: null,
    },
    updatedAt: new Date().toISOString(),
  };
}
