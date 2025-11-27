import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { Text, Surface } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Section, LessonDetail } from '../../types';
import LessonListItem from './LessonListItem';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface SectionCardProps {
  section: Section;
  sectionIndex: number;
  isEnrolled: boolean;
  courseId: number;
  completedLessonIds: number[];
  onLessonPress: (lesson: LessonDetail) => void;
}

/**
 * SectionCard Component
 *
 * Displays a collapsible section with its lessons.
 * Shows section title, lesson count, and expand/collapse functionality.
 */
export default function SectionCard({
  section,
  sectionIndex,
  isEnrolled,
  courseId: _courseId, // eslint-disable-line @typescript-eslint/no-unused-vars
  completedLessonIds,
  onLessonPress,
}: SectionCardProps) {
  const [isExpanded, setIsExpanded] = useState(sectionIndex === 0); // First section expanded by default
  const rotateAnim = useRef(new Animated.Value(sectionIndex === 0 ? 1 : 0)).current;

  // Calculate completed lessons in this section
  const completedInSection =
    section.lessons?.filter((l) => completedLessonIds.includes(l.id)).length || 0;
  const totalInSection = section.lessons?.length || 0;
  const progressPercentage = totalInSection > 0 ? (completedInSection / totalInSection) * 100 : 0;

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsExpanded(!isExpanded);
    Animated.timing(rotateAnim, {
      toValue: isExpanded ? 0 : 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const rotateInterpolate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '90deg'],
  });

  return (
    <Surface style={styles.container} elevation={1}>
      {/* Section Header */}
      <TouchableOpacity
        style={styles.header}
        onPress={toggleExpand}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`${section.title}, ${totalInSection} lessons, ${isExpanded ? 'collapse' : 'expand'}`}
        accessibilityState={{ expanded: isExpanded }}
      >
        <View style={styles.headerLeft}>
          <Animated.View style={{ transform: [{ rotate: rotateInterpolate }] }}>
            <MaterialCommunityIcons name="chevron-right" size={24} color="#666" />
          </Animated.View>
          <View style={styles.headerText}>
            <Text style={styles.sectionTitle} numberOfLines={2}>
              {section.title || `Section ${sectionIndex + 1}`}
            </Text>
            <Text style={styles.lessonCount}>
              {totalInSection} lesson{totalInSection !== 1 ? 's' : ''}
              {isEnrolled && completedInSection > 0 && ` • ${completedInSection} completed`}
            </Text>
          </View>
        </View>

        {/* Progress indicator for enrolled users */}
        {isEnrolled && totalInSection > 0 && (
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progressPercentage}%` }]} />
            </View>
            <Text style={styles.progressText}>{Math.round(progressPercentage)}%</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Lessons List */}
      {isExpanded && (
        <View style={styles.lessonsContainer}>
          {section.lessons && section.lessons.length > 0 ? (
            section.lessons.map((lesson, index) => (
              <LessonListItem
                key={lesson.id}
                lesson={lesson}
                index={index + 1}
                isEnrolled={isEnrolled}
                isCompleted={completedLessonIds.includes(lesson.id)}
                onPress={() => onLessonPress(lesson)}
              />
            ))
          ) : (
            <View style={styles.emptyLessons}>
              <MaterialCommunityIcons name="book-open-variant" size={32} color="#ccc" />
              <Text style={styles.emptyText}>No lessons in this section yet</Text>
            </View>
          )}
        </View>
      )}
    </Surface>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
  },
  emptyLessons: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyText: {
    color: '#999',
    fontSize: 14,
    marginTop: 8,
  },
  header: {
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
  },
  headerLeft: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
  },
  headerText: {
    flex: 1,
    marginLeft: 8,
  },
  lessonCount: {
    color: '#666',
    fontSize: 13,
    marginTop: 2,
  },
  lessonsContainer: {
    borderTopColor: '#eee',
    borderTopWidth: 1,
  },
  progressBar: {
    backgroundColor: '#e0e0e0',
    borderRadius: 3,
    height: 6,
    overflow: 'hidden',
    width: 50,
  },
  progressContainer: {
    alignItems: 'center',
    flexDirection: 'row',
    marginLeft: 12,
  },
  progressFill: {
    backgroundColor: '#4caf50',
    height: '100%',
  },
  progressText: {
    color: '#666',
    fontSize: 12,
    marginLeft: 6,
  },
  sectionTitle: {
    color: '#333',
    fontSize: 15,
    fontWeight: '600',
  },
});
