/**
 * Jest Configuration for React Native (Expo)
 * 
 * Coverage Thresholds:
 * - Global: 60% (will increase to 70% in Sprint 5)
 * - Services: 80%
 * - Stores: 80%
 * - Components: 60%
 */

module.exports = {
  preset: 'react-native',
  
  // Setup files
  setupFilesAfterEnv: [
    '<rootDir>/jest.setup.js',
  ],

  // Transform files
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': 'babel-jest',
  },

  // Module paths
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    // Mock image imports
    '\\.(jpg|jpeg|png|gif|svg)$': '<rootDir>/__mocks__/fileMock.js',
  },

  // Test match patterns
  testMatch: [
    '**/__tests__/**/*.(test|spec).(ts|tsx|js)',
    '**/*.(test|spec).(ts|tsx|js)',
  ],

  // Ignore patterns
  testPathIgnorePatterns: [
    '<rootDir>/node_modules/',
    '<rootDir>/.expo/',
    '<rootDir>/build/',
  ],

  // Transform ignore patterns (allow transforming node_modules for React Native packages)
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|expo|@expo|expo-secure-store|react-native-vector-icons|react-native-paper|react-native-fast-image|@react-native-async-storage|@react-native-community|zustand|@tanstack)/)',
  ],

  // Coverage settings
  collectCoverageFrom: [
    'app/**/*.{ts,tsx}',
    'components/**/*.{ts,tsx}',
    'services/**/*.{ts,tsx}',
    'store/**/*.{ts,tsx}',
    'hooks/**/*.{ts,tsx}',
    'utils/**/*.{ts,tsx}',
    '!**/*.d.ts',
    '!**/node_modules/**',
    '!**/__tests__/**',
    '!**/__mocks__/**',
    '!**/coverage/**',
  ],

  // Coverage thresholds
  coverageThreshold: {
    global: {
      branches: 50,
      functions: 60,
      lines: 60,
      statements: 60,
    },
    './services/**/*.{ts,tsx}': {
      branches: 70,
      functions: 80,
      lines: 80,
      statements: 80,
    },
    './store/**/*.{ts,tsx}': {
      branches: 70,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },

  // Coverage report formats
  coverageReporters: ['text', 'text-summary', 'lcov', 'html'],

  // Test environment
  testEnvironment: 'node',

  // Verbose output
  verbose: true,

  // Clear mocks between tests
  clearMocks: true,
  resetMocks: true,
  restoreMocks: true,
};
