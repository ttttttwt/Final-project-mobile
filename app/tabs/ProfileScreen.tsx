import React from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Title, Text, Button, Avatar, Card, Divider } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuthStore } from '../../store/authStore';
import CustomHeader from '../../components/CustomHeader';

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();

  // Get user initials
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
      onPress: () => Alert.alert('Coming Soon', 'Edit profile feature coming soon!'),
    },
    {
      icon: 'cog',
      label: 'Settings',
      onPress: () => Alert.alert('Coming Soon', 'Settings feature coming soon!'),
    },
    {
      icon: 'bell-outline',
      label: 'Notifications',
      onPress: () => Alert.alert('Coming Soon', 'Notifications feature coming soon!'),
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
          onPress: () => Alert.alert('Coming Soon', 'Settings feature coming soon!'),
          accessibilityLabel: 'Settings',
        }}
      />

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Card */}
        <Card style={styles.profileCard}>
          <Card.Content style={styles.profileContent}>
            {user?.avatarUrl ? (
              <Avatar.Image size={100} source={{ uri: user.avatarUrl }} style={styles.avatar} />
            ) : (
              <Avatar.Text
                size={100}
                label={getInitials(user?.fullName)}
                style={styles.avatarText}
                labelStyle={styles.avatarLabel}
              />
            )}
            <Title style={styles.name}>{user?.fullName || 'User'}</Title>
            <Text style={styles.email}>{user?.email}</Text>

            {/* Stats Row */}
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>0</Text>
                <Text style={styles.statLabel}>Courses</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>0</Text>
                <Text style={styles.statLabel}>Lessons</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>0</Text>
                <Text style={styles.statLabel}>Hours</Text>
              </View>
            </View>
          </Card.Content>
        </Card>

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
  avatar: {
    backgroundColor: '#e8e0f0',
  },
  avatarLabel: {
    color: '#6200ee',
    fontSize: 36,
    fontWeight: '700',
  },
  avatarText: {
    backgroundColor: '#e8e0f0',
  },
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
