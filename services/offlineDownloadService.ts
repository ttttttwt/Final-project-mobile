/**
 * 📥 Offline Download Service
 *
 * Manages downloading and caching lessons for offline viewing.
 * Features:
 * - Download lesson content to AsyncStorage
 * - Download audio files to FileSystem
 * - Track download progress
 * - Manage storage usage
 * - Delete downloaded content
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getInfoAsync,
  makeDirectoryAsync,
  downloadAsync,
  deleteAsync,
  documentDirectory,
} from 'expo-file-system/legacy';
import { lessonService } from './lessonService';
import { courseService } from './courseService';
import { Course, ListeningContent } from '../types';

// ==================== CONSTANTS ====================

export const STORAGE_KEYS = {
  DOWNLOADED_LESSONS: '@lexia/downloaded_lessons',
  DOWNLOADED_COURSES: '@lexia/downloaded_courses',
  DOWNLOAD_METADATA: '@lexia/download_metadata',
};

const DOWNLOAD_DIR = (documentDirectory || '') + 'downloads/';

// ==================== TYPES ====================

export interface DownloadedLesson {
  /** Lesson ID */
  id: number;
  /** Course ID this lesson belongs to */
  courseId: number;
  /** Section ID */
  sectionId: number;
  /** Lesson title */
  title: string;
  /** Lesson type */
  lessonType: string;
  /** Full lesson content (JSON stringified) */
  content: string;
  /** Duration in minutes */
  durationMinutes: number;
  /** Order index in section */
  orderIndex: number;
  /** Downloaded timestamp */
  downloadedAt: number;
  /** Size in bytes */
  sizeBytes: number;
  /** Local audio file path (for listening lessons) */
  localAudioPath?: string;
}

export interface DownloadedCourse {
  /** Course ID */
  id: number;
  /** Course title */
  title: string;
  /** CEFR level */
  cefrLevel: string;
  /** Thumbnail URL */
  thumbnailUrl?: string;
  /** Description */
  description: string;
  /** Sections with lesson IDs */
  sections: DownloadedSection[];
  /** Downloaded timestamp */
  downloadedAt: number;
  /** Total downloaded lessons */
  downloadedLessonCount: number;
  /** Total size in bytes */
  totalSizeBytes: number;
}

export interface DownloadedSection {
  /** Section ID */
  id: number;
  /** Section title */
  title: string;
  /** Order index */
  orderIndex: number;
  /** Downloaded lesson IDs in this section */
  downloadedLessonIds: number[];
}

export interface DownloadProgress {
  /** Lesson ID being downloaded */
  lessonId: number;
  /** Progress percentage (0-100) */
  progress: number;
  /** Current status */
  status: 'pending' | 'downloading' | 'completed' | 'failed';
  /** Error message if failed */
  error?: string;
}

export interface DownloadMetadata {
  /** Total storage used in bytes */
  totalStorageBytes: number;
  /** Number of downloaded lessons */
  lessonCount: number;
  /** Number of downloaded courses */
  courseCount: number;
  /** Last updated timestamp */
  lastUpdated: number;
}

export interface StorageInfo {
  /** Used storage in bytes */
  usedBytes: number;
  /** Used storage formatted (e.g., "12.5 MB") */
  usedFormatted: string;
  /** Number of downloaded lessons */
  lessonCount: number;
  /** Number of downloaded courses */
  courseCount: number;
}

// ==================== HELPER FUNCTIONS ====================

/**
 * Format bytes to human readable string
 */
