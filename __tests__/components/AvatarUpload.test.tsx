/**
 * @jest-environment node
 */
import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Provider as PaperProvider } from 'react-native-paper';
import { AvatarUpload } from '../../components/profile';
import { fileService } from '../../services/fileService';

// Mock fileService
jest.mock('../../services/fileService', () => ({
  fileService: {
    pickImage: jest.fn(),
    takePhoto: jest.fn(),
    validateImage: jest.fn(),
    uploadAvatar: jest.fn(),
    deleteAvatar: jest.fn(),
  },
  FileValidationError: class FileValidationError extends Error {
    constructor(message: string) {
      super(message);
      this.name = 'FileValidationError';
    }
  },
}));

// Mock Portal to avoid issues with Portal.Host
jest.mock('react-native-paper', () => {
  const RealModule = jest.requireActual('react-native-paper');
  return {
    ...RealModule,
    Portal: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  };
});

const renderWithProvider = (component: React.ReactElement) => {
  return render(<PaperProvider>{component}</PaperProvider>);
};

describe('AvatarUpload', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render correctly with avatar URL', () => {
    const { getByLabelText } = renderWithProvider(
      <AvatarUpload
        currentAvatarUrl="https://example.com/avatar.jpg"
        userName="John Doe"
        size={120}
      />
    );

    expect(getByLabelText('Change profile picture')).toBeTruthy();
  });

  it('should render correctly without avatar URL', () => {
    const { getByLabelText } = renderWithProvider(<AvatarUpload userName="John Doe" size={120} />);

    expect(getByLabelText('Change profile picture')).toBeTruthy();
  });

  it('should show options modal when avatar is pressed', () => {
    const { getByLabelText, getByText } = renderWithProvider(
      <AvatarUpload userName="John Doe" size={120} />
    );

    fireEvent.press(getByLabelText('Change profile picture'));

    expect(getByText('Change Profile Photo')).toBeTruthy();
    expect(getByText('Take Photo')).toBeTruthy();
    expect(getByText('Choose from Gallery')).toBeTruthy();
  });

  it('should show Remove Photo option when avatar exists', () => {
    const { getByLabelText, getAllByText } = renderWithProvider(
      <AvatarUpload
        currentAvatarUrl="https://example.com/avatar.jpg"
        userName="John Doe"
        size={120}
      />
    );

    fireEvent.press(getByLabelText('Change profile picture'));

    // There may be multiple "Remove Photo" elements (modal option + button)
    expect(getAllByText('Remove Photo').length).toBeGreaterThan(0);
  });

  it('should call pickImage when Choose from Gallery is pressed', async () => {
    const mockImage = {
      uri: 'file://test.jpg',
      fileName: 'test.jpg',
      mimeType: 'image/jpeg',
      fileSize: 1024,
      width: 200,
      height: 200,
    };
    (fileService.pickImage as jest.Mock).mockResolvedValue(mockImage);
    (fileService.validateImage as jest.Mock).mockImplementation(() => {});

    const { getByLabelText, getByText } = renderWithProvider(
      <AvatarUpload userName="John Doe" size={120} />
    );

    fireEvent.press(getByLabelText('Change profile picture'));
    fireEvent.press(getByText('Choose from Gallery'));

    await waitFor(() => {
      expect(fileService.pickImage).toHaveBeenCalled();
    });
  });

  it('should call takePhoto when Take Photo is pressed', async () => {
    const mockImage = {
      uri: 'file://test.jpg',
      fileName: 'test.jpg',
      mimeType: 'image/jpeg',
      fileSize: 1024,
      width: 200,
      height: 200,
    };
    (fileService.takePhoto as jest.Mock).mockResolvedValue(mockImage);
    (fileService.validateImage as jest.Mock).mockImplementation(() => {});

    const { getByLabelText, getByText } = renderWithProvider(
      <AvatarUpload userName="John Doe" size={120} />
    );

    fireEvent.press(getByLabelText('Change profile picture'));
    fireEvent.press(getByText('Take Photo'));

    await waitFor(() => {
      expect(fileService.takePhoto).toHaveBeenCalled();
    });
  });

  it('should show preview modal after selecting image', async () => {
    const mockImage = {
      uri: 'file://test.jpg',
      fileName: 'test.jpg',
      mimeType: 'image/jpeg',
      fileSize: 1024,
      width: 200,
      height: 200,
    };
    (fileService.pickImage as jest.Mock).mockResolvedValue(mockImage);
    (fileService.validateImage as jest.Mock).mockImplementation(() => {});

    const { getByLabelText, getByText, findByText } = renderWithProvider(
      <AvatarUpload userName="John Doe" size={120} />
    );

    fireEvent.press(getByLabelText('Change profile picture'));
    fireEvent.press(getByText('Choose from Gallery'));

    // Wait for async operation and modal to appear
    const previewText = await findByText('Preview');
    expect(previewText).toBeTruthy();
    // File info may be split across text nodes, use regex
    expect(await findByText(/test\.jpg/)).toBeTruthy();
  });

  it('should call uploadAvatar when Upload button is pressed', async () => {
    const mockImage = {
      uri: 'file://test.jpg',
      fileName: 'test.jpg',
      mimeType: 'image/jpeg',
      fileSize: 1024,
      width: 200,
      height: 200,
    };
    const mockUser = {
      userId: '1',
      email: 'test@example.com',
      avatarUrl: 'https://example.com/new-avatar.jpg',
    };
    (fileService.pickImage as jest.Mock).mockResolvedValue(mockImage);
    (fileService.validateImage as jest.Mock).mockImplementation(() => {});
    (fileService.uploadAvatar as jest.Mock).mockResolvedValue(mockUser);

    const onAvatarUpdate = jest.fn();
    const { getByLabelText, getByText, findByText } = renderWithProvider(
      <AvatarUpload userName="John Doe" size={120} onAvatarUpdate={onAvatarUpdate} />
    );

    fireEvent.press(getByLabelText('Change profile picture'));
    fireEvent.press(getByText('Choose from Gallery'));

    // Wait for preview modal
    const uploadButton = await findByText('Upload');
    expect(uploadButton).toBeTruthy();

    fireEvent.press(uploadButton);

    await waitFor(() => {
      expect(fileService.uploadAvatar).toHaveBeenCalledWith(mockImage);
      expect(onAvatarUpdate).toHaveBeenCalledWith(mockUser);
    });
  });

  it('should not be pressable when disabled', () => {
    const { getByLabelText, queryByText } = renderWithProvider(
      <AvatarUpload userName="John Doe" size={120} disabled />
    );

    fireEvent.press(getByLabelText('Change profile picture'));

    // Modal should not open
    expect(queryByText('Change Profile Photo')).toBeNull();
  });

  it('should display remove button when avatar exists', () => {
    const { getByLabelText } = renderWithProvider(
      <AvatarUpload
        currentAvatarUrl="https://example.com/avatar.jpg"
        userName="John Doe"
        size={120}
      />
    );

    expect(getByLabelText('Remove profile picture')).toBeTruthy();
  });

  it('should call validateImage when image is selected', async () => {
    const mockImage = {
      uri: 'file://test.jpg',
      fileName: 'test.jpg',
      mimeType: 'image/jpeg',
      fileSize: 1024,
      width: 200,
      height: 200,
    };
    (fileService.pickImage as jest.Mock).mockResolvedValue(mockImage);
    (fileService.validateImage as jest.Mock).mockImplementation(() => {});

    const { getByLabelText, getByText } = renderWithProvider(
      <AvatarUpload userName="John Doe" size={120} />
    );

    fireEvent.press(getByLabelText('Change profile picture'));
    fireEvent.press(getByText('Choose from Gallery'));

    await waitFor(() => {
      expect(fileService.validateImage).toHaveBeenCalledWith(mockImage);
    });
  });
});
