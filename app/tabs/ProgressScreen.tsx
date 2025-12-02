import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Title, Card, Text, Button, Snackbar, IconButton } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import CustomHeader from '../../components/CustomHeader';
import { ProgressChart } from '../../components/progress/ProgressChart';
import { StreakCalendar } from '../../components/progress/StreakCalendar';
import { progressService } from '../../services/progressService';
import { enrollmentService } from '../../services/enrollmentService';
import type { ProgressSummary, StreakData, Enrollment } from '../../types';

// Skeleton loading component
function SkeletonCard({ height = 100 }: { height?: number }) {
  return (
    <Card style={[styles.skeletonCard, { height }]}>
      <View style={styles.skeletonContent}>
        <View style={[styles.skeletonLine, { width: '60%' }]} />
        <View style={[styles.skeletonLine, styles.skeletonLineSmall]} />
      </View>
    </Card>
  );
}

// Stats card component
interface StatsCardProps {
  icon: string;
  iconColor: string;
  bgColor: string;
  value: string | number;
  label: string;
  sublabel?: string;
}

function StatsCard({ icon, iconColor, bgColor, value, label, sublabel }: StatsCardProps) {
  return (
    <Card style={[styles.statCard, { backgroundColor: bgColor }]}>
      <Card.Content style={styles.statContent}>
        <Icon name={icon} size={24} color={iconColor} />
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
        {sublabel && <Text style={styles.statSublabel}>{sublabel}</Text>}
      </Card.Content>
    </Card>
  );
}

// Course progress item
interface CourseProgressItemProps {
  title: string;
  progress: number;
  cefrLevel: string;
}

function CourseProgressItem({ title, progress, cefrLevel }: CourseProgressItemProps) {
  const progressColor = progress >= 100 ? '#4caf50' : progress >= 50 ? '#ff9800' : '#6200ee';

  return (
    <View style={styles.courseProgressItem}>
      <View style={styles.courseProgressHeader}>
        <Text style={styles.courseTitle} numberOfLines={1}>
          {title}
        </Text>
        <View style={[styles.levelBadge, { backgroundColor: getLevelColor(cefrLevel) }]}>
          <Text style={styles.levelText}>{cefrLevel}</Text>
        </View>
      </View>
      <View style={styles.progressBarContainer}>
        <View
          style={[
            styles.progressBarFill,
            { width: `${progress}%`, backgroundColor: progressColor },
          ]}
        />
      </View>
      <Text style={[styles.progressPercent, { color: progressColor }]}>{progress}%</Text>
    </View>
  );
}

// Helper to get CEFR level color
function getLevelColor(level: string): string {
  const colors: Record<string, string> = {
    A1: '#4CAF50',
    A2: '#8BC34A',
    B1: '#FFC107',
    B2: '#FF9800',
    C1: '#FF5722',
    C2: '#E91E63',
  };
  return colors[level] || '#9E9E9E';
}

