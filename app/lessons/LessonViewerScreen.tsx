import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Title, Paragraph, Button } from 'react-native-paper';

export default function LessonViewerScreen({ navigation }: any) {
    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Title style={styles.title}>1. Introduction</Title>

            <View style={styles.content}>
                <Paragraph style={styles.text}>
                    Welcome to the first lesson! Here you will learn the basics of English conversation.
                </Paragraph>
                <Paragraph style={styles.text}>
                    "Hello" is the most common greeting. You can also say "Hi".
                </Paragraph>
                <Paragraph style={styles.text}>
                    Try saying it out loud!
                </Paragraph>
            </View>

            <Button mode="contained" onPress={() => navigation.goBack()} style={styles.completeButton}>
                Complete Lesson
            </Button>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        padding: 20,
        backgroundColor: '#fff',
    },
    title: {
        fontSize: 24,
        marginBottom: 20,
    },
    content: {
        marginBottom: 30,
    },
    text: {
        fontSize: 16,
        marginBottom: 15,
        lineHeight: 24,
    },
    completeButton: {
        marginTop: 'auto',
    },
});
