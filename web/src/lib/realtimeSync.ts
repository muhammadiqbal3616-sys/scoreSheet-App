import type { RealtimeChannel } from '@supabase/supabase-js';
import type { MatchState, RemoteActionEnvelope } from '@shared/index';
import { isSupabaseConfigured, supabase } from './supabase';

export interface HostSyncCallbacks {
  onRemoteAction: (envelope: RemoteActionEnvelope) => void;
  onSyncRequested: () => void;
  onRemoteCountChange: (count: number) => void;
  onChannelStatusChange?: (status: 'connecting' | 'connected' | 'local') => void;
}

export interface HostSyncController {
  broadcastState: (state: MatchState, ackActionId?: string) => void;
  destroy: () => void;
}

/**
 * Host Realtime Sync (berjalan di Web / Laptop).
 * Mendengarkan aksi dari Mobile Companion di channel `ibasi-match:<joinCode>`
 * dan mem-broadcast state terbaru ke HP secara real-time.
 */
export function createHostRealtimeSync(
  joinCode: string,
  callbacks: HostSyncCallbacks
): HostSyncController {
  const normalizedCode = joinCode.toUpperCase();
  const channelName = `ibasi-match:${normalizedCode}`;
  const seenActionIds = new Set<string>();
  const activeSenders = new Map<string, number>();

  let supaChannel: RealtimeChannel | null = null;
  let localBc: BroadcastChannel | null = null;

  const markSenderActive = (senderId?: string) => {
    if (!senderId) return;
    activeSenders.set(senderId, Date.now());
    callbacks.onRemoteCountChange(activeSenders.size);
  };

  // Bersihkan sender yang tidak aktif > 45 detik
  const pruneTimer = window.setInterval(() => {
    const now = Date.now();
    let changed = false;
    for (const [id, lastSeen] of activeSenders.entries()) {
      if (now - lastSeen > 45_000) {
        activeSenders.delete(id);
        changed = true;
      }
    }
    if (changed) {
      callbacks.onRemoteCountChange(activeSenders.size);
    }
  }, 15_000);

  const handleIncomingAction = (envelope: RemoteActionEnvelope) => {
    if (!envelope || !envelope.actionId) return;
    if (seenActionIds.has(envelope.actionId)) return;
    seenActionIds.add(envelope.actionId);
    if (seenActionIds.size > 300) {
      const first = seenActionIds.values().next().value;
      if (first) seenActionIds.delete(first);
    }
    markSenderActive(envelope.senderId);
    callbacks.onRemoteAction(envelope);
  };

  // 1. Supabase Realtime Broadcast (lintas perangkat HP <-> Laptop)
  if (isSupabaseConfigured && supabase) {
    callbacks.onChannelStatusChange?.('connecting');
    supaChannel = supabase.channel(channelName, {
      config: {
        broadcast: { self: false },
      },
    });

    supaChannel
      .on('broadcast', { event: 'remote_action' }, ({ payload }) => {
        handleIncomingAction(payload as RemoteActionEnvelope);
      })
      .on('broadcast', { event: 'request_sync' }, ({ payload }) => {
        const senderId = (payload as { senderId?: string } | null)?.senderId;
        markSenderActive(senderId);
        callbacks.onSyncRequested();
      })
      .on('broadcast', { event: 'remote_ping' }, ({ payload }) => {
        const senderId = (payload as { senderId?: string } | null)?.senderId;
        markSenderActive(senderId);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          callbacks.onChannelStatusChange?.('connected');
          // Langsung kirim state agar HP yang sudah menunggu segera ter-sync
          callbacks.onSyncRequested();
        }
      });
  } else {
    callbacks.onChannelStatusChange?.('local');
  }

  // 2. Local BroadcastChannel fallback (berguna untuk testing multi-tab di 1 perangkat)
  if (typeof BroadcastChannel !== 'undefined') {
    localBc = new BroadcastChannel(channelName);
    localBc.onmessage = (ev) => {
      const msg = ev.data as { event?: string; payload?: unknown } | null;
      if (!msg?.event) return;
      if (msg.event === 'remote_action') {
        handleIncomingAction(msg.payload as RemoteActionEnvelope);
      } else if (msg.event === 'request_sync') {
        const senderId = (msg.payload as { senderId?: string } | null)?.senderId;
        markSenderActive(senderId);
        callbacks.onSyncRequested();
      } else if (msg.event === 'remote_ping') {
        const senderId = (msg.payload as { senderId?: string } | null)?.senderId;
        markSenderActive(senderId);
      }
    };
  }

  const broadcastState = (state: MatchState, ackActionId?: string) => {
    const payload = {
      state,
      ackActionId,
      sentAt: Date.now(),
    };

    if (supaChannel) {
      supaChannel.send({
        type: 'broadcast',
        event: 'state_sync',
        payload,
      });
    }

    if (localBc) {
      localBc.postMessage({
        event: 'state_sync',
        payload,
      });
    }
  };

  const destroy = () => {
    window.clearInterval(pruneTimer);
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
    broadcastState,
    destroy,
  };
}
