import {
  ensureJoinCode,
  getTeamScore,
  type MatchState,
  type MatchSummary,
} from '@shared/index';
import { isSupabaseConfigured, supabase } from './supabase';

const LOCAL_STORAGE_KEY = 'ibasi_matches_v1';

function readLocalMatches(): Record<string, MatchState> {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, MatchState>;
  } catch {
    return {};
  }
}

function writeLocalMatches(map: Record<string, MatchState>): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Abaikan error quota localStorage
  }
}

export function toSummary(match: MatchState): MatchSummary {
  return {
    id: match.id,
    joinCode: match.joinCode,
    competition: match.metadata.competition,
    gameNo: match.metadata.gameNo,
    date: match.metadata.date,
    teamAName: match.teamA.name || 'TEAM A',
    teamBName: match.teamB.name || 'TEAM B',
    scoreA: getTeamScore(match, 'A'),
    scoreB: getTeamScore(match, 'B'),
    status: match.status,
    currentPeriod: match.currentPeriod,
    updatedAt: match.updatedAt,
  };
}

export async function listMatches(): Promise<{
  items: MatchSummary[];
  source: 'supabase' | 'local';
  error?: string;
}> {
  const localMap = readLocalMatches();

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('matches')
        .select(
          'id, competition, game_no, match_date, team_a_name, team_b_name, score_a, score_b, status, current_period, updated_at'
        )
        .order('updated_at', { ascending: false })
        .limit(50);

      if (!error && data) {
        const items: MatchSummary[] = data.map((row) => ({
          id: row.id,
          competition: row.competition ?? '',
          gameNo: row.game_no ?? '',
          date: row.match_date ?? '',
          teamAName: row.team_a_name ?? 'TEAM A',
          teamBName: row.team_b_name ?? 'TEAM B',
          scoreA: row.score_a ?? 0,
          scoreB: row.score_b ?? 0,
          status: row.status,
          currentPeriod: row.current_period,
          updatedAt: row.updated_at,
        }));
        return { items, source: 'supabase' };
      }

      return {
        items: Object.values(localMap)
          .map(toSummary)
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
        source: 'local',
        error: error?.message,
      };
    } catch (err) {
      return {
        items: Object.values(localMap)
          .map(toSummary)
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
        source: 'local',
        error: err instanceof Error ? err.message : 'Gagal terhubung ke Supabase',
      };
    }
  }

  return {
    items: Object.values(localMap)
      .map(toSummary)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    source: 'local',
  };
}

export async function loadMatch(id: string): Promise<MatchState | null> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('matches')
        .select('state')
        .eq('id', id)
        .maybeSingle();

      if (!error && data?.state) {
        return ensureJoinCode(data.state as MatchState);
      }
    } catch {
      // fallback ke local
    }
  }

  const localMap = readLocalMatches();
  return localMap[id] ? ensureJoinCode(localMap[id]) : null;
}

export async function saveMatch(match: MatchState): Promise<{
  syncedToCloud: boolean;
  error?: string;
}> {
  const normalized = ensureJoinCode(match);
  // Selalu simpan ke localStorage sebagai backup instan selama pertandingan
  const localMap = readLocalMatches();
  localMap[normalized.id] = normalized;
  writeLocalMatches(localMap);

  if (isSupabaseConfigured && supabase) {
    try {
      const payload = {
        id: normalized.id,
        join_code: normalized.joinCode,
        format: '5x5',
        status: normalized.status,
        competition: normalized.metadata.competition,
        game_no: normalized.metadata.gameNo,
        match_date: normalized.metadata.date,
        team_a_name: normalized.teamA.name,
        team_b_name: normalized.teamB.name,
        score_a: getTeamScore(normalized, 'A'),
        score_b: getTeamScore(normalized, 'B'),
        current_period: normalized.currentPeriod,
        state: normalized,
        updated_at: normalized.updatedAt,
      };

      const { error } = await supabase
        .from('matches')
        .upsert(payload, { onConflict: 'id' });

      if (error) {
        // Fallback jika kolom join_code belum ditambahkan di tabel Supabase lama
        if (error.message.toLowerCase().includes('join_code')) {
          const { join_code: _ignored, ...legacyPayload } = payload;
          const retry = await supabase
            .from('matches')
            .upsert(legacyPayload, { onConflict: 'id' });
          if (!retry.error) {
            return { syncedToCloud: true };
          }
          return { syncedToCloud: false, error: retry.error.message };
        }
        return { syncedToCloud: false, error: error.message };
      }
      return { syncedToCloud: true };
    } catch (err) {
      return {
        syncedToCloud: false,
        error: err instanceof Error ? err.message : 'Gagal sync ke Supabase',
      };
    }
  }

  return { syncedToCloud: false };
}

export async function deleteMatch(id: string): Promise<void> {
  const localMap = readLocalMatches();
  delete localMap[id];
  writeLocalMatches(localMap);

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.from('matches').delete().eq('id', id);
    } catch {
      // abaikan jika offline
    }
  }
}
