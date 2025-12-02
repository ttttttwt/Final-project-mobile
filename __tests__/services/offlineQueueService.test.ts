/**
 * 🧪 Offline Queue Service Tests
 *
 * Tests for the offline queue management functionality
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

// Mock api module
jest.mock('../../services/api', () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    patch: jest.fn(),
  },
}));

// Import service after mocks
import {
  offlineQueueService,
  QueuedMutation,
  MutationType,
} from '../../services/offlineQueueService';
import { api } from '../../services/api';

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;
const mockApi = api as jest.Mocked<typeof api>;
const mockNetInfo = NetInfo as jest.Mocked<typeof NetInfo>;

// Helper to create a valid QueuedMutation
const createMockMutation = (overrides: Partial<QueuedMutation> = {}): QueuedMutation => ({
  id: `test-${Date.now()}`,
  type: 'COMPLETE_LESSON' as MutationType,
  payload: { lessonId: 1 },
  endpoint: '/progress/lessons/1/complete',
  method: 'POST',
  timestamp: Date.now(),
  retryCount: 0,
  maxRetries: 3,
  ...overrides,
});

describe('offlineQueueService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAsyncStorage.getItem.mockResolvedValue(null);
    mockAsyncStorage.setItem.mockResolvedValue();
    mockAsyncStorage.removeItem.mockResolvedValue();
    // Ensure NetInfo.fetch returns connected status
    (mockNetInfo.fetch as jest.Mock).mockResolvedValue({
      isConnected: true,
      isInternetReachable: true,
    });
  });

  describe('getQueue', () => {
    it('should return empty array when no queue exists', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const queue = await offlineQueueService.getQueue();

      expect(queue).toEqual([]);
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('@lexia/offline_queue');
    });

    it('should parse and return existing queue', async () => {
      const mockQueue = [createMockMutation({ id: 'test-1' })];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockQueue));

      const queue = await offlineQueueService.getQueue();

      expect(queue).toEqual(mockQueue);
    });

    it('should return empty array on parse error', async () => {
      mockAsyncStorage.getItem.mockResolvedValue('invalid json');

      const queue = await offlineQueueService.getQueue();

      expect(queue).toEqual([]);
    });
  });

  describe('getStats', () => {
    it('should return correct stats for empty queue', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const stats = await offlineQueueService.getStats();

      expect(stats.totalCount).toBe(0);
      expect(stats.pendingCount).toBe(0);
      expect(stats.failedCount).toBe(0);
      expect(stats.oldestTimestamp).toBeNull();
    });

    it('should calculate correct stats', async () => {
      const now = Date.now();
      const existingQueue: QueuedMutation[] = [
        createMockMutation({
          id: '1',
          timestamp: now - 5000,
          retryCount: 0,
        }),
        createMockMutation({
          id: '2',
          timestamp: now - 1000,
          retryCount: 3, // Equals max retries, counts as failed
        }),
        createMockMutation({
          id: '3',
          type: 'UPDATE_PROFILE' as MutationType,
          endpoint: '/users/me',
          method: 'PUT',
          timestamp: now,
          retryCount: 0,
        }),
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(existingQueue));

      const stats = await offlineQueueService.getStats();

      expect(stats.totalCount).toBe(3);
      expect(stats.pendingCount).toBe(2); // Items with retryCount < maxRetries
      expect(stats.failedCount).toBe(1); // Items with retryCount >= maxRetries
      expect(stats.oldestTimestamp).toBe(now - 5000);
    });
  });

  describe('clearQueue', () => {
    it('should clear all items from queue', async () => {
      await offlineQueueService.clearQueue();

      expect(mockAsyncStorage.removeItem).toHaveBeenCalledWith('@lexia/offline_queue');
    });
  });

  describe('syncQueue', () => {
    it('should sync all pending items successfully', async () => {
      const mockQueue = [createMockMutation({ id: '1', payload: { lessonId: 1 } })];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockQueue));
      mockApi.post.mockResolvedValue({ data: { success: true } });

      const result = await offlineQueueService.syncQueue();

      expect(result.success).toBe(true);
      expect(result.syncedCount).toBe(1);
      expect(result.failedCount).toBe(0);
      expect(mockApi.post).toHaveBeenCalled();
    });

    it('should call progress callback during sync', async () => {
      const mockQueue = [createMockMutation({ id: '1' })];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockQueue));
      mockApi.post.mockResolvedValue({ data: {} });

      const progressCallback = jest.fn();
      await offlineQueueService.syncQueue(progressCallback);

      expect(progressCallback).toHaveBeenCalled();
    });

    it('should skip items that exceeded max retries', async () => {
      const mockQueue = [createMockMutation({ id: '1', retryCount: 5 })];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockQueue));

      const result = await offlineQueueService.syncQueue();

      expect(result.syncedCount).toBe(0);
      expect(mockApi.post).not.toHaveBeenCalled();
    });

    it('should return success for empty queue', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const result = await offlineQueueService.syncQueue();

      expect(result.success).toBe(true);
      expect(result.syncedCount).toBe(0);
      expect(result.failedCount).toBe(0);
    });
  });

  describe('helper methods', () => {
    describe('queueLessonCompletion', () => {
      it('should queue lesson completion with correct data', async () => {
        mockAsyncStorage.getItem.mockResolvedValue(null);

        await offlineQueueService.queueLessonCompletion(123, '{"score": 95}');

        expect(mockAsyncStorage.setItem).toHaveBeenCalled();
        const savedQueue = JSON.parse(mockAsyncStorage.setItem.mock.calls[0][1]);
        expect(savedQueue[0].type).toBe('COMPLETE_LESSON');
        expect(savedQueue[0].endpoint).toBe('/progress/lessons/123/complete');
        expect(savedQueue[0].method).toBe('POST');
        expect(savedQueue[0].payload.resultDetailsJson).toBe('{"score": 95}');
      });
    });

    describe('queueCourseEnrollment', () => {
      it('should queue course enrollment with correct data', async () => {
        mockAsyncStorage.getItem.mockResolvedValue(null);

        await offlineQueueService.queueCourseEnrollment(456);

        expect(mockAsyncStorage.setItem).toHaveBeenCalled();
        const savedQueue = JSON.parse(mockAsyncStorage.setItem.mock.calls[0][1]);
        expect(savedQueue[0].type).toBe('ENROLL_COURSE');
        expect(savedQueue[0].endpoint).toBe('/enrollments');
        expect(savedQueue[0].method).toBe('POST');
        expect(savedQueue[0].payload.courseId).toBe(456);
      });
    });

    describe('queueProfileUpdate', () => {
      it('should queue profile update with correct data', async () => {
        mockAsyncStorage.getItem.mockResolvedValue(null);
        const profileData = { fullName: 'John Doe', bio: 'Test bio' };

        await offlineQueueService.queueProfileUpdate(profileData);

        expect(mockAsyncStorage.setItem).toHaveBeenCalled();
        const savedQueue = JSON.parse(mockAsyncStorage.setItem.mock.calls[0][1]);
        expect(savedQueue[0].type).toBe('UPDATE_PROFILE');
        expect(savedQueue[0].endpoint).toBe('/users/me');
        expect(savedQueue[0].method).toBe('PUT');
        expect(savedQueue[0].payload).toEqual(profileData);
      });
    });
  });
});
