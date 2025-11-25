import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import NetInfo from '@react-native-community/netinfo';

// Android emulator uses 10.0.2.2 for localhost
// iOS simulator uses localhost
const BASE_URL = Platform.select({
  android: 'http://10.0.2.2:8080/api/v1',
  ios: 'http://localhost:8080/api/v1',
  default: 'http://localhost:8080/api/v1',
});

// 🔐 SECURITY: AsyncStorage token strategy
// - Store tokens in AsyncStorage for mobile app
// - Manually attach Authorization header on every request
// - AsyncStorage is encrypted on iOS, requires additional security on Android
export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000, // 30 seconds
  headers: {
    'Content-Type': 'application/json',
  },
});

// 🔐 Promise lock to prevent concurrent refresh requests
let isRefreshing = false;
let refreshPromise: Promise<unknown> | null = null;

// Queue for failed requests during token refresh
interface FailedRequest {
  resolve: (value?: unknown) => void;
  reject: (error?: unknown) => void;
  config: InternalAxiosRequestConfig;
}
let failedQueue: FailedRequest[] = [];

const processQueue = (error: Error | null = null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve();
    }
  });
  failedQueue = [];
};

interface RefreshResponse {
  accessToken: string;
  refreshToken?: string | null;
  tokenType?: string | null;
  expiresIn?: number;
}

// Token storage helpers
export const saveTokens = async (tokens: {
  accessToken: string;
  refreshToken: string;
  tokenType?: string | null;
  expiresIn?: number;
}) => {
  try {
    await AsyncStorage.multiSet([
      ['accessToken', tokens.accessToken],
      ['refreshToken', tokens.refreshToken],
      ['tokenType', tokens.tokenType || 'Bearer'],
      ['expiresIn', tokens.expiresIn?.toString() || '3600'],
    ]);
  } catch (error) {
    console.error('Failed to save tokens:', error);
    throw error;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem('accessToken');
  } catch (error) {
    console.error('Failed to get access token:', error);
    return null;
  }
};

export const getRefreshToken = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem('refreshToken');
  } catch (error) {
    console.error('Failed to get refresh token:', error);
    return null;
  }
};

export const getTokenType = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem('tokenType');
  } catch (error) {
    console.error('Failed to get token type:', error);
    return null;
  }
};

export const clearTokens = async () => {
  try {
    await AsyncStorage.multiRemove(['accessToken', 'refreshToken', 'tokenType', 'expiresIn']);
  } catch (error) {
    console.error('Failed to clear tokens:', error);
  }
};

