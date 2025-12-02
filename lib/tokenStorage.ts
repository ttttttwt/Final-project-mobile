/**
 * 🔐 Secure Token Storage
 *
 * Manages secure storage of authentication tokens using expo-secure-store
 * - Encrypted storage on both iOS and Android
 * - Fallback to AsyncStorage for non-critical data
 * - Provides consistent interface for token management
 *
 * @module lib/tokenStorage
 */

import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Token keys for secure storage
const TOKEN_KEYS = {
  ACCESS_TOKEN: 'accessToken',
  REFRESH_TOKEN: 'refreshToken',
  TOKEN_TYPE: 'tokenType',
  EXPIRES_IN: 'expiresIn',
} as const;

/**
 * Token data structure
 */
export interface TokenData {
  accessToken: string;
  refreshToken: string;
  tokenType?: string | null;
  expiresIn?: number;
}

/**
 * Save tokens to secure storage
 * - Access token and refresh token are stored in SecureStore (encrypted)
 * - Token type and expiry are stored in AsyncStorage (non-sensitive)
 *
 * @param tokens - Token data to save
 */
export const saveTokens = async (tokens: TokenData): Promise<void> => {
  try {
    // Store sensitive tokens in SecureStore (encrypted)
    await Promise.all([
      SecureStore.setItemAsync(TOKEN_KEYS.ACCESS_TOKEN, tokens.accessToken),
      SecureStore.setItemAsync(TOKEN_KEYS.REFRESH_TOKEN, tokens.refreshToken),
    ]);

    // Store non-sensitive metadata in AsyncStorage
    await AsyncStorage.multiSet([
      [TOKEN_KEYS.TOKEN_TYPE, tokens.tokenType || 'Bearer'],
      [TOKEN_KEYS.EXPIRES_IN, tokens.expiresIn?.toString() || '3600'],
    ]);
  } catch (error) {
    console.error('Failed to save tokens:', error);
    throw error;
  }
};

/**
 * Get access token from secure storage
 * @returns Access token or null if not found
 */
export const getAccessToken = async (): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEYS.ACCESS_TOKEN);
  } catch (error) {
    console.error('Failed to get access token:', error);
    return null;
  }
};

/**
 * Get refresh token from secure storage
 * @returns Refresh token or null if not found
 */
export const getRefreshToken = async (): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEYS.REFRESH_TOKEN);
  } catch (error) {
    console.error('Failed to get refresh token:', error);
    return null;
  }
};

/**
 * Get token type from storage
 * @returns Token type (default: 'Bearer')
 */
export const getTokenType = async (): Promise<string> => {
  try {
    const tokenType = await AsyncStorage.getItem(TOKEN_KEYS.TOKEN_TYPE);
    return tokenType || 'Bearer';
  } catch (error) {
    console.error('Failed to get token type:', error);
    return 'Bearer';
  }
};

/**
 * Get token expiry time from storage
 * @returns Expiry time in seconds or null
 */
export const getExpiresIn = async (): Promise<number | null> => {
  try {
    const expiresIn = await AsyncStorage.getItem(TOKEN_KEYS.EXPIRES_IN);
    return expiresIn ? parseInt(expiresIn, 10) : null;
  } catch (error) {
    console.error('Failed to get expires in:', error);
    return null;
  }
};

/**
 * Clear all tokens from storage
 * - Removes from both SecureStore and AsyncStorage
 */
export const clearTokens = async (): Promise<void> => {
  try {
    // Clear from SecureStore
    await Promise.all([
      SecureStore.deleteItemAsync(TOKEN_KEYS.ACCESS_TOKEN),
      SecureStore.deleteItemAsync(TOKEN_KEYS.REFRESH_TOKEN),
    ]);

    // Clear from AsyncStorage
    await AsyncStorage.multiRemove([TOKEN_KEYS.TOKEN_TYPE, TOKEN_KEYS.EXPIRES_IN]);
  } catch (error) {
    console.error('Failed to clear tokens:', error);
    // Don't throw - always allow logout even if clear fails
  }
};

/**
 * Check if user has valid tokens
 * @returns true if access token exists
 */
export const hasTokens = async (): Promise<boolean> => {
  try {
    const accessToken = await getAccessToken();
    return !!accessToken;
  } catch (error) {
    console.error('Failed to check tokens:', error);
    return false;
  }
};
