/**
 * Lesson Viewer Screen
 *
 * Main screen for viewing lesson content
 * Routes to appropriate lesson type component based on lesson type
 *
 * Supports:
 * - READING: Markdown text with vocabulary and questions
 * - LISTENING: Audio player with transcript and questions
 * - QUIZ: Interactive quiz with multiple question types
 * - SPEAKING: Voice recording practice with prompts
 */

import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { Text, Button, IconButton, Snackbar, Surface } from 'react-native-paper';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { RootStackParamList } from '../../types/navigation';
import { lessonService, parseLessonContent } from '../../services/lessonService';
import { progressService } from '../../services/progressService';
import {
  ReadingContent,
  ListeningContent,
  QuizContent,
  SpeakingContent,
  ParsedLesson,
  LessonProgressDTO,
} from '../../types';
import { getUserFriendlyErrorMessage } from '../../utils/errorMessages';

// Lesson components
import {
  ReadingLesson,
  ListeningLesson,
  QuizLesson,
  SpeakingLesson,
} from '../../components/lessons';

type LessonViewerRouteProp = RouteProp<RootStackParamList, 'LessonViewer'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'LessonViewer'>;

type AnyParsedLesson = ParsedLesson<
  ReadingContent | ListeningContent | QuizContent | SpeakingContent
>;

