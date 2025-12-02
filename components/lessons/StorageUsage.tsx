/**
 * StorageUsage Component
 *
 * Displays storage usage information for downloaded lessons.
 * Shows total size, number of lessons, and provides options to manage storage.
 *
 * Features:
 * - Total storage used display
 * - Number of downloaded lessons/courses
 * - Clear all downloads option
 * - Individual course management
 *
 * @module components/lessons/StorageUsage
 */

import React, { useCallback, useState } from 'react';
import { View, StyleSheet, Alert, TouchableOpacity } from 'react-native';
// @ts-expect-error - expo vector icons types
import { Ionicons } from '@expo/vector-icons';
import { Text, Card, ProgressBar, Divider, Button } from 'react-native-paper';

import { useDownloads } from '../../hooks/useDownloads';
import { formatBytes } from '../../utils/formatters';

// ============================================================================
// Types
// ============================================================================

export interface StorageUsageProps {
  /** Maximum storage to display in progress bar (bytes) */
  maxStorage?: number;
  /** Whether to show detailed breakdown */
  showDetails?: boolean;
  /** Theme colors */
  colors?: {
    primary?: string;
    danger?: string;
    background?: string;
    text?: string;
    textSecondary?: string;
  };
  /** Test ID for testing */
  testID?: string;
}

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_MAX_STORAGE = 500 * 1024 * 1024; // 500MB

const DEFAULT_COLORS = {
  background: '#FFFFFF',
  danger: '#EF4444',
  primary: '#3B82F6',
  text: '#1F2937',
  textSecondary: '#6B7280',
};

// ============================================================================
// Component
// ============================================================================

export const StorageUsage: React.FC<StorageUsageProps> = ({
  maxStorage = DEFAULT_MAX_STORAGE,
  showDetails = true,
  colors = {},
  testID,
}) => {
  const [isClearing, setIsClearing] = useState(false);
  const { storageInfo, downloadedLessonIds, downloadedCourseIds, clearAllDownloads, refresh } =
    useDownloads();

  const mergedColors = { ...DEFAULT_COLORS, ...colors };

  // Calculate progress percentage
  const usagePercent = storageInfo ? Math.min(storageInfo.usedBytes / maxStorage, 1) : 0;

  /**
   * Format storage size for display
   */
  const formatSize = useCallback((bytes: number): string => {
    return formatBytes(bytes);
  }, []);

  /**
   * Handle clear all downloads
   */
  const handleClearAll = useCallback(() => {
    if (downloadedLessonIds.size === 0) {
      Alert.alert('No Downloads', 'There are no downloaded lessons to clear.');
      return;
    }

    Alert.alert(
      'Clear All Downloads',
      `Are you sure you want to delete all ${downloadedLessonIds.size} downloaded lessons? This will free up ${formatSize(storageInfo?.usedBytes || 0)} of storage.`,
      [
        {
          style: 'cancel',
          text: 'Cancel',
        },
        {
          style: 'destructive',
          text: 'Clear All',
          onPress: async () => {
            setIsClearing(true);
            try {
              await clearAllDownloads();
              await refresh();
              Alert.alert('Success', 'All downloads have been cleared.');
            } catch (error) {
              console.error('[StorageUsage] Clear all failed:', error);
              Alert.alert('Error', 'Failed to clear downloads. Please try again.');
            } finally {
              setIsClearing(false);
            }
          },
        },
      ]
    );
  }, [downloadedLessonIds, storageInfo, clearAllDownloads, refresh, formatSize]);

  /**
   * Get progress bar color based on usage
   */
  const getProgressColor = (): string => {
    if (usagePercent >= 0.9) {
      return mergedColors.danger;
    }
    return mergedColors.primary;
  };

  return (
    <Card style={[styles.card, { backgroundColor: mergedColors.background }]} testID={testID}>
      <Card.Content>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Ionicons name="cloud-download-outline" size={24} color={mergedColors.primary} />
            <Text style={[styles.title, { color: mergedColors.text }]}>Offline Storage</Text>
          </View>
          <TouchableOpacity
            onPress={refresh}
            accessibilityLabel="Refresh storage info"
            accessibilityRole="button"
            testID={`${testID}-refresh`}
          >
            <Ionicons name="refresh-outline" size={20} color={mergedColors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Storage Progress */}
        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={[styles.usageText, { color: mergedColors.text }]}>
              {storageInfo?.usedFormatted || '0 B'} used
            </Text>
            <Text style={[styles.maxText, { color: mergedColors.textSecondary }]}>
              of {formatSize(maxStorage)}
            </Text>
          </View>
          <ProgressBar
            progress={usagePercent}
            color={getProgressColor()}
            style={styles.progressBar}
          />
        </View>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: mergedColors.text }]}>
              {downloadedLessonIds.size}
            </Text>
            <Text style={[styles.statLabel, { color: mergedColors.textSecondary }]}>Lessons</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: mergedColors.textSecondary }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: mergedColors.text }]}>
              {downloadedCourseIds.size}
            </Text>
            <Text style={[styles.statLabel, { color: mergedColors.textSecondary }]}>Courses</Text>
          </View>
        </View>

        {showDetails && downloadedLessonIds.size > 0 && (
          <>
            <Divider style={styles.divider} />

            {/* Clear All Button */}
            <Button
              mode="outlined"
              onPress={handleClearAll}
              loading={isClearing}
              disabled={isClearing}
              textColor={mergedColors.danger}
              style={[styles.clearButton, { borderColor: mergedColors.danger }]}
              icon="trash-can-outline"
              testID={`${testID}-clear-all`}
            >
              Clear All Downloads
            </Button>
          </>
        )}

        {/* Empty State */}
        {downloadedLessonIds.size === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="cloud-offline-outline" size={40} color={mergedColors.textSecondary} />
            <Text style={[styles.emptyText, { color: mergedColors.textSecondary }]}>
              No lessons downloaded
            </Text>
            <Text style={[styles.emptyHint, { color: mergedColors.textSecondary }]}>
              Download lessons to access them offline
            </Text>
          </View>
        )}
      </Card.Content>
    </Card>
  );
};

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    elevation: 2,
    marginHorizontal: 16,
    marginVertical: 8,
  },
  clearButton: {
    marginTop: 12,
  },
  divider: {
    marginVertical: 16,
  },
  emptyHint: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyText: {
    fontSize: 14,
    marginTop: 8,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerLeft: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  maxText: {
    fontSize: 12,
  },
  progressBar: {
    borderRadius: 4,
    height: 8,
    marginTop: 8,
  },
  progressHeader: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 4,
    justifyContent: 'space-between',
  },
  progressSection: {
    marginBottom: 16,
  },
  statDivider: {
    height: 30,
    opacity: 0.2,
    width: 1,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  statsContainer: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  usageText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

// ============================================================================
// Exports
// ============================================================================

export default StorageUsage;
