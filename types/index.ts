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
