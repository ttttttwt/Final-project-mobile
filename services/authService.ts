import { api } from './api';
import { LoginRequest, RegisterRequest, AuthResponse, User } from '@/types';

/**
 * 🔐 Authentication Service
 * - API calls for login, register, logout, profile
 * - Uses axios instance from api.ts (with token refresh interceptor)
 */
export const authService = {
  /**
   * Login user - backend returns JWT tokens + user data
   * @param credentials - email and password
   * @returns Auth response with access + refresh tokens and user data
   */
  login: async (credentials: LoginRequest): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/login', credentials);
    return response.data;
  },

  /**
   * Register new user
   * @param data - registration form data (email, password, confirmPassword, fullName)
   * @returns User profile data
   */
  register: async (data: RegisterRequest): Promise<User> => {
    const response = await api.post<User>('/auth/register', data);
    return response.data;
  },

  /**
   * Logout user
   * - Invalidates refresh token on backend
   * - Client must clear tokens from AsyncStorage separately
   * @returns void
   */
  logout: async (): Promise<void> => {
    await api.post('/auth/logout');
  },

  /**
   * Get current user profile
   * - Backend validates access token and returns user data
   * @returns User data if authenticated
   * @throws 401 if not authenticated or token expired
   */
  getProfile: async (): Promise<User> => {
    const response = await api.get<User>('/users/profile');
    return response.data;
  },
};