// Format time spent
function formatTimeSpent(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

/**
 * Progress Screen
 *
 * Displays user's learning progress with:
 * - Stats cards (lessons, hours, streaks)
 * - Weekly activity chart
 * - Streak calendar (GitHub-style heatmap)
 * - Course progress list
 */
export default function ProgressScreen() {
  // State
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snackbarVisible, setSnackbarVisible] = useState(false);

  // Data states
  const [progressSummary, setProgressSummary] = useState<ProgressSummary | null>(null);
  const [streakData, setStreakData] = useState<StreakData | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);

  // View toggle for chart
  const [showTimeChart, setShowTimeChart] = useState(false);

  // Fetch all data
  const fetchData = useCallback(async (isRefresh = false) => {
    try {
      if (!isRefresh) {
        setLoading(true);
      }
      setError(null);

      // Fetch all data in parallel
      const [summary, streak, enrollmentList] = await Promise.all([
        progressService.getProgressSummary(30),
        progressService.getStreak(),
        enrollmentService.getMyEnrollments(),
      ]);

      setProgressSummary(summary);
      setStreakData(streak);
      setEnrollments(enrollmentList);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load progress data';
      // eslint-disable-next-line no-console
      console.error('Failed to fetch progress data:', err);
      setError(errorMessage);
      setSnackbarVisible(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Pull to refresh handler
  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData(true);
  }, [fetchData]);

  // Toggle chart view
  const toggleChartView = useCallback(() => {
    setShowTimeChart((prev) => !prev);
  }, []);

  // Render loading skeleton
  if (loading) {
    return (
      <View style={styles.container}>
        <CustomHeader title="Progress" showNotifications={true} notificationCount={0} />
        <ScrollView contentContainerStyle={styles.content}>
          {/* Stats Skeleton */}
          <View style={styles.statsRow}>
            <SkeletonCard height={100} />
            <SkeletonCard height={100} />
          </View>
          <View style={styles.statsRow}>
            <SkeletonCard height={100} />
            <SkeletonCard height={100} />
          </View>

          {/* Chart Skeleton */}
          <SkeletonCard height={280} />

          {/* Calendar Skeleton */}
          <SkeletonCard height={200} />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Custom Header */}
      <CustomHeader title="Progress" showNotifications={true} notificationCount={0} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#6200ee']}
            tintColor="#6200ee"
          />
        }
      >
        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statsRow}>
            <StatsCard
              icon="book-check"
              iconColor="#1976D2"
              bgColor="#E3F2FD"
              value={progressSummary?.totalLessonsCompleted ?? 0}
              label="Lessons"
              sublabel="Completed"
            />
            <StatsCard
              icon="clock-outline"
              iconColor="#7B1FA2"
              bgColor="#F3E5F5"
              value={formatTimeSpent(progressSummary?.totalTimeSpentMinutes ?? 0)}
              label="Study Time"
              sublabel="Total"
            />
          </View>
          <View style={styles.statsRow}>
            <StatsCard
              icon="fire"
              iconColor="#E64A19"
              bgColor="#FBE9E7"
              value={streakData?.currentStreak ?? 0}
              label="Current Streak"
              sublabel={streakData?.isActiveToday ? '✓ Active' : 'Study today!'}
            />
            <StatsCard
              icon="trophy"
              iconColor="#F9A825"
              bgColor="#FFF8E1"
              value={streakData?.longestStreak ?? 0}
              label="Best Streak"
              sublabel="Personal best"
            />
          </View>
        </View>

        {/* Weekly Activity Chart */}
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleRow}>
                <Icon name="chart-line" size={20} color="#6200ee" />
                <Title style={styles.cardTitle}>Weekly Activity</Title>
              </View>
              <IconButton
                icon={showTimeChart ? 'clock' : 'book-open-variant'}
                size={20}
                onPress={toggleChartView}
                accessibilityLabel={showTimeChart ? 'Show lessons' : 'Show time'}
              />
            </View>
            <ProgressChart
              data={progressSummary?.dailyActivities ?? []}
              showTimeSpent={showTimeChart}
              height={220}
            />
          </Card.Content>
        </Card>

        {/* Streak Calendar */}
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.cardTitleRow}>
              <Icon name="calendar-month" size={20} color="#4caf50" />
              <Title style={styles.cardTitle}>Activity Calendar</Title>
            </View>
            <StreakCalendar
              dailyActivities={progressSummary?.dailyActivities ?? []}
              streakData={streakData}
              days={90}
            />
          </Card.Content>
        </Card>

        {/* Course Progress */}
        {enrollments.length > 0 && (
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.cardTitleRow}>
                <Icon name="school" size={20} color="#ff9800" />
                <Title style={styles.cardTitle}>Course Progress</Title>
              </View>
              {enrollments.slice(0, 5).map((enrollment) => (
                <CourseProgressItem
                  key={enrollment.id}
                  title={enrollment.courseTitle}
                  progress={enrollment.progressPercentage}
                  cefrLevel={enrollment.cefrLevel}
                />
              ))}
              {enrollments.length > 5 && (
                <Button
                  mode="text"
                  style={styles.viewAllButton}
                  labelStyle={styles.viewAllLabel}
                  onPress={() => {
                    // Navigate to courses screen
                  }}
                >
                  View all {enrollments.length} courses →
                </Button>
              )}
            </Card.Content>
          </Card>
        )}

        {/* Additional Stats */}
        {progressSummary && (
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.cardTitleRow}>
                <Icon name="chart-bar" size={20} color="#9c27b0" />
                <Title style={styles.cardTitle}>Summary Stats</Title>
              </View>
              <View style={styles.additionalStats}>
                <View style={styles.additionalStatItem}>
                  <Text style={styles.additionalStatValue}>{progressSummary.activeDays}</Text>
                  <Text style={styles.additionalStatLabel}>Active Days (30d)</Text>
                  <Text style={styles.additionalStatPercent}>
                    {Math.round((progressSummary.activeDays / 30) * 100)}%
                  </Text>
                </View>
                <View style={styles.additionalStatDivider} />
                <View style={styles.additionalStatItem}>
                  <Text style={styles.additionalStatValue}>
                    {formatTimeSpent(progressSummary.averageTimePerLesson)}
                  </Text>
                  <Text style={styles.additionalStatLabel}>Avg Time/Lesson</Text>
                </View>
                <View style={styles.additionalStatDivider} />
                <View style={styles.additionalStatItem}>
                  <Text style={styles.additionalStatValue}>{streakData?.totalActiveDays ?? 0}</Text>
                  <Text style={styles.additionalStatLabel}>Total Active Days</Text>
                </View>
              </View>
            </Card.Content>
          </Card>
        )}

        {/* Empty State */}
        {!progressSummary && !loading && (
          <Card style={styles.emptyCard}>
            <Card.Content style={styles.emptyContent}>
              <Text style={styles.emptyIcon}>📚</Text>
              <Title style={styles.emptyTitle}>Start Learning!</Title>
              <Text style={styles.emptyText}>Complete lessons to see your progress here</Text>
              <Button
                mode="contained"
                style={styles.emptyButton}
                onPress={() => {
                  // Navigate to courses
                }}
              >
                Browse Courses
              </Button>
            </Card.Content>
          </Card>
        )}
      </ScrollView>

      {/* Error Snackbar */}
      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={4000}
        action={{
          label: 'Retry',
          onPress: () => fetchData(),
        }}
      >
        {error || 'Something went wrong'}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  additionalStatDivider: {
    backgroundColor: '#e0e0e0',
    height: 40,
    width: 1,
  },
  additionalStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  additionalStatLabel: {
    color: '#888888',
    fontSize: 11,
    marginTop: 2,
    textAlign: 'center',
  },
  additionalStatPercent: {
    color: '#4caf50',
    fontSize: 11,
    marginTop: 2,
  },
  additionalStatValue: {
    color: '#333333',
    fontSize: 20,
    fontWeight: '700',
  },
  additionalStats: {
    flexDirection: 'row',
    marginTop: 12,
    paddingVertical: 8,
  },
  card: {
    borderRadius: 12,
    elevation: 2,
    marginBottom: 16,
  },
  cardHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
  cardTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: 12,
  },
  container: {
    backgroundColor: '#f5f5f5',
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 24,
  },
  courseProgressHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  courseProgressItem: {
    marginBottom: 16,
  },
  courseTitle: {
    color: '#333333',
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    marginRight: 8,
  },
  emptyButton: {
    marginTop: 16,
  },
  emptyCard: {
    borderRadius: 12,
    marginTop: 24,
  },
  emptyContent: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    color: '#666666',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  levelBadge: {
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  levelText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  progressBarContainer: {
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    height: 8,
    overflow: 'hidden',
  },
  progressBarFill: {
    borderRadius: 4,
    height: '100%',
  },
  progressPercent: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'right',
  },
  skeletonCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    flex: 1,
    marginBottom: 12,
    marginHorizontal: 4,
    overflow: 'hidden',
  },
  skeletonContent: {
    flex: 1,
    justifyContent: 'center',
    padding: 16,
  },
  skeletonLine: {
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    height: 16,
  },
  skeletonLineSmall: {
    marginTop: 8,
    width: '40%',
  },
  statCard: {
    borderRadius: 12,
    elevation: 2,
    flex: 1,
    marginHorizontal: 4,
  },
  statContent: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  statLabel: {
    color: '#666666',
    fontSize: 12,
    marginTop: 4,
  },
  statSublabel: {
    color: '#888888',
    fontSize: 10,
    marginTop: 2,
  },
  statValue: {
    color: '#333333',
    fontSize: 24,
    fontWeight: '700',
    marginTop: 8,
  },
  statsGrid: {
    marginBottom: 8,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 8,
    marginHorizontal: -4,
  },
  viewAllButton: {
    marginTop: 8,
  },
  viewAllLabel: {
    color: '#6200ee',
    fontSize: 13,
  },
});
