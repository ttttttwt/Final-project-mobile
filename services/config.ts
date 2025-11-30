/**
 * 🔧 Centralized Configuration for LEXIA Mobile App
 *
 * This file provides a single source of truth for all environment-specific
 * configuration values. It supports:
 * - Local development (emulator/simulator)
 * - Physical device testing (LAN IP)
 * - Production deployment
 *
 * To configure for physical device testing:
 * 1. Find your computer's LAN IP (e.g., 192.168.1.100)
 * 2. Update the API_HOST below
 * 3. Ensure your computer's firewall allows connections on port 8080
 *
 * For production, these values should be replaced during build process
 * or loaded from environment variables.
 */

import { Platform } from 'react-native';

// ==================== Configuration Constants ====================

/**
 * API Host Configuration
 *
 * For local development:
 * - Android Emulator: 10.0.2.2 (special alias for host machine's localhost)
 * - iOS Simulator: localhost (can access host machine directly)
 *
 * For physical device testing:
 * - Replace with your computer's LAN IP address (e.g., '192.168.1.100')
 *
 * For production:
 * - Replace with your production server domain (e.g., 'api.lexia.app')
 */
const API_HOST = Platform.select({
  // Android emulator uses 10.0.2.2 to reach host machine's localhost
  android: '10.0.2.2',
  // iOS simulator can use localhost directly
  ios: 'localhost',
  // Default fallback
  default: 'localhost',
}) as string;

/**
 * API Port
 * Default Spring Boot port is 8080
 */
const API_PORT = '8088';

/**
 * API Protocol
 * Use 'https' for production, 'http' for local development
 */
const API_PROTOCOL = 'http';

// ==================== Derived URLs ====================

/**
 * Base URL for REST API endpoints
 * Format: http(s)://host:port/api/v1
 */
const API_BASE_URL = `${API_PROTOCOL}://${API_HOST}:${API_PORT}/api/v1`;

/**
 * WebSocket URL for real-time notifications
 * Format: http(s)://host:port/ws
 */
const WS_URL = `${API_PROTOCOL}://${API_HOST}:${API_PORT}/ws`;

// ==================== Export Configuration ====================

export const config = {
  // URLs
  apiUrl: API_BASE_URL,
  wsUrl: WS_URL,

  // Individual components (for custom URL construction)
  apiHost: API_HOST,
  apiPort: API_PORT,
  apiProtocol: API_PROTOCOL,

  // Feature flags
  enableDebugLogging: __DEV__,

  // Timeouts
  requestTimeout: 30000, // 30 seconds
  wsReconnectDelay: 5000, // 5 seconds
} as const;

// Type export for TypeScript consumers
export type AppConfig = typeof config;
