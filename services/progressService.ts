import { api } from './api';
import {
  StreakData,
  DashboardStats,
  DashboardOverview,
  ProgressSummary,
  LessonProgressDTO,
  CourseProgressDTO,
} from '../types';
import { offlineQueueService } from './offlineQueueService';
import NetInfo from '@react-native-community/netinfo';

/**
 * Check if device is currently online
 */
async function isOnline(): Promise<boolean> {
  const state = await NetInfo.fetch();
  return state.isConnected === true && state.isInternetReachable !== false;
}

/**
 * Progress Service
 *
 * Handles progress tracking, streak data, and dashboard statistics
 * Supports offline queueing for mutations when device is offline
 */
export const progressService = {
  /**
   * Get user's learning streak information
   */
  async getStreak(): Promise<StreakData> {
    const response = await api.get<StreakData>('/progress/streak');
    return response.data;
  },

  /**
   * Mark a lesson as completed
   * When offline, queues the completion for later sync
   * @param lessonId Lesson ID to complete
   * @param resultDetailsJson Optional JSON string with results (quiz scores, etc.)
   * @returns Lesson progress details (optimistic response when offline)
   */
  async completeLesson(lessonId: number, resultDetailsJson?: string): Promise<LessonProgressDTO> {
    const online = await isOnline();

    if (online) {
      // Online: make immediate API call
      const response = await api.post<LessonProgressDTO>(`/progress/lessons/${lessonId}/complete`, {
        resultDetailsJson: resultDetailsJson || '{}',
      });
      return response.data;
    }

    // Offline: queue for later sync
    await offlineQueueService.queueLessonCompletion(lessonId, resultDetailsJson);

    // Return optimistic response with all required fields
    return {
      id: 0, // Temporary offline ID
      userId: 0, // Will be set by server
      lessonId,
      status: 'COMPLETED',
      isCompleted: true,
      completedAt: new Date().toISOString(),
      resultDetailsJson: resultDetailsJson || '{}',
      // Flag to indicate this is an offline response
      _offline: true,
    } as LessonProgressDTO & { _offline?: boolean };
  },

  /**
   * Get course progress for the authenticated user
   * @param courseId Course ID
   * @returns Course progress details
   */
  async getCourseProgress(courseId: number): Promise<CourseProgressDTO> {
    const response = await api.get<CourseProgressDTO>(`/progress/courses/${courseId}/lessons`);
    return response.data;
  },

  /**
   * Get dashboard overview for the authenticated user
   * Fetches aggregated data from backend
   */
  async getDashboardOverview(): Promise<DashboardOverview> {
    const response = await api.get<DashboardOverview>('/progress/dashboard');
    return response.data;
  },

  /**
   * Get dashboard statistics only
   * @deprecated Use getDashboardOverview instead
   */
  async getDashboardStats(): Promise<DashboardStats> {
    const overview = await this.getDashboardOverview();
    return overview.stats;
  },

  /**
   * Get progress summary for last N days
   * @param days Number of days to fetch (default: 30)
   */
  async getProgressSummary(days: number = 30): Promise<ProgressSummary> {
    const response = await api.get<ProgressSummary>('/progress/summary', {
      params: { days },
    });
    return response.data;
  },
};
