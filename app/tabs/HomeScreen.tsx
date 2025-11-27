import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import {
  Text,
  Title,
  Card,
  Paragraph,
  Button,
  ActivityIndicator,
  ProgressBar,
} from 'react-native-paper';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import CustomHeader from '../../components/CustomHeader';
import { progressService } from '../../services/progressService';
import { enrollmentService } from '../../services/enrollmentService';
import { DashboardStats, Enrollment, Recommendation } from '../../types';
import { RootStackParamList } from '../../types/navigation';
import { getUserFriendlyErrorMessage } from '../../utils/errorMessages';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Stats Card Component
interface StatsCardProps {
  emoji: string;
  value: string | number;
  label: string;
  backgroundColor: string;
  isLoading?: boolean;
}

function StatsCard({ emoji, value, label, backgroundColor, isLoading }: StatsCardProps) {
  return (
    <Card style={[styles.statCard, { backgroundColor }]}>
      <Card.Content style={styles.statContent}>
        <Text style={styles.statEmoji}>{emoji}</Text>
        {isLoading ? (
          <ActivityIndicator size="small" color="#6200ee" style={styles.statLoader} />
        ) : (
          <Text style={styles.statValue}>{value}</Text>
        )}
        <Text style={styles.statLabel}>{label}</Text>
      </Card.Content>
    </Card>
  );
}

// Continue Learning Card Component
interface ContinueLearningCardProps {
  enrollment: Enrollment;
  onContinue: () => void;
}

function ContinueLearningCard({ enrollment, onContinue }: ContinueLearningCardProps) {
  return (
    <Card style={styles.enrollmentCard}>
      <Card.Content>
        <View style={styles.enrollmentHeader}>
          <Title style={styles.enrollmentTitle} numberOfLines={1}>
            {enrollment.courseTitle}
          </Title>
          <View
            style={[styles.levelBadge, { backgroundColor: getLevelColor(enrollment.cefrLevel) }]}
          >
            <Text style={styles.levelBadgeText}>{enrollment.cefrLevel}</Text>
          </View>
        </View>
        <View style={styles.progressContainer}>
          <View style={styles.progressInfo}>
            <Text style={styles.progressText}>{enrollment.progressPercentage}% complete</Text>
          </View>
          <ProgressBar
            progress={enrollment.progressPercentage / 100}
            color="#6200ee"
            style={styles.progressBar}
          />
        </View>
      </Card.Content>
      <Card.Actions style={styles.enrollmentActions}>
        <Button
          mode="contained"
          style={styles.continueButton}
          labelStyle={styles.continueButtonLabel}
          onPress={onContinue}
        >
          Continue Learning
        </Button>
      </Card.Actions>
    </Card>
  );
}

// Helper function for level colors
function getLevelColor(level: string): string {
  const colors: Record<string, string> = {
    A1: '#4caf50',
    A2: '#8bc34a',
    B1: '#ff9800',
    B2: '#ff5722',
    C1: '#9c27b0',
    C2: '#673ab7',
  };
  return colors[level] || '#757575';
}

