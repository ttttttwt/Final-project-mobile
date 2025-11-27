/**
 * 🎨 Custom Tab Bar Component
 * - Smooth animated transitions between tabs
 * - Badge support for notifications
 * - Haptic feedback on tab press
 * - Material Design styling with LEXIA purple theme
 *
 * @component
 */

import React, { useEffect, useRef } from 'react';
import { View, TouchableOpacity, StyleSheet, Animated, Platform, Vibration } from 'react-native';
import { Badge } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

// Tab configuration with icons and labels
const TAB_CONFIG: Record<
  string,
  {
    icon: string;
    iconOutline: string;
    label: string;
  }
> = {
  Home: {
    icon: 'home',
    iconOutline: 'home-outline',
    label: 'Home',
  },
  Courses: {
    icon: 'book-open-page-variant',
    iconOutline: 'book-open-page-variant-outline',
    label: 'Courses',
  },
  Progress: {
    icon: 'chart-line',
    iconOutline: 'chart-line',
    label: 'Progress',
  },
  Profile: {
    icon: 'account-circle',
    iconOutline: 'account-circle-outline',
    label: 'Profile',
  },
};

// Colors
const COLORS = {
  primary: '#6200ee',
  inactive: '#757575',
  background: '#ffffff',
  border: '#e0e0e0',
  badge: '#f44336',
  ripple: 'rgba(98, 0, 238, 0.1)',
};

interface TabItemProps {
  route: {
    key: string;
    name: string;
  };
  index: number;
  isFocused: boolean;
  onPress: () => void;
  onLongPress: () => void;
  badgeCount?: number;
}

/**
 * 📱 Individual Tab Item with animations
 */
function TabItem({ route, isFocused, onPress, onLongPress, badgeCount }: TabItemProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(isFocused ? 1 : 0.7)).current;

  const config = TAB_CONFIG[route.name] || {
    icon: 'circle',
    iconOutline: 'circle-outline',
    label: route.name,
  };

  useEffect(() => {
    // Animate scale and opacity when focus changes
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: isFocused ? 1.1 : 1,
        friction: 5,
        tension: 100,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: isFocused ? 1 : 0.7,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [isFocused, scaleAnim, opacityAnim]);

  const handlePress = () => {
    // Haptic feedback on press
    if (Platform.OS === 'android') {
      Vibration.vibrate(10);
    }
    // iOS haptic would require expo-haptics, keeping it simple for now

    // Press animation
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: isFocused ? 1.1 : 1,
        friction: 5,
        tension: 100,
        useNativeDriver: true,
      }),
    ]).start();

    onPress();
  };

  const iconName = isFocused ? config.icon : config.iconOutline;
  const color = isFocused ? COLORS.primary : COLORS.inactive;

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={`${config.label} tab${badgeCount ? `, ${badgeCount} notifications` : ''}`}
      onPress={handlePress}
      onLongPress={onLongPress}
      style={styles.tabItem}
      activeOpacity={0.7}
    >
      <Animated.View
        style={[
          styles.iconContainer,
          {
            transform: [{ scale: scaleAnim }],
            opacity: opacityAnim,
          },
        ]}
      >
        <MaterialCommunityIcons name={iconName} size={24} color={color} />
        {/* Badge */}
        {badgeCount !== undefined && badgeCount > 0 && (
          <Badge style={styles.badge} size={16}>
            {badgeCount > 99 ? '99+' : badgeCount}
          </Badge>
        )}
      </Animated.View>
      <Animated.Text
        style={[
          styles.label,
          {
            color,
            opacity: opacityAnim,
          },
          isFocused ? styles.labelFocused : styles.labelUnfocused,
        ]}
      >
        {config.label}
      </Animated.Text>
      {/* Active indicator line */}
      {isFocused && <View style={styles.activeIndicator} />}
    </TouchableOpacity>
  );
}

/**
 * 🧭 Custom Tab Bar Component
 */
export default function CustomTabBar({
  state,
  descriptors: _descriptors,
  navigation,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  // Mock badge counts - in production, get from store/context
  const badgeCounts: Record<string, number> = {
    Home: 0, // No notifications
    Courses: 0,
    Progress: 0,
    Profile: 0,
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        const onLongPress = () => {
          navigation.emit({
            type: 'tabLongPress',
            target: route.key,
          });
        };

        return (
          <TabItem
            key={route.key}
            route={route}
            index={index}
            isFocused={isFocused}
            onPress={onPress}
            onLongPress={onLongPress}
            badgeCount={badgeCounts[route.name]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  activeIndicator: {
    backgroundColor: COLORS.primary,
    borderRadius: 2,
    height: 3,
    marginTop: 4,
    width: 24,
  },
  badge: {
    backgroundColor: COLORS.badge,
    position: 'absolute',
    right: -8,
    top: -4,
  },
  container: {
    backgroundColor: COLORS.background,
    borderTopColor: COLORS.border,
    borderTopWidth: 1,
    elevation: 8,
    flexDirection: 'row',
    paddingTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  iconContainer: {
    position: 'relative',
  },
  label: {
    fontSize: 11,
    marginTop: 2,
  },
  labelFocused: {
    fontWeight: '700',
  },
  labelUnfocused: {
    fontWeight: '500',
  },
  tabItem: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    minHeight: 50,
    paddingVertical: 4,
  },
});
