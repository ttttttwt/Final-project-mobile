import React, { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useAuthStore } from '@/store/authStore';
import { useNotificationStore } from '@/store/notificationStore';
import { getAccessToken } from '@/services/api';
import { websocketService } from '@/services/websocketService';
import { Notification } from '@/types';
import { SplashScreen } from './SplashScreen';

interface AuthProviderProps {
  children: React.ReactNode;
}

/**
 * 🔐 AuthProvider Component
 * - Handles session initialization on app launch
 * - Auto-login if valid token exists in AsyncStorage
 * - Validates token by fetching user profile
 * - Shows splash screen during token validation
 * - Listens to AppState changes to refresh token when app resumes
 * - Manages WebSocket connection for real-time notifications
 */
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const { loadUser, isLoading, isAuthenticated } = useAuthStore();
  const { addNotification, fetchUnreadCount, reset: resetNotifications } = useNotificationStore();
  const appState = useRef(AppState.currentState);
  const wsConnected = useRef(false);

  // 🚀 Initialize session on mount
  useEffect(() => {
    initializeSession();
  }, []);

  // 📱 Handle app state changes (background <-> foreground)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, []);

  // 🔌 Manage WebSocket connection based on auth state
  useEffect(() => {
    if (isAuthenticated && !wsConnected.current) {
      connectWebSocket();
    } else if (!isAuthenticated && wsConnected.current) {
      disconnectWebSocket();
    }

    return () => {
      // Cleanup on unmount
      if (wsConnected.current) {
        disconnectWebSocket();
      }
    };
  }, [isAuthenticated]);

  /**
   * Connect to WebSocket for real-time notifications
   */
  const connectWebSocket = async () => {
    try {
      await websocketService.connect(
        // On notification received
        (notification: Notification) => {
          addNotification(notification);
        },
        // On connection status change
        (connected: boolean) => {
          wsConnected.current = connected;
        }
      );
      wsConnected.current = true;

      // Fetch initial unread count
      await fetchUnreadCount();
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Failed to connect WebSocket:', error);
    }
  };

  /**
   * Disconnect WebSocket and reset notification state
   */
  const disconnectWebSocket = () => {
    websocketService.disconnect();
    wsConnected.current = false;
    resetNotifications();
  };

  /**
   * Initialize session on app launch
   * - Check if token exists in AsyncStorage
   * - If yes, validate by fetching user profile
   * - If no, set unauthenticated state
   */
  const initializeSession = async () => {
    try {
      await loadUser();
    } catch (error) {
      console.error('Session initialization failed:', error);
    }
  };

  /**
   * Handle app state changes
   * - When app resumes from background, check token validity
   * - Refresh token if needed (handled by axios interceptor)
   * - Reconnect WebSocket if disconnected
   */
  const handleAppStateChange = async (nextAppState: AppStateStatus) => {
    // App coming to foreground
    if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
      // eslint-disable-next-line no-console
      console.log('📱 App resumed, checking token validity...');

      const token = await getAccessToken();
      if (token) {
        // Token exists, validate by making API call
        // If expired, axios interceptor will refresh automatically
        try {
          await loadUser();
          // eslint-disable-next-line no-console
          console.log('✅ Session still valid');

          // Reconnect WebSocket if not connected
          if (!wsConnected.current && isAuthenticated) {
            await websocketService.reconnect();
          }

          // Refresh unread count
          await fetchUnreadCount();
        } catch (error) {
          // eslint-disable-next-line no-console
          console.log('❌ Session expired, user needs to login again');
        }
      }
    }

    appState.current = nextAppState;
  };

  // Show splash screen during session initialization
  if (isLoading) {
    return <SplashScreen />;
  }

  return <>{children}</>;
};
