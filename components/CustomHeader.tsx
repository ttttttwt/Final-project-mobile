/**
 * 🎯 Custom Header Component for Tab Screens
 * - User greeting with avatar
 * - Search functionality (placeholder)
 * - Notification bell with badge
 * - Consistent LEXIA purple theme
 *
 * @component
 */

import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, TextInput, Platform } from 'react-native';
import { Text, Avatar, Badge } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../store/authStore';

// Colors
const COLORS = {
  primary: '#6200ee',
  primaryDark: '#5000d6',
  white: '#ffffff',
  lightPurple: 'rgba(255, 255, 255, 0.2)',
  badge: '#f44336',
  searchBg: 'rgba(255, 255, 255, 0.15)',
  searchText: 'rgba(255, 255, 255, 0.9)',
  placeholder: 'rgba(255, 255, 255, 0.6)',
};

interface CustomHeaderProps {
  /** Screen title to display */
  title: string;
  /** Show search bar (for Courses screen) */
  showSearch?: boolean;
  /** Search callback */
  onSearch?: (query: string) => void;
  /** Show notification icon */
  showNotifications?: boolean;
  /** Notification count */
  notificationCount?: number;
  /** Show user greeting (for Home screen) */
  showGreeting?: boolean;
  /** Show back button */
  showBack?: boolean;
  /** Back button callback */
  onBack?: () => void;
  /** Right action button */
  rightAction?: {
    icon: string;
    onPress: () => void;
    accessibilityLabel: string;
  };
}

/**
 * 📱 Custom Header Component
 */
export default function CustomHeader({
  title,
  showSearch = false,
  onSearch,
  showNotifications = true,
  notificationCount = 0,
  showGreeting = false,
  showBack = false,
  onBack,
  rightAction,
}: CustomHeaderProps) {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  // Get user initials for avatar
  const getInitials = (name?: string): string => {
    if (!name) {
      return 'U';
    }
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  // Handle search input
  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
    onSearch?.(text);
  };

  // Clear search
  const handleClearSearch = () => {
    setSearchQuery('');
    onSearch?.('');
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + 8,
        },
      ]}
    >
      <View style={styles.content}>
        {/* Left Section: Back button or Avatar */}
        <View style={styles.leftSection}>
          {showBack ? (
            <TouchableOpacity
              onPress={onBack}
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <MaterialCommunityIcons name="arrow-left" size={24} color={COLORS.white} />
            </TouchableOpacity>
          ) : showGreeting ? (
            <TouchableOpacity
              style={styles.avatarContainer}
              accessibilityRole="button"
              accessibilityLabel={`Profile for ${user?.fullName || 'User'}`}
            >
              {user?.avatarUrl ? (
                <Avatar.Image size={40} source={{ uri: user.avatarUrl }} style={styles.avatar} />
              ) : (
                <Avatar.Text
                  size={40}
                  label={getInitials(user?.fullName)}
                  style={styles.avatarText}
                  labelStyle={styles.avatarLabel}
                />
              )}
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Center Section: Title or Greeting or Search */}
        <View style={styles.centerSection}>
          {showSearch ? (
            <View
              style={[styles.searchContainer, isSearchFocused && styles.searchContainerFocused]}
            >
              <MaterialCommunityIcons
                name="magnify"
                size={20}
                color={COLORS.placeholder}
                style={styles.searchIcon}
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Search courses..."
                placeholderTextColor={COLORS.placeholder}
                value={searchQuery}
                onChangeText={handleSearchChange}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setIsSearchFocused(false)}
                returnKeyType="search"
                accessibilityLabel="Search courses"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={handleClearSearch} accessibilityLabel="Clear search">
                  <MaterialCommunityIcons
                    name="close-circle"
                    size={18}
                    color={COLORS.placeholder}
                  />
                </TouchableOpacity>
              )}
            </View>
          ) : showGreeting ? (
            <View style={styles.greetingContainer}>
              <Text style={styles.greetingText}>
                {getGreeting()},{' '}
                <Text style={styles.userName}>{user?.fullName?.split(' ')[0] || 'Learner'}</Text>
              </Text>
              <Text style={styles.subtitleText}>Ready to learn today?</Text>
            </View>
          ) : (
            <Text style={styles.title}>{title}</Text>
          )}
        </View>

        {/* Right Section: Notifications and/or Action */}
        <View style={styles.rightSection}>
          {rightAction && (
            <TouchableOpacity
              onPress={rightAction.onPress}
              style={styles.iconButton}
              accessibilityRole="button"
              accessibilityLabel={rightAction.accessibilityLabel}
            >
              <MaterialCommunityIcons name={rightAction.icon} size={24} color={COLORS.white} />
            </TouchableOpacity>
          )}
          {showNotifications && (
            <TouchableOpacity
              style={styles.notificationButton}
              accessibilityRole="button"
              accessibilityLabel={`Notifications${notificationCount > 0 ? `, ${notificationCount} unread` : ''}`}
            >
              <MaterialCommunityIcons
                name={notificationCount > 0 ? 'bell-badge' : 'bell-outline'}
                size={24}
                color={COLORS.white}
              />
              {notificationCount > 0 && (
                <Badge style={styles.notificationBadge} size={16}>
                  {notificationCount > 99 ? '99+' : notificationCount}
                </Badge>
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

/**
 * Get time-based greeting
 */
function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) {
    return 'Good morning';
  }
  if (hour < 18) {
    return 'Good afternoon';
  }
  return 'Good evening';
}

const styles = StyleSheet.create({
  avatar: {
    backgroundColor: COLORS.lightPurple,
  },
  avatarContainer: {
    marginRight: 12,
  },
  avatarLabel: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  avatarText: {
    backgroundColor: COLORS.white,
  },
  backButton: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    marginRight: 8,
    width: 40,
  },
  centerSection: {
    flex: 1,
    justifyContent: 'center',
  },
  container: {
    backgroundColor: COLORS.primary,
    elevation: 4,
    paddingBottom: 12,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  content: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 48,
  },
  greetingContainer: {
    flex: 1,
  },
  greetingText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '400',
  },
  iconButton: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    marginLeft: 4,
    width: 40,
  },
  leftSection: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  notificationBadge: {
    backgroundColor: COLORS.badge,
    position: 'absolute',
    right: 2,
    top: 2,
  },
  notificationButton: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    marginLeft: 4,
    position: 'relative',
    width: 40,
  },
  rightSection: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  searchContainer: {
    alignItems: 'center',
    backgroundColor: COLORS.searchBg,
    borderRadius: 20,
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 10 : 6,
  },
  searchContainerFocused: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    color: COLORS.searchText,
    flex: 1,
    fontSize: 15,
    padding: 0,
  },
  subtitleText: {
    color: COLORS.placeholder,
    fontSize: 13,
    marginTop: 2,
  },
  title: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '700',
  },
  userName: {
    fontWeight: '700',
  },
});