// Format study time
function formatStudyTime(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export default function HomeScreen() {
  const navigation = useNavigation<NavigationProp>();
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Fetch dashboard data
  const fetchDashboardData = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setIsLoading(true);
      }
      setError(null);

      // Fetch dashboard overview and enrollments in parallel
      const [dashboardData, enrollmentsData] = await Promise.all([
        progressService.getDashboardOverview(),
        enrollmentService.getMyEnrollments(),
      ]);

      setStats(dashboardData.stats);
      setRecommendations(dashboardData.recommendations || []);
      setEnrollments(enrollmentsData);
    } catch (err) {
      const message = getUserFriendlyErrorMessage(err);
      setError(message);
      console.error('Failed to fetch dashboard data:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Refresh on focus
  useFocusEffect(
    useCallback(() => {
      fetchDashboardData(false);
    }, [fetchDashboardData])
  );

  // Pull to refresh
  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchDashboardData(false);
  };

  // Navigate to course detail
  const handleContinueCourse = (enrollment: Enrollment) => {
    navigation.navigate('CourseDetail', {
      courseId: enrollment.courseId,
      courseTitle: enrollment.courseTitle,
    });
  };

  // Navigate to courses
  const handleBrowseCourses = () => {
    navigation.navigate('Main', { screen: 'Courses' });
  };

  // Get active enrollments (not completed, sorted by progress)
  const activeEnrollments = enrollments
    .filter((e) => !e.isCompleted)
    .sort((a, b) => b.progressPercentage - a.progressPercentage);

  // Get first recommendation
  const topRecommendation = recommendations[0];

  if (error && !stats) {
    return (
      <View style={styles.container}>
        <CustomHeader
          title="Home"
          showGreeting={true}
          showNotifications={true}
          notificationCount={0}
        />
        <View style={styles.errorContainer}>
          <Text style={styles.errorEmoji}>😕</Text>
          <Text style={styles.errorTitle}>Something went wrong</Text>
          <Paragraph style={styles.errorText}>{error}</Paragraph>
          <Button mode="contained" style={styles.retryButton} onPress={() => fetchDashboardData()}>
            Try Again
          </Button>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Custom Header with greeting */}
      <CustomHeader
        title="Home"
        showGreeting={true}
        showNotifications={true}
        notificationCount={3}
      />

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={['#6200ee']}
            tintColor="#6200ee"
          />
        }
      >
        {/* Stats Cards */}
        <View style={styles.statsRow}>
          <StatsCard
            emoji="🔥"
            value={stats?.currentStreak || 0}
            label="Day Streak"
            backgroundColor="#fff3e0"
            isLoading={isLoading}
          />
          <StatsCard
            emoji="⏱️"
            value={formatStudyTime(stats?.totalStudyMinutes || 0)}
            label="Study Time"
            backgroundColor="#e3f2fd"
            isLoading={isLoading}
          />
        </View>

        <View style={styles.statsRow}>
          <StatsCard
            emoji="📚"
            value={stats?.completedLessons || 0}
            label="Lessons Done"
            backgroundColor="#fce4ec"
            isLoading={isLoading}
          />
          <StatsCard
            emoji="🎓"
            value={stats?.enrolledCourses || 0}
            label="Enrolled"
            backgroundColor="#e8f5e9"
            isLoading={isLoading}
          />
        </View>

        {/* Continue Learning Section */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title style={styles.sectionTitle}>Continue Learning</Title>

            {isLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#6200ee" />
              </View>
            ) : activeEnrollments.length > 0 ? (
              <View style={styles.enrollmentsList}>
                {activeEnrollments.slice(0, 2).map((enrollment) => (
                  <ContinueLearningCard
                    key={enrollment.id}
                    enrollment={enrollment}
                    onContinue={() => handleContinueCourse(enrollment)}
                  />
                ))}
                {activeEnrollments.length > 2 && (
                  <Button
                    mode="text"
                    style={styles.viewAllButton}
                    onPress={() => navigation.navigate('Main', { screen: 'Progress' })}
                  >
                    View All ({activeEnrollments.length} courses)
                  </Button>
                )}
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyEmoji}>📖</Text>
                <Paragraph style={styles.emptyText}>
                  No active course yet. Start learning today!
                </Paragraph>
                <Button
                  mode="contained"
                  style={styles.browseButton}
                  labelStyle={styles.browseButtonLabel}
                  onPress={handleBrowseCourses}
                >
                  Browse Courses
                </Button>
              </View>
            )}
          </Card.Content>
        </Card>

        {/* Recommended Section */}
        {topRecommendation && (
          <Card style={styles.recommendedCard}>
            <Card.Content>
              <Title style={styles.sectionTitle}>Recommended for You</Title>
              <View style={styles.recommendationItem}>
                <View style={styles.recommendationContent}>
                  <Text style={styles.recommendationTitle}>{topRecommendation.title}</Text>
                  <Paragraph style={styles.recommendationText}>
                    {topRecommendation.description}
                  </Paragraph>
                  <Text style={styles.recommendationReason}>{topRecommendation.reason}</Text>
                </View>
              </View>
            </Card.Content>
          </Card>
        )}

        {/* Quick Stats */}
        {stats && stats.averageScore > 0 && (
          <Card style={styles.quickStatsCard}>
            <Card.Content>
              <Title style={styles.sectionTitle}>Your Progress</Title>
              <View style={styles.quickStatsRow}>
                <View style={styles.quickStatItem}>
                  <Text style={styles.quickStatValue}>{stats.averageScore}%</Text>
                  <Text style={styles.quickStatLabel}>Avg Score</Text>
                </View>
                <View style={styles.quickStatDivider} />
                <View style={styles.quickStatItem}>
                  <Text style={styles.quickStatValue}>{stats.longestStreak}</Text>
                  <Text style={styles.quickStatLabel}>Best Streak</Text>
                </View>
                <View style={styles.quickStatDivider} />
                <View style={styles.quickStatItem}>
                  <Text style={styles.quickStatValue}>{stats.totalLessons}</Text>
                  <Text style={styles.quickStatLabel}>Total Lessons</Text>
                </View>
              </View>
            </Card.Content>
          </Card>
        )}

        {/* Spacer for bottom navigation */}
        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bottomSpacer: {
    height: 24,
  },
  browseButton: {
    backgroundColor: '#6200ee',
    borderRadius: 24,
    marginTop: 16,
  },
  browseButtonLabel: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    paddingVertical: 4,
  },
  container: {
    backgroundColor: '#f5f5f5',
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  continueButton: {
    backgroundColor: '#6200ee',
    borderRadius: 20,
    flex: 1,
  },
  continueButtonLabel: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  emptyText: {
    color: '#666666',
    textAlign: 'center',
  },
  enrollmentActions: {
    borderTopColor: '#f0f0f0',
    borderTopWidth: 1,
    padding: 8,
  },
  enrollmentCard: {
    borderRadius: 12,
    elevation: 1,
    marginBottom: 12,
  },
  enrollmentHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  enrollmentTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    marginRight: 8,
  },
  enrollmentsList: {
    marginTop: 8,
  },
  errorContainer: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  errorEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorText: {
    color: '#666666',
    marginBottom: 16,
    textAlign: 'center',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  levelBadge: {
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  levelBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  progressBar: {
    borderRadius: 4,
    height: 8,
  },
  progressContainer: {
    marginTop: 4,
  },
  progressInfo: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressText: {
    color: '#666666',
    fontSize: 13,
  },
  quickStatDivider: {
    backgroundColor: '#e0e0e0',
    height: '100%',
    width: 1,
  },
  quickStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  quickStatLabel: {
    color: '#666666',
    fontSize: 12,
    marginTop: 4,
  },
  quickStatValue: {
    color: '#6200ee',
    fontSize: 20,
    fontWeight: '700',
  },
  quickStatsCard: {
    borderRadius: 12,
    elevation: 2,
    marginBottom: 16,
  },
  quickStatsRow: {
    flexDirection: 'row',
    marginTop: 8,
    paddingVertical: 8,
  },
  recommendationContent: {
    flex: 1,
  },
  recommendationItem: {
    flexDirection: 'row',
    marginTop: 8,
  },
  recommendationReason: {
    color: '#6200ee',
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 4,
  },
  recommendationText: {
    color: '#666666',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  recommendationTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  recommendedCard: {
    borderRadius: 12,
    elevation: 2,
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#6200ee',
    borderRadius: 24,
  },
  sectionCard: {
    borderRadius: 12,
    elevation: 2,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  statCard: {
    borderRadius: 12,
    elevation: 2,
    flex: 1,
    marginHorizontal: 4,
  },
  statContent: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  statEmoji: {
    fontSize: 28,
    marginBottom: 4,
  },
  statLabel: {
    color: '#666666',
    fontSize: 12,
  },
  statLoader: {
    height: 32,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 8,
    marginHorizontal: -4,
  },
  viewAllButton: {
    marginTop: 8,
  },
});
