import React, { useEffect, useRef, useState } from 'react';
import {
  applyRemoteAction,
  formatRemoteActionLabel,
  getTeamScore,
  normalizeJoinCode,
  type MatchState,
  type RemoteAction,
} from '@shared/index';
import {
  createRemoteSyncClient,
  fetchMatchByJoinCode,
  type RemoteConnectionStatus,
  type RemoteSyncClient,
} from './lib/remoteClient';
import { JoinScreen } from './components/JoinScreen';
import { RemoteKeypad, type MobileLogItem } from './components/RemoteKeypad';

const SESSION_CODE_KEY = 'ibasi_remote_last_code';

function getInitialCodeFromUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('code');
    if (fromQuery) return normalizeJoinCode(fromQuery);
    const fromSession = sessionStorage.getItem(SESSION_CODE_KEY);
    if (fromSession) return normalizeJoinCode(fromSession);
  } catch {
    // abaikan
  }
  return '';
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function App() {
  const [joinCode, setJoinCode] = useState<string | null>(null);
  const [match, setMatch] = useState<MatchState | null>(null);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] =
    useState<RemoteConnectionStatus>('connecting');
  const [logs, setLogs] = useState<MobileLogItem[]>([]);
  const [localActionCount, setLocalActionCount] = useState(0);

  const clientRef = useRef<RemoteSyncClient | null>(null);
  const matchRef = useRef<MatchState | null>(null);
  matchRef.current = match;

  // Hubungkan ke channel realtime saat joinCode aktif
  useEffect(() => {
    if (!joinCode) return;

    const client = createRemoteSyncClient(joinCode, {
      onStateSync: (incomingState, ackActionId) => {
        setMatch(incomingState);
        setJoining(false);
        setJoinError(null);

        if (ackActionId) {
          setLogs((prev) =>
            prev.map((item) =>
              item.id === ackActionId ? { ...item, synced: true } : item
            )
          );
        }
      },
      onStatusChange: (status) => {
        setConnectionStatus(status);
      },
    });

    clientRef.current = client;
    return () => {
      client.destroy();
      clientRef.current = null;
    };
  }, [joinCode]);

  const handleJoin = async (rawCode: string) => {
    const code = normalizeJoinCode(rawCode);
    if (code.length < 4) return;

    setJoining(true);
    setJoinError(null);
    setLogs([]);
    setLocalActionCount(0);

    try {
      sessionStorage.setItem(SESSION_CODE_KEY, code);
    } catch {
      // abaikan
    }

    // 1. Coba muat state awal dari Supabase / localStorage
    const found = await fetchMatchByJoinCode(code);
    if (found) {
      setMatch(found);
      setJoinCode(code);
      setJoining(false);
      return;
    }

    // 2. Jika belum tersimpan di DB (misal match baru saja dibuat di laptop),
    // tetap buka channel realtime dan tunggu state_sync dari laptop selama 4 detik
    setJoinCode(code);
    window.setTimeout(() => {
      if (!matchRef.current) {
        setJoining(false);
        setJoinCode(null);
        setJoinError(
          `Kode "${code}" tidak ditemukan. Pastikan pertandingan terbuka di laptop & koneksi internet aktif.`
        );
      }
    }, 4500);
  };

  const handleLeave = () => {
    clientRef.current?.destroy();
    clientRef.current = null;
    setJoinCode(null);
    setMatch(null);
    setLogs([]);
    setLocalActionCount(0);
    setJoinError(null);
    try {
      sessionStorage.removeItem(SESSION_CODE_KEY);
    } catch {
      // abaikan
    }
  };

  const handleSendAction = (action: RemoteAction) => {
    const currentMatch = matchRef.current;
    const client = clientRef.current;
    if (!currentMatch || !client) return;

    const label = formatRemoteActionLabel(currentMatch, action);
    const envelope = client.sendAction(action);

    // Optimistic update di HP agar skor & foul langsung terasa instan
    let detail: string | undefined;
    if (action.type !== 'UNDO') {
      const optimisticNext = applyRemoteAction(currentMatch, action);
      setMatch(optimisticNext);
      setLocalActionCount((c) => c + 1);
      if (action.type === 'SCORE') {
        const nextScore = getTeamScore(optimisticNext, action.team);
        detail = `Skor ${nextScore}`;
      }
    } else {
      setLocalActionCount((c) => Math.max(0, c - 1));
    }

    const newLog: MobileLogItem = {
      id: envelope.actionId,
      label,
      detail,
      synced: false,
      timeStr: nowTimeLabel(),
    };

    setLogs((prev) => [newLog, ...prev].slice(0, 20));
  };

  if (!match || !joinCode) {
    return (
      <JoinScreen
        initialCode={getInitialCodeFromUrl()}
        loading={joining}
        error={joinError}
        onJoin={handleJoin}
      />
    );
  }

  return (
    <RemoteKeypad
      match={match}
      connectionStatus={connectionStatus}
      logs={logs}
      canUndo={localActionCount > 0 || match.runningScore.length > 0}
      onSendAction={handleSendAction}
      onLeave={handleLeave}
    />
  );
}

export default App;
