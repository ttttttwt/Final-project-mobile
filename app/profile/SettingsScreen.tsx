import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Text, Switch, Card, Divider, Button, Snackbar } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CustomHeader from '../../components/CustomHeader';
import { useAuthStore } from '../../store/authStore';
import { useNetwork } from '../../components/NetworkProvider';

// ==================== TYPES ====================

interface NotificationSettings {
  pushEnabled: boolean;
  studyReminders: boolean;
  achievements: boolean;
  courseUpdates: boolean;
  weeklyReport: boolean;
}

interface AppSettings {
  autoPlayAudio: boolean;
  showTranscripts: boolean;
  downloadOnWifi: boolean;
}

const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  pushEnabled: true,
  studyReminders: true,
  achievements: true,
  courseUpdates: true,
  weeklyReport: false,
};

const DEFAULT_APP_SETTINGS: AppSettings = {
  autoPlayAudio: true,
  showTranscripts: true,
  downloadOnWifi: true,
};

const STORAGE_KEYS = {
  NOTIFICATION_SETTINGS: '@lexia/notification_settings',
  APP_SETTINGS: '@lexia/app_settings',
};

// ==================== SETTING ITEM COMPONENT ====================

interface SettingItemProps {
  icon: string;
  title: string;
  description?: string;
  value?: boolean;
  onToggle?: (value: boolean) => void;
  onPress?: () => void;
  showArrow?: boolean;
  disabled?: boolean;
}

