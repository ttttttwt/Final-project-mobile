/**
 * 📴 Offline Queue Service
 *
 * Manages a queue of mutations that failed due to offline status.
 * Features:
 * - Persist queue to AsyncStorage
 * - Sync queue when back online
 * - Retry with exponential backoff
 * - Last-write-wins conflict resolution
 * - Queue prioritization (by timestamp)
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { api } from './api';

// ==================== TYPES ====================

export type MutationType =
  | 'COMPLETE_LESSON'
  | 'ENROLL_COURSE'
  | 'UPDATE_PROFILE'
  | 'UPDATE_PROGRESS';

export interface QueuedMutation {
  /** Unique ID for this mutation */
  id: string;
  /** Type of mutation */
  type: MutationType;
  /** API endpoint */
  endpoint: string;
  /** HTTP method */
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Request payload */
  payload?: Record<string, unknown>;
  /** Timestamp when queued */
  timestamp: number;
  /** Number of retry attempts */
  retryCount: number;
  /** Entity ID for conflict resolution (e.g., lessonId, courseId) */
  entityId?: string | number;
  /** Maximum retries before giving up */
  maxRetries: number;
}

export interface SyncResult {
  success: boolean;
  syncedCount: number;
  failedCount: number;
  errors: Array<{ id: string; error: string }>;
}

export interface QueueStats {
  totalCount: number;
  pendingCount: number;
  failedCount: number;
  oldestTimestamp: number | null;
}

// ==================== CONSTANTS ====================

const STORAGE_KEY = '@lexia/offline_queue';
const MAX_QUEUE_SIZE = 100;
const DEFAULT_MAX_RETRIES = 3;
const RETRY_DELAY_BASE = 1000; // 1 second base delay

// ==================== HELPER FUNCTIONS ====================

/**
 * Generate unique ID for mutation
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Calculate exponential backoff delay
 */
function getRetryDelay(retryCount: number): number {
  return Math.min(RETRY_DELAY_BASE * Math.pow(2, retryCount), 30000); // Max 30 seconds
}

