import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, Pressable, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import TopBar from "../components/TopBar";
import Animated, { FadeInUp } from "react-native-reanimated";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types";
import { useUserGuideStore, getUserGuideCategories, getStepById } from "../state/useUserGuideStore";
import { useAuthStore } from "../state/useAuthStore";
import { useTheme } from "../context/ThemeContext";
import AchievementBadge, { Achievement } from "../components/AchievementBadge";
import CelebrationModal from "../components/CelebrationModal";
import { ACHIEVEMENTS, calculateTotalPoints, calculateAchievementProgress } from "../utils/achievementSystem";
import VideoTutorialCard, { SAMPLE_TUTORIALS } from "../components/VideoTutorialCard";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function UserGuideScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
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
  const [expandedSections, setExpandedSections] = useState({
    welcome: true,
    videos: true,
    categories: true,
    achievements: true,
    settings: true,
    quickActions: true
  });
  const [achievements, setAchievements] = useState<Achievement[]>(ACHIEVEMENTS);
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebratedAchievement, setCelebratedAchievement] = useState<Achievement | null>(null);

  const categories = getUserGuideCategories();

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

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
        case "BillchopCreate":
          navigation.navigate("BillchopCreate", { editExpense: undefined });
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
    
    // Check for achievement unlocks
    checkAndUnlockAchievements();
    
    Alert.alert("Step Completed! 🎉", "Great job! You're making progress.");
  };

  const checkAndUnlockAchievements = () => {
    // Example: Check if user completed getting started
    if (completedSteps.length === 3 && !achievements.find(a => a.id === 'guide-reader')?.isUnlocked) {
      unlockAchievement('guide-reader');
    }
    
    // Check if all guides completed
    if (completedSteps.length >= 15 && !achievements.find(a => a.id === 'guide-master')?.isUnlocked) {
      unlockAchievement('guide-master');
    }
  };

  const unlockAchievement = (achievementId: string) => {
    setAchievements(prev =>
      prev.map(a =>
        a.id === achievementId
          ? { ...a, isUnlocked: true, unlockedAt: new Date(), progress: a.maxProgress }
          : a
      )
    );
    
    const achievement = achievements.find(a => a.id === achievementId);
    if (achievement) {
      setCelebratedAchievement(achievement);
      setShowCelebration(true);
    }
  };

  const handleResetProgress = () => {
    Alert.alert("Reset Progress", "This will reset all your progress and unlock all features. Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        style: "destructive",
        onPress: () => {
          resetProgress();
          Alert.alert("Progress Reset", "All progress has been reset. Start fresh!");
        },
      },
    ]);
  };

  const CollapsibleSectionHeader = ({
    title,
    subtitle,
    icon,
    isExpanded,
    onToggle,
    color = colors.primary,
    style
  }: {
    title: string;
    subtitle: string;
    icon: keyof typeof Ionicons.glyphMap;
    isExpanded: boolean;
    onToggle: () => void;
    color?: string;
    style?: object;
  }) => (
    <Pressable onPress={onToggle} style={[{ marginHorizontal: 16, marginBottom: 16 }, style]}>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        backgroundColor: color,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: color,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <View style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: 'rgba(255,255,255,0.2)',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
          }}>
            <Ionicons name={icon} size={18} color="white" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{
              fontWeight: '600',
              fontSize: 16,
              color: 'white'
            }}>
              {title}
            </Text>
            <Text style={{
              fontSize: 14,
              marginTop: 2,
              color: 'rgba(255,255,255,0.8)'
            }}>
              {subtitle}
            </Text>
          </View>
        </View>
        <Ionicons
          name={isExpanded ? "chevron-up" : "chevron-down"}
          size={20}
          color="white"
        />
      </View>
    </Pressable>
  );

  const renderCategoryCard = (category: any) => {
    const progress = getStepProgress(category.id);
    const isUnlocked = unlockedCategories.includes(category.id);
    const nextStep = getNextStep(category.id);

    return (
      <Animated.View
        key={category.id}
        entering={FadeInUp.delay(100)}
        style={{ marginBottom: 16, opacity: isUnlocked ? 1 : 0.6 }}
      >
        <Pressable
          onPress={() => setSelectedCategory(category.id)}
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            padding: 20,
            borderWidth: selectedCategory === category.id ? 2 : 1,
            borderColor: selectedCategory === category.id ? colors.primary : colors.border,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <Text style={{ fontSize: 32, marginRight: 16 }}>{category.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{
                fontSize: 18,
                fontWeight: '600',
                color: colors.textPrimary,
                marginBottom: 4,
              }}>
                {category.title}
              </Text>
              <Text style={{
                fontSize: 14,
                color: colors.textSecondary,
              }}>
                {category.description}
              </Text>
            </View>
            <View style={{ marginLeft: 16 }}>
              {isUnlocked ? (
                <Ionicons name="checkmark-circle" size={24} color="#10B981" />
              ) : (
                <Ionicons name="lock-closed" size={24} color="#6B7280" />
              )}
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <View style={{
              flex: 1,
              height: 8,
              backgroundColor: colors.surfaceVariant,
              borderRadius: 4,
              marginRight: 12,
            }}>
              <View style={{
                height: '100%',
                backgroundColor: '#10B981',
                borderRadius: 4,
                width: `${progress}%`
              }} />
            </View>
            <Text style={{
              fontSize: 14,
              fontWeight: '600',
              color: '#10B981',
              minWidth: 40,
            }}>
              {Math.round(progress)}%
            </Text>
          </View>

          {nextStep && (
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: colors.surfaceVariant,
              padding: 12,
              borderRadius: 8,
            }}>
              <Text style={{
                fontSize: 14,
                color: colors.textPrimary,
                flex: 1,
              }}>
                Next: {nextStep.title}
              </Text>
              <Pressable onPress={() => handleStepPress(nextStep.id)} style={{
                backgroundColor: colors.primary,
                paddingHorizontal: 16,
                paddingVertical: 6,
                borderRadius: 16,
              }}>
                <Text style={{
                  color: 'white',
                  fontSize: 12,
                  fontWeight: '600',
                }}>
                  Continue
                </Text>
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

    return (
      <Animated.View
        key={step.id}
        entering={FadeInUp.delay(100)}
        style={{
          marginBottom: 12,
          opacity: isCompleted ? 0.7 : isAvailable ? 1 : 0.5,
        }}
      >
        <Pressable onPress={() => handleStepPress(step.id)} disabled={!isAvailable} style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.surface,
          borderRadius: 12,
          padding: 16,
          borderWidth: 1,
          borderColor: colors.border,
        }}>
          <View style={{ marginRight: 16 }}>
            {isCompleted ? (
              <Ionicons name="checkmark-circle" size={24} color="#10B981" />
            ) : isAvailable ? (
              <Ionicons name="ellipse-outline" size={24} color={colors.primary} />
            ) : (
              <Ionicons name="lock-closed" size={24} color="#6B7280" />
            )}
          </View>

          <View style={{ flex: 1 }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: isCompleted ? '#10B981' : isAvailable ? colors.textPrimary : '#6B7280',
              marginBottom: 4,
            }}>
              {step.title}
            </Text>
            <Text style={{
              fontSize: 14,
              color: isCompleted ? '#10B981' : colors.textSecondary,
              marginBottom: 4,
            }}>
              {step.description}
            </Text>
            {step.helpText && (
              <Text style={{
                fontSize: 12,
                color: colors.textTertiary,
                fontStyle: 'italic',
              }}>
                {step.helpText}
              </Text>
            )}
          </View>

          {isAvailable && !isCompleted && (
            <Pressable onPress={() => handleCompleteStep(step.id)} style={{
              backgroundColor: '#10B981',
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 16,
            }}>
              <Text style={{
                color: 'white',
                fontSize: 12,
                fontWeight: '600',
              }}>
                Complete
              </Text>
            </Pressable>
          )}
        </Pressable>
      </Animated.View>
    );
  };

  const selectedCategoryData = categories.find((c) => c.id === selectedCategory);

  return (
    <View style={{ 
      flex: 1, 
      backgroundColor: colors.background
    }}>
      {/* Unified TopBar */}
      <TopBar
        variant="screen"
        title="User Guide"
        subtitle="Master BillChop step by step"
        showBack={true}
        showSettings={true}
        showProfile={false}
        showNotifications={false}
      />

      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Welcome Section */}
        {isFirstTimeUser && (
          <Animated.View entering={FadeInUp}>
            <CollapsibleSectionHeader
              title="Welcome to BillChop! 🎉"
              subtitle="Let's get you started with the ultimate expense splitting app"
              icon="star"
              isExpanded={expandedSections.welcome}
              onToggle={() => toggleSection('welcome')}
              color="#8B5CF6"
            />
            
            {expandedSections.welcome && (
              <View style={{
                backgroundColor: colors.surface,
                borderRadius: 16,
                marginHorizontal: 16,
                padding: 20,
                marginBottom: 16,
              }}>
                <Text style={{
                  fontSize: 16,
                  color: colors.textPrimary,
                  textAlign: 'center',
                  marginBottom: 20,
                }}>
                  Welcome to BillChop! Let's get you started with the ultimate expense splitting app
                </Text>
                <Pressable onPress={() => markFirstTimeUser()} style={{
                  backgroundColor: colors.primary,
                  paddingHorizontal: 24,
                  paddingVertical: 12,
                  borderRadius: 25,
                  alignItems: 'center',
                }}>
                  <Text style={{
                    color: 'white',
                    fontSize: 16,
                    fontWeight: '600',
                  }}>
                    Get Started
                  </Text>
                </Pressable>
              </View>
            )}
          </Animated.View>
        )}

        {/* Video Tutorials Section */}
        <Animated.View entering={FadeInUp}>
          <CollapsibleSectionHeader
            title="Video Tutorials"
            subtitle="Learn by watching step-by-step guides"
            icon="play-circle"
            isExpanded={expandedSections.videos}
            onToggle={() => toggleSection('videos')}
            color="#EC4899"
          />
          
          {expandedSections.videos && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
              marginBottom: 16,
            }}>
              {SAMPLE_TUTORIALS.slice(0, 3).map((tutorial) => (
                <VideoTutorialCard
                  key={tutorial.id}
                  tutorial={tutorial}
                  variant="compact"
                  onPress={() => {
                    Alert.alert(
                      tutorial.title,
                      `${tutorial.description}\n\nDuration: ${tutorial.duration}\nDifficulty: ${tutorial.difficulty}\n\nVideo tutorials coming soon!`
                    );
                  }}
                />
              ))}
              
              <Pressable
                onPress={() => {
                  Alert.alert(
                    'Video Tutorials',
                    `${SAMPLE_TUTORIALS.length} tutorials available covering all features!\n\nFull video library coming soon.`
                  );
                }}
                style={{
                  backgroundColor: colors.surfaceVariant,
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  borderRadius: 12,
                  alignItems: 'center',
                  marginTop: 8,
                }}
              >
                <Text style={{
                  color: colors.primary,
                  fontSize: 14,
                  fontWeight: '600',
                }}>
                  Browse All Tutorials →
                </Text>
              </Pressable>
            </View>
          )}
        </Animated.View>

        {/* Achievements Section */}
        <Animated.View entering={FadeInUp}>
          <CollapsibleSectionHeader
            title={`Achievements (${calculateAchievementProgress(achievements)}%)`}
            subtitle={`${calculateTotalPoints(achievements)} points earned`}
            icon="trophy"
            isExpanded={expandedSections.achievements}
            onToggle={() => toggleSection('achievements')}
            color="#F59E0B"
          />
          
          {expandedSections.achievements && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
              marginBottom: 16,
            }}>
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 12 }}
              >
                {achievements.slice(0, 8).map((achievement) => (
                  <AchievementBadge
                    key={achievement.id}
                    achievement={achievement}
                    size="medium"
                    showProgress={true}
                  />
                ))}
              </ScrollView>
              
              <Pressable
                onPress={() => {
                  Alert.alert(
                    'Achievements',
                    `You've unlocked ${achievements.filter(a => a.isUnlocked).length} of ${achievements.length} achievements!\n\nTotal Points: ${calculateTotalPoints(achievements)}\n\nKeep using the app to unlock more!`
                  );
                }}
                style={{
                  backgroundColor: colors.surfaceVariant,
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  borderRadius: 12,
                  alignItems: 'center',
                  marginTop: 16,
                }}
              >
                <Text style={{
                  color: colors.primary,
                  fontSize: 14,
                  fontWeight: '600',
                }}>
                  View All Achievements →
                </Text>
              </Pressable>
            </View>
          )}
        </Animated.View>

        {/* Categories */}
        <Animated.View entering={FadeInUp}>
          <CollapsibleSectionHeader
            title="Learning Paths"
            subtitle="Complete steps to unlock new features and master BillChop"
            icon="book"
            isExpanded={expandedSections.categories}
            onToggle={() => toggleSection('categories')}
            color="#3B82F6"
          />
          
          {expandedSections.categories && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
              marginBottom: 16,
            }}>
              {categories.map(renderCategoryCard)}
            </View>
          )}
        </Animated.View>

        {/* Selected Category Steps */}
        {selectedCategoryData && (
          <Animated.View entering={FadeInUp}>
            <CollapsibleSectionHeader
              title={selectedCategoryData.title}
              subtitle={selectedCategoryData.description}
              icon="list"
              isExpanded={true}
              onToggle={() => {}}
              color="#10B981"
            />
            
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
              marginBottom: 16,
            }}>
              {selectedCategoryData.steps.map(renderStepItem)}
            </View>
          </Animated.View>
        )}

        {/* Settings Section */}
        <Animated.View entering={FadeInUp}>
          <CollapsibleSectionHeader
            title="Guide Settings"
            subtitle="Customize your learning experience"
            icon="settings"
            isExpanded={expandedSections.settings}
            onToggle={() => toggleSection('settings')}
            color="#F59E0B"
          />
          
          {expandedSections.settings && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
              marginBottom: 16,
            }}>
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              }}>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: colors.textPrimary,
                    marginBottom: 4,
                  }}>
                    Help Tooltips
                  </Text>
                  <Text style={{
                    fontSize: 14,
                    color: colors.textSecondary,
                  }}>
                    Show helpful hints throughout the app
                  </Text>
                </View>
                <Pressable
                  onPress={toggleHelpTooltips}
                  style={{
                    width: 44,
                    height: 24,
                    backgroundColor: showHelpTooltips ? '#10B981' : colors.surfaceVariant,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons
                    name={showHelpTooltips ? "checkmark" : "close"}
                    size={16}
                    color={showHelpTooltips ? "white" : colors.textTertiary}
                  />
                </Pressable>
              </View>

              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 12,
              }}>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: colors.textPrimary,
                    marginBottom: 4,
                  }}>
                    Reset Progress
                  </Text>
                  <Text style={{
                    fontSize: 14,
                    color: colors.textSecondary,
                  }}>
                    Start over with the user guide
                  </Text>
                </View>
                <Pressable onPress={handleResetProgress} style={{
                  backgroundColor: '#EF4444',
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 16,
                }}>
                  <Text style={{
                    color: 'white',
                    fontSize: 12,
                    fontWeight: '600',
                  }}>
                    Reset
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </Animated.View>

        {/* Quick Actions */}
        <Animated.View entering={FadeInUp}>
          <CollapsibleSectionHeader
            title="Quick Actions"
            subtitle="Jump to common tasks"
            icon="flash"
            isExpanded={expandedSections.quickActions}
            onToggle={() => toggleSection('quickActions')}
            color="#06B6D4"
          />
          
          {expandedSections.quickActions && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
              marginBottom: 16,
            }}>
              <View style={{
                flexDirection: 'row',
                justifyContent: 'space-around',
              }}>
                <Pressable onPress={() => navigation.navigate("AddFriend")} style={{
                  alignItems: 'center',
                  backgroundColor: colors.surfaceVariant,
                  padding: 16,
                  borderRadius: 16,
                  minWidth: 100,
                }}>
                  <Ionicons name="person-add" size={24} color={colors.primary} />
                  <Text style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: colors.textPrimary,
                    marginTop: 8,
                    textAlign: 'center',
                  }}>
                    Add Friend
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => navigation.navigate("BillchopCreate", { editExpense: undefined })}
                  style={{
                    alignItems: 'center',
                    backgroundColor: colors.surfaceVariant,
                    padding: 16,
                    borderRadius: 16,
                    minWidth: 100,
                  }}
                >
                  <Ionicons name="add" size={24} color="#10B981" />
                  <Text style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: colors.textPrimary,
                    marginTop: 8,
                    textAlign: 'center',
                  }}>
                    Split Bill
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => navigation.navigate("PersonalFinance", { initialType: "expense", selectedMode: "local" })}
                  style={{
                    alignItems: 'center',
                    backgroundColor: colors.surfaceVariant,
                    padding: 16,
                    borderRadius: 16,
                    minWidth: 100,
                  }}
                >
                  <Ionicons name="card" size={24} color="#8B5CF6" />
                  <Text style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: colors.textPrimary,
                    marginTop: 8,
                    textAlign: 'center',
                  }}>
                    Add Expense
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </Animated.View>
      </ScrollView>

      {/* Celebration Modal */}
      {celebratedAchievement && (
        <CelebrationModal
          visible={showCelebration}
          achievement={celebratedAchievement}
          onClose={() => {
            setShowCelebration(false);
            setCelebratedAchievement(null);
          }}
          onShare={() => {
            Alert.alert('Share', 'Share feature coming soon!');
            setShowCelebration(false);
          }}
        />
      )}
    </View>
  );
}