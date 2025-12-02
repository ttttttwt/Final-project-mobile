/**
 * DownloadButton Component
 *
 * A button component that allows users to download lessons for offline viewing.
 * Shows different states: not downloaded, downloading (with progress), downloaded.
 *
 * Features:
 * - Download/delete toggle
 * - Progress indicator during download
 * - "Downloaded" badge when complete
 * - Confirmation dialog for delete
 *
 * @module components/lessons/DownloadButton
 */

import React, { useState, useCallback } from 'react';
import { View, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
// @ts-expect-error - expo vector icons types
import { Ionicons } from '@expo/vector-icons';
import { Text } from 'react-native-paper';

// ============================================================================
// Types
// ============================================================================

export interface DownloadButtonProps {
  /** Lesson ID to download */
  lessonId: number;
  /** Course ID that contains the lesson */
  courseId: number;
  /** Whether the lesson is already downloaded */
  isDownloaded: boolean;
  /** Current download progress (0-1) if downloading */
  downloadProgress?: number;
  /** Whether currently downloading */
  isDownloading?: boolean;
  /** Callback to trigger download */
  onDownload: (lessonId: number, courseId: number) => Promise<void>;
  /** Callback to trigger delete */
  onDelete: (lessonId: number) => Promise<void>;
  /** Button size variant */
  size?: 'small' | 'medium' | 'large';
  /** Whether to show text label */
  showLabel?: boolean;
  /** Custom colors */
  colors?: {
    downloaded?: string;
    notDownloaded?: string;
    downloading?: string;
    progress?: string;
  };
  /** Test ID for testing */
  testID?: string;
}

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_COLORS = {
  downloaded: '#4CAF50', // Green
  notDownloaded: '#6B7280', // Gray
  downloading: '#3B82F6', // Blue
  progress: '#3B82F6', // Blue
};

const SIZE_CONFIG = {
  small: {
    iconSize: 18,
    buttonSize: 32,
    progressSize: 28,
    fontSize: 10,
  },
  medium: {
    iconSize: 22,
    buttonSize: 40,
    progressSize: 36,
    fontSize: 12,
  },
  large: {
    iconSize: 26,
    buttonSize: 48,
    progressSize: 44,
    fontSize: 14,
  },
};

// ============================================================================
// Component
// ============================================================================

export const DownloadButton: React.FC<DownloadButtonProps> = ({
  lessonId,
  courseId,
  isDownloaded,
  downloadProgress = 0,
  isDownloading = false,
  onDownload,
  onDelete,
  size = 'medium',
  showLabel = false,
  colors = {},
  testID,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);

  // Merge colors with defaults
  const mergedColors = { ...DEFAULT_COLORS, ...colors };
  const sizeConfig = SIZE_CONFIG[size];

  /**
   * Handle download button press
   */
  const handleDownload = useCallback(async () => {
    if (isProcessing || isDownloading) {
      return;
    }

    setIsProcessing(true);
    try {
      await onDownload(lessonId, courseId);
    } catch (error) {
      console.error('[DownloadButton] Download failed:', error);
      Alert.alert('Download Failed', 'Failed to download the lesson. Please try again.', [
        { text: 'OK' },
      ]);
    } finally {
      setIsProcessing(false);
    }
  }, [lessonId, courseId, onDownload, isProcessing, isDownloading]);

  /**
   * Handle delete button press with confirmation
   */
  const handleDelete = useCallback(() => {
    Alert.alert('Delete Download', 'Are you sure you want to remove this downloaded lesson?', [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setIsProcessing(true);
          try {
            await onDelete(lessonId);
          } catch (error) {
            console.error('[DownloadButton] Delete failed:', error);
            Alert.alert('Delete Failed', 'Failed to delete the download. Please try again.', [
              { text: 'OK' },
            ]);
          } finally {
            setIsProcessing(false);
          }
        },
      },
    ]);
  }, [lessonId, onDelete]);

  /**
   * Render progress circle
   */
  const renderProgress = () => {
    const progressPercent = Math.round(downloadProgress * 100);

    return (
      <View
        style={[
          styles.progressContainer,
          {
            width: sizeConfig.buttonSize,
            height: sizeConfig.buttonSize,
          },
        ]}
        testID={`${testID}-progress`}
      >
        <ActivityIndicator
          size={size === 'small' ? 'small' : 'small'}
          color={mergedColors.downloading}
        />
        <Text
          style={[
            styles.progressText,
            {
              fontSize: sizeConfig.fontSize - 2,
              color: mergedColors.downloading,
            },
          ]}
        >
          {progressPercent}%
        </Text>
      </View>
    );
  };

  /**
   * Render downloaded state
   */
  const renderDownloaded = () => (
    <TouchableOpacity
      style={[
        styles.button,
        {
          width: sizeConfig.buttonSize,
          height: sizeConfig.buttonSize,
          backgroundColor: `${mergedColors.downloaded}20`,
        },
      ]}
      onPress={handleDelete}
      disabled={isProcessing}
      accessibilityLabel="Delete download"
      accessibilityHint="Double tap to remove this downloaded lesson"
      accessibilityRole="button"
      testID={`${testID}-downloaded`}
    >
      {isProcessing ? (
        <ActivityIndicator size="small" color={mergedColors.downloaded} />
      ) : (
        <Ionicons
          name="checkmark-circle"
          size={sizeConfig.iconSize}
          color={mergedColors.downloaded}
        />
      )}
    </TouchableOpacity>
  );

  /**
   * Render not downloaded state
   */
  const renderNotDownloaded = () => (
    <TouchableOpacity
      style={[
        styles.button,
        {
          width: sizeConfig.buttonSize,
          height: sizeConfig.buttonSize,
          backgroundColor: `${mergedColors.notDownloaded}15`,
        },
      ]}
      onPress={handleDownload}
      disabled={isProcessing}
      accessibilityLabel="Download lesson"
      accessibilityHint="Double tap to download this lesson for offline viewing"
      accessibilityRole="button"
      testID={`${testID}-download`}
    >
      {isProcessing ? (
        <ActivityIndicator size="small" color={mergedColors.notDownloaded} />
      ) : (
        <Ionicons
          name="download-outline"
          size={sizeConfig.iconSize}
          color={mergedColors.notDownloaded}
        />
      )}
    </TouchableOpacity>
  );

  /**
   * Get the label text based on state
   */
  const getLabelText = (): string => {
    if (isDownloading) {
      return `${Math.round(downloadProgress * 100)}%`;
    }
    if (isDownloaded) {
      return 'Downloaded';
    }
    return 'Download';
  };

  /**
   * Get the label color based on state
   */
  const getLabelColor = (): string => {
    if (isDownloading) {
      return mergedColors.downloading;
    }
    if (isDownloaded) {
      return mergedColors.downloaded;
    }
    return mergedColors.notDownloaded;
  };

  // Determine which state to render
  const renderButton = () => {
    if (isDownloading) {
      return renderProgress();
    }
    if (isDownloaded) {
      return renderDownloaded();
    }
    return renderNotDownloaded();
  };

  return (
    <View style={styles.container} testID={testID}>
      {renderButton()}
      {showLabel && (
        <Text
          style={[
            styles.label,
            {
              fontSize: sizeConfig.fontSize,
              color: getLabelColor(),
            },
          ]}
        >
          {getLabelText()}
        </Text>
      )}
    </View>
  );
};

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: 20,
    justifyContent: 'center',
  },
  container: {
    alignItems: 'center',
  },
  label: {
    fontWeight: '500',
    marginTop: 4,
  },
  progressContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressText: {
    fontWeight: '600',
    marginTop: 2,
  },
});

// ============================================================================
// Exports
// ============================================================================

export default DownloadButton;
