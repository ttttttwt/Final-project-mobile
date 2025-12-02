import React, { useMemo } from 'react';
import { View, StyleSheet, Dimensions, Text } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { DailyActivity } from '../../types';

interface ProgressChartProps {
  /**
   * Array of daily activity data
   */
  data: DailyActivity[];
  /**
   * Chart height (default: 220)
   */
  height?: number;
  /**
   * Show time spent instead of lessons completed
   */
  showTimeSpent?: boolean;
}

const screenWidth = Dimensions.get('window').width;

/**
 * ProgressChart Component
 *
 * Displays a line chart showing daily learning activity over time.
 * Uses react-native-chart-kit for rendering.
 *
 * @example
 * ```tsx
 * <ProgressChart data={dailyActivities} />
 * ```
 */
export function ProgressChart({
  data,
  height = 220,
  showTimeSpent = false,
}: ProgressChartProps): React.ReactElement {
  // Transform data for chart
  const chartData = useMemo(() => {
    if (!data || data.length === 0) {
      return {
        labels: [],
        datasets: [{ data: [0] }],
      };
    }

    // Take last 7 days or all data if less
    const recentData = data.slice(-7);

    // Format dates as short labels (e.g., "Mon", "Tue")
    const labels = recentData.map((activity) => {
      const date = new Date(activity.date);
      return date.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 3);
    });

    // Get values (lessons completed or time spent)
    const values = recentData.map((activity) =>
      showTimeSpent ? Math.round(activity.timeSpentMinutes) : activity.lessonsCompleted
    );

    // Ensure we have at least one non-zero point for proper rendering
    const hasNonZero = values.some((v) => v > 0);
    const safeValues = hasNonZero ? values : values.map(() => 0);

    return {
      labels,
      datasets: [
        {
          data: safeValues,
          strokeWidth: 2,
        },
      ],
    };
  }, [data, showTimeSpent]);

  // Calculate stats
  const stats = useMemo(() => {
    if (!data || data.length === 0) {
      return {
        total: 0,
        average: 0,
        max: 0,
      };
    }

    const values = data.map((a) => (showTimeSpent ? a.timeSpentMinutes : a.lessonsCompleted));
    const total = values.reduce((sum, v) => sum + v, 0);
    const average = Math.round(total / values.length);
    const max = Math.max(...values);

    return { total, average, max };
  }, [data, showTimeSpent]);

  // Show empty state
  if (!data || data.length === 0) {
    return (
      <View style={[styles.container, styles.emptyContainer, { height }]}>
        <Text style={styles.emptyIcon}>📊</Text>
        <Text style={styles.emptyText}>No activity data yet</Text>
        <Text style={styles.emptySubtext}>Complete lessons to see your progress</Text>
      </View>
    );
  }

  const chartWidth = screenWidth - 48; // Account for padding

  return (
    <View style={styles.container}>
      {/* Chart */}
      <LineChart
        data={chartData}
        width={chartWidth}
        height={height}
        yAxisLabel=""
        yAxisSuffix={showTimeSpent ? 'm' : ''}
        chartConfig={{
          backgroundColor: '#ffffff',
          backgroundGradientFrom: '#ffffff',
          backgroundGradientTo: '#ffffff',
          decimalPlaces: 0,
          color: (opacity = 1) => `rgba(98, 0, 238, ${opacity})`, // Purple
          labelColor: (opacity = 1) => `rgba(102, 102, 102, ${opacity})`,
          style: {
            borderRadius: 16,
          },
          propsForDots: {
            r: '6',
            strokeWidth: '2',
            stroke: '#6200ee',
          },
          propsForBackgroundLines: {
            strokeDasharray: '5, 5',
            stroke: '#e0e0e0',
          },
        }}
        bezier
        style={styles.chart}
        fromZero
        segments={4}
      />

      {/* Stats Row */}
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{stats.total}</Text>
          <Text style={styles.statLabel}>{showTimeSpent ? 'Total mins' : 'Total lessons'}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{stats.average}</Text>
          <Text style={styles.statLabel}>{showTimeSpent ? 'Avg mins/day' : 'Avg/day'}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{stats.max}</Text>
          <Text style={styles.statLabel}>{showTimeSpent ? 'Best day (mins)' : 'Best day'}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: {
    borderRadius: 12,
    marginVertical: 8,
  },
  container: {},
  emptyContainer: {
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    justifyContent: 'center',
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptySubtext: {
    color: '#888888',
    fontSize: 13,
    marginTop: 4,
  },
  emptyText: {
    color: '#666666',
    fontSize: 16,
    fontWeight: '500',
  },
  statDivider: {
    backgroundColor: '#e0e0e0',
    height: 30,
    width: 1,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statLabel: {
    color: '#888888',
    fontSize: 11,
    marginTop: 2,
  },
  statValue: {
    color: '#333333',
    fontSize: 18,
    fontWeight: '700',
  },
  statsRow: {
    backgroundColor: '#fafafa',
    borderRadius: 12,
    flexDirection: 'row',
    marginTop: 12,
    paddingVertical: 12,
  },
});

export default ProgressChart;
