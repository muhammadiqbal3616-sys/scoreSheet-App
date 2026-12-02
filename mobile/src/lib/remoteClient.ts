import type { RealtimeChannel } from '@supabase/supabase-js';
import {
  ensureJoinCode,
  normalizeJoinCode,
  uid,
  type MatchState,
  type RemoteAction,
  type RemoteActionEnvelope,
} from '@shared/index';
import { isSupabaseConfigured, supabase } from './supabase';

export type RemoteConnectionStatus = 'connecting' | 'connected' | 'waiting_host' | 'offline';

export interface RemoteClientCallbacks {
  onStateSync: (state: MatchState, ackActionId?: string) => void;
  onStatusChange: (status: RemoteConnectionStatus) => void;
}

export interface RemoteSyncClient {
  senderId: string;
  sendAction: (action: RemoteAction) => RemoteActionEnvelope;
  requestSync: () => void;
  destroy: () => void;
}

/**
 * Mencari data pertandingan awal dari Supabase berdasarkan joinCode
 * agar HP langsung mendapatkan roster pemain meskipun laptop sedang idle.
 */
export async function fetchMatchByJoinCode(rawCode: string): Promise<MatchState | null> {
  const code = normalizeJoinCode(rawCode);
  if (!code) return null;

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('matches')
        .select('state')
        .eq('join_code', code)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!error && data?.state) {
        return ensureJoinCode(data.state as MatchState);
      }

      // Fallback pencarian di dalam kolom JSONB state->>joinCode jika kolom join_code belum dimigrasi
      const fallback = await supabase
        .from('matches')
        .select('state')
        .eq('state->>joinCode', code)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!fallback.error && fallback.data?.state) {
        return ensureJoinCode(fallback.data.state as MatchState);
      }
    } catch {
      // Lanjut ke channel realtime / fallback
    }
  }

  // Fallback localStorage (jika dites di origin yang sama)
  try {
    const raw = localStorage.getItem('ibasi_matches_v1');
    if (raw) {
      const map = JSON.parse(raw) as Record<string, MatchState>;
      const found = Object.values(map).find(
        (m) => m.joinCode?.toUpperCase() === code
      );
      if (found) return ensureJoinCode(found);
    }
  } catch {
    // abaikan
  }

  return null;
}

/**
 * Klien Realtime untuk Mobile Companion.
 * Mengirim RemoteAction ke Web Host dan menerima state_sync balik secara instan.
 */
export function createRemoteSyncClient(
  rawCode: string,
  callbacks: RemoteClientCallbacks
): RemoteSyncClient {
  const code = normalizeJoinCode(rawCode);
  const channelName = `ibasi-match:${code}`;
  const senderId = uid('hp');

  let supaChannel: RealtimeChannel | null = null;
  let localBc: BroadcastChannel | null = null;
  let hostSeen = false;

  const handleStateSync = (payload: { state?: MatchState; ackActionId?: string } | null) => {
    if (!payload?.state) return;
    hostSeen = true;
    callbacks.onStatusChange('connected');
    callbacks.onStateSync(ensureJoinCode(payload.state), payload.ackActionId);
  };

  const requestSync = () => {
    const payload = { senderId, sentAt: Date.now() };
    if (supaChannel) {
      supaChannel.send({
        type: 'broadcast',
        event: 'request_sync',
        payload,
      });
    }
    if (localBc) {
      localBc.postMessage({
        event: 'request_sync',
        payload,
      });
    }
  };

  const sendPing = () => {
    const payload = { senderId, sentAt: Date.now() };
    if (supaChannel) {
      supaChannel.send({
        type: 'broadcast',
        event: 'remote_ping',
        payload,
      });
    }
    if (localBc) {
      localBc.postMessage({
        event: 'remote_ping',
        payload,
      });
    }
  };

  callbacks.onStatusChange('connecting');

  if (isSupabaseConfigured && supabase) {
    supaChannel = supabase.channel(channelName, {
      config: {
        broadcast: { self: false },
      },
    });

    supaChannel
      .on('broadcast', { event: 'state_sync' }, ({ payload }) => {
        handleStateSync(payload as { state?: MatchState; ackActionId?: string });
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          callbacks.onStatusChange(hostSeen ? 'connected' : 'waiting_host');
          requestSync();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          callbacks.onStatusChange('offline');
        }
      });
  } else {
    callbacks.onStatusChange('waiting_host');
  }

  if (typeof BroadcastChannel !== 'undefined') {
    localBc = new BroadcastChannel(channelName);
    localBc.onmessage = (ev) => {
      const msg = ev.data as { event?: string; payload?: unknown } | null;
      if (msg?.event === 'state_sync') {
        handleStateSync(msg.payload as { state?: MatchState; ackActionId?: string });
      }
    };
    window.setTimeout(() => requestSync(), 100);
  }

  // Heartbeat setiap 20 detik agar laptop tahu HP masih aktif
  const pingTimer = window.setInterval(sendPing, 20_000);

  const sendAction = (action: RemoteAction): RemoteActionEnvelope => {
    const envelope: RemoteActionEnvelope = {
      actionId: uid('act'),
      senderId,
      sentAt: Date.now(),
      action,
    };

    if (supaChannel) {
      supaChannel.send({
        type: 'broadcast',
        event: 'remote_action',
        payload: envelope,
      });
    }

    if (localBc) {
      localBc.postMessage({
        event: 'remote_action',
        payload: envelope,
      });
    }

    return envelope;
  };

  const destroy = () => {
    window.clearInterval(pingTimer);
    if (supaChannel && supabase) {
      supabase.removeChannel(supaChannel);
      supaChannel = null;
    }
    if (localBc) {
      localBc.close();
      localBc = null;
    }
  };

  return {
    senderId,
    sendAction,
    requestSync,
    destroy,
  };
}
