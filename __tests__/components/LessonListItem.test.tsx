import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Provider as PaperProvider } from 'react-native-paper';
import LessonListItem from '../../components/courses/LessonListItem';
import { LessonDetail } from '../../types';

// Wrapper component with Paper provider
const renderWithProvider = (component: React.ReactElement) => {
  return render(<PaperProvider>{component}</PaperProvider>);
};

// Mock lesson data
const createMockLesson = (overrides: Partial<LessonDetail> = {}): LessonDetail => ({
  id: 1,
  sectionId: 1,
  title: 'Introduction to English',
  lessonType: 'READING',
  content: '{}',
  orderIndex: 0,
  durationMinutes: 15,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  ...overrides,
});

describe('LessonListItem', () => {
  const mockOnPress = jest.fn();

  beforeEach(() => {
    mockOnPress.mockClear();
  });

  describe('Rendering', () => {
    it('should render lesson title', () => {
      const lesson = createMockLesson({ title: 'Test Lesson Title' });
      const { getByText } = renderWithProvider(
        <LessonListItem
          lesson={lesson}
          index={1}
          isEnrolled={true}
          isCompleted={false}
          onPress={mockOnPress}
        />
      );

      expect(getByText('Test Lesson Title')).toBeTruthy();
    });

    it('should render lesson index', () => {
      const lesson = createMockLesson();
      const { getByText } = renderWithProvider(
        <LessonListItem
          lesson={lesson}
          index={3}
          isEnrolled={true}
          isCompleted={false}
          onPress={mockOnPress}
        />
      );

      expect(getByText('3')).toBeTruthy();
    });

    it('should render lesson duration', () => {
      const lesson = createMockLesson({ durationMinutes: 20 });
      const { getByText } = renderWithProvider(
        <LessonListItem
          lesson={lesson}
          index={1}
          isEnrolled={true}
          isCompleted={false}
          onPress={mockOnPress}
        />
      );

      expect(getByText('20 min')).toBeTruthy();
    });

    it('should render Reading type badge', () => {
      const lesson = createMockLesson({ lessonType: 'READING' });
      const { getByText } = renderWithProvider(
        <LessonListItem
          lesson={lesson}
          index={1}
          isEnrolled={true}
          isCompleted={false}
          onPress={mockOnPress}
        />
      );

      expect(getByText('Reading')).toBeTruthy();
    });

    it('should render Listening type badge', () => {
      const lesson = createMockLesson({ lessonType: 'LISTENING' });
      const { getByText } = renderWithProvider(
        <LessonListItem
          lesson={lesson}
          index={1}
          isEnrolled={true}
          isCompleted={false}
          onPress={mockOnPress}
        />
      );

      expect(getByText('Listening')).toBeTruthy();
    });

    it('should render Quiz type badge', () => {
      const lesson = createMockLesson({ lessonType: 'QUIZ' });
      const { getByText } = renderWithProvider(
        <LessonListItem
          lesson={lesson}
          index={1}
          isEnrolled={true}
          isCompleted={false}
          onPress={mockOnPress}
        />
      );

      expect(getByText('Quiz')).toBeTruthy();
    });

    it('should render Speaking type badge', () => {
      const lesson = createMockLesson({ lessonType: 'SPEAKING' });
      const { getByText } = renderWithProvider(
        <LessonListItem
          lesson={lesson}
          index={1}
          isEnrolled={true}
          isCompleted={false}
          onPress={mockOnPress}
        />
      );

      expect(getByText('Speaking')).toBeTruthy();
    });
  });

  describe('Completion Status', () => {
    it('should show checkmark for completed lesson', () => {
      const lesson = createMockLesson();
      const { queryByText } = renderWithProvider(
        <LessonListItem
          lesson={lesson}
          index={1}
          isEnrolled={true}
          isCompleted={true}
          onPress={mockOnPress}
        />
      );

      // Index should not be shown when completed
      expect(queryByText('1')).toBeNull();
    });

    it('should show index for incomplete lesson', () => {
      const lesson = createMockLesson();
      const { getByText } = renderWithProvider(
        <LessonListItem
          lesson={lesson}
          index={5}
          isEnrolled={true}
          isCompleted={false}
          onPress={mockOnPress}
        />
      );

      expect(getByText('5')).toBeTruthy();
    });
  });

  describe('Interactions', () => {
    it('should call onPress when tapped', () => {
      const lesson = createMockLesson();
      const { getByText } = renderWithProvider(
        <LessonListItem
          lesson={lesson}
          index={1}
          isEnrolled={true}
          isCompleted={false}
          onPress={mockOnPress}
        />
      );

      fireEvent.press(getByText('Introduction to English'));
      expect(mockOnPress).toHaveBeenCalledTimes(1);
    });

    it('should not call onPress when not enrolled (locked)', () => {
      const lesson = createMockLesson();
      const { getByText } = renderWithProvider(
        <LessonListItem
          lesson={lesson}
          index={1}
          isEnrolled={false}
          isCompleted={false}
          onPress={mockOnPress}
        />
      );

      fireEvent.press(getByText('Introduction to English'));
      // onPress should not be called because the TouchableOpacity is disabled
      expect(mockOnPress).not.toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('should have correct accessibility label for enrolled lesson', () => {
      const lesson = createMockLesson({
        title: 'Test Lesson',
        lessonType: 'READING',
        durationMinutes: 10,
      });
      const { getByLabelText } = renderWithProvider(
        <LessonListItem
          lesson={lesson}
          index={1}
          isEnrolled={true}
          isCompleted={false}
          onPress={mockOnPress}
        />
      );

      expect(getByLabelText('Test Lesson, Reading, 10 minutes')).toBeTruthy();
    });

    it('should have correct accessibility label for completed lesson', () => {
      const lesson = createMockLesson({
        title: 'Test Lesson',
        lessonType: 'QUIZ',
        durationMinutes: 5,
      });
      const { getByLabelText } = renderWithProvider(
        <LessonListItem
          lesson={lesson}
          index={1}
          isEnrolled={true}
          isCompleted={true}
          onPress={mockOnPress}
        />
      );

      expect(getByLabelText('Test Lesson, Quiz, 5 minutes, completed')).toBeTruthy();
    });

    it('should have correct accessibility label for locked lesson', () => {
      const lesson = createMockLesson({
        title: 'Test Lesson',
        lessonType: 'LISTENING',
        durationMinutes: 20,
      });
      const { getByLabelText } = renderWithProvider(
        <LessonListItem
          lesson={lesson}
          index={1}
          isEnrolled={false}
          isCompleted={false}
          onPress={mockOnPress}
        />
      );

      expect(getByLabelText('Test Lesson, Listening, 20 minutes, locked')).toBeTruthy();
    });
  });
});
