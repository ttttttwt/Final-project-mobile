/**
 * Speaking Lesson Component
 *
 * Renders speaking practice content with:
 * - Voice recording and playback
 * - Speaking prompts with context
 * - Sample answers (show/hide)
 * - Grammar and vocabulary targets
 * - Basic feedback (no AI scoring yet)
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
  Animated,
} from 'react-native';
import {
  Text,
  Card,
  Button,
  IconButton,
  Surface,
  ProgressBar,
  Chip,
  useTheme,
  Divider,
} from 'react-native-paper';
import { Audio } from 'expo-av';
import { SpeakingContent, SpeakingPrompt } from '../../types';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface SpeakingLessonProps {
  content: SpeakingContent;
  onComplete: (score: number, recordings: Record<number, string>) => void;
  isCompleted?: boolean;
}

interface RecordingState {
  uri: string | null;
  duration: number;
  isPlaying: boolean;
  showSample: boolean;
  practiced: boolean;
}

export default function SpeakingLesson({
  content,
  onComplete,
  isCompleted = false,
}: SpeakingLessonProps) {
  const theme = useTheme();
  const recordingRef = useRef<Audio.Recording | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [recordingStates, setRecordingStates] = useState<Record<number, RecordingState>>({});
  const [currentPromptIndex, setCurrentPromptIndex] = useState(0);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  // Animation
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const recordingTimer = useRef<NodeJS.Timeout | null>(null);

  const { scenario, difficulty, prompts, rolePlaySettings } = content;
  const totalPrompts = prompts?.length || 0;
  const currentPrompt = prompts?.[currentPromptIndex];
  const allPracticed =
    Object.values(recordingStates).filter((r) => r.practiced).length >= totalPrompts;

  // Request microphone permission
  useEffect(() => {
    async function requestPermission() {
      try {
        const { status } = await Audio.requestPermissionsAsync();
        setPermissionGranted(status === 'granted');

        if (status === 'granted') {
          await Audio.setAudioModeAsync({
            allowsRecordingIOS: true,
            playsInSilentModeIOS: true,
          });
        }
      } catch (error) {
        console.error('Error requesting permission:', error);
        setAudioError('Failed to request microphone permission');
      }
    }

    requestPermission();
  }, []);

  // Pulse animation for recording indicator
  useEffect(() => {
    let animation: Animated.CompositeAnimation;

    if (isRecording) {
      animation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      );
      animation.start();
    } else {
      pulseAnim.setValue(1);
    }

    return () => {
      if (animation) {
        animation.stop();
      }
    };
  }, [isRecording, pulseAnim]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recordingRef.current) {
        recordingRef.current.stopAndUnloadAsync();
      }
      if (soundRef.current) {
        soundRef.current.unloadAsync();
      }
      if (recordingTimer.current) {
        clearInterval(recordingTimer.current);
      }
    };
  }, []);

  // Format duration
  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Start recording
  const startRecording = async () => {
    try {
      setAudioError(null);

      // Stop any playing audio
      if (soundRef.current) {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }

      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await recording.startAsync();

      recordingRef.current = recording;
      setIsRecording(true);
      setRecordingDuration(0);

      // Start timer
      recordingTimer.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } catch (error) {
      console.error('Failed to start recording:', error);
      setAudioError('Failed to start recording. Please try again.');
    }
  };

  // Stop recording
  const stopRecording = async () => {
    try {
      if (!recordingRef.current) {
        return;
      }

      setIsRecording(false);

      if (recordingTimer.current) {
        clearInterval(recordingTimer.current);
        recordingTimer.current = null;
      }

      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();

      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

      setRecordingStates((prev) => ({
        ...prev,
        [currentPromptIndex]: {
          uri,
          duration: recordingDuration,
          isPlaying: false,
          showSample: false,
          practiced: true,
        },
      }));

      recordingRef.current = null;
    } catch (error) {
      console.error('Failed to stop recording:', error);
      setAudioError('Failed to save recording. Please try again.');
    }
  };

  // Play recording
  const playRecording = async (promptIndex: number) => {
    const state = recordingStates[promptIndex];
    if (!state?.uri) {
      return;
    }

    try {
      // Stop any currently playing audio
      if (soundRef.current) {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri: state.uri },
        { shouldPlay: true },
        (status) => {
          if (status.isLoaded && status.didJustFinish) {
            setRecordingStates((prev) => ({
              ...prev,
              [promptIndex]: {
                ...prev[promptIndex],
                isPlaying: false,
              },
            }));
          }
        }
      );

      soundRef.current = sound;

      setRecordingStates((prev) => ({
        ...prev,
        [promptIndex]: {
          ...prev[promptIndex],
          isPlaying: true,
        },
      }));
    } catch (error) {
      console.error('Failed to play recording:', error);
      setAudioError('Failed to play recording');
    }
  };

  // Stop playback
  const stopPlayback = async (promptIndex: number) => {
    if (soundRef.current) {
      await soundRef.current.stopAsync();

      setRecordingStates((prev) => ({
        ...prev,
        [promptIndex]: {
          ...prev[promptIndex],
          isPlaying: false,
        },
      }));
    }
  };

  // Toggle sample answers
  const toggleSampleAnswers = (promptIndex: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

    setRecordingStates((prev) => ({
      ...prev,
      [promptIndex]: {
        ...prev[promptIndex],
        showSample: !prev[promptIndex]?.showSample,
        practiced: prev[promptIndex]?.practiced || false,
        uri: prev[promptIndex]?.uri || null,
        duration: prev[promptIndex]?.duration || 0,
        isPlaying: prev[promptIndex]?.isPlaying || false,
      },
    }));
  };

  // Delete recording
  const deleteRecording = (promptIndex: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

    setRecordingStates((prev) => ({
      ...prev,
      [promptIndex]: {
        ...prev[promptIndex],
        uri: null,
        duration: 0,
        isPlaying: false,
      },
    }));
  };

  // Navigate prompts
  const goToNextPrompt = () => {
    if (currentPromptIndex < totalPrompts - 1) {
      setCurrentPromptIndex((prev) => prev + 1);
    }
  };

  const goToPreviousPrompt = () => {
    if (currentPromptIndex > 0) {
      setCurrentPromptIndex((prev) => prev - 1);
    }
  };

  // Complete lesson
  const handleComplete = useCallback(() => {
    const recordings: Record<number, string> = {};

    Object.entries(recordingStates).forEach(([index, state]) => {
      if (state.uri) {
        recordings[parseInt(index)] = state.uri;
      }
    });

    // Calculate a basic score based on completion
    const practicedCount = Object.values(recordingStates).filter((r) => r.practiced).length;
    const score = Math.round((practicedCount / totalPrompts) * 100);

    onComplete(score, recordings);
  }, [recordingStates, totalPrompts, onComplete]);

  // Get difficulty color
  const getDifficultyColor = () => {
    switch (difficulty) {
      case 'beginner':
        return '#4CAF50';
      case 'intermediate':
        return '#FF9800';
      case 'advanced':
        return '#F44336';
      default:
        return '#6200ee';
    }
  };

  // Render prompt card
  const renderPromptCard = (prompt: SpeakingPrompt, index: number) => {
    const state = recordingStates[index];
    const isCurrentPrompt = index === currentPromptIndex;

    return (
      <Card key={index} style={[styles.promptCard, isCurrentPrompt && styles.activePromptCard]}>
        <Card.Content>
          {/* Prompt Header */}
          <View style={styles.promptHeader}>
            <Chip mode="outlined" style={styles.promptNumber}>
              Prompt {index + 1}
            </Chip>
            {state?.practiced && <IconButton icon="check-circle" iconColor="#4CAF50" size={20} />}
          </View>

          {/* Context */}
          {prompt.context && (
            <Surface style={styles.contextBox} elevation={0}>
              <IconButton icon="information-outline" size={18} />
              <Text style={styles.contextText}>{prompt.context}</Text>
            </Surface>
          )}

          {/* Main Prompt */}
          <Text style={styles.promptText}>{prompt.prompt}</Text>

          {/* Target Grammar & Vocabulary */}
          {(prompt.targetGrammar?.length || prompt.targetVocabulary?.length) && (
            <View style={styles.targetsContainer}>
              {prompt.targetGrammar && prompt.targetGrammar.length > 0 && (
                <View style={styles.targetSection}>
                  <Text style={styles.targetLabel}>Grammar Focus:</Text>
                  <View style={styles.chipsContainer}>
                    {prompt.targetGrammar.map((grammar, i) => (
                      <Chip key={i} mode="outlined" compact style={styles.targetChip}>
                        {grammar}
                      </Chip>
                    ))}
                  </View>
                </View>
              )}

              {prompt.targetVocabulary && prompt.targetVocabulary.length > 0 && (
                <View style={styles.targetSection}>
                  <Text style={styles.targetLabel}>Key Vocabulary:</Text>
                  <View style={styles.chipsContainer}>
                    {prompt.targetVocabulary.map((vocab, i) => (
                      <Chip key={i} mode="outlined" compact style={styles.vocabChip}>
                        {vocab}
                      </Chip>
                    ))}
                  </View>
                </View>
              )}
            </View>
          )}

          {/* Recording Section */}
          {isCurrentPrompt && (
            <View style={styles.recordingSection}>
              {/* Recording Controls */}
              <View style={styles.recordingControls}>
                {!state?.uri ? (
                  // Record button
                  <TouchableOpacity
                    onPress={isRecording ? stopRecording : startRecording}
                    disabled={!permissionGranted}
                    style={styles.recordButtonContainer}
                    accessibilityLabel={isRecording ? 'Stop recording' : 'Start recording'}
                  >
                    <Animated.View
                      style={[
                        styles.recordButton,
                        isRecording && styles.recordingActive,
                        { transform: [{ scale: pulseAnim }] },
                      ]}
                    >
                      <IconButton
                        icon={isRecording ? 'stop' : 'microphone'}
                        iconColor="#fff"
                        size={32}
                      />
                    </Animated.View>
                    <Text style={styles.recordButtonText}>
                      {isRecording ? 'Tap to Stop' : 'Tap to Record'}
                    </Text>
                    {isRecording && (
                      <Text style={styles.recordingTime}>{formatDuration(recordingDuration)}</Text>
                    )}
                  </TouchableOpacity>
                ) : (
                  // Playback controls
                  <View style={styles.playbackContainer}>
                    <Surface style={styles.playbackCard} elevation={1}>
                      <View style={styles.playbackInfo}>
                        <IconButton icon="waveform" size={24} />
                        <Text style={styles.playbackDuration}>
                          {formatDuration(state.duration)}
                        </Text>
                      </View>

                      <View style={styles.playbackButtons}>
                        <IconButton
                          icon={state.isPlaying ? 'pause' : 'play'}
                          size={28}
                          iconColor={theme.colors.primary}
                          onPress={() =>
                            state.isPlaying ? stopPlayback(index) : playRecording(index)
                          }
                          accessibilityLabel={state.isPlaying ? 'Pause' : 'Play recording'}
                        />
                        <IconButton
                          icon="delete"
                          size={24}
                          iconColor="#F44336"
                          onPress={() => deleteRecording(index)}
                          accessibilityLabel="Delete recording"
                        />
                      </View>
                    </Surface>

                    <Button
                      mode="outlined"
                      onPress={startRecording}
                      icon="microphone"
                      style={styles.reRecordButton}
                    >
                      Record Again
                    </Button>
                  </View>
                )}
              </View>

              {/* Permission Error */}
              {permissionGranted === false && (
                <Surface style={styles.errorBox} elevation={0}>
                  <IconButton icon="microphone-off" iconColor="#F44336" size={20} />
                  <Text style={styles.errorText}>
                    Microphone permission is required for speaking practice.
                  </Text>
                </Surface>
              )}

              {/* Audio Error */}
              {audioError && (
                <Surface style={styles.errorBox} elevation={0}>
                  <IconButton icon="alert-circle" iconColor="#F44336" size={20} />
                  <Text style={styles.errorText}>{audioError}</Text>
                </Surface>
              )}
            </View>
          )}

          {/* Sample Answers */}
          {prompt.sampleAnswers && prompt.sampleAnswers.length > 0 && (
            <View style={styles.sampleSection}>
              <TouchableOpacity
                onPress={() => toggleSampleAnswers(index)}
                style={styles.sampleToggle}
                accessibilityLabel={
                  state?.showSample ? 'Hide sample answers' : 'Show sample answers'
                }
              >
                <IconButton icon="lightbulb-outline" size={20} />
                <Text style={styles.sampleToggleText}>
                  {state?.showSample ? 'Hide' : 'Show'} Sample Answers
                </Text>
                <IconButton icon={state?.showSample ? 'chevron-up' : 'chevron-down'} size={20} />
              </TouchableOpacity>

              {state?.showSample && (
                <View style={styles.sampleAnswers}>
                  {prompt.sampleAnswers.map((sample, i) => (
                    <Surface key={i} style={styles.sampleCard} elevation={0}>
                      <IconButton icon="format-quote-open" size={16} iconColor="#6200ee" />
                      <Text style={styles.sampleText}>{sample}</Text>
                    </Surface>
                  ))}
                </View>
              )}
            </View>
          )}
        </Card.Content>
      </Card>
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Scenario Header */}
      <Card style={styles.scenarioCard}>
        <Card.Content>
          <View style={styles.scenarioHeader}>
            <IconButton icon="chat-processing" size={28} iconColor={theme.colors.primary} />
            <View style={styles.scenarioInfo}>
              <Text style={styles.scenarioTitle}>Speaking Practice</Text>
              <View style={styles.scenarioMeta}>
                <Chip
                  mode="flat"
                  style={[styles.difficultyChip, { backgroundColor: getDifficultyColor() + '20' }]}
                  textStyle={{ color: getDifficultyColor() }}
                >
                  {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
                </Chip>
                <Text style={styles.promptCount}>
                  {totalPrompts} {totalPrompts === 1 ? 'prompt' : 'prompts'}
                </Text>
              </View>
            </View>
          </View>

          <Divider style={styles.divider} />

          <Text style={styles.scenarioText}>{scenario}</Text>

          {/* Role Play Settings */}
          {rolePlaySettings && (
            <Surface style={styles.rolePlayBox} elevation={0}>
              <Text style={styles.rolePlayTitle}>Role Play Settings</Text>
              {rolePlaySettings.aiPersona && (
                <Text style={styles.rolePlayText}>AI Role: {rolePlaySettings.aiPersona}</Text>
              )}
              {rolePlaySettings.turns && (
                <Text style={styles.rolePlayText}>
                  Conversation Turns: {rolePlaySettings.turns}
                </Text>
              )}
            </Surface>
          )}
        </Card.Content>
      </Card>

      {/* Progress */}
      <View style={styles.progressSection}>
        <View style={styles.progressHeader}>
          <Text style={styles.progressText}>
            Prompt {currentPromptIndex + 1} of {totalPrompts}
          </Text>
          <Text style={styles.practiceCount}>
            {Object.values(recordingStates).filter((r) => r.practiced).length} practiced
          </Text>
        </View>
        <ProgressBar
          progress={allPracticed ? 1 : (currentPromptIndex + 1) / totalPrompts}
          color={theme.colors.primary}
          style={styles.progressBar}
        />
      </View>

      {/* Current Prompt */}
      {currentPrompt && renderPromptCard(currentPrompt, currentPromptIndex)}

      {/* Navigation */}
      <View style={styles.navigationButtons}>
        <Button
          mode="outlined"
          onPress={goToPreviousPrompt}
          disabled={currentPromptIndex === 0}
          icon="chevron-left"
          style={styles.navButton}
        >
          Previous
        </Button>

        {currentPromptIndex < totalPrompts - 1 ? (
          <Button
            mode="contained"
            onPress={goToNextPrompt}
            icon="chevron-right"
            contentStyle={styles.navButtonContent}
            style={styles.navButton}
          >
            Next
          </Button>
        ) : (
          <Button
            mode="contained"
            onPress={handleComplete}
            disabled={!allPracticed}
            icon={isCompleted ? 'check' : 'flag-checkered'}
            style={styles.navButton}
          >
            {isCompleted ? 'Completed' : allPracticed ? 'Complete' : 'Practice All'}
          </Button>
        )}
      </View>

      {/* Prompt Overview */}
      {totalPrompts > 1 && (
        <View style={styles.overviewSection}>
          <Text style={styles.overviewTitle}>All Prompts</Text>
          <View style={styles.promptList}>
            {prompts?.map((prompt, index) => {
              const state = recordingStates[index];
              const isCurrent = index === currentPromptIndex;

              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.promptListItem,
                    isCurrent && styles.activePromptItem,
                    state?.practiced && styles.practicedPromptItem,
                  ]}
                  onPress={() => setCurrentPromptIndex(index)}
                  accessibilityLabel={`Go to prompt ${index + 1}${state?.practiced ? ', practiced' : ''}`}
                >
                  <Text style={[styles.promptListNumber, isCurrent && styles.activePromptText]}>
                    {index + 1}
                  </Text>
                  {state?.practiced && (
                    <IconButton
                      icon="check"
                      size={14}
                      iconColor="#4CAF50"
                      style={styles.checkIcon}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  activePromptCard: {
    borderColor: '#6200ee',
    borderWidth: 2,
  },
  activePromptItem: {
    backgroundColor: '#6200ee',
  },
  activePromptText: {
    color: '#fff',
  },
  checkIcon: {
    margin: 0,
    position: 'absolute',
    right: -4,
    top: -4,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  container: {
    backgroundColor: '#f5f5f5',
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 32,
  },
  contextBox: {
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    flexDirection: 'row',
    marginBottom: 12,
    padding: 8,
  },
  contextText: {
    color: '#1565C0',
    flex: 1,
    fontSize: 14,
  },
  difficultyChip: {
    height: 28,
  },
  divider: {
    marginVertical: 12,
  },
  errorBox: {
    alignItems: 'center',
    backgroundColor: '#FFEBEE',
    borderRadius: 8,
    flexDirection: 'row',
    marginTop: 12,
    padding: 12,
  },
  errorText: {
    color: '#F44336',
    flex: 1,
    fontSize: 14,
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
  overviewSection: {
    marginTop: 24,
  },
  overviewTitle: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  playbackButtons: {
    flexDirection: 'row',
  },
  playbackCard: {
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
  },
  playbackContainer: {
    width: '100%',
  },
  playbackDuration: {
    color: '#666',
    fontSize: 14,
  },
  playbackInfo: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  practicedPromptItem: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
  },
  practiceCount: {
    color: '#4CAF50',
    fontSize: 12,
    fontWeight: '600',
  },
  progressBar: {
    borderRadius: 4,
    height: 6,
    marginTop: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressSection: {
    marginBottom: 16,
  },
  progressText: {
    color: '#666',
    fontSize: 14,
  },
  promptCard: {
    backgroundColor: '#fff',
    marginBottom: 8,
  },
  promptCount: {
    color: '#666',
    fontSize: 12,
    marginLeft: 8,
  },
  promptHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  promptList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  promptListItem: {
    alignItems: 'center',
    backgroundColor: '#e0e0e0',
    borderColor: '#ccc',
    borderRadius: 20,
    borderWidth: 1,
    height: 40,
    justifyContent: 'center',
    marginBottom: 8,
    marginRight: 8,
    width: 40,
  },
  promptListNumber: {
    fontSize: 14,
    fontWeight: '600',
  },
  promptNumber: {
    alignSelf: 'flex-start',
  },
  promptText: {
    fontSize: 18,
    fontWeight: '500',
    lineHeight: 28,
    marginBottom: 16,
  },
  reRecordButton: {
    marginTop: 12,
  },
  recordButton: {
    alignItems: 'center',
    backgroundColor: '#6200ee',
    borderRadius: 40,
    height: 80,
    justifyContent: 'center',
    width: 80,
  },
  recordButtonContainer: {
    alignItems: 'center',
  },
  recordButtonText: {
    color: '#666',
    fontSize: 14,
    marginTop: 8,
  },
  recordingActive: {
    backgroundColor: '#F44336',
  },
  recordingControls: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  recordingSection: {
    borderColor: '#e0e0e0',
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 16,
    padding: 16,
  },
  recordingTime: {
    color: '#F44336',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 4,
  },
  rolePlayBox: {
    backgroundColor: '#FFF3E0',
    borderRadius: 8,
    marginTop: 12,
    padding: 12,
  },
  rolePlayText: {
    color: '#E65100',
    fontSize: 14,
    marginTop: 4,
  },
  rolePlayTitle: {
    color: '#E65100',
    fontSize: 14,
    fontWeight: '600',
  },
  sampleAnswers: {
    marginTop: 8,
  },
  sampleCard: {
    alignItems: 'flex-start',
    backgroundColor: '#F3E5F5',
    borderRadius: 8,
    flexDirection: 'row',
    marginBottom: 8,
    padding: 12,
  },
  sampleSection: {
    marginTop: 16,
  },
  sampleText: {
    color: '#6A1B9A',
    flex: 1,
    fontSize: 14,
    fontStyle: 'italic',
    lineHeight: 22,
  },
  sampleToggle: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  sampleToggleText: {
    color: '#666',
    flex: 1,
    fontSize: 14,
  },
  scenarioCard: {
    backgroundColor: '#fff',
    marginBottom: 16,
  },
  scenarioHeader: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  scenarioInfo: {
    flex: 1,
  },
  scenarioMeta: {
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: 4,
  },
  scenarioText: {
    color: '#333',
    fontSize: 16,
    lineHeight: 24,
  },
  scenarioTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  targetChip: {
    marginBottom: 4,
    marginRight: 4,
  },
  targetLabel: {
    color: '#666',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  targetSection: {
    marginTop: 8,
  },
  targetsContainer: {
    marginTop: 8,
  },
  vocabChip: {
    backgroundColor: '#E8F5E9',
    marginBottom: 4,
    marginRight: 4,
  },
});
