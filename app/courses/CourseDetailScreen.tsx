import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Title, Paragraph, Button, List, Divider } from 'react-native-paper';

export default function CourseDetailScreen({ route, navigation }: any) {
    // const { courseId } = route.params; // In real app
    const course = {
        title: 'English for Beginners',
        description: 'A comprehensive guide to starting your English journey.',
        level: 'A1',
        lessons: [
            { id: 1, title: 'Introduction' },
            { id: 2, title: 'Greetings' },
            { id: 3, title: 'Numbers' },
        ],
    };

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <View style={styles.header}>
                <Title style={styles.title}>{course.title}</Title>
                <Paragraph style={styles.level}>Level: {course.level}</Paragraph>
                <Paragraph>{course.description}</Paragraph>
                <Button mode="contained" style={styles.enrollButton}>
                    Enroll Now
                </Button>
            </View>

            <Title style={styles.sectionTitle}>Lessons</Title>
            {course.lessons.map((lesson, index) => (
                <View key={lesson.id}>
                    <List.Item
                        title={`${index + 1}. ${lesson.title}`}
                        left={(props) => <List.Icon {...props} icon="book-open-variant" />}
                        onPress={() => navigation.navigate('LessonViewer', { lessonId: lesson.id })}
                    />
                    <Divider />
                </View>
            ))}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        backgroundColor: '#fff',
    },
    header: {
        padding: 20,
        backgroundColor: '#f0f0f0',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    level: {
        color: '#666',
        marginBottom: 10,
    },
    enrollButton: {
        marginTop: 15,
    },
    sectionTitle: {
        padding: 20,
        paddingBottom: 10,
    },
});
