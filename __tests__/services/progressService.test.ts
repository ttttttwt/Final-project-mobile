import { progressService } from '../../services/progressService';
import { api } from '../../services/api';
import NetInfo from '@react-native-community/netinfo';

// Mock the api module
jest.mock('../../services/api', () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

// NetInfo is mocked globally in jest.setup.js

const mockedApi = api as jest.Mocked<typeof api>;
const mockNetInfo = NetInfo as jest.Mocked<typeof NetInfo>;

describe('progressService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Ensure NetInfo.fetch returns connected status
    (mockNetInfo.fetch as jest.Mock).mockResolvedValue({
      isConnected: true,
      isInternetReachable: true,
    });
  });

  describe('getStreak', () => {
    it('should fetch user streak data', async () => {
      const mockStreak = {
        currentStreak: 5,
        longestStreak: 10,
        lastActivityDate: '2024-01-15',
        isActiveToday: true,
        totalActiveDays: 30,
      };

      mockedApi.get.mockResolvedValueOnce({ data: mockStreak });

      const result = await progressService.getStreak();

      expect(mockedApi.get).toHaveBeenCalledWith('/progress/streak');
      expect(result.currentStreak).toBe(5);
      expect(result.isActiveToday).toBe(true);
    });
  });

  describe('completeLesson', () => {
    it('should mark a lesson as completed', async () => {
      const mockProgress = {
        id: 1,
        lessonId: 5,
        userId: 1,
        isCompleted: true,
        completedAt: '2024-01-15T10:00:00Z',
      };

      mockedApi.post.mockResolvedValueOnce({ data: mockProgress });

      const result = await progressService.completeLesson(5);

      expect(mockedApi.post).toHaveBeenCalledWith('/progress/lessons/5/complete', {
        resultDetailsJson: '{}',
      });
      expect(result.isCompleted).toBe(true);
      expect(result.lessonId).toBe(5);
    });

    it('should complete lesson with result details', async () => {
      const mockProgress = {
        id: 1,
        lessonId: 5,
        userId: 1,
        isCompleted: true,
        score: 85,
        completedAt: '2024-01-15T10:00:00Z',
        resultDetails: '{"score":85,"answers":[]}',
      };

      mockedApi.post.mockResolvedValueOnce({ data: mockProgress });

      const resultDetails = JSON.stringify({ score: 85, answers: [] });
      const result = await progressService.completeLesson(5, resultDetails);

      expect(mockedApi.post).toHaveBeenCalledWith('/progress/lessons/5/complete', {
        resultDetailsJson: resultDetails,
      });
      expect(result.score).toBe(85);
    });
  });

  describe('getCourseProgress', () => {
    it('should fetch course progress', async () => {
      const mockProgress = {
        courseId: 1,
        courseTitle: 'Test Course',
        cefrLevel: 'A1',
        totalLessons: 10,
        completedLessons: 5,
        progressPercentage: 50,
        lessonProgress: [
          { lessonId: 1, status: 'COMPLETED', lessonTitle: 'Lesson 1' },
          { lessonId: 2, status: 'IN_PROGRESS', lessonTitle: 'Lesson 2' },
        ],
      };

      mockedApi.get.mockResolvedValueOnce({ data: mockProgress });

      const result = await progressService.getCourseProgress(1);

      expect(mockedApi.get).toHaveBeenCalledWith('/progress/courses/1/lessons');
      expect(result.progressPercentage).toBe(50);
      expect(result.completedLessons).toBe(5);
    });
  });

  describe('getDashboardOverview', () => {
    it('should fetch dashboard overview', async () => {
      const mockOverview = {
        stats: {
          enrolledCourses: 3,
          completedLessons: 15,
          totalLessons: 50,
          currentStreak: 5,
          longestStreak: 10,
          totalStudyMinutes: 300,
          averageScore: 85,
        },
        weeklyGoals: [],
        recentActivities: [],
        recommendations: [],
      };

      mockedApi.get.mockResolvedValueOnce({ data: mockOverview });

      const result = await progressService.getDashboardOverview();

      expect(mockedApi.get).toHaveBeenCalledWith('/progress/dashboard');
      expect(result.stats.enrolledCourses).toBe(3);
      expect(result.stats.currentStreak).toBe(5);
    });
  });

  describe('getDashboardStats', () => {
    it('should fetch dashboard stats (deprecated)', async () => {
      const mockOverview = {
        stats: {
          enrolledCourses: 2,
          completedLessons: 10,
          totalLessons: 30,
          currentStreak: 3,
          longestStreak: 7,
          totalStudyMinutes: 150,
          averageScore: 90,
        },
        weeklyGoals: [],
        recentActivities: [],
        recommendations: [],
      };

      mockedApi.get.mockResolvedValueOnce({ data: mockOverview });

      const result = await progressService.getDashboardStats();

      expect(mockedApi.get).toHaveBeenCalledWith('/progress/dashboard');
      expect(result.completedLessons).toBe(10);
    });
  });

  describe('getProgressSummary', () => {
    it('should fetch progress summary with default days', async () => {
      const mockSummary = {
        totalLessonsCompleted: 20,
        totalTimeSpentMinutes: 500,
        averageTimePerLesson: 25,
        activeDays: 15,
        dailyActivities: [],
      };

      mockedApi.get.mockResolvedValueOnce({ data: mockSummary });

      const result = await progressService.getProgressSummary();

      expect(mockedApi.get).toHaveBeenCalledWith('/progress/summary', {
        params: { days: 30 },
      });
      expect(result.totalLessonsCompleted).toBe(20);
    });

    it('should fetch progress summary with custom days', async () => {
      const mockSummary = {
        totalLessonsCompleted: 10,
        totalTimeSpentMinutes: 200,
        averageTimePerLesson: 20,
        activeDays: 7,
        dailyActivities: [],
      };

      mockedApi.get.mockResolvedValueOnce({ data: mockSummary });

      const result = await progressService.getProgressSummary(7);

      expect(mockedApi.get).toHaveBeenCalledWith('/progress/summary', {
        params: { days: 7 },
      });
      expect(result.activeDays).toBe(7);
    });
  });
});
