/**
 * @jest-environment node
 */
import { fileService, FileValidationError, PickedImage } from '../../services/fileService';

// Mock expo-image-picker
jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
}));

// Mock the api module
jest.mock('../../services/api', () => ({
  api: {
    post: jest.fn(),
    delete: jest.fn(),
  },
}));

import * as ImagePicker from 'expo-image-picker';
import { api } from '../../services/api';

describe('fileService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('requestMediaLibraryPermission', () => {
    it('should return true when permission is granted', async () => {
      (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'granted',
      });

      const result = await fileService.requestMediaLibraryPermission();

      expect(result).toBe(true);
      expect(ImagePicker.requestMediaLibraryPermissionsAsync).toHaveBeenCalled();
    });

    it('should return false when permission is denied', async () => {
      (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'denied',
      });

      const result = await fileService.requestMediaLibraryPermission();

      expect(result).toBe(false);
    });
  });

  describe('requestCameraPermission', () => {
    it('should return true when permission is granted', async () => {
      (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'granted',
      });

      const result = await fileService.requestCameraPermission();

      expect(result).toBe(true);
      expect(ImagePicker.requestCameraPermissionsAsync).toHaveBeenCalled();
    });

    it('should return false when permission is denied', async () => {
      (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'denied',
      });

      const result = await fileService.requestCameraPermission();

      expect(result).toBe(false);
    });
  });

  describe('pickImage', () => {
    it('should return picked image when successful', async () => {
      (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'granted',
      });
      (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue({
        canceled: false,
        assets: [
          {
            uri: 'file://test.jpg',
            fileName: 'test.jpg',
            mimeType: 'image/jpeg',
            fileSize: 1024,
            width: 200,
            height: 200,
          },
        ],
      });

      const result = await fileService.pickImage();

      expect(result).toEqual({
        uri: 'file://test.jpg',
        fileName: 'test.jpg',
        mimeType: 'image/jpeg',
        fileSize: 1024,
        width: 200,
        height: 200,
      });
    });

    it('should return null when user cancels', async () => {
      (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'granted',
      });
      (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue({
        canceled: true,
      });

      const result = await fileService.pickImage();

      expect(result).toBeNull();
    });

    it('should throw error when permission is denied', async () => {
      (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'denied',
      });

      await expect(fileService.pickImage()).rejects.toThrow(FileValidationError);
    });
  });

  describe('takePhoto', () => {
    it('should return taken photo when successful', async () => {
      (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'granted',
      });
      (ImagePicker.launchCameraAsync as jest.Mock).mockResolvedValue({
        canceled: false,
        assets: [
          {
            uri: 'file://photo.jpg',
            fileName: 'photo.jpg',
            mimeType: 'image/jpeg',
            fileSize: 2048,
            width: 400,
            height: 400,
          },
        ],
      });

      const result = await fileService.takePhoto();

      expect(result).toEqual({
        uri: 'file://photo.jpg',
        fileName: 'photo.jpg',
        mimeType: 'image/jpeg',
        fileSize: 2048,
        width: 400,
        height: 400,
      });
    });

    it('should return null when user cancels', async () => {
      (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'granted',
      });
      (ImagePicker.launchCameraAsync as jest.Mock).mockResolvedValue({
        canceled: true,
      });

      const result = await fileService.takePhoto();

      expect(result).toBeNull();
    });
  });

  describe('validateImage', () => {
    const validImage: PickedImage = {
      uri: 'file://test.jpg',
      fileName: 'test.jpg',
      mimeType: 'image/jpeg',
      fileSize: 1024 * 1024, // 1MB
      width: 200,
      height: 200,
    };

    it('should not throw for valid image', () => {
      expect(() => fileService.validateImage(validImage)).not.toThrow();
    });

    it('should throw for invalid MIME type', () => {
      const invalidImage = { ...validImage, mimeType: 'application/pdf' };

      expect(() => fileService.validateImage(invalidImage)).toThrow(FileValidationError);
      expect(() => fileService.validateImage(invalidImage)).toThrow(/Invalid file type/);
    });

    it('should throw for file size exceeding 5MB', () => {
      const largeImage = { ...validImage, fileSize: 6 * 1024 * 1024 }; // 6MB

      expect(() => fileService.validateImage(largeImage)).toThrow(FileValidationError);
      expect(() => fileService.validateImage(largeImage)).toThrow(/exceeds maximum/);
    });

    it('should accept PNG images', () => {
      const pngImage = { ...validImage, mimeType: 'image/png' };
      expect(() => fileService.validateImage(pngImage)).not.toThrow();
    });

    it('should accept GIF images', () => {
      const gifImage = { ...validImage, mimeType: 'image/gif' };
      expect(() => fileService.validateImage(gifImage)).not.toThrow();
    });

    it('should accept WebP images', () => {
      const webpImage = { ...validImage, mimeType: 'image/webp' };
      expect(() => fileService.validateImage(webpImage)).not.toThrow();
    });
  });

  describe('uploadAvatar', () => {
    const mockImage: PickedImage = {
      uri: 'file://test.jpg',
      fileName: 'test.jpg',
      mimeType: 'image/jpeg',
      fileSize: 1024,
      width: 200,
      height: 200,
    };

    it('should upload avatar successfully', async () => {
      const mockUser = {
        userId: '1',
        email: 'test@example.com',
        avatarUrl: 'https://api.example.com/files/123/download',
      };
      (api.post as jest.Mock).mockResolvedValue({ data: mockUser });

      const result = await fileService.uploadAvatar(mockImage);

      expect(result).toEqual(mockUser);
      expect(api.post).toHaveBeenCalledWith(
        '/profile/avatar',
        expect.any(FormData),
        expect.objectContaining({
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 60000,
        })
      );
    });

    it('should throw validation error for invalid image', async () => {
      const invalidImage = { ...mockImage, mimeType: 'text/plain' };

      await expect(fileService.uploadAvatar(invalidImage)).rejects.toThrow(FileValidationError);
      expect(api.post).not.toHaveBeenCalled();
    });
  });

  describe('deleteAvatar', () => {
    it('should delete avatar successfully', async () => {
      const mockUser = {
        userId: '1',
        email: 'test@example.com',
        avatarUrl: null,
      };
      (api.delete as jest.Mock).mockResolvedValue({ data: mockUser });

      const result = await fileService.deleteAvatar();

      expect(result).toEqual(mockUser);
      expect(api.delete).toHaveBeenCalledWith('/profile/avatar');
    });
  });

  describe('getFileUrl', () => {
    it('should return correct file URL', () => {
      const url = fileService.getFileUrl('abc-123');
      expect(url).toBe('/files/abc-123/download');
    });
  });
});
