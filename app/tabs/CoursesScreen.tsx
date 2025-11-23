import React from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { Title, Card, Paragraph, Button } from 'react-native-paper';

// Mock data
const COURSES = [
    { id: '1', title: 'English for Beginners', level: 'A1', description: 'Start your journey here.' },
    { id: '2', title: 'Business English', level: 'B1', description: 'Master professional communication.' },
    { id: '3', title: 'Advanced Grammar', level: 'C1', description: 'Perfect your language skills.' },
];

export default function CoursesScreen() {
    const renderItem = ({ item }: any) => (
        <Card style={styles.card}>
            <Card.Content>
                <Title>{item.title}</Title>
                <Paragraph>Level: {item.level}</Paragraph>
                <Paragraph>{item.description}</Paragraph>
            </Card.Content>
            <Card.Actions>
                <Button>View Details</Button>
            </Card.Actions>
        </Card>
    );

    return (
        <View style={styles.container}>
            <Title style={styles.header}>Available Courses</Title>
            <FlatList
                data={COURSES}
                renderItem={renderItem}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
            />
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
        marginBottom: 15,
    },
    list: {
        paddingBottom: 20,
    },
    card: {
        marginBottom: 15,
    },
});
