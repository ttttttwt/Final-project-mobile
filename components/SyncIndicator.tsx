/**
 * 🔄 SyncIndicator Component
 * 
 * Displays sync status to user:
 * - "Syncing..." with spinner when syncing
 * - Pending count badge when items queued
 * - Success/error feedback
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useOfflineSync } from '../hooks/useOfflineSync';
import { useIsOffline } from '../components/NetworkProvider';

export interface SyncIndicatorProps {
  /** Style variant */
  variant?: 'compact' | 'full';
  /** Show even when no pending items */
  alwaysShow?: boolean;
  /** Custom container style */
  style?: object;
  /** Callback when user taps to sync */
  onManualSync?: () => void;
}

type IconName = 'sync' | 'cloud-off-outline' | 'alert-circle-outline' | 'cloud-upload-outline' | 'cloud-check-outline' | 'chevron-right';

export function SyncIndicator({
  variant = 'compact',
  alwaysShow = false,
  style,
  onManualSync,
}: SyncIndicatorProps) {
  const isOffline = useIsOffline();
  const {
    isSyncing,
    lastSyncResult,
    queueStats,
    syncProgress,
    hasPendingItems,
    syncNow,
  } = useOfflineSync();

  // Animation for the indicator
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Show/hide animation
  useEffect(() => {
    const shouldShow = alwaysShow || hasPendingItems || isSyncing;
    Animated.timing(fadeAnim, {
      toValue: shouldShow ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [alwaysShow, hasPendingItems, isSyncing, fadeAnim]);

  // Pulse animation when syncing
  useEffect(() => {
    if (isSyncing) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isSyncing, pulseAnim]);

  const handlePress = () => {
    if (!isSyncing && !isOffline) {
      onManualSync?.();
      syncNow();
    }
  };

  const renderSyncStatus = () => {
    if (isSyncing && syncProgress) {
      return `Syncing ${syncProgress.synced}/${syncProgress.total}...`;
    }
    if (isSyncing) {
      return 'Syncing...';
    }
    if (isOffline && hasPendingItems) {
      return `${queueStats?.pendingCount} pending`;
    }
    if (hasPendingItems) {
      return `${queueStats?.pendingCount} to sync`;
    }
    if (lastSyncResult?.success && lastSyncResult.syncedCount > 0) {
      return 'Synced ✓';
    }
    return 'Up to date';
  };

  const getStatusColor = () => {
    if (isSyncing) {
      return '#3B82F6'; // Blue
    }
    if (isOffline) {
      return '#F59E0B'; // Yellow
    }
    if (lastSyncResult?.failedCount && lastSyncResult.failedCount > 0) {
      return '#EF4444'; // Red
    }
    if (hasPendingItems) {
      return '#F59E0B'; // Yellow
    }
    return '#10B981'; // Green
  };

  const getIcon = (): IconName => {
    if (isSyncing) {
      return 'sync';
    }
    if (isOffline) {
      return 'cloud-off-outline';
    }
    if (lastSyncResult?.failedCount && lastSyncResult.failedCount > 0) {
      return 'alert-circle-outline';
    }
    if (hasPendingItems) {
      return 'cloud-upload-outline';
    }
    return 'cloud-check-outline';
  };

  // Don't render if nothing to show and not always showing
  if (!alwaysShow && !hasPendingItems && !isSyncing) {
    return null;
  }

  if (variant === 'compact') {
    return (
      <Animated.View
        style={[
          styles.compactContainer,
          { opacity: fadeAnim, transform: [{ scale: pulseAnim }] },
          style,
        ]}
      >
        <TouchableOpacity
          onPress={handlePress}
          disabled={isSyncing || isOffline}
          style={[styles.compactButton, { backgroundColor: getStatusColor() }]}
          accessibilityLabel={renderSyncStatus()}
          accessibilityRole="button"
          accessibilityHint={isSyncing ? 'Syncing in progress' : 'Tap to sync now'}
        >
          {isSyncing ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <MaterialCommunityIcons name={getIcon()} size={16} color="#FFFFFF" />
          )}
          {hasPendingItems && !isSyncing && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{queueStats?.pendingCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </Animated.View>
    );
  }

  // Full variant
  return (
    <Animated.View
      style={[
        styles.fullContainer,
        { opacity: fadeAnim },
        style,
      ]}
    >
      <TouchableOpacity
        onPress={handlePress}
        disabled={isSyncing || isOffline}
        style={styles.fullButton}
        accessibilityLabel={renderSyncStatus()}
        accessibilityRole="button"
      >
        <View style={[styles.iconContainer, { backgroundColor: getStatusColor() }]}>
          {isSyncing ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <MaterialCommunityIcons name={getIcon()} size={20} color="#FFFFFF" />
          )}
        </View>
        
        <View style={styles.textContainer}>
          <Text style={styles.statusText}>{renderSyncStatus()}</Text>
          {lastSyncResult && !isSyncing && (
            <Text style={styles.detailText}>
              {lastSyncResult.syncedCount > 0 && `${lastSyncResult.syncedCount} synced`}
              {lastSyncResult.failedCount > 0 && ` • ${lastSyncResult.failedCount} failed`}
            </Text>
          )}
        </View>

        {!isSyncing && !isOffline && hasPendingItems && (
          <MaterialCommunityIcons name="chevron-right" size={20} color="#9CA3AF" />
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    backgroundColor: '#EF4444',
    borderRadius: 10,
    height: 18,
    justifyContent: 'center',
    minWidth: 18,
    paddingHorizontal: 4,
    position: 'absolute',
    right: -4,
    top: -4,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  compactButton: {
    alignItems: 'center',
    borderRadius: 18,
    elevation: 3,
    height: 36,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    width: 36,
  },
  compactContainer: {
    position: 'relative',
  },
  detailText: {
    color: '#6B7280',
    fontSize: 12,
    marginTop: 2,
  },
  fullButton: {
    alignItems: 'center',
    flexDirection: 'row',
    padding: 12,
  },
  fullContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    elevation: 2,
    marginHorizontal: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  iconContainer: {
    alignItems: 'center',
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  statusText: {
    color: '#1F2937',
    fontSize: 14,
    fontWeight: '600',
  },
  textContainer: {
    flex: 1,
    marginLeft: 12,
  },
});

export default SyncIndicator;
