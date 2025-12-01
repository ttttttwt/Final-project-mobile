/**
 * Listening Lesson Component
 *
 * Renders listening content with:
 * - Audio player with controls
 * - Transcript (show/hide)
 * - Comprehension questions with timestamps
 * - Vocabulary with timestamps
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
import { Audio } from 'expo-av';
import { ListeningContent, ListeningQuestion, ListeningVocabulary } from '../../types';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface ListeningLessonProps {
  content: ListeningContent;
  onComplete: (score: number, answers: Record<number, string | number | boolean>) => void;
  isCompleted?: boolean;
}

interface QuestionState {
  answered: boolean;
  selectedAnswer: string | number | boolean | null;
  isCorrect: boolean;
  showExplanation: boolean;
}

export default function ListeningLesson({
  content,
  onComplete,
  isCompleted = false,
}: ListeningLessonProps) {
  const theme = useTheme();
  const soundRef = useRef<Audio.Sound | null>(null);

  // Audio state
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(content.duration || 0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [audioError, setAudioError] = useState<string | null>(null);

  // UI state
  const [showTranscript, setShowTranscript] = useState(content.showTranscript ?? false);
  const [questionStates, setQuestionStates] = useState<Record<number, QuestionState>>({});
  const [allQuestionsAnswered, setAllQuestionsAnswered] = useState(false);

  const { audioUrl, transcript, questions, vocabulary } = content;

  // Initialize audio
  useEffect(() => {
    async function loadAudio() {
      try {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          staysActiveInBackground: true,
          playsInSilentModeIOS: true,
        });

        const { sound, status } = await Audio.Sound.createAsync(
          { uri: audioUrl },
          { shouldPlay: false },
          onPlaybackStatusUpdate
        );

        soundRef.current = sound;
        if (status.isLoaded) {
          setDuration(status.durationMillis ? status.durationMillis / 1000 : content.duration);
        }
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading audio:', error);
        setAudioError('Failed to load audio. Please try again.');
        setIsLoading(false);
      }
    }

    if (audioUrl) {
      loadAudio();
    }

    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync();
      }
    };
  }, [audioUrl, content.duration]);

  // Playback status update handler
  const onPlaybackStatusUpdate = (status: any) => {
    if (status.isLoaded) {
      setPosition(status.positionMillis / 1000);
      setIsPlaying(status.isPlaying);
      if (status.didJustFinish) {
        setIsPlaying(false);
        setPosition(0);
      }
    }
  };

  // Play/Pause toggle
  const togglePlayPause = async () => {
    if (!soundRef.current) {
      return;
    }

    if (isPlaying) {
      await soundRef.current.pauseAsync();
    } else {
      await soundRef.current.playAsync();
    }
  };

  // Seek to position
  const seekTo = async (seconds: number) => {
    if (!soundRef.current) {
      return;
    }
    await soundRef.current.setPositionAsync(seconds * 1000);
  };

  // Skip forward/backward
  const skip = async (seconds: number) => {
    const newPosition = Math.max(0, Math.min(position + seconds, duration));
    await seekTo(newPosition);
  };

  // Change playback speed
  const changeSpeed = async () => {
    const speeds = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];
    const currentIndex = speeds.indexOf(playbackSpeed);
    const nextIndex = (currentIndex + 1) % speeds.length;
    const newSpeed = speeds[nextIndex];

    setPlaybackSpeed(newSpeed);
    if (soundRef.current) {
      await soundRef.current.setRateAsync(newSpeed, true);
    }
  };

  // Format time (seconds to mm:ss)
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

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

  // Seek to timestamp
  const seekToTimestamp = async (timestamp: number) => {
    await seekTo(timestamp);
    if (!isPlaying) {
      await togglePlayPause();
    }
  };

  // Render vocabulary item
  const renderVocabularyItem = (item: ListeningVocabulary, index: number) => (
    <Surface key={index} style={styles.vocabCard} elevation={1}>
      <View style={styles.vocabRow}>
        <View style={styles.vocabContent}>
          <Text style={styles.vocabWord}>{item.word}</Text>
          <Text style={styles.vocabDefinition}>{item.definition}</Text>
        </View>
        {item.timestamp !== undefined && (
          <TouchableOpacity
            onPress={() => seekToTimestamp(item.timestamp!)}
            style={styles.timestampButton}
            accessibilityLabel={`Jump to ${formatTime(item.timestamp)}`}
          >
            <IconButton icon="play-circle-outline" size={20} />
            <Text style={styles.timestampText}>{formatTime(item.timestamp)}</Text>
          </TouchableOpacity>
        )}
      </View>
    </Surface>
  );

  // Render question
  const renderQuestion = (question: ListeningQuestion, index: number) => {
    const state = questionStates[index];
    const isAnswered = state?.answered || false;

    return (
      <Card key={index} style={styles.questionCard}>
        <Card.Content>
          <View style={styles.questionHeader}>
            <Text style={styles.questionNumber}>Question {index + 1}</Text>
            {question.timestamp !== undefined && (
              <TouchableOpacity
                onPress={() => seekToTimestamp(question.timestamp!)}
                style={styles.timestampChip}
                accessibilityLabel={`Play from ${formatTime(question.timestamp)}`}
              >
                <IconButton icon="play-circle" size={16} />
                <Text style={styles.timestampChipText}>{formatTime(question.timestamp)}</Text>
              </TouchableOpacity>
            )}
          </View>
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
                    onPress={() => !isAnswered && handleAnswerSelect(index, optIndex)}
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
                    onPress={() => !isAnswered && handleAnswerSelect(index, boolValue)}
                    disabled={isAnswered}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                  >
                    <RadioButton value={boolValue.toString()} disabled={isAnswered} />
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
              <Text style={styles.explanationText}>{question.explanation}</Text>
            </Surface>
          )}
        </Card.Content>
      </Card>
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Audio Player */}
      <Card style={styles.playerCard}>
        <Card.Content>
          {audioError ? (
            <View style={styles.errorContainer}>
              <IconButton icon="alert-circle" iconColor="#F44336" size={32} />
              <Text style={styles.errorText}>{audioError}</Text>
              <Button mode="outlined" onPress={() => setAudioError(null)}>
                Retry
              </Button>
            </View>
          ) : (
            <>
              {/* Progress Bar */}
              <TouchableOpacity
                onPress={(e) => {
                  const ratio = e.nativeEvent.locationX / 300; // Approximate width
                  seekTo(ratio * duration);
                }}
                style={styles.progressContainer}
                accessibilityLabel={`Audio progress: ${formatTime(position)} of ${formatTime(duration)}`}
              >
                <ProgressBar
                  progress={duration > 0 ? position / duration : 0}
                  color={theme.colors.primary}
                  style={styles.progressBar}
                />
              </TouchableOpacity>

              {/* Time Display */}
              <View style={styles.timeRow}>
                <Text style={styles.timeText}>{formatTime(position)}</Text>
                <Text style={styles.timeText}>{formatTime(duration)}</Text>
              </View>

              {/* Controls */}
              <View style={styles.controlsRow}>
                <TouchableOpacity
                  onPress={changeSpeed}
                  style={styles.speedButton}
                  accessibilityLabel={`Playback speed: ${playbackSpeed}x`}
                >
                  <Text style={styles.speedText}>{playbackSpeed}x</Text>
                </TouchableOpacity>

                <IconButton
                  icon="rewind-10"
                  size={32}
                  onPress={() => skip(-10)}
                  disabled={isLoading}
                  accessibilityLabel="Rewind 10 seconds"
                />

                <IconButton
                  icon={isPlaying ? 'pause-circle' : 'play-circle'}
                  size={56}
                  iconColor={theme.colors.primary}
                  onPress={togglePlayPause}
                  disabled={isLoading}
                  accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
                />

                <IconButton
                  icon="fast-forward-10"
                  size={32}
                  onPress={() => skip(10)}
                  disabled={isLoading}
                  accessibilityLabel="Forward 10 seconds"
                />

                <IconButton
                  icon={showTranscript ? 'text-box' : 'text-box-outline'}
                  size={24}
                  onPress={() => {
                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                    setShowTranscript(!showTranscript);
                  }}
                  accessibilityLabel={showTranscript ? 'Hide transcript' : 'Show transcript'}
                />
              </View>
            </>
          )}
        </Card.Content>
      </Card>

      {/* Transcript */}
      {showTranscript && transcript && (
        <Card style={styles.transcriptCard}>
          <Card.Title title="Transcript" left={(props) => <IconButton {...props} icon="text" />} />
          <Card.Content>
            <Text style={styles.transcriptText}>{transcript}</Text>
          </Card.Content>
        </Card>
      )}

      {/* Vocabulary */}
      {vocabulary && vocabulary.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <IconButton icon="book-open-variant" size={20} />
            <Text style={styles.sectionTitle}>Key Vocabulary ({vocabulary.length})</Text>
          </View>
          {vocabulary.map(renderVocabularyItem)}
        </View>
      )}

      <Divider style={styles.divider} />

      {/* Questions */}
      {questions && questions.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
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
  controlsRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 8,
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
  errorContainer: {
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: '#F44336',
    marginBottom: 12,
    textAlign: 'center',
  },
  explanationBox: {
    borderRadius: 8,
    marginTop: 12,
    padding: 12,
  },
  explanationText: {
    color: '#555',
    fontSize: 14,
    lineHeight: 20,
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
  playerCard: {
    backgroundColor: '#fff',
    marginBottom: 16,
  },
  progressBar: {
    borderRadius: 4,
    height: 8,
  },
  progressContainer: {
    paddingVertical: 8,
  },
  questionCard: {
    backgroundColor: '#fff',
    marginBottom: 16,
  },
  questionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  questionNumber: {
    color: '#6200ee',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  questionText: {
    fontSize: 16,
    fontWeight: '500',
    lineHeight: 24,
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
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  speedButton: {
    backgroundColor: '#f0f0f0',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  speedText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  timeText: {
    color: '#666',
    fontSize: 12,
  },
  timestampButton: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  timestampChip: {
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    flexDirection: 'row',
    paddingRight: 8,
  },
  timestampChipText: {
    color: '#666',
    fontSize: 12,
  },
  timestampText: {
    color: '#666',
    fontSize: 12,
  },
  transcriptCard: {
    backgroundColor: '#fff',
    marginBottom: 16,
  },
  transcriptText: {
    color: '#333',
    fontSize: 14,
    lineHeight: 22,
  },
  vocabCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    marginBottom: 8,
    padding: 12,
  },
  vocabContent: {
    flex: 1,
  },
  vocabDefinition: {
    color: '#666',
    fontSize: 14,
    marginTop: 2,
  },
  vocabRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  vocabWord: {
    fontSize: 15,
    fontWeight: '600',
  },
});
