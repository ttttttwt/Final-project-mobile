import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { LessonDetail, LessonType } from '../../types';

interface LessonListItemProps {
  lesson: LessonDetail;
  index: number;
  isEnrolled: boolean;
  isCompleted: boolean;
  onPress: () => void;
}

/**
 * Get icon name based on lesson type
 */
const getLessonTypeIcon = (type: LessonType): string => {
  switch (type) {
    case 'READING':
      return 'book-open-page-variant';
    case 'LISTENING':
      return 'headphones';
    case 'QUIZ':
      return 'help-circle';
    case 'SPEAKING':
      return 'microphone';
    default:
      return 'book-open-variant';
  }
};

/**
 * Get color based on lesson type
 */
const getLessonTypeColor = (type: LessonType): string => {
  switch (type) {
    case 'READING':
      return '#2196f3'; // Blue
    case 'LISTENING':
      return '#9c27b0'; // Purple
    case 'QUIZ':
      return '#ff9800'; // Orange
    case 'SPEAKING':
      return '#4caf50'; // Green
    default:
      return '#6200ee';
  }
};

/**
 * Get human-readable lesson type label
 */
const getLessonTypeLabel = (type: LessonType): string => {
  switch (type) {
    case 'READING':
      return 'Reading';
    case 'LISTENING':
      return 'Listening';
    case 'QUIZ':
      return 'Quiz';
    case 'SPEAKING':
      return 'Speaking';
    default:
      return 'Lesson';
  }
};

/**
 * LessonListItem Component
 *
 * Displays a single lesson item in the section list.
 * Shows lesson type icon, title, duration, and completion status.
 */
export default function LessonListItem({
  lesson,
  index,
  isEnrolled,
  isCompleted,
  onPress,
}: LessonListItemProps) {
  const iconName = getLessonTypeIcon(lesson.lessonType);
  const typeColor = getLessonTypeColor(lesson.lessonType);
  const typeLabel = getLessonTypeLabel(lesson.lessonType);

  const isLocked = !isEnrolled;

  return (
    <TouchableOpacity
      style={[styles.container, isCompleted && styles.completedContainer]}
      onPress={onPress}
      disabled={isLocked}
      activeOpacity={isLocked ? 1 : 0.7}
      accessibilityRole="button"
      accessibilityLabel={`${lesson.title}, ${typeLabel}, ${lesson.durationMinutes} minutes${isCompleted ? ', completed' : ''}${isLocked ? ', locked' : ''}`}
      accessibilityState={{ disabled: isLocked }}
    >
      {/* Lesson Index */}
      <View
        style={[
          styles.indexContainer,
          isCompleted ? styles.indexContainerCompleted : styles.indexContainerDefault,
        ]}
      >
        {isCompleted ? (
          <MaterialCommunityIcons name="check" size={16} color="#4caf50" />
        ) : (
          <Text style={styles.indexText}>{index}</Text>
        )}
      </View>

      {/* Lesson Type Icon */}
      <View style={[styles.typeIconContainer, { backgroundColor: `${typeColor}15` }]}>
        <MaterialCommunityIcons name={iconName} size={20} color={typeColor} />
      </View>

      {/* Lesson Info */}
      <View style={styles.infoContainer}>
        <Text style={[styles.title, isCompleted && styles.completedTitle]} numberOfLines={2}>
          {lesson.title}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.typeBadge}>{typeLabel}</Text>
          <View style={styles.durationContainer}>
            <MaterialCommunityIcons name="clock-outline" size={12} color="#999" />
            <Text style={styles.duration}>{lesson.durationMinutes} min</Text>
          </View>
        </View>
      </View>

      {/* Right Icon */}
      <View style={styles.rightIcon}>
        {isLocked ? (
          <MaterialCommunityIcons name="lock" size={20} color="#ccc" />
        ) : isCompleted ? (
          <MaterialCommunityIcons name="check-circle" size={20} color="#4caf50" />
        ) : (
          <MaterialCommunityIcons name="chevron-right" size={20} color="#ccc" />
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  completedContainer: {
    backgroundColor: '#fafff9',
  },
  completedTitle: {
    color: '#666',
  },
  container: {
    alignItems: 'center',
    backgroundColor: '#fff',
    borderBottomColor: '#f0f0f0',
    borderBottomWidth: 1,
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  duration: {
    color: '#999',
    fontSize: 12,
    marginLeft: 4,
  },
  durationContainer: {
    alignItems: 'center',
    flexDirection: 'row',
    marginLeft: 10,
  },
  indexContainer: {
    alignItems: 'center',
    borderRadius: 12,
    height: 24,
    justifyContent: 'center',
    marginRight: 10,
    width: 24,
  },
  indexContainerCompleted: {
    backgroundColor: '#e8f5e9',
  },
  indexContainerDefault: {
    backgroundColor: '#f5f5f5',
  },
  indexText: {
    color: '#666',
    fontSize: 12,
    fontWeight: '600',
  },
  infoContainer: {
    flex: 1,
    marginLeft: 10,
  },
  metaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: 4,
  },
  rightIcon: {
    marginLeft: 8,
  },
  title: {
    color: '#333',
    fontSize: 14,
    fontWeight: '500',
  },
  typeBadge: {
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    color: '#666',
    fontSize: 11,
    overflow: 'hidden',
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  typeIconContainer: {
    alignItems: 'center',
    borderRadius: 8,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
});
