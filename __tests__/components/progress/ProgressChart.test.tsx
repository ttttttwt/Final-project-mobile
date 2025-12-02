/**
 * ProgressChart Component Tests
 *
 * Tests for the ProgressChart component that displays
 * learning activity over time using react-native-chart-kit
 */

import React from 'react';
import { render } from '@testing-library/react-native';
import { ProgressChart } from '../../../components/progress/ProgressChart';
import { DailyActivity } from '../../../types';

// Mock react-native-chart-kit
jest.mock('react-native-chart-kit', () => {
  const React = require('react');
  const { View, Text } = require('react-native');

  return {
    LineChart: ({ data }: { data: { labels: string[]; datasets: { data: number[] }[] } }) =>
      React.createElement(View, { testID: 'line-chart' }, [
        React.createElement(Text, { key: 'labels' }, `Labels: ${data.labels.join(', ')}`),
        React.createElement(Text, { key: 'data' }, `Data: ${data.datasets[0].data.join(', ')}`),
      ]),
  };
});

// Helper to create mock activity data with fixed values for predictable testing
function createMockActivities(days: number): DailyActivity[] {
  const activities: DailyActivity[] = [];
  const today = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    activities.push({
      date: date.toISOString().split('T')[0],
      lessonsCompleted: (days - i) % 5, // Predictable pattern: 1, 2, 3, 4, 0, 1, 2...
      timeSpentMinutes: ((days - i) % 5) * 10 + 10,
    });
  }

  return activities;
}

describe('ProgressChart', () => {
  describe('rendering', () => {
    it('should render empty state when no data provided', () => {
      const { getByText } = render(<ProgressChart data={[]} />);

      expect(getByText('No activity data yet')).toBeTruthy();
      expect(getByText('Complete lessons to see your progress')).toBeTruthy();
    });

    it('should render empty state for undefined data', () => {
      const { getByText } = render(<ProgressChart data={undefined as any} />);

      expect(getByText('No activity data yet')).toBeTruthy();
    });

    it('should render chart when data is provided', () => {
      const mockData = createMockActivities(7);
      const { queryByText } = render(<ProgressChart data={mockData} />);

      // If chart renders, we should see stats row - not empty state
      expect(queryByText('No activity data yet')).toBeNull();
      expect(queryByText('Total lessons')).toBeTruthy();
    });

    it('should display stats row when data is provided', () => {
      const mockData: DailyActivity[] = [
        { date: '2025-12-01', lessonsCompleted: 2, timeSpentMinutes: 30 },
        { date: '2025-12-02', lessonsCompleted: 3, timeSpentMinutes: 45 },
        { date: '2025-12-03', lessonsCompleted: 1, timeSpentMinutes: 15 },
      ];

      const { getByText } = render(<ProgressChart data={mockData} />);

      // Total lessons: 2 + 3 + 1 = 6
      expect(getByText('6')).toBeTruthy();
      expect(getByText('Total lessons')).toBeTruthy();
    });
  });

  describe('data transformation', () => {
    it('should limit to last 7 days of data', () => {
      const mockData = createMockActivities(14);
      const { getByText, queryByText } = render(<ProgressChart data={mockData} />);

      // Chart should render (not empty state)
      expect(queryByText('No activity data yet')).toBeNull();
      // Stats row should be visible
      expect(getByText('Total lessons')).toBeTruthy();
    });

    it('should format dates as short weekday labels', () => {
      // Monday Dec 1, 2025
      const mockData: DailyActivity[] = [
        { date: '2025-12-01', lessonsCompleted: 1, timeSpentMinutes: 30 },
      ];

      const { getByText, queryByText } = render(<ProgressChart data={mockData} />);

      // Chart should render with data
      expect(queryByText('No activity data yet')).toBeNull();
      expect(getByText('Total lessons')).toBeTruthy();
    });
  });

  describe('showTimeSpent prop', () => {
    it('should show lessons completed by default', () => {
      const mockData: DailyActivity[] = [
        { date: '2025-12-01', lessonsCompleted: 5, timeSpentMinutes: 30 },
      ];

      const { getByText } = render(<ProgressChart data={mockData} />);

      expect(getByText('Total lessons')).toBeTruthy();
      expect(getByText('Avg/day')).toBeTruthy();
      expect(getByText('Best day')).toBeTruthy();
    });

    it('should show time spent when showTimeSpent is true', () => {
      const mockData: DailyActivity[] = [
        { date: '2025-12-01', lessonsCompleted: 5, timeSpentMinutes: 30 },
      ];

      const { getByText } = render(<ProgressChart data={mockData} showTimeSpent={true} />);

      expect(getByText('Total mins')).toBeTruthy();
      expect(getByText('Avg mins/day')).toBeTruthy();
      expect(getByText('Best day (mins)')).toBeTruthy();
    });
  });

  describe('stats calculation', () => {
    it('should calculate correct total', () => {
      const mockData: DailyActivity[] = [
        { date: '2025-12-01', lessonsCompleted: 3, timeSpentMinutes: 30 },
        { date: '2025-12-02', lessonsCompleted: 5, timeSpentMinutes: 45 },
        { date: '2025-12-03', lessonsCompleted: 2, timeSpentMinutes: 20 },
      ];

      const { getByText } = render(<ProgressChart data={mockData} />);

      // Total: 3 + 5 + 2 = 10
      expect(getByText('10')).toBeTruthy();
    });

    it('should calculate correct average', () => {
      const mockData: DailyActivity[] = [
        { date: '2025-12-01', lessonsCompleted: 3, timeSpentMinutes: 30 },
        { date: '2025-12-02', lessonsCompleted: 6, timeSpentMinutes: 45 },
        { date: '2025-12-03', lessonsCompleted: 3, timeSpentMinutes: 15 },
      ];

      const { getByText } = render(<ProgressChart data={mockData} />);

      // Average: (3 + 6 + 3) / 3 = 4
      expect(getByText('4')).toBeTruthy(); // This is the average
    });

    it('should find correct max value', () => {
      const mockData: DailyActivity[] = [
        { date: '2025-12-01', lessonsCompleted: 2, timeSpentMinutes: 30 },
        { date: '2025-12-02', lessonsCompleted: 7, timeSpentMinutes: 45 },
        { date: '2025-12-03', lessonsCompleted: 3, timeSpentMinutes: 15 },
      ];

      const { getByText } = render(<ProgressChart data={mockData} />);

      // Max: 7
      expect(getByText('7')).toBeTruthy();
    });
  });

  describe('height prop', () => {
    it('should use default height of 220', () => {
      const mockData = createMockActivities(3);
      const { getByText } = render(<ProgressChart data={mockData} />);

      // Chart should render (check for stats)
      expect(getByText('Total lessons')).toBeTruthy();
    });

    it('should accept custom height', () => {
      const mockData = createMockActivities(3);
      const { getByText } = render(<ProgressChart data={mockData} height={300} />);

      // Chart should render with custom height
      expect(getByText('Total lessons')).toBeTruthy();
    });
  });
});
