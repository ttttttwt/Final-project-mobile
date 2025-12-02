/**
 * 🧪 Network Provider Tests
 * Tests for NetworkProvider context and hooks
 */

import React from 'react';
import { render, act, waitFor, fireEvent } from '@testing-library/react-native';
import { Text, View, Button } from 'react-native';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import {
  NetworkProvider,
  useNetwork,
  useIsOffline,
  useConnectionType,
} from '../../components/NetworkProvider';

// Mock NetInfo
jest.mock('@react-native-community/netinfo', () => ({
  fetch: jest.fn(),
  addEventListener: jest.fn(),
}));

const mockNetInfoFetch = NetInfo.fetch as jest.MockedFunction<typeof NetInfo.fetch>;
const mockNetInfoAddEventListener = NetInfo.addEventListener as jest.MockedFunction<
  typeof NetInfo.addEventListener
>;

// Create default mock state
const createMockNetInfoState = (isConnected: boolean | null, type: string = 'wifi'): NetInfoState =>
  ({
    type,
    isConnected,
    isInternetReachable: isConnected,
    details: null,
  }) as unknown as NetInfoState;

// Test component that uses useNetwork hook
function TestNetworkConsumer() {
  const { isConnected, connectionType, isInternetReachable, refreshNetworkStatus } = useNetwork();

  return (
    <View>
      <Text testID="connected">{isConnected ? 'connected' : 'disconnected'}</Text>
      <Text testID="connection-type">{connectionType}</Text>
      <Text testID="internet-reachable">{isInternetReachable ? 'reachable' : 'not-reachable'}</Text>
      <Button testID="refresh-btn" title="Refresh" onPress={refreshNetworkStatus} />
    </View>
  );
}

// Test component that uses useIsOffline hook
function TestOfflineConsumer() {
  const isOffline = useIsOffline();

  return (
    <View>
      <Text testID="offline-status">{isOffline ? 'offline' : 'online'}</Text>
    </View>
  );
}

// Test component that uses useConnectionType hook
function TestConnectionTypeConsumer() {
  const connectionType = useConnectionType();

  return (
    <View>
      <Text testID="type">{connectionType}</Text>
    </View>
  );
}

