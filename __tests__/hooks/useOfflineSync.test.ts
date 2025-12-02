/**
 * 🧪 useOfflineSync Hook Tests
 *
 * Tests for the offline sync hook functionality
 */

import { renderHook, act, waitFor } from '@testing-library/react-native';
import { useOfflineSync } from '../../hooks/useOfflineSync';
import { offlineQueueService, SyncResult, QueueStats } from '../../services/offlineQueueService';

// Mock NetworkProvider
jest.mock('../../components/NetworkProvider', () => ({
  useNetwork: jest.fn(() => ({
    isConnected: true,
    isInternetReachable: true,
    connectionType: 'wifi',
  })),
  useIsOffline: jest.fn(() => false),
}));

// Mock offlineQueueService
jest.mock('../../services/offlineQueueService', () => ({
  offlineQueueService: {
    getQueue: jest.fn(),
    syncQueue: jest.fn(),
    getStats: jest.fn(),
    clearQueue: jest.fn(),
  },
}));

import { useNetwork } from '../../components/NetworkProvider';

const mockUseNetwork = useNetwork as jest.Mock;
const mockOfflineQueueService = offlineQueueService as jest.Mocked<typeof offlineQueueService>;

// Helper to create mock stats
const createMockStats = (overrides: Partial<QueueStats> = {}): QueueStats => ({
  totalCount: 0,
  pendingCount: 0,
  failedCount: 0,
  oldestTimestamp: null,
  ...overrides,
});

// Helper to create mock sync result
const createMockSyncResult = (overrides: Partial<SyncResult> = {}): SyncResult => ({
  success: true,
  syncedCount: 0,
  failedCount: 0,
  errors: [],
  ...overrides,
});

