import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, Alert, Dimensions } from 'react-native';
import { Text, Button, Surface, ActivityIndicator, Chip, Snackbar } from 'react-native-paper';
import FastImage from 'react-native-fast-image';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../types/navigation';
import { Course, Section, LessonDetail } from '../../types';
import { courseService } from '../../services/courseService';
import { enrollmentService } from '../../services/enrollmentService';
import { progressService } from '../../services/progressService';
import { SectionCard } from '../../components/courses';
import { getUserFriendlyErrorMessage } from '../../utils/errorMessages';

type CourseDetailRouteProp = RouteProp<RootStackParamList, 'CourseDetail'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const THUMBNAIL_HEIGHT = 200;

/**
 * CEFR Level colors for badges
 */
const CEFR_COLORS: Record<string, { bg: string; text: string }> = {
  A1: { bg: '#e8f5e9', text: '#2e7d32' },
  A2: { bg: '#e3f2fd', text: '#1565c0' },
  B1: { bg: '#fff8e1', text: '#f57f17' },
  B2: { bg: '#fff3e0', text: '#e65100' },
  C1: { bg: '#ffebee', text: '#c62828' },
  C2: { bg: '#f3e5f5', text: '#6a1b9a' },
};

/**
 * CourseDetailScreen
 *
 * Displays detailed course information including:
 * - Course thumbnail, title, description
 * - CEFR level badge
 * - Course stats (lessons, duration, sections)
 * - Enrollment button / status
 * - Curriculum with collapsible sections
 * - Lesson list with type icons and completion status
 */
