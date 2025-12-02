/**
 * React Query Hooks for Progress Data
 *
 * Custom hooks for fetching and managing progress data with:
 * - Automatic caching
 * - Offline support with optimistic updates
 * - Loading states
 *
 * @module hooks/useProgress
 */

import { useQuery, useMutation, useQueryClient, UseQueryOptions } from '@tanstack/react-query';
import { QUERY_KEYS, CACHE_TIME } from '../lib/queryClient';
import { progressService } from '../services/progressService';
import type { DashboardOverview, ProgressSummary, StreakData, CourseProgressDTO } from '../types';

/**
 * Hook for fetching dashboard overview
 */
export function useDashboard(
  options?: Omit<UseQueryOptions<DashboardOverview>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: QUERY_KEYS.dashboard,
    queryFn: () => progressService.getDashboardOverview(),
    staleTime: CACHE_TIME.SHORT_STALE, // Dashboard data changes frequently
    ...options,
  });
}

/**
 * Hook for fetching streak data
 */
export function useStreak(options?: Omit<UseQueryOptions<StreakData>, 'queryKey' | 'queryFn'>) {
  return useQuery({
    queryKey: QUERY_KEYS.streak,
    queryFn: () => progressService.getStreak(),
    staleTime: CACHE_TIME.SHORT_STALE,
    ...options,
  });
}

/**
 * Hook for fetching progress summary
 */
export function useProgressSummary(
  options?: Omit<UseQueryOptions<ProgressSummary>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: QUERY_KEYS.progressSummary,
    queryFn: () => progressService.getProgressSummary(),
    staleTime: CACHE_TIME.DEFAULT_STALE,
    ...options,
  });
}

/**
 * Hook for fetching course progress
 */
export function useCourseProgress(
  courseId: number,
  options?: Omit<UseQueryOptions<CourseProgressDTO>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: QUERY_KEYS.courseProgress(courseId),
    queryFn: () => progressService.getCourseProgress(courseId),
    staleTime: CACHE_TIME.SHORT_STALE,
    enabled: !!courseId,
    ...options,
  });
}

/**
 * Hook for completing a lesson
 */
export function useCompleteLesson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      lessonId,
      score,
      resultDetails,
    }: {
      lessonId: number;
      score?: number;
      resultDetails?: Record<string, unknown>;
    }) => {
      // Combine score and result details into JSON string
      const resultJson = JSON.stringify({
        score,
        ...resultDetails,
      });
      return progressService.completeLesson(lessonId, resultJson);
    },

    // Optimistic update
    onMutate: async ({ lessonId: _lessonId }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.progress });

      // Snapshot previous values
      const previousDashboard = queryClient.getQueryData(QUERY_KEYS.dashboard);
      const previousStreak = queryClient.getQueryData(QUERY_KEYS.streak);

      // Return context for rollback
      return { previousDashboard, previousStreak };
    },

    onSuccess: (_, { lessonId: _lessonId }) => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.streak });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.progressSummary });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myEnrollments });

      // Also invalidate course progress if we have the courseId in cache
      // This would require passing courseId in the mutation
    },

    onError: (_error, _variables, context) => {
      // Rollback on error
      if (context?.previousDashboard) {
        queryClient.setQueryData(QUERY_KEYS.dashboard, context.previousDashboard);
      }
      if (context?.previousStreak) {
        queryClient.setQueryData(QUERY_KEYS.streak, context.previousStreak);
      }
    },
  });
}

/**
 * Hook for refreshing all progress data
 */
export function useRefreshProgress() {
  const queryClient = useQueryClient();

  return {
    refresh: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.streak }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.progressSummary }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myEnrollments }),
      ]);
    },
    isRefreshing:
      queryClient.isFetching({ queryKey: QUERY_KEYS.dashboard }) > 0 ||
      queryClient.isFetching({ queryKey: QUERY_KEYS.streak }) > 0,
  };
}
