import React, { useRef } from 'react';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './components/AuthProvider';
import { PushNotificationProvider } from './components/PushNotificationProvider';
import { NetworkProvider } from './components/NetworkProvider';
import { GlobalNetworkBanner } from './components/GlobalNetworkBanner';
import { QueryProvider } from './components/QueryProvider';
import CustomTabBar from './components/CustomTabBar';
import { useAuthStore } from './store/authStore';
import type { RootStackParamList, TabParamList } from './types/navigation';

// Screens
import LoginScreen from './app/auth/LoginScreen';
import RegisterScreen from './app/auth/RegisterScreen';
import HomeScreen from './app/tabs/HomeScreen';
import CoursesScreen from './app/tabs/CoursesScreen';
import ProfileScreen from './app/tabs/ProfileScreen';
import ProgressScreen from './app/tabs/ProgressScreen';
import CourseDetailScreen from './app/courses/CourseDetailScreen';
import LessonViewerScreen from './app/lessons/LessonViewerScreen';
import NotificationsScreen from './app/notifications/NotificationsScreen';
import EditProfileScreen from './app/profile/EditProfileScreen';
import SettingsScreen from './app/profile/SettingsScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

// Tab Navigator with custom tab bar
function TabNavigator() {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false, // We use CustomHeader in each screen
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Courses" component={CoursesScreen} />
      <Tab.Screen name="Progress" component={ProgressScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

/**
 * 🧭 Navigation Component
 * - Auth Gate: Switches between Auth and Main stacks based on authentication state
 * - Main Stack: Tab Navigator + nested screens (CourseDetail, LessonViewer)
 * - Auth Stack: Login + Register screens
 */
function Navigation({
  navigationRef,
}: {
  navigationRef: React.RefObject<NavigationContainerRef<RootStackParamList> | null>;
}) {
  const { isAuthenticated } = useAuthStore();

  return (
    <NavigationContainer ref={navigationRef}>
      <PushNotificationProvider navigationRef={navigationRef as never}>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            animation: 'fade', // Smooth transition between stacks
          }}
        >
          {isAuthenticated ? (
            <Stack.Group>
              <Stack.Screen name="Main" component={TabNavigator} />
              <Stack.Screen
                name="CourseDetail"
                component={CourseDetailScreen}
                options={{
                  headerShown: true,
                  title: 'Course Details',
                  headerStyle: {
                    backgroundColor: '#6200ee',
                  },
                  headerTintColor: '#ffffff',
                  headerTitleStyle: {
                    fontWeight: 'bold',
                  },
                }}
              />
              <Stack.Screen
                name="LessonViewer"
                component={LessonViewerScreen}
                options={{
                  headerShown: true,
                  title: 'Lesson',
                  headerStyle: {
                    backgroundColor: '#6200ee',
                  },
                  headerTintColor: '#ffffff',
                  headerTitleStyle: {
                    fontWeight: 'bold',
                  },
                }}
              />
              <Stack.Screen
                name="Notifications"
                component={NotificationsScreen}
                options={{
                  headerShown: false, // NotificationsScreen has its own header
                }}
              />
              <Stack.Screen
                name="EditProfile"
                component={EditProfileScreen}
                options={{
                  headerShown: false, // EditProfileScreen has its own header
                }}
              />
              <Stack.Screen
                name="Settings"
                component={SettingsScreen}
                options={{
                  headerShown: false, // SettingsScreen has its own header
                }}
              />
            </Stack.Group>
          ) : (
            <Stack.Group>
              <Stack.Screen
                name="Login"
                component={LoginScreen}
                options={{ title: 'Welcome Back' }}
              />
              <Stack.Screen
                name="Register"
                component={RegisterScreen}
                options={{ title: 'Create Account' }}
              />
            </Stack.Group>
          )}
        </Stack.Navigator>
      </PushNotificationProvider>
    </NavigationContainer>
  );
}

export default function App() {
  const navigationRef = useRef<NavigationContainerRef<RootStackParamList> | null>(null);

  return (
    <SafeAreaProvider>
      <QueryProvider>
        <NetworkProvider>
          <AuthProvider>
            <GlobalNetworkBanner />
            <Navigation navigationRef={navigationRef} />
          </AuthProvider>
        </NetworkProvider>
      </QueryProvider>
    </SafeAreaProvider>
  );
}
