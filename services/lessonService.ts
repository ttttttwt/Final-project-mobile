/**
 * Lesson Service
 * API client for lesson operations
 *
 * Endpoints:
 * - GET /api/v1/lessons/{id} - Get lesson by ID
 * - GET /api/v1/lessons/sections/{sectionId} - Get lessons by section
 * - GET /api/v1/lessons/courses/{courseId} - Get lessons by course
 */

import { api } from './api';
import {
  Lesson,
  LessonDetail,
  ReadingContent,
  ListeningContent,
  QuizContent,
  SpeakingContent,
  ParsedLesson,
} from '../types';

/**
 * Parse lesson content from JSON string to typed object
 * @param lesson - Lesson with JSON content string
 * @returns Lesson with parsed content
 */
export function parseLessonContent<T>(lesson: Lesson): ParsedLesson<T> {
  let parsedContent: T;

  try {
    parsedContent =
      typeof lesson.content === 'string' ? JSON.parse(lesson.content) : lesson.content;
  } catch {
    // Return empty content based on lesson type
    switch (lesson.lessonType) {
      case 'READING':
        parsedContent = { passages: [], questions: [], vocabulary: [] } as T;
        break;
      case 'LISTENING':
        parsedContent = { audioUrl: '', duration: 0, transcript: '', questions: [] } as T;
        break;
      case 'QUIZ':
        parsedContent = { questions: [] } as T;
        break;
      case 'SPEAKING':
        parsedContent = { scenario: '', difficulty: 'beginner', prompts: [] } as T;
        break;
      default:
        parsedContent = {} as T;
    }
  }

  const { content: _, ...lessonWithoutContent } = lesson;
  return {
    ...lessonWithoutContent,
    parsedContent,
  };
}

/**
 * Lesson Service
 * Handles lesson data fetching and parsing
 */
export const lessonService = {
  /**
   * Get lesson by ID
   * @param id - Lesson ID
   * @returns Lesson details with parsed content
   */
  async getLessonById(id: number): Promise<Lesson> {
    const response = await api.get<Lesson>(`/lessons/${id}`);
    return response.data;
  },

  /**
   * Get lesson by ID with parsed content
   * @param id - Lesson ID
   * @returns Lesson with typed parsed content
   */
  async getParsedLesson(
    id: number
  ): Promise<ParsedLesson<ReadingContent | ListeningContent | QuizContent | SpeakingContent>> {
    const lesson = await this.getLessonById(id);
    return parseLessonContent(lesson);
  },

  /**
   * Get reading lesson with typed content
   * @param id - Lesson ID
   * @returns Reading lesson with parsed content
   */
  async getReadingLesson(id: number): Promise<ParsedLesson<ReadingContent>> {
    const lesson = await this.getLessonById(id);
    return parseLessonContent<ReadingContent>(lesson);
  },

  /**
   * Get listening lesson with typed content
   * @param id - Lesson ID
   * @returns Listening lesson with parsed content
   */
  async getListeningLesson(id: number): Promise<ParsedLesson<ListeningContent>> {
    const lesson = await this.getLessonById(id);
    return parseLessonContent<ListeningContent>(lesson);
  },

  /**
   * Get quiz lesson with typed content
   * @param id - Lesson ID
   * @returns Quiz lesson with parsed content
   */
  async getQuizLesson(id: number): Promise<ParsedLesson<QuizContent>> {
    const lesson = await this.getLessonById(id);
    return parseLessonContent<QuizContent>(lesson);
  },

  /**
   * Get speaking lesson with typed content
   * @param id - Lesson ID
   * @returns Speaking lesson with parsed content
   */
  async getSpeakingLesson(id: number): Promise<ParsedLesson<SpeakingContent>> {
    const lesson = await this.getLessonById(id);
    return parseLessonContent<SpeakingContent>(lesson);
  },

  /**
   * Get all lessons for a section
   * @param sectionId - Section ID
   * @returns List of lessons in the section
   */
  async getLessonsBySectionId(sectionId: number): Promise<LessonDetail[]> {
    const response = await api.get<LessonDetail[]>(`/lessons/sections/${sectionId}`);
    return response.data;
  },

  /**
   * Get all lessons for a course
   * @param courseId - Course ID
   * @returns List of all lessons in the course
   */
  async getLessonsByCourseId(courseId: number): Promise<LessonDetail[]> {
    const response = await api.get<LessonDetail[]>(`/lessons/courses/${courseId}`);
    return response.data;
  },

  /**
   * Get next lesson in a course
   * @param courseId - Course ID
   * @param currentLessonId - Current lesson ID
   * @returns Next lesson or null if this is the last lesson
   */
  async getNextLesson(courseId: number, currentLessonId: number): Promise<LessonDetail | null> {
    const lessons = await this.getLessonsByCourseId(courseId);
    const sortedLessons = lessons.sort((a, b) => {
      if (a.sectionId !== b.sectionId) {
        return a.sectionId - b.sectionId;
      }
      return a.orderIndex - b.orderIndex;
    });

    const currentIndex = sortedLessons.findIndex((l) => l.id === currentLessonId);
    if (currentIndex === -1 || currentIndex === sortedLessons.length - 1) {
      return null;
    }

    return sortedLessons[currentIndex + 1];
  },

  /**
   * Get previous lesson in a course
   * @param courseId - Course ID
   * @param currentLessonId - Current lesson ID
   * @returns Previous lesson or null if this is the first lesson
   */
  async getPreviousLesson(courseId: number, currentLessonId: number): Promise<LessonDetail | null> {
    const lessons = await this.getLessonsByCourseId(courseId);
    const sortedLessons = lessons.sort((a, b) => {
      if (a.sectionId !== b.sectionId) {
        return a.sectionId - b.sectionId;
      }
      return a.orderIndex - b.orderIndex;
    });

    const currentIndex = sortedLessons.findIndex((l) => l.id === currentLessonId);
    if (currentIndex <= 0) {
      return null;
    }

    return sortedLessons[currentIndex - 1];
  },

  /**
   * Get lesson position info in course
   * @param courseId - Course ID
   * @param lessonId - Current lesson ID
   * @returns Position info { current, total, hasNext, hasPrevious }
   */
  async getLessonPosition(
    courseId: number,
    lessonId: number
  ): Promise<{
    current: number;
    total: number;
    hasNext: boolean;
    hasPrevious: boolean;
    nextLessonId: number | null;
    previousLessonId: number | null;
  }> {
    const lessons = await this.getLessonsByCourseId(courseId);
    const sortedLessons = lessons.sort((a, b) => {
      if (a.sectionId !== b.sectionId) {
        return a.sectionId - b.sectionId;
      }
      return a.orderIndex - b.orderIndex;
    });

    const currentIndex = sortedLessons.findIndex((l) => l.id === lessonId);

    return {
      current: currentIndex + 1,
      total: sortedLessons.length,
      hasNext: currentIndex < sortedLessons.length - 1,
      hasPrevious: currentIndex > 0,
      nextLessonId:
        currentIndex < sortedLessons.length - 1 ? sortedLessons[currentIndex + 1].id : null,
      previousLessonId: currentIndex > 0 ? sortedLessons[currentIndex - 1].id : null,
    };
  },
};
