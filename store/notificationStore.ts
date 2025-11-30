import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Notification, UnreadCountDTO, NotificationPreferences } from '@/types';
import { notificationService } from '@/services/notificationService';
import { getUserFriendlyErrorMessage } from '@/utils/errorMessages';

/**
 * 🔔 Notification Store (Zustand)
 * - Manages notification state and real-time updates
 * - Handles pagination and caching
 * - Integrates with REST API and WebSocket
 * - Persists notifications to AsyncStorage for offline access
 */
interface NotificationState {
  // State
  notifications: Notification[];
  unreadCount: number;
  highPriorityCount: number;
  preferences: NotificationPreferences | null;
  isLoading: boolean;
  isLoadingMore: boolean;
  error: string | null;

  // Pagination
  currentPage: number;
  totalPages: number;
  hasMore: boolean;

  // Actions
  fetchNotifications: (refresh?: boolean) => Promise<void>;
  fetchMoreNotifications: () => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  addNotification: (notification: Notification) => void;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  deleteAllRead: () => Promise<void>;
  fetchPreferences: () => Promise<void>;
  updatePreferences: (preferences: Partial<NotificationPreferences>) => Promise<void>;
  clearError: () => void;
  reset: () => void;
}

const PAGE_SIZE = 20;

// Initial state - only persisted fields
const initialState = {
  notifications: [] as Notification[],
  unreadCount: 0,
  highPriorityCount: 0,
  preferences: null as NotificationPreferences | null,
  currentPage: 0,
  totalPages: 0,
  hasMore: true,
};

