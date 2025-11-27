import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, TouchableOpacity } from 'react-native';
import {
  Title,
  Card,
  Paragraph,
  Button,
  Chip,
  Text,
  ActivityIndicator,
  Searchbar,
} from 'react-native-paper';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import CustomHeader from '../../components/CustomHeader';
import { courseService, PaginatedCoursesResponse } from '../../services/courseService';
import { enrollmentService } from '../../services/enrollmentService';
import { Course, Enrollment } from '../../types';
import { RootStackParamList } from '../../types/navigation';
import { getUserFriendlyErrorMessage } from '../../utils/errorMessages';
import { useDebounce } from '../../hooks/useDebounce';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// CEFR Level colors
const LEVEL_COLORS: Record<string, string> = {
  A1: '#4caf50',
  A2: '#8bc34a',
  B1: '#ff9800',
  B2: '#ff5722',
  C1: '#9c27b0',
  C2: '#673ab7',
};

const CEFR_LEVELS = ['All', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

// Course Card Component
interface CourseCardProps {
  course: Course;
  enrollment?: Enrollment;
  onPress: () => void;
}

function CourseCard({ course, enrollment, onPress }: CourseCardProps) {
  const isEnrolled = !!enrollment;
  const progress = enrollment?.progressPercentage || 0;

  return (
    <Card style={styles.card} onPress={onPress}>
      <Card.Content>
        <View style={styles.cardHeader}>
          <Title style={styles.courseTitle} numberOfLines={2}>
            {course.title}
          </Title>
          <View style={styles.badges}>
            <Chip
              style={[
                styles.levelChip,
                { backgroundColor: LEVEL_COLORS[course.cefrLevel] || '#757575' },
              ]}
              textStyle={styles.levelChipText}
            >
              {course.cefrLevel}
            </Chip>
            {isEnrolled && (
              <Chip style={styles.enrolledChip} textStyle={styles.enrolledChipText}>
                {progress > 0 ? `${progress}%` : 'Enrolled'}
              </Chip>
            )}
          </View>
        </View>
        <Paragraph style={styles.description} numberOfLines={2}>
          {course.description}
        </Paragraph>
        <View style={styles.metaRow}>
          <Text style={styles.metaText}>📚 {course.sectionCount || 0} sections</Text>
          {course.durationMinutes && (
            <Text style={styles.metaText}>⏱️ {Math.round(course.durationMinutes / 60)}h</Text>
          )}
        </View>
      </Card.Content>
      <Card.Actions style={styles.cardActions}>
        <Button
          mode="contained"
          style={styles.viewButton}
          labelStyle={styles.viewButtonLabel}
          onPress={onPress}
        >
          {isEnrolled ? 'Continue' : 'View Details'}
        </Button>
      </Card.Actions>
    </Card>
  );
}

export default function CoursesScreen() {
  const navigation = useNavigation<NavigationProp>();

  // State
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('All');
  const debouncedSearch = useDebounce(searchQuery, 300);

  // Fetch courses
  const fetchCourses = useCallback(
    async (page: number = 0, append: boolean = false) => {
      try {
        if (page === 0 && !append) {
          setIsLoading(true);
        }
        setError(null);

        let response: PaginatedCoursesResponse;

        // Use search endpoint if there's a query or level filter
        if (debouncedSearch || selectedLevel !== 'All') {
          response = await courseService.searchCourses({
            title: debouncedSearch || undefined,
            cefrLevel: selectedLevel !== 'All' ? selectedLevel : undefined,
            page,
            size: 10,
            sort: 'createdAt,desc',
          });
        } else {
          response = await courseService.getCourses(page, 10);
        }

        if (append) {
          setCourses((prev) => [...prev, ...response.content]);
        } else {
          setCourses(response.content);
        }

        setTotalPages(response.totalPages);
        setTotalElements(response.totalElements);
        setCurrentPage(response.pageable.pageNumber);
      } catch (err) {
        const message = getUserFriendlyErrorMessage(err);
        setError(message);
        console.error('Failed to fetch courses:', err);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [debouncedSearch, selectedLevel]
  );

  // Fetch enrollments
  const fetchEnrollments = useCallback(async () => {
    try {
      const data = await enrollmentService.getMyEnrollments();
      setEnrollments(data);
    } catch (err) {
      console.error('Failed to fetch enrollments:', err);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchCourses(0, false);
    fetchEnrollments();
  }, []);

  // Reload when search/filter changes
  useEffect(() => {
    fetchCourses(0, false);
  }, [debouncedSearch, selectedLevel]);

  // Refresh on focus
  useFocusEffect(
    useCallback(() => {
      fetchEnrollments();
    }, [fetchEnrollments])
  );

  // Pull to refresh
  const handleRefresh = () => {
    setIsRefreshing(true);
    setCurrentPage(0);
    fetchCourses(0, false);
    fetchEnrollments();
  };

  // Load more
  const handleLoadMore = () => {
    if (isLoadingMore || currentPage >= totalPages - 1) {
      return;
    }
    setIsLoadingMore(true);
    fetchCourses(currentPage + 1, true);
  };

  // Navigate to course detail
  const handleViewCourse = (course: Course) => {
    navigation.navigate('CourseDetail', {
      courseId: course.id,
      courseTitle: course.title,
    });
  };

  // Handle search from header
  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  // Handle level filter
  const handleLevelFilter = (level: string) => {
    setSelectedLevel(level);
  };

  // Get enrollment for a course
  const getEnrollment = (courseId: number): Enrollment | undefined => {
    return enrollments.find((e) => e.courseId === courseId);
  };

  // Render course item
  const renderItem = ({ item }: { item: Course }) => (
    <CourseCard
      course={item}
      enrollment={getEnrollment(item.id)}
      onPress={() => handleViewCourse(item)}
    />
  );

  // Render empty state
  const renderEmpty = () => {
    if (isLoading) {
      return null;
    }

    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyEmoji}>🔍</Text>
        <Text style={styles.emptyTitle}>No courses found</Text>
        <Paragraph style={styles.emptyText}>
          {debouncedSearch || selectedLevel !== 'All'
            ? 'Try adjusting your search or filters'
            : 'Check back later for new courses'}
        </Paragraph>
        {(debouncedSearch || selectedLevel !== 'All') && (
          <Button
            mode="outlined"
            style={styles.clearButton}
            onPress={() => {
              setSearchQuery('');
              setSelectedLevel('All');
            }}
          >
            Clear Filters
          </Button>
        )}
      </View>
    );
  };

  // Render footer (loading more indicator)
  const renderFooter = () => {
    if (!isLoadingMore) {
      return <View style={styles.footerSpacer} />;
    }
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#6200ee" />
        <Text style={styles.loadingMoreText}>Loading more...</Text>
      </View>
    );
  };

  // Render header (filters)
  const renderHeader = () => (
    <View style={styles.listHeader}>
      {/* Level Filter Chips */}
      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          data={CEFR_LEVELS}
          keyExtractor={(item) => item}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.filterChip, selectedLevel === item && styles.filterChipActive]}
              onPress={() => handleLevelFilter(item)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedLevel === item && styles.filterChipTextActive,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={styles.filterList}
        />
      </View>

      {/* Results count */}
      <View style={styles.resultsRow}>
        <Text style={styles.resultsText}>
          {totalElements} course{totalElements !== 1 ? 's' : ''} available
        </Text>
      </View>
    </View>
  );

  // Error state
  if (error && courses.length === 0) {
    return (
      <View style={styles.container}>
        <CustomHeader
          title="Courses"
          showSearch={true}
          onSearch={handleSearch}
          showNotifications={false}
        />
        <View style={styles.errorContainer}>
          <Text style={styles.emptyEmoji}>😕</Text>
          <Text style={styles.emptyTitle}>Something went wrong</Text>
          <Paragraph style={styles.emptyText}>{error}</Paragraph>
          <Button
            mode="contained"
            style={styles.retryButton}
            onPress={() => fetchCourses(0, false)}
          >
            Try Again
          </Button>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Custom Header with Search */}
      <CustomHeader
        title="Courses"
        showSearch={true}
        onSearch={handleSearch}
        showNotifications={false}
      />

      {isLoading && courses.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6200ee" />
          <Text style={styles.loadingText}>Loading courses...</Text>
        </View>
      ) : (
        <FlatList
          data={courses}
          renderItem={renderItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={renderEmpty}
          ListHeaderComponent={renderHeader}
          ListFooterComponent={renderFooter}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={['#6200ee']}
              tintColor="#6200ee"
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badges: {
    alignItems: 'flex-end',
    flexDirection: 'column',
    gap: 4,
  },
  card: {
    borderRadius: 12,
    elevation: 2,
    marginBottom: 12,
  },
  cardActions: {
    borderTopColor: '#f0f0f0',
    borderTopWidth: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  cardHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  clearButton: {
    borderColor: '#6200ee',
    marginTop: 16,
  },
  container: {
    backgroundColor: '#f5f5f5',
    flex: 1,
  },
  courseTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    marginRight: 8,
  },
  description: {
    color: '#666666',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    color: '#666666',
    marginTop: 4,
    paddingHorizontal: 24,
    textAlign: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  enrolledChip: {
    backgroundColor: '#e3f2fd',
    borderRadius: 12,
    height: 24,
  },
  enrolledChipText: {
    color: '#1976d2',
    fontSize: 11,
    fontWeight: '600',
  },
  errorContainer: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  filterChip: {
    backgroundColor: '#ffffff',
    borderColor: '#e0e0e0',
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  filterChipActive: {
    backgroundColor: '#6200ee',
    borderColor: '#6200ee',
  },
  filterChipText: {
    color: '#666666',
    fontSize: 13,
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: '#ffffff',
  },
  filterContainer: {
    marginBottom: 8,
  },
  filterList: {
    paddingHorizontal: 0,
  },
  footerLoader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  footerSpacer: {
    height: 24,
  },
  levelChip: {
    borderRadius: 12,
    height: 24,
  },
  levelChipText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  list: {
    paddingBottom: 24,
    paddingHorizontal: 16,
  },
  listHeader: {
    paddingTop: 8,
  },
  loadingContainer: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  loadingMoreText: {
    color: '#666666',
    fontSize: 13,
    marginLeft: 8,
  },
  loadingText: {
    color: '#666666',
    marginTop: 12,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 16,
  },
  metaText: {
    color: '#888888',
    fontSize: 13,
  },
  resultsRow: {
    marginBottom: 8,
    paddingVertical: 4,
  },
  resultsText: {
    color: '#888888',
    fontSize: 13,
  },
  retryButton: {
    backgroundColor: '#6200ee',
    borderRadius: 24,
    marginTop: 16,
  },
  viewButton: {
    backgroundColor: '#6200ee',
    borderRadius: 20,
  },
  viewButtonLabel: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
});
