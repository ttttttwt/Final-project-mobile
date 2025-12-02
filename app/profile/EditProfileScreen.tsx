import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TouchableOpacity,
  Modal,
  FlatList,
} from 'react-native';
import { Text, TextInput, Button, HelperText, Snackbar, Divider } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import CustomHeader from '../../components/CustomHeader';
import { useAuthStore } from '../../store/authStore';
import { userService } from '../../services/userService';
import { useNetwork } from '../../components/NetworkProvider';

// ==================== VALIDATION SCHEMA ====================

const profileSchema = z.object({
  fullName: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(50, 'Name must be less than 50 characters')
    .regex(/^[a-zA-Z\s]+$/, 'Name can only contain letters and spaces'),
  bio: z.string().max(500, 'Bio must be less than 500 characters').optional().nullable(),
  phoneNumber: z
    .string()
    .regex(/^[+]?[0-9\s-()]*$/, 'Invalid phone number format')
    .optional()
    .nullable()
    .or(z.literal('')),
  timezone: z.string().optional().nullable(),
  language: z.string().optional().nullable(),
  currentLevel: z.string().optional().nullable(),
  learningGoal: z.string().max(200, 'Goal must be less than 200 characters').optional().nullable(),
});

type ProfileFormData = z.infer<typeof profileSchema>;

// ==================== CONSTANTS ====================

const CEFR_LEVELS = [
  { label: 'Select your level', value: '' },
  { label: 'A1 - Beginner', value: 'A1' },
  { label: 'A2 - Elementary', value: 'A2' },
  { label: 'B1 - Intermediate', value: 'B1' },
  { label: 'B2 - Upper Intermediate', value: 'B2' },
  { label: 'C1 - Advanced', value: 'C1' },
  { label: 'C2 - Proficiency', value: 'C2' },
];

const LANGUAGES = [
  { label: 'Select language', value: '' },
  { label: 'English', value: 'en' },
  { label: 'Vietnamese', value: 'vi' },
  { label: 'Spanish', value: 'es' },
  { label: 'French', value: 'fr' },
  { label: 'German', value: 'de' },
  { label: 'Japanese', value: 'ja' },
  { label: 'Korean', value: 'ko' },
  { label: 'Chinese', value: 'zh' },
];

const TIMEZONES = [
  { label: 'Select timezone', value: '' },
  { label: 'UTC-08:00 (Pacific)', value: 'America/Los_Angeles' },
  { label: 'UTC-05:00 (Eastern)', value: 'America/New_York' },
  { label: 'UTC+00:00 (London)', value: 'Europe/London' },
  { label: 'UTC+01:00 (Paris)', value: 'Europe/Paris' },
  { label: 'UTC+07:00 (Vietnam)', value: 'Asia/Ho_Chi_Minh' },
  { label: 'UTC+08:00 (Singapore)', value: 'Asia/Singapore' },
  { label: 'UTC+09:00 (Tokyo)', value: 'Asia/Tokyo' },
  { label: 'UTC+10:00 (Sydney)', value: 'Australia/Sydney' },
];

// ==================== SELECTOR MODAL COMPONENT ====================

interface SelectorOption {
  label: string;
  value: string;
}

interface SelectorModalProps {
  visible: boolean;
  title: string;
  options: SelectorOption[];
  selectedValue: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}

function SelectorModal({
  visible,
  title,
  options,
  selectedValue,
  onSelect,
  onClose,
}: SelectorModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={selectorStyles.overlay}>
        <View style={[selectorStyles.container, { paddingBottom: insets.bottom }]}>
          <View style={selectorStyles.header}>
            <Text style={selectorStyles.title}>{title}</Text>
            <TouchableOpacity onPress={onClose} accessibilityLabel="Close">
              <MaterialCommunityIcons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>
          <FlatList
            data={options}
            keyExtractor={(item) => item.value}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={selectorStyles.option}
                onPress={() => {
                  onSelect(item.value);
                  onClose();
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected: item.value === selectedValue }}
              >
                <Text
                  style={[
                    selectorStyles.optionText,
                    item.value === selectedValue && selectorStyles.selectedText,
                  ]}
                >
                  {item.label}
                </Text>
                {item.value === selectedValue && (
                  <MaterialCommunityIcons name="check" size={24} color="#6200ee" />
                )}
              </TouchableOpacity>
            )}
          />
        </View>
      </View>
    </Modal>
  );
}

const selectorStyles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '70%',
  },
  header: {
    alignItems: 'center',
    borderBottomColor: '#e0e0e0',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
  },
  option: {
    alignItems: 'center',
    borderBottomColor: '#f0f0f0',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
  },
  optionText: {
    color: '#333',
    fontSize: 16,
  },
  overlay: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    flex: 1,
    justifyContent: 'flex-end',
  },
  selectedText: {
    color: '#6200ee',
    fontWeight: '600',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
});

