import { api } from './api';
import { User } from '@/types';
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

/**
 * User profile update request
 */
export interface UpdateProfileRequest {
  fullName?: string;
  firstName?: string;
  lastName?: string;
  bio?: string;
  phoneNumber?: string;
  timezone?: string;
  language?: string;
  currentLevel?: string;
  learningGoal?: string;
}

/**
 * Avatar upload response
 */
export interface AvatarUploadResponse {
  avatarUrl: string;
  message?: string;
}

/**
 * 👤 User Service
 * - Profile CRUD operations
 * - Avatar upload/delete
 * - User preferences
 */
export const userService = {
  /**
   * Get current user profile
   * @returns User profile data
   */
  async getProfile(): Promise<User> {
    const response = await api.get<User>('/users/profile');
    return response.data;
  },

  /**
   * Update user profile
   * @param data - Partial user data to update
   * @returns Updated user profile
   */
  async updateProfile(data: UpdateProfileRequest): Promise<User> {
    const response = await api.put<User>('/users/profile', data);
    return response.data;
  },

  /**
   * Upload avatar image
   * @param imageUri - Local image URI from image picker
   * @returns Upload response with new avatar URL
   */
  async uploadAvatar(imageUri: string): Promise<AvatarUploadResponse> {
    // Create form data for multipart upload
    const formData = new FormData();

    // Get file extension from URI
    const uriParts = imageUri.split('.');
    const fileExtension = uriParts[uriParts.length - 1].toLowerCase();

    // Determine mime type
    let mimeType = 'image/jpeg';
    if (fileExtension === 'png') {
      mimeType = 'image/png';
    } else if (fileExtension === 'gif') {
      mimeType = 'image/gif';
    } else if (fileExtension === 'webp') {
      mimeType = 'image/webp';
    }

    // Create file object for form data
    const fileName = `avatar_${Date.now()}.${fileExtension}`;

    // Append file to form data
    // React Native requires this specific format for file uploads
    formData.append('file', {
      uri: Platform.OS === 'ios' ? imageUri.replace('file://', '') : imageUri,
      type: mimeType,
      name: fileName,
    } as unknown as Blob);

    const response = await api.post<AvatarUploadResponse>('/users/profile/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  },

  /**
   * Delete avatar image
   * @returns void
   */
  async deleteAvatar(): Promise<void> {
    await api.delete('/users/profile/avatar');
  },

  /**
   * Request camera/gallery permission
   * @returns Permission granted status
   */
  async requestMediaLibraryPermission(): Promise<boolean> {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    return status === 'granted';
  },

  /**
   * Request camera permission
   * @returns Permission granted status
   */
  async requestCameraPermission(): Promise<boolean> {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    return status === 'granted';
  },

  /**
   * Pick image from gallery
   * @returns Image URI or null if cancelled
   */
  async pickImageFromGallery(): Promise<string | null> {
    const hasPermission = await this.requestMediaLibraryPermission();
    if (!hasPermission) {
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    return result.assets[0].uri;
  },

  /**
   * Take photo with camera
   * @returns Image URI or null if cancelled
   */
  async takePhoto(): Promise<string | null> {
    const hasPermission = await this.requestCameraPermission();
    if (!hasPermission) {
      return null;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    return result.assets[0].uri;
  },
};
