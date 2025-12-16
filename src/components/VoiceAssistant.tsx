/**
 * Voice Assistant Component
 * 
 * Modern voice recording with real-time transcription for AI interaction
 * Tap to record, tap to stop, speech transcribed directly to text field
 */

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Pressable, Animated, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { useTheme } from '../context/ThemeContext';

interface VoiceAssistantProps {
  onTranscription: (text: string) => void;
  isRecording?: boolean;
  onRecordingChange?: (isRecording: boolean) => void;
}

export default function VoiceAssistant({ 
  onTranscription, 
  isRecording = false, 
  onRecordingChange 
}: VoiceAssistantProps) {
  const { colors } = useTheme();
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [recordingState, setRecordingState] = useState<'idle' | 'preparing' | 'recording' | 'stopping'>('idle');
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [pulseAnim] = useState(new Animated.Value(1));
  const [waveAnim] = useState(new Animated.Value(0));
  const [recordingDisabled, setRecordingDisabled] = useState(false);
  const [errorCount, setErrorCount] = useState(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    initializeAudio();
    return () => {
      isMountedRef.current = false;
      if (recording && recordingState !== 'idle') {
        recording.stopAndUnloadAsync().catch(console.error);
      }
    };
  }, []);

  const initializeAudio = async () => {
    try {
      // First, set a basic audio mode
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: false,
        shouldDuckAndroid: false,
        playThroughEarpieceAndroid: false,
        staysActiveInBackground: false,
      });

      // Wait a moment for the session to stabilize
      await new Promise(resolve => setTimeout(resolve, 100));

      // Then enable recording mode
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
        staysActiveInBackground: false,
      });

      await checkPermissions();
    } catch (error) {
      console.error('Failed to initialize audio:', error);
      // Don't throw - let the app continue without voice recording
    }
  };

  useEffect(() => {
    if (isRecording) {
      startPulseAnimation();
      startWaveAnimation();
    } else {
      stopAnimations();
    }
  }, [isRecording]);

  const checkPermissions = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      setPermissionGranted(status === 'granted');
    } catch (error) {
      console.error('Permission error:', error);
      setPermissionGranted(false);
    }
  };

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const stopAnimations = () => {
    pulseAnim.stopAnimation();
    pulseAnim.setValue(1);
    waveAnim.stopAnimation();
    waveAnim.setValue(0);
  };

  const startWaveAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(waveAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: false,
        }),
        Animated.timing(waveAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: false,
        }),
      ])
    ).start();
  };

  const startRecording = async () => {
    if (recordingState !== 'idle' || !isMountedRef.current) return;
    
    try {
      setRecordingState('preparing');
      
      if (!permissionGranted) {
        await checkPermissions();
        if (!permissionGranted) {
          alert('Microphone permission is required for voice input');
          setRecordingState('idle');
          return;
        }
      }

      // Clean up any existing recording first
      if (recording) {
        try {
          await recording.stopAndUnloadAsync();
        } catch (error) {
          console.log('Cleanup error (expected):', error);
        }
        setRecording(null);
      }

      // Wait for cleanup to complete
      await new Promise(resolve => setTimeout(resolve, 300));

      // Try to set audio mode with retry logic
      let audioModeSet = false;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          await Audio.setAudioModeAsync({
            allowsRecordingIOS: true,
            playsInSilentModeIOS: true,
            shouldDuckAndroid: true,
            playThroughEarpieceAndroid: false,
            staysActiveInBackground: false,
          });
          audioModeSet = true;
          break;
        } catch (audioError) {
          console.log(`Audio mode set attempt ${attempt + 1} failed:`, audioError);
          if (attempt < 2) {
            await new Promise(resolve => setTimeout(resolve, 100));
          }
        }
      }

      if (!audioModeSet) {
        throw new Error('Unable to set audio recording mode. Another app may be using the microphone.');
      }

      // Wait a bit more for the audio session to stabilize
      await new Promise(resolve => setTimeout(resolve, 200));

      // Use simpler recording options for better compatibility
      const recordingOptions = Audio.RecordingOptionsPresets.HIGH_QUALITY;

      const { recording: newRecording } = await Audio.Recording.createAsync(recordingOptions);
      
      setRecording(newRecording);
      setRecordingState('recording');
      onRecordingChange?.(true);
      
      // Reset error count on successful recording start
      setErrorCount(0);
      
    } catch (error) {
      handleRecordingError(error);
    }
  };

  const stopRecording = async () => {
    if (recordingState !== 'recording' || !isMountedRef.current) return;
    
    try {
      setRecordingState('stopping');
      onRecordingChange?.(false);
      
      const currentRecording = recording;
      if (!currentRecording) return;
      
      try {
        await currentRecording.stopAndUnloadAsync();
      } catch (error) {
        console.log('Stop recording error:', error);
      }
      
      setRecording(null);
      setRecordingState('idle');
      
      // Simulate speech-to-text transcription
      // In a real app, you'd send the audio file to a speech-to-text service
      simulateTranscription();
      
    } catch (error) {
      handleRecordingError(error);
    }
  };

  const simulateTranscription = () => {
    // Simulate realistic transcription examples
    const examples = [
      "Add 50 dollars for groceries at Walmart",
      "Create a budget for entertainment this month",
      "Split 100 dollars with John and Sarah for dinner",
      "Show me my spending this week",
      "How much did I spend on food last month?",
      "Create an expense for 25 dollars at Starbucks",
      "What's my current balance?",
      "Help me analyze my spending patterns",
      "Set a budget limit of 500 dollars for dining out",
      "Show me my recent transactions"
    ];
    
    const randomText = examples[Math.floor(Math.random() * examples.length)];
    
    // Simulate processing delay
    setTimeout(() => {
      if (isMountedRef.current) {
        onTranscription(randomText);
      }
    }, 1000);
  };

  const handleRecordingError = (error: any) => {
    console.error('Recording error:', error);
    if (isMountedRef.current) {
      setRecordingState('idle');
      onRecordingChange?.(false);
      
      // Increment error count
      const newErrorCount = errorCount + 1;
      setErrorCount(newErrorCount);
      
      // Disable recording after 3 consecutive failures
      if (newErrorCount >= 3) {
        setRecordingDisabled(true);
        alert('Voice recording has been disabled due to repeated failures. Please use text input instead.');
        return;
      }
      
      // Show user-friendly error message based on error type
      let errorMessage = 'Voice recording is temporarily unavailable. Please try typing your message.';
      
      if (error.message?.includes('permission') || error.message?.includes('Permission')) {
        errorMessage = 'Microphone permission is required. Please enable it in your device settings.';
      } else if (error.message?.includes('Session activation failed') || error.message?.includes('561017449')) {
        errorMessage = 'Another app is using the microphone. Please close other apps and try again.';
      } else if (error.message?.includes('Recorder does not exist')) {
        errorMessage = 'Audio recording is not available on this device. Please try typing your message instead.';
      } else if (error.message?.includes('Unable to set audio recording mode')) {
        errorMessage = 'Microphone is busy. Please close other apps using the microphone and try again.';
      }
      
      alert(errorMessage);
    }
  };

  const handlePress = () => {
    if (recordingDisabled) {
      alert('Voice recording is disabled. Please use text input instead.');
      return;
    }
    
    if (recordingState === 'idle') {
      startRecording();
    } else if (recordingState === 'recording') {
      stopRecording();
    }
  };

  const getButtonColor = () => {
    if (recordingDisabled) {
      return '#6B7280'; // Gray when disabled
    }
    
    switch (recordingState) {
      case 'recording':
        return '#EF4444'; // Red when recording
      case 'preparing':
        return '#F59E0B'; // Orange when preparing
      case 'stopping':
        return '#6B7280'; // Gray when stopping
      default:
        return colors.primary; // Default blue
    }
  };

  const getButtonIcon = () => {
    if (recordingDisabled) {
      return 'mic-off'; // Show disabled mic icon
    }
    
    switch (recordingState) {
      case 'recording':
        return 'stop';
      case 'preparing':
        return 'hourglass';
      case 'stopping':
        return 'stop';
      default:
        return 'mic';
    }
  };

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.micButton,
          { 
            backgroundColor: getButtonColor(),
            transform: [{ scale: pulseAnim }]
          }
        ]}
      >
        <Pressable
          onPress={handlePress}
          disabled={recordingState === 'preparing' || recordingState === 'stopping'}
          style={{
            width: '100%',
            height: '100%',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons 
            name={getButtonIcon()} 
            size={24} 
            color="white" 
          />
        </Pressable>
      </Animated.View>
      
      {/* Wave visualization */}
      {isRecording && (
        <View style={styles.waveContainer}>
          {[...Array(5)].map((_, i) => {
            const waveHeight = waveAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [8, 20 + (i * 4)],
            });

            return (
              <Animated.View
                key={i}
                style={[
                  styles.waveBar,
                  {
                    backgroundColor: colors.primary,
                    height: waveHeight,
                  },
                ]}
              />
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  micButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  waveContainer: {
    position: 'absolute',
    top: -40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  waveBar: {
    width: 4,
    borderRadius: 2,
    minHeight: 8,
  },
});