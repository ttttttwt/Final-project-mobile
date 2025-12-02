/**
 * Tests for useCourses React Query hooks
 *
 * @module __tests__/hooks/useCourses.test
 */

import { renderHook, waitFor, act } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { courseService } from '../../services/courseService';
import { enrollmentService } from '../../services/enrollmentService';
import {
  useCourses,
  useSearchCourses,
  useCourse,
  useCourseWithSections,
  useMyEnrollments,
  useEnrollmentStatus,
  useEnrollCourse,
} from '../../hooks/useCourses';

// Mock services
jest.mock('../../services/courseService');
jest.mock('../../services/enrollmentService');

const mockCourseService = courseService as jest.Mocked<typeof courseService>;
const mockEnrollmentService = enrollmentService as jest.Mocked<typeof enrollmentService>;

// Test data
const mockCourse = {
  id: 1,
  title: 'Test Course',
  description: 'A test course',
  thumbnailUrl: 'https://example.com/thumb.jpg',
  cefrLevel: 'B1',
  isPublished: true,
  sectionCount: 3,
  createdAt: '2024-01-01',
  updatedAt: '2024-01-01',
};

const mockCourseWithSections = {
  ...mockCourse,
  sections: [
    {
      id: 1,
      courseId: 1,
      title: 'Section 1',
      orderIndex: 0,
      lessonCount: 2,
      createdAt: '2024-01-01',
      lessons: [],
    },
  ],
};

const mockEnrollment = {
  id: 1,
  courseId: 1,
  courseTitle: 'Test Course',
  thumbnailUrl: 'https://example.com/thumb.jpg',
  cefrLevel: 'B1',
  enrolledAt: '2024-01-01',
  progressPercentage: 50,
  completedAt: null,
  isCompleted: false,
};

// Test wrapper
const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  });

  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
};

describe('useCourses hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('useCourses', () => {
    it('should fetch courses successfully', async () => {
      mockCourseService.getCourses.mockResolvedValue({
        content: [mockCourse],
        totalPages: 1,
        totalElements: 1,
        pageable: { pageNumber: 0, pageSize: 10 },
        first: true,
        last: true,
      });

      const { result } = renderHook(() => useCourses(), {
        wrapper: createWrapper(),
      });

      // Initially loading
      expect(result.current.isLoading).toBe(true);

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data?.content).toEqual([mockCourse]);
      expect(mockCourseService.getCourses).toHaveBeenCalledWith(0, 10);
    });

    it('should handle pagination', async () => {
      mockCourseService.getCourses.mockResolvedValue({
        content: [mockCourse],
        totalPages: 3,
        totalElements: 30,
        pageable: { pageNumber: 1, pageSize: 10 },
        first: false,
        last: false,
      });

      const { result } = renderHook(() => useCourses(1, 10), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(mockCourseService.getCourses).toHaveBeenCalledWith(1, 10);
    });
  });

  describe('useSearchCourses', () => {
    it('should search courses with filters', async () => {
      mockCourseService.searchCourses.mockResolvedValue({
        content: [mockCourse],
        totalPages: 1,
        totalElements: 1,
        pageable: { pageNumber: 0, pageSize: 10 },
        first: true,
        last: true,
      });

      const { result } = renderHook(() => useSearchCourses({ title: 'Test', cefrLevel: 'B1' }), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(mockCourseService.searchCourses).toHaveBeenCalledWith({
        title: 'Test',
        cefrLevel: 'B1',
        page: 0,
        size: 10,
      });
    });

    it('should not fetch when filters are empty', async () => {
      const { result } = renderHook(() => useSearchCourses({}), {
        wrapper: createWrapper(),
      });

      // Should not fetch with empty filters
      expect(result.current.fetchStatus).toBe('idle');
      expect(mockCourseService.searchCourses).not.toHaveBeenCalled();
    });
  });

  describe('useCourse', () => {
    it('should fetch a single course', async () => {
      mockCourseService.getCourseById.mockResolvedValue(mockCourse);

      const { result } = renderHook(() => useCourse(1), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual(mockCourse);
      expect(mockCourseService.getCourseById).toHaveBeenCalledWith(1);
    });

    it('should not fetch when courseId is 0', async () => {
      const { result } = renderHook(() => useCourse(0), {
        wrapper: createWrapper(),
      });

      expect(result.current.fetchStatus).toBe('idle');
      expect(mockCourseService.getCourseById).not.toHaveBeenCalled();
    });
  });

  describe('useCourseWithSections', () => {
    it('should fetch course with sections', async () => {
      mockCourseService.getCourseWithSections.mockResolvedValue(mockCourseWithSections);

      const { result } = renderHook(() => useCourseWithSections(1), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual(mockCourseWithSections);
      expect(result.current.data?.sections).toHaveLength(1);
    });
  });

  describe('useMyEnrollments', () => {
    it('should fetch user enrollments', async () => {
      mockEnrollmentService.getMyEnrollments.mockResolvedValue([mockEnrollment]);

      const { result } = renderHook(() => useMyEnrollments(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual([mockEnrollment]);
    });
  });

  describe('useEnrollmentStatus', () => {
    it('should check enrollment status', async () => {
      mockEnrollmentService.isEnrolled.mockResolvedValue(true);

      const { result } = renderHook(() => useEnrollmentStatus(1), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toBe(true);
      expect(mockEnrollmentService.isEnrolled).toHaveBeenCalledWith(1);
    });
  });

  describe('useEnrollCourse', () => {
    it('should enroll in a course', async () => {
      mockEnrollmentService.enroll.mockResolvedValue(mockEnrollment);

      const { result } = renderHook(() => useEnrollCourse(), {
        wrapper: createWrapper(),
      });

      await act(async () => {
        result.current.mutate(1);
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(mockEnrollmentService.enroll).toHaveBeenCalledWith(1);
    });

    it('should handle enrollment error', async () => {
      const error = new Error('Enrollment failed');
      mockEnrollmentService.enroll.mockRejectedValue(error);

      const { result } = renderHook(() => useEnrollCourse(), {
        wrapper: createWrapper(),
      });

      await act(async () => {
        result.current.mutate(1);
      });

      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      expect(result.current.error).toBe(error);
    });
  });
});
