import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Title, Card, Paragraph, ProgressBar, Text } from 'react-native-paper';
import CustomHeader from '../../components/CustomHeader';

export default function ProgressScreen() {
  return (
    <View style={styles.container}>
      {/* Custom Header */}
      <CustomHeader title="Progress" showNotifications={true} notificationCount={0} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Summary Stats */}
        <View style={styles.statsRow}>
          <Card style={[styles.statCard, styles.lessonsCard]}>
            <Card.Content style={styles.statContent}>
              <Text style={styles.statValue}>12</Text>
              <Text style={styles.statLabel}>Lessons</Text>
            </Card.Content>
          </Card>
          <Card style={[styles.statCard, styles.hoursCard]}>
            <Card.Content style={styles.statContent}>
              <Text style={styles.statValue}>4.5h</Text>
              <Text style={styles.statLabel}>Hours</Text>
            </Card.Content>
          </Card>
          <Card style={[styles.statCard, styles.streakCard]}>
            <Card.Content style={styles.statContent}>
              <Text style={styles.statValue}>7</Text>
              <Text style={styles.statLabel}>Streak</Text>
            </Card.Content>
          </Card>
        </View>

        {/* Weekly Activity Chart */}
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.cardTitle}>Weekly Activity</Title>
            <View style={styles.chartPlaceholder}>
              <Text style={styles.chartText}>📊</Text>
              <Text style={styles.chartLabel}>Chart Coming Soon</Text>
            </View>
          </Card.Content>
        </Card>

        {/* Course Progress */}
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.cardTitle}>Course Progress</Title>
            <View style={styles.courseProgress}>
              <View style={styles.courseRow}>
                <Text style={styles.courseName}>English for Beginners</Text>
                <Text style={styles.coursePercent}>30%</Text>
              </View>
              <ProgressBar progress={0.3} color="#6200ee" style={styles.progressBar} />
            </View>
            <View style={styles.courseProgress}>
              <View style={styles.courseRow}>
                <Text style={styles.courseName}>Business English</Text>
                <Text style={styles.coursePercent}>15%</Text>
              </View>
              <ProgressBar progress={0.15} color="#ff9800" style={styles.progressBar} />
            </View>
          </Card.Content>
        </Card>

        {/* Study Streak Calendar */}
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.cardTitle}>Study Streak</Title>
            <View style={styles.streakContainer}>
              <Text style={styles.streakEmoji}>🔥</Text>
              <Text style={styles.streakText}>7 Days</Text>
              <Paragraph style={styles.streakSubtext}>Keep it up! You&apos;re on a roll!</Paragraph>
            </View>
          </Card.Content>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    elevation: 2,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  chartLabel: {
    color: '#888888',
    fontSize: 14,
    marginTop: 8,
  },
  chartPlaceholder: {
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    height: 150,
    justifyContent: 'center',
  },
  chartText: {
    fontSize: 40,
  },
  container: {
    backgroundColor: '#f5f5f5',
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 24,
  },
  courseName: {
    color: '#333333',
    flex: 1,
    fontSize: 14,
  },
  coursePercent: {
    color: '#6200ee',
    fontSize: 14,
    fontWeight: '600',
  },
  courseProgress: {
    marginBottom: 16,
  },
  courseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  hoursCard: {
    backgroundColor: '#e3f2fd',
  },
  lessonsCard: {
    backgroundColor: '#fce4ec',
  },
  progressBar: {
    borderRadius: 4,
    height: 8,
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
  statLabel: {
    color: '#666666',
    fontSize: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 16,
    marginHorizontal: -4,
  },
  streakCard: {
    backgroundColor: '#fff3e0',
  },
  streakContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  streakEmoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  streakSubtext: {
    color: '#666666',
    marginTop: 4,
    textAlign: 'center',
  },
  streakText: {
    fontSize: 24,
    fontWeight: '700',
  },
});