// ==================== SELECTOR FIELD COMPONENT ====================

interface SelectorFieldProps {
  label: string;
  value: string;
  options: SelectorOption[];
  icon: string;
  onPress: () => void;
}

function SelectorField({ label, value, options, icon, onPress }: SelectorFieldProps) {
  const selectedOption = options.find((opt) => opt.value === value);
  const displayText = selectedOption?.label || 'Select...';

  return (
    <View style={styles.inputContainer}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity
        style={styles.selectorButton}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Select ${label}`}
      >
        <MaterialCommunityIcons name={icon} size={20} color="#6200ee" style={styles.selectorIcon} />
        <Text style={[styles.selectorText, !value && styles.placeholderText]}>{displayText}</Text>
        <MaterialCommunityIcons name="chevron-down" size={24} color="#666" />
      </TouchableOpacity>
    </View>
  );
}

// ==================== MAIN COMPONENT ====================

export default function EditProfileScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { user, setUser } = useAuthStore();
  const { isConnected } = useNetwork();

  const [isLoading, setIsLoading] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  // Selector modal states
  const [levelModalVisible, setLevelModalVisible] = useState(false);
  const [languageModalVisible, setLanguageModalVisible] = useState(false);
  const [timezoneModalVisible, setTimezoneModalVisible] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isDirty },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName || '',
      bio: user?.bio || '',
      phoneNumber: user?.phoneNumber || '',
      timezone: user?.timezone || '',
      language: user?.language || '',
      currentLevel: user?.currentLevel || '',
      learningGoal: user?.learningGoal || '',
    },
  });

  const watchedLevel = watch('currentLevel');
  const watchedLanguage = watch('language');
  const watchedTimezone = watch('timezone');

  // Reset form when user changes
  useEffect(() => {
    if (user) {
      reset({
        fullName: user.fullName || '',
        bio: user.bio || '',
        phoneNumber: user.phoneNumber || '',
        timezone: user.timezone || '',
        language: user.language || '',
        currentLevel: user.currentLevel || '',
        learningGoal: user.learningGoal || '',
      });
    }
  }, [user, reset]);

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
    setSnackbarVisible(true);
  };

  const onSubmit = async (data: ProfileFormData) => {
    if (!isConnected) {
      Alert.alert('Offline', 'Please connect to the internet to update your profile.');
      return;
    }

    setIsLoading(true);
    try {
      const updatedUser = await userService.updateProfile({
        fullName: data.fullName,
        bio: data.bio || undefined,
        phoneNumber: data.phoneNumber || undefined,
        timezone: data.timezone || undefined,
        language: data.language || undefined,
        currentLevel: data.currentLevel || undefined,
        learningGoal: data.learningGoal || undefined,
      });

      setUser(updatedUser);
      showSnackbar('Profile updated successfully!');

      // Navigate back after short delay
      setTimeout(() => {
        navigation.goBack();
      }, 1000);
    } catch (error) {
      console.error('Failed to update profile:', error);
      showSnackbar('Failed to update profile. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    if (isDirty) {
      Alert.alert(
        'Discard Changes',
        'You have unsaved changes. Are you sure you want to discard them?',
        [
          { text: 'Keep Editing', style: 'cancel' },
          { text: 'Discard', style: 'destructive', onPress: () => navigation.goBack() },
        ]
      );
    } else {
      navigation.goBack();
    }
  };

  return (
    <View style={styles.container}>
      <CustomHeader title="Edit Profile" showBack onBack={handleCancel} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex1}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Personal Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Personal Information</Text>

            {/* Full Name */}
            <Controller
              control={control}
              name="fullName"
              render={({ field: { onChange, onBlur, value } }) => (
                <View style={styles.inputContainer}>
                  <TextInput
                    label="Full Name *"
                    mode="outlined"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={!!errors.fullName}
                    left={<TextInput.Icon icon="account" />}
                    style={styles.input}
                  />
                  {errors.fullName && (
                    <HelperText type="error" visible>
                      {errors.fullName.message}
                    </HelperText>
                  )}
                </View>
              )}
            />

            {/* Bio */}
            <Controller
              control={control}
              name="bio"
              render={({ field: { onChange, onBlur, value } }) => (
                <View style={styles.inputContainer}>
                  <TextInput
                    label="Bio"
                    mode="outlined"
                    value={value || ''}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={!!errors.bio}
                    multiline
                    numberOfLines={3}
                    left={<TextInput.Icon icon="text" />}
                    style={styles.input}
                  />
                  {errors.bio && (
                    <HelperText type="error" visible>
                      {errors.bio.message}
                    </HelperText>
                  )}
                </View>
              )}
            />

            {/* Phone Number */}
            <Controller
              control={control}
              name="phoneNumber"
              render={({ field: { onChange, onBlur, value } }) => (
                <View style={styles.inputContainer}>
                  <TextInput
                    label="Phone Number"
                    mode="outlined"
                    value={value || ''}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={!!errors.phoneNumber}
                    keyboardType="phone-pad"
                    left={<TextInput.Icon icon="phone" />}
                    style={styles.input}
                  />
                  {errors.phoneNumber && (
                    <HelperText type="error" visible>
                      {errors.phoneNumber.message}
                    </HelperText>
                  )}
                </View>
              )}
            />
          </View>

          <Divider style={styles.divider} />

          {/* Learning Preferences */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Learning Preferences</Text>

            {/* Current Level */}
            <SelectorField
              label="Current CEFR Level"
              value={watchedLevel || ''}
              options={CEFR_LEVELS}
              icon="school"
              onPress={() => setLevelModalVisible(true)}
            />

            {/* Learning Goal */}
            <Controller
              control={control}
              name="learningGoal"
              render={({ field: { onChange, onBlur, value } }) => (
                <View style={styles.inputContainer}>
                  <TextInput
                    label="Learning Goal"
                    mode="outlined"
                    value={value || ''}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={!!errors.learningGoal}
                    placeholder="e.g., Pass IELTS 7.0, Business English"
                    left={<TextInput.Icon icon="target" />}
                    style={styles.input}
                  />
                  {errors.learningGoal && (
                    <HelperText type="error" visible>
                      {errors.learningGoal.message}
                    </HelperText>
                  )}
                </View>
              )}
            />
          </View>

          <Divider style={styles.divider} />

          {/* Regional Settings */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Regional Settings</Text>

            {/* Language */}
            <SelectorField
              label="App Language"
              value={watchedLanguage || ''}
              options={LANGUAGES}
              icon="translate"
              onPress={() => setLanguageModalVisible(true)}
            />

            {/* Timezone */}
            <SelectorField
              label="Timezone"
              value={watchedTimezone || ''}
              options={TIMEZONES}
              icon="clock-outline"
              onPress={() => setTimezoneModalVisible(true)}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Save Button - Fixed at bottom */}
      <View style={[styles.buttonContainer, { paddingBottom: insets.bottom + 16 }]}>
        <Button
          mode="contained"
          onPress={handleSubmit(onSubmit)}
          loading={isLoading}
          disabled={isLoading || !isDirty}
          style={styles.saveButton}
          labelStyle={styles.saveButtonLabel}
          icon="content-save"
        >
          {isLoading ? 'Saving...' : 'Save Changes'}
        </Button>
      </View>

      {/* Selector Modals */}
      <SelectorModal
        visible={levelModalVisible}
        title="Select CEFR Level"
        options={CEFR_LEVELS}
        selectedValue={watchedLevel || ''}
        onSelect={(value) => setValue('currentLevel', value, { shouldDirty: true })}
        onClose={() => setLevelModalVisible(false)}
      />

      <SelectorModal
        visible={languageModalVisible}
        title="Select Language"
        options={LANGUAGES}
        selectedValue={watchedLanguage || ''}
        onSelect={(value) => setValue('language', value, { shouldDirty: true })}
        onClose={() => setLanguageModalVisible(false)}
      />

      <SelectorModal
        visible={timezoneModalVisible}
        title="Select Timezone"
        options={TIMEZONES}
        selectedValue={watchedTimezone || ''}
        onSelect={(value) => setValue('timezone', value, { shouldDirty: true })}
        onClose={() => setTimezoneModalVisible(false)}
      />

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

// ==================== STYLES ====================

const styles = StyleSheet.create({
  buttonContainer: {
    backgroundColor: '#ffffff',
    borderTopColor: '#e0e0e0',
    borderTopWidth: 1,
    elevation: 8,
    paddingHorizontal: 16,
    paddingTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  container: {
    backgroundColor: '#f5f5f5',
    flex: 1,
  },
  divider: {
    marginVertical: 16,
  },
  flex1: {
    flex: 1,
  },
  input: {
    backgroundColor: '#ffffff',
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    color: '#666666',
    fontSize: 12,
    marginBottom: 4,
    marginLeft: 4,
  },
  placeholderText: {
    color: '#999999',
  },
  saveButton: {
    backgroundColor: '#6200ee',
    borderRadius: 24,
    paddingVertical: 4,
  },
  saveButtonLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 16,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    marginBottom: 8,
  },
  sectionTitle: {
    color: '#6200ee',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
  },
  selectorButton: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#79747E',
    borderRadius: 4,
    borderWidth: 1,
    flexDirection: 'row',
    minHeight: 56,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  selectorIcon: {
    marginRight: 12,
  },
  selectorText: {
    color: '#333333',
    flex: 1,
    fontSize: 16,
  },
});
