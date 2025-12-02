/**
 * 📥 useDownloads Hook
 *
 * Hook for managing lesson downloads with state tracking.
 * Features:
 * - Track download progress for each lesson
 * - Get downloaded lesson IDs for quick lookup
 * - Download/delete lessons and courses
 * - Get storage usage info
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  offlineDownloadService,
  DownloadedLesson,
  DownloadProgress,
  StorageInfo,
} from '../services/offlineDownloadService';
import { useNetwork } from '../components/NetworkProvider';

// ==================== TYPES ====================

export interface DownloadState {
  /** Currently downloading lesson IDs with progress */
  downloadingLessons: Map<number, DownloadProgress>;
  /** Set of downloaded lesson IDs for quick lookup */
  downloadedLessonIds: Set<number>;
  /** Set of downloaded course IDs */
  downloadedCourseIds: Set<number>;
  /** Storage usage info */
  storageInfo: StorageInfo | null;
  /** Whether data is loading */
  isLoading: boolean;
  /** Error message */
  error: string | null;
}

export interface UseDownloadsOptions {
  /** Auto-load downloaded lessons on mount */
  autoLoad?: boolean;
}

export interface UseDownloadsReturn extends DownloadState {
  /** Download a single lesson */
  downloadLesson: (lessonId: number, courseId: number) => Promise<DownloadedLesson | null>;
  /** Download all lessons for a course */
  downloadCourse: (courseId: number) => Promise<DownloadedLesson[]>;
  /** Delete a downloaded lesson */
  deleteLesson: (lessonId: number) => Promise<void>;
  /** Delete all lessons for a course */
  deleteCourse: (courseId: number) => Promise<void>;
  /** Clear all downloads */
  clearAllDownloads: () => Promise<void>;
  /** Check if a lesson is downloaded */
  isLessonDownloaded: (lessonId: number) => boolean;
  /** Check if a course is downloaded */
  isCourseDownloaded: (courseId: number) => boolean;
  /** Get downloaded lesson by ID */
  getDownloadedLesson: (lessonId: number) => Promise<DownloadedLesson | null>;
  /** Get all downloaded lessons for a course */
  getDownloadedLessonsForCourse: (courseId: number) => Promise<DownloadedLesson[]>;
  /** Refresh downloaded data */
  refresh: () => Promise<void>;
  /** Get download progress for a lesson */
  getDownloadProgress: (lessonId: number) => DownloadProgress | undefined;
  /** Check if a lesson is currently downloading */
  isDownloading: (lessonId: number) => boolean;
}

// ==================== HOOK ====================

