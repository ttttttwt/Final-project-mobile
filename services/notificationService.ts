import { api } from './api';
import {
  Notification,
  NotificationPreferences,
  PaginatedNotifications,
  UnreadCountDTO,
} from '@/types';

/**
 * 🔔 Notification Service
 * - REST API calls for notification CRUD operations
 * - Preferences management
 * - Uses axios instance from api.ts (with token refresh interceptor)
 */
export const notificationService = {
  /**
   * Get paginated list of notifications for current user
   * @param page - Page number (0-indexed)
   * @param size - Page size (default 20)
   * @returns Paginated notifications response
   */
  getNotifications: async (
    page: number = 0,
    size: number = 20
  ): Promise<PaginatedNotifications> => {
    const response = await api.get<PaginatedNotifications>('/notifications', {
      params: { page, size },
    });
    return response.data;
  },

  /**
   * Get unread notification count
   * @returns Unread count with high priority count
   */
  getUnreadCount: async (): Promise<UnreadCountDTO> => {
    const response = await api.get<UnreadCountDTO>('/notifications/unread-count');
    return response.data;
  },

  /**
   * Get single notification by ID
   * @param id - Notification ID (UUID)
   * @returns Notification details
   */
  getNotificationById: async (id: string): Promise<Notification> => {
    const response = await api.get<Notification>(`/notifications/${id}`);
    return response.data;
  },

  /**
   * Mark a single notification as read
   * @param id - Notification ID (UUID)
   */
  markAsRead: async (id: string): Promise<void> => {
    await api.put(`/notifications/${id}/read`);
  },

  /**
   * Mark all notifications as read
   */
  markAllAsRead: async (): Promise<void> => {
    await api.put('/notifications/read-all');
  },

  /**
   * Delete a single notification
   * @param id - Notification ID (UUID)
   */
  deleteNotification: async (id: string): Promise<void> => {
    await api.delete(`/notifications/${id}`);
  },

  /**
   * Delete all read notifications
   */
  deleteAllReadNotifications: async (): Promise<void> => {
    await api.delete('/notifications');
  },

  /**
   * Get notification preferences for current user
   * @returns User's notification preferences
   */
  getPreferences: async (): Promise<NotificationPreferences> => {
    const response = await api.get<NotificationPreferences>('/notifications/preferences');
    return response.data;
  },

  /**
   * Update notification preferences
   * @param preferences - Updated preferences
   * @returns Updated preferences
   */
  updatePreferences: async (
    preferences: Partial<NotificationPreferences>
  ): Promise<NotificationPreferences> => {
    const response = await api.put<NotificationPreferences>(
      '/notifications/preferences',
      preferences
    );
    return response.data;
  },
};
