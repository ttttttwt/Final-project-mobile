import React from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { Text } from 'react-native-paper';

/**
 * 🎨 SplashScreen Component
 * - Shown during app initialization and token validation
 * - Prevents flash of unauthenticated content
 * - Branded loading screen with LEXIA logo/text
 */
export const SplashScreen: React.FC = () => {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* Logo/Brand Text */}
        <Text style={styles.logo}>LEXIA</Text>
        <Text style={styles.tagline}>AI English Learning Platform</Text>

        {/* Loading Indicator */}
        <ActivityIndicator size="large" color="#6200ee" style={styles.loader} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    flex: 1,
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
  },
  loader: {
    marginTop: 32,
  },
  logo: {
    color: '#6200ee',
    fontSize: 48,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 8,
  },
  tagline: {
    color: '#757575',
    fontSize: 14,
    letterSpacing: 0.5,
  },
});
