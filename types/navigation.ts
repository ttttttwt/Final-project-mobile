/**
 * 🧭 Navigation Type Definitions
 * - Type-safe navigation params for all screens
 * - Supports both Stack and Tab navigators
 */

import { NavigatorScreenParams } from '@react-navigation/native';

/**
 * Tab Navigator Params
 */
export type TabParamList = {
  Home: undefined;
  Courses: undefined;
  Progress: undefined;
  Profile: undefined;
};

/**
 * Root Stack Navigator Params (includes Auth + Main + nested screens)
 */
export type RootStackParamList = {
  // Auth Stack
  Login: undefined;
  Register: undefined;

  // Main Stack (Tab Navigator)
  Main: NavigatorScreenParams<TabParamList>;

  // Nested Screens (accessible from tabs)
  CourseDetail: {
    courseId: number;
    courseTitle?: string;
  };
  LessonViewer: {
    lessonId: number;
    courseId: number;
    lessonTitle?: string;
  };
  Notifications: undefined;

  // Profile Screens
  EditProfile: undefined;
  Settings: undefined;
};

/**
 * Navigation Prop Types for type-safe navigation
 * This makes TypeScript autocomplete work for navigation.navigate()
 */
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-interface
    interface RootParamList extends RootStackParamList {}
  }
}
