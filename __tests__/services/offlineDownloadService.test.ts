/**
 * Offline Download Service Tests
 *
 * Tests for the offline download service functionality.
 *
 * @module __tests__/services/offlineDownloadService.test.ts
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import {
  offlineDownloadService,
  DownloadedLesson,
  STORAGE_KEYS,
} from '../../services/offlineDownloadService';
import { lessonService } from '../../services/lessonService';

// ============================================================================
// Mocks
// ============================================================================

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  multiRemove: jest.fn(),
  clear: jest.fn(),
}));

jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///data/app/',
  getInfoAsync: jest.fn(),
  makeDirectoryAsync: jest.fn(),
  downloadAsync: jest.fn(),
  deleteAsync: jest.fn(),
}));

jest.mock('../../services/lessonService', () => ({
  lessonService: {
    getLessonById: jest.fn(),
    getLessonsByCourse: jest.fn(),
  },
}));

// ============================================================================
// Test Data
// ============================================================================

const mockReadingLesson = {
  id: 1,
  title: 'Reading Lesson 1',
  lessonType: 'READING',
  content: JSON.stringify({
    text: 'This is a reading lesson',
    vocabulary: ['word1', 'word2'],
  }),
  courseId: 1,
  sectionId: 1,
  orderIndex: 0,
  durationMinutes: 10,
  estimatedMinutes: 10,
  xpReward: 50,
  status: 'NOT_STARTED',
};

const mockListeningLesson = {
  id: 2,
  title: 'Listening Lesson 1',
  lessonType: 'LISTENING',
  content: JSON.stringify({
    audioUrl: 'https://example.com/audio.mp3',
    transcript: 'This is a listening lesson',
    questions: [],
  }),
  courseId: 1,
  sectionId: 1,
  orderIndex: 1,
  durationMinutes: 15,
  estimatedMinutes: 15,
  xpReward: 75,
  status: 'NOT_STARTED',
};

// Quiz lesson for future tests
const _mockQuizLesson = {
  id: 3,
  title: 'Quiz Lesson 1',
  lessonType: 'QUIZ',
  content: {
    questions: [{ question: 'Q1?', answers: ['A', 'B'], correct: 0 }],
  },
  courseId: 1,
  sectionId: 1,
  orderIndex: 2,
  estimatedMinutes: 5,
  xpReward: 100,
  status: 'NOT_STARTED',
};

const mockDownloadedLesson: DownloadedLesson = {
  id: 1,
  courseId: 1,
  sectionId: 1,
  title: 'Reading Lesson 1',
  lessonType: 'READING',
  content: JSON.stringify({ text: 'Test content' }),
  durationMinutes: 10,
  orderIndex: 0,
  downloadedAt: Date.now(),
  sizeBytes: 1024,
};

// ============================================================================
// Tests
// ============================================================================

describe('offlineDownloadService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset AsyncStorage mock
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);
    // Reset FileSystem mocks
    (FileSystem.getInfoAsync as jest.Mock).mockResolvedValue({ exists: true });
    (FileSystem.makeDirectoryAsync as jest.Mock).mockResolvedValue(undefined);
    (FileSystem.downloadAsync as jest.Mock).mockResolvedValue({ status: 200 });
    (FileSystem.deleteAsync as jest.Mock).mockResolvedValue(undefined);
  });

  // ==================== downloadLesson ====================

  describe('downloadLesson', () => {
    it('should download a reading lesson successfully', async () => {
      // Setup
      (lessonService.getLessonById as jest.Mock).mockResolvedValue(mockReadingLesson);
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);

      // Execute
      const onProgress = jest.fn();
      const result = await offlineDownloadService.downloadLesson(1, 1, onProgress);

      // Verify
      expect(result).toBeDefined();
      expect(result?.id).toBe(1);
      expect(result?.title).toBe('Reading Lesson 1');
      expect(result?.lessonType).toBe('READING');
      expect(result?.localAudioPath).toBeUndefined();
      expect(lessonService.getLessonById).toHaveBeenCalledWith(1);
      expect(AsyncStorage.setItem).toHaveBeenCalled();
    });

    it('should download a listening lesson with audio file', async () => {
      // Setup
      (lessonService.getLessonById as jest.Mock).mockResolvedValue(mockListeningLesson);
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
      (FileSystem.downloadAsync as jest.Mock).mockResolvedValue({ status: 200 });
      (FileSystem.getInfoAsync as jest.Mock).mockResolvedValue({
        exists: true,
        size: 5000000, // 5MB
      });

      // Execute
      const onProgress = jest.fn();
      const result = await offlineDownloadService.downloadLesson(2, 1, onProgress);

      // Verify
      expect(result).toBeDefined();
      expect(result?.id).toBe(2);
      expect(result?.lessonType).toBe('LISTENING');
      // Audio path should be defined for listening lessons
      expect(typeof result?.localAudioPath).toBe('string');
    });

    it('should call progress callback during download', async () => {
      // Setup
      (lessonService.getLessonById as jest.Mock).mockResolvedValue(mockReadingLesson);
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);

      // Execute
      const onProgress = jest.fn();
      await offlineDownloadService.downloadLesson(1, 1, onProgress);

      // Verify
      expect(onProgress).toHaveBeenCalled();
      // Check that progress goes through stages
      const calls = onProgress.mock.calls;
      expect(
        calls.some(
          (call: [{ progress: number }]) => call[0].progress >= 0 && call[0].progress <= 100
        )
      ).toBe(true);
    });

    it('should throw error if lesson fetch fails', async () => {
      // Setup
      (lessonService.getLessonById as jest.Mock).mockRejectedValue(new Error('Network error'));

      // Execute & Verify - should throw the error
      await expect(offlineDownloadService.downloadLesson(1, 1)).rejects.toThrow('Network error');
    });

    it('should not download if lesson already exists', async () => {
      // Setup - lessons are stored as array
      const existingLessons = [mockDownloadedLesson];
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(existingLessons));
      (lessonService.getLessonById as jest.Mock).mockResolvedValue(mockReadingLesson);

      // Execute
      const result = await offlineDownloadService.downloadLesson(1, 1);

      // Verify - should still return the lesson
      expect(result).toBeDefined();
    });
  });

  // ==================== getDownloadedLessons ====================

  describe('getDownloadedLessons', () => {
    it('should return empty array when no lessons downloaded', async () => {
      // Setup
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);

      // Execute
      const result = await offlineDownloadService.getDownloadedLessons();

      // Verify
      expect(result).toEqual([]);
    });

    it('should return all downloaded lessons', async () => {
      // Setup - lessons are stored as an array
      const lessons = [mockDownloadedLesson, { ...mockDownloadedLesson, id: 2, title: 'Lesson 2' }];
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(lessons));

      // Execute
      const result = await offlineDownloadService.getDownloadedLessons();

      // Verify
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe(1);
      expect(result[1].id).toBe(2);
    });
  });

  // ==================== isLessonDownloaded ====================

  describe('isLessonDownloaded', () => {
    it('should return true if lesson is downloaded', async () => {
      // Setup - lessons stored as array
      const lessons = [mockDownloadedLesson];
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(lessons));

      // Execute
      const result = await offlineDownloadService.isLessonDownloaded(1);

      // Verify
      expect(result).toBe(true);
    });

    it('should return false if lesson is not downloaded', async () => {
      // Setup
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);

      // Execute
      const result = await offlineDownloadService.isLessonDownloaded(1);

      // Verify
      expect(result).toBe(false);
    });
  });

  // ==================== getDownloadedLesson ====================

  describe('getDownloadedLesson', () => {
    it('should return lesson by ID', async () => {
      // Setup - lessons stored as array
      const lessons = [mockDownloadedLesson];
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(lessons));

      // Execute
      const result = await offlineDownloadService.getDownloadedLesson(1);

      // Verify
      expect(result).toBeDefined();
      expect(result?.id).toBe(1);
      expect(result?.title).toBe('Reading Lesson 1');
    });

    it('should return null if lesson not found', async () => {
      // Setup
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);

      // Execute
      const result = await offlineDownloadService.getDownloadedLesson(999);

      // Verify
      expect(result).toBeNull();
    });
  });

  // ==================== deleteLesson ====================

  describe('deleteLesson', () => {
    it('should delete a downloaded lesson', async () => {
      // Setup - lessons stored as array
      const lessons = [mockDownloadedLesson];
      const courses = [
        {
          id: 1,
          title: 'Course 1',
          sections: [{ id: 1, downloadedLessonIds: [1] }],
          downloadedLessonCount: 1,
          totalSizeBytes: 1024,
        },
      ];

      (AsyncStorage.getItem as jest.Mock).mockImplementation((key: string) => {
        if (key === STORAGE_KEYS.DOWNLOADED_LESSONS) {
          return Promise.resolve(JSON.stringify(lessons));
        }
        if (key === STORAGE_KEYS.DOWNLOADED_COURSES) {
          return Promise.resolve(JSON.stringify(courses));
        }
        return Promise.resolve(null);
      });

      // Execute
      await offlineDownloadService.deleteLesson(1);

      // Verify
      expect(AsyncStorage.setItem).toHaveBeenCalled();
      const setItemCalls = (AsyncStorage.setItem as jest.Mock).mock.calls;
      const lessonsSaveCall = setItemCalls.find(
        (call: string[]) => call[0] === STORAGE_KEYS.DOWNLOADED_LESSONS
      );
      expect(lessonsSaveCall).toBeDefined();
      const savedLessons = JSON.parse(lessonsSaveCall[1]);
      expect(savedLessons.length).toBe(0); // Lesson should be removed
    });

    it('should delete audio file if exists', async () => {
      // Setup - lesson with audio path in array format
      const lessonWithAudio = {
        ...mockDownloadedLesson,
        localAudioPath: 'file:///data/app/downloads/audio_2.mp3',
      };
      const lessons = [lessonWithAudio];
      const courses = [
        {
          id: 1,
          title: 'Course 1',
          sections: [{ id: 1, downloadedLessonIds: [1] }],
          downloadedLessonCount: 1,
          totalSizeBytes: 1024,
        },
      ];

      (AsyncStorage.getItem as jest.Mock).mockImplementation((key: string) => {
        if (key === STORAGE_KEYS.DOWNLOADED_LESSONS) {
          return Promise.resolve(JSON.stringify(lessons));
        }
        if (key === STORAGE_KEYS.DOWNLOADED_COURSES) {
          return Promise.resolve(JSON.stringify(courses));
        }
        return Promise.resolve(null);
      });
      (FileSystem.getInfoAsync as jest.Mock).mockResolvedValue({ exists: true });

      // Execute
      await offlineDownloadService.deleteLesson(1);

      // Verify
      expect(FileSystem.deleteAsync).toHaveBeenCalledWith(
        lessonWithAudio.localAudioPath,
        expect.any(Object)
      );
    });

    it('should handle non-existent lesson gracefully', async () => {
      // Setup
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);

      // Execute & Verify - should not throw
      await expect(offlineDownloadService.deleteLesson(999)).resolves.not.toThrow();
    });
  });

  // ==================== getDownloadedLessonIds ====================

  describe('getDownloadedLessonIds', () => {
    it('should return Set of lesson IDs', async () => {
      // Setup - lessons stored as array
      const lessons = [
        mockDownloadedLesson,
        { ...mockDownloadedLesson, id: 5 },
        { ...mockDownloadedLesson, id: 10 },
      ];
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(lessons));

      // Execute
      const result = await offlineDownloadService.getDownloadedLessonIds();

      // Verify - returns a Set
      expect(result).toBeInstanceOf(Set);
      expect(result.size).toBe(3);
      expect(result.has(1)).toBe(true);
      expect(result.has(5)).toBe(true);
      expect(result.has(10)).toBe(true);
    });

    it('should return empty Set when no lessons', async () => {
      // Setup
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);

      // Execute
      const result = await offlineDownloadService.getDownloadedLessonIds();

      // Verify
      expect(result).toBeInstanceOf(Set);
      expect(result.size).toBe(0);
    });
  });

  // ==================== getStorageInfo ====================

  describe('getStorageInfo', () => {
    it('should return storage info with correct counts', async () => {
      // Setup - lessons stored as array
      const lessons = [
        { ...mockDownloadedLesson, courseId: 1, sizeBytes: 1000 },
        { ...mockDownloadedLesson, id: 2, courseId: 1, sizeBytes: 2000 },
        { ...mockDownloadedLesson, id: 3, courseId: 2, sizeBytes: 3000 },
      ];
      // Courses are stored separately
      const courses = [
        { id: 1, title: 'Course 1' },
        { id: 2, title: 'Course 2' },
      ];

      (AsyncStorage.getItem as jest.Mock).mockImplementation((key: string) => {
        if (key === STORAGE_KEYS.DOWNLOADED_LESSONS) {
          return Promise.resolve(JSON.stringify(lessons));
        }
        if (key === STORAGE_KEYS.DOWNLOADED_COURSES) {
          return Promise.resolve(JSON.stringify(courses));
        }
        return Promise.resolve(null);
      });

      // Execute
      const result = await offlineDownloadService.getStorageInfo();

      // Verify
      expect(result.lessonCount).toBe(3);
      expect(result.courseCount).toBe(2);
      expect(result.usedBytes).toBe(6000);
    });

    it('should return zero values when no downloads', async () => {
      // Setup
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);

      // Execute
      const result = await offlineDownloadService.getStorageInfo();

      // Verify
      expect(result.lessonCount).toBe(0);
      expect(result.courseCount).toBe(0);
      expect(result.usedBytes).toBe(0);
      expect(result.usedFormatted).toBe('0 B');
    });
  });

  // ==================== clearAllDownloads ====================

  describe('clearAllDownloads', () => {
    it('should clear all downloaded lessons', async () => {
      // Setup - lessons stored as array
      const lessons = [mockDownloadedLesson, { ...mockDownloadedLesson, id: 2 }];
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(lessons));

      // Execute
      await offlineDownloadService.clearAllDownloads();

      // Verify - uses multiRemove, not setItem
      expect(AsyncStorage.multiRemove).toHaveBeenCalledWith([
        STORAGE_KEYS.DOWNLOADED_LESSONS,
        STORAGE_KEYS.DOWNLOADED_COURSES,
        STORAGE_KEYS.DOWNLOAD_METADATA,
      ]);
    });

    it('should delete audio files for all lessons', async () => {
      // Setup - lessons stored as array
      const lessons = [
        {
          ...mockDownloadedLesson,
          localAudioPath: 'file:///data/app/downloads/audio_1.mp3',
        },
        {
          ...mockDownloadedLesson,
          id: 2,
          localAudioPath: 'file:///data/app/downloads/audio_2.mp3',
        },
      ];
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(lessons));
      (FileSystem.getInfoAsync as jest.Mock).mockResolvedValue({ exists: true });

      // Execute
      await offlineDownloadService.clearAllDownloads();

      // Verify - should have deleted both audio files + downloads directory = 3 calls
      expect(FileSystem.deleteAsync).toHaveBeenCalledTimes(3);
    });
  });

  // ==================== getDownloadedLessonsForCourse ====================

  describe('getDownloadedLessonsForCourse', () => {
    it('should return only lessons for specific course', async () => {
      // Setup - lessons stored as array
      const lessons = [
        { ...mockDownloadedLesson, courseId: 1 },
        { ...mockDownloadedLesson, id: 2, courseId: 1 },
        { ...mockDownloadedLesson, id: 3, courseId: 2 },
      ];
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(lessons));

      // Execute
      const result = await offlineDownloadService.getDownloadedLessonsForCourse(1);

      // Verify
      expect(result).toHaveLength(2);
      expect(result.every((l) => l.courseId === 1)).toBe(true);
    });

    it('should return empty array if no lessons for course', async () => {
      // Setup - lessons stored as array
      const lessons = [{ ...mockDownloadedLesson, courseId: 1 }];
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(lessons));

      // Execute
      const result = await offlineDownloadService.getDownloadedLessonsForCourse(999);

      // Verify
      expect(result).toEqual([]);
    });
  });
});
