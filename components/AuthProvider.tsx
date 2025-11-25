import React, { useEffect, useRef } from 'react';
import { AppState, AppStateStatus, View, ActivityIndicator, StyleSheet } from 'react-native';
import { useAuthStore } from '@/store/authStore';
import { getAccessToken } from '@/services/api';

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
 */
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const { loadUser, isLoading } = useAuthStore();
  const appState = useRef(AppState.currentState);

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
   */
  const handleAppStateChange = async (nextAppState: AppStateStatus) => {
    // App coming to foreground
    if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
      console.log('📱 App resumed, checking token validity...');

      const token = await getAccessToken();
      if (token) {
        // Token exists, validate by making API call
        // If expired, axios interceptor will refresh automatically
        try {
          await loadUser();
          console.log('✅ Session still valid');
        } catch (error) {
          console.log('❌ Session expired, user needs to login again');
        }
      }
    }

    appState.current = nextAppState;
  };

  // Show splash screen during session initialization
  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  return <>{children}</>;
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    flex: 1,
    justifyContent: 'center',
  },
});
