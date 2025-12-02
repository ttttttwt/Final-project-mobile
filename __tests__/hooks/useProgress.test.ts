/**
 * Tests for useProgress React Query hooks
 *
 * @module __tests__/hooks/useProgress.test
 */

import { renderHook, waitFor, act } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { progressService } from '../../services/progressService';
import {
  useDashboard,
  useStreak,
  useProgressSummary,
  useCourseProgress,
  useCompleteLesson,
  useRefreshProgress,
} from '../../hooks/useProgress';

// Mock services
jest.mock('../../services/progressService');

const mockProgressService = progressService as jest.Mocked<typeof progressService>;

// Test data
const mockDashboard = {
  stats: {
    enrolledCourses: 3,
    completedLessons: 15,
    totalLessons: 50,
    currentStreak: 7,
    longestStreak: 14,
    totalStudyMinutes: 420,
    averageScore: 85,
  },
  weeklyGoals: [],
  recentActivities: [],
  recommendations: [],
};

const mockStreak = {
  currentStreak: 7,
  longestStreak: 14,
  lastActivityDate: '2024-01-15',
  isActiveToday: true,
  totalActiveDays: 30,
};

const mockProgressSummary = {
  totalLessonsCompleted: 15,
  totalTimeSpentMinutes: 420,
  averageTimePerLesson: 28,
  activeDays: 10,
  dailyActivities: [
    { date: '2024-01-15', lessonsCompleted: 2, timeSpentMinutes: 45 },
    { date: '2024-01-14', lessonsCompleted: 1, timeSpentMinutes: 30 },
  ],
};

const mockCourseProgress = {
  courseId: 1,
  courseTitle: 'Test Course',
  cefrLevel: 'B1',
  totalLessons: 10,
  completedLessons: 5,
  progressPercentage: 50,
  lessonProgress: [
    {
      lessonId: 1,
      lessonTitle: 'Lesson 1',
      lessonType: 'READING',
      sectionTitle: 'Section 1',
      status: 'COMPLETED' as const,
      score: 90,
      attempts: 1,
    },
  ],
};

const mockLessonProgressDTO = {
  id: 1,
  lessonId: 1,
  userId: 1,
  isCompleted: true,
  score: 90,
  completedAt: '2024-01-15T10:00:00Z',
  resultDetails: '{}',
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

describe('useProgress hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('useDashboard', () => {
    it('should fetch dashboard data successfully', async () => {
      mockProgressService.getDashboardOverview.mockResolvedValue(mockDashboard);

      const { result } = renderHook(() => useDashboard(), {
        wrapper: createWrapper(),
      });

      expect(result.current.isLoading).toBe(true);

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual(mockDashboard);
      expect(mockProgressService.getDashboardOverview).toHaveBeenCalled();
    });

    it('should handle error', async () => {
      const error = new Error('Failed to fetch dashboard');
      mockProgressService.getDashboardOverview.mockRejectedValue(error);

      const { result } = renderHook(() => useDashboard(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      expect(result.current.error).toBe(error);
    });
  });

  describe('useStreak', () => {
    it('should fetch streak data successfully', async () => {
      mockProgressService.getStreak.mockResolvedValue(mockStreak);

      const { result } = renderHook(() => useStreak(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual(mockStreak);
      expect(result.current.data?.currentStreak).toBe(7);
    });
  });

  describe('useProgressSummary', () => {
    it('should fetch progress summary successfully', async () => {
      mockProgressService.getProgressSummary.mockResolvedValue(mockProgressSummary);

      const { result } = renderHook(() => useProgressSummary(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual(mockProgressSummary);
      expect(result.current.data?.totalLessonsCompleted).toBe(15);
    });
  });

  describe('useCourseProgress', () => {
    it('should fetch course progress successfully', async () => {
      mockProgressService.getCourseProgress.mockResolvedValue(mockCourseProgress);

      const { result } = renderHook(() => useCourseProgress(1), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual(mockCourseProgress);
      expect(result.current.data?.progressPercentage).toBe(50);
      expect(mockProgressService.getCourseProgress).toHaveBeenCalledWith(1);
    });

    it('should not fetch when courseId is 0', async () => {
      const { result } = renderHook(() => useCourseProgress(0), {
        wrapper: createWrapper(),
      });

      expect(result.current.fetchStatus).toBe('idle');
      expect(mockProgressService.getCourseProgress).not.toHaveBeenCalled();
    });
  });

  describe('useCompleteLesson', () => {
    it('should complete a lesson successfully', async () => {
      mockProgressService.completeLesson.mockResolvedValue(mockLessonProgressDTO);

      const { result } = renderHook(() => useCompleteLesson(), {
        wrapper: createWrapper(),
      });

      await act(async () => {
        result.current.mutate({ lessonId: 1, score: 90 });
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      // Check that completeLesson was called with JSON string
      expect(mockProgressService.completeLesson).toHaveBeenCalledWith(
        1,
        expect.stringContaining('"score":90')
      );
    });

    it('should include result details in mutation', async () => {
      mockProgressService.completeLesson.mockResolvedValue(mockLessonProgressDTO);

      const { result } = renderHook(() => useCompleteLesson(), {
        wrapper: createWrapper(),
      });

      await act(async () => {
        result.current.mutate({
          lessonId: 1,
          score: 85,
          resultDetails: { timeSpent: 300, attempts: 2 },
        });
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      // Check that all details are in the JSON string
      const callArg = mockProgressService.completeLesson.mock.calls[0][1];
      expect(callArg).toBeDefined();
      const parsed = JSON.parse(callArg as string);
      expect(parsed.score).toBe(85);
      expect(parsed.timeSpent).toBe(300);
      expect(parsed.attempts).toBe(2);
    });

    it('should handle completion error', async () => {
      const error = new Error('Completion failed');
      mockProgressService.completeLesson.mockRejectedValue(error);

      const { result } = renderHook(() => useCompleteLesson(), {
        wrapper: createWrapper(),
      });

      await act(async () => {
        result.current.mutate({ lessonId: 1 });
      });

      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      expect(result.current.error).toBe(error);
    });
  });

  describe('useRefreshProgress', () => {
    it('should provide refresh function', async () => {
      mockProgressService.getDashboardOverview.mockResolvedValue(mockDashboard);
      mockProgressService.getStreak.mockResolvedValue(mockStreak);
      mockProgressService.getProgressSummary.mockResolvedValue(mockProgressSummary);

      const { result } = renderHook(() => useRefreshProgress(), {
        wrapper: createWrapper(),
      });

      expect(result.current.refresh).toBeDefined();
      expect(typeof result.current.refresh).toBe('function');
    });

    it('should have isRefreshing state', () => {
      const { result } = renderHook(() => useRefreshProgress(), {
        wrapper: createWrapper(),
      });

      expect(typeof result.current.isRefreshing).toBe('boolean');
    });
  });
});
