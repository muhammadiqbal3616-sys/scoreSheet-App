export type PeriodNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type InkColor = 'red' | 'blue';

export type TeamSide = 'A' | 'B';

export type ShotType = 'FT' | 'FG2' | 'FG3';

export type RuleSet = 'fiba2024' | 'fiba2026';

/**
 * Kode Foul Pemain mendukung kedua peraturan:
 * - FIBA 2024: P, P1, P2, P3, T1, U1, U2, U3, D, D2, F (tanpa lingkaran)
 * - FIBA 2026: P, P1, P2, P3, T1_C1 (dilingkari), T1_C2, DI1-DI3, FL1-FL3 (dilingkari), D, D2, F
 */
export type PlayerFoulCode =
  | 'P'
  | 'P1'
  | 'P2'
  | 'P3'
  | 'T1'
  | 'U1'
  | 'U2'
  | 'U3'
  | 'T1_C1'
  | 'T1_C2'
  | 'DI1'
  | 'DI2'
  | 'DI3'
  | 'FL1'
  | 'FL2'
  | 'FL3'
  | 'D'
  | 'D2'
  | 'F';

export type CoachFoulCode =
  | 'C'
  | 'C1'
  | 'B'
  | 'B1'
  | 'B2'
  | 'BD1'
  | 'BD2'
  | 'D'
  | 'D2';

export interface PlayerFoulEntry {
  id: string;
  code: PlayerFoulCode | 'GD';
  displayText: string; // misal "P2", "T1", "DI2", "FL2", "GD"
  circled: boolean; // B.8.3: foul yang dihitung ke GD dilingkari
  cancelled?: boolean; // B.8.5: huruf 'c' kecil untuk equal penalties cancelled
  period: PeriodNumber;
  color: InkColor;
  timestamp: number;
}

export interface CoachFoulEntry {
  id: string;
  code: CoachFoulCode | 'GD';
  displayText: string;
  circled: boolean;
  cancelled?: boolean;
  period: PeriodNumber;
  color: InkColor;
  timestamp: number;
}

export interface Player {
  id: string;
  slotIndex: number; // 0..11
  licenceNo: string;
  name: string;
  jerseyNo: string; // bebas: "00", "0"-"99", default "4"-"15"
  isCaptain: boolean;
  isStarter: boolean;
  enteredPeriod: PeriodNumber | null;
  fouls: PlayerFoulEntry[]; // maksimal 5 kotak
  overflowGD?: { color: InkColor }; // Diagram 12: jika foul ke-5 memicu GD, tulis 'GD' di luar kolom 5
}

export type TimeoutHalf = 'H1' | 'H2' | 'OT';

export interface TimeoutEntry {
  id: string;
  half: TimeoutHalf;
  slotIndex: number; // H1: 0..1, H2: 0..2, OT: 0..2
  minute: string;
  period: PeriodNumber;
  color: InkColor;
}

export interface HeadCoachChallenge {
  quarter: string; // "Q1", "Q2", "Q3", "Q4", "OT"
  minute: string;
  color: InkColor;
}

export interface TeamFoulMark {
  id: string;
  period: 1 | 2 | 3 | 4; // OT melanjutkan kotak Q4 (Art 42.1.3)
  slotIndex: number; // 0..3
  color: InkColor;
}

export interface RunningScoreEntry {
  id: string;
  team: TeamSide;
  points: 1 | 2 | 3;
  shotType: ShotType;
  cumulativeScore: number; // 1..160
  playerId: string;
  playerJerseyNo: string;
  period: PeriodNumber;
  color: InkColor;
  timestamp: number;
}

export interface PeriodEndSnapshot {
  period: PeriodNumber;
  cumulativeA: number;
  cumulativeB: number;
  periodScoreA: number;
  periodScoreB: number;
  color: InkColor;
}

export interface MatchMetadata {
  competition: string;
  date: string;
  time: string;
  gameNo: string;
  place: string;
  referee: string; // Crew Chief
  umpire1: string;
  umpire2: string;
  scorekeeper: string;
  assistantScorekeeper: string;
  timekeeper: string;
  shotClockOperator: string;
  protestRequested: boolean;
  protestCaptainName: string;
  gameEndedAt: string; // B.12.2: "hh:mm"
}

export interface TeamData {
  name: string;
  coach: string;
  coachLicenceNo: string;
  assistantCoach: string;
  assistantCoachLicenceNo: string;
  coachFouls: CoachFoulEntry[]; // maksimal 3 kotak
  players: Player[]; // 12 slot
  timeouts: TimeoutEntry[];
  teamFouls: TeamFoulMark[];
  hcc: HeadCoachChallenge | null; // B.13: Head Coach's Challenge (1 per game)
}

export type MatchStatus = 'setup' | 'live' | 'finished';

export interface MatchState {
  id: string;
  joinCode: string; // Kode 6 karakter untuk pairing aplikasi HP (Remote Companion)
  ruleSet?: RuleSet; // 'fiba2024' (default) | 'fiba2026'
  status: MatchStatus;
  currentPeriod: PeriodNumber;
  metadata: MatchMetadata;
  teamA: TeamData;
  teamB: TeamData;
  runningScore: RunningScoreEntry[];
  periodEnds: PeriodEndSnapshot[];
  createdAt: string;
  updatedAt: string;
}

export interface MatchSummary {
  id: string;
  joinCode?: string;
  competition: string;
  gameNo: string;
  date: string;
  teamAName: string;
  teamBName: string;
  scoreA: number;
  scoreB: number;
  status: MatchStatus;
  currentPeriod: PeriodNumber;
  updatedAt: string;
}

/**
 * Aksi penginputan cepat yang dikirim dari aplikasi Mobile Companion ke Web Scoresheet
 */
export type RemoteAction =
  | {
      type: 'SCORE';
      team: TeamSide;
      playerId: string;
      points: 1 | 2 | 3;
    }
  | {
      type: 'PLAYER_FOUL';
      team: TeamSide;
      playerId: string;
      code: PlayerFoulCode;
      cancelled?: boolean;
    }
  | {
      type: 'COACH_FOUL';
      team: TeamSide;
      code: CoachFoulCode;
      cancelled?: boolean;
    }
  | {
      type: 'TIMEOUT';
      team: TeamSide;
      minute: string;
    }
  | {
      type: 'PLAYER_IN';
      team: TeamSide;
      playerId: string;
    }
  | {
      type: 'UNDO';
    };

export interface RemoteActionEnvelope {
  actionId: string;
  senderId: string;
  sentAt: number;
  action: RemoteAction;
}
