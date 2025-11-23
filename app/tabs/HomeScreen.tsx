import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Title, Card, Paragraph } from 'react-native-paper';
import { useAuthStore } from '../../store/authStore';

export default function HomeScreen() {
    const { user } = useAuthStore();

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Title>Hello, {user?.fullName || 'Learner'}!</Title>
                <Text>Ready to continue learning?</Text>
            </View>

            <Card style={styles.card}>
                <Card.Content>
                    <Title>Daily Streak</Title>
                    <Paragraph>🔥 0 Days</Paragraph>
                </Card.Content>
            </Card>

            <Card style={styles.card}>
                <Card.Content>
                    <Title>Current Course</Title>
                    <Paragraph>No active course</Paragraph>
                </Card.Content>
            </Card>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: '#f5f5f5',
    },
    header: {
        marginBottom: 20,
    },
    card: {
        marginBottom: 15,
    },
});