describe('useOfflineSync', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();

    // Default mocks
    mockUseNetwork.mockReturnValue({
      isConnected: true,
      isInternetReachable: true,
      connectionType: 'wifi',
    });

    mockOfflineQueueService.getStats.mockResolvedValue(createMockStats());
    mockOfflineQueueService.syncQueue.mockResolvedValue(createMockSyncResult());
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should initialize with correct default state', async () => {
    const { result } = renderHook(() => useOfflineSync());

    await waitFor(() => {
      expect(result.current.isSyncing).toBe(false);
      expect(result.current.lastSyncResult).toBeNull();
      expect(result.current.hasPendingItems).toBe(false);
    });
  });

  it('should load queue stats on mount', async () => {
    mockOfflineQueueService.getStats.mockResolvedValue(
      createMockStats({
        pendingCount: 5,
        failedCount: 1,
        oldestTimestamp: Date.now() - 5000,
      })
    );

    const { result } = renderHook(() => useOfflineSync());

    await waitFor(() => {
      expect(mockOfflineQueueService.getStats).toHaveBeenCalled();
      expect(result.current.queueStats?.pendingCount).toBe(5);
      expect(result.current.hasPendingItems).toBe(true);
    });
  });

  it('should manually trigger sync when syncNow is called', async () => {
    mockOfflineQueueService.syncQueue.mockResolvedValue(
      createMockSyncResult({
        success: true,
        syncedCount: 3,
      })
    );

    const { result } = renderHook(() => useOfflineSync());

    await act(async () => {
      await result.current.syncNow();
    });

    expect(mockOfflineQueueService.syncQueue).toHaveBeenCalled();
    expect(result.current.lastSyncResult?.success).toBe(true);
    expect(result.current.lastSyncResult?.syncedCount).toBe(3);
  });

  it('should update isSyncing state during sync', async () => {
    let resolveSync: ((value: SyncResult) => void) | null = null;
    const syncPromise = new Promise<SyncResult>((resolve) => {
      resolveSync = resolve;
    });
    mockOfflineQueueService.syncQueue.mockReturnValue(syncPromise);

    const { result } = renderHook(() => useOfflineSync());

    // Start sync
    act(() => {
      result.current.syncNow();
    });

    // Should be syncing
    expect(result.current.isSyncing).toBe(true);

    // Complete sync
    await act(async () => {
      if (resolveSync) {
        resolveSync(createMockSyncResult({ syncedCount: 1 }));
      }
    });

    // Should no longer be syncing
    await waitFor(() => {
      expect(result.current.isSyncing).toBe(false);
    });
  });

  it('should call progress callback during sync', async () => {
    mockOfflineQueueService.syncQueue.mockImplementation(async (onProgress) => {
      if (onProgress) {
        onProgress(1, 3);
        onProgress(2, 3);
        onProgress(3, 3);
      }
      return createMockSyncResult({ syncedCount: 3 });
    });

    const { result } = renderHook(() => useOfflineSync());

    await act(async () => {
      await result.current.syncNow();
    });

    expect(mockOfflineQueueService.syncQueue).toHaveBeenCalled();
  });

  it('should not start another sync while syncing', async () => {
    let resolveSync: ((value: SyncResult) => void) | null = null;
    const syncPromise = new Promise<SyncResult>((resolve) => {
      resolveSync = resolve;
    });
    mockOfflineQueueService.syncQueue.mockReturnValue(syncPromise);

    const { result } = renderHook(() => useOfflineSync());

    // Start first sync
    act(() => {
      result.current.syncNow();
    });

    // Try to start another sync
    const secondResult = await result.current.syncNow();

    // Should return early with error
    expect(secondResult.success).toBe(false);
    expect(secondResult.errors[0].error).toBe('Sync already in progress');

    // Clean up
    await act(async () => {
      if (resolveSync) {
        resolveSync(createMockSyncResult());
      }
    });
  });

  it('should call onSyncStart callback', async () => {
    const onSyncStart = jest.fn();
    mockOfflineQueueService.syncQueue.mockResolvedValue(createMockSyncResult({ syncedCount: 1 }));

    const { result } = renderHook(() => useOfflineSync({ onSyncStart }));

    await act(async () => {
      await result.current.syncNow();
    });

    expect(onSyncStart).toHaveBeenCalled();
  });

  it('should call onSyncComplete callback with result', async () => {
    const onSyncComplete = jest.fn();
    const syncResult = createMockSyncResult({ syncedCount: 2 });
    mockOfflineQueueService.syncQueue.mockResolvedValue(syncResult);

    const { result } = renderHook(() => useOfflineSync({ onSyncComplete }));

    await act(async () => {
      await result.current.syncNow();
    });

    expect(onSyncComplete).toHaveBeenCalledWith(syncResult);
  });

  it('should call onSyncError callback on error', async () => {
    const onSyncError = jest.fn();
    mockOfflineQueueService.syncQueue.mockRejectedValue(new Error('Sync failed'));

    const { result } = renderHook(() => useOfflineSync({ onSyncError }));

    await act(async () => {
      await result.current.syncNow();
    });

    expect(onSyncError).toHaveBeenCalled();
  });

  it('should clear queue and reset state', async () => {
    mockOfflineQueueService.getStats.mockResolvedValue(
      createMockStats({
        pendingCount: 5,
        oldestTimestamp: Date.now(),
      })
    );

    const { result } = renderHook(() => useOfflineSync());

    await waitFor(() => {
      expect(result.current.hasPendingItems).toBe(true);
    });

    // Update mock for after clear
    mockOfflineQueueService.getStats.mockResolvedValue(createMockStats());

    await act(async () => {
      await result.current.clearQueue();
    });

    expect(mockOfflineQueueService.clearQueue).toHaveBeenCalled();
    expect(result.current.hasPendingItems).toBe(false);
    expect(result.current.lastSyncResult).toBeNull();
  });

  it('should refresh stats when refreshStats is called', async () => {
    const { result } = renderHook(() => useOfflineSync());

    // Clear initial call
    mockOfflineQueueService.getStats.mockClear();

    mockOfflineQueueService.getStats.mockResolvedValue(
      createMockStats({
        pendingCount: 10,
        failedCount: 2,
        oldestTimestamp: Date.now(),
      })
    );

    await act(async () => {
      await result.current.refreshStats();
    });

    expect(mockOfflineQueueService.getStats).toHaveBeenCalled();
    expect(result.current.queueStats?.pendingCount).toBe(10);
  });

  describe('auto-sync on reconnection', () => {
    it('should auto-sync when connection is restored', async () => {
      // Start disconnected
      mockUseNetwork.mockReturnValue({
        isConnected: false,
        isInternetReachable: false,
        connectionType: null,
      });

      const { result, rerender } = renderHook(() =>
        useOfflineSync({ autoSync: true, autoSyncDelay: 100 })
      );

      await waitFor(() => {
        expect(result.current.isSyncing).toBe(false);
      });

      // Reconnect
      mockUseNetwork.mockReturnValue({
        isConnected: true,
        isInternetReachable: true,
        connectionType: 'wifi',
      });

      rerender({});

      // Fast-forward past the auto-sync delay
      act(() => {
        jest.advanceTimersByTime(150);
      });

      await waitFor(() => {
        expect(mockOfflineQueueService.syncQueue).toHaveBeenCalled();
      });
    });

    it('should not auto-sync when autoSync is disabled', async () => {
      // Start disconnected
      mockUseNetwork.mockReturnValue({
        isConnected: false,
        isInternetReachable: false,
        connectionType: null,
      });

      const { rerender } = renderHook(() => useOfflineSync({ autoSync: false }));

      // Reconnect
      mockUseNetwork.mockReturnValue({
        isConnected: true,
        isInternetReachable: true,
        connectionType: 'wifi',
      });

      rerender({});

      act(() => {
        jest.advanceTimersByTime(5000);
      });

      // syncQueue should not be called automatically
      expect(mockOfflineQueueService.syncQueue).not.toHaveBeenCalled();
    });
  });
});
