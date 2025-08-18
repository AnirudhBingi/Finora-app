import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, Pressable, Dimensions, StyleSheet, StatusBar, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  FadeInUp,
  FadeInDown,
  SlideInRight,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { BlurView } from "expo-blur";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";
import { useUserGuideStore, getUserGuideCategories, getStepById } from "../state/useUserGuideStore";
import { useAuthStore } from "../state/useAuthStore";
import GlassCard from "../components/GlassCard";
import TopBar from "../components/TopBar";

const { width, height } = Dimensions.get("window");

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function UserGuideScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { currentUser } = useAuthStore();
  const {
    completedSteps,
    unlockedCategories,
    showHelpTooltips,
    isFirstTimeUser,
    completeStep,
    setCurrentStep,
    toggleHelpTooltips,
    markFirstTimeUser,
    resetProgress,
    getStepProgress,
    getNextStep,
    isStepAvailable,
  } = useUserGuideStore();

  const [selectedCategory, setSelectedCategory] = useState<string>("getting-started");
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const categories = getUserGuideCategories();

  // Auto-complete steps based on user actions
  useEffect(() => {
    // Auto-complete welcome step if user has completed onboarding
    if (currentUser && !completedSteps.includes("welcome")) {
      completeStep("welcome");
    }

    // Auto-complete create-account step if user is authenticated
    if (currentUser && !completedSteps.includes("create-account")) {
      completeStep("create-account");
    }
  }, [currentUser, completedSteps]);

  const handleStepPress = (stepId: string) => {
    if (!isStepAvailable(stepId)) {
      const step = getStepById(stepId);
      if (step?.requiredSteps) {
        const missingSteps = step.requiredSteps.filter((requiredStep) => !completedSteps.includes(requiredStep));
        Alert.alert(
          "Step Locked",
          `Complete these steps first: ${missingSteps.map((s) => getStepById(s)?.title).join(", ")}`,
        );
      }
      return;
    }

    setCurrentStep(stepId);
    const step = getStepById(stepId);

    if (step?.screen) {
      // Navigate to the appropriate screen
      switch (step.screen) {
        case "AddFriend":
          navigation.navigate("AddFriend");
          break;
        case "SplitBill":
          navigation.navigate("SplitBill", { editExpense: undefined });
          break;
        case "CreateGroup":
          navigation.navigate("CreateGroup");
          break;
        case "PersonalFinance":
          navigation.navigate("PersonalFinance", { initialType: "expense", selectedMode: "local" });
          break;
        case "ReceiptScan":
          navigation.navigate("ReceiptScan");
          break;
        case "AIChat":
          navigation.navigate("AIChat");
          break;
        case "Analytics":
          navigation.navigate("Analytics");
          break;
        default:
          break;
      }
    }
  };

  const handleCompleteStep = (stepId: string) => {
    completeStep(stepId);
    Alert.alert("Step Completed! 🎉", "Great job! You're making progress.");
  };

  const handleResetProgress = () => {
    Alert.alert("Reset Progress", "This will reset all your progress and unlock all features. Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        style: "destructive",
        onPress: () => {
          resetProgress();
          setShowResetConfirm(false);
          Alert.alert("Progress Reset", "All progress has been reset. Start fresh!");
        },
      },
    ]);
  };

  const renderCategoryCard = (category: any) => {
    const progress = getStepProgress(category.id);
    const isUnlocked = unlockedCategories.includes(category.id);
    const nextStep = getNextStep(category.id);

    return (
      <Animated.View
        key={category.id}
        entering={FadeInUp.delay(100)}
        style={[styles.categoryCard, { opacity: isUnlocked ? 1 : 0.6 }]}
      >
        <Pressable
          onPress={() => setSelectedCategory(category.id)}
          style={[styles.categoryContent, selectedCategory === category.id && styles.selectedCategory]}
        >
          <View style={styles.categoryHeader}>
            <Text style={styles.categoryIcon}>{category.icon}</Text>
            <View style={styles.categoryInfo}>
              <Text style={styles.categoryTitle}>{category.title}</Text>
              <Text style={styles.categoryDescription}>{category.description}</Text>
            </View>
            <View style={styles.categoryStatus}>
              {isUnlocked ? (
                <Ionicons name="checkmark-circle" size={24} color="#10B981" />
              ) : (
                <Ionicons name="lock-closed" size={24} color="#6B7280" />
              )}
            </View>
          </View>

          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.progressText}>{Math.round(progress)}%</Text>
          </View>

          {nextStep && (
            <View style={styles.nextStepContainer}>
              <Text style={styles.nextStepLabel}>Next: {nextStep.title}</Text>
              <Pressable onPress={() => handleStepPress(nextStep.id)} style={styles.nextStepButton}>
                <Text style={styles.nextStepButtonText}>Continue</Text>
              </Pressable>
            </View>
          )}
        </Pressable>
      </Animated.View>
    );
  };

  const renderStepItem = (step: any) => {
    const isCompleted = completedSteps.includes(step.id);
    const isAvailable = isStepAvailable(step.id);
    const isCurrent = currentUser?.id === step.id;

    return (
      <Animated.View
        key={step.id}
        entering={SlideInRight.delay(100)}
        style={[styles.stepItem, isCompleted && styles.completedStep, !isAvailable && styles.lockedStep]}
      >
        <Pressable onPress={() => handleStepPress(step.id)} disabled={!isAvailable} style={styles.stepContent}>
          <View style={styles.stepIcon}>
            {isCompleted ? (
              <Ionicons name="checkmark-circle" size={24} color="#10B981" />
            ) : isAvailable ? (
              <Ionicons name="ellipse-outline" size={24} color="#3B82F6" />
            ) : (
              <Ionicons name="lock-closed" size={24} color="#6B7280" />
            )}
          </View>

          <View style={styles.stepInfo}>
            <Text
              style={[
                styles.stepTitle,
                isCompleted && styles.completedStepTitle,
                !isAvailable && styles.lockedStepTitle,
              ]}
            >
              {step.title}
            </Text>
            <Text style={[styles.stepDescription, isCompleted && styles.completedStepDescription]}>
              {step.description}
            </Text>
            {step.helpText && <Text style={styles.stepHelpText}>{step.helpText}</Text>}
          </View>

          {isAvailable && !isCompleted && (
            <Pressable onPress={() => handleCompleteStep(step.id)} style={styles.completeButton}>
              <Text style={styles.completeButtonText}>Complete</Text>
            </Pressable>
          )}
        </Pressable>
      </Animated.View>
    );
  };

  const selectedCategoryData = categories.find((c) => c.id === selectedCategory);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <TopBar
        variant="screen"
        title="User Guide"
        subtitle="Master BillChop step by step"
        showBackButton
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Welcome Section */}
        {isFirstTimeUser && (
          <Animated.View entering={FadeInDown.delay(200)} style={styles.welcomeSection}>
            <LinearGradient colors={["#667eea", "#764ba2"]} style={styles.welcomeGradient}>
              <Text style={styles.welcomeTitle}>Welcome to BillChop! 🎉</Text>
              <Text style={styles.welcomeSubtitle}>Let's get you started with the ultimate expense splitting app</Text>
              <Pressable onPress={() => markFirstTimeUser()} style={styles.getStartedButton}>
                <Text style={styles.getStartedButtonText}>Get Started</Text>
              </Pressable>
            </LinearGradient>
          </Animated.View>
        )}

        {/* Categories */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Learning Paths</Text>
          <Text style={styles.sectionSubtitle}>Complete steps to unlock new features and master BillChop</Text>

          {categories.map(renderCategoryCard)}
        </View>

        {/* Selected Category Steps */}
        {selectedCategoryData && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{selectedCategoryData.title}</Text>
            <Text style={styles.sectionSubtitle}>{selectedCategoryData.description}</Text>

            {selectedCategoryData.steps.map(renderStepItem)}
          </View>
        )}

        {/* Settings Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Guide Settings</Text>

          <GlassCard style={styles.settingsCard}>
            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>Help Tooltips</Text>
                <Text style={styles.settingDescription}>Show helpful hints throughout the app</Text>
              </View>
              <Pressable
                onPress={toggleHelpTooltips}
                style={[styles.toggleButton, showHelpTooltips && styles.toggleButtonActive]}
              >
                <Ionicons
                  name={showHelpTooltips ? "checkmark" : "close"}
                  size={16}
                  color={showHelpTooltips ? "white" : "#6B7280"}
                />
              </Pressable>
            </View>

            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>Reset Progress</Text>
                <Text style={styles.settingDescription}>Start over with the user guide</Text>
              </View>
              <Pressable onPress={handleResetProgress} style={styles.resetButton}>
                <Text style={styles.resetButtonText}>Reset</Text>
              </Pressable>
            </View>
          </GlassCard>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>

          <View style={styles.quickActions}>
            <Pressable onPress={() => navigation.navigate("AddFriend")} style={styles.quickActionButton}>
              <Ionicons name="person-add" size={24} color="#3B82F6" />
              <Text style={styles.quickActionText}>Add Friend</Text>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate("SplitBill", { editExpense: undefined })}
              style={styles.quickActionButton}
            >
              <Ionicons name="add" size={24} color="#10B981" />
              <Text style={styles.quickActionText}>Split Bill</Text>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate("PersonalFinance", { initialType: "expense", selectedMode: "local" })}
              style={styles.quickActionButton}
            >
              <Ionicons name="card" size={24} color="#8B5CF6" />
              <Text style={styles.quickActionText}>Add Expense</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  content: {
    flex: 1,
    padding: 16,
  },
  welcomeSection: {
    marginBottom: 24,
  },
  welcomeGradient: {
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "white",
    textAlign: "center",
    marginBottom: 8,
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: "white",
    textAlign: "center",
    marginBottom: 20,
    opacity: 0.9,
  },
  getStartedButton: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  getStartedButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 16,
  },
  categoryCard: {
    marginBottom: 16,
  },
  categoryContent: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  selectedCategory: {
    borderWidth: 2,
    borderColor: "#3B82F6",
  },
  categoryHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  categoryIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 4,
  },
  categoryDescription: {
    fontSize: 14,
    color: "#6B7280",
  },
  categoryStatus: {
    marginLeft: 16,
  },
  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: "#E5E7EB",
    borderRadius: 4,
    marginRight: 12,
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#10B981",
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#10B981",
    minWidth: 40,
  },
  nextStepContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F3F4F6",
    padding: 12,
    borderRadius: 8,
  },
  nextStepLabel: {
    fontSize: 14,
    color: "#374151",
    flex: 1,
  },
  nextStepButton: {
    backgroundColor: "#3B82F6",
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
  },
  nextStepButtonText: {
    color: "white",
    fontSize: 12,
    fontWeight: "600",
  },
  stepItem: {
    marginBottom: 12,
  },
  stepContent: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  completedStep: {
    opacity: 0.7,
  },
  lockedStep: {
    opacity: 0.5,
  },
  stepIcon: {
    marginRight: 16,
  },
  stepInfo: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 4,
  },
  completedStepTitle: {
    color: "#10B981",
  },
  lockedStepTitle: {
    color: "#6B7280",
  },
  stepDescription: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 4,
  },
  completedStepDescription: {
    color: "#10B981",
  },
  stepHelpText: {
    fontSize: 12,
    color: "#9CA3AF",
    fontStyle: "italic",
  },
  completeButton: {
    backgroundColor: "#10B981",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  completeButtonText: {
    color: "white",
    fontSize: 12,
    fontWeight: "600",
  },
  settingsCard: {
    padding: 20,
  },
  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  settingInfo: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    color: "#6B7280",
  },
  toggleButton: {
    width: 44,
    height: 24,
    backgroundColor: "#E5E7EB",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  toggleButtonActive: {
    backgroundColor: "#10B981",
  },
  resetButton: {
    backgroundColor: "#EF4444",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  resetButtonText: {
    color: "white",
    fontSize: 12,
    fontWeight: "600",
  },
  quickActions: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  quickActionButton: {
    alignItems: "center",
    backgroundColor: "white",
    padding: 16,
    borderRadius: 16,
    minWidth: 100,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  quickActionText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
    marginTop: 8,
    textAlign: "center",
  },
});
