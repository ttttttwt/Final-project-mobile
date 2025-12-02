/**
 * 📲 usePushNotifications Hook
 *
 * Custom hook for managing push notifications in React components
 * - Initialize push notifications on mount
 * - Handle notification permissions
 * - Listen for incoming notifications
 * - Handle notification taps (deep linking)
 *
 * @hook
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Notifications from 'expo-notifications';

import {
  pushNotificationService,
  addNotificationReceivedListener,
  addNotificationResponseReceivedListener,
  getLastNotificationResponse,
  NotificationPermissionStatus,
  PushNotificationState,
} from '@/services/pushNotificationService';
import { useNotificationStore } from '@/store/notificationStore';
import { RootStackParamList } from '@/types/navigation';

// ==================== TYPES ====================

interface UsePushNotificationsReturn {
  /** Push notification state (token, permission, registration status) */
  state: PushNotificationState;
  /** Whether push notifications are initializing */
  isInitializing: boolean;
  /** Initialize push notifications (request permissions + get token) */
  initialize: () => Promise<void>;
  /** Request notification permissions */
  requestPermissions: () => Promise<NotificationPermissionStatus>;
  /** Schedule a local notification */
  scheduleNotification: (
    title: string,
    body: string,
    triggerSeconds: number,
    data?: Record<string, unknown>
  ) => Promise<string>;
  /** Cancel a scheduled notification */
  cancelNotification: (identifier: string) => Promise<void>;
  /** Cancel all scheduled notifications */
  cancelAllNotifications: () => Promise<void>;
}

// ==================== HOOK ====================

