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
import FastImage from 'react-native-fast-image';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import CustomHeader from '../../components/CustomHeader';
import { Course, Enrollment } from '../../types';
import { RootStackParamList } from '../../types/navigation';
import { getUserFriendlyErrorMessage } from '../../utils/errorMessages';
import { useDebounce } from '../../hooks/useDebounce';
import { useCourses, useSearchCourses, useMyEnrollments } from '../../hooks/useCourses';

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
      {/* Course Thumbnail */}
      {course.thumbnailUrl && (
        <FastImage
          source={{
            uri: course.thumbnailUrl,
            priority: FastImage.priority.normal,
          }}
          style={styles.cardThumbnail}
          resizeMode={FastImage.resizeMode.cover}
        />
      )}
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

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [currentPage, setCurrentPage] = useState(0);
  const debouncedSearch = useDebounce(searchQuery, 300);

  // Use React Query hooks for data fetching with caching
  const hasFilters = Boolean(debouncedSearch || selectedLevel !== 'All');

  // Fetch courses with or without filters
  const coursesQuery = useCourses(currentPage, 10, {
    enabled: !hasFilters,
  });

  const searchQueryResult = useSearchCourses(
    {
      title: debouncedSearch || undefined,
      cefrLevel: selectedLevel !== 'All' ? selectedLevel : undefined,
      page: currentPage,
      size: 10,
    },
    {
      enabled: hasFilters,
    }
  );

  // Choose the appropriate query based on filters
  const activeQuery = hasFilters ? searchQueryResult : coursesQuery;
  const { data, isLoading, isError, error, refetch, isFetching } = activeQuery;

  // Fetch enrollments
  const { data: enrollments = [], refetch: refetchEnrollments } = useMyEnrollments();

  // Extract courses data
  const courses = data?.content || [];
  const totalPages = data?.totalPages || 0;
  const totalElements = data?.totalElements || 0;

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(0);
  }, [debouncedSearch, selectedLevel]);

  // Refresh enrollments on focus
  useFocusEffect(
    useCallback(() => {
      refetchEnrollments();
    }, [refetchEnrollments])
  );

  // Pull to refresh
  const handleRefresh = useCallback(() => {
    setCurrentPage(0);
    refetch();
    refetchEnrollments();
  }, [refetch, refetchEnrollments]);

  // Load more
  const handleLoadMore = useCallback(() => {
    if (isFetching || currentPage >= totalPages - 1) {
      return;
    }
    setCurrentPage((prev) => prev + 1);
  }, [isFetching, currentPage, totalPages]);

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
    if (!isFetching || currentPage === 0) {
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
  if (isError && courses.length === 0) {
    const errorMessage = getUserFriendlyErrorMessage(error);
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
          <Paragraph style={styles.emptyText}>{errorMessage}</Paragraph>
          <Button mode="contained" style={styles.retryButton} onPress={() => refetch()}>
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

      {isLoading ? (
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
              refreshing={isFetching && currentPage === 0}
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
    overflow: 'hidden',
  },
  cardThumbnail: {
    height: 150,
    width: '100%',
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
