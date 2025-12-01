/**
 * Quiz Lesson Component
 *
 * Renders quiz content with:
 * - Multiple choice questions
 * - True/False questions
 * - Fill in the blank questions
 * - Timer (optional)
 * - Score tracking
 * - Hints (optional)
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  LayoutAnimation,
  Platform,
  UIManager,
  TextInput,
  Animated,
} from 'react-native';
import {
  Text,
  Card,
  Button,
  IconButton,
  Surface,
  ProgressBar,
  RadioButton,
  Chip,
  useTheme,
  Divider,
} from 'react-native-paper';
import { QuizContent, QuizQuestion } from '../../types';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface QuizLessonProps {
  content: QuizContent;
  onComplete: (score: number, answers: Record<number, string | number | boolean>) => void;
  isCompleted?: boolean;
}

interface QuestionState {
  answered: boolean;
  selectedAnswer: string | number | boolean | string[] | null;
  isCorrect: boolean;
  showExplanation: boolean;
  showHint: boolean;
}

export default function QuizLesson({ content, onComplete, isCompleted = false }: QuizLessonProps) {
  const theme = useTheme();
  const scrollViewRef = useRef<ScrollView>(null);

  // Quiz state
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [questionStates, setQuestionStates] = useState<Record<number, QuestionState>>({});
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizFinished, setQuizFinished] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(
    content.timeLimit ? content.timeLimit * 60 : 0
  );
  const [fillBlankAnswers, setFillBlankAnswers] = useState<Record<number, string>>({});

  // Animation
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const { title, instructions, timeLimit, passingScore, questions } = content;
  const totalQuestions = questions?.length || 0;
  const answeredQuestions = Object.keys(questionStates).length;
  const currentQuestion = questions?.[currentQuestionIndex];

  // Timer effect
  useEffect(() => {
    let timer: NodeJS.Timeout;

    if (quizStarted && timeLimit && timeRemaining > 0 && !quizFinished) {
      timer = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            // Time's up - auto submit
            handleFinishQuiz();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timer) {
        clearInterval(timer);
      }
    };
  }, [quizStarted, timeLimit, quizFinished]);

  // Format time
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Calculate score
  const calculateScore = useCallback(() => {
    if (!questions || questions.length === 0) {
      return 100;
    }

    let totalPoints = 0;
    let earnedPoints = 0;

    questions.forEach((question, index) => {
      const points = question.points || 1;
      totalPoints += points;

      if (questionStates[index]?.isCorrect) {
        earnedPoints += points;
      }
    });

    return Math.round((earnedPoints / totalPoints) * 100);
  }, [questionStates, questions]);

  // Check if answer is correct
  const checkAnswer = (
    question: QuizQuestion,
    answer: string | number | boolean | string[]
  ): boolean => {
    if (Array.isArray(question.correctAnswer) && Array.isArray(answer)) {
      // For matching or multiple select
      const sortedCorrect = [...question.correctAnswer].sort();
      const sortedAnswer = [...answer].sort();
      return JSON.stringify(sortedCorrect) === JSON.stringify(sortedAnswer);
    }

    if (typeof answer === 'string' && typeof question.correctAnswer === 'string') {
      return answer.toLowerCase().trim() === question.correctAnswer.toLowerCase().trim();
    }

    return answer === question.correctAnswer;
  };

  // Handle answer selection
  const handleAnswerSelect = useCallback(
    (answer: string | number | boolean | string[]) => {
      if (!currentQuestion) {
        return;
      }

      const isCorrect = checkAnswer(currentQuestion, answer);

      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

      setQuestionStates((prev) => ({
        ...prev,
        [currentQuestionIndex]: {
          answered: true,
          selectedAnswer: answer,
          isCorrect,
          showExplanation: true,
          showHint: false,
        },
      }));
    },
    [currentQuestion, currentQuestionIndex]
  );

  // Handle fill blank answer
  const handleFillBlankSubmit = () => {
    const answer = fillBlankAnswers[currentQuestionIndex]?.trim();
    if (answer) {
      handleAnswerSelect(answer);
    }
  };

  // Navigate to next question
  const goToNextQuestion = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();

      setCurrentQuestionIndex((prev) => prev + 1);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    }
  };

  // Navigate to previous question
  const goToPreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();

      setCurrentQuestionIndex((prev) => prev - 1);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    }
  };

  // Show hint
  const toggleHint = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setQuestionStates((prev) => ({
      ...prev,
      [currentQuestionIndex]: {
        ...prev[currentQuestionIndex],
        showHint: !prev[currentQuestionIndex]?.showHint,
      },
    }));
  };

  // Start quiz
  const startQuiz = () => {
    setQuizStarted(true);
  };

  // Finish quiz
  const handleFinishQuiz = useCallback(() => {
    setQuizFinished(true);
    const score = calculateScore();
    const answers: Record<number, string | number | boolean> = {};

    Object.entries(questionStates).forEach(([index, state]) => {
      if (state.selectedAnswer !== null) {
        answers[parseInt(index)] = state.selectedAnswer as string | number | boolean;
      }
    });

    onComplete(score, answers);
  }, [calculateScore, questionStates, onComplete]);

  // Render question indicator dots
  const renderQuestionDots = () => (
    <View style={styles.dotsContainer}>
      {questions?.map((_, index) => {
        const state = questionStates[index];
        let dotStyle = styles.dot;

        if (index === currentQuestionIndex) {
          dotStyle = [styles.dot, styles.dotCurrent] as any;
        } else if (state?.answered) {
          dotStyle = [styles.dot, state.isCorrect ? styles.dotCorrect : styles.dotIncorrect] as any;
        }

        return (
          <TouchableOpacity
            key={index}
            style={dotStyle}
            onPress={() => setCurrentQuestionIndex(index)}
            accessibilityLabel={`Question ${index + 1}${state?.answered ? (state.isCorrect ? ', correct' : ', incorrect') : ''}`}
          />
        );
      })}
    </View>
  );

  // Render current question
  const renderQuestion = () => {
    if (!currentQuestion) {
      return null;
    }

    const state = questionStates[currentQuestionIndex];
    const isAnswered = state?.answered || false;

    return (
      <Animated.View style={{ opacity: fadeAnim }}>
        <Card style={styles.questionCard}>
          <Card.Content>
            {/* Question Header */}
            <View style={styles.questionHeader}>
              <Chip mode="outlined" style={styles.questionChip}>
                {currentQuestion.type.replace('_', ' ').toUpperCase()}
              </Chip>
              {currentQuestion.points && currentQuestion.points > 1 && (
                <Chip mode="outlined" icon="star" style={styles.pointsChip}>
                  {currentQuestion.points} pts
                </Chip>
              )}
            </View>

            {/* Question Text */}
            <Text style={styles.questionText}>{currentQuestion.question}</Text>

            {/* Hint Button */}
            {currentQuestion.hint && !isAnswered && (
              <TouchableOpacity onPress={toggleHint} style={styles.hintButton}>
                <IconButton icon="lightbulb-outline" size={18} />
                <Text style={styles.hintButtonText}>
                  {state?.showHint ? 'Hide Hint' : 'Show Hint'}
                </Text>
              </TouchableOpacity>
            )}

            {/* Hint Content */}
            {state?.showHint && currentQuestion.hint && (
              <Surface style={styles.hintBox} elevation={0}>
                <IconButton icon="lightbulb" iconColor="#FFC107" size={20} />
                <Text style={styles.hintText}>{currentQuestion.hint}</Text>
              </Surface>
            )}

            {/* Multiple Choice Options */}
            {currentQuestion.type === 'multiple_choice' && currentQuestion.options && (
              <RadioButton.Group
                onValueChange={(value) => {
                  if (!isAnswered) {
                    handleAnswerSelect(parseInt(value));
                  }
                }}
                value={state?.selectedAnswer?.toString() || ''}
              >
                {currentQuestion.options.map((option, optIndex) => {
                  const isSelected = state?.selectedAnswer === optIndex;
                  const isCorrectOption = currentQuestion.correctAnswer === optIndex;

                  let optionStyle = styles.option;
                  if (isAnswered) {
                    if (isCorrectOption) {
                      optionStyle = [styles.option, styles.correctOption] as any;
                    } else if (isSelected && !state?.isCorrect) {
                      optionStyle = [styles.option, styles.incorrectOption] as any;
                    }
                  }

                  return (
                    <TouchableOpacity
                      key={optIndex}
                      style={optionStyle}
                      onPress={() => !isAnswered && handleAnswerSelect(optIndex)}
                      disabled={isAnswered}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSelected }}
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

            {/* True/False Options */}
            {currentQuestion.type === 'true_false' && (
              <View style={styles.trueFalseContainer}>
                {['True', 'False'].map((option) => {
                  const boolValue = option === 'True';
                  const isSelected = state?.selectedAnswer === boolValue;
                  const isCorrectOption = currentQuestion.correctAnswer === boolValue;

                  let buttonStyle = styles.trueFalseButton;
                  if (isAnswered) {
                    if (isCorrectOption) {
                      buttonStyle = [styles.trueFalseButton, styles.correctTrueFalse] as any;
                    } else if (isSelected && !state?.isCorrect) {
                      buttonStyle = [styles.trueFalseButton, styles.incorrectTrueFalse] as any;
                    }
                  } else if (isSelected) {
                    buttonStyle = [styles.trueFalseButton, styles.selectedTrueFalse] as any;
                  }

                  return (
                    <TouchableOpacity
                      key={option}
                      style={buttonStyle}
                      onPress={() => !isAnswered && handleAnswerSelect(boolValue)}
                      disabled={isAnswered}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                    >
                      <IconButton
                        icon={option === 'True' ? 'check' : 'close'}
                        iconColor={
                          isAnswered && isCorrectOption
                            ? '#4CAF50'
                            : isAnswered && isSelected && !state?.isCorrect
                              ? '#F44336'
                              : '#666'
                        }
                        size={24}
                      />
                      <Text style={styles.trueFalseText}>{option}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* Fill in the Blank */}
            {currentQuestion.type === 'fill_blank' && (
              <View style={styles.fillBlankContainer}>
                <TextInput
                  style={[
                    styles.fillBlankInput,
                    isAnswered && (state?.isCorrect ? styles.correctInput : styles.incorrectInput),
                  ]}
                  value={fillBlankAnswers[currentQuestionIndex] || ''}
                  onChangeText={(text) =>
                    setFillBlankAnswers((prev) => ({
                      ...prev,
                      [currentQuestionIndex]: text,
                    }))
                  }
                  placeholder="Type your answer..."
                  editable={!isAnswered}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {!isAnswered && (
                  <Button
                    mode="contained"
                    onPress={handleFillBlankSubmit}
                    disabled={!fillBlankAnswers[currentQuestionIndex]?.trim()}
                    style={styles.submitAnswerButton}
                  >
                    Submit
                  </Button>
                )}
                {isAnswered && !state?.isCorrect && (
                  <Text style={styles.correctAnswerText}>
                    Correct answer: {currentQuestion.correctAnswer}
                  </Text>
                )}
              </View>
            )}

            {/* Explanation */}
            {isAnswered && currentQuestion.explanation && (
              <Surface
                style={[
                  styles.explanationBox,
                  state?.isCorrect ? styles.correctExplanation : styles.incorrectExplanation,
                ]}
                elevation={0}
              >
                <View style={styles.explanationHeader}>
                  <IconButton
                    icon={state?.isCorrect ? 'check-circle' : 'information'}
                    iconColor={state?.isCorrect ? '#4CAF50' : '#FF9800'}
                    size={20}
                  />
                  <Text style={styles.explanationTitle}>
                    {state?.isCorrect ? 'Correct!' : 'Explanation'}
                  </Text>
                </View>
                <Text style={styles.explanationText}>{currentQuestion.explanation}</Text>
              </Surface>
            )}
          </Card.Content>
        </Card>

        {/* Navigation Buttons */}
        <View style={styles.navigationButtons}>
          <Button
            mode="outlined"
            onPress={goToPreviousQuestion}
            disabled={currentQuestionIndex === 0}
            icon="chevron-left"
            style={styles.navButton}
          >
            Previous
          </Button>

          {currentQuestionIndex < totalQuestions - 1 ? (
            <Button
              mode="contained"
              onPress={goToNextQuestion}
              icon="chevron-right"
              contentStyle={styles.navButtonContent}
              style={styles.navButton}
            >
              Next
            </Button>
          ) : (
            <Button
              mode="contained"
              onPress={handleFinishQuiz}
              disabled={answeredQuestions < totalQuestions}
              icon="flag-checkered"
              style={styles.navButton}
            >
              Finish
            </Button>
          )}
        </View>
      </Animated.View>
    );
  };

  // Render quiz results
  const renderResults = () => {
    const score = calculateScore();
    const passed = score >= (passingScore || 70);
    const correctCount = Object.values(questionStates).filter((q) => q.isCorrect).length;

    return (
      <Surface style={styles.resultsCard} elevation={2}>
        <IconButton
          icon={passed ? 'trophy' : 'emoticon-sad'}
          iconColor={passed ? '#FFC107' : '#9E9E9E'}
          size={64}
        />
        <Text style={styles.resultsTitle}>{passed ? 'Congratulations!' : 'Keep Practicing!'}</Text>
        <Text style={[styles.scoreValue, passed ? styles.goodScore : styles.lowScore]}>
          {score}%
        </Text>
        <Text style={styles.scoreDetails}>
          {correctCount} / {totalQuestions} questions correct
        </Text>

        {passingScore && <Text style={styles.passingInfo}>Passing score: {passingScore}%</Text>}

        <View style={styles.resultsButtons}>
          <Button
            mode="outlined"
            onPress={() => {
              setQuestionStates({});
              setCurrentQuestionIndex(0);
              setQuizFinished(false);
              setQuizStarted(false);
              setFillBlankAnswers({});
              if (timeLimit) {
                setTimeRemaining(timeLimit * 60);
              }
            }}
            icon="refresh"
            style={styles.retryButton}
          >
            Try Again
          </Button>

          <Button
            mode="contained"
            onPress={handleFinishQuiz}
            icon={isCompleted ? 'check' : 'flag-checkered'}
            style={styles.continueButton}
          >
            {isCompleted ? 'Completed' : 'Continue'}
          </Button>
        </View>
      </Surface>
    );
  };

  // Render start screen
  const renderStartScreen = () => (
    <Surface style={styles.startCard} elevation={2}>
      {title && <Text style={styles.quizTitle}>{title}</Text>}

      <View style={styles.quizInfo}>
        <View style={styles.infoItem}>
          <IconButton icon="help-circle-outline" size={24} />
          <Text style={styles.infoText}>{totalQuestions} Questions</Text>
        </View>

        {timeLimit && (
          <View style={styles.infoItem}>
            <IconButton icon="clock-outline" size={24} />
            <Text style={styles.infoText}>{timeLimit} Minutes</Text>
          </View>
        )}

        {passingScore && (
          <View style={styles.infoItem}>
            <IconButton icon="target" size={24} />
            <Text style={styles.infoText}>{passingScore}% to Pass</Text>
          </View>
        )}
      </View>

      {instructions && (
        <Surface style={styles.instructionsBox} elevation={0}>
          <Text style={styles.instructionsTitle}>Instructions</Text>
          <Text style={styles.instructionsText}>{instructions}</Text>
        </Surface>
      )}

      <Button
        mode="contained"
        onPress={startQuiz}
        icon="play"
        style={styles.startButton}
        contentStyle={styles.startButtonContent}
      >
        Start Quiz
      </Button>
    </Surface>
  );

  return (
    <ScrollView
      ref={scrollViewRef}
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
    >
      {!quizStarted ? (
        renderStartScreen()
      ) : quizFinished ? (
        renderResults()
      ) : (
        <>
          {/* Timer and Progress */}
          <View style={styles.header}>
            <View style={styles.progressInfo}>
              <Text style={styles.progressText}>
                Question {currentQuestionIndex + 1} of {totalQuestions}
              </Text>
              <ProgressBar
                progress={(currentQuestionIndex + 1) / totalQuestions}
                color={theme.colors.primary}
                style={styles.progressBar}
              />
            </View>

            {timeLimit && (
              <View style={[styles.timerContainer, timeRemaining < 60 && styles.timerWarning]}>
                <IconButton
                  icon="clock-outline"
                  size={18}
                  iconColor={timeRemaining < 60 ? '#F44336' : '#666'}
                />
                <Text style={[styles.timerText, timeRemaining < 60 && styles.timerTextWarning]}>
                  {formatTime(timeRemaining)}
                </Text>
              </View>
            )}
          </View>

          {/* Question Dots */}
          {renderQuestionDots()}

          {/* Current Question */}
          {renderQuestion()}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f5f5f5',
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 32,
  },
  continueButton: {
    flex: 1,
    marginLeft: 8,
  },
  correctAnswerText: {
    color: '#4CAF50',
    fontSize: 14,
    marginTop: 8,
  },
  correctExplanation: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
    borderWidth: 1,
  },
  correctInput: {
    borderColor: '#4CAF50',
  },
  correctOption: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
    borderWidth: 1,
  },
  correctTrueFalse: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
  },
  dot: {
    backgroundColor: '#e0e0e0',
    borderRadius: 6,
    height: 12,
    marginHorizontal: 4,
    width: 12,
  },
  dotCorrect: {
    backgroundColor: '#4CAF50',
  },
  dotCurrent: {
    backgroundColor: '#6200ee',
    transform: [{ scale: 1.3 }],
  },
  dotIncorrect: {
    backgroundColor: '#F44336',
  },
  dotsContainer: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: 16,
  },
  explanationBox: {
    borderRadius: 8,
    marginTop: 16,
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
  fillBlankContainer: {
    marginTop: 8,
  },
  fillBlankInput: {
    backgroundColor: '#fff',
    borderColor: '#e0e0e0',
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 16,
    padding: 12,
  },
  goodScore: {
    color: '#4CAF50',
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  hintBox: {
    alignItems: 'center',
    backgroundColor: '#FFF8E1',
    borderRadius: 8,
    flexDirection: 'row',
    marginBottom: 16,
    padding: 8,
  },
  hintButton: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: 8,
  },
  hintButtonText: {
    color: '#666',
    fontSize: 14,
  },
  hintText: {
    color: '#5D4037',
    flex: 1,
    fontSize: 14,
  },
  incorrectExplanation: {
    backgroundColor: '#FFF3E0',
    borderColor: '#FF9800',
    borderWidth: 1,
  },
  incorrectInput: {
    borderColor: '#F44336',
  },
  incorrectOption: {
    backgroundColor: '#FFEBEE',
    borderColor: '#F44336',
    borderWidth: 1,
  },
  incorrectTrueFalse: {
    backgroundColor: '#FFEBEE',
    borderColor: '#F44336',
  },
  infoItem: {
    alignItems: 'center',
    flexDirection: 'row',
    marginVertical: 4,
  },
  infoText: {
    color: '#666',
    fontSize: 16,
  },
  instructionsBox: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    marginTop: 16,
    padding: 16,
  },
  instructionsText: {
    color: '#555',
    fontSize: 14,
    lineHeight: 22,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  lowScore: {
    color: '#F44336',
  },
  navButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  navButtonContent: {
    flexDirection: 'row-reverse',
  },
  navigationButtons: {
    flexDirection: 'row',
    marginTop: 16,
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
    paddingVertical: 8,
  },
  optionText: {
    flex: 1,
    fontSize: 15,
  },
  passingInfo: {
    color: '#666',
    fontSize: 14,
    marginTop: 8,
  },
  pointsChip: {
    marginLeft: 8,
  },
  progressBar: {
    borderRadius: 4,
    height: 6,
    marginTop: 4,
  },
  progressInfo: {
    flex: 1,
  },
  progressText: {
    color: '#666',
    fontSize: 14,
  },
  questionCard: {
    backgroundColor: '#fff',
  },
  questionChip: {
    alignSelf: 'flex-start',
  },
  questionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: 12,
  },
  questionText: {
    fontSize: 18,
    fontWeight: '500',
    lineHeight: 26,
    marginBottom: 16,
  },
  quizInfo: {
    marginTop: 16,
  },
  quizTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  resultsButtons: {
    flexDirection: 'row',
    marginTop: 24,
    width: '100%',
  },
  resultsCard: {
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
  },
  resultsTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
    marginTop: 8,
  },
  retryButton: {
    flex: 1,
    marginRight: 8,
  },
  scoreDetails: {
    color: '#666',
    fontSize: 16,
    marginTop: 4,
  },
  scoreValue: {
    fontSize: 56,
    fontWeight: 'bold',
  },
  selectedTrueFalse: {
    backgroundColor: '#E8EAF6',
    borderColor: '#6200ee',
  },
  startButton: {
    marginTop: 24,
  },
  startButtonContent: {
    paddingVertical: 8,
  },
  startCard: {
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
  },
  submitAnswerButton: {
    marginTop: 12,
  },
  timerContainer: {
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 20,
    flexDirection: 'row',
    marginLeft: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  timerText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
  },
  timerTextWarning: {
    color: '#F44336',
  },
  timerWarning: {
    backgroundColor: '#FFEBEE',
  },
  trueFalseButton: {
    alignItems: 'center',
    backgroundColor: '#fff',
    borderColor: '#e0e0e0',
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    marginHorizontal: 8,
    paddingVertical: 16,
  },
  trueFalseContainer: {
    flexDirection: 'row',
    marginTop: 8,
  },
  trueFalseText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
