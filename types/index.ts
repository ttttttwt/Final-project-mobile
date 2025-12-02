// ==================== USER ====================

export interface User {
  userId: string;
  email: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  bio?: string;
  phoneNumber?: string;
  avatarUrl?: string;
  timezone?: string;
  language?: string;
  currentLevel?: string;
  learningGoal?: string;
  createdAt: string;
  updatedAt: string;
  // Legacy field for backward compatibility
  id?: string;
  role?: 'USER' | 'ADMIN';
}

// ==================== AUTH ====================

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  confirmPassword: string;
  fullName: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  tokenType?: string;
  expiresIn?: number;
}

export interface TokenResponse extends AuthTokens {
  refreshToken: string;
}

export interface AuthResponse extends AuthTokens {
  refreshToken: string;
  user: User;
  message?: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse extends AuthTokens {}

// ==================== COURSE ====================

export interface Course {
  id: number;
  title: string;
  description: string;
  thumbnailUrl?: string;
  cefrLevel: string;
  isPublished: boolean;
  sectionCount: number;
  createdAt: string;
  updatedAt: string;
  sections?: Section[];
  // Legacy fields for backward compatibility
  courseId?: string;
  level?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  durationMinutes?: number;
  imageUrl?: string;
  totalLessons?: number;
  isActive?: boolean;
}

export interface Section {
  id: number;
  courseId: number;
  title: string;
  orderIndex: number;
  lessonCount: number;
  createdAt: string;
  lessons?: LessonDetail[];
}

export interface Enrollment {
  id: number;
  courseId: number;
  courseTitle: string;
  thumbnailUrl?: string;
  cefrLevel: string;
  enrolledAt: string;
  progressPercentage: number;
  completedAt?: string | null;
  isCompleted: boolean;
}

// ==================== LESSON ====================

export type LessonType = 'READING' | 'LISTENING' | 'QUIZ' | 'SPEAKING';

export type QuestionType =
  | 'multiple_choice'
  | 'true_false'
  | 'short_answer'
  | 'fill_blank'
  | 'matching';

export interface Lesson {
  id: number;
  sectionId: number;
  title: string;
  lessonType: LessonType;
  content: string; // JSONB string
  orderIndex: number;
  durationMinutes: number;
  createdAt: string;
  updatedAt: string;
}

export interface LessonDetail extends Lesson {}

// ==================== READING LESSON ====================

export interface ReadingPassage {
  text: string;
  title?: string;
}

export interface ReadingQuestion {
  question: string;
  type: 'multiple_choice' | 'true_false' | 'short_answer';
  options?: string[];
  correctAnswer: string | number | boolean;
  explanation?: string;
}

export interface VocabularyItem {
  word: string;
  definition: string;
  example?: string;
  partOfSpeech?: string;
}

export interface ReadingContent {
  passages: ReadingPassage[];
  questions: ReadingQuestion[];
  vocabulary?: VocabularyItem[];
}

// ==================== LISTENING LESSON ====================

export interface ListeningQuestion {
  question: string;
  type: 'multiple_choice' | 'true_false' | 'fill_blank';
  options?: string[];
  correctAnswer: string | number | boolean;
  explanation?: string;
  timestamp?: number;
}

export interface ListeningVocabulary {
  word: string;
  definition: string;
  timestamp?: number;
}

export interface ListeningContent {
  audioUrl: string;
  duration: number;
  transcript: string;
  showTranscript?: boolean;
  questions: ListeningQuestion[];
  vocabulary?: ListeningVocabulary[];
}

// ==================== QUIZ LESSON ====================

export interface QuizQuestion {
  question: string;
  type: QuestionType;
  options?: string[];
  correctAnswer: string | number | string[] | boolean;
  points?: number;
  explanation?: string;
  hint?: string;
}

export interface QuizContent {
  title?: string;
  instructions?: string;
  timeLimit?: number;
  passingScore?: number;
  questions: QuizQuestion[];
}

// ==================== SPEAKING LESSON ====================

export interface SpeakingPrompt {
  prompt: string;
  context?: string;
  sampleAnswers?: string[];
  targetGrammar?: string[];
  targetVocabulary?: string[];
}

export interface RolePlaySettings {
  aiPersona?: string;
  turns?: number;
  enableFeedback?: boolean;
}

export interface SpeakingContent {
  scenario: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  prompts: SpeakingPrompt[];
  rolePlaySettings?: RolePlaySettings;
}

// ==================== PARSED LESSON ====================

export type ParsedLesson<T = ReadingContent | ListeningContent | QuizContent | SpeakingContent> =
  Omit<Lesson, 'content'> & {
    parsedContent: T;
  };

export type ReadingLesson = ParsedLesson<ReadingContent>;
export type ListeningLesson = ParsedLesson<ListeningContent>;
export type QuizLesson = ParsedLesson<QuizContent>;
export type SpeakingLesson = ParsedLesson<SpeakingContent>;

// ==================== PROGRESS ====================

export interface LessonProgress {
  lessonId: number;
  isCompleted: boolean;
  completedAt?: string;
  score?: number;
}

export interface CourseProgress {
  courseId: number;
  progressPercentage: number;
  completedLessons: number;
  totalLessons: number;
  lessons: LessonProgress[];
}

// ==================== LEARNING PATH ====================

export interface LearningPath {
  id: number;
  title: string;
  description: string;
  cefrLevel: string;
  isRecommended: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserPathProgress {
  pathId: number;
  startedAt: string;
  progressPercentage: number;
  completedCourses: number;
  totalCourses: number;
}

// ==================== DASHBOARD / STATS ====================

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: string | null;
  isActiveToday: boolean;
  totalActiveDays: number;
}

export interface DashboardStats {
  enrolledCourses: number;
  completedLessons: number;
  totalLessons: number;
  currentStreak: number;
  longestStreak: number;
  totalStudyMinutes: number;
  averageScore: number;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  currentProgress: number;
  targetProgress: number;
  unit: string;
  isCompleted: boolean;
}

export interface Activity {
  id: string;
  type: string;
  description: string;
  timestamp: string;
  link: string;
  score: number;
}

export interface Recommendation {
  id: string;
  title: string;
  description: string;
  type: 'COURSE' | 'LESSON' | 'TIP' | 'CHALLENGE';
  link?: string;
  reason: string;
  imageUrl?: string;
}

export interface DashboardOverview {
  stats: DashboardStats;
  weeklyGoals: Goal[];
  recentActivities: Activity[];
  recommendations: Recommendation[];
}

export interface DailyActivity {
  date: string;
  lessonsCompleted: number;
  timeSpentMinutes: number;
}

export interface ProgressSummary {
  totalLessonsCompleted: number;
  totalTimeSpentMinutes: number;
  averageTimePerLesson: number;
  activeDays: number;
  dailyActivities: DailyActivity[];
}

// ==================== PROGRESS DTOs ====================

export interface LessonProgressDTO {
  id: number;
  lessonId: number;
  userId: number;
  isCompleted: boolean;
  score?: number;
  completedAt: string;
  resultDetails?: string;
}

export interface LessonProgressSummary {
  lessonId: number;
  lessonTitle: string;
  lessonType: string;
  sectionTitle: string;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
  score?: number;
  attempts: number;
}

export interface CourseProgressDTO {
  courseId: number;
  courseTitle: string;
  cefrLevel: string;
  totalLessons: number;
  completedLessons: number;
  progressPercentage: number;
  lessonProgress: LessonProgressSummary[];
}

// ==================== NOTIFICATIONS ====================

/**
 * Notification type enum matching backend NotificationType
 */
export type NotificationType =
  | 'COURSE_PUBLISHED'
  | 'LESSON_ADDED'
  | 'ENROLLMENT_CONFIRMED'
  | 'LESSON_COMPLETED'
  | 'COURSE_COMPLETED'
  | 'ACHIEVEMENT_UNLOCKED'
  | 'STREAK_REMINDER'
  | 'STREAK_LOST'
  | 'STREAK_MILESTONE'
  | 'LEVEL_UP'
  | 'SYSTEM_ANNOUNCEMENT'
  | 'MAINTENANCE_NOTICE';

/**
 * Notification priority levels
 */
export type NotificationPriority = 'HIGH' | 'NORMAL' | 'LOW';

/**
 * Notification category for grouping
 */
export type NotificationCategory = 'LEARNING' | 'ACHIEVEMENT' | 'ENGAGEMENT' | 'SYSTEM';

/**
 * Notification data payload - type-specific additional data
 */
export interface NotificationData {
  courseId?: string | number;
  courseTitle?: string;
  courseThumbnail?: string;
  cefrLevel?: string;
  lessonId?: string | number;
  lessonTitle?: string;
  lessonType?: string;
  sectionTitle?: string;
  completionTime?: number;
  certificateUrl?: string;
  achievementId?: string;
  achievementName?: string;
  achievementIcon?: string;
  description?: string;
  streakDays?: number;
  milestone?: string;
  reward?: string;
  [key: string]: unknown;
}

/**
 * Notification entity - matches backend NotificationDTO
 */
export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  data: NotificationData;
  priority: NotificationPriority;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
  expiresAt?: string | null;
}