export default function LessonViewerScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<LessonViewerRouteProp>();
  const { lessonId, courseId, lessonTitle } = route.params;

  // State
  const [lesson, setLesson] = useState<AnyParsedLesson | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCompleting, setIsCompleting] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarVisible, setSnackbarVisible] = useState(false);

  // Navigation state
  const [lessonPosition, setLessonPosition] = useState<{
    current: number;
    total: number;
    hasNext: boolean;
    hasPrevious: boolean;
    nextLessonId: number | null;
    previousLessonId: number | null;
  } | null>(null);

  // Fetch lesson data
  const fetchLesson = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Fetch lesson and position in parallel
      const [lessonData, positionData] = await Promise.all([
        lessonService.getLessonById(lessonId),
        lessonService.getLessonPosition(courseId, lessonId),
      ]);

      // Parse lesson content based on lesson type
      const parsedLesson = parseLessonContent<
        ReadingContent | ListeningContent | QuizContent | SpeakingContent
      >(lessonData);
      setLesson(parsedLesson);
      setLessonPosition(positionData);

      // Check if already completed
      try {
        const progress = await progressService.getCourseProgress(courseId);
        const lessonProgress = progress.lessonProgress?.find((lp) => lp.lessonId === lessonId);
        if (lessonProgress?.status === 'COMPLETED') {
          setIsCompleted(true);
        }
      } catch {
        // Ignore progress fetch errors - user might not be enrolled yet
      }

      // Update navigation title
      navigation.setOptions({
        title: lessonData.title || lessonTitle || 'Lesson',
        headerRight: () => (
          <View style={styles.headerRight}>
            {positionData && (
              <Text style={styles.lessonPosition}>
                {positionData.current}/{positionData.total}
              </Text>
            )}
          </View>
        ),
      });
    } catch (err) {
      const message = getUserFriendlyErrorMessage(err);
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [lessonId, courseId, lessonTitle, navigation]);

  useEffect(() => {
    fetchLesson();
  }, [fetchLesson]);

  // Handle lesson completion
  const handleComplete = useCallback(
    async (score: number, answers: Record<number, any>) => {
      if (isCompleting || isCompleted) {
        return;
      }

      try {
        setIsCompleting(true);

        // Prepare result details
        const resultDetails = JSON.stringify({
          score,
          answers,
          completedAt: new Date().toISOString(),
          lessonType: lesson?.lessonType,
        });

        // Mark lesson as complete (may be queued if offline)
        const result = await progressService.completeLesson(lessonId, resultDetails);

        setIsCompleted(true);
        
        // Show appropriate message based on whether it was queued offline
        if ((result as LessonProgressDTO & { _offline?: boolean })._offline) {
          setSnackbarMessage(`📱 Lesson saved offline! Score: ${score}% - Will sync when online`);
        } else {
          setSnackbarMessage(`🎉 Lesson completed! Score: ${score}%`);
        }
        setSnackbarVisible(true);
      } catch (err) {
        const message = getUserFriendlyErrorMessage(err);
        Alert.alert('Error', message);
      } finally {
        setIsCompleting(false);
      }
    },
    [lessonId, lesson?.lessonType, isCompleting, isCompleted]
  );

  // Navigate to next lesson
  const goToNextLesson = useCallback(() => {
    if (lessonPosition?.nextLessonId) {
      navigation.replace('LessonViewer', {
        lessonId: lessonPosition.nextLessonId,
        courseId,
      });
    }
  }, [navigation, lessonPosition, courseId]);

  // Navigate to previous lesson
  const goToPreviousLesson = useCallback(() => {
    if (lessonPosition?.previousLessonId) {
      navigation.replace('LessonViewer', {
        lessonId: lessonPosition.previousLessonId,
        courseId,
      });
    }
  }, [navigation, lessonPosition, courseId]);

  // Render lesson content based on type
  const renderLessonContent = () => {
    if (!lesson) {
      return null;
    }

    const commonProps = {
      onComplete: handleComplete,
      isCompleted,
    };

    switch (lesson.lessonType) {
      case 'READING':
        return <ReadingLesson content={lesson.parsedContent as ReadingContent} {...commonProps} />;

      case 'LISTENING':
        return (
          <ListeningLesson content={lesson.parsedContent as ListeningContent} {...commonProps} />
        );

      case 'QUIZ':
        return <QuizLesson content={lesson.parsedContent as QuizContent} {...commonProps} />;

      case 'SPEAKING':
        return (
          <SpeakingLesson content={lesson.parsedContent as SpeakingContent} {...commonProps} />
        );

      default:
        return (
          <View style={styles.unsupportedContainer}>
            <IconButton icon="alert-circle-outline" size={48} iconColor="#FF9800" />
            <Text style={styles.unsupportedText}>Unsupported lesson type: {lesson.lessonType}</Text>
          </View>
        );
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6200ee" />
        <Text style={styles.loadingText}>Loading lesson...</Text>
      </View>
    );
  }

  // Error state
  if (error) {
    return (
      <View style={styles.centerContainer}>
        <IconButton icon="alert-circle" size={48} iconColor="#F44336" />
        <Text style={styles.errorText}>{error}</Text>
        <Button mode="contained" onPress={fetchLesson} style={styles.retryButton}>
          Try Again
        </Button>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Lesson Content */}
      {renderLessonContent()}

      {/* Navigation Footer */}
      {isCompleted && lessonPosition && (
        <Surface style={styles.navigationFooter} elevation={4}>
          <View style={styles.navigationButtons}>
            <Button
              mode="outlined"
              onPress={goToPreviousLesson}
              disabled={!lessonPosition.hasPrevious}
              icon="chevron-left"
              style={styles.navButton}
            >
              Previous
            </Button>

            {lessonPosition.hasNext ? (
              <Button
                mode="contained"
                onPress={goToNextLesson}
                icon="chevron-right"
                contentStyle={styles.navButtonContent}
                style={styles.navButton}
              >
                Next Lesson
              </Button>
            ) : (
              <Button
                mode="contained"
                onPress={() => navigation.navigate('CourseDetail', { courseId })}
                icon="check-circle"
                style={styles.navButton}
              >
                Back to Course
              </Button>
            )}
          </View>
        </Surface>
      )}

      {/* Snackbar */}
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
  centerContainer: {
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  container: {
    backgroundColor: '#f5f5f5',
    flex: 1,
  },
  errorText: {
    color: '#F44336',
    fontSize: 16,
    marginTop: 8,
    textAlign: 'center',
  },
  headerRight: {
    alignItems: 'center',
    flexDirection: 'row',
    marginRight: 8,
  },
  lessonPosition: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  loadingText: {
    color: '#666',
    fontSize: 16,
    marginTop: 12,
  },
  navButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  navButtonContent: {
    flexDirection: 'row-reverse',
  },
  navigationButtons: {
    flexDirection: 'row',
  },
  navigationFooter: {
    backgroundColor: '#fff',
    borderTopColor: '#e0e0e0',
    borderTopWidth: 1,
    padding: 16,
  },
  retryButton: {
    marginTop: 16,
  },
  unsupportedContainer: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  unsupportedText: {
    color: '#FF9800',
    fontSize: 16,
    marginTop: 8,
    textAlign: 'center',
  },
});
