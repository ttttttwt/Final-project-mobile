import { create } from 'zustand';
import { User, LoginRequest, RegisterRequest } from '@/types';
import { authService } from '@/services/authService';
import { clearTokens, getAccessToken, saveTokens } from '@/services/api';

/**
 * 🔐 Auth Store (Zustand)
 * - Manages user session state and authentication actions
 * - Uses AsyncStorage for token persistence (via api.ts helpers)
 * - Starts with isLoading: true to prevent flash of unauthenticated content
 * - Auto-login on app launch handled by AuthProvider
 */
interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  login: (credentials: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  loadUser: () => Promise<void>;
  setUser: (user: User | null) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true, // Start with true to prevent flash during session check
  error: null,

  /**
   * Login user with email/password
   * - Calls backend /auth/login
   * - Saves tokens to AsyncStorage (via saveTokens helper)
   * - Updates auth state with user data
   */
  login: async (credentials) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.login(credentials);

      // Save tokens to AsyncStorage for subsequent requests
      await saveTokens({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        tokenType: response.tokenType,
        expiresIn: response.expiresIn,
      });

      set({
        user: response.user,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Login failed';
      const apiError = error as { response?: { data?: { message?: string } } };

      set({
        error: apiError.response?.data?.message || message,
        isLoading: false,
        isAuthenticated: false,
        user: null,
      });
      throw error;
    }
  },

  /**
   * Register new user
   * - Calls backend /auth/register
   * - Auto-login after successful registration
   */
  register: async (data) => {
    set({ isLoading: true, error: null });
    try {
      await authService.register(data);

      // Auto-login after successful registration to obtain tokens
      await get().login({
        email: data.email,
        password: data.password,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Registration failed';
      const apiError = error as { response?: { data?: { message?: string } } };

      set({
        error: apiError.response?.data?.message || message,
        isLoading: false,
        isAuthenticated: false,
        user: null,
      });
      throw error;
    }
  },

  /**
   * Logout user
   * - Calls backend /auth/logout (optional, for server cleanup)
   * - Clears tokens from AsyncStorage
   * - Resets auth state
   */
  logout: async () => {
    try {
      const token = await getAccessToken();
      if (token) {
        // Call backend logout (optional, for refresh token invalidation)
        await authService.logout();
      }
    } catch (error) {
      console.error('Logout API error:', error);
      // Continue with local logout even if API fails
    } finally {
      // Always clear tokens and state
      await clearTokens();
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });
    }
  },

  /**
   * Load user profile from backend
   * - Called on app launch to restore session
   * - Checks if token exists in AsyncStorage
   * - Validates token by fetching user profile
   */
  loadUser: async () => {
    set({ isLoading: true });
    try {
      const token = await getAccessToken();
      if (!token) {
        // No token, user not authenticated
        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
        });
        return;
      }

      // Token exists, validate by fetching profile
      const user = await authService.getProfile();
      set({
        user,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      // Token invalid or expired, clear everything
      console.error('Session validation failed:', error);
      await clearTokens();
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  },

  /**
   * Set user directly (used after profile update)
   */
  setUser: (user) => {
    set({
      user,
      isAuthenticated: !!user,
    });
  },

  /**
   * Clear error message
   */
  clearError: () => set({ error: null }),
}));