function SettingItem({
  icon,
  title,
  description,
  value,
  onToggle,
  onPress,
  showArrow = false,
  disabled = false,
}: SettingItemProps) {
  const content = (
    <View style={[styles.settingItem, disabled && styles.disabledItem]}>
      <MaterialCommunityIcons
        name={icon}
        size={24}
        color={disabled ? '#cccccc' : '#6200ee'}
        style={styles.settingIcon}
      />
      <View style={styles.settingContent}>
        <Text style={[styles.settingTitle, disabled && styles.disabledText]}>{title}</Text>
        {description && (
          <Text style={[styles.settingDescription, disabled && styles.disabledText]}>
            {description}
          </Text>
        )}
      </View>
      {onToggle !== undefined && (
        <Switch value={value} onValueChange={onToggle} color="#6200ee" disabled={disabled} />
      )}
      {showArrow && (
        <MaterialCommunityIcons
          name="chevron-right"
          size={24}
          color={disabled ? '#cccccc' : '#999999'}
        />
      )}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={title}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return content;
}

// ==================== MAIN COMPONENT ====================

export default function SettingsScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { logout } = useAuthStore();
  const { isConnected } = useNetwork();

  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>(
    DEFAULT_NOTIFICATION_SETTINGS
  );
  const [appSettings, setAppSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [isSaving, setIsSaving] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  // Load settings from AsyncStorage
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const [notifData, appData] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.NOTIFICATION_SETTINGS),
        AsyncStorage.getItem(STORAGE_KEYS.APP_SETTINGS),
      ]);

      if (notifData) {
        setNotificationSettings(JSON.parse(notifData));
      }
      if (appData) {
        setAppSettings(JSON.parse(appData));
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  const saveSettings = useCallback(async () => {
    setIsSaving(true);
    try {
      await Promise.all([
        AsyncStorage.setItem(
          STORAGE_KEYS.NOTIFICATION_SETTINGS,
          JSON.stringify(notificationSettings)
        ),
        AsyncStorage.setItem(STORAGE_KEYS.APP_SETTINGS, JSON.stringify(appSettings)),
      ]);
      setSnackbarMessage('Settings saved');
      setSnackbarVisible(true);
    } catch (error) {
      console.error('Failed to save settings:', error);
      setSnackbarMessage('Failed to save settings');
      setSnackbarVisible(true);
    } finally {
      setIsSaving(false);
    }
  }, [notificationSettings, appSettings]);

  // Auto-save when settings change
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      saveSettings();
    }, 1000);

    return () => clearTimeout(timeoutId);
  }, [notificationSettings, appSettings, saveSettings]);

  const updateNotificationSetting = (key: keyof NotificationSettings, value: boolean) => {
    setNotificationSettings((prev) => ({ ...prev, [key]: value }));
  };

  const updateAppSetting = (key: keyof AppSettings, value: boolean) => {
    setAppSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleClearCache = () => {
    Alert.alert(
      'Clear Cache',
      'This will clear downloaded lessons and cached images. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              // Clear specific cache keys (not auth tokens)
              await AsyncStorage.multiRemove([
                '@lexia/cached_courses',
                '@lexia/cached_lessons',
                '@lexia/offline_queue',
              ]);
              setSnackbarMessage('Cache cleared');
              setSnackbarVisible(true);
            } catch (error) {
              console.error('Failed to clear cache:', error);
            }
          },
        },
      ]
    );
  };

  const handleResetSettings = () => {
    Alert.alert('Reset Settings', 'This will reset all settings to default values. Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: async () => {
          setNotificationSettings(DEFAULT_NOTIFICATION_SETTINGS);
          setAppSettings(DEFAULT_APP_SETTINGS);
          setSnackbarMessage('Settings reset to defaults');
          setSnackbarVisible(true);
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This action cannot be undone. All your data will be permanently deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            Alert.alert('Confirm Delete', 'Type DELETE to confirm account deletion.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'I understand',
                onPress: () => {
                  // In production, this would call a backend API
                  setSnackbarMessage('Account deletion is not available in this version');
                  setSnackbarVisible(true);
                },
              },
            ]);
          },
        },
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: () => logout(),
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <CustomHeader title="Settings" showBack onBack={() => navigation.goBack()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Notifications Section */}
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Notifications</Text>

          <SettingItem
            icon="bell"
            title="Push Notifications"
            description="Receive notifications on your device"
            value={notificationSettings.pushEnabled}
            onToggle={(value) => updateNotificationSetting('pushEnabled', value)}
          />
          <Divider />

          <SettingItem
            icon="alarm"
            title="Study Reminders"
            description="Daily reminders to maintain your streak"
            value={notificationSettings.studyReminders}
            onToggle={(value) => updateNotificationSetting('studyReminders', value)}
            disabled={!notificationSettings.pushEnabled}
          />
          <Divider />

          <SettingItem
            icon="trophy"
            title="Achievements"
            description="Get notified when you unlock achievements"
            value={notificationSettings.achievements}
            onToggle={(value) => updateNotificationSetting('achievements', value)}
            disabled={!notificationSettings.pushEnabled}
          />
          <Divider />

          <SettingItem
            icon="book-open"
            title="Course Updates"
            description="New lessons and content updates"
            value={notificationSettings.courseUpdates}
            onToggle={(value) => updateNotificationSetting('courseUpdates', value)}
            disabled={!notificationSettings.pushEnabled}
          />
          <Divider />

          <SettingItem
            icon="chart-bar"
            title="Weekly Report"
            description="Summary of your weekly progress"
            value={notificationSettings.weeklyReport}
            onToggle={(value) => updateNotificationSetting('weeklyReport', value)}
            disabled={!notificationSettings.pushEnabled}
          />
        </Card>

        {/* Learning Section */}
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Learning</Text>

          <SettingItem
            icon="play-circle"
            title="Auto-play Audio"
            description="Automatically play audio in listening lessons"
            value={appSettings.autoPlayAudio}
            onToggle={(value) => updateAppSetting('autoPlayAudio', value)}
          />
          <Divider />

          <SettingItem
            icon="closed-caption"
            title="Show Transcripts"
            description="Display transcripts by default"
            value={appSettings.showTranscripts}
            onToggle={(value) => updateAppSetting('showTranscripts', value)}
          />
          <Divider />

          <SettingItem
            icon="wifi"
            title="Download on Wi-Fi Only"
            description="Only download lessons when connected to Wi-Fi"
            value={appSettings.downloadOnWifi}
            onToggle={(value) => updateAppSetting('downloadOnWifi', value)}
          />
        </Card>

        {/* Storage Section */}
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Storage</Text>

          <SettingItem
            icon="broom"
            title="Clear Cache"
            description="Free up storage by clearing cached data"
            onPress={handleClearCache}
            showArrow
          />
          <Divider />

          <SettingItem
            icon="download"
            title="Downloaded Lessons"
            description="Manage offline lessons"
            onPress={() =>
              Alert.alert('Coming Soon', 'Downloaded lessons management will be available soon.')
            }
            showArrow
          />
        </Card>

        {/* Account Section */}
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Account</Text>

          <SettingItem
            icon="refresh"
            title="Reset Settings"
            description="Restore all settings to defaults"
            onPress={handleResetSettings}
            showArrow
          />
          <Divider />

          <SettingItem
            icon="account-remove"
            title="Delete Account"
            description="Permanently delete your account and data"
            onPress={handleDeleteAccount}
            showArrow
          />
        </Card>

        {/* About Section */}
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>About</Text>

          <SettingItem
            icon="information"
            title="App Version"
            description="1.0.0 (Build 1)"
            showArrow={false}
          />
          <Divider />

          <SettingItem
            icon="file-document"
            title="Terms of Service"
            onPress={() => Alert.alert('Terms', 'Terms of Service will open in browser.')}
            showArrow
          />
          <Divider />

          <SettingItem
            icon="shield-check"
            title="Privacy Policy"
            onPress={() => Alert.alert('Privacy', 'Privacy Policy will open in browser.')}
            showArrow
          />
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

        {/* Network Status */}
        {!isConnected && (
          <View style={styles.offlineNotice}>
            <MaterialCommunityIcons name="wifi-off" size={16} color="#f57c00" />
            <Text style={styles.offlineText}>You're offline. Some features may be limited.</Text>
          </View>
        )}
      </ScrollView>

      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={2000}
      >
        {snackbarMessage}
      </Snackbar>
    </View>
  );
}

// ==================== STYLES ====================

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    elevation: 2,
    marginBottom: 16,
    overflow: 'hidden',
  },
  container: {
    backgroundColor: '#f5f5f5',
    flex: 1,
  },
  disabledItem: {
    opacity: 0.5,
  },
  disabledText: {
    color: '#cccccc',
  },
  logoutButton: {
    borderColor: '#d32f2f',
    borderRadius: 24,
    marginTop: 8,
  },
  logoutLabel: {
    color: '#d32f2f',
    fontSize: 16,
    fontWeight: '600',
  },
  offlineNotice: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
    paddingHorizontal: 16,
  },
  offlineText: {
    color: '#f57c00',
    fontSize: 12,
    marginLeft: 8,
  },
  scrollContent: {
    padding: 16,
  },
  scrollView: {
    flex: 1,
  },
  sectionTitle: {
    color: '#6200ee',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginLeft: 16,
    marginTop: 16,
  },
  settingContent: {
    flex: 1,
    marginRight: 12,
  },
  settingDescription: {
    color: '#888888',
    fontSize: 12,
    marginTop: 2,
  },
  settingIcon: {
    marginRight: 16,
  },
  settingItem: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  settingTitle: {
    fontSize: 16,
  },
});
