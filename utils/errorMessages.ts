/**
 * 🚨 User-Friendly Error Messages
 * - Maps technical errors to human-readable messages
 * - Handles network, auth, validation, and server errors
 * - Provides actionable guidance to users
 */

export interface ErrorResponse {
  code?: string;
  message?: string;
  status?: number;
  response?: {
    data?: {
      message?: string;
      errors?: Record<string, string[]>;
    };
    status?: number;
  };
}

/**
 * Get user-friendly error message from error object
 * @param error - Error object from API call or validation
 * @returns Human-readable error message
 */
export function getUserFriendlyErrorMessage(error: unknown): string {
  // Handle null/undefined
  if (!error) {
    return 'An unexpected error occurred. Please try again.';
  }

  const err = error as ErrorResponse;

  // 🌐 Network errors
  if (err.code === 'OFFLINE' || err.code === 'NETWORK' || err.code === 'ERR_NETWORK') {
    return 'No internet connection. Please check your network and try again.';
  }

  // ⏱️ Timeout errors
  if (err.code === 'TIMEOUT' || err.code === 'ECONNABORTED') {
    return 'Request timeout. Please check your connection and try again.';
  }

  // 🔐 Authentication errors (401)
  if (err.status === 401 || err.response?.status === 401) {
    return 'Invalid credentials. Please check your email and password.';
  }

  // 🚫 Authorization errors (403)
  if (err.status === 403 || err.response?.status === 403) {
    return 'You do not have permission to perform this action.';
  }

  // 🔍 Not found errors (404)
  if (err.status === 404 || err.response?.status === 404) {
    return 'Resource not found. Please try again later.';
  }

  // ✅ Validation errors (422)
  if (err.status === 422 || err.response?.status === 422) {
    const validationErrors = err.response?.data?.errors;
    if (validationErrors) {
      // Get first validation error message
      const firstError = Object.values(validationErrors)[0];
      if (Array.isArray(firstError) && firstError.length > 0) {
        return firstError[0];
      }
    }
    return err.response?.data?.message || 'Validation failed. Please check your input.';
  }

  // 🔴 Server errors (500+)
  if (err.code === 'SERVER_ERROR' || (err.status && err.status >= 500)) {
    return 'Server error. Please try again later.';
  }

  // 📧 Email already exists (409)
  if (err.status === 409 || err.response?.status === 409) {
    return err.response?.data?.message || 'Email already registered. Please use a different email.';
  }

  // 🔤 Bad request (400)
  if (err.status === 400 || err.response?.status === 400) {
    return err.response?.data?.message || 'Invalid request. Please check your input.';
  }

  // Use API error message if available
  if (err.response?.data?.message) {
    return err.response.data.message;
  }

  if (err.message) {
    return err.message;
  }

  // Fallback
  return 'An unexpected error occurred. Please try again.';
}

/**
 * Get error title based on error type
 * @param error - Error object
 * @returns Title for error alert/dialog
 */
export function getErrorTitle(error: unknown): string {
  const err = error as ErrorResponse;

  if (err.code === 'OFFLINE' || err.code === 'NETWORK') {
    return 'No Internet';
  }

  if (err.code === 'TIMEOUT') {
    return 'Request Timeout';
  }

  if (err.status === 401 || err.response?.status === 401) {
    return 'Authentication Failed';
  }

  if (err.status === 403 || err.response?.status === 403) {
    return 'Access Denied';
  }

  if (err.status === 422 || err.response?.status === 422) {
    return 'Validation Error';
  }

  if (err.code === 'SERVER_ERROR' || (err.status && err.status >= 500)) {
    return 'Server Error';
  }

  return 'Error';
}

/**
 * Check if error is retryable
 * @param error - Error object
 * @returns true if error is retryable (network, timeout, 5xx)
 */
export function isRetryableError(error: unknown): boolean {
  const err = error as ErrorResponse;

  // Network and timeout errors are retryable
  if (
    err.code === 'NETWORK' ||
    err.code === 'TIMEOUT' ||
    err.code === 'ECONNABORTED' ||
    err.code === 'ERR_NETWORK'
  ) {
    return true;
  }

  // Server errors (5xx) are retryable
  if (err.code === 'SERVER_ERROR' || (err.status && err.status >= 500)) {
    return true;
  }

  return false;
}
