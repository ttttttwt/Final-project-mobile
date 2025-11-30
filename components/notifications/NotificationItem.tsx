/**
 * 🔔 NotificationItem Component
 * - Displays a single notification card
 * - Icon based on notification type
 * - Visual distinction for read/unread state
 * - Press to mark as read and navigate
 * - Swipe to delete (optional future enhancement)
 *
 * @component
 */

import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Surface } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Notification, NotificationType, NotificationPriority } from '@/types';

// Colors
const COLORS = {
  primary: '#6200ee',
  primaryLight: '#e8def8',
  success: '#4caf50',
  warning: '#ff9800',
  error: '#f44336',
  info: '#2196f3',
  text: '#1c1c1e',
  textSecondary: '#6e6e73',
  background: '#ffffff',
  backgroundUnread: '#f3e8ff',
  border: '#e0e0e0',
  highPriority: '#ff5722',
};

interface NotificationItemProps {
  /** Notification data */
  notification: Notification;
  /** Callback when notification is pressed */
  onPress?: (notification: Notification) => void;
  /** Callback when delete is triggered */
  onDelete?: (notification: Notification) => void;
}

/**
 * Get icon name and color based on notification type
 */
function getNotificationIcon(type: NotificationType): { icon: string; color: string } {
  switch (type) {
    // Learning
    case 'COURSE_PUBLISHED':
      return { icon: 'book-plus', color: COLORS.primary };
    case 'LESSON_ADDED':
      return { icon: 'playlist-plus', color: COLORS.info };
    case 'ENROLLMENT_CONFIRMED':
      return { icon: 'check-circle', color: COLORS.success };

    // Achievement
    case 'LESSON_COMPLETED':
      return { icon: 'checkbox-marked-circle', color: COLORS.success };
    case 'COURSE_COMPLETED':
      return { icon: 'trophy', color: COLORS.warning };
    case 'ACHIEVEMENT_UNLOCKED':
      return { icon: 'medal', color: COLORS.warning };
    case 'LEVEL_UP':
      return { icon: 'arrow-up-circle', color: COLORS.success };

    // Engagement
    case 'STREAK_REMINDER':
      return { icon: 'fire', color: COLORS.warning };
    case 'STREAK_LOST':
      return { icon: 'fire-off', color: COLORS.error };
    case 'STREAK_MILESTONE':
      return { icon: 'fire', color: COLORS.warning };

    // System
    case 'SYSTEM_ANNOUNCEMENT':
      return { icon: 'bullhorn', color: COLORS.info };
    case 'MAINTENANCE_NOTICE':
      return { icon: 'wrench', color: COLORS.textSecondary };

    default:
      return { icon: 'bell', color: COLORS.primary };
  }
}

/**
 * Format timestamp to relative time
 */
function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) {
    return 'Just now';
  }
  if (diffMins < 60) {
    return `${diffMins}m ago`;
  }
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  if (diffDays === 1) {
    return 'Yesterday';
  }
  if (diffDays < 7) {
    return `${diffDays}d ago`;
  }

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Get priority indicator color
 */
function getPriorityColor(priority: NotificationPriority): string | null {
  switch (priority) {
    case 'HIGH':
      return COLORS.highPriority;
    default:
      return null;
  }
}

/**
 * 📱 NotificationItem Component
 */
export default function NotificationItem({
  notification,
  onPress,
  // onDelete - reserved for future swipe-to-delete feature
  onDelete: _onDelete,
}: NotificationItemProps) {
  const { icon, color } = getNotificationIcon(notification.type);
  const priorityColor = getPriorityColor(notification.priority);
  const timeAgo = formatTimeAgo(notification.createdAt);

  const handlePress = () => {
    onPress?.(notification);
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`${notification.title}. ${notification.message}. ${notification.isRead ? 'Read' : 'Unread'}. ${timeAgo}`}
      accessibilityHint="Double tap to view notification details"
    >
      <Surface
        style={[styles.container, !notification.isRead && styles.containerUnread]}
        elevation={notification.isRead ? 0 : 1}
      >
        {/* Priority indicator */}
        {priorityColor && (
          <View style={[styles.priorityIndicator, { backgroundColor: priorityColor }]} />
        )}

        {/* Icon */}
        <View style={[styles.iconContainer, { backgroundColor: `${color}20` }]}>
          <MaterialCommunityIcons name={icon} size={24} color={color} />
        </View>

        {/* Content */}
        <View style={styles.content}>
          <View style={styles.header}>
            <Text
              style={[styles.title, !notification.isRead && styles.titleUnread]}
              numberOfLines={1}
            >
              {notification.title}
            </Text>
            <Text style={styles.time}>{timeAgo}</Text>
          </View>

          <Text
            style={[styles.message, !notification.isRead && styles.messageUnread]}
            numberOfLines={2}
          >
            {notification.message}
          </Text>

          {/* Unread indicator dot */}
          {!notification.isRead && <View style={styles.unreadDot} />}
        </View>
      </Surface>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    flexDirection: 'row',
    marginHorizontal: 16,
    marginVertical: 4,
    overflow: 'hidden',
    padding: 12,
  },
  containerUnread: {
    backgroundColor: COLORS.backgroundUnread,
  },
  content: {
    flex: 1,
    marginLeft: 12,
    position: 'relative',
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  iconContainer: {
    alignItems: 'center',
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  message: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  messageUnread: {
    color: COLORS.text,
  },
  priorityIndicator: {
    borderBottomLeftRadius: 12,
    borderTopLeftRadius: 12,
    bottom: 0,
    left: 0,
    position: 'absolute',
    top: 0,
    width: 4,
  },
  time: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  title: {
    color: COLORS.text,
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    marginRight: 8,
  },
  titleUnread: {
    fontWeight: '700',
  },
  unreadDot: {
    backgroundColor: COLORS.primary,
    borderRadius: 4,
    height: 8,
    position: 'absolute',
    right: 0,
    top: 4,
    width: 8,
  },
});
