import React from 'react';
import { View, StyleSheet, Alert, ScrollView } from 'react-native';
import { TextInput, Button, Title, HelperText } from 'react-native-paper';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuthStore } from '@/store/authStore';
import NetworkStatusBanner from '@/components/NetworkStatusBanner';
import { getErrorTitle } from '@/utils/errorMessages';

/**
 * 📝 Login Form Validation Schema
 * - Email must be valid format
 * - Password minimum 8 characters
 */
const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password is too long'),
});

type LoginFormData = z.infer<typeof loginSchema>;

interface LoginScreenProps {
  navigation: any;
}

export default function LoginScreen({ navigation }: LoginScreenProps) {
  const { login, error: authError, clearError } = useAuthStore();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
    mode: 'onBlur', // Validate on blur for better UX
  });

  const onSubmit = async (data: LoginFormData) => {
    clearError();

    try {
      // Login automatically saves tokens to AsyncStorage via auth store
      await login(data);
      // Navigation will be handled by auth gate in App.tsx
      Alert.alert('Success', 'Login successful!', [{ text: 'OK' }]);
    } catch (err) {
      console.error('Login error:', err);
      const title = getErrorTitle(err);
      Alert.alert(title, authError || 'Invalid email or password. Please try again.');
    }
  };

  return (
    <>
      <NetworkStatusBanner />
      <ScrollView contentContainerStyle={styles.container}>
        <Title style={styles.title}>Welcome Back</Title>

        {/* Email Field */}
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <View>
              <TextInput
                label="Email"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                mode="outlined"
                style={styles.input}
                autoCapitalize="none"
                keyboardType="email-address"
                error={!!errors.email}
                disabled={isSubmitting}
              />
              {errors.email && (
                <HelperText type="error" visible={!!errors.email} style={styles.errorText}>
                  {errors.email.message}
                </HelperText>
              )}
            </View>
          )}
        />

        {/* Password Field */}
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <View>
              <TextInput
                label="Password"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                mode="outlined"
                secureTextEntry
                style={styles.input}
                error={!!errors.password}
                disabled={isSubmitting}
              />
              {errors.password && (
                <HelperText type="error" visible={!!errors.password} style={styles.errorText}>
                  {errors.password.message}
                </HelperText>
              )}
            </View>
          )}
        />

        {/* Submit Button */}
        <Button
          mode="contained"
          onPress={handleSubmit(onSubmit)}
          loading={isSubmitting}
          disabled={isSubmitting}
          style={styles.button}
        >
          {isSubmitting ? 'Logging in...' : 'Login'}
        </Button>

        {/* Register Link */}
        <Button
          mode="text"
          onPress={() => navigation.navigate('Register')}
          style={styles.link}
          disabled={isSubmitting}
        >
          Don&apos;t have an account? Register
        </Button>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    marginTop: 16,
    paddingVertical: 6,
  },
  container: {
    backgroundColor: '#fff',
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  errorText: {
    marginBottom: 8,
    marginTop: -8,
  },
  input: {
    marginBottom: 4,
  },
  link: {
    marginTop: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 24,
    textAlign: 'center',
  },
});
