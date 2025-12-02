/**
 * React Query Hooks for Course Data
 *
 * Custom hooks for fetching and managing course data with:
 * - Automatic caching
 * - Offline support
 * - Optimistic updates
 * - Loading states
 *
 * @module hooks/useCourses
 */

import { useQuery, useMutation, useQueryClient, UseQueryOptions } from '@tanstack/react-query';
import { QUERY_KEYS, CACHE_TIME } from '../lib/queryClient';
import { courseService } from '../services/courseService';
import { enrollmentService } from '../services/enrollmentService';
import type { Course, Enrollment } from '../types';

/**
 * Hook for fetching paginated courses list
 */
export function useCourses(
  page: number = 0,
  size: number = 10,
  options?: Omit<
    UseQueryOptions<{ content: Course[]; totalPages: number; totalElements: number }>,
    'queryKey' | 'queryFn'
  >
) {
  return useQuery({
    queryKey: QUERY_KEYS.coursesList({ page, size }),
    queryFn: () => courseService.getCourses(page, size),
    staleTime: CACHE_TIME.DEFAULT_STALE,
    ...options,
  });
}

/**
 * Hook for searching courses
 */
export function useSearchCourses(
  params: {
    title?: string;
    cefrLevel?: string;
    page?: number;
    size?: number;
  },
  options?: Omit<
    UseQueryOptions<{ content: Course[]; totalPages: number; totalElements: number }>,
    'queryKey' | 'queryFn'
  >
) {
  const { title, cefrLevel, page = 0, size = 10 } = params;

  return useQuery({
    queryKey: QUERY_KEYS.coursesList({ ...params }),
    queryFn: () => courseService.searchCourses({ title, cefrLevel, page, size }),
    staleTime: CACHE_TIME.SHORT_STALE, // Search results refresh more frequently
    enabled: !!(title || cefrLevel), // Only run when there are search params
    ...options,
  });
}

/**
 * Hook for fetching a single course by ID
 */
export function useCourse(
  courseId: number,
  options?: Omit<UseQueryOptions<Course>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: QUERY_KEYS.courseDetail(courseId),
    queryFn: () => courseService.getCourseById(courseId),
    staleTime: CACHE_TIME.LONG_STALE, // Course details don't change often
    enabled: !!courseId,
    ...options,
  });
}

/**
 * Hook for fetching course with sections and lessons
 */
export function useCourseWithSections(
  courseId: number,
  options?: Omit<UseQueryOptions<Course>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: QUERY_KEYS.courseWithSections(courseId),
    queryFn: () => courseService.getCourseWithSections(courseId),
    staleTime: CACHE_TIME.LONG_STALE,
    enabled: !!courseId,
    ...options,
  });
}

/**
 * Hook for fetching user's enrollments
 */
export function useMyEnrollments(
  options?: Omit<UseQueryOptions<Enrollment[]>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: QUERY_KEYS.myEnrollments,
    queryFn: () => enrollmentService.getMyEnrollments(),
    staleTime: CACHE_TIME.DEFAULT_STALE,
    ...options,
  });
}

/**
 * Hook for checking enrollment status
 */
export function useEnrollmentStatus(
  courseId: number,
  options?: Omit<UseQueryOptions<boolean>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: QUERY_KEYS.enrollmentStatus(courseId),
    queryFn: () => enrollmentService.isEnrolled(courseId),
    staleTime: CACHE_TIME.SHORT_STALE,
    enabled: !!courseId,
    ...options,
  });
}

/**
 * Hook for enrolling in a course
 */
export function useEnrollCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (courseId: number) => enrollmentService.enroll(courseId),
    onSuccess: (_, courseId) => {
      // Invalidate related queries after successful enrollment
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myEnrollments });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.enrollmentStatus(courseId) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard });
    },
  });
}

/**
 * Hook for prefetching course data
 */
export function usePrefetchCourse() {
  const queryClient = useQueryClient();

  return {
    prefetchCourse: async (courseId: number) => {
      await queryClient.prefetchQuery({
        queryKey: QUERY_KEYS.courseDetail(courseId),
        queryFn: () => courseService.getCourseById(courseId),
        staleTime: CACHE_TIME.LONG_STALE,
      });
    },
    prefetchCourseWithSections: async (courseId: number) => {
      await queryClient.prefetchQuery({
        queryKey: QUERY_KEYS.courseWithSections(courseId),
        queryFn: () => courseService.getCourseWithSections(courseId),
        staleTime: CACHE_TIME.LONG_STALE,
      });
    },
  };
}
