/**
 * 🖼️ AvatarUpload Component
 *
 * Reusable avatar upload component with:
 * - Image picker (gallery/camera)
 * - Image preview
 * - Upload progress
 * - Delete functionality
 * - Validation feedback
 */
import React, { useState, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert, Modal, ActivityIndicator } from 'react-native';
import { Avatar, Button, Text, Portal, Surface } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { fileService, PickedImage, FileValidationError } from '@/services/fileService';
import { User } from '@/types';

interface AvatarUploadProps {
  /** Current avatar URL */
  currentAvatarUrl?: string;
  /** User's display name for initials fallback */
  userName: string;
  /** Avatar size in pixels */
  size?: number;
  /** Callback when avatar is updated */
  onAvatarUpdate?: (user: User) => void;
  /** Callback when avatar upload starts */
  onUploadStart?: () => void;
  /** Callback when upload ends (success or failure) */
  onUploadEnd?: () => void;
  /** Whether the component is disabled */
  disabled?: boolean;
}

type UploadSource = 'gallery' | 'camera';

export function AvatarUpload({
  currentAvatarUrl,
  userName,
  size = 120,
  onAvatarUpdate,
  onUploadStart,
  onUploadEnd,
  disabled = false,
}: AvatarUploadProps) {
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(currentAvatarUrl);
  const [previewImage, setPreviewImage] = useState<PickedImage | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showOptionsModal, setShowOptionsModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  /**
   * Get user initials for avatar fallback
   */
  const getInitials = useCallback((name: string): string => {
    if (!name) {
      return 'U';
    }
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }, []);

  /**
   * Handle image selection from gallery or camera
   */
  const handlePickImage = async (source: UploadSource) => {
    setShowOptionsModal(false);

    try {
      let image: PickedImage | null = null;

      if (source === 'gallery') {
        image = await fileService.pickImage();
      } else {
        image = await fileService.takePhoto();
      }

      if (!image) {
        // User cancelled
        return;
      }

      // Validate image before showing preview
      fileService.validateImage(image);

      // Show preview
      setPreviewImage(image);
      setShowPreviewModal(true);
    } catch (error) {
      if (error instanceof FileValidationError) {
        Alert.alert('Invalid Image', error.message);
      } else {
        console.error('Image pick error:', error);
        Alert.alert('Error', 'Failed to select image. Please try again.');
      }
    }
  };

  /**
   * Upload the selected image
   */
  const handleUpload = async () => {
    if (!previewImage) {
      return;
    }

    setIsUploading(true);
    onUploadStart?.();

    try {
      const updatedUser = await fileService.uploadAvatar(previewImage);

      // Update local state
      setAvatarUrl(updatedUser.avatarUrl);
      setShowPreviewModal(false);
      setPreviewImage(null);

      // Notify parent
      onAvatarUpdate?.(updatedUser);

      Alert.alert('Success', 'Avatar updated successfully!');
    } catch (error) {
      console.error('Avatar upload error:', error);

      if (error instanceof FileValidationError) {
        Alert.alert('Upload Failed', error.message);
      } else {
        Alert.alert('Upload Failed', 'Failed to upload avatar. Please try again.');
      }
    } finally {
      setIsUploading(false);
      onUploadEnd?.();
    }
  };

  /**
   * Delete current avatar
   */
  const handleDelete = async () => {
    Alert.alert('Remove Avatar', 'Are you sure you want to remove your profile picture?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          setIsDeleting(true);
          try {
            const updatedUser = await fileService.deleteAvatar();
            setAvatarUrl(undefined);
            onAvatarUpdate?.(updatedUser);
            Alert.alert('Success', 'Avatar removed successfully!');
          } catch (error) {
            console.error('Avatar delete error:', error);
            Alert.alert('Error', 'Failed to remove avatar. Please try again.');
          } finally {
            setIsDeleting(false);
          }
        },
      },
    ]);
  };

  /**
   * Cancel preview and close modal
   */
  const handleCancelPreview = () => {
    setShowPreviewModal(false);
    setPreviewImage(null);
  };

  /**
   * Show upload options (gallery/camera)
   */
  const handleAvatarPress = () => {
    if (disabled || isUploading || isDeleting) {
      return;
    }
    setShowOptionsModal(true);
  };

  return (
    <View style={styles.container}>
      {/* Avatar Display */}
      <TouchableOpacity
        onPress={handleAvatarPress}
        disabled={disabled || isUploading || isDeleting}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Change profile picture"
        accessibilityHint="Double tap to change your profile picture"
      >
        <View style={[styles.avatarContainer, { width: size, height: size }]}>
          {avatarUrl ? (
            <Avatar.Image size={size} source={{ uri: avatarUrl }} style={styles.avatar} />
          ) : (
            <Avatar.Text
              size={size}
              label={getInitials(userName)}
              style={styles.avatarText}
              labelStyle={styles.avatarLabel}
            />
          )}

          {/* Camera overlay icon */}
          <View style={styles.cameraOverlay}>
            {isUploading || isDeleting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <MaterialCommunityIcons name="camera" size={20} color="#FFFFFF" />
            )}
          </View>
        </View>
      </TouchableOpacity>

      {/* Remove button (only show if avatar exists) */}
      {avatarUrl && !disabled && (
        <TouchableOpacity
          onPress={handleDelete}
          disabled={isDeleting || isUploading}
          style={styles.removeButton}
          accessibilityRole="button"
          accessibilityLabel="Remove profile picture"
        >
          <Text style={styles.removeText}>{isDeleting ? 'Removing...' : 'Remove Photo'}</Text>
        </TouchableOpacity>
      )}

      {/* Upload Options Modal */}
      <Portal>
        <Modal
          visible={showOptionsModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowOptionsModal(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setShowOptionsModal(false)}
          >
            <Surface style={styles.optionsCard}>
              <Text style={styles.optionsTitle}>Change Profile Photo</Text>

              <TouchableOpacity
                style={styles.optionItem}
                onPress={() => handlePickImage('camera')}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="camera" size={24} color="#6200ee" />
                <Text style={styles.optionText}>Take Photo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.optionItem}
                onPress={() => handlePickImage('gallery')}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="image" size={24} color="#6200ee" />
                <Text style={styles.optionText}>Choose from Gallery</Text>
              </TouchableOpacity>

              {avatarUrl && (
                <TouchableOpacity
                  style={styles.optionItem}
                  onPress={() => {
                    setShowOptionsModal(false);
                    handleDelete();
                  }}
                  accessibilityRole="button"
                >
                  <MaterialCommunityIcons name="delete" size={24} color="#d32f2f" />
                  <Text style={[styles.optionText, styles.deleteText]}>Remove Photo</Text>
                </TouchableOpacity>
              )}

              <Button
                mode="text"
                onPress={() => setShowOptionsModal(false)}
                style={styles.cancelButton}
              >
                Cancel
              </Button>
            </Surface>
          </TouchableOpacity>
        </Modal>
      </Portal>

      {/* Preview Modal */}
      <Portal>
        <Modal
          visible={showPreviewModal}
          transparent
          animationType="slide"
          onRequestClose={handleCancelPreview}
        >
          <View style={styles.previewModalContainer}>
            <Surface style={styles.previewCard}>
              <Text style={styles.previewTitle}>Preview</Text>

              {previewImage && (
                <View style={styles.previewImageContainer}>
                  <Avatar.Image
                    size={180}
                    source={{ uri: previewImage.uri }}
                    style={styles.previewImage}
                  />
                </View>
              )}

              {previewImage && (
                <Text style={styles.previewInfo}>
                  {previewImage.fileName}
                  {'\n'}
                  {(previewImage.fileSize / 1024).toFixed(1)} KB • {previewImage.width}x
                  {previewImage.height}
                </Text>
              )}

              <View style={styles.previewActions}>
                <Button
                  mode="outlined"
                  onPress={handleCancelPreview}
                  disabled={isUploading}
                  style={styles.previewButton}
                >
                  Cancel
                </Button>
                <Button
                  mode="contained"
                  onPress={handleUpload}
                  loading={isUploading}
                  disabled={isUploading}
                  style={styles.previewButton}
                >
                  {isUploading ? 'Uploading...' : 'Upload'}
                </Button>
              </View>
            </Surface>
          </View>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    backgroundColor: '#e8e0f0',
  },
  avatarContainer: {
    borderRadius: 100,
    overflow: 'hidden',
    position: 'relative',
  },
  avatarLabel: {
    color: '#6200ee',
    fontSize: 36,
    fontWeight: '700',
  },
  avatarText: {
    backgroundColor: '#e8e0f0',
  },
  cameraOverlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 50,
    bottom: 0,
    height: 36,
    justifyContent: 'center',
    position: 'absolute',
    right: 0,
    width: 36,
  },
  cancelButton: {
    marginTop: 8,
  },
  container: {
    alignItems: 'center',
  },
  deleteText: {
    color: '#d32f2f',
  },
  modalOverlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  optionItem: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 16,
    paddingVertical: 16,
  },
  optionText: {
    fontSize: 16,
  },
  optionsCard: {
    borderRadius: 16,
    elevation: 8,
    padding: 24,
    width: '100%',
  },
  optionsTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  previewActions: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'center',
    marginTop: 24,
  },
  previewButton: {
    minWidth: 100,
  },
  previewCard: {
    borderRadius: 16,
    elevation: 8,
    padding: 24,
    width: '90%',
  },
  previewImage: {
    backgroundColor: '#f0f0f0',
  },
  previewImageContainer: {
    alignItems: 'center',
    marginVertical: 16,
  },
  previewInfo: {
    color: '#888',
    fontSize: 12,
    textAlign: 'center',
  },
  previewModalContainer: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  previewTitle: {
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
  removeButton: {
    marginTop: 12,
    padding: 8,
  },
  removeText: {
    color: '#d32f2f',
    fontSize: 14,
  },
});

export default AvatarUpload;
