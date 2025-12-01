/**
 * 📁 File Service
 * - API calls for file upload operations
 * - Image picker integration
 * - Supports avatar upload with FormData
 */
import * as ImagePicker from 'expo-image-picker';
import { api } from './api';
import { User } from '@/types';

/** Allowed MIME types for avatar upload */
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];

/** Maximum file size for avatar (5MB) */
const MAX_AVATAR_SIZE = 5 * 1024 * 1024;

/** File upload response from backend */
export interface FileUploadResponse {
  id: string;
  originalFilename: string;
  mimeType: string;
  size: number;
  category: string;
  url: string;
  uploadedAt: string;
}

/** Avatar upload response */
export interface AvatarUploadResponse {
  avatarUrl: string;
}

/** File validation error */
export class FileValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FileValidationError';
  }
}

/** Image picker result with file info */
export interface PickedImage {
  uri: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  width: number;
  height: number;
}

export const fileService = {
  /**
   * Request media library permissions
   * @returns true if permission granted
   */
  requestMediaLibraryPermission: async (): Promise<boolean> => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    return status === 'granted';
  },

  /**
   * Request camera permissions
   * @returns true if permission granted
   */
  requestCameraPermission: async (): Promise<boolean> => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    return status === 'granted';
  },

  /**
   * Pick an image from the device library
   * @returns Picked image info or null if cancelled
   */
  pickImage: async (): Promise<PickedImage | null> => {
    const hasPermission = await fileService.requestMediaLibraryPermission();
    if (!hasPermission) {
      throw new FileValidationError('Media library permission is required to pick an image');
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1], // Square crop for avatar
      quality: 0.8, // Compress to 80% quality
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    const asset = result.assets[0];

    // Get file info
    const fileName = asset.fileName || `avatar_${Date.now()}.jpg`;
    const mimeType = asset.mimeType || 'image/jpeg';
    const fileSize = asset.fileSize || 0;

    return {
      uri: asset.uri,
      fileName,
      mimeType,
      fileSize,
      width: asset.width,
      height: asset.height,
    };
  },

  /**
   * Take a photo with the camera
   * @returns Picked image info or null if cancelled
   */
  takePhoto: async (): Promise<PickedImage | null> => {
    const hasPermission = await fileService.requestCameraPermission();
    if (!hasPermission) {
      throw new FileValidationError('Camera permission is required to take a photo');
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    const asset = result.assets[0];
    const fileName = asset.fileName || `photo_${Date.now()}.jpg`;
    const mimeType = asset.mimeType || 'image/jpeg';
    const fileSize = asset.fileSize || 0;

    return {
      uri: asset.uri,
      fileName,
      mimeType,
      fileSize,
      width: asset.width,
      height: asset.height,
    };
  },

  /**
   * Validate image file before upload
   * @param image - Picked image to validate
   * @throws FileValidationError if validation fails
   */
  validateImage: (image: PickedImage): void => {
    // Check MIME type
    if (!ALLOWED_IMAGE_TYPES.includes(image.mimeType.toLowerCase())) {
      throw new FileValidationError(
        `Invalid file type: ${image.mimeType}. Allowed types: JPG, PNG, GIF, WebP`
      );
    }

    // Check file size
    if (image.fileSize > MAX_AVATAR_SIZE) {
      const sizeMB = (image.fileSize / (1024 * 1024)).toFixed(2);
      throw new FileValidationError(`File size (${sizeMB}MB) exceeds maximum allowed size of 5MB`);
    }
  },

  /**
   * Upload avatar image
   * @param image - Picked image to upload
   * @returns Updated user profile with new avatar URL
   */
  uploadAvatar: async (image: PickedImage): Promise<User> => {
    // Validate before upload
    fileService.validateImage(image);

    // Create FormData
    const formData = new FormData();

    // React Native requires this specific format for file upload
    formData.append('file', {
      uri: image.uri,
      type: image.mimeType,
      name: image.fileName,
    } as unknown as Blob);

    const response = await api.post<User>('/profile/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      // Increase timeout for large files
      timeout: 60000,
    });

    return response.data;
  },

  /**
   * Delete current user's avatar
   * @returns Updated user profile without avatar
   */
  deleteAvatar: async (): Promise<User> => {
    const response = await api.delete<User>('/profile/avatar');
    return response.data;
  },

  /**
   * Pick and upload avatar in one step
   * Convenience method that combines picking and uploading
   * @returns Updated user profile or null if cancelled
   */
  pickAndUploadAvatar: async (): Promise<User | null> => {
    const image = await fileService.pickImage();
    if (!image) {
      return null;
    }

    return fileService.uploadAvatar(image);
  },

  /**
   * Take photo and upload as avatar
   * @returns Updated user profile or null if cancelled
   */
  takeAndUploadAvatar: async (): Promise<User | null> => {
    const image = await fileService.takePhoto();
    if (!image) {
      return null;
    }

    return fileService.uploadAvatar(image);
  },

  /**
   * Get file download URL
   * @param fileId - File ID from backend
   * @returns Full download URL
   */
  getFileUrl: (fileId: string): string => {
    // Base URL is already set in api config
    return `/files/${fileId}/download`;
  },
};
