import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { Text } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNetwork, useConnectionType } from './NetworkProvider';

interface GlobalNetworkBannerProps {
  /** Show retry button when offline */
  showRetry?: boolean;
  /** Callback when retry is pressed */
  onRetry?: () => void;
}

/**
 * 🌐 Global Network Status Banner
 *
 * A persistent banner that shows at the top of the screen when offline.
 * Features:
 * - Auto-detects network status via NetworkProvider context
 * - Smooth slide animation (300ms)
 * - Safe area aware (handles notches)
 * - Shows connection type when back online briefly
 * - Optional retry button
 *
 * Must be used inside NetworkProvider.
 */
export function GlobalNetworkBanner({ showRetry = false, onRetry }: GlobalNetworkBannerProps) {
  const insets = useSafeAreaInsets();
  const { isConnected, isInternetReachable, refreshNetworkStatus } = useNetwork();
  const connectionType = useConnectionType();

  const slideAnim = useRef(new Animated.Value(-100)).current;
  const isOffline = !isConnected || !isInternetReachable;

  // Track if we just came back online to show brief "Back online" message
  const wasOffline = useRef(false);
  const [showBackOnline, setShowBackOnline] = React.useState(false);

  useEffect(() => {
    if (isOffline) {
      wasOffline.current = true;
      setShowBackOnline(false);
      // Slide in
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 100,
        friction: 10,
      }).start();
    } else if (wasOffline.current) {
      // Just came back online - show brief message
      setShowBackOnline(true);
      wasOffline.current = false;

      // Keep banner visible for 2 seconds then hide
      setTimeout(() => {
        Animated.timing(slideAnim, {
          toValue: -100,
          duration: 300,
          useNativeDriver: true,
        }).start(() => {
          setShowBackOnline(false);
        });
      }, 2000);
    } else {
      // Initial load or already online - hide immediately
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 0,
        useNativeDriver: true,
      }).start();
    }
  }, [isOffline, slideAnim]);

  const handleRetry = () => {
    refreshNetworkStatus();
    onRetry?.();
  };

  // Don't render if online and not showing "back online" message
  if (!isOffline && !showBackOnline) {
    return null;
  }

  const backgroundColor = isOffline ? '#d32f2f' : '#4caf50';
  const icon = isOffline ? 'wifi-off' : 'wifi-check';
  const title = isOffline ? 'No Internet Connection' : 'Back Online';
  const message = isOffline
    ? 'Some features may be unavailable'
    : `Connected via ${connectionType}`;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          paddingTop: insets.top + 8,
          backgroundColor,
          transform: [{ translateY: slideAnim }],
        },
      ]}
      accessibilityRole="alert"
      accessibilityLabel={isOffline ? 'You are offline' : 'You are back online'}
    >
      <View style={styles.content}>
        <MaterialCommunityIcons name={icon} size={24} color="#ffffff" style={styles.icon} />
        <View style={styles.textContainer}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
        </View>
        {showRetry && isOffline && (
          <TouchableOpacity
            style={styles.retryButton}
            onPress={handleRetry}
            accessibilityRole="button"
            accessibilityLabel="Retry connection"
          >
            <MaterialCommunityIcons name="refresh" size={20} color="#ffffff" />
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    elevation: 10,
    left: 0,
    position: 'absolute',
    right: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    top: 0,
    zIndex: 9999,
  },
  content: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  icon: {
    marginRight: 12,
  },
  message: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12,
    marginTop: 2,
  },
  retryButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 16,
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  retryText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
});

export default GlobalNetworkBanner;
