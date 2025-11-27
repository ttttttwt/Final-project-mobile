import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Provider as PaperProvider } from 'react-native-paper';
import SectionCard from '../../components/courses/SectionCard';
import { Section, LessonDetail } from '../../types';

// Wrapper component with Paper provider
const renderWithProvider = (component: React.ReactElement) => {
  return render(<PaperProvider>{component}</PaperProvider>);
};

// Mock lesson data
const createMockLesson = (id: number, title: string): LessonDetail => ({
  id,
  sectionId: 1,
  title,
  lessonType: 'READING',
  content: '{}',
  orderIndex: id,
  durationMinutes: 10,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
});

// Mock section data
const createMockSection = (overrides: Partial<Section> = {}): Section => ({
  id: 1,
  courseId: 1,
  title: 'Getting Started',
  orderIndex: 0,
  lessonCount: 3,
  createdAt: '2024-01-01T00:00:00Z',
  lessons: [
    createMockLesson(1, 'Lesson 1'),
    createMockLesson(2, 'Lesson 2'),
    createMockLesson(3, 'Lesson 3'),
  ],
  ...overrides,
});

describe('SectionCard', () => {
  const mockOnLessonPress = jest.fn();

  beforeEach(() => {
    mockOnLessonPress.mockClear();
  });

  describe('Rendering', () => {
    it('should render section title', () => {
      const section = createMockSection({ title: 'Test Section' });
      const { getByText } = renderWithProvider(
        <SectionCard
          section={section}
          sectionIndex={0}
          isEnrolled={true}
          courseId={1}
          completedLessonIds={[]}
          onLessonPress={mockOnLessonPress}
        />
      );

      expect(getByText('Test Section')).toBeTruthy();
    });

    it('should render lesson count', () => {
      const section = createMockSection({
        lessonCount: 5,
        lessons: [
          createMockLesson(1, 'Lesson 1'),
          createMockLesson(2, 'Lesson 2'),
          createMockLesson(3, 'Lesson 3'),
          createMockLesson(4, 'Lesson 4'),
          createMockLesson(5, 'Lesson 5'),
        ],
      });
      const { getByText } = renderWithProvider(
        <SectionCard
          section={section}
          sectionIndex={0}
          isEnrolled={true}
          courseId={1}
          completedLessonIds={[]}
          onLessonPress={mockOnLessonPress}
        />
      );

      expect(getByText('5 lessons')).toBeTruthy();
    });

    it('should render "1 lesson" for single lesson', () => {
      const section = createMockSection({
        lessonCount: 1,
        lessons: [createMockLesson(1, 'Only Lesson')],
      });
      const { getByText } = renderWithProvider(
        <SectionCard
          section={section}
          sectionIndex={0}
          isEnrolled={true}
          courseId={1}
          completedLessonIds={[]}
          onLessonPress={mockOnLessonPress}
        />
      );

      expect(getByText('1 lesson')).toBeTruthy();
    });

    it('should render all lessons when expanded', () => {
      const section = createMockSection();
      const { getByText } = renderWithProvider(
        <SectionCard
          section={section}
          sectionIndex={0} // First section is expanded by default
          isEnrolled={true}
          courseId={1}
          completedLessonIds={[]}
          onLessonPress={mockOnLessonPress}
        />
      );

      expect(getByText('Lesson 1')).toBeTruthy();
      expect(getByText('Lesson 2')).toBeTruthy();
      expect(getByText('Lesson 3')).toBeTruthy();
    });

    it('should show default title when section title is empty', () => {
      const section = createMockSection({ title: '' });
      const { getByText } = renderWithProvider(
        <SectionCard
          section={section}
          sectionIndex={2}
          isEnrolled={true}
          courseId={1}
          completedLessonIds={[]}
          onLessonPress={mockOnLessonPress}
        />
      );

      expect(getByText('Section 3')).toBeTruthy();
    });
  });

  describe('Progress', () => {
    it('should show completed count for enrolled users', () => {
      const section = createMockSection();
      const { getByText } = renderWithProvider(
        <SectionCard
          section={section}
          sectionIndex={0}
          isEnrolled={true}
          courseId={1}
          completedLessonIds={[1, 2]}
          onLessonPress={mockOnLessonPress}
        />
      );

      expect(getByText(/2 completed/)).toBeTruthy();
    });

    it('should not show completed count for non-enrolled users', () => {
      const section = createMockSection();
      const { queryByText } = renderWithProvider(
        <SectionCard
          section={section}
          sectionIndex={0}
          isEnrolled={false}
          courseId={1}
          completedLessonIds={[]}
          onLessonPress={mockOnLessonPress}
        />
      );

      expect(queryByText(/completed/)).toBeNull();
    });

    it('should show progress percentage', () => {
      const section = createMockSection();
      const { getByText } = renderWithProvider(
        <SectionCard
          section={section}
          sectionIndex={0}
          isEnrolled={true}
          courseId={1}
          completedLessonIds={[1]} // 1 of 3 = 33%
          onLessonPress={mockOnLessonPress}
        />
      );

      expect(getByText('33%')).toBeTruthy();
    });
  });

  describe('Expand/Collapse', () => {
    it('should be expanded by default for first section (sectionIndex 0)', () => {
      const section = createMockSection();
      const { getByText } = renderWithProvider(
        <SectionCard
          section={section}
          sectionIndex={0}
          isEnrolled={true}
          courseId={1}
          completedLessonIds={[]}
          onLessonPress={mockOnLessonPress}
        />
      );

      // Lessons should be visible
      expect(getByText('Lesson 1')).toBeTruthy();
    });

    it('should be collapsed by default for non-first sections', () => {
      const section = createMockSection();
      const { queryByText } = renderWithProvider(
        <SectionCard
          section={section}
          sectionIndex={1} // Not first section
          isEnrolled={true}
          courseId={1}
          completedLessonIds={[]}
          onLessonPress={mockOnLessonPress}
        />
      );

      // Lessons should not be visible
      expect(queryByText('Lesson 1')).toBeNull();
    });

    it('should toggle expand/collapse on header press', () => {
      const section = createMockSection();
      const { getByText, queryByText } = renderWithProvider(
        <SectionCard
          section={section}
          sectionIndex={0}
          isEnrolled={true}
          courseId={1}
          completedLessonIds={[]}
          onLessonPress={mockOnLessonPress}
        />
      );

      // Initially expanded
      expect(getByText('Lesson 1')).toBeTruthy();

      // Tap to collapse
      fireEvent.press(getByText('Getting Started'));
      expect(queryByText('Lesson 1')).toBeNull();

      // Tap to expand
      fireEvent.press(getByText('Getting Started'));
      expect(getByText('Lesson 1')).toBeTruthy();
    });
  });

  describe('Lesson Press', () => {
    it('should call onLessonPress when lesson is tapped', () => {
      const section = createMockSection();
      const { getByText } = renderWithProvider(
        <SectionCard
          section={section}
          sectionIndex={0}
          isEnrolled={true}
          courseId={1}
          completedLessonIds={[]}
          onLessonPress={mockOnLessonPress}
        />
      );

      fireEvent.press(getByText('Lesson 1'));
      expect(mockOnLessonPress).toHaveBeenCalledWith(section.lessons?.[0]);
    });
  });

  describe('Empty State', () => {
    it('should show empty message when no lessons', () => {
      const section = createMockSection({ lessons: [] });
      const { getByText } = renderWithProvider(
        <SectionCard
          section={section}
          sectionIndex={0}
          isEnrolled={true}
          courseId={1}
          completedLessonIds={[]}
          onLessonPress={mockOnLessonPress}
        />
      );

      expect(getByText('No lessons in this section yet')).toBeTruthy();
    });
  });

  describe('Accessibility', () => {
    it('should have correct accessibility label on header', () => {
      const section = createMockSection({ title: 'Test Section' });
      const { getByLabelText } = renderWithProvider(
        <SectionCard
          section={section}
          sectionIndex={0}
          isEnrolled={true}
          courseId={1}
          completedLessonIds={[]}
          onLessonPress={mockOnLessonPress}
        />
      );

      expect(getByLabelText('Test Section, 3 lessons, collapse')).toBeTruthy();
    });
  });
});
