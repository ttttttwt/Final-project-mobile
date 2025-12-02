/**
 * DownloadedBadge Component
 *
 * A small badge that indicates a lesson has been downloaded for offline viewing.
 * Can be displayed as an overlay on lesson cards.
 *
 * @module components/lessons/DownloadedBadge
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
// @ts-expect-error - expo vector icons types
import { Ionicons } from '@expo/vector-icons';
import { Text } from 'react-native-paper';

// ============================================================================
// Types
// ============================================================================

export interface DownloadedBadgeProps {
  /** Size variant */
  size?: 'small' | 'medium' | 'large';
  /** Whether to show text label */
  showLabel?: boolean;
  /** Badge position when used as overlay */
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  /** Custom background color */
  backgroundColor?: string;
  /** Custom icon color */
  iconColor?: string;
  /** Test ID for testing */
  testID?: string;
}

// ============================================================================
// Constants
// ============================================================================

const SIZE_CONFIG = {
  small: {
    containerSize: 20,
    iconSize: 12,
    fontSize: 8,
    padding: 2,
  },
  medium: {
    containerSize: 26,
    iconSize: 16,
    fontSize: 10,
    padding: 4,
  },
  large: {
    containerSize: 32,
    iconSize: 20,
    fontSize: 12,
    padding: 6,
  },
};

const POSITION_STYLES = {
  'top-left': { left: 8, top: 8 },
  'top-right': { right: 8, top: 8 },
  'bottom-left': { bottom: 8, left: 8 },
  'bottom-right': { bottom: 8, right: 8 },
};

// ============================================================================
// Component
// ============================================================================

export const DownloadedBadge: React.FC<DownloadedBadgeProps> = ({
  size = 'medium',
  showLabel = false,
  position,
  backgroundColor = '#4CAF50',
  iconColor = '#FFFFFF',
  testID,
}) => {
  const sizeConfig = SIZE_CONFIG[size];
  const positionStyle = position ? POSITION_STYLES[position] : {};

  return (
    <View
      style={[
        styles.container,
        position && styles.absolute,
        {
          backgroundColor,
          borderRadius: sizeConfig.containerSize / 2,
          height: showLabel ? 'auto' : sizeConfig.containerSize,
          minWidth: sizeConfig.containerSize,
          padding: sizeConfig.padding,
        },
        positionStyle,
      ]}
      testID={testID}
      accessibilityLabel="Downloaded for offline viewing"
      accessibilityRole="text"
    >
      <Ionicons name="checkmark-circle" size={sizeConfig.iconSize} color={iconColor} />
      {showLabel && (
        <Text
          style={[
            styles.label,
            {
              color: iconColor,
              fontSize: sizeConfig.fontSize,
            },
          ]}
        >
          Offline
        </Text>
      )}
    </View>
  );
};

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
    zIndex: 10,
  },
  container: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  label: {
    fontWeight: '600',
    marginLeft: 4,
  },
});

// ============================================================================
// Exports
// ============================================================================

export default DownloadedBadge;
