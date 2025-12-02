/**
 * 📲 Push Notification Service
 *
 * Handles expo-notifications setup:
 * - Request notification permissions
 * - Register for push notifications (get Expo Push Token)
 * - Handle notification received (foreground)
 * - Handle notification response (tap)
 * - Store device token in AsyncStorage
 * - Register device token with backend (when API is ready)
 *
 * @module services/pushNotificationService
 */

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, Alert } from 'react-native';
// Note: api will be used when backend device registration endpoint is ready
// import { api } from './api';

// ==================== TYPES ====================

export interface PushNotificationToken {
  token: string;
  type: 'expo' | 'fcm' | 'apns';
  platform: 'ios' | 'android' | 'web';
}

export interface DeviceRegistration {
  pushToken: string;
  tokenType: 'expo' | 'fcm' | 'apns';
  platform: 'ios' | 'android';
  deviceId?: string;
  deviceModel?: string;
  osVersion?: string;
}

export type NotificationPermissionStatus = 'granted' | 'denied' | 'undetermined';

export interface PushNotificationState {
  token: string | null;
  permissionStatus: NotificationPermissionStatus;
  isRegistered: boolean;
}

// ==================== CONSTANTS ====================

const STORAGE_KEYS = {
  PUSH_TOKEN: '@lexia/push_token',
  PERMISSION_STATUS: '@lexia/notification_permission',
  DEVICE_REGISTERED: '@lexia/device_registered',
} as const;

// Notification handler configuration (foreground behavior)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
    priority: Notifications.AndroidNotificationPriority.HIGH,
  }),
});

// ==================== SERVICE ====================

