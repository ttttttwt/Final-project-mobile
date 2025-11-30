/**
 * 🔔 NotificationsScreen
 * - Full notification list with FlatList
 * - Pull-to-refresh functionality
 * - Infinite scroll pagination
 * - Empty state for no notifications
 * - Mark all as read button
 * - Navigate to related content on tap
 *
 * @screen
 */

import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, ActivityIndicator } from 'react-native';
import { Text, Button, Surface, Snackbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { useNotificationStore } from '@/store/notificationStore';
import NotificationItem from '@/components/notifications/NotificationItem';
import { Notification } from '@/types';
import { RootStackParamList } from '@/types/navigation';

// Colors
const COLORS = {
  primary: '#6200ee',
  background: '#f5f5f5',
  surface: '#ffffff',
  text: '#1c1c1e',
  textSecondary: '#6e6e73',
  error: '#f44336',
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

/**
 * 📱 NotificationsScreen Component
 */
export default function NotificationsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();

  // Store state
  const {
    notifications,
    unreadCount,
    isLoading,
    isLoadingMore,
    hasMore,
    error,
    fetchNotifications,
    fetchMoreNotifications,
    markAsRead,
    markAllAsRead,
    clearError,
  } = useNotificationStore();

  // Local state
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  // Initial load
  useEffect(() => {
    fetchNotifications();
  }, []);

  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await fetchNotifications(true);
    setIsRefreshing(false);
  }, [fetchNotifications]);

  // Handle load more
  const handleLoadMore = useCallback(() => {
    if (!isLoadingMore && hasMore) {
      fetchMoreNotifications();
    }
  }, [isLoadingMore, hasMore, fetchMoreNotifications]);

  // Handle notification press - mark as read and navigate
  const handleNotificationPress = useCallback(
    async (notification: Notification) => {
      // Mark as read if unread
      if (!notification.isRead) {
        try {
          await markAsRead(notification.id);
        } catch {
          // Continue even if marking fails
        }
      }

      // Navigate based on notification type
      navigateToContent(notification);
    },
    [markAsRead]
  );

  // Navigate to related content based on notification type
  const navigateToContent = (notification: Notification) => {
    const { type, data } = notification;

    switch (type) {
      case 'COURSE_PUBLISHED':
      case 'ENROLLMENT_CONFIRMED':
      case 'COURSE_COMPLETED':
        if (data.courseId) {
          navigation.navigate('CourseDetail', {
            courseId: Number(data.courseId),
            courseTitle: data.courseTitle,
          });
        }
        break;

      case 'LESSON_ADDED':
      case 'LESSON_COMPLETED':
        if (data.lessonId && data.courseId) {
          navigation.navigate('LessonViewer', {
            lessonId: Number(data.lessonId),
            courseId: Number(data.courseId),
            lessonTitle: data.lessonTitle,
          });
        }
        break;

      // For other types, just show a snackbar
      case 'ACHIEVEMENT_UNLOCKED':
      case 'STREAK_MILESTONE':
      case 'LEVEL_UP':
        showSnackbar(`🎉 ${notification.title}`);
        break;

      case 'STREAK_REMINDER':
      case 'STREAK_LOST':
        // Navigate to Progress screen via tabs
        navigation.navigate('Main', { screen: 'Progress' });
        break;

      case 'SYSTEM_ANNOUNCEMENT':
      case 'MAINTENANCE_NOTICE':
        // Just mark as read, no navigation needed
        break;

      default:
        break;
    }
  };

  // Handle mark all as read
  const handleMarkAllAsRead = useCallback(async () => {
    try {
      await markAllAsRead();
      showSnackbar('All notifications marked as read');
    } catch {
      showSnackbar('Failed to mark all as read');
    }
  }, [markAllAsRead]);

  // Show snackbar helper
  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
    setSnackbarVisible(true);
  };

  // Render notification item
  const renderItem = useCallback(
    ({ item }: { item: Notification }) => (
      <NotificationItem notification={item} onPress={handleNotificationPress} />
    ),
    [handleNotificationPress]
  );

  // Render list header with "Mark all as read" button
  const renderHeader = () => {
    if (notifications.length === 0 || unreadCount === 0) {
      return null;
    }

    return (
      <View style={styles.headerContainer}>
        <Text style={styles.headerText}>
          {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
        </Text>
        <Button mode="text" compact onPress={handleMarkAllAsRead} textColor={COLORS.primary}>
          Mark all as read
        </Button>
      </View>
    );
  };

  // Render empty state
  const renderEmptyState = () => {
    if (isLoading) {
      return (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.emptyText}>Loading notifications...</Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <MaterialCommunityIcons name="bell-off-outline" size={64} color={COLORS.textSecondary} />
        <Text style={styles.emptyTitle}>No notifications yet</Text>
        <Text style={styles.emptyText}>
          We&apos;ll notify you about course updates, achievements, and more!
        </Text>
        <Button mode="outlined" onPress={handleRefresh} style={styles.refreshButton}>
          Refresh
        </Button>
      </View>
    );
  };

  // Render footer (loading more indicator)
  const renderFooter = () => {
    if (!isLoadingMore) {
      return null;
    }

    return (
      <View style={styles.footerContainer}>
        <ActivityIndicator size="small" color={COLORS.primary} />
      </View>
    );
  };

  // Key extractor
  const keyExtractor = useCallback((item: Notification) => item.id, []);

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      {/* Header */}
      <Surface style={[styles.header, { paddingTop: insets.top }]} elevation={2}>
        <View style={styles.headerContent}>
          <Button
            mode="text"
            onPress={() => navigation.goBack()}
            textColor={COLORS.surface}
            compact
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color={COLORS.surface} />
          </Button>
          <Text style={styles.screenTitle}>Notifications</Text>
          <View style={styles.headerSpacer} />
        </View>
      </Surface>

      {/* Error banner */}
      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <Button mode="text" onPress={clearError} textColor={COLORS.surface}>
            Dismiss
          </Button>
        </View>
      )}

      {/* Notification list */}
      <FlatList
        data={notifications}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyState}
        ListFooterComponent={renderFooter}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        contentContainerStyle={[
          styles.listContent,
          notifications.length === 0 && styles.listContentEmpty,
        ]}
        showsVerticalScrollIndicator={false}
      />

      {/* Snackbar for feedback */}
      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={3000}
        action={{
          label: 'OK',
          onPress: () => setSnackbarVisible(false),
        }}
      >
        {snackbarMessage}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.background,
    flex: 1,
  },
  emptyContainer: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 100,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  errorBanner: {
    alignItems: 'center',
    backgroundColor: COLORS.error,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  errorText: {
    color: COLORS.surface,
    flex: 1,
    fontSize: 14,
  },
  footerContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingBottom: 12,
    paddingHorizontal: 8,
  },
  headerContainer: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerContent: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 48,
  },
  headerSpacer: {
    width: 48,
  },
  headerText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  listContent: {
    paddingBottom: 16,
    paddingTop: 8,
  },
  listContentEmpty: {
    flex: 1,
  },
  refreshButton: {
    marginTop: 16,
  },
  screenTitle: {
    color: COLORS.surface,
    fontSize: 20,
    fontWeight: '700',
  },
});