export function usePushNotifications(): UsePushNotificationsReturn {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { addNotification } = useNotificationStore();

  // State
  const [state, setState] = useState<PushNotificationState>({
    token: null,
    permissionStatus: 'undetermined',
    isRegistered: false,
  });
  const [isInitializing, setIsInitializing] = useState(false);

  // Refs for subscription cleanup
  const notificationReceivedRef = useRef<Notifications.Subscription | null>(null);
  const notificationResponseRef = useRef<Notifications.Subscription | null>(null);

  /**
   * Handle notification received while app is foregrounded
   */
  const handleNotificationReceived = useCallback(
    (notification: Notifications.Notification) => {
      // eslint-disable-next-line no-console
      console.log('📬 Notification received (foreground):', notification);

      // Extract data from notification
      const { title, body, data } = notification.request.content;

      // If it's a LEXIA notification with proper structure, add to store
      if (data && typeof data === 'object') {
        // Convert to our Notification format if needed
        // This depends on how backend sends push notifications
        const notificationData = data as Record<string, unknown>;

        // For now, just log - backend will send properly formatted notifications
        // eslint-disable-next-line no-console
        console.log('📬 Notification data:', { title, body, data: notificationData });
      }
    },
    [addNotification]
  );

  /**
   * Handle notification tap (response)
   * Navigate to appropriate screen based on notification data
   */
  const handleNotificationResponse = useCallback(
    (response: Notifications.NotificationResponse) => {
      // eslint-disable-next-line no-console
      console.log('👆 Notification tapped:', response);

      const data = response.notification.request.content.data as Record<string, unknown>;

      if (!data) {
        return;
      }

      // Navigate based on notification type
      const notificationType = data.type as string;

      switch (notificationType) {
        case 'COURSE_PUBLISHED':
        case 'ENROLLMENT_CONFIRMED':
        case 'COURSE_COMPLETED':
          if (data.courseId) {
            navigation.navigate('CourseDetail', {
              courseId: Number(data.courseId),
              courseTitle: data.courseTitle as string | undefined,
            });
          }
          break;

        case 'LESSON_ADDED':
        case 'LESSON_COMPLETED':
          if (data.lessonId && data.courseId) {
            navigation.navigate('LessonViewer', {
              lessonId: Number(data.lessonId),
              courseId: Number(data.courseId),
              lessonTitle: data.lessonTitle as string | undefined,
            });
          }
          break;

        case 'STREAK_REMINDER':
        case 'STREAK_LOST':
        case 'STREAK_MILESTONE':
          // Navigate to Progress tab
          navigation.navigate('Main', { screen: 'Progress' } as never);
          break;

        case 'ACHIEVEMENT_UNLOCKED':
        case 'LEVEL_UP':
          // Navigate to Profile tab
          navigation.navigate('Main', { screen: 'Profile' } as never);
          break;

        default:
          // Navigate to Notifications screen for other types
          navigation.navigate('Notifications');
          break;
      }
    },
    [navigation]
  );

  /**
   * Initialize push notifications
   */
  const initialize = useCallback(async () => {
    if (isInitializing) {
      return;
    }

    setIsInitializing(true);

    try {
      // Initialize service (request permissions + get token)
      const result = await pushNotificationService.initialize();
      setState(result);

      // If we got a token, try to register with backend
      if (result.token) {
        const registered = await pushNotificationService.registerDeviceToken(result.token);
        setState((prev) => ({ ...prev, isRegistered: registered }));
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Failed to initialize push notifications:', error);
    } finally {
      setIsInitializing(false);
    }
  }, [isInitializing]);

  /**
   * Request notification permissions only
   */
  const requestPermissions = useCallback(async (): Promise<NotificationPermissionStatus> => {
    const status = await pushNotificationService.requestPermissions();
    setState((prev) => ({ ...prev, permissionStatus: status }));
    return status;
  }, []);

  /**
   * Schedule a local notification
   */
  const scheduleNotification = useCallback(
    async (
      title: string,
      body: string,
      triggerSeconds: number,
      data?: Record<string, unknown>
    ): Promise<string> => {
      return pushNotificationService.scheduleLocalNotification(title, body, triggerSeconds, data);
    },
    []
  );

  /**
   * Cancel a scheduled notification
   */
  const cancelNotification = useCallback(async (identifier: string): Promise<void> => {
    await pushNotificationService.cancelScheduledNotification(identifier);
  }, []);

  /**
   * Cancel all scheduled notifications
   */
  const cancelAllNotifications = useCallback(async (): Promise<void> => {
    await pushNotificationService.cancelAllScheduledNotifications();
  }, []);

  // Setup notification listeners on mount
  useEffect(() => {
    // Add listener for notifications received while app is foregrounded
    notificationReceivedRef.current = addNotificationReceivedListener(handleNotificationReceived);

    // Add listener for notification taps
    notificationResponseRef.current = addNotificationResponseReceivedListener(
      handleNotificationResponse
    );

    // Check if app was opened from a notification (cold start)
    const checkInitialNotification = async () => {
      const response = await getLastNotificationResponse();
      if (response) {
        // eslint-disable-next-line no-console
        console.log('🚀 App opened from notification (cold start)');
        handleNotificationResponse(response);
      }
    };

    checkInitialNotification();

    // Cleanup listeners on unmount
    return () => {
      if (notificationReceivedRef.current) {
        notificationReceivedRef.current.remove();
      }
      if (notificationResponseRef.current) {
        notificationResponseRef.current.remove();
      }
    };
  }, [handleNotificationReceived, handleNotificationResponse]);

  // Load stored state on mount
  useEffect(() => {
    const loadStoredState = async () => {
      const [token, permissionStatus] = await Promise.all([
        pushNotificationService.getStoredToken(),
        pushNotificationService.getStoredPermissionStatus(),
      ]);

      if (token || permissionStatus) {
        setState((prev) => ({
          ...prev,
          token: token || prev.token,
          permissionStatus: permissionStatus || prev.permissionStatus,
        }));
      }
    };

    loadStoredState();
  }, []);

  return {
    state,
    isInitializing,
    initialize,
    requestPermissions,
    scheduleNotification,
    cancelNotification,
    cancelAllNotifications,
  };
}

export default usePushNotifications;
