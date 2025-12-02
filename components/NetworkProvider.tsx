import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from 'react';
import NetInfo, { NetInfoState, NetInfoSubscription } from '@react-native-community/netinfo';

/**
 * Network status context type
 */
interface NetworkContextType {
  /** Is device connected to internet */
  isConnected: boolean;
  /** Is internet actually reachable (not just connected to WiFi) */
  isInternetReachable: boolean;
  /** Is network status being checked */
  isLoading: boolean;
  /** Connection type (wifi, cellular, etc.) */
  connectionType: string | null;
  /** Force refresh network status */
  refreshNetworkStatus: () => Promise<void>;
}

const NetworkContext = createContext<NetworkContextType | undefined>(undefined);

interface NetworkProviderProps {
  children: ReactNode;
}

/**
 * 🌐 Network Provider
 *
 * Provides global network status to the entire app.
 * Features:
 * - Real-time network monitoring via NetInfo
 * - Connection type detection (wifi, cellular, etc.)
 * - Internet reachability check (not just connected)
 * - Manual refresh capability
 * - Graceful offline handling
 *
 * Usage:
 * ```tsx
 * // Wrap app with provider
 * <NetworkProvider>
 *   <App />
 * </NetworkProvider>
 *
 * // Use in components
 * const { isConnected, isInternetReachable } = useNetwork();
 * ```
 */
export function NetworkProvider({ children }: NetworkProviderProps) {
  const [isConnected, setIsConnected] = useState(true);
  const [isInternetReachable, setIsInternetReachable] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [connectionType, setConnectionType] = useState<string | null>(null);

  /**
   * Handle network state change
   */
  const handleNetworkChange = useCallback((state: NetInfoState) => {
    setIsConnected(state.isConnected ?? false);
    setIsInternetReachable(state.isInternetReachable ?? false);
    setConnectionType(state.type);
    setIsLoading(false);
  }, []);

  /**
   * Manually refresh network status
   */
  const refreshNetworkStatus = useCallback(async () => {
    setIsLoading(true);
    try {
      const state = await NetInfo.fetch();
      handleNetworkChange(state);
    } catch (error) {
      console.error('Failed to fetch network status:', error);
      setIsLoading(false);
    }
  }, [handleNetworkChange]);

  useEffect(() => {
    // Initial fetch
    refreshNetworkStatus();

    // Subscribe to network changes
    const unsubscribe: NetInfoSubscription = NetInfo.addEventListener(handleNetworkChange);

    return () => {
      unsubscribe();
    };
  }, [handleNetworkChange, refreshNetworkStatus]);

  const value: NetworkContextType = {
    isConnected,
    isInternetReachable,
    isLoading,
    connectionType,
    refreshNetworkStatus,
  };

  return <NetworkContext.Provider value={value}>{children}</NetworkContext.Provider>;
}

/**
 * Hook to access network status
 * @returns Network context with connection status
 * @throws Error if used outside NetworkProvider
 */
export function useNetwork(): NetworkContextType {
  const context = useContext(NetworkContext);
  if (!context) {
    throw new Error('useNetwork must be used within a NetworkProvider');
  }
  return context;
}

/**
 * Hook to check if app is offline
 * @returns true if offline, false if online
 */
export function useIsOffline(): boolean {
  const { isConnected, isInternetReachable } = useNetwork();
  return !isConnected || !isInternetReachable;
}

/**
 * Hook to get formatted connection type string
 * @returns Human-readable connection type
 */
export function useConnectionType(): string {
  const { connectionType, isConnected } = useNetwork();

  if (!isConnected) {
    return 'Offline';
  }

  switch (connectionType) {
    case 'wifi':
      return 'Wi-Fi';
    case 'cellular':
      return 'Cellular';
    case 'ethernet':
      return 'Ethernet';
    case 'bluetooth':
      return 'Bluetooth';
    default:
      return 'Unknown';
  }
}

export default NetworkProvider;