// Request interceptor - attach bearer token from AsyncStorage
api.interceptors.request.use(
  async (config) => {
    // 🌐 Check network connectivity before making request
    const netInfo = await NetInfo.fetch();
    if (!netInfo.isConnected) {
      console.warn('📴 Device is offline, request will fail');
      return Promise.reject({
        code: 'OFFLINE',
        message: 'You are offline. Please check your internet connection.',
      });
    }

    const accessToken = await getAccessToken();
    if (accessToken) {
      const tokenType = (await getTokenType()) || 'Bearer';
      config.headers = config.headers ?? {};
      config.headers.Authorization = `${tokenType} ${accessToken}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - comprehensive error handling
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
      _retryCount?: number;
    };

    // 🔐 Handle 401 - Token expired, try refresh
    if (error.response?.status === 401 && !originalRequest._retry) {
      // Mark request as already attempted refresh
      originalRequest._retry = true;

      // 🔒 Promise Lock Pattern: Prevent concurrent refresh requests
      if (isRefreshing && refreshPromise) {
        // Wait for ongoing refresh to complete
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject, config: originalRequest });
        })
          .then(() => {
            // Refresh succeeded, retry original request
            return api(originalRequest);
          })
          .catch((err) => {
            // Refresh failed, propagate error
            return Promise.reject(err);
          });
      }

      // Start refresh process
      isRefreshing = true;
      refreshPromise = (async () => {
        try {
          console.log('🔐 Token expired, refreshing session...');

          const refreshToken = await getRefreshToken();
          if (!refreshToken) {
            throw new Error('Missing refresh token');
          }

          // 🔐 Call refresh endpoint with stored refresh token
          const response = await axios.post<RefreshResponse>(
            `${BASE_URL.replace('/api/v1', '')}/api/v1/auth/refresh`,
            { refreshToken },
            { timeout: 10000 }
          );

          const refreshed = response.data;
          if (!refreshed?.accessToken) {
            throw new Error('Refresh endpoint did not return an access token');
          }

          await saveTokens({
            accessToken: refreshed.accessToken,
            refreshToken: refreshed.refreshToken ?? refreshToken,
            tokenType: refreshed.tokenType,
            expiresIn: refreshed.expiresIn,
          });

          console.log('✅ Token refresh successful');

          // Refresh successful, process queued requests
          processQueue();

          // Reset refresh state
          isRefreshing = false;
          refreshPromise = null;

          // Retry original request with new token
          return api(originalRequest);
        } catch (refreshError) {
          console.error('❌ Token refresh failed:', refreshError);

          await clearTokens();

          // Refresh failed, reject all queued requests
          processQueue(
            refreshError instanceof Error ? refreshError : new Error('Token refresh failed')
          );

          // Reset refresh state
          isRefreshing = false;
          refreshPromise = null;

          // 🚪 Auto-logout: Clear auth state (handled by AuthProvider)
          // Mobile apps typically show login screen on token expiry
          console.log('🚪 Session expired, user needs to login again');

          return Promise.reject(refreshError);
        }
      })();

      return refreshPromise;
    }

    // 🌐 Network errors - No internet connection
    if (error.code === 'ERR_NETWORK') {
      console.error('Network error: No internet connection');
      return Promise.reject({
        code: 'NETWORK',
        message: 'No internet connection. Please check your network.',
      });
    }

    // ⏱️ Timeout errors
    if (error.code === 'ECONNABORTED') {
      console.error('Request timeout');

      // Smart retry: ONLY for idempotent methods
      if (isIdempotentMethod(originalRequest.method)) {
        return retryRequest(originalRequest, error);
      }

      return Promise.reject({
        code: 'TIMEOUT',
        message: 'Request timeout. Please try again.',
      });
    }

    // 🔴 Server errors (500, 502, 503, 504) - Retry with backoff
    if (error.response?.status && error.response.status >= 500) {
      console.error(`Server error: ${error.response.status}`);

      // Smart retry: ONLY for idempotent methods
      if (isIdempotentMethod(originalRequest.method)) {
        return retryRequest(originalRequest, error);
      }

      return Promise.reject({
        code: 'SERVER_ERROR',
        message: 'Server error. Please try again later.',
        status: error.response.status,
      });
    }

    // Other errors (400, 403, 404, 422, etc.)
    return Promise.reject(error);
  }
);

/**
 * Check if HTTP method is idempotent (safe to retry)
 * @param method - HTTP method
 * @returns true if GET, HEAD, or OPTIONS
 */
function isIdempotentMethod(method?: string): boolean {
  if (!method) {
    return false;
  }
  return ['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase());
}

/**
 * Retry request with exponential backoff
 * @param config - Axios request config
 * @param error - Original error
 * @returns Retried request or rejected promise
 */
async function retryRequest(
  config: InternalAxiosRequestConfig & { _retryCount?: number },
  error: AxiosError
): Promise<unknown> {
  config._retryCount = config._retryCount || 0;

  // Max 3 retry attempts
  if (config._retryCount >= 3) {
    return Promise.reject(error);
  }

  config._retryCount += 1;

  // Exponential backoff: 300ms -> 600ms -> 1200ms
  const delay = Math.min(300 * Math.pow(2, config._retryCount - 1), 1200);

  // Add jitter (±50ms) to prevent thundering herd
  const jitter = Math.random() * 100 - 50;
  const totalDelay = delay + jitter;

  console.log(
    `Retrying request (attempt ${config._retryCount}/3) after ${totalDelay.toFixed(0)}ms...`
  );

  await new Promise((resolve) => setTimeout(resolve, totalDelay));

  return api(config);
}