// Transient state - not persisted (reset on app restart)
const transientState = {
  isLoading: false,
  isLoadingMore: false,
  error: null as string | null,
};

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set, get) => ({
      ...initialState,
      ...transientState,

      /**
       * Fetch notifications (first page or refresh)
       * @param refresh - If true, resets to first page
       */
      fetchNotifications: async (refresh = false) => {
        const state = get();

        // Prevent duplicate requests
        if (state.isLoading && !refresh) {
          return;
        }

        set({ isLoading: true, error: null });

        try {
          const response = await notificationService.getNotifications(0, PAGE_SIZE);

          set({
            notifications: response.content,
            currentPage: 0,
            totalPages: response.totalPages,
            hasMore: !response.last,
            isLoading: false,
          });
        } catch (error) {
          const message = getUserFriendlyErrorMessage(error);
          set({
            error: message,
            isLoading: false,
          });
        }
      },

      /**
       * Fetch more notifications (pagination)
       */
      fetchMoreNotifications: async () => {
        const state = get();

        // Prevent duplicate requests or fetching when no more pages
        if (state.isLoadingMore || !state.hasMore) {
          return;
        }

        set({ isLoadingMore: true, error: null });

        try {
          const nextPage = state.currentPage + 1;
          const response = await notificationService.getNotifications(nextPage, PAGE_SIZE);

          set({
            notifications: [...state.notifications, ...response.content],
            currentPage: nextPage,
            totalPages: response.totalPages,
            hasMore: !response.last,
            isLoadingMore: false,
          });
        } catch (error) {
          const message = getUserFriendlyErrorMessage(error);
          set({
            error: message,
            isLoadingMore: false,
          });
        }
      },

      /**
       * Fetch unread notification count
       */
      fetchUnreadCount: async () => {
        try {
          const response: UnreadCountDTO = await notificationService.getUnreadCount();
          set({
            unreadCount: response.unreadCount,
            highPriorityCount: response.highPriorityCount,
          });
        } catch (error) {
          // Silently fail for count - not critical
          // eslint-disable-next-line no-console
          console.error('Failed to fetch unread count:', error);
        }
      },

      /**
       * Add notification from WebSocket (real-time)
       * - Prepends to list
       * - Updates unread count
       */
      addNotification: (notification: Notification) => {
        set((state) => ({
          notifications: [notification, ...state.notifications],
          unreadCount: state.unreadCount + 1,
          highPriorityCount:
            notification.priority === 'HIGH'
              ? state.highPriorityCount + 1
              : state.highPriorityCount,
        }));
      },

      /**
       * Mark single notification as read
       * @param id - Notification ID
       */
      markAsRead: async (id: string) => {
        try {
          await notificationService.markAsRead(id);

          set((state) => {
            const notification = state.notifications.find((n) => n.id === id);
            const wasUnread = notification && !notification.isRead;
            const wasHighPriority = notification?.priority === 'HIGH';

            return {
              notifications: state.notifications.map((n) =>
                n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n
              ),
              unreadCount: wasUnread ? state.unreadCount - 1 : state.unreadCount,
              highPriorityCount:
                wasUnread && wasHighPriority
                  ? state.highPriorityCount - 1
                  : state.highPriorityCount,
            };
          });
        } catch (error) {
          const message = getUserFriendlyErrorMessage(error);
          set({ error: message });
          throw error;
        }
      },

      /**
       * Mark all notifications as read
       */
      markAllAsRead: async () => {
        try {
          await notificationService.markAllAsRead();

          set((state) => ({
            notifications: state.notifications.map((n) => ({
              ...n,
              isRead: true,
              readAt: n.readAt || new Date().toISOString(),
            })),
            unreadCount: 0,
            highPriorityCount: 0,
          }));
        } catch (error) {
          const message = getUserFriendlyErrorMessage(error);
          set({ error: message });
          throw error;
        }
      },

      /**
       * Delete single notification
       * @param id - Notification ID
       */
      deleteNotification: async (id: string) => {
        try {
          await notificationService.deleteNotification(id);

          set((state) => {
            const notification = state.notifications.find((n) => n.id === id);
            const wasUnread = notification && !notification.isRead;
            const wasHighPriority = notification?.priority === 'HIGH';

            return {
              notifications: state.notifications.filter((n) => n.id !== id),
              unreadCount: wasUnread ? state.unreadCount - 1 : state.unreadCount,
              highPriorityCount:
                wasUnread && wasHighPriority
                  ? state.highPriorityCount - 1
                  : state.highPriorityCount,
            };
          });
        } catch (error) {
          const message = getUserFriendlyErrorMessage(error);
          set({ error: message });
          throw error;
        }
      },

      /**
       * Delete all read notifications
       */
      deleteAllRead: async () => {
        try {
          await notificationService.deleteAllReadNotifications();

          set((state) => ({
            notifications: state.notifications.filter((n) => !n.isRead),
          }));
        } catch (error) {
          const message = getUserFriendlyErrorMessage(error);
          set({ error: message });
          throw error;
        }
      },

      /**
       * Fetch notification preferences
       */
      fetchPreferences: async () => {
        try {
          const preferences = await notificationService.getPreferences();
          set({ preferences });
        } catch (error) {
          const message = getUserFriendlyErrorMessage(error);
          set({ error: message });
        }
      },

      /**
       * Update notification preferences
       * @param preferences - Partial preferences to update
       */
      updatePreferences: async (preferences: Partial<NotificationPreferences>) => {
        try {
          const updated = await notificationService.updatePreferences(preferences);
          set({ preferences: updated });
        } catch (error) {
          const message = getUserFriendlyErrorMessage(error);
          set({ error: message });
          throw error;
        }
      },

      /**
       * Clear error message
       */
      clearError: () => set({ error: null }),

      /**
       * Reset store to initial state (on logout)
       */
      reset: () => set({ ...initialState, ...transientState }),
    }),
    {
      name: 'lexia-notifications',
      storage: createJSONStorage(() => AsyncStorage),
      // Only persist essential data, not transient loading states
      partialize: (state) => ({
        notifications: state.notifications,
        unreadCount: state.unreadCount,
        highPriorityCount: state.highPriorityCount,
        preferences: state.preferences,
        currentPage: state.currentPage,
        totalPages: state.totalPages,
        hasMore: state.hasMore,
      }),
      // Rehydration: merge persisted state with transient defaults
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Reset transient state on rehydration
          state.isLoading = false;
          state.isLoadingMore = false;
          state.error = null;
        }
      },
    }
  )
);
