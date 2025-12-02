import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Title, Text, Button, Card, Divider, ActivityIndicator } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuthStore } from '../../store/authStore';
import CustomHeader from '../../components/CustomHeader';
import { AvatarUpload } from '../../components/profile';
import { SyncIndicator } from '../../components/SyncIndicator';
import { useNetwork } from '../../components/NetworkProvider';
import { enrollmentService } from '../../services/enrollmentService';
import { progressService } from '../../services/progressService';
import type { User } from '../../types';
import type { RootStackParamList } from '../../types/navigation';

type ProfileNavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface ProfileStats {
  enrolledCourses: number;
  completedLessons: number;
  totalHours: number;
}

export default function ProfileScreen() {
  const navigation = useNavigation<ProfileNavigationProp>();
  const { user, logout, setUser } = useAuthStore();
  const { isConnected } = useNetwork();

  const [stats, setStats] = useState<ProfileStats>({
    enrolledCourses: 0,
    completedLessons: 0,
    totalHours: 0,
  });
  const [isLoadingStats, setIsLoadingStats] = useState(false);

  /**
   * Fetch user stats from API
   */
  const fetchStats = useCallback(async () => {
    if (!isConnected) return;

    setIsLoadingStats(true);
    try {
      // Fetch enrollments and progress in parallel
      const [enrollments, overallProgress] = await Promise.all([
        enrollmentService.getMyEnrollments({ page: 0, size: 100 }),
        progressService.getOverallProgress(),
      ]);

      const enrolledCourses = enrollments.content?.length || 0;

      // Calculate completed lessons from overall progress
      const completedLessons = overallProgress.reduce(
        (sum, course) => sum + (course.completedLessons || 0),
        0
      );

      // Estimate hours (assuming 10 minutes per completed lesson)
      const totalHours = Math.round((completedLessons * 10) / 60);

      setStats({
        enrolledCourses,
        completedLessons,
        totalHours,
      });
    } catch (error) {
      console.error('Failed to fetch profile stats:', error);
    } finally {
      setIsLoadingStats(false);
    }
  }, [isConnected]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  /**
   * Handle avatar update - update user in auth store
   */
  const handleAvatarUpdate = useCallback(
    (updatedUser: User) => {
      setUser(updatedUser);
    },
    [setUser]
  );

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: () => logout(),
        },
      ],
      { cancelable: true }
    );
  };

  // Menu items
  const menuItems = [
    {
      icon: 'account-edit',
      label: 'Edit Profile',
      onPress: () => navigation.navigate('EditProfile'),
    },
    {
      icon: 'cog',
      label: 'Settings',
      onPress: () => navigation.navigate('Settings'),
    },
    {
      icon: 'bell-outline',
      label: 'Notifications',
      onPress: () => navigation.navigate('Notifications'),
    },
    {
      icon: 'help-circle-outline',
      label: 'Help & Support',
      onPress: () => Alert.alert('Coming Soon', 'Help & Support feature coming soon!'),
    },
    {
      icon: 'information-outline',
      label: 'About',
      onPress: () => Alert.alert('LEXIA', 'Version 1.0.0\nAI English Learning Platform'),
    },
  ];

  return (
    <View style={styles.container}>
      {/* Custom Header */}
      <CustomHeader
        title="Profile"
        showNotifications={false}
        rightAction={{
          icon: 'cog-outline',
          onPress: () => navigation.navigate('Settings'),
          accessibilityLabel: 'Settings',
        }}
      />

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Card */}
        <Card style={styles.profileCard}>
          <Card.Content style={styles.profileContent}>
            {/* Avatar Upload Component */}
            <AvatarUpload
              currentAvatarUrl={user?.avatarUrl}
              userName={user?.fullName || 'User'}
              size={120}
              onAvatarUpdate={handleAvatarUpdate}
            />

            <Title style={styles.name}>{user?.fullName || 'User'}</Title>
            <Text style={styles.email}>{user?.email}</Text>

            {/* Stats Row */}
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                {isLoadingStats ? (
                  <ActivityIndicator size="small" color="#6200ee" />
                ) : (
                  <Text style={styles.statValue}>{stats.enrolledCourses}</Text>
                )}
                <Text style={styles.statLabel}>Courses</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                {isLoadingStats ? (
                  <ActivityIndicator size="small" color="#6200ee" />
                ) : (
                  <Text style={styles.statValue}>{stats.completedLessons}</Text>
                )}
                <Text style={styles.statLabel}>Lessons</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                {isLoadingStats ? (
                  <ActivityIndicator size="small" color="#6200ee" />
                ) : (
                  <Text style={styles.statValue}>{stats.totalHours}</Text>
                )}
                <Text style={styles.statLabel}>Hours</Text>
              </View>
            </View>
          </Card.Content>
        </Card>

        {/* Sync Indicator - shows pending offline changes */}
        <SyncIndicator variant="full" />

        {/* Menu Items */}
        <Card style={styles.menuCard}>
          {menuItems.map((item, index) => (
            <React.Fragment key={item.label}>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={item.onPress}
                accessibilityRole="button"
                accessibilityLabel={item.label}
              >
                <MaterialCommunityIcons
                  name={item.icon}
                  size={24}
                  color="#6200ee"
                  style={styles.menuIcon}
                />
                <Text style={styles.menuLabel}>{item.label}</Text>
                <MaterialCommunityIcons name="chevron-right" size={24} color="#cccccc" />
              </TouchableOpacity>
              {index < menuItems.length - 1 && <Divider />}
            </React.Fragment>
          ))}
        </Card>

        {/* Logout Button */}
        <Button
          mode="outlined"
          onPress={handleLogout}
          style={styles.logoutButton}
          labelStyle={styles.logoutLabel}
          icon="logout"
        >
          Logout
        </Button>

        {/* App Version */}
        <Text style={styles.version}>LEXIA v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f5f5f5',
    flex: 1,
  },
  email: {
    color: '#888888',
    fontSize: 14,
    marginTop: 4,
  },
  logoutButton: {
    borderColor: '#d32f2f',
    borderRadius: 24,
    marginHorizontal: 16,
    marginTop: 24,
  },
  logoutLabel: {
    color: '#d32f2f',
    fontSize: 16,
    fontWeight: '600',
  },
  menuCard: {
    borderRadius: 12,
    elevation: 2,
    marginHorizontal: 16,
    marginTop: 16,
  },
  menuIcon: {
    marginRight: 16,
  },
  menuItem: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  menuLabel: {
    flex: 1,
    fontSize: 16,
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 16,
  },
  profileCard: {
    borderRadius: 12,
    elevation: 2,
    marginHorizontal: 16,
    marginTop: 16,
  },
  profileContent: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  statDivider: {
    backgroundColor: '#e0e0e0',
    height: 30,
    width: 1,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statLabel: {
    color: '#888888',
    fontSize: 12,
    marginTop: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  statsRow: {
    borderTopColor: '#f0f0f0',
    borderTopWidth: 1,
    flexDirection: 'row',
    marginTop: 24,
    paddingTop: 16,
    width: '100%',
  },
  version: {
    color: '#aaaaaa',
    fontSize: 12,
    marginBottom: 32,
    marginTop: 16,
    textAlign: 'center',
  },
});