export default function CourseDetailScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<CourseDetailRouteProp>();
  const { courseId } = route.params;

  // State
  const [course, setCourse] = useState<Course | null>(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [completedLessonIds, setCompletedLessonIds] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  /**
   * Fetch course data and enrollment status
   */
  const fetchCourseData = useCallback(async () => {
    try {
      setError(null);

      // Fetch course with sections
      const courseData = await courseService.getCourseWithSections(courseId);
      setCourse(courseData);

      // Update navigation title
      navigation.setOptions({ title: courseData.title });

      // Check enrollment status
      const enrolled = await enrollmentService.isEnrolled(courseId);
      setIsEnrolled(enrolled);

      // If enrolled, fetch progress
      if (enrolled) {
        try {
          const progress = await progressService.getCourseProgress(courseId);
          const completed = progress.lessonProgress
            .filter((l) => l.status === 'COMPLETED')
            .map((l) => l.lessonId);
          setCompletedLessonIds(completed);
        } catch (progressError) {
          console.warn('Failed to fetch progress:', progressError);
        }
      }
    } catch (err) {
      console.error('Error fetching course:', err);
      const errorMessage = getUserFriendlyErrorMessage(err);
      setError(errorMessage);

      // Check if 404
      if ((err as { response?: { status?: number } }).response?.status === 404) {
        setError('Course not found');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [courseId, navigation]);

  useEffect(() => {
    fetchCourseData();
  }, [fetchCourseData]);

  /**
   * Handle pull-to-refresh
   */
  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchCourseData();
  }, [fetchCourseData]);

  /**
   * Handle enrollment
   */
  const handleEnroll = async () => {
    if (!course) {
      return;
    }

    setIsEnrolling(true);
    try {
      await enrollmentService.enroll(course.id);
      setIsEnrolled(true);
      setSnackbarMessage('Successfully enrolled! You can now access all lessons.');
      setSnackbarVisible(true);

      // Fetch progress after enrollment
      try {
        const progress = await progressService.getCourseProgress(course.id);
        const completed = progress.lessonProgress
          .filter((l) => l.status === 'COMPLETED')
          .map((l) => l.lessonId);
        setCompletedLessonIds(completed);
      } catch {
        // Progress fetch failed, but enrollment succeeded
      }
    } catch (err) {
      console.error('Error enrolling:', err);
      const status = (err as { response?: { status?: number } }).response?.status;

      if (status === 409) {
        setIsEnrolled(true);
        setSnackbarMessage('You are already enrolled in this course');
        setSnackbarVisible(true);
      } else if (status === 404) {
        Alert.alert('Error', 'Course not found');
      } else {
        Alert.alert('Error', 'Failed to enroll. Please try again.');
      }
    } finally {
      setIsEnrolling(false);
    }
  };

  /**
   * Handle lesson press - navigate to lesson viewer
   */
  const handleLessonPress = (lesson: LessonDetail) => {
    if (!isEnrolled) {
      Alert.alert('Enrollment Required', 'Please enroll in this course to access the lessons.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Enroll Now', onPress: handleEnroll },
      ]);
      return;
    }

    navigation.navigate('LessonViewer', {
      lessonId: lesson.id,
      courseId: courseId,
      lessonTitle: lesson.title,
    });
  };

  /**
   * Calculate course statistics
   */
  const getCourseStats = () => {
    if (!course?.sections) {
      return { totalLessons: 0, totalDuration: 0, sectionCount: 0 };
    }

    const totalLessons = course.sections.reduce(
      (sum, section) => sum + (section.lessons?.length || 0),
      0
    );

    const totalDuration = course.sections.reduce(
      (sum, section) =>
        sum +
        (section.lessons?.reduce((sectionSum, lesson) => sectionSum + lesson.durationMinutes, 0) ||
          0),
      0
    );

    return {
      totalLessons,
      totalDuration,
      sectionCount: course.sections.length,
    };
  };

  // Loading state
  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6200ee" />
        <Text style={styles.loadingText}>Loading course...</Text>
      </View>
    );
  }

  // Error state
  if (error || !course) {
    return (
      <View style={styles.centerContainer}>
        <MaterialCommunityIcons name="alert-circle-outline" size={64} color="#e74c3c" />
        <Text style={styles.errorTitle}>
          {error === 'Course not found' ? 'Course Not Found' : 'Something went wrong'}
        </Text>
        <Text style={styles.errorMessage}>{error || 'Unable to load course details'}</Text>
        <Button mode="contained" onPress={() => navigation.goBack()} style={styles.errorButton}>
          Go Back
        </Button>
      </View>
    );
  }

  const { totalLessons, totalDuration, sectionCount } = getCourseStats();
  const cefrColor = CEFR_COLORS[course.cefrLevel] || CEFR_COLORS.A1;

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={['#6200ee']}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Course Thumbnail */}
        {course.thumbnailUrl ? (
          <FastImage
            source={{
              uri: course.thumbnailUrl,
              priority: FastImage.priority.high,
            }}
            style={styles.thumbnail}
            resizeMode={FastImage.resizeMode.cover}
          />
        ) : (
          <View style={[styles.thumbnail, styles.placeholderThumbnail]}>
            <MaterialCommunityIcons name="book-open-page-variant" size={64} color="#ccc" />
          </View>
        )}

        {/* Course Info Card */}
        <Surface style={styles.infoCard} elevation={2}>
          {/* CEFR Badge */}
          <Chip
            style={[styles.cefrBadge, { backgroundColor: cefrColor.bg }]}
            textStyle={[styles.cefrBadgeText, { color: cefrColor.text }]}
          >
            {course.cefrLevel} Level
          </Chip>

          {/* Title */}
          <Text style={styles.courseTitle}>{course.title}</Text>

          {/* Description */}
          <Text style={styles.courseDescription}>{course.description}</Text>

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <MaterialCommunityIcons name="book-open-variant" size={20} color="#666" />
              <Text style={styles.statText}>
                {totalLessons} lesson{totalLessons !== 1 ? 's' : ''}
              </Text>
            </View>
            <View style={styles.statItem}>
              <MaterialCommunityIcons name="clock-outline" size={20} color="#666" />
              <Text style={styles.statText}>
                {Math.ceil(totalDuration / 60)} hour{Math.ceil(totalDuration / 60) !== 1 ? 's' : ''}
              </Text>
            </View>
            <View style={styles.statItem}>
              <MaterialCommunityIcons name="folder-outline" size={20} color="#666" />
              <Text style={styles.statText}>
                {sectionCount} section{sectionCount !== 1 ? 's' : ''}
              </Text>
            </View>
          </View>

          {/* Enrollment Status / Button */}
          {isEnrolled ? (
            <View style={styles.enrolledContainer}>
              <MaterialCommunityIcons name="check-circle" size={24} color="#4caf50" />
              <Text style={styles.enrolledText}>You&apos;re enrolled in this course</Text>
            </View>
          ) : (
            <Button
              mode="contained"
              onPress={handleEnroll}
              loading={isEnrolling}
              disabled={isEnrolling}
              style={styles.enrollButton}
              contentStyle={styles.enrollButtonContent}
              labelStyle={styles.enrollButtonLabel}
            >
              {isEnrolling ? 'Enrolling...' : 'Enroll Now'}
            </Button>
          )}
        </Surface>

        {/* Course Curriculum */}
        <View style={styles.curriculumSection}>
          <Text style={styles.curriculumTitle}>Course Curriculum</Text>

          {course.sections && course.sections.length > 0 ? (
            course.sections.map((section: Section, index: number) => (
              <SectionCard
                key={section.id}
                section={section}
                sectionIndex={index}
                isEnrolled={isEnrolled}
                courseId={course.id}
                completedLessonIds={completedLessonIds}
                onLessonPress={handleLessonPress}
              />
            ))
          ) : (
            <Surface style={styles.emptySection} elevation={1}>
              <MaterialCommunityIcons name="book-open-variant" size={48} color="#ccc" />
              <Text style={styles.emptyText}>No curriculum available yet</Text>
              <Text style={styles.emptySubtext}>Check back later!</Text>
            </Surface>
          )}
        </View>
      </ScrollView>

      {/* Snackbar for notifications */}
      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={4000}
        action={{
          label: 'OK',
          onPress: () => setSnackbarVisible(false),
        }}
      >
        {snackbarMessage}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  cefrBadge: {
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  cefrBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  centerContainer: {
    alignItems: 'center',
    backgroundColor: '#fff',
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  container: {
    backgroundColor: '#f5f5f5',
    flex: 1,
  },
  courseDescription: {
    color: '#666',
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 16,
  },
  courseTitle: {
    color: '#333',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  curriculumSection: {
    paddingBottom: 32,
    paddingHorizontal: 16,
  },
  curriculumTitle: {
    color: '#333',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  emptySection: {
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 32,
  },
  emptySubtext: {
    color: '#aaa',
    fontSize: 13,
    marginTop: 4,
  },
  emptyText: {
    color: '#999',
    fontSize: 15,
    marginTop: 12,
  },
  enrollButton: {
    backgroundColor: '#6200ee',
    borderRadius: 8,
    marginTop: 8,
  },
  enrollButtonContent: {
    height: 48,
  },
  enrollButtonLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  enrolledContainer: {
    alignItems: 'center',
    backgroundColor: '#e8f5e9',
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 8,
    paddingVertical: 12,
  },
  enrolledText: {
    color: '#2e7d32',
    fontSize: 15,
    fontWeight: '600',
    marginLeft: 8,
  },
  errorButton: {
    marginTop: 16,
  },
  errorMessage: {
    color: '#999',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  errorTitle: {
    color: '#333',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginHorizontal: 16,
    marginTop: -32,
    padding: 20,
  },
  loadingText: {
    color: '#666',
    fontSize: 14,
    marginTop: 12,
  },
  placeholderThumbnail: {
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingBottom: 20,
  },
  scrollView: {
    flex: 1,
  },
  statItem: {
    alignItems: 'center',
    flexDirection: 'row',
    marginRight: 16,
  },
  statText: {
    color: '#666',
    fontSize: 13,
    marginLeft: 6,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  thumbnail: {
    height: THUMBNAIL_HEIGHT,
    width: SCREEN_WIDTH,
  },
});
