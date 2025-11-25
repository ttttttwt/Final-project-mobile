import {
  getUserFriendlyErrorMessage,
  getErrorTitle,
  isRetryableError,
} from '@/utils/errorMessages';

describe('Error Message Utilities', () => {
  describe('getUserFriendlyErrorMessage', () => {
    it('should return offline message for OFFLINE code', () => {
      const error = { code: 'OFFLINE' };
      expect(getUserFriendlyErrorMessage(error)).toBe(
        'No internet connection. Please check your network and try again.'
      );
    });

    it('should return network error message for NETWORK code', () => {
      const error = { code: 'NETWORK' };
      expect(getUserFriendlyErrorMessage(error)).toBe(
        'No internet connection. Please check your network and try again.'
      );
    });

    it('should return timeout message for TIMEOUT code', () => {
      const error = { code: 'TIMEOUT' };
      expect(getUserFriendlyErrorMessage(error)).toBe(
        'Request timeout. Please check your connection and try again.'
      );
    });

    it('should return auth error for 401 status', () => {
      const error = { status: 401 };
      expect(getUserFriendlyErrorMessage(error)).toBe(
        'Invalid credentials. Please check your email and password.'
      );
    });

    it('should return forbidden message for 403 status', () => {
      const error = { status: 403 };
      expect(getUserFriendlyErrorMessage(error)).toBe(
        'You do not have permission to perform this action.'
      );
    });

    it('should return not found message for 404 status', () => {
      const error = { status: 404 };
      expect(getUserFriendlyErrorMessage(error)).toBe(
        'Resource not found. Please try again later.'
      );
    });

    it('should return validation message for 422 status', () => {
      const error = {
        status: 422,
        response: {
          data: {
            message: 'Validation failed',
            errors: {
              email: ['Email is invalid'],
            },
          },
        },
      };
      expect(getUserFriendlyErrorMessage(error)).toBe('Email is invalid');
    });

    it('should return server error message for 500 status', () => {
      const error = { status: 500 };
      expect(getUserFriendlyErrorMessage(error)).toBe('Server error. Please try again later.');
    });

    it('should return email exists message for 409 status', () => {
      const error = {
        status: 409,
        response: {
          data: {
            message: 'Email already exists',
          },
        },
      };
      expect(getUserFriendlyErrorMessage(error)).toBe('Email already exists');
    });

    it('should return API error message when available', () => {
      const error = {
        response: {
          data: {
            message: 'Custom API error message',
          },
        },
      };
      expect(getUserFriendlyErrorMessage(error)).toBe('Custom API error message');
    });

    it('should return generic message for unknown errors', () => {
      const error = {};
      expect(getUserFriendlyErrorMessage(error)).toBe(
        'An unexpected error occurred. Please try again.'
      );
    });

    it('should handle null error', () => {
      expect(getUserFriendlyErrorMessage(null)).toBe(
        'An unexpected error occurred. Please try again.'
      );
    });
  });

  describe('getErrorTitle', () => {
    it('should return "No Internet" for offline errors', () => {
      expect(getErrorTitle({ code: 'OFFLINE' })).toBe('No Internet');
    });

    it('should return "Request Timeout" for timeout errors', () => {
      expect(getErrorTitle({ code: 'TIMEOUT' })).toBe('Request Timeout');
    });

    it('should return "Authentication Failed" for 401 errors', () => {
      expect(getErrorTitle({ status: 401 })).toBe('Authentication Failed');
    });

    it('should return "Access Denied" for 403 errors', () => {
      expect(getErrorTitle({ status: 403 })).toBe('Access Denied');
    });

    it('should return "Validation Error" for 422 errors', () => {
      expect(getErrorTitle({ status: 422 })).toBe('Validation Error');
    });

    it('should return "Server Error" for 500+ errors', () => {
      expect(getErrorTitle({ status: 500 })).toBe('Server Error');
    });

    it('should return "Error" for unknown errors', () => {
      expect(getErrorTitle({})).toBe('Error');
    });
  });

  describe('isRetryableError', () => {
    it('should return true for network errors', () => {
      expect(isRetryableError({ code: 'NETWORK' })).toBe(true);
      expect(isRetryableError({ code: 'ERR_NETWORK' })).toBe(true);
    });

    it('should return true for timeout errors', () => {
      expect(isRetryableError({ code: 'TIMEOUT' })).toBe(true);
      expect(isRetryableError({ code: 'ECONNABORTED' })).toBe(true);
    });

    it('should return true for server errors (5xx)', () => {
      expect(isRetryableError({ status: 500 })).toBe(true);
      expect(isRetryableError({ status: 502 })).toBe(true);
      expect(isRetryableError({ status: 503 })).toBe(true);
      expect(isRetryableError({ code: 'SERVER_ERROR' })).toBe(true);
    });

    it('should return false for client errors (4xx)', () => {
      expect(isRetryableError({ status: 400 })).toBe(false);
      expect(isRetryableError({ status: 401 })).toBe(false);
      expect(isRetryableError({ status: 404 })).toBe(false);
    });

    it('should return false for unknown errors', () => {
      expect(isRetryableError({})).toBe(false);
    });
  });
});
