/**
 * React Query Configuration with AsyncStorage Persistence
 *
 * This module configures React Query (TanStack Query) with:
 * - AsyncStorage persistence for offline data caching
 * - Optimized cache times for mobile experience
 * - Network-aware query behavior
 * - Automatic garbage collection
 *
 * @module lib/queryClient
 */

import { QueryClient } from '@tanstack/react-query';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Cache time constants (in milliseconds)
 */
export const CACHE_TIME = {
  /** Default stale time - 5 minutes */
  DEFAULT_STALE: 5 * 60 * 1000,
  /** Long stale time for static data - 30 minutes */
  LONG_STALE: 30 * 60 * 1000,
  /** Short stale time for frequently changing data - 1 minute */
  SHORT_STALE: 1 * 60 * 1000,
  /** Garbage collection time - 24 hours */
  GC_TIME: 24 * 60 * 60 * 1000,
  /** Max persistence age - 7 days */
  MAX_PERSISTENCE_AGE: 7 * 24 * 60 * 60 * 1000,
};

/**
 * Query keys for type-safe query invalidation
 */
export const QUERY_KEYS = {
  // User & Auth
  user: ['user'] as const,
  userProfile: ['user', 'profile'] as const,

  // Courses
  courses: ['courses'] as const,
  coursesList: (params?: Record<string, unknown>) => ['courses', 'list', params] as const,
  courseDetail: (courseId: number) => ['courses', 'detail', courseId] as const,
  courseWithSections: (courseId: number) => ['courses', 'sections', courseId] as const,

  // Lessons
  lessons: ['lessons'] as const,
  lessonDetail: (lessonId: number) => ['lessons', 'detail', lessonId] as const,
  lessonsByCourse: (courseId: number) => ['lessons', 'course', courseId] as const,
  lessonsBySection: (sectionId: number) => ['lessons', 'section', sectionId] as const,

  // Progress
  progress: ['progress'] as const,
  dashboard: ['progress', 'dashboard'] as const,
  streak: ['progress', 'streak'] as const,
  courseProgress: (courseId: number) => ['progress', 'course', courseId] as const,
  progressSummary: ['progress', 'summary'] as const,

  // Enrollments
  enrollments: ['enrollments'] as const,
  myEnrollments: ['enrollments', 'my'] as const,
  enrollmentStatus: (courseId: number) => ['enrollments', 'status', courseId] as const,

  // Learning Paths
  learningPaths: ['learningPaths'] as const,
  learningPathDetail: (pathId: number) => ['learningPaths', 'detail', pathId] as const,

  // Downloads (offline)
  downloads: ['downloads'] as const,
  downloadedLessons: ['downloads', 'lessons'] as const,
  downloadedCourses: ['downloads', 'courses'] as const,

  // Notifications
  notifications: ['notifications'] as const,
  unreadCount: ['notifications', 'unread'] as const,
};

/**
 * Create and configure the QueryClient with optimal settings for mobile
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Stale time: how long data is considered fresh
        staleTime: CACHE_TIME.DEFAULT_STALE,

        // Garbage collection time: how long inactive data stays in cache
        gcTime: CACHE_TIME.GC_TIME,

        // Retry configuration for failed queries
        retry: 2,
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),

        // Refetch behavior
        refetchOnMount: true,
        refetchOnWindowFocus: false, // Disable on mobile (window focus is less relevant)
        refetchOnReconnect: true, // Refetch when network reconnects

        // Network mode: 'online' | 'always' | 'offlineFirst'
        // 'offlineFirst' allows queries to use cached data when offline
        networkMode: 'offlineFirst',
      },
      mutations: {
        // Retry configuration for failed mutations
        retry: 1,
        retryDelay: 1000,

        // Network mode for mutations
        networkMode: 'offlineFirst',
      },
    },
  });
}

/**
 * AsyncStorage persister for React Query cache
 *
 * Persists query cache to AsyncStorage for offline access
 * and faster app startup times
 */
export const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: '@lexia/react-query-cache',
  throttleTime: 1000, // Throttle writes to storage (1 second)

  // Serialize and deserialize functions (optional, using defaults)
  // serialize: (data) => JSON.stringify(data),
  // deserialize: (data) => JSON.parse(data),
});

/**
 * Persister options for PersistQueryClientProvider
 */
export const persistOptions = {
  persister: asyncStoragePersister,
  maxAge: CACHE_TIME.MAX_PERSISTENCE_AGE, // 7 days max cache age
  buster: 'v1', // Cache version - increment to invalidate old cache
  dehydrateOptions: {
    // Only persist successful queries
    shouldDehydrateQuery: (query: { state: { status: string } }) => {
      return query.state.status === 'success';
    },
  },
};

/**
 * Default QueryClient instance
 * Use this for simple cases, or create your own with createQueryClient()
 */
export const queryClient = createQueryClient();

/**
 * Helper to invalidate all queries (useful after logout)
 */
export async function invalidateAllQueries(): Promise<void> {
  await queryClient.invalidateQueries();
}

/**
 * Helper to clear all cached data (useful after logout)
 */
export async function clearQueryCache(): Promise<void> {
  queryClient.clear();
  await AsyncStorage.removeItem('@lexia/react-query-cache');
}

/**
 * Helper to prefetch common data on app startup
 */
export async function prefetchCommonData(): Promise<void> {
  // Prefetch operations can be added here
  // Example: await queryClient.prefetchQuery({ queryKey: QUERY_KEYS.dashboard, ... })
}

export default queryClient;