/**
 * Sleep for specified milliseconds
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ==================== OFFLINE QUEUE SERVICE ====================

export const offlineQueueService = {
  /**
   * Get all queued mutations
   */
  async getQueue(): Promise<QueuedMutation[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      if (!data) return [];
      return JSON.parse(data) as QueuedMutation[];
    } catch (error) {
      console.error('📴 Failed to get offline queue:', error);
      return [];
    }
  },

  /**
   * Save queue to AsyncStorage
   */
  async saveQueue(queue: QueuedMutation[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
    } catch (error) {
      console.error('📴 Failed to save offline queue:', error);
    }
  },

  /**
   * Add mutation to queue
   * Implements last-write-wins by replacing existing mutations for same entity
   */
  async addToQueue(
    mutation: Omit<QueuedMutation, 'id' | 'timestamp' | 'retryCount'>
  ): Promise<string> {
    const queue = await this.getQueue();

    // Check queue size limit
    if (queue.length >= MAX_QUEUE_SIZE) {
      // Remove oldest completed/failed mutations first
      const oldestIndex = queue.findIndex((m) => m.retryCount >= m.maxRetries);
      if (oldestIndex !== -1) {
        queue.splice(oldestIndex, 1);
      } else {
        // Remove oldest mutation
        queue.shift();
      }
    }

    // Last-write-wins: Remove existing mutation for same entity and type
    if (mutation.entityId) {
      const existingIndex = queue.findIndex(
        (m) => m.type === mutation.type && m.entityId === mutation.entityId
      );
      if (existingIndex !== -1) {
        console.log(`📴 Replacing existing mutation for ${mutation.type}:${mutation.entityId}`);
        queue.splice(existingIndex, 1);
      }
    }

    const newMutation: QueuedMutation = {
      ...mutation,
      id: generateId(),
      timestamp: Date.now(),
      retryCount: 0,
      maxRetries: mutation.maxRetries ?? DEFAULT_MAX_RETRIES,
    };

    queue.push(newMutation);
    await this.saveQueue(queue);

    console.log(`📴 Added mutation to queue: ${newMutation.type} (Queue size: ${queue.length})`);
    return newMutation.id;
  },

  /**
   * Remove mutation from queue
   */
  async removeFromQueue(id: string): Promise<void> {
    const queue = await this.getQueue();
    const newQueue = queue.filter((m) => m.id !== id);
    await this.saveQueue(newQueue);
  },

  /**
   * Update mutation retry count
   */
  async updateRetryCount(id: string): Promise<void> {
    const queue = await this.getQueue();
    const mutation = queue.find((m) => m.id === id);
    if (mutation) {
      mutation.retryCount++;
      await this.saveQueue(queue);
    }
  },

  /**
   * Clear all mutations from queue
   */
  async clearQueue(): Promise<void> {
    await AsyncStorage.removeItem(STORAGE_KEY);
    console.log('📴 Offline queue cleared');
  },

  /**
   * Get queue statistics
   */
  async getStats(): Promise<QueueStats> {
    const queue = await this.getQueue();

    const pendingCount = queue.filter((m) => m.retryCount < m.maxRetries).length;
    const failedCount = queue.filter((m) => m.retryCount >= m.maxRetries).length;
    const timestamps = queue.map((m) => m.timestamp);

    return {
      totalCount: queue.length,
      pendingCount,
      failedCount,
      oldestTimestamp: timestamps.length > 0 ? Math.min(...timestamps) : null,
    };
  },

  /**
   * Execute a single mutation
   */
  async executeMutation(mutation: QueuedMutation): Promise<boolean> {
    try {
      switch (mutation.method) {
        case 'POST':
          await api.post(mutation.endpoint, mutation.payload);
          break;
        case 'PUT':
          await api.put(mutation.endpoint, mutation.payload);
          break;
        case 'PATCH':
          await api.patch(mutation.endpoint, mutation.payload);
          break;
        case 'DELETE':
          await api.delete(mutation.endpoint);
          break;
      }
      return true;
    } catch (error) {
      console.error(`📴 Failed to execute mutation ${mutation.id}:`, error);
      return false;
    }
  },

  /**
   * Sync all queued mutations
   * Processes mutations in FIFO order (oldest first)
   */
  async syncQueue(onProgress?: (synced: number, total: number) => void): Promise<SyncResult> {
    // Check network connectivity first
    const netInfo = await NetInfo.fetch();
    if (!netInfo.isConnected) {
      console.log('📴 Cannot sync - device is offline');
      return {
        success: false,
        syncedCount: 0,
        failedCount: 0,
        errors: [{ id: 'network', error: 'Device is offline' }],
      };
    }

    const queue = await this.getQueue();
    if (queue.length === 0) {
      console.log('📴 Queue is empty, nothing to sync');
      return { success: true, syncedCount: 0, failedCount: 0, errors: [] };
    }

    console.log(`📴 Starting sync of ${queue.length} mutations`);

    // Sort by timestamp (oldest first)
    const sortedQueue = [...queue].sort((a, b) => a.timestamp - b.timestamp);

    let syncedCount = 0;
    let failedCount = 0;
    const errors: Array<{ id: string; error: string }> = [];
    const successIds: string[] = [];

    for (let i = 0; i < sortedQueue.length; i++) {
      const mutation = sortedQueue[i];

      // Skip mutations that have exceeded max retries
      if (mutation.retryCount >= mutation.maxRetries) {
        failedCount++;
        errors.push({ id: mutation.id, error: 'Max retries exceeded' });
        continue;
      }

      // Execute with retry delay based on previous attempts
      if (mutation.retryCount > 0) {
        await sleep(getRetryDelay(mutation.retryCount));
      }

      const success = await this.executeMutation(mutation);

      if (success) {
        syncedCount++;
        successIds.push(mutation.id);
        console.log(`📴 ✅ Synced mutation ${i + 1}/${sortedQueue.length}: ${mutation.type}`);
      } else {
        await this.updateRetryCount(mutation.id);
        const updatedMutation = (await this.getQueue()).find((m) => m.id === mutation.id);

        if (updatedMutation && updatedMutation.retryCount >= updatedMutation.maxRetries) {
          failedCount++;
          errors.push({ id: mutation.id, error: 'Sync failed after retries' });
        }
        console.log(`📴 ❌ Failed mutation ${i + 1}/${sortedQueue.length}: ${mutation.type}`);
      }

      // Report progress
      onProgress?.(syncedCount, sortedQueue.length);
    }

    // Remove successfully synced mutations
    for (const id of successIds) {
      await this.removeFromQueue(id);
    }

    const result: SyncResult = {
      success: errors.length === 0,
      syncedCount,
      failedCount,
      errors,
    };

    console.log(`📴 Sync complete: ${syncedCount} synced, ${failedCount} failed`);
    return result;
  },

  /**
   * Check if device is online
   */
  async isOnline(): Promise<boolean> {
    const netInfo = await NetInfo.fetch();
    return netInfo.isConnected === true;
  },

  /**
   * Helper: Queue a lesson completion
   */
  async queueLessonCompletion(lessonId: number, resultDetailsJson?: string): Promise<string> {
    return this.addToQueue({
      type: 'COMPLETE_LESSON',
      endpoint: `/progress/lessons/${lessonId}/complete`,
      method: 'POST',
      payload: { resultDetailsJson: resultDetailsJson || '{}' },
      entityId: lessonId,
      maxRetries: DEFAULT_MAX_RETRIES,
    });
  },

  /**
   * Helper: Queue course enrollment
   */
  async queueCourseEnrollment(courseId: number): Promise<string> {
    return this.addToQueue({
      type: 'ENROLL_COURSE',
      endpoint: `/enrollments`,
      method: 'POST',
      payload: { courseId },
      entityId: courseId,
      maxRetries: DEFAULT_MAX_RETRIES,
    });
  },

  /**
   * Helper: Queue profile update
   */
  async queueProfileUpdate(data: Record<string, unknown>): Promise<string> {
    return this.addToQueue({
      type: 'UPDATE_PROFILE',
      endpoint: `/users/me`,
      method: 'PUT',
      payload: data,
      entityId: 'profile',
      maxRetries: DEFAULT_MAX_RETRIES,
    });
  },
};

export default offlineQueueService;
