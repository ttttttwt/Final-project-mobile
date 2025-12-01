/**
 * Reading Lesson Component
 *
 * Renders reading content with:
 * - Markdown text passages
 * - Vocabulary highlights
 * - Comprehension questions
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import {
  Text,
  Card,
  Chip,
  Button,
  RadioButton,
  Divider,
  IconButton,
  Surface,
  useTheme,
} from 'react-native-paper';
import Markdown from 'react-native-markdown-display';
import { ReadingContent, ReadingQuestion, VocabularyItem } from '../../types';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface ReadingLessonProps {
  content: ReadingContent;
  onComplete: (score: number, answers: Record<number, string | number | boolean>) => void;
  isCompleted?: boolean;
}

interface QuestionState {
  answered: boolean;
  selectedAnswer: string | number | boolean | null;
  isCorrect: boolean;
  showExplanation: boolean;
}

export default function ReadingLesson({
  content,
  onComplete,
  isCompleted = false,
}: ReadingLessonProps) {
  const theme = useTheme();
  const [showVocabulary, setShowVocabulary] = useState(false);
  const [questionStates, setQuestionStates] = useState<Record<number, QuestionState>>({});
  const [allQuestionsAnswered, setAllQuestionsAnswered] = useState(false);

  const { passages, questions, vocabulary } = content;

  // Calculate score
  const calculateScore = useCallback(() => {
    if (!questions || questions.length === 0) {
      return 100;
    }

    const correctCount = Object.values(questionStates).filter((q) => q.isCorrect).length;
    return Math.round((correctCount / questions.length) * 100);
  }, [questionStates, questions]);

  // Handle answer selection
  const handleAnswerSelect = useCallback(
    (questionIndex: number, answer: string | number | boolean) => {
      const question = questions[questionIndex];
      const isCorrect =
        answer === question.correctAnswer ||
        (typeof answer === 'string' &&
          typeof question.correctAnswer === 'string' &&
          answer.toLowerCase() === question.correctAnswer.toLowerCase());

      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

      setQuestionStates((prev) => {
        const newState = {
          ...prev,
          [questionIndex]: {
            answered: true,
            selectedAnswer: answer,
            isCorrect,
            showExplanation: true,
          },
        };

        // Check if all questions are answered
        const answeredCount = Object.keys(newState).length;
        if (answeredCount === questions.length) {
          setAllQuestionsAnswered(true);
        }

        return newState;
      });
    },
    [questions]
  );

  // Handle lesson completion
  const handleComplete = useCallback(() => {
    const score = calculateScore();
    const answers: Record<number, string | number | boolean> = {};

    Object.entries(questionStates).forEach(([index, state]) => {
      if (state.selectedAnswer !== null) {
        answers[parseInt(index)] = state.selectedAnswer;
      }
    });

    onComplete(score, answers);
  }, [calculateScore, questionStates, onComplete]);

  // Toggle vocabulary section
  const toggleVocabulary = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setShowVocabulary(!showVocabulary);
  };

  // Render vocabulary item
  const renderVocabularyItem = (item: VocabularyItem, index: number) => (
    <Surface key={index} style={styles.vocabCard} elevation={1}>
      <View style={styles.vocabHeader}>
        <Text style={styles.vocabWord}>{item.word}</Text>
        {item.partOfSpeech && (
          <Chip mode="outlined" compact style={styles.posChip}>
            {item.partOfSpeech}
          </Chip>
        )}
      </View>
      <Text style={styles.vocabDefinition}>{item.definition}</Text>
      {item.example && <Text style={styles.vocabExample}>"{item.example}"</Text>}
    </Surface>
  );

  // Render question
  const renderQuestion = (question: ReadingQuestion, index: number) => {
    const state = questionStates[index];
    const isAnswered = state?.answered || false;

    return (
      <Card key={index} style={styles.questionCard}>
        <Card.Content>
          <Text style={styles.questionNumber}>Question {index + 1}</Text>
          <Text style={styles.questionText}>{question.question}</Text>

          {question.type === 'multiple_choice' && question.options && (
            <RadioButton.Group
              onValueChange={(value) => {
                if (!isAnswered) {
                  handleAnswerSelect(index, parseInt(value));
                }
              }}
              value={state?.selectedAnswer?.toString() || ''}
            >
              {question.options.map((option, optIndex) => {
                const isSelected = state?.selectedAnswer === optIndex;
                const isCorrectOption = question.correctAnswer === optIndex;

                const getOptionStyle = () => {
                  if (isAnswered) {
                    if (isCorrectOption) {
                      return { ...styles.option, ...styles.correctOption };
                    } else if (isSelected && !state?.isCorrect) {
                      return { ...styles.option, ...styles.incorrectOption };
                    }
                  }
                  return styles.option;
                };

                return (
                  <TouchableOpacity
                    key={optIndex}
                    style={getOptionStyle()}
                    onPress={() => !isAnswered && handleAnswerSelect(index, optIndex)}
                    disabled={isAnswered}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={`Option ${optIndex + 1}: ${option}`}
                  >
                    <RadioButton
                      value={optIndex.toString()}
                      disabled={isAnswered}
                      color={isAnswered && isCorrectOption ? '#4CAF50' : theme.colors.primary}
                    />
                    <Text style={styles.optionText}>{option}</Text>
                    {isAnswered && isCorrectOption && (
                      <IconButton icon="check-circle" iconColor="#4CAF50" size={20} />
                    )}
                    {isAnswered && isSelected && !state?.isCorrect && (
                      <IconButton icon="close-circle" iconColor="#F44336" size={20} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </RadioButton.Group>
          )}

          {question.type === 'true_false' && (
            <RadioButton.Group
              onValueChange={(value) => {
                if (!isAnswered) {
                  handleAnswerSelect(index, value === 'true');
                }
              }}
              value={state?.selectedAnswer !== null ? state.selectedAnswer.toString() : ''}
            >
              {['True', 'False'].map((option, optIndex) => {
                const boolValue = option === 'True';
                const isSelected = state?.selectedAnswer === boolValue;
                const isCorrectOption = question.correctAnswer === boolValue;

                const getOptionStyle = () => {
                  if (isAnswered) {
                    if (isCorrectOption) {
                      return { ...styles.option, ...styles.correctOption };
                    } else if (isSelected && !state?.isCorrect) {
                      return { ...styles.option, ...styles.incorrectOption };
                    }
                  }
                  return styles.option;
                };

                return (
                  <TouchableOpacity
                    key={optIndex}
                    style={getOptionStyle()}
                    onPress={() => !isAnswered && handleAnswerSelect(index, boolValue)}
                    disabled={isAnswered}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={option}
                  >
                    <RadioButton
                      value={boolValue.toString()}
                      disabled={isAnswered}
                      color={isAnswered && isCorrectOption ? '#4CAF50' : theme.colors.primary}
                    />
                    <Text style={styles.optionText}>{option}</Text>
                  </TouchableOpacity>
                );
              })}
            </RadioButton.Group>
          )}

          {/* Explanation */}
          {isAnswered && question.explanation && state?.showExplanation && (
            <Surface
              style={[
                styles.explanationBox,
                state.isCorrect ? styles.correctExplanation : styles.incorrectExplanation,
              ]}
              elevation={0}
            >
              <View style={styles.explanationHeader}>
                <IconButton
                  icon={state.isCorrect ? 'check-circle' : 'information'}
                  iconColor={state.isCorrect ? '#4CAF50' : '#FF9800'}
                  size={20}
                />
                <Text style={styles.explanationTitle}>
                  {state.isCorrect ? 'Correct!' : 'Explanation'}
                </Text>
              </View>
              <Text style={styles.explanationText}>{question.explanation}</Text>
            </Surface>
          )}
        </Card.Content>
      </Card>
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Passages */}
      {passages && passages.length > 0 && (
        <View style={styles.section}>
          {passages.map((passage, index) => (
            <Card key={index} style={styles.passageCard}>
              <Card.Content>
                {passage.title && <Text style={styles.passageTitle}>{passage.title}</Text>}
                <Markdown style={markdownStyles}>{passage.text}</Markdown>
              </Card.Content>
            </Card>
          ))}
        </View>
      )}

      {/* Vocabulary Section */}
      {vocabulary && vocabulary.length > 0 && (
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.vocabHeader}
            onPress={toggleVocabulary}
            accessibilityRole="button"
            accessibilityLabel={`${showVocabulary ? 'Hide' : 'Show'} vocabulary`}
          >
            <View style={styles.vocabTitleRow}>
              <IconButton icon="book-open-variant" size={20} />
              <Text style={styles.sectionTitle}>Vocabulary ({vocabulary.length} words)</Text>
            </View>
            <IconButton icon={showVocabulary ? 'chevron-up' : 'chevron-down'} size={24} />
          </TouchableOpacity>

          {showVocabulary && (
            <View style={styles.vocabList}>{vocabulary.map(renderVocabularyItem)}</View>
          )}
        </View>
      )}

      <Divider style={styles.divider} />

      {/* Questions Section */}
      {questions && questions.length > 0 && (
        <View style={styles.section}>
          <View style={styles.questionsHeader}>
            <IconButton icon="help-circle" size={20} />
            <Text style={styles.sectionTitle}>Comprehension Questions ({questions.length})</Text>
          </View>

          {questions.map(renderQuestion)}

          {/* Score Summary */}
          {allQuestionsAnswered && (
            <Surface style={styles.scoreCard} elevation={2}>
              <Text style={styles.scoreTitle}>Your Score</Text>
              <Text
                style={[
                  styles.scoreValue,
                  calculateScore() >= 70 ? styles.goodScore : styles.lowScore,
                ]}
              >
                {calculateScore()}%
              </Text>
              <Text style={styles.scoreDetails}>
                {Object.values(questionStates).filter((q) => q.isCorrect).length} /{' '}
                {questions.length} correct
              </Text>
            </Surface>
          )}
        </View>
      )}

      {/* Complete Button */}
      <Button
        mode="contained"
        onPress={handleComplete}
        style={styles.completeButton}
        disabled={!allQuestionsAnswered && questions && questions.length > 0}
        icon={isCompleted ? 'check' : 'flag-checkered'}
        accessibilityLabel={isCompleted ? 'Lesson completed' : 'Complete lesson'}
      >
        {isCompleted
          ? 'Completed'
          : allQuestionsAnswered || !questions?.length
            ? 'Complete Lesson'
            : 'Answer All Questions'}
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  completeButton: {
    borderRadius: 8,
    marginTop: 24,
    paddingVertical: 4,
  },
  container: {
    backgroundColor: '#f5f5f5',
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 32,
  },
  correctExplanation: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
    borderWidth: 1,
  },
  correctOption: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
    borderWidth: 1,
  },
  divider: {
    marginVertical: 16,
  },
  explanationBox: {
    borderRadius: 8,
    marginTop: 12,
    padding: 12,
  },
  explanationHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: 4,
  },
  explanationText: {
    color: '#555',
    fontSize: 14,
    lineHeight: 20,
    marginLeft: 8,
  },
  explanationTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  goodScore: {
    color: '#4CAF50',
  },
  incorrectExplanation: {
    backgroundColor: '#FFF3E0',
    borderColor: '#FF9800',
    borderWidth: 1,
  },
  incorrectOption: {
    backgroundColor: '#FFEBEE',
    borderColor: '#F44336',
    borderWidth: 1,
  },
  lowScore: {
    color: '#F44336',
  },
  option: {
    alignItems: 'center',
    backgroundColor: '#fff',
    borderColor: '#e0e0e0',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    marginVertical: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  optionText: {
    flex: 1,
    fontSize: 14,
  },
  passageCard: {
    backgroundColor: '#fff',
    marginBottom: 12,
  },
  passageTitle: {
    color: '#333',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  posChip: {
    height: 24,
  },
  questionCard: {
    backgroundColor: '#fff',
    marginBottom: 16,
  },
  questionNumber: {
    color: '#6200ee',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  questionText: {
    fontSize: 16,
    fontWeight: '500',
    lineHeight: 24,
    marginBottom: 12,
  },
  questionsHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: 12,
  },
  scoreCard: {
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    marginTop: 16,
    padding: 20,
  },
  scoreDetails: {
    color: '#666',
    fontSize: 14,
    marginTop: 4,
  },
  scoreTitle: {
    color: '#666',
    fontSize: 14,
  },
  scoreValue: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  section: {
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  vocabCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    marginBottom: 8,
    padding: 12,
  },
  vocabDefinition: {
    color: '#444',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  vocabExample: {
    color: '#666',
    fontSize: 13,
    fontStyle: 'italic',
    marginTop: 8,
  },
  vocabHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  vocabList: {
    marginTop: 8,
  },
  vocabTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  vocabWord: {
    fontSize: 16,
    fontWeight: '600',
  },
});

const markdownStyles = {
  body: {
    color: '#333',
    fontSize: 16,
    lineHeight: 26,
  },
  heading1: {
    color: '#222',
    fontSize: 24,
    fontWeight: 'bold' as const,
    marginBottom: 12,
    marginTop: 16,
  },
  heading2: {
    color: '#333',
    fontSize: 20,
    fontWeight: 'bold' as const,
    marginBottom: 10,
    marginTop: 14,
  },
  heading3: {
    color: '#444',
    fontSize: 18,
    fontWeight: '600' as const,
    marginBottom: 8,
    marginTop: 12,
  },
  paragraph: {
    marginBottom: 12,
  },
  strong: {
    fontWeight: 'bold' as const,
  },
  em: {
    fontStyle: 'italic' as const,
  },
  blockquote: {
    backgroundColor: '#f9f9f9',
    borderLeftColor: '#6200ee',
    borderLeftWidth: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bullet_list: {
    marginBottom: 12,
  },
  ordered_list: {
    marginBottom: 12,
  },
  list_item: {
    marginBottom: 6,
  },
  code_inline: {
    backgroundColor: '#f5f5f5',
    borderRadius: 4,
    fontFamily: 'monospace',
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
};
