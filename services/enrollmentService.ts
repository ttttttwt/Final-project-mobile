import { api } from './api';
import { Enrollment } from '../types';

/**
 * Enrollment Service
 * API client for enrollment-related operations
 */
export const enrollmentService = {
  /**
   * Enroll in a course
   * @param courseId - Course ID to enroll in
   * @returns Enrollment details
   * @throws 409 if already enrolled
   * @throws 404 if course not found
   */
  enroll: async (courseId: number): Promise<Enrollment> => {
    const response = await api.post('/enrollments', null, {
      params: { courseId },
    });
    return response.data;
  },

  /**
   * Get all enrollments for the authenticated user
   * @returns List of enrollments
   */
  getMyEnrollments: async (): Promise<Enrollment[]> => {
    const response = await api.get('/enrollments');
    return response.data;
  },

  /**
   * Check if user is enrolled in a course
   * @param courseId - Course ID
   * @returns true if enrolled, false otherwise
   */
  isEnrolled: async (courseId: number): Promise<boolean> => {
    try {
      const enrollments = await enrollmentService.getMyEnrollments();
      return enrollments.some((e) => e.courseId === courseId);
    } catch {
      return false;
    }
  },

  /**
   * Get enrollment by course ID
   * @param courseId - Course ID
   * @returns Enrollment or null if not enrolled
   */
  getEnrollmentByCourse: async (courseId: number): Promise<Enrollment | null> => {
    try {
      const enrollments = await enrollmentService.getMyEnrollments();
      return enrollments.find((e) => e.courseId === courseId) || null;
    } catch {
      return null;
    }
  },
};