export const pushNotificationService = {
  /**
   * Initialize push notifications
   * - Request permissions
   * - Get push token
   * - Store in AsyncStorage
   * @returns PushNotificationState
   */
  initialize: async (): Promise<PushNotificationState> => {
    // Check if running on physical device (required for push)
    if (!Device.isDevice) {
      // eslint-disable-next-line no-console
      console.log('⚠️ Push notifications require a physical device');
      return {
        token: null,
        permissionStatus: 'denied',
        isRegistered: false,
      };
    }

    // Request permissions
    const permissionStatus = await pushNotificationService.requestPermissions();

    if (permissionStatus !== 'granted') {
      return {
        token: null,
        permissionStatus,
        isRegistered: false,
      };
    }

    // Get push token
    const token = await pushNotificationService.getPushToken();

    if (token) {
      // Store token
      await AsyncStorage.setItem(STORAGE_KEYS.PUSH_TOKEN, token);
      await AsyncStorage.setItem(STORAGE_KEYS.PERMISSION_STATUS, permissionStatus);
    }

    return {
      token,
      permissionStatus,
      isRegistered: false, // Will be true after backend registration
    };
  },

  /**
   * Request notification permissions
   * @returns Permission status
   */
  requestPermissions: async (): Promise<NotificationPermissionStatus> => {
    try {
      // Check existing permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();

      let finalStatus = existingStatus;

      // If not determined, request permissions
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      // Store permission status
      await AsyncStorage.setItem(STORAGE_KEYS.PERMISSION_STATUS, finalStatus);

      return finalStatus as NotificationPermissionStatus;
    } catch (error) {
      console.error('Failed to request notification permissions:', error);
      return 'denied';
    }
  },

  /**
   * Get Expo Push Token
   * @returns Push token string or null
   */
  getPushToken: async (): Promise<string | null> => {
    try {
      // Configure Android channel
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#6200ee',
          sound: 'default',
          enableVibrate: true,
          enableLights: true,
        });

        // Create additional channels for different notification types
        await pushNotificationService.createNotificationChannels();
      }

      // Get project ID for Expo Push Token
      const projectId = Constants.expoConfig?.extra?.eas?.projectId;

      // Get Expo Push Token
      const tokenData = await Notifications.getExpoPushTokenAsync({
        projectId,
      });

      // eslint-disable-next-line no-console
      console.log('📲 Push token:', tokenData.data);
      return tokenData.data;
    } catch (error) {
      console.error('Failed to get push token:', error);
      return null;
    }
  },

  /**
   * Create Android notification channels for different notification types
   */
  createNotificationChannels: async (): Promise<void> => {
    if (Platform.OS !== 'android') {
      return;
    }

    const channels = [
      {
        id: 'learning',
        name: 'Learning Updates',
        description: 'Course and lesson notifications',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
      },
      {
        id: 'achievements',
        name: 'Achievements',
        description: 'Achievement and milestone notifications',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
      },
      {
        id: 'reminders',
        name: 'Study Reminders',
        description: 'Daily study reminders',
        importance: Notifications.AndroidImportance.DEFAULT,
        sound: 'default',
      },
      {
        id: 'system',
        name: 'System',
        description: 'System announcements and updates',
        importance: Notifications.AndroidImportance.LOW,
        sound: null,
      },
    ];

    for (const channel of channels) {
      await Notifications.setNotificationChannelAsync(channel.id, {
        name: channel.name,
        description: channel.description,
        importance: channel.importance,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#6200ee',
        sound: channel.sound,
        enableVibrate: true,
        enableLights: true,
      });
    }
  },

  /**
   * Register device token with backend
   * @param token - Expo push token
   * @returns Success status
   *
   * NOTE: Backend API endpoint may not be ready yet.
   * This will be activated when backend supports device registration.
   */
  registerDeviceToken: async (token: string): Promise<boolean> => {
    try {
      const registration: DeviceRegistration = {
        pushToken: token,
        tokenType: 'expo',
        platform: Platform.OS as 'ios' | 'android',
        deviceModel: Device.modelName || undefined,
        osVersion: Device.osVersion || undefined,
      };

      // TODO: Uncomment when backend API is ready
      // await api.post('/notifications/devices', registration);

      // eslint-disable-next-line no-console
      console.log('📲 Device registration payload (backend not ready):', registration);

      // For now, just store locally that we attempted registration
      await AsyncStorage.setItem(STORAGE_KEYS.DEVICE_REGISTERED, 'pending');

      return true;
    } catch (error) {
      console.error('Failed to register device token:', error);
      return false;
    }
  },

  /**
   * Unregister device token from backend (on logout)
   * @returns Success status
   */
  unregisterDeviceToken: async (): Promise<boolean> => {
    try {
      const token = await AsyncStorage.getItem(STORAGE_KEYS.PUSH_TOKEN);

      if (token) {
        // TODO: Uncomment when backend API is ready
        // await api.delete('/notifications/devices', { data: { pushToken: token } });

        // eslint-disable-next-line no-console
        console.log('📲 Device unregistration (backend not ready)');
      }

      // Clear local storage
      await AsyncStorage.multiRemove([STORAGE_KEYS.PUSH_TOKEN, STORAGE_KEYS.DEVICE_REGISTERED]);

      return true;
    } catch (error) {
      console.error('Failed to unregister device token:', error);
      return false;
    }
  },

  /**
   * Get stored push token
   * @returns Token or null
   */
  getStoredToken: async (): Promise<string | null> => {
    return AsyncStorage.getItem(STORAGE_KEYS.PUSH_TOKEN);
  },

  /**
   * Get stored permission status
   * @returns Permission status or null
   */
  getStoredPermissionStatus: async (): Promise<NotificationPermissionStatus | null> => {
    const status = await AsyncStorage.getItem(STORAGE_KEYS.PERMISSION_STATUS);
    return status as NotificationPermissionStatus | null;
  },

  /**
   * Check if device is registered
   * @returns Boolean
   */
  isDeviceRegistered: async (): Promise<boolean> => {
    const registered = await AsyncStorage.getItem(STORAGE_KEYS.DEVICE_REGISTERED);
    return registered === 'true';
  },

  /**
   * Schedule local notification (for testing or reminders)
   * @param title - Notification title
   * @param body - Notification body
   * @param trigger - When to show (seconds from now, or specific date)
   * @param data - Additional data payload
   * @returns Notification identifier
   */
  scheduleLocalNotification: async (
    title: string,
    body: string,
    trigger: number | Date,
    data?: Record<string, unknown>
  ): Promise<string> => {
    const notificationContent: Notifications.NotificationContentInput = {
      title,
      body,
      data: data || {},
      sound: 'default',
      priority: Notifications.AndroidNotificationPriority.HIGH,
    };

    const notificationTrigger: Notifications.NotificationTriggerInput =
      typeof trigger === 'number'
        ? { seconds: trigger, channelId: 'reminders' }
        : { date: trigger, channelId: 'reminders' };

    const identifier = await Notifications.scheduleNotificationAsync({
      content: notificationContent,
      trigger: notificationTrigger,
    });

    // eslint-disable-next-line no-console
    console.log('📅 Scheduled notification:', identifier);
    return identifier;
  },

  /**
   * Cancel scheduled notification
   * @param identifier - Notification identifier
   */
  cancelScheduledNotification: async (identifier: string): Promise<void> => {
    await Notifications.cancelScheduledNotificationAsync(identifier);
    // eslint-disable-next-line no-console
    console.log('❌ Cancelled notification:', identifier);
  },

  /**
   * Cancel all scheduled notifications
   */
  cancelAllScheduledNotifications: async (): Promise<void> => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    // eslint-disable-next-line no-console
    console.log('❌ Cancelled all scheduled notifications');
  },

  /**
   * Get all scheduled notifications
   * @returns Array of scheduled notifications
   */
  getScheduledNotifications: async (): Promise<Notifications.NotificationRequest[]> => {
    return Notifications.getAllScheduledNotificationsAsync();
  },

  /**
   * Set badge count (iOS)
   * @param count - Badge number
   */
  setBadgeCount: async (count: number): Promise<void> => {
    await Notifications.setBadgeCountAsync(count);
  },

  /**
   * Get badge count (iOS)
   * @returns Badge number
   */
  getBadgeCount: async (): Promise<number> => {
    return Notifications.getBadgeCountAsync();
  },

  /**
   * Dismiss all notifications from notification center
   */
  dismissAllNotifications: async (): Promise<void> => {
    await Notifications.dismissAllNotificationsAsync();
  },

  /**
   * Show permission denied alert with settings redirect
   */
  showPermissionDeniedAlert: (): void => {
    Alert.alert(
      'Notifications Disabled',
      'To receive study reminders and updates, please enable notifications in your device settings.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Open Settings',
          onPress: () => {
            // Note: This will open app settings on iOS, general settings on Android
            // For more precise control, use expo-linking
            if (Platform.OS === 'ios') {
              // Linking.openURL('app-settings:');
            }
          },
        },
      ]
    );
  },
};

// ==================== NOTIFICATION LISTENERS ====================

/**
 * Type for notification received listener
 */
export type NotificationReceivedListener = (notification: Notifications.Notification) => void;

/**
 * Type for notification response listener (tap handler)
 */
export type NotificationResponseListener = (response: Notifications.NotificationResponse) => void;

/**
 * Add listener for notifications received while app is foregrounded
 * @param listener - Callback function
 * @returns Subscription to remove listener
 */
export const addNotificationReceivedListener = (
  listener: NotificationReceivedListener
): Notifications.Subscription => {
  return Notifications.addNotificationReceivedListener(listener);
};

/**
 * Add listener for notification taps (responses)
 * @param listener - Callback function
 * @returns Subscription to remove listener
 */
export const addNotificationResponseReceivedListener = (
  listener: NotificationResponseListener
): Notifications.Subscription => {
  return Notifications.addNotificationResponseReceivedListener(listener);
};

/**
 * Get last notification response (for cold start from notification)
 * @returns Last notification response or null
 */
export const getLastNotificationResponse =
  async (): Promise<Notifications.NotificationResponse | null> => {
    return Notifications.getLastNotificationResponseAsync();
  };

export default pushNotificationService;
