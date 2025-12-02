/**
 * 📲 Push Notification Service Tests
 *
 * Tests for push notification functionality:
 * - Permission handling
 * - Token management
 * - Device registration
 * - Local notification scheduling
 *
 * @test
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';

// Mock expo-notifications
const mockGetPermissionsAsync = jest.fn();
const mockRequestPermissionsAsync = jest.fn();
const mockGetExpoPushTokenAsync = jest.fn();
const mockSetNotificationChannelAsync = jest.fn();
const mockScheduleNotificationAsync = jest.fn();
const mockCancelScheduledNotificationAsync = jest.fn();
const mockCancelAllScheduledNotificationsAsync = jest.fn();
const mockGetAllScheduledNotificationsAsync = jest.fn();
const mockSetBadgeCountAsync = jest.fn();
const mockGetBadgeCountAsync = jest.fn();
const mockDismissAllNotificationsAsync = jest.fn();

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: () => mockGetPermissionsAsync(),
  requestPermissionsAsync: () => mockRequestPermissionsAsync(),
  getExpoPushTokenAsync: () => mockGetExpoPushTokenAsync(),
  setNotificationChannelAsync: () => mockSetNotificationChannelAsync(),
  setNotificationHandler: jest.fn(),
  scheduleNotificationAsync: () => mockScheduleNotificationAsync(),
  cancelScheduledNotificationAsync: () => mockCancelScheduledNotificationAsync(),
  cancelAllScheduledNotificationsAsync: () => mockCancelAllScheduledNotificationsAsync(),
  getAllScheduledNotificationsAsync: () => mockGetAllScheduledNotificationsAsync(),
  setBadgeCountAsync: () => mockSetBadgeCountAsync(),
  getBadgeCountAsync: () => mockGetBadgeCountAsync(),
  dismissAllNotificationsAsync: () => mockDismissAllNotificationsAsync(),
  AndroidNotificationPriority: {
    HIGH: 'high',
    MAX: 'max',
    DEFAULT: 'default',
    LOW: 'low',
    MIN: 'min',
  },
  AndroidImportance: {
    MAX: 5,
    HIGH: 4,
    DEFAULT: 3,
    LOW: 2,
    MIN: 1,
  },
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  getLastNotificationResponseAsync: jest.fn(() => Promise.resolve(null)),
}));

// Mock expo-device
jest.mock('expo-device', () => ({
  isDevice: true,
  modelName: 'Test Device',
  osVersion: '14.0',
}));

// Mock expo-constants
jest.mock('expo-constants', () => ({
  expoConfig: {
    extra: {
      eas: {
        projectId: 'test-project-id',
      },
    },
  },
}));

// Import after mocks
import { pushNotificationService } from '@/services/pushNotificationService';

describe('pushNotificationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    AsyncStorage.clear();
  });

  describe('requestPermissions', () => {
    it('should return granted when permissions are already granted', async () => {
      mockGetPermissionsAsync.mockResolvedValue({ status: 'granted' });

      const result = await pushNotificationService.requestPermissions();

      expect(result).toBe('granted');
      expect(mockGetPermissionsAsync).toHaveBeenCalled();
      expect(mockRequestPermissionsAsync).not.toHaveBeenCalled();
    });

    it('should request permissions when not granted', async () => {
      mockGetPermissionsAsync.mockResolvedValue({ status: 'undetermined' });
      mockRequestPermissionsAsync.mockResolvedValue({ status: 'granted' });

      const result = await pushNotificationService.requestPermissions();

      expect(result).toBe('granted');
      expect(mockRequestPermissionsAsync).toHaveBeenCalled();
    });

    it('should return denied when user denies permissions', async () => {
      mockGetPermissionsAsync.mockResolvedValue({ status: 'undetermined' });
      mockRequestPermissionsAsync.mockResolvedValue({ status: 'denied' });

      const result = await pushNotificationService.requestPermissions();

      expect(result).toBe('denied');
    });

    it('should store permission status in AsyncStorage', async () => {
      mockGetPermissionsAsync.mockResolvedValue({ status: 'granted' });

      await pushNotificationService.requestPermissions();

      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        '@lexia/notification_permission',
        'granted'
      );
    });

    it('should handle errors gracefully', async () => {
      mockGetPermissionsAsync.mockRejectedValue(new Error('Permission error'));

      const result = await pushNotificationService.requestPermissions();

      expect(result).toBe('denied');
    });
  });

  describe('getPushToken', () => {
    it('should return push token successfully', async () => {
      const mockToken = 'ExponentPushToken[test123]';
      mockGetExpoPushTokenAsync.mockResolvedValue({ data: mockToken });

      const result = await pushNotificationService.getPushToken();

      expect(result).toBe(mockToken);
      expect(mockGetExpoPushTokenAsync).toHaveBeenCalled();
    });

    it('should handle token fetch errors', async () => {
      mockGetExpoPushTokenAsync.mockRejectedValue(new Error('Token error'));

      const result = await pushNotificationService.getPushToken();

      expect(result).toBeNull();
    });
  });

  describe('initialize', () => {
    it('should initialize successfully with granted permissions', async () => {
      const mockToken = 'ExponentPushToken[test123]';
      mockGetPermissionsAsync.mockResolvedValue({ status: 'granted' });
      mockGetExpoPushTokenAsync.mockResolvedValue({ data: mockToken });
      mockSetNotificationChannelAsync.mockResolvedValue(undefined);

      const result = await pushNotificationService.initialize();

      expect(result.token).toBe(mockToken);
      expect(result.permissionStatus).toBe('granted');
      expect(AsyncStorage.setItem).toHaveBeenCalledWith('@lexia/push_token', mockToken);
    });

    it('should return early on non-physical device', async () => {
      // Temporarily mock Device.isDevice as false
      const originalIsDevice = Device.isDevice;
      (Device as { isDevice: boolean }).isDevice = false;

      const result = await pushNotificationService.initialize();

      expect(result.token).toBeNull();
      expect(result.permissionStatus).toBe('denied');

      // Restore
      (Device as { isDevice: boolean }).isDevice = originalIsDevice;
    });

    it('should handle denied permissions', async () => {
      mockGetPermissionsAsync.mockResolvedValue({ status: 'denied' });

      const result = await pushNotificationService.initialize();

      expect(result.token).toBeNull();
      expect(result.permissionStatus).toBe('denied');
      expect(result.isRegistered).toBe(false);
    });
  });

  describe('scheduleLocalNotification', () => {
    it('should schedule notification with seconds trigger', async () => {
      const mockId = 'notification-123';
      mockScheduleNotificationAsync.mockResolvedValue(mockId);

      const result = await pushNotificationService.scheduleLocalNotification(
        'Test Title',
        'Test Body',
        60,
        { customData: 'value' }
      );

      expect(result).toBe(mockId);
      expect(mockScheduleNotificationAsync).toHaveBeenCalled();
    });

    it('should schedule notification with date trigger', async () => {
      const mockId = 'notification-456';
      mockScheduleNotificationAsync.mockResolvedValue(mockId);
      const futureDate = new Date(Date.now() + 3600000);

      const result = await pushNotificationService.scheduleLocalNotification(
        'Test Title',
        'Test Body',
        futureDate,
        {}
      );

      expect(result).toBe(mockId);
    });
  });

  describe('cancelScheduledNotification', () => {
    it('should cancel notification by identifier', async () => {
      mockCancelScheduledNotificationAsync.mockResolvedValue(undefined);

      await pushNotificationService.cancelScheduledNotification('notification-123');

      expect(mockCancelScheduledNotificationAsync).toHaveBeenCalled();
    });
  });

  describe('cancelAllScheduledNotifications', () => {
    it('should cancel all notifications', async () => {
      mockCancelAllScheduledNotificationsAsync.mockResolvedValue(undefined);

      await pushNotificationService.cancelAllScheduledNotifications();

      expect(mockCancelAllScheduledNotificationsAsync).toHaveBeenCalled();
    });
  });

  describe('getScheduledNotifications', () => {
    it('should return all scheduled notifications', async () => {
      const mockNotifications = [
        { identifier: '1', content: { title: 'Test 1' } },
        { identifier: '2', content: { title: 'Test 2' } },
      ];
      mockGetAllScheduledNotificationsAsync.mockResolvedValue(mockNotifications);

      const result = await pushNotificationService.getScheduledNotifications();

      expect(result).toEqual(mockNotifications);
    });
  });

  describe('badge management', () => {
    it('should set badge count', async () => {
      mockSetBadgeCountAsync.mockResolvedValue(undefined);

      await pushNotificationService.setBadgeCount(5);

      expect(mockSetBadgeCountAsync).toHaveBeenCalled();
    });

    it('should get badge count', async () => {
      mockGetBadgeCountAsync.mockResolvedValue(3);

      const result = await pushNotificationService.getBadgeCount();

      expect(result).toBe(3);
    });
  });

  describe('dismissAllNotifications', () => {
    it('should dismiss all notifications', async () => {
      mockDismissAllNotificationsAsync.mockResolvedValue(undefined);

      await pushNotificationService.dismissAllNotifications();

      expect(mockDismissAllNotificationsAsync).toHaveBeenCalled();
    });
  });

  describe('token storage', () => {
    it('should get stored token', async () => {
      const mockToken = 'stored-token';
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(mockToken);

      const result = await pushNotificationService.getStoredToken();

      expect(result).toBe(mockToken);
      expect(AsyncStorage.getItem).toHaveBeenCalledWith('@lexia/push_token');
    });

    it('should get stored permission status', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue('granted');

      const result = await pushNotificationService.getStoredPermissionStatus();

      expect(result).toBe('granted');
      expect(AsyncStorage.getItem).toHaveBeenCalledWith('@lexia/notification_permission');
    });
  });

  describe('registerDeviceToken', () => {
    it('should prepare device registration payload', async () => {
      const token = 'ExponentPushToken[test]';

      const result = await pushNotificationService.registerDeviceToken(token);

      // Currently returns true as backend is not ready
      expect(result).toBe(true);
      expect(AsyncStorage.setItem).toHaveBeenCalledWith('@lexia/device_registered', 'pending');
    });
  });

  describe('unregisterDeviceToken', () => {
    it('should clear token from storage', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue('stored-token');

      const result = await pushNotificationService.unregisterDeviceToken();

      expect(result).toBe(true);
      expect(AsyncStorage.multiRemove).toHaveBeenCalledWith([
        '@lexia/push_token',
        '@lexia/device_registered',
      ]);
    });
  });
});
