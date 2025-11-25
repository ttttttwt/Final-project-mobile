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
 * 📝 Register Form Validation Schema
 * - Full name required (2-50 chars)
 * - Email must be valid format
 * - Password minimum 8 characters
 * - Confirm password must match password
 */
const registerSchema = z
  .object({
    fullName: z
      .string()
      .min(2, 'Name must be at least 2 characters')
      .max(50, 'Name is too long')
      .regex(/^[a-zA-Z\s]+$/, 'Name can only contain letters and spaces'),
    email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(100, 'Password is too long')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormData = z.infer<typeof registerSchema>;

interface RegisterScreenProps {
  navigation: any;
}

export default function RegisterScreen({ navigation }: RegisterScreenProps) {
  const { register: registerUser, error: authError, clearError } = useAuthStore();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
    mode: 'onBlur',
  });

  const password = watch('password');

  const onSubmit = async (data: RegisterFormData) => {
    clearError();

    try {
      // Register automatically logs in and navigates via auth gate
      await registerUser(data);
      Alert.alert('Success', 'Account created successfully! Welcome to LEXIA.', [{ text: 'OK' }]);
    } catch (err) {
      console.error('Registration error:', err);
      const title = getErrorTitle(err);
      Alert.alert(title, authError || 'Failed to create account. Please try again.');
    }
  };

  // Calculate password strength
  const getPasswordStrength = (
    pwd: string
  ): { label: string; color: string; percentage: number } => {
    if (!pwd) {
      return { label: '', color: '#e0e0e0', percentage: 0 };
    }

    let strength = 0;
    if (pwd.length >= 8) {
      strength += 25;
    }
    if (pwd.length >= 12) {
      strength += 25;
    }
    if (/[A-Z]/.test(pwd)) {
      strength += 15;
    }
    if (/[a-z]/.test(pwd)) {
      strength += 15;
    }
    if (/[0-9]/.test(pwd)) {
      strength += 10;
    }
    if (/[^A-Za-z0-9]/.test(pwd)) {
      strength += 10;
    }

    if (strength < 40) {
      return { label: 'Weak', color: '#f44336', percentage: strength };
    }
    if (strength < 70) {
      return { label: 'Medium', color: '#ff9800', percentage: strength };
    }
    return { label: 'Strong', color: '#4caf50', percentage: strength };
  };

  const passwordStrength = getPasswordStrength(password || '');

  return (
    <>
      <NetworkStatusBanner />
      <ScrollView contentContainerStyle={styles.container}>
        <Title style={styles.title}>Create Account</Title>

        {/* Full Name Field */}
        <Controller
          control={control}
          name="fullName"
          render={({ field: { onChange, onBlur, value } }) => (
            <View>
              <TextInput
                label="Full Name"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                mode="outlined"
                style={styles.input}
                error={!!errors.fullName}
                disabled={isSubmitting}
              />
              {errors.fullName && (
                <HelperText type="error" visible={!!errors.fullName} style={styles.errorText}>
                  {errors.fullName.message}
                </HelperText>
              )}
            </View>
          )}
        />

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
              {/* Password Strength Indicator */}
              {value && (
                <View style={styles.strengthContainer}>
                  <View style={styles.strengthBar}>
                    <View
                      style={[
                        styles.strengthFill,
                        {
                          width: `${passwordStrength.percentage}%`,
                          backgroundColor: passwordStrength.color,
                        },
                      ]}
                    />
                  </View>
                  <HelperText type="info" visible style={styles.strengthText}>
                    Strength: {passwordStrength.label}
                  </HelperText>
                </View>
              )}
              {errors.password && (
                <HelperText type="error" visible={!!errors.password} style={styles.errorText}>
                  {errors.password.message}
                </HelperText>
              )}
            </View>
          )}
        />

        {/* Confirm Password Field */}
        <Controller
          control={control}
          name="confirmPassword"
          render={({ field: { onChange, onBlur, value } }) => (
            <View>
              <TextInput
                label="Confirm Password"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                mode="outlined"
                secureTextEntry
                style={styles.input}
                error={!!errors.confirmPassword}
                disabled={isSubmitting}
              />
              {errors.confirmPassword && (
                <HelperText
                  type="error"
                  visible={!!errors.confirmPassword}
                  style={styles.errorText}
                >
                  {errors.confirmPassword.message}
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
          {isSubmitting ? 'Creating Account...' : 'Register'}
        </Button>

        {/* Login Link */}
        <Button
          mode="text"
          onPress={() => navigation.navigate('Login')}
          style={styles.link}
          disabled={isSubmitting}
        >
          Already have an account? Login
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
  strengthBar: {
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    height: 4,
    overflow: 'hidden',
    width: '100%',
  },
  strengthContainer: {
    marginBottom: 8,
    marginTop: 4,
  },
  strengthFill: {
    height: '100%',
  },
  strengthText: {
    fontSize: 12,
    marginTop: 2,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 24,
    textAlign: 'center',
  },
});