export function useDownloads(options: UseDownloadsOptions = {}): UseDownloadsReturn {
  const { autoLoad = true } = options;
  const { isConnected } = useNetwork();

  // State
  const [downloadingLessons, setDownloadingLessons] = useState<Map<number, DownloadProgress>>(
    new Map()
  );
  const [downloadedLessonIds, setDownloadedLessonIds] = useState<Set<number>>(new Set());
  const [downloadedCourseIds, setDownloadedCourseIds] = useState<Set<number>>(new Set());
  const [storageInfo, setStorageInfo] = useState<StorageInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Refs for cleanup
  const isMounted = useRef(true);

  // ==================== LOAD DATA ====================

  /**
   * Load downloaded lessons and storage info
   */
  const loadDownloadedData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Load all data in parallel
      const [lessonIds, courses, storage] = await Promise.all([
        offlineDownloadService.getDownloadedLessonIds(),
        offlineDownloadService.getDownloadedCourses(),
        offlineDownloadService.getStorageInfo(),
      ]);

      if (isMounted.current) {
        setDownloadedLessonIds(lessonIds);
        setDownloadedCourseIds(new Set(courses.map((c) => c.id)));
        setStorageInfo(storage);
      }
    } catch (err) {
      if (isMounted.current) {
        setError(err instanceof Error ? err.message : 'Failed to load downloads');
      }
    } finally {
      if (isMounted.current) {
        setIsLoading(false);
      }
    }
  }, []);

  // Load on mount if autoLoad is true
  useEffect(() => {
    isMounted.current = true;
    if (autoLoad) {
      loadDownloadedData();
    }
    return () => {
      isMounted.current = false;
    };
  }, [autoLoad, loadDownloadedData]);

  // ==================== DOWNLOAD OPERATIONS ====================

  /**
   * Download a single lesson
   */
  const downloadLesson = useCallback(
    async (lessonId: number, courseId: number): Promise<DownloadedLesson | null> => {
      // Check network connection
      if (!isConnected) {
        setError('Cannot download while offline');
        return null;
      }

      // Check if already downloading
      if (downloadingLessons.has(lessonId)) {
        return null;
      }

      try {
        setError(null);

        // Track progress
        const downloaded = await offlineDownloadService.downloadLesson(
          lessonId,
          courseId,
          (progress) => {
            if (isMounted.current) {
              setDownloadingLessons((prev) => {
                const newMap = new Map(prev);
                if (progress.status === 'completed' || progress.status === 'failed') {
                  newMap.delete(lessonId);
                } else {
                  newMap.set(lessonId, progress);
                }
                return newMap;
              });
            }
          }
        );

        // Update downloaded IDs
        if (isMounted.current) {
          setDownloadedLessonIds((prev) => new Set([...prev, lessonId]));
          // Refresh storage info
          const storage = await offlineDownloadService.getStorageInfo();
          setStorageInfo(storage);
        }

        return downloaded;
      } catch (err) {
        if (isMounted.current) {
          setError(err instanceof Error ? err.message : 'Download failed');
          setDownloadingLessons((prev) => {
            const newMap = new Map(prev);
            newMap.delete(lessonId);
            return newMap;
          });
        }
        return null;
      }
    },
    [isConnected, downloadingLessons]
  );

  /**
   * Download all lessons for a course
   */
  const downloadCourse = useCallback(
    async (courseId: number): Promise<DownloadedLesson[]> => {
      if (!isConnected) {
        setError('Cannot download while offline');
        return [];
      }

      try {
        setError(null);

        const downloaded = await offlineDownloadService.downloadCourse(
          courseId,
          (lessonId, current, total, progress) => {
            if (isMounted.current) {
              setDownloadingLessons((prev) => {
                const newMap = new Map(prev);
                if (progress.status === 'completed' || progress.status === 'failed') {
                  newMap.delete(lessonId);
                } else {
                  newMap.set(lessonId, {
                    ...progress,
                    // Add course progress info
                    progress: Math.round(((current - 1) * 100 + progress.progress) / total),
                  });
                }
                return newMap;
              });
            }
          }
        );

        // Refresh all data
        if (isMounted.current) {
          await loadDownloadedData();
        }

        return downloaded;
      } catch (err) {
        if (isMounted.current) {
          setError(err instanceof Error ? err.message : 'Download failed');
        }
        return [];
      }
    },
    [isConnected, loadDownloadedData]
  );

  // ==================== DELETE OPERATIONS ====================

  /**
   * Delete a downloaded lesson
   */
  const deleteLesson = useCallback(async (lessonId: number): Promise<void> => {
    try {
      setError(null);
      await offlineDownloadService.deleteLesson(lessonId);

      if (isMounted.current) {
        setDownloadedLessonIds((prev) => {
          const newSet = new Set(prev);
          newSet.delete(lessonId);
          return newSet;
        });
        // Refresh storage info
        const storage = await offlineDownloadService.getStorageInfo();
        setStorageInfo(storage);
      }
    } catch (err) {
      if (isMounted.current) {
        setError(err instanceof Error ? err.message : 'Delete failed');
      }
      throw err;
    }
  }, []);

  /**
   * Delete all lessons for a course
   */
  const deleteCourse = useCallback(
    async (courseId: number): Promise<void> => {
      try {
        setError(null);
        await offlineDownloadService.deleteCourse(courseId);

        // Refresh all data
        if (isMounted.current) {
          await loadDownloadedData();
        }
      } catch (err) {
        if (isMounted.current) {
          setError(err instanceof Error ? err.message : 'Delete failed');
        }
        throw err;
      }
    },
    [loadDownloadedData]
  );

  /**
   * Clear all downloads
   */
  const clearAllDownloads = useCallback(async (): Promise<void> => {
    try {
      setError(null);
      await offlineDownloadService.clearAllDownloads();

      if (isMounted.current) {
        setDownloadedLessonIds(new Set());
        setDownloadedCourseIds(new Set());
        setStorageInfo({
          usedBytes: 0,
          usedFormatted: '0 B',
          lessonCount: 0,
          courseCount: 0,
        });
      }
    } catch (err) {
      if (isMounted.current) {
        setError(err instanceof Error ? err.message : 'Clear failed');
      }
      throw err;
    }
  }, []);

  // ==================== QUERY HELPERS ====================

  /**
   * Check if a lesson is downloaded (synchronous)
   */
  const isLessonDownloaded = useCallback(
    (lessonId: number): boolean => {
      return downloadedLessonIds.has(lessonId);
    },
    [downloadedLessonIds]
  );

  /**
   * Check if a course is downloaded
   */
  const isCourseDownloaded = useCallback(
    (courseId: number): boolean => {
      return downloadedCourseIds.has(courseId);
    },
    [downloadedCourseIds]
  );

  /**
   * Get downloaded lesson by ID (async)
   */
  const getDownloadedLesson = useCallback(
    async (lessonId: number): Promise<DownloadedLesson | null> => {
      return offlineDownloadService.getDownloadedLesson(lessonId);
    },
    []
  );

  /**
   * Get all downloaded lessons for a course
   */
  const getDownloadedLessonsForCourse = useCallback(
    async (courseId: number): Promise<DownloadedLesson[]> => {
      return offlineDownloadService.getDownloadedLessonsForCourse(courseId);
    },
    []
  );

  /**
   * Get download progress for a lesson
   */
  const getDownloadProgress = useCallback(
    (lessonId: number): DownloadProgress | undefined => {
      return downloadingLessons.get(lessonId);
    },
    [downloadingLessons]
  );

  /**
   * Check if a lesson is currently downloading
   */
  const isDownloading = useCallback(
    (lessonId: number): boolean => {
      return downloadingLessons.has(lessonId);
    },
    [downloadingLessons]
  );

  // ==================== RETURN ====================

  return {
    // State
    downloadingLessons,
    downloadedLessonIds,
    downloadedCourseIds,
    storageInfo,
    isLoading,
    error,

    // Download operations
    downloadLesson,
    downloadCourse,

    // Delete operations
    deleteLesson,
    deleteCourse,
    clearAllDownloads,

    // Query helpers
    isLessonDownloaded,
    isCourseDownloaded,
    getDownloadedLesson,
    getDownloadedLessonsForCourse,
    getDownloadProgress,
    isDownloading,

    // Refresh
    refresh: loadDownloadedData,
  };
}

export default useDownloads;
