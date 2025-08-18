import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import { useTheme } from "../context/ThemeContext";

interface VoiceInputButtonProps {
  onVoiceResult: (result: string) => void;
  placeholder?: string;
  disabled?: boolean;
  size?: "small" | "medium" | "large";
}

export default function VoiceInputButton({
  onVoiceResult,
  placeholder = "Tap to speak",
  disabled = false,
  size = "medium",
}: VoiceInputButtonProps) {
  const { colors, isDark } = useTheme();
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // Check if speech recognition is available
  const [isAvailable, setIsAvailable] = useState(false);

  useEffect(() => {
    checkSpeechAvailability();
  }, []);

  const checkSpeechAvailability = async () => {
    try {
      // Check if speech is available on this device
      const available = await Speech.isAvailableAsync();
      setIsAvailable(available);
    } catch (error) {
      console.log("Speech not available:", error);
      setIsAvailable(false);
    }
  };

  const handleVoiceInput = async () => {
    if (disabled || !isAvailable) {
      Alert.alert("Voice Input Unavailable", "Voice input is not available on this device or has been disabled.", [
        { text: "OK" },
      ]);
      return;
    }

    try {
      setIsListening(true);
      setIsProcessing(true);

      // Simulate voice recognition (in a real app, you'd use a speech-to-text service)
      // For now, we'll use a mock implementation that shows the concept

      // Show listening indicator
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Mock voice recognition result
      const mockResults = [
        "Groceries fifty dollars",
        "Lunch twenty five dollars",
        "Coffee five dollars",
        "Gas thirty dollars",
        "Movie tickets forty dollars",
      ];

      const randomResult = mockResults[Math.floor(Math.random() * mockResults.length)];

      // Process the voice input
      const processedResult = processVoiceInput(randomResult);

      setIsProcessing(false);
      setIsListening(false);

      // Show result to user for confirmation
      Alert.alert("Voice Input Result", `I heard: "${processedResult}"\n\nIs this correct?`, [
        {
          text: "No, try again",
          style: "cancel",
          onPress: () => handleVoiceInput(),
        },
        {
          text: "Yes, use this",
          onPress: () => onVoiceResult(processedResult),
        },
      ]);
    } catch (error) {
      console.error("Voice input error:", error);
      setIsListening(false);
      setIsProcessing(false);
      Alert.alert("Error", "Failed to process voice input. Please try again.");
    }
  };

  const processVoiceInput = (voiceText: string): string => {
    // Simple voice processing logic
    // In a real app, you'd use AI/NLP to extract structured data

    // Remove common words and clean up
    let processed = voiceText
      .toLowerCase()
      .replace(/dollars?/g, "")
      .replace(/dollars?/g, "")
      .replace(/and/g, "")
      .replace(/the/g, "")
      .trim();

    // Extract amount and description
    const amountMatch = processed.match(/(\d+(?:\.\d{2})?)/);
    const amount = amountMatch ? amountMatch[1] : "";

    // Remove amount from description
    const description = processed.replace(/\d+(?:\.\d{2})?/g, "").trim();

    // Format result
    if (amount && description) {
      return `${description} $${amount}`;
    } else if (amount) {
      return `$${amount}`;
    } else {
      return processed;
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
    return null; // Don't show button if speech is not available
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[
          styles.voiceButton,
          {
            width,
            height,
            backgroundColor: isListening ? colors.error : colors.primary,
            borderColor: colors.border,
          },
          disabled && styles.disabled,
        ]}
        onPress={handleVoiceInput}
        disabled={disabled || isProcessing}
        activeOpacity={0.8}
      >
        {isProcessing ? (
          <ActivityIndicator size={iconSize} color="white" />
        ) : (
          <Ionicons name={isListening ? "mic" : "mic-outline"} size={iconSize} color="white" />
        )}
      </TouchableOpacity>

      {isListening && (
        <View style={styles.listeningIndicator}>
          <Text style={[styles.listeningText, { color: colors.textSecondary }]}>Listening...</Text>
        </View>
      )}

      {placeholder && !isListening && (
        <Text style={[styles.placeholder, { color: colors.textSecondary }]}>{placeholder}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
  voiceButton: {
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  disabled: {
    opacity: 0.5,
  },
  listeningIndicator: {
    marginTop: 8,
    alignItems: "center",
  },
  listeningText: {
    fontSize: 12,
    fontWeight: "500",
  },
  placeholder: {
    fontSize: 12,
    marginTop: 4,
    textAlign: "center",
  },
});