function formatBytes(bytes: number): string {
  if (bytes === 0) {
    return '0 B';
  }
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

/**
 * Calculate size of a string in bytes
 */
function getStringByteSize(str: string): number {
  return new Blob([str]).size;
}

/**
 * Ensure download directory exists
 */
async function ensureDownloadDir(): Promise<void> {
  const dirInfo = await getInfoAsync(DOWNLOAD_DIR);
  if (!dirInfo.exists) {
    await makeDirectoryAsync(DOWNLOAD_DIR, { intermediates: true });
    // eslint-disable-next-line no-console
    console.log('📁 Created downloads directory');
  }
}

// ==================== SERVICE ====================

export const offlineDownloadService = {
  // ==================== LESSON DOWNLOADS ====================

  /**
   * Download a single lesson for offline viewing
   * @param lessonId - Lesson ID to download
   * @param courseId - Course ID the lesson belongs to
   * @param onProgress - Optional progress callback
   * @returns Downloaded lesson info
   */
  async downloadLesson(
    lessonId: number,
    courseId: number,
    onProgress?: (progress: DownloadProgress) => void
  ): Promise<DownloadedLesson> {
    try {
      // Report starting
      onProgress?.({
        lessonId,
        progress: 0,
        status: 'downloading',
      });

      // Fetch lesson from API
      const lesson = await lessonService.getLessonById(lessonId);
      onProgress?.({ lessonId, progress: 30, status: 'downloading' });

      let localAudioPath: string | undefined;
      let audioSize = 0;

      // Handle audio download for listening lessons
      if (lesson.lessonType === 'LISTENING') {
        try {
          const content = JSON.parse(lesson.content) as ListeningContent;
          if (content.audioUrl) {
            await ensureDownloadDir();
            const audioFileName = `audio_${lessonId}.mp3`;
            const audioPath = DOWNLOAD_DIR + audioFileName;

            // Download audio file
            const downloadResult = await downloadAsync(content.audioUrl, audioPath);

            if (downloadResult.status === 200) {
              localAudioPath = audioPath;
              const audioInfo = await getInfoAsync(audioPath);
              audioSize = (audioInfo as { size?: number }).size || 0;
              // eslint-disable-next-line no-console
              console.log(`🎵 Downloaded audio for lesson ${lessonId}: ${formatBytes(audioSize)}`);
            }
          }
        } catch (audioError) {
          console.warn(`⚠️ Failed to download audio for lesson ${lessonId}:`, audioError);
          // Continue without audio - lesson text content is still useful
        }
      }

      onProgress?.({ lessonId, progress: 70, status: 'downloading' });

      // Calculate content size
      const contentSize = getStringByteSize(lesson.content);
      const totalSize = contentSize + audioSize;

      // Create downloaded lesson object
      const downloadedLesson: DownloadedLesson = {
        id: lesson.id,
        courseId,
        sectionId: lesson.sectionId,
        title: lesson.title,
        lessonType: lesson.lessonType,
        content: lesson.content,
        durationMinutes: lesson.durationMinutes,
        orderIndex: lesson.orderIndex,
        downloadedAt: Date.now(),
        sizeBytes: totalSize,
        localAudioPath,
      };

      // Get existing downloaded lessons
      const existingLessons = await this.getDownloadedLessons();

      // Check if already exists and update, or add new
      const existingIndex = existingLessons.findIndex((l) => l.id === lessonId);
      if (existingIndex >= 0) {
        existingLessons[existingIndex] = downloadedLesson;
      } else {
        existingLessons.push(downloadedLesson);
      }

      // Save to AsyncStorage
      await AsyncStorage.setItem(STORAGE_KEYS.DOWNLOADED_LESSONS, JSON.stringify(existingLessons));

      // Update metadata
      await this.updateMetadata();

      onProgress?.({ lessonId, progress: 100, status: 'completed' });
      console.log(`📥 Downloaded lesson ${lessonId}: ${lesson.title} (${formatBytes(totalSize)})`);

      return downloadedLesson;
    } catch (error) {
      console.error(`❌ Failed to download lesson ${lessonId}:`, error);
      onProgress?.({
        lessonId,
        progress: 0,
        status: 'failed',
        error: error instanceof Error ? error.message : 'Download failed',
      });
      throw error;
    }
  },

  /**
   * Download all lessons for a course
   * @param courseId - Course ID
   * @param onProgress - Progress callback for each lesson
   * @returns Array of downloaded lessons
   */
  async downloadCourse(
    courseId: number,
    onProgress?: (
      lessonId: number,
      current: number,
      total: number,
      progress: DownloadProgress
    ) => void
  ): Promise<DownloadedLesson[]> {
    try {
      // Fetch course with sections
      const course = await courseService.getCourseWithSections(courseId);
      const allLessons: { id: number; sectionId: number }[] = [];

      // Collect all lessons from all sections
      course.sections?.forEach((section) => {
        section.lessons?.forEach((lesson) => {
          allLessons.push({ id: lesson.id, sectionId: section.id });
        });
      });

      console.log(
        `📥 Starting download of ${allLessons.length} lessons for course ${course.title}`
      );

      const downloadedLessons: DownloadedLesson[] = [];

      // Download each lesson
      for (let i = 0; i < allLessons.length; i++) {
        const lessonInfo = allLessons[i];
        const downloaded = await this.downloadLesson(lessonInfo.id, courseId, (progress) => {
          onProgress?.(lessonInfo.id, i + 1, allLessons.length, progress);
        });
        downloadedLessons.push(downloaded);
      }

      // Save course metadata
      await this.saveCourseMetadata(course, downloadedLessons);

      console.log(`✅ Downloaded course ${course.title} (${downloadedLessons.length} lessons)`);
      return downloadedLessons;
    } catch (error) {
      console.error(`❌ Failed to download course ${courseId}:`, error);
      throw error;
    }
  },

  /**
   * Save course metadata for downloaded course
   */
  async saveCourseMetadata(course: Course, downloadedLessons: DownloadedLesson[]): Promise<void> {
    const existingCourses = await this.getDownloadedCourses();

    // Group lessons by section
    const sectionMap = new Map<number, number[]>();
    downloadedLessons.forEach((lesson) => {
      const existing = sectionMap.get(lesson.sectionId) || [];
      existing.push(lesson.id);
      sectionMap.set(lesson.sectionId, existing);
    });

    // Create downloaded sections
    const downloadedSections: DownloadedSection[] = (course.sections || []).map((section) => ({
      id: section.id,
      title: section.title,
      orderIndex: section.orderIndex,
      downloadedLessonIds: sectionMap.get(section.id) || [],
    }));

    // Calculate total size
    const totalSize = downloadedLessons.reduce((sum, l) => sum + l.sizeBytes, 0);

    const downloadedCourse: DownloadedCourse = {
      id: course.id,
      title: course.title,
      cefrLevel: course.cefrLevel,
      thumbnailUrl: course.thumbnailUrl,
      description: course.description,
      sections: downloadedSections,
      downloadedAt: Date.now(),
      downloadedLessonCount: downloadedLessons.length,
      totalSizeBytes: totalSize,
    };

    // Update or add course
    const existingIndex = existingCourses.findIndex((c) => c.id === course.id);
    if (existingIndex >= 0) {
      existingCourses[existingIndex] = downloadedCourse;
    } else {
      existingCourses.push(downloadedCourse);
    }

    await AsyncStorage.setItem(STORAGE_KEYS.DOWNLOADED_COURSES, JSON.stringify(existingCourses));
  },

  // ==================== RETRIEVE DOWNLOADS ====================

  /**
   * Get all downloaded lessons
   */
  async getDownloadedLessons(): Promise<DownloadedLesson[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.DOWNLOADED_LESSONS);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Failed to get downloaded lessons:', error);
      return [];
    }
  },

  /**
   * Get a specific downloaded lesson by ID
   */
  async getDownloadedLesson(lessonId: number): Promise<DownloadedLesson | null> {
    const lessons = await this.getDownloadedLessons();
    return lessons.find((l) => l.id === lessonId) || null;
  },

  /**
   * Check if a lesson is downloaded
   */
  async isLessonDownloaded(lessonId: number): Promise<boolean> {
    const lesson = await this.getDownloadedLesson(lessonId);
    return lesson !== null;
  },

  /**
   * Get downloaded lessons for a specific course
   */
  async getDownloadedLessonsForCourse(courseId: number): Promise<DownloadedLesson[]> {
    const lessons = await this.getDownloadedLessons();
    return lessons.filter((l) => l.courseId === courseId);
  },

  /**
   * Get all downloaded courses
   */
  async getDownloadedCourses(): Promise<DownloadedCourse[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.DOWNLOADED_COURSES);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Failed to get downloaded courses:', error);
      return [];
    }
  },

  /**
   * Get a specific downloaded course
   */
  async getDownloadedCourse(courseId: number): Promise<DownloadedCourse | null> {
    const courses = await this.getDownloadedCourses();
    return courses.find((c) => c.id === courseId) || null;
  },

  /**
   * Check if a course is downloaded
   */
  async isCourseDownloaded(courseId: number): Promise<boolean> {
    const course = await this.getDownloadedCourse(courseId);
    return course !== null;
  },

  /**
   * Get set of downloaded lesson IDs for quick lookup
   */
  async getDownloadedLessonIds(): Promise<Set<number>> {
    const lessons = await this.getDownloadedLessons();
    return new Set(lessons.map((l) => l.id));
  },

  // ==================== DELETE DOWNLOADS ====================

  /**
   * Delete a downloaded lesson
   */
  async deleteLesson(lessonId: number): Promise<void> {
    try {
      const lessons = await this.getDownloadedLessons();
      const lesson = lessons.find((l) => l.id === lessonId);

      if (!lesson) {
        console.log(`Lesson ${lessonId} not found in downloads`);
        return;
      }

      // Delete audio file if exists
      if (lesson.localAudioPath) {
        try {
          await deleteAsync(lesson.localAudioPath, { idempotent: true });
          // eslint-disable-next-line no-console
          console.log(`🗑️ Deleted audio file for lesson ${lessonId}`);
        } catch (audioError) {
          console.warn(`Failed to delete audio file:`, audioError);
        }
      }

      // Remove lesson from list
      const updatedLessons = lessons.filter((l) => l.id !== lessonId);
      await AsyncStorage.setItem(STORAGE_KEYS.DOWNLOADED_LESSONS, JSON.stringify(updatedLessons));

      // Update course metadata if needed
      await this.updateCourseAfterLessonDelete(lesson.courseId, lessonId);

      // Update metadata
      await this.updateMetadata();

      console.log(`🗑️ Deleted lesson ${lessonId}: ${lesson.title}`);
    } catch (error) {
      console.error(`Failed to delete lesson ${lessonId}:`, error);
      throw error;
    }
  },

  /**
   * Update course metadata after deleting a lesson
   */
  async updateCourseAfterLessonDelete(courseId: number, lessonId: number): Promise<void> {
    const courses = await this.getDownloadedCourses();
    const courseIndex = courses.findIndex((c) => c.id === courseId);

    if (courseIndex >= 0) {
      const course = courses[courseIndex];

      // Remove lesson from sections
      course.sections = course.sections.map((section) => ({
        ...section,
        downloadedLessonIds: section.downloadedLessonIds.filter((id) => id !== lessonId),
      }));

      course.downloadedLessonCount--;

      // Recalculate total size
      const remainingLessons = await this.getDownloadedLessonsForCourse(courseId);
      course.totalSizeBytes = remainingLessons.reduce((sum, l) => sum + l.sizeBytes, 0);

      // If no more lessons, remove course
      if (course.downloadedLessonCount <= 0) {
        courses.splice(courseIndex, 1);
      } else {
        courses[courseIndex] = course;
      }

      await AsyncStorage.setItem(STORAGE_KEYS.DOWNLOADED_COURSES, JSON.stringify(courses));
    }
  },

  /**
   * Delete all downloaded lessons for a course
   */
  async deleteCourse(courseId: number): Promise<void> {
    try {
      const lessons = await this.getDownloadedLessonsForCourse(courseId);

      // Delete each lesson (including audio files)
      for (const lesson of lessons) {
        await this.deleteLesson(lesson.id);
      }

      // Remove course metadata
      const courses = await this.getDownloadedCourses();
      const updatedCourses = courses.filter((c) => c.id !== courseId);
      await AsyncStorage.setItem(STORAGE_KEYS.DOWNLOADED_COURSES, JSON.stringify(updatedCourses));

      console.log(`🗑️ Deleted all downloads for course ${courseId}`);
    } catch (error) {
      console.error(`Failed to delete course ${courseId}:`, error);
      throw error;
    }
  },

  /**
   * Clear all downloads
   */
  async clearAllDownloads(): Promise<void> {
    try {
      // Get all lessons to delete audio files
      const lessons = await this.getDownloadedLessons();

      // Delete all audio files
      for (const lesson of lessons) {
        if (lesson.localAudioPath) {
          try {
            await deleteAsync(lesson.localAudioPath, { idempotent: true });
          } catch {
            // Ignore errors
          }
        }
      }

      // Delete downloads directory
      try {
        await deleteAsync(DOWNLOAD_DIR, { idempotent: true });
      } catch {
        // Directory might not exist
      }

      // Clear AsyncStorage
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.DOWNLOADED_LESSONS,
        STORAGE_KEYS.DOWNLOADED_COURSES,
        STORAGE_KEYS.DOWNLOAD_METADATA,
      ]);

      console.log('🗑️ Cleared all downloads');
    } catch (error) {
      console.error('Failed to clear all downloads:', error);
      throw error;
    }
  },

  // ==================== STORAGE MANAGEMENT ====================

  /**
   * Update download metadata (storage usage, counts)
   */
  async updateMetadata(): Promise<void> {
    try {
      const lessons = await this.getDownloadedLessons();
      const courses = await this.getDownloadedCourses();

      const totalSize = lessons.reduce((sum, l) => sum + l.sizeBytes, 0);

      const metadata: DownloadMetadata = {
        totalStorageBytes: totalSize,
        lessonCount: lessons.length,
        courseCount: courses.length,
        lastUpdated: Date.now(),
      };

      await AsyncStorage.setItem(STORAGE_KEYS.DOWNLOAD_METADATA, JSON.stringify(metadata));
    } catch (error) {
      console.error('Failed to update metadata:', error);
    }
  },

  /**
   * Get storage usage info
   */
  async getStorageInfo(): Promise<StorageInfo> {
    try {
      const lessons = await this.getDownloadedLessons();
      const courses = await this.getDownloadedCourses();
      const totalBytes = lessons.reduce((sum, l) => sum + l.sizeBytes, 0);

      return {
        usedBytes: totalBytes,
        usedFormatted: formatBytes(totalBytes),
        lessonCount: lessons.length,
        courseCount: courses.length,
      };
    } catch (error) {
      console.error('Failed to get storage info:', error);
      return {
        usedBytes: 0,
        usedFormatted: '0 B',
        lessonCount: 0,
        courseCount: 0,
      };
    }
  },

  // ==================== UTILITIES ====================

  /**
   * Format bytes helper (exported for components)
   */
  formatBytes,
};

export default offlineDownloadService;
