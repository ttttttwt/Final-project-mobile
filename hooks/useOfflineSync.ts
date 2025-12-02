/**
 * 🔄 useOfflineSync Hook
 *
 * Monitors network status and automatically syncs offline queue when online.
 * Features:
 * - Auto-sync when connection restored
 * - Manual sync trigger
 * - Sync progress tracking
 * - Error handling
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { offlineQueueService, SyncResult, QueueStats } from '../services/offlineQueueService';
import { useNetwork } from '../components/NetworkProvider';

export interface UseOfflineSyncOptions {
  /** Auto-sync when connection is restored (default: true) */
  autoSync?: boolean;
  /** Delay before auto-sync in ms (default: 2000) */
  autoSyncDelay?: number;
  /** Callback when sync starts */
  onSyncStart?: () => void;
  /** Callback when sync completes */
  onSyncComplete?: (result: SyncResult) => void;
  /** Callback when sync fails */
  onSyncError?: (error: Error) => void;
}

export interface UseOfflineSyncReturn {
  /** Whether sync is currently in progress */
  isSyncing: boolean;
  /** Last sync result */
  lastSyncResult: SyncResult | null;
  /** Queue statistics */
  queueStats: QueueStats | null;
  /** Number of items synced in current sync */
  syncProgress: { synced: number; total: number } | null;
  /** Whether there are pending items in queue */
  hasPendingItems: boolean;
  /** Manually trigger sync */
  syncNow: () => Promise<SyncResult>;
  /** Refresh queue stats */
  refreshStats: () => Promise<void>;
  /** Clear the entire queue */
  clearQueue: () => Promise<void>;
}

const DEFAULT_OPTIONS: UseOfflineSyncOptions = {
  autoSync: true,
  autoSyncDelay: 2000,
};

export function useOfflineSync(options: UseOfflineSyncOptions = {}): UseOfflineSyncReturn {
  const { autoSync, autoSyncDelay, onSyncStart, onSyncComplete, onSyncError } = {
    ...DEFAULT_OPTIONS,
    ...options,
  };

  const { isConnected } = useNetwork();
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncResult, setLastSyncResult] = useState<SyncResult | null>(null);
  const [queueStats, setQueueStats] = useState<QueueStats | null>(null);
  const [syncProgress, setSyncProgress] = useState<{ synced: number; total: number } | null>(null);

  // Track previous connection state for detecting reconnection
  const wasConnected = useRef(isConnected);
  const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  /**
   * Refresh queue statistics
   */
  const refreshStats = useCallback(async () => {
    try {
      const stats = await offlineQueueService.getStats();
      setQueueStats(stats);
    } catch (error) {
      console.error('Failed to refresh queue stats:', error);
    }
  }, []);

  /**
   * Perform sync operation
   */
  const syncNow = useCallback(async (): Promise<SyncResult> => {
    if (isSyncing) {
      return {
        success: false,
        syncedCount: 0,
        failedCount: 0,
        errors: [{ id: 'busy', error: 'Sync already in progress' }],
      };
    }

    setIsSyncing(true);
    setSyncProgress(null);
    onSyncStart?.();

    try {
      const result = await offlineQueueService.syncQueue((synced, total) => {
        setSyncProgress({ synced, total });
      });

      setLastSyncResult(result);
      await refreshStats();
      onSyncComplete?.(result);

      return result;
    } catch (error) {
      const syncError = error instanceof Error ? error : new Error('Sync failed');
      onSyncError?.(syncError);

      const errorResult: SyncResult = {
        success: false,
        syncedCount: 0,
        failedCount: 0,
        errors: [{ id: 'error', error: syncError.message }],
      };
      setLastSyncResult(errorResult);

      return errorResult;
    } finally {
      setIsSyncing(false);
      setSyncProgress(null);
    }
  }, [isSyncing, onSyncStart, onSyncComplete, onSyncError, refreshStats]);

  /**
   * Clear the queue
   */
  const clearQueue = useCallback(async () => {
    await offlineQueueService.clearQueue();
    await refreshStats();
    setLastSyncResult(null);
  }, [refreshStats]);

  // Load initial stats
  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  // Auto-sync when connection is restored
  useEffect(() => {
    if (autoSync && isConnected && !wasConnected.current) {
      console.log('🔄 Connection restored, scheduling auto-sync...');

      // Clear any existing timeout
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }

      // Schedule sync with delay to ensure stable connection
      syncTimeoutRef.current = setTimeout(() => {
        syncNow();
      }, autoSyncDelay);
    }

    wasConnected.current = isConnected;

    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, [autoSync, autoSyncDelay, isConnected, syncNow]);

  // Refresh stats periodically when queue has items
  useEffect(() => {
    if (queueStats && queueStats.pendingCount > 0) {
      const interval = setInterval(refreshStats, 30000); // Every 30 seconds
      return () => clearInterval(interval);
    }
  }, [queueStats, refreshStats]);

  const hasPendingItems = (queueStats?.pendingCount ?? 0) > 0;

  return {
    isSyncing,
    lastSyncResult,
    queueStats,
    syncProgress,
    hasPendingItems,
    syncNow,
    refreshStats,
    clearQueue,
  };
}

export default useOfflineSync;
