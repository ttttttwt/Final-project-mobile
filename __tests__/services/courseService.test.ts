import { courseService } from '../../services/courseService';
import { api } from '../../services/api';

// Mock the api module
jest.mock('../../services/api', () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

const mockedApi = api as jest.Mocked<typeof api>;

describe('courseService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getCourses', () => {
    it('should fetch courses with default pagination', async () => {
      const mockResponse = {
        data: {
          content: [
            { id: 1, title: 'Course 1', cefrLevel: 'A1' },
            { id: 2, title: 'Course 2', cefrLevel: 'B1' },
          ],
          pageable: { pageNumber: 0, pageSize: 12 },
          totalPages: 1,
          totalElements: 2,
          last: true,
          first: true,
        },
      };

      mockedApi.get.mockResolvedValueOnce(mockResponse);

      const result = await courseService.getCourses();

      expect(mockedApi.get).toHaveBeenCalledWith('/courses', {
        params: { page: 0, size: 12, sort: 'createdAt,desc' },
      });
      expect(result.content).toHaveLength(2);
      expect(result.totalElements).toBe(2);
    });

    it('should fetch courses with custom pagination', async () => {
      const mockResponse = {
        data: {
          content: [],
          pageable: { pageNumber: 1, pageSize: 5 },
          totalPages: 3,
          totalElements: 15,
          last: false,
          first: false,
        },
      };

      mockedApi.get.mockResolvedValueOnce(mockResponse);

      const result = await courseService.getCourses(1, 5, 'title,asc');

      expect(mockedApi.get).toHaveBeenCalledWith('/courses', {
        params: { page: 1, size: 5, sort: 'title,asc' },
      });
      expect(result.pageable.pageNumber).toBe(1);
    });
  });

  describe('getCourseById', () => {
    it('should fetch a single course by ID', async () => {
      const mockCourse = {
        id: 1,
        title: 'Test Course',
        description: 'Test Description',
        cefrLevel: 'A1',
      };

      mockedApi.get.mockResolvedValueOnce({ data: mockCourse });

      const result = await courseService.getCourseById(1);

      expect(mockedApi.get).toHaveBeenCalledWith('/courses/1');
      expect(result.title).toBe('Test Course');
    });
  });

  describe('searchCourses', () => {
    it('should search courses with title filter', async () => {
      const mockResponse = {
        data: {
          content: [{ id: 1, title: 'English Basics', cefrLevel: 'A1' }],
          pageable: { pageNumber: 0, pageSize: 10 },
          totalPages: 1,
          totalElements: 1,
          last: true,
          first: true,
        },
      };

      mockedApi.get.mockResolvedValueOnce(mockResponse);

      const result = await courseService.searchCourses({ title: 'English' });

      expect(mockedApi.get).toHaveBeenCalledWith('/courses/search', {
        params: { title: 'English', isPublished: true },
      });
      expect(result.content).toHaveLength(1);
    });

    it('should search courses with level filter', async () => {
      const mockResponse = {
        data: {
          content: [
            { id: 1, title: 'Beginner 1', cefrLevel: 'A1' },
            { id: 2, title: 'Beginner 2', cefrLevel: 'A1' },
          ],
          pageable: { pageNumber: 0, pageSize: 10 },
          totalPages: 1,
          totalElements: 2,
          last: true,
          first: true,
        },
      };

      mockedApi.get.mockResolvedValueOnce(mockResponse);

      const result = await courseService.searchCourses({ cefrLevel: 'A1' });

      expect(mockedApi.get).toHaveBeenCalledWith('/courses/search', {
        params: { cefrLevel: 'A1', isPublished: true },
      });
      expect(result.totalElements).toBe(2);
    });

    it('should search courses with pagination', async () => {
      const mockResponse = {
        data: {
          content: [],
          pageable: { pageNumber: 2, pageSize: 5 },
          totalPages: 5,
          totalElements: 25,
          last: false,
          first: false,
        },
      };

      mockedApi.get.mockResolvedValueOnce(mockResponse);

      await courseService.searchCourses({
        title: 'test',
        page: 2,
        size: 5,
        sort: 'title,asc',
      });

      expect(mockedApi.get).toHaveBeenCalledWith('/courses/search', {
        params: {
          title: 'test',
          page: 2,
          size: 5,
          sort: 'title,asc',
          isPublished: true,
        },
      });
    });
  });

  describe('getCourseWithSections', () => {
    it('should fetch course with sections and lessons', async () => {
      const mockCourse = {
        id: 1,
        title: 'Test Course',
        cefrLevel: 'A1',
      };

      const mockLessons = [
        { id: 1, sectionId: 1, title: 'Lesson 1', orderIndex: 0, createdAt: '2024-01-01' },
        { id: 2, sectionId: 1, title: 'Lesson 2', orderIndex: 1, createdAt: '2024-01-01' },
        { id: 3, sectionId: 2, title: 'Lesson 3', orderIndex: 0, createdAt: '2024-01-02' },
      ];

      mockedApi.get
        .mockResolvedValueOnce({ data: mockCourse })
        .mockResolvedValueOnce({ data: mockLessons });

      const result = await courseService.getCourseWithSections(1);

      expect(mockedApi.get).toHaveBeenNthCalledWith(1, '/courses/1');
      expect(mockedApi.get).toHaveBeenNthCalledWith(2, '/lessons/courses/1');
      expect(result.sections).toHaveLength(2);
      expect(result.sections?.[0].lessons).toHaveLength(2);
      expect(result.sections?.[1].lessons).toHaveLength(1);
    });
  });
});
