import { enrollmentService } from '../../services/enrollmentService';
import { api } from '../../services/api';

// Mock the api module
jest.mock('../../services/api', () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

const mockedApi = api as jest.Mocked<typeof api>;

describe('enrollmentService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('enroll', () => {
    it('should enroll user in a course', async () => {
      const mockEnrollment = {
        id: 1,
        courseId: 5,
        courseTitle: 'Test Course',
        thumbnailUrl: null,
        cefrLevel: 'A1',
        enrolledAt: '2024-01-15T10:00:00Z',
        progressPercentage: 0,
        completedAt: null,
        isCompleted: false,
      };

      mockedApi.post.mockResolvedValueOnce({ data: mockEnrollment });

      const result = await enrollmentService.enroll(5);

      expect(mockedApi.post).toHaveBeenCalledWith('/enrollments', null, {
        params: { courseId: 5 },
      });
      expect(result.courseId).toBe(5);
      expect(result.progressPercentage).toBe(0);
    });
  });

  describe('getMyEnrollments', () => {
    it('should fetch all user enrollments', async () => {
      const mockEnrollments = [
        {
          id: 1,
          courseId: 1,
          courseTitle: 'Course 1',
          cefrLevel: 'A1',
          progressPercentage: 50,
          isCompleted: false,
        },
        {
          id: 2,
          courseId: 2,
          courseTitle: 'Course 2',
          cefrLevel: 'B1',
          progressPercentage: 100,
          isCompleted: true,
        },
      ];

      mockedApi.get.mockResolvedValueOnce({ data: mockEnrollments });

      const result = await enrollmentService.getMyEnrollments();

      expect(mockedApi.get).toHaveBeenCalledWith('/enrollments');
      expect(result).toHaveLength(2);
      expect(result[0].courseTitle).toBe('Course 1');
    });

    it('should return empty array when no enrollments', async () => {
      mockedApi.get.mockResolvedValueOnce({ data: [] });

      const result = await enrollmentService.getMyEnrollments();

      expect(result).toHaveLength(0);
    });
  });

  describe('isEnrolled', () => {
    it('should return true when enrolled in course', async () => {
      const mockEnrollments = [{ id: 1, courseId: 5, courseTitle: 'Test Course' }];

      mockedApi.get.mockResolvedValueOnce({ data: mockEnrollments });

      const result = await enrollmentService.isEnrolled(5);

      expect(result).toBe(true);
    });

    it('should return false when not enrolled in course', async () => {
      const mockEnrollments = [{ id: 1, courseId: 1, courseTitle: 'Other Course' }];

      mockedApi.get.mockResolvedValueOnce({ data: mockEnrollments });

      const result = await enrollmentService.isEnrolled(5);

      expect(result).toBe(false);
    });

    it('should return false on error', async () => {
      mockedApi.get.mockRejectedValueOnce(new Error('Network error'));

      const result = await enrollmentService.isEnrolled(5);

      expect(result).toBe(false);
    });
  });

  describe('getEnrollmentByCourse', () => {
    it('should return enrollment when found', async () => {
      const mockEnrollments = [
        { id: 1, courseId: 1, courseTitle: 'Course 1' },
        { id: 2, courseId: 5, courseTitle: 'Target Course', progressPercentage: 50 },
      ];

      mockedApi.get.mockResolvedValueOnce({ data: mockEnrollments });

      const result = await enrollmentService.getEnrollmentByCourse(5);

      expect(result).not.toBeNull();
      expect(result?.courseId).toBe(5);
      expect(result?.progressPercentage).toBe(50);
    });

    it('should return null when not enrolled', async () => {
      const mockEnrollments = [{ id: 1, courseId: 1, courseTitle: 'Course 1' }];

      mockedApi.get.mockResolvedValueOnce({ data: mockEnrollments });

      const result = await enrollmentService.getEnrollmentByCourse(5);

      expect(result).toBeNull();
    });

    it('should return null on error', async () => {
      mockedApi.get.mockRejectedValueOnce(new Error('Network error'));

      const result = await enrollmentService.getEnrollmentByCourse(5);

      expect(result).toBeNull();
    });
  });
});
