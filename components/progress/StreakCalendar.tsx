import React, { useMemo, useState, useCallback } from 'react';
import { View, StyleSheet, Text, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { DailyActivity, StreakData } from '../../types';

interface StreakCalendarProps {
  /**
   * Array of daily activity data
   */
  dailyActivities: DailyActivity[];
  /**
   * Streak data for additional info
   */
  streakData: StreakData | null;
  /**
   * Number of days to display (default: 90)
   */
  days?: number;
  /**
   * Show tooltip on cell press
   */
  showTooltip?: boolean;
}

const screenWidth = Dimensions.get('window').width;
const CELL_SIZE = 12;
const CELL_GAP = 2;
const WEEKS_TO_SHOW = 13; // ~90 days

// Intensity levels for coloring
const INTENSITY_COLORS = {
  0: '#ebedf0', // No activity
  1: '#9be9a8', // Low
  2: '#40c463', // Medium
  3: '#30a14e', // High
  4: '#216e39', // Very high
};

// Day abbreviations
const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/**
 * StreakCalendar Component
 *
 * Displays a GitHub-style contribution heatmap showing daily learning activity.
 * Shows the last 90 days of activity with intensity-based coloring.
 *
 * @example
 * ```tsx
 * <StreakCalendar
 *   dailyActivities={activities}
 *   streakData={streak}
 * />
 * ```
 */
export function StreakCalendar({
  dailyActivities,
  streakData,
  days = 90,
  showTooltip = true,
}: StreakCalendarProps): React.ReactElement {
  const [selectedDay, setSelectedDay] = useState<{
    date: string;
    lessons: number;
    x: number;
    y: number;
  } | null>(null);

  // Generate calendar data
  const calendarData = useMemo(() => {
    const result: Array<{
      date: string;
      dayOfWeek: number;
      lessonsCompleted: number;
      intensity: number;
      isToday: boolean;
    }> = [];

    // Create activity map for quick lookup
    const activityMap = new Map<string, number>();
    dailyActivities.forEach((activity) => {
      activityMap.set(activity.date, activity.lessonsCompleted);
    });

    // Get today's date and calculate start date
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];

    // Start from `days` ago
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - days + 1);

    // Adjust to start of week (Sunday)
    const dayOfWeek = startDate.getDay();
    startDate.setDate(startDate.getDate() - dayOfWeek);

    // Generate days until today
    const currentDate = new Date(startDate);
    while (currentDate <= today) {
      const dateStr = currentDate.toISOString().split('T')[0];
      const lessons = activityMap.get(dateStr) || 0;

      // Calculate intensity (0-4)
      let intensity = 0;
      if (lessons > 0) {
        if (lessons >= 5) intensity = 4;
        else if (lessons >= 3) intensity = 3;
        else if (lessons >= 2) intensity = 2;
        else intensity = 1;
      }

      result.push({
        date: dateStr,
        dayOfWeek: currentDate.getDay(),
        lessonsCompleted: lessons,
        intensity,
        isToday: dateStr === todayStr,
      });

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return result;
  }, [dailyActivities, days]);

  // Group by weeks
  const weeks = useMemo(() => {
    const weekGroups: (typeof calendarData)[] = [];
    let currentWeek: typeof calendarData = [];

    calendarData.forEach((day) => {
      currentWeek.push(day);
      if (day.dayOfWeek === 6) {
        weekGroups.push([...currentWeek]);
        currentWeek = [];
      }
    });

    // Push remaining days
    if (currentWeek.length > 0) {
      weekGroups.push(currentWeek);
    }

    return weekGroups;
  }, [calendarData]);

  // Format date for display
  const formatDate = useCallback((dateStr: string): string => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, []);

  // Handle cell press
  const handleCellPress = useCallback(
    (day: (typeof calendarData)[0], x: number, y: number) => {
      if (showTooltip) {
        setSelectedDay({
          date: day.date,
          lessons: day.lessonsCompleted,
          x,
          y,
        });
      }
    },
    [showTooltip]
  );

  // Get intensity color
  const getIntensityColor = (intensity: number): string => {
    return INTENSITY_COLORS[intensity as keyof typeof INTENSITY_COLORS] || INTENSITY_COLORS[0];
  };

  // Calculate total active days in displayed period
  const activeDaysCount = useMemo(() => {
    return calendarData.filter((d) => d.lessonsCompleted > 0).length;
  }, [calendarData]);

  return (
    <View style={styles.container}>
      {/* Header Stats */}
      <View style={styles.headerRow}>
        <Text style={styles.headerText}>
          <Text style={styles.headerValue}>{activeDaysCount}</Text> active days in last {days} days
        </Text>
        {streakData?.isActiveToday && (
          <View style={styles.activeBadge}>
            <Text style={styles.activeBadgeText}>✓ Active today</Text>
          </View>
        )}
      </View>

      {/* Calendar Grid */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.calendarContainer}>
          {/* Day Labels (Left side) */}
          <View style={styles.dayLabels}>
            {DAY_LABELS.map((label, index) => (
              <Text key={`label-${index}`} style={styles.dayLabel}>
                {index % 2 === 0 ? label : ''}
              </Text>
            ))}
          </View>

          {/* Weeks Grid */}
          <View style={styles.weeksContainer}>
            {weeks.map((week, weekIndex) => (
              <View key={`week-${weekIndex}`} style={styles.weekColumn}>
                {/* Fill empty cells for incomplete first week */}
                {weekIndex === 0 &&
                  week[0] &&
                  week[0].dayOfWeek > 0 &&
                  Array.from({ length: week[0].dayOfWeek }).map((_, i) => (
                    <View key={`empty-${i}`} style={styles.emptyCell} />
                  ))}

                {week.map((day) => (
                  <TouchableOpacity
                    key={day.date}
                    style={[
                      styles.cell,
                      { backgroundColor: getIntensityColor(day.intensity) },
                      day.isToday && styles.todayCell,
                    ]}
                    onPress={(e) => {
                      const { pageX, pageY } = e.nativeEvent;
                      handleCellPress(day, pageX, pageY);
                    }}
                    activeOpacity={0.7}
                    accessibilityLabel={`${formatDate(day.date)}: ${day.lessonsCompleted} ${day.lessonsCompleted === 1 ? 'lesson' : 'lessons'}`}
                    accessibilityRole="button"
                  />
                ))}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Legend */}
      <View style={styles.legendRow}>
        <Text style={styles.legendText}>Less</Text>
        <View style={styles.legendCells}>
          {[0, 1, 2, 3, 4].map((level) => (
            <View
              key={`legend-${level}`}
              style={[styles.legendCell, { backgroundColor: getIntensityColor(level) }]}
            />
          ))}
        </View>
        <Text style={styles.legendText}>More</Text>
      </View>

      {/* Streak Stats */}
      {streakData && (
        <View style={styles.streakStats}>
          <View style={styles.streakStatItem}>
            <Text style={styles.streakStatIcon}>🔥</Text>
            <View>
              <Text style={styles.streakStatValue}>{streakData.currentStreak}</Text>
              <Text style={styles.streakStatLabel}>Current streak</Text>
            </View>
          </View>

          <View style={styles.streakStatDivider} />

          <View style={styles.streakStatItem}>
            <Text style={styles.streakStatIcon}>🏆</Text>
            <View>
              <Text style={styles.streakStatValue}>{streakData.longestStreak}</Text>
              <Text style={styles.streakStatLabel}>Longest streak</Text>
            </View>
          </View>

          <View style={styles.streakStatDivider} />

          <View style={styles.streakStatItem}>
            <Text style={styles.streakStatIcon}>📅</Text>
            <View>
              <Text style={styles.streakStatValue}>{streakData.totalActiveDays}</Text>
              <Text style={styles.streakStatLabel}>Total active</Text>
            </View>
          </View>
        </View>
      )}

      {/* Tooltip */}
      {selectedDay && (
        <TouchableOpacity
          style={styles.tooltipOverlay}
          onPress={() => setSelectedDay(null)}
          activeOpacity={1}
        >
          <View
            style={[
              styles.tooltip,
              {
                left: Math.min(selectedDay.x - 60, screenWidth - 140),
                top: selectedDay.y - 80,
              },
            ]}
          >
            <Text style={styles.tooltipDate}>{formatDate(selectedDay.date)}</Text>
            <Text style={styles.tooltipLessons}>
              {selectedDay.lessons} {selectedDay.lessons === 1 ? 'lesson' : 'lessons'}
            </Text>
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  activeBadge: {
    backgroundColor: '#e8f5e9',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  activeBadgeText: {
    color: '#2e7d32',
    fontSize: 11,
    fontWeight: '600',
  },
  calendarContainer: {
    flexDirection: 'row',
  },
  cell: {
    borderRadius: 2,
    height: CELL_SIZE,
    marginBottom: CELL_GAP,
    width: CELL_SIZE,
  },
  container: {},
  dayLabel: {
    color: '#888888',
    fontSize: 10,
    height: CELL_SIZE + CELL_GAP,
    lineHeight: CELL_SIZE,
    width: 16,
  },
  dayLabels: {
    marginRight: 4,
  },
  emptyCell: {
    height: CELL_SIZE,
    marginBottom: CELL_GAP,
    width: CELL_SIZE,
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerText: {
    color: '#666666',
    fontSize: 13,
  },
  headerValue: {
    color: '#333333',
    fontWeight: '700',
  },
  legendCell: {
    borderRadius: 2,
    height: 10,
    marginHorizontal: 2,
    width: 10,
  },
  legendCells: {
    flexDirection: 'row',
    marginHorizontal: 8,
  },
  legendRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
  },
  legendText: {
    color: '#888888',
    fontSize: 11,
  },
  scrollContent: {
    paddingRight: 16,
  },
  streakStatDivider: {
    backgroundColor: '#e0e0e0',
    height: 40,
    width: 1,
  },
  streakStatIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  streakStatItem: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  streakStatLabel: {
    color: '#888888',
    fontSize: 11,
  },
  streakStatValue: {
    color: '#333333',
    fontSize: 18,
    fontWeight: '700',
  },
  streakStats: {
    backgroundColor: '#fafafa',
    borderRadius: 12,
    flexDirection: 'row',
    marginTop: 16,
    paddingVertical: 12,
  },
  todayCell: {
    borderColor: '#6200ee',
    borderWidth: 1.5,
  },
  tooltip: {
    backgroundColor: '#333333',
    borderRadius: 8,
    padding: 12,
    position: 'absolute',
  },
  tooltipDate: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  tooltipLessons: {
    color: '#cccccc',
    fontSize: 11,
    marginTop: 2,
  },
  tooltipOverlay: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  weekColumn: {
    marginRight: CELL_GAP,
  },
  weeksContainer: {
    flexDirection: 'row',
  },
});

export default StreakCalendar;