describe('NetworkProvider', () => {
  let unsubscribeMock: jest.Mock;
  let eventCallback: ((state: NetInfoState) => void) | null = null;

  beforeEach(() => {
    jest.clearAllMocks();
    unsubscribeMock = jest.fn();
    eventCallback = null;

    // Setup default mocks
    mockNetInfoFetch.mockResolvedValue(createMockNetInfoState(true, 'wifi'));
    mockNetInfoAddEventListener.mockImplementation((callback) => {
      eventCallback = callback;
      return unsubscribeMock;
    });
  });

  describe('useNetwork hook', () => {
    it('should provide initial connected state', async () => {
      const { getByTestId } = render(
        <NetworkProvider>
          <TestNetworkConsumer />
        </NetworkProvider>
      );

      await waitFor(() => {
        expect(getByTestId('connected').props.children).toBe('connected');
      });
    });

    it('should provide connection type', async () => {
      mockNetInfoFetch.mockResolvedValue(createMockNetInfoState(true, 'wifi'));

      const { getByTestId } = render(
        <NetworkProvider>
          <TestNetworkConsumer />
        </NetworkProvider>
      );

      await waitFor(() => {
        expect(getByTestId('connection-type').props.children).toBe('wifi');
      });
    });

    it('should update state when network changes', async () => {
      const { getByTestId } = render(
        <NetworkProvider>
          <TestNetworkConsumer />
        </NetworkProvider>
      );

      // Wait for initial state
      await waitFor(() => {
        expect(getByTestId('connected').props.children).toBe('connected');
      });

      // Simulate network disconnect
      await act(async () => {
        if (eventCallback) {
          eventCallback(createMockNetInfoState(false, 'none'));
        }
      });

      await waitFor(() => {
        expect(getByTestId('connected').props.children).toBe('disconnected');
      });
    });

    it('should cleanup subscription on unmount', async () => {
      const { unmount } = render(
        <NetworkProvider>
          <TestNetworkConsumer />
        </NetworkProvider>
      );

      unmount();

      expect(unsubscribeMock).toHaveBeenCalled();
    });

    it('should refresh network state when refresh is called', async () => {
      const { getByTestId } = render(
        <NetworkProvider>
          <TestNetworkConsumer />
        </NetworkProvider>
      );

      await waitFor(() => {
        expect(getByTestId('connected').props.children).toBe('connected');
      });

      // Update mock to return different state
      mockNetInfoFetch.mockResolvedValue(createMockNetInfoState(false, 'none'));

      // Trigger refresh using fireEvent
      await act(async () => {
        fireEvent.press(getByTestId('refresh-btn'));
      });

      await waitFor(() => {
        expect(mockNetInfoFetch).toHaveBeenCalledTimes(2); // Initial + refresh
      });
    });
  });

  describe('useIsOffline hook', () => {
    it('should return false when connected', async () => {
      mockNetInfoFetch.mockResolvedValue(createMockNetInfoState(true, 'wifi'));

      const { getByTestId } = render(
        <NetworkProvider>
          <TestOfflineConsumer />
        </NetworkProvider>
      );

      await waitFor(() => {
        expect(getByTestId('offline-status').props.children).toBe('online');
      });
    });

    it('should return true when disconnected', async () => {
      mockNetInfoFetch.mockResolvedValue(createMockNetInfoState(false, 'none'));

      const { getByTestId } = render(
        <NetworkProvider>
          <TestOfflineConsumer />
        </NetworkProvider>
      );

      await waitFor(() => {
        expect(getByTestId('offline-status').props.children).toBe('offline');
      });
    });

    it('should return true when connection is null', async () => {
      mockNetInfoFetch.mockResolvedValue(createMockNetInfoState(null, 'unknown'));

      const { getByTestId } = render(
        <NetworkProvider>
          <TestOfflineConsumer />
        </NetworkProvider>
      );

      await waitFor(() => {
        expect(getByTestId('offline-status').props.children).toBe('offline');
      });
    });
  });

  describe('useConnectionType hook', () => {
    it('should return wifi when on wifi', async () => {
      mockNetInfoFetch.mockResolvedValue(createMockNetInfoState(true, 'wifi'));

      const { getByTestId } = render(
        <NetworkProvider>
          <TestConnectionTypeConsumer />
        </NetworkProvider>
      );

      await waitFor(() => {
        expect(getByTestId('type').props.children).toBe('Wi-Fi');
      });
    });

    it('should return cellular when on mobile data', async () => {
      mockNetInfoFetch.mockResolvedValue(createMockNetInfoState(true, 'cellular'));

      const { getByTestId } = render(
        <NetworkProvider>
          <TestConnectionTypeConsumer />
        </NetworkProvider>
      );

      await waitFor(() => {
        expect(getByTestId('type').props.children).toBe('Cellular');
      });
    });

    it('should return unknown for unknown type', async () => {
      mockNetInfoFetch.mockResolvedValue(createMockNetInfoState(true, 'unknown'));

      const { getByTestId } = render(
        <NetworkProvider>
          <TestConnectionTypeConsumer />
        </NetworkProvider>
      );

      await waitFor(() => {
        expect(getByTestId('type').props.children).toBe('Unknown');
      });
    });
  });

  describe('Error handling', () => {
    it('should throw error when useNetwork is used outside provider', () => {
      // Suppress console.error for this test
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      expect(() => {
        render(<TestNetworkConsumer />);
      }).toThrow('useNetwork must be used within a NetworkProvider');

      consoleSpy.mockRestore();
    });

    it('should handle NetInfo fetch error gracefully', async () => {
      mockNetInfoFetch.mockRejectedValueOnce(new Error('NetInfo error'));

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      const { getByTestId } = render(
        <NetworkProvider>
          <TestNetworkConsumer />
        </NetworkProvider>
      );

      // Should still render without crashing
      await waitFor(() => {
        expect(getByTestId('connected')).toBeTruthy();
      });

      consoleSpy.mockRestore();
    });
  });
});
