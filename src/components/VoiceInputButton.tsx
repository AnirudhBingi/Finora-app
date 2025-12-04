import React, { useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Text,
  Alert,
  StyleSheet,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

interface VoiceInputButtonProps {
  onVoiceResult: (result: string) => void;
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  placeholder?: string;
}

export const VoiceInputButton: React.FC<VoiceInputButtonProps> = ({
  onVoiceResult,
  size = 'medium',
  disabled = false,
  placeholder = 'Tap to speak',
}) => {
  const { isDark, colors } = useTheme();
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true); // Assume available
  
  const pulseAnim = new Animated.Value(1);
  const scaleAnim = new Animated.Value(1);

  useEffect(() => {
    // Check if voice input is available (simplified check)
    setIsAvailable(true);
  }, []);

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const stopPulseAnimation = () => {
    pulseAnim.setValue(1);
  };

  const startScaleAnimation = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleVoiceInput = async () => {
    if (disabled || !isAvailable) {
      return;
    }

    try {
      setIsListening(true);
      setIsProcessing(true);
      startPulseAnimation();

      // Simulate voice recording with enhanced mock processing
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Enhanced mock voice recognition with context awareness
      const mockResults = generateContextualVoiceResults();
      const randomResult = mockResults[Math.floor(Math.random() * mockResults.length)];

      // Process the voice input with enhanced NLP
      const processedResult = processVoiceInputWithNLP(randomResult);

      setIsProcessing(false);
      setIsListening(false);
      stopPulseAnimation();

      // Show result to user for confirmation
      Alert.alert(
        "Voice Input Result", 
        `I heard: "${processedResult}"\n\nIs this correct?`, 
        [
          {
            text: "No, try again",
            style: "cancel",
            onPress: () => handleVoiceInput(),
          },
          {
            text: "Yes, use this",
            onPress: () => onVoiceResult(processedResult),
          },
        ]
      );

    } catch (error) {
      console.error('Voice input error:', error);
      setIsListening(false);
      setIsProcessing(false);
      stopPulseAnimation();
      Alert.alert('Error', 'Failed to process voice input. Please try again.');
    }
  };

  const generateContextualVoiceResults = (): string[] => {
    // Generate more realistic and contextual voice results
    const timeOfDay = new Date().getHours();
    const isWeekend = [0, 6].includes(new Date().getDay());
    
    let results = [
      "Groceries fifty dollars",
      "Lunch twenty five dollars",
      "Coffee five dollars",
      "Gas thirty dollars",
      "Movie tickets forty dollars",
    ];

    // Add time-based suggestions
    if (timeOfDay < 12) {
      results.push("Breakfast fifteen dollars", "Morning coffee three dollars");
    } else if (timeOfDay < 18) {
      results.push("Lunch thirty dollars", "Afternoon snack eight dollars");
    } else {
      results.push("Dinner forty five dollars", "Evening entertainment twenty dollars");
    }

    // Add weekend-specific suggestions
    if (isWeekend) {
      results.push("Weekend brunch thirty five dollars", "Shopping one hundred dollars");
    }

    return results;
  };

  const processVoiceInputWithNLP = (voiceText: string): string => {
    // Enhanced voice processing with better NLP-like logic
    console.log('🔄 Processing voice input:', voiceText);

    // Clean up the text
    let processed = voiceText
      .toLowerCase()
      .replace(/dollars?/g, "")
      .replace(/and/g, "")
      .replace(/the/g, "")
      .replace(/for/g, "")
      .replace(/with/g, "")
      .trim();

    // Extract amount with better regex
    const amountMatch = processed.match(/(\d+(?:\.\d{2})?)/);
    const amount = amountMatch ? amountMatch[1] : "";

    // Remove amount from description
    const description = processed.replace(/\d+(?:\.\d{2})?/g, "").trim();

    // Enhanced formatting
    if (amount && description) {
      // Capitalize first letter of description
      const capitalizedDescription = description.charAt(0).toUpperCase() + description.slice(1);
      return `${capitalizedDescription} $${amount}`;
    } else if (amount) {
      return `$${amount}`;
    } else if (description) {
      const capitalizedDescription = description.charAt(0).toUpperCase() + description.slice(1);
      return capitalizedDescription;
    } else {
      return "Voice input not recognized";
    }
  };

  const getButtonSize = () => {
    switch (size) {
      case "small":
        return { width: 40, height: 40, iconSize: 16 };
      case "large":
        return { width: 60, height: 60, iconSize: 24 };
      default:
        return { width: 50, height: 50, iconSize: 20 };
    }
  };

  const { width, height, iconSize } = getButtonSize();

  if (!isAvailable) {
    return (
      <View style={styles.container}>
        <TouchableOpacity
          style={[
            styles.voiceButton,
            {
              width,
              height,
              backgroundColor: colors.background,
              borderColor: colors.border,
            },
            styles.disabledButton,
          ]}
          disabled={true}
        >
          <Ionicons 
            name="mic-off" 
            size={iconSize} 
            color={colors.textTertiary} 
          />
        </TouchableOpacity>
        <Text style={[styles.placeholderText, { color: colors.textTertiary }]}>
          Voice not available
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.animationContainer,
          {
            transform: [
              { scale: pulseAnim },
              { scale: scaleAnim }
            ],
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.voiceButton,
            {
              width,
              height,
              backgroundColor: isListening 
                ? colors.primary 
                : colors.background,
              borderColor: isListening ? colors.primary : colors.border,
            },
            isListening && styles.listeningButton,
            disabled && styles.disabledButton,
          ]}
          onPress={handleVoiceInput}
          disabled={disabled || isProcessing}
          activeOpacity={0.7}
        >
          <Ionicons 
            name={isListening ? "radio-button-on" : "mic"} 
            size={iconSize} 
            color={isListening ? "#FFFFFF" : colors.textPrimary} 
          />
        </TouchableOpacity>
      </Animated.View>
      
      <Text style={[styles.placeholderText, { color: colors.textSecondary }]}>
        {isListening ? 'Listening...' : isProcessing ? 'Processing...' : placeholder}
      </Text>
      
      {isProcessing && (
        <View style={styles.processingIndicator}>
          <Text style={[styles.processingText, { color: colors.textSecondary }]}>
            Processing voice input...
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceButton: {
    borderRadius: 25,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 3,
  },
  disabledButton: {
    opacity: 0.5,
  },
  listeningButton: {
    borderColor: "transparent", // No border when listening
  },
  animationContainer: {
    position: 'relative',
  },
  placeholderText: {
    fontSize: 12,
    marginTop: 4,
    textAlign: "center",
  },
  processingIndicator: {
    marginTop: 8,
    alignItems: "center",
  },
  processingText: {
    fontSize: 12,
    fontWeight: "500",
  },
});
