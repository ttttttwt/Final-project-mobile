/**
 * React Query Provider with Offline Persistence
 *
 * This provider wraps the app with React Query's context and
 * enables offline data persistence using AsyncStorage.
 *
 * Features:
 * - Persistent cache across app restarts
 * - Offline-first data access
 * - Automatic cache rehydration on startup
 * - Network-aware query behavior
 *
 * @module components/QueryProvider
 */

import React, { useEffect, useState, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { QueryClientProvider, onlineManager, focusManager } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import NetInfo from '@react-native-community/netinfo';
import { queryClient, persistOptions, clearQueryCache } from '../lib/queryClient';
import { useAuthStore } from '../store/authStore';

interface QueryProviderProps {
  children: React.ReactNode;
}

/**
 * QueryProvider Component
 *
 * Provides React Query context to the entire application with:
 * - AsyncStorage persistence for offline support
 * - Network state synchronization
 * - App state (focus) management
 * - Automatic cache cleanup on logout
 */
export function QueryProvider({ children }: QueryProviderProps): React.ReactElement {
  const [_isRestored, setIsRestored] = useState(false);
  const { isAuthenticated } = useAuthStore();

  /**
   * Setup network state listener
   * Updates React Query's online manager when connectivity changes
   */
  useEffect(() => {
    // Set initial online state
    NetInfo.fetch().then((state) => {
      onlineManager.setOnline(state.isConnected ?? true);
    });

    // Subscribe to network state changes
    const unsubscribe = NetInfo.addEventListener((state) => {
      onlineManager.setOnline(state.isConnected ?? true);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  /**
   * Setup app state listener for focus management
   * This helps React Query know when to refetch on app resume
   */
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        // App came to foreground
        focusManager.setFocused(true);
      } else {
        // App went to background
        focusManager.setFocused(false);
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, []);

  /**
   * Clear query cache when user logs out
   */
  useEffect(() => {
    if (!isAuthenticated) {
      // User logged out - clear the cache
      clearQueryCache().catch(console.error);
    }
  }, [isAuthenticated]);

  /**
   * Handle cache restoration completion
   */
  const handleOnSuccess = useCallback(() => {
    setIsRestored(true);
  }, []);

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={persistOptions}
      onSuccess={handleOnSuccess}
    >
      {children}
    </PersistQueryClientProvider>
  );
}

/**
 * Simple QueryProvider without persistence
 * Use this for testing or when persistence is not needed
 */
export function SimpleQueryProvider({ children }: QueryProviderProps): React.ReactElement {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

export default QueryProvider;