/**
 * Unread count response - matches backend UnreadCountDTO
 */
export interface UnreadCountDTO {
  unreadCount: number;
  highPriorityCount: number;
}

/**
 * Notification preferences - matches backend NotificationPreferencesDTO
 */
export interface NotificationPreferences {
  // Channel preferences
  inAppEnabled: boolean;
  emailEnabled: boolean;
  pushEnabled: boolean;

  // Type preferences
  learningEnabled: boolean;
  achievementsEnabled: boolean;
  remindersEnabled: boolean;
  systemEnabled: boolean;

  // Quiet hours
  quietHoursStart?: string | null;
  quietHoursEnd?: string | null;
  quietHoursTimezone?: string;
}

/**
 * Paginated notifications response
 */
export interface PaginatedNotifications {
  content: Notification[];
  pageable: {
    pageNumber: number;
    pageSize: number;
  };
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

// ==================== PUSH NOTIFICATIONS ====================

/**
 * Push notification token types
 */
export type PushTokenType = 'expo' | 'fcm' | 'apns';

/**
 * Push notification permission status
 */
export type PushPermissionStatus = 'granted' | 'denied' | 'undetermined';

/**
 * Push notification token info
 */
export interface PushNotificationToken {
  token: string;
  type: PushTokenType;
  platform: 'ios' | 'android' | 'web';
}

/**
 * Device registration for push notifications
 */
export interface DeviceRegistration {
  pushToken: string;
  tokenType: PushTokenType;
  platform: 'ios' | 'android';
  deviceId?: string;
  deviceModel?: string;
  osVersion?: string;
}

/**
 * Push notification state
 */
export interface PushNotificationState {
  token: string | null;
  permissionStatus: PushPermissionStatus;
  isRegistered: boolean;
}

/**
 * Local notification schedule options
 */
export interface LocalNotificationOptions {
  title: string;
  body: string;
  data?: Record<string, unknown>;
  channelId?: string;
  sound?: string;
  badge?: number;
}
