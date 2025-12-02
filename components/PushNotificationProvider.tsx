/**
 * 📲 PushNotificationProvider Component
 *
 * Wraps the app to provide push notification functionality:
 * - Initializes push notifications on mount (when authenticated)
 * - Requests permissions on first launch
 * - Registers device token with backend
 * - Handles notification deep linking
 *
 * @component
 */

import React, { useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { NavigationContainerRefWithCurrent } from '@react-navigation/native';
import * as Notifications from 'expo-notifications';

import {
  pushNotificationService,
  addNotificationReceivedListener,
  addNotificationResponseReceivedListener,
  getLastNotificationResponse,
} from '@/services/pushNotificationService';
import { useNotificationStore } from '@/store/notificationStore';
import { useAuthStore } from '@/store/authStore';
import { RootStackParamList } from '@/types/navigation';
import { Notification as LexiaNotification } from '@/types';

interface PushNotificationProviderProps {
  children: React.ReactNode;
  navigationRef?: NavigationContainerRefWithCurrent<RootStackParamList>;
}

/**
 * 📲 PushNotificationProvider
 *
 * Should be placed inside NavigationContainer and AuthProvider
 */
export function PushNotificationProvider({
  children,
  navigationRef,
}: PushNotificationProviderProps) {
  const { isAuthenticated } = useAuthStore();
  const { addNotification, fetchUnreadCount } = useNotificationStore();

  // Refs for subscriptions
  const notificationReceivedRef = useRef<Notifications.Subscription | null>(null);
  const notificationResponseRef = useRef<Notifications.Subscription | null>(null);
  const appStateRef = useRef(AppState.currentState);
  const initializedRef = useRef(false);

  /**
   * Handle notification received while app is foregrounded
   */
  const handleNotificationReceived = useCallback(
    (notification: Notifications.Notification) => {
      // eslint-disable-next-line no-console
      console.log('📬 Push notification received (foreground):', notification.request.identifier);

      const { title, body, data } = notification.request.content;

      // If it has LEXIA notification structure, add to store
      if (data && data.id && data.type) {
        const lexiaNotification: LexiaNotification = {
          id: data.id as string,
          type: data.type as LexiaNotification['type'],
          title: title || 'New Notification',
          message: body || '',
          data: data as LexiaNotification['data'],
          priority: (data.priority as LexiaNotification['priority']) || 'NORMAL',
          isRead: false,
          createdAt: new Date().toISOString(),
        };

        addNotification(lexiaNotification);
      }

      // Update badge count
      fetchUnreadCount();
    },
    [addNotification, fetchUnreadCount]
  );

  /**
   * Handle notification tap (deep linking)
   */
  const handleNotificationResponse = useCallback(
    (response: Notifications.NotificationResponse) => {
      // eslint-disable-next-line no-console
      console.log('👆 Push notification tapped:', response.notification.request.identifier);

      const data = response.notification.request.content.data as Record<string, unknown>;

      if (!data || !navigationRef?.current) {
        return;
      }

      const nav = navigationRef.current;
      const notificationType = data.type as string;

      // Small delay to ensure navigation is ready
      setTimeout(() => {
        switch (notificationType) {
          case 'COURSE_PUBLISHED':
          case 'ENROLLMENT_CONFIRMED':
          case 'COURSE_COMPLETED':
            if (data.courseId) {
              nav.navigate('CourseDetail', {
                courseId: Number(data.courseId),
                courseTitle: data.courseTitle as string | undefined,
              });
            }
            break;

          case 'LESSON_ADDED':
          case 'LESSON_COMPLETED':
            if (data.lessonId && data.courseId) {
              nav.navigate('LessonViewer', {
                lessonId: Number(data.lessonId),
                courseId: Number(data.courseId),
                lessonTitle: data.lessonTitle as string | undefined,
              });
            }
            break;

          case 'STREAK_REMINDER':
          case 'STREAK_LOST':
          case 'STREAK_MILESTONE':
            nav.navigate('Main' as never);
            // Note: Tab navigation needs to be handled differently
            break;

          case 'ACHIEVEMENT_UNLOCKED':
          case 'LEVEL_UP':
            nav.navigate('Main' as never);
            break;

          default:
            nav.navigate('Notifications');
            break;
        }
      }, 100);
    },
    [navigationRef]
  );

  /**
   * Initialize push notifications
   */
  const initializePushNotifications = useCallback(async () => {
    if (initializedRef.current) {
      return;
    }

    try {
      // eslint-disable-next-line no-console
      console.log('📲 Initializing push notifications...');

      const result = await pushNotificationService.initialize();

      // eslint-disable-next-line no-console
      console.log('📲 Push notification init result:', {
        token: result.token ? 'obtained' : 'none',
        permission: result.permissionStatus,
      });

      if (result.permissionStatus === 'denied') {
        // User denied - show one-time prompt about benefits
        // (Don't spam users - respect their choice)
      }

      if (result.token) {
        // Register with backend (when API is ready)
        await pushNotificationService.registerDeviceToken(result.token);
      }

      initializedRef.current = true;
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Failed to initialize push notifications:', error);
    }
  }, []);

  /**
   * Handle app state changes
   * - Refresh badge count when app comes to foreground
   */
  const handleAppStateChange = useCallback(
    async (nextAppState: AppStateStatus) => {
      if (appStateRef.current.match(/inactive|background/) && nextAppState === 'active') {
        // App came to foreground
        if (isAuthenticated) {
          // Refresh unread count
          await fetchUnreadCount();
        }
      }

      appStateRef.current = nextAppState;
    },
    [isAuthenticated, fetchUnreadCount]
  );

  // Initialize when authenticated
  useEffect(() => {
    if (isAuthenticated && !initializedRef.current) {
      initializePushNotifications();
    }
  }, [isAuthenticated, initializePushNotifications]);

  // Setup notification listeners
  useEffect(() => {
    // Listen for notifications received while app is foregrounded
    notificationReceivedRef.current = addNotificationReceivedListener(handleNotificationReceived);

    // Listen for notification taps
    notificationResponseRef.current = addNotificationResponseReceivedListener(
      handleNotificationResponse
    );

    // Check if app was opened from notification (cold start)
    const checkInitialNotification = async () => {
      const response = await getLastNotificationResponse();
      if (response) {
        // eslint-disable-next-line no-console
        console.log('🚀 App opened from notification (cold start)');
        // Wait for navigation to be ready
        setTimeout(() => {
          handleNotificationResponse(response);
        }, 500);
      }
    };

    checkInitialNotification();

    // Cleanup
    return () => {
      if (notificationReceivedRef.current) {
        notificationReceivedRef.current.remove();
      }
      if (notificationResponseRef.current) {
        notificationResponseRef.current.remove();
      }
    };
  }, [handleNotificationReceived, handleNotificationResponse]);

  // Setup app state listener
  useEffect(() => {
    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, [handleAppStateChange]);

  // Reset on logout
  useEffect(() => {
    if (!isAuthenticated && initializedRef.current) {
      // User logged out - unregister device
      pushNotificationService.unregisterDeviceToken();
      initializedRef.current = false;
    }
  }, [isAuthenticated]);

  return <>{children}</>;
}

export default PushNotificationProvider;
