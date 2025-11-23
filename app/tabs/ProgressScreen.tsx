import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Title, Card, Paragraph, ProgressBar, Text } from 'react-native-paper';

export default function ProgressScreen() {
    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Title style={styles.header}>Your Progress</Title>

            <Card style={styles.card}>
                <Card.Content>
                    <Title>Weekly Activity</Title>
                    <View style={styles.chartPlaceholder}>
                        <Text>Chart Placeholder</Text>
                    </View>
                </Card.Content>
            </Card>

            <Card style={styles.card}>
                <Card.Content>
                    <Title>Course Completion</Title>
                    <View style={styles.courseProgress}>
                        <Text>English for Beginners</Text>
                        <ProgressBar progress={0.3} color="#6200ee" style={styles.progressBar} />
                        <Paragraph>30% Completed</Paragraph>
                    </View>
                </Card.Content>
            </Card>

            <View style={styles.statsRow}>
                <Card style={[styles.card, styles.statCard]}>
                    <Card.Content>
                        <Title>12</Title>
                        <Paragraph>Lessons</Paragraph>
                    </Card.Content>
                </Card>
                <Card style={[styles.card, styles.statCard]}>
                    <Card.Content>
                        <Title>4.5h</Title>
                        <Paragraph>Hours</Paragraph>
                    </Card.Content>
                </Card>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        padding: 20,
        backgroundColor: '#f5f5f5',
    },
    header: {
        marginBottom: 20,
    },
    card: {
        marginBottom: 15,
    },
    chartPlaceholder: {
        height: 150,
        backgroundColor: '#e0e0e0',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 10,
        borderRadius: 8,
    },
    courseProgress: {
        marginTop: 10,
    },
    progressBar: {
        height: 8,
        borderRadius: 4,
        marginVertical: 5,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    statCard: {
        width: '48%',
    },
});
