/**
 * 🧪 User Service Tests
 * Tests for profile management, avatar upload operations
 */

import * as ImagePicker from 'expo-image-picker';
import { api } from '../../services/api';

// Mock modules before importing service
jest.mock('@react-native-community/netinfo', () => ({
  fetch: jest.fn().mockResolvedValue({ isConnected: true }),
  addEventListener: jest.fn(() => jest.fn()),
}));

// Mock expo-image-picker
jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  MediaTypeOptions: {
    Images: 'Images',
  },
}));

// Mock api module
jest.mock('../../services/api', () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

// Import after mocks
import { userService } from '../../services/userService';

// Cast to get typed mock functions
const mockApi = api as jest.Mocked<typeof api>;

describe('userService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getProfile', () => {
    it('should fetch user profile successfully', async () => {
      const mockUser = {
        id: 1,
        email: 'test@example.com',
        fullName: 'Test User',
        role: 'LEARNER',
        isActive: true,
        avatarUrl: null,
        createdAt: '2024-01-01T00:00:00Z',
      };

      mockApi.get.mockResolvedValueOnce({ data: mockUser });

      const result = await userService.getProfile();

      expect(mockApi.get).toHaveBeenCalledWith('/users/profile');
      expect(result).toEqual(mockUser);
    });

    it('should throw error when fetch fails', async () => {
      mockApi.get.mockRejectedValueOnce(new Error('Network error'));

      await expect(userService.getProfile()).rejects.toThrow('Network error');
    });
  });

  describe('updateProfile', () => {
    it('should update user profile successfully', async () => {
      const updateData = {
        fullName: 'Updated Name',
        bio: 'New bio',
      };

      const mockUpdatedUser = {
        id: 1,
        email: 'test@example.com',
        fullName: 'Updated Name',
        bio: 'New bio',
        role: 'LEARNER',
        isActive: true,
      };

      mockApi.put.mockResolvedValueOnce({ data: mockUpdatedUser });

      const result = await userService.updateProfile(updateData);

      expect(mockApi.put).toHaveBeenCalledWith('/users/profile', updateData);
      expect(result).toEqual(mockUpdatedUser);
    });

    it('should handle partial updates', async () => {
      const updateData = { fullName: 'New Name' };
      mockApi.put.mockResolvedValueOnce({ data: { ...updateData, id: 1 } });

      await userService.updateProfile(updateData);

      expect(mockApi.put).toHaveBeenCalledWith('/users/profile', updateData);
    });

    it('should throw error when update fails', async () => {
      mockApi.put.mockRejectedValueOnce(new Error('Update failed'));

      await expect(userService.updateProfile({ fullName: 'Test' })).rejects.toThrow(
        'Update failed'
      );
    });
  });

  describe('deleteAvatar', () => {
    it('should delete avatar successfully', async () => {
      mockApi.delete.mockResolvedValueOnce({ data: null });

      await userService.deleteAvatar();

      expect(mockApi.delete).toHaveBeenCalledWith('/users/profile/avatar');
    });

    it('should throw error when delete fails', async () => {
      mockApi.delete.mockRejectedValueOnce(new Error('Delete failed'));

      await expect(userService.deleteAvatar()).rejects.toThrow('Delete failed');
    });
  });

  describe('uploadAvatar', () => {
    it('should upload avatar successfully', async () => {
      const mockResponse = {
        avatarUrl: 'https://example.com/avatar.jpg',
        message: 'Upload successful',
      };

      mockApi.post.mockResolvedValueOnce({ data: mockResponse });

      const result = await userService.uploadAvatar('file:///test/image.jpg');

      expect(mockApi.post).toHaveBeenCalledWith(
        '/users/profile/avatar',
        expect.any(Object), // FormData
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when upload fails', async () => {
      mockApi.post.mockRejectedValueOnce(new Error('Upload failed'));

      await expect(userService.uploadAvatar('file:///test/image.jpg')).rejects.toThrow(
        'Upload failed'
      );
    });
  });

  describe('requestMediaLibraryPermission', () => {
    it('should return true when permission is granted', async () => {
      (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValueOnce({
        status: 'granted',
      });

      const result = await userService.requestMediaLibraryPermission();

      expect(result).toBe(true);
    });

    it('should return false when permission is denied', async () => {
      (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValueOnce({
        status: 'denied',
      });

      const result = await userService.requestMediaLibraryPermission();

      expect(result).toBe(false);
    });
  });

  describe('requestCameraPermission', () => {
    it('should return true when permission is granted', async () => {
      (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValueOnce({
        status: 'granted',
      });

      const result = await userService.requestCameraPermission();

      expect(result).toBe(true);
    });

    it('should return false when permission is denied', async () => {
      (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValueOnce({
        status: 'denied',
      });

      const result = await userService.requestCameraPermission();

      expect(result).toBe(false);
    });
  });

  describe('pickImageFromGallery', () => {
    it('should return image URI when image is selected', async () => {
      (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValueOnce({
        status: 'granted',
      });
      (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValueOnce({
        canceled: false,
        assets: [{ uri: 'file:///selected/image.jpg' }],
      });

      const result = await userService.pickImageFromGallery();

      expect(result).toBe('file:///selected/image.jpg');
    });

    it('should return null when selection is cancelled', async () => {
      (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValueOnce({
        status: 'granted',
      });
      (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValueOnce({
        canceled: true,
        assets: [],
      });

      const result = await userService.pickImageFromGallery();

      expect(result).toBeNull();
    });

    it('should return null when permission is denied', async () => {
      (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValueOnce({
        status: 'denied',
      });

      const result = await userService.pickImageFromGallery();

      expect(result).toBeNull();
      expect(ImagePicker.launchImageLibraryAsync).not.toHaveBeenCalled();
    });
  });

  describe('takePhoto', () => {
    it('should return image URI when photo is taken', async () => {
      (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValueOnce({
        status: 'granted',
      });
      (ImagePicker.launchCameraAsync as jest.Mock).mockResolvedValueOnce({
        canceled: false,
        assets: [{ uri: 'file:///camera/photo.jpg' }],
      });

      const result = await userService.takePhoto();

      expect(result).toBe('file:///camera/photo.jpg');
    });

    it('should return null when photo is cancelled', async () => {
      (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValueOnce({
        status: 'granted',
      });
      (ImagePicker.launchCameraAsync as jest.Mock).mockResolvedValueOnce({
        canceled: true,
        assets: [],
      });

      const result = await userService.takePhoto();

      expect(result).toBeNull();
    });

    it('should return null when camera permission is denied', async () => {
      (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValueOnce({
        status: 'denied',
      });

      const result = await userService.takePhoto();

      expect(result).toBeNull();
      expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
    });
  });
});
