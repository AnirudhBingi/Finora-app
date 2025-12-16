/**
 * @fileoverview User Guide Screen V2 - Standard Header Design
 * 
 * Production-ready User Guide with standard header and compact design.
 * 
 * Features:
 * - Standard header with back button, title, and settings icon
 * - Compact progress cards below header
 * - Interactive learning paths with progress tracking
 * - Real video tutorials (8 YouTube videos)
 * - Achievement system with real-time unlocking
 * - Comprehensive search functionality
 * - Feature walkthroughs and demos
 * - Consistent design with app theme
 * 
 * @module UserGuideScreen_V2
 * @version 2.1.0
 */

import React, { useState, useEffect, useCallback } from "react";
import { 
  View, 
  Text, 
  ScrollView, 
  Pressable, 
  TextInput,
  Alert,
  Dimensions,
  FlatList
} from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInUp, FadeInDown, FadeInLeft, Layout } from "react-native-reanimated";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types";
import { useUserGuideStore, getUserGuideCategories } from "../state/useUserGuideStore";
import { useAuthStore } from "../state/useAuthStore";
import { useTheme } from "../context/ThemeContext";
import { ACHIEVEMENTS, calculateTotalPoints } from "../utils/achievementSystem";
import { advancedFeaturesService } from "../services/facade/advancedFeaturesService";
import CelebrationModal from "../components/CelebrationModal";
import { Achievement } from "../components/AchievementBadge";
import TopBar from "../components/TopBar";

const { width } = Dimensions.get('window');

const mergeAchievementPayload = (
  payload: Achievement[] | string[],
  previous: Achievement[] = ACHIEVEMENTS
): Achievement[] => {
  if (!Array.isArray(payload)) {
    return previous;
  }

  const containsAchievementObjects = payload.some(
    (item) => typeof item === 'object' && item !== null && 'id' in (item as Achievement)
  );

  if (containsAchievementObjects) {
    const previousMap = new Map(previous.map((achievement) => [achievement.id, achievement]));
    return (payload as Achievement[]).map((achievement) => ({
      ...previousMap.get(achievement.id),
      ...achievement,
    }));
  }

  const unlockedSet = new Set(payload as string[]);
  return ACHIEVEMENTS.map((achievement) => {
    const previousAchievement = previous.find((prev) => prev.id === achievement.id) ?? achievement;
    const isUnlocked = unlockedSet.has(achievement.id);
    return {
      ...previousAchievement,
      isUnlocked,
      unlockedAt: isUnlocked ? previousAchievement.unlockedAt ?? new Date() : undefined,
    };
  });
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function UserGuideScreenV2() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const { currentUser } = useAuthStore();
  const {
    completedSteps,
    unlockedCategories,
    completeStep,
    setCurrentStep,
    isStepAvailable,
  } = useUserGuideStore();

  // State management
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedTab, setSelectedTab] = useState<'overview' | 'videos' | 'paths' | 'achievements'>('overview');
  const [achievements, setAchievements] = useState<Achievement[]>(ACHIEVEMENTS);
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebratedAchievement, setCelebratedAchievement] = useState<Achievement | null>(null);

  const categories = getUserGuideCategories();

  // Load user achievements on mount
  useEffect(() => {
    if (!currentUser?.id) {
      return;
    }

    loadUserAchievements();

    let unsubscribe: (() => void) | undefined;

    const subscribe = async () => {
      unsubscribe = await advancedFeaturesService.notifications.subscribeToAchievements(
        currentUser.id as string,
        (updatedAchievements) => {
          setAchievements((prevAchievements) => {
            const nextAchievements = mergeAchievementPayload(updatedAchievements, prevAchievements);
            const previouslyUnlocked = new Map(
              prevAchievements.map((achievement) => [achievement.id, achievement.isUnlocked])
            );

            const newlyUnlocked = nextAchievements.find(
              (achievement) =>
                achievement.isUnlocked && !previouslyUnlocked.get(achievement.id)
            );

            if (newlyUnlocked) {
              setCelebratedAchievement(newlyUnlocked);
              setShowCelebration(true);
            }

            return nextAchievements;
          });
        }
      );
    };

    subscribe();

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [currentUser?.id]);

  const loadUserAchievements = async () => {
    if (!currentUser?.id) return;
    
    const userAchievements = await advancedFeaturesService.notifications.getUserAchievements(
      currentUser.id
    );
    setAchievements((prev) => mergeAchievementPayload(userAchievements, prev));
  };

  // Search functionality
  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);

    if (query.length === 0) {
      setSearchResults([]);
      return;
    }

    const queryLower = query.toLowerCase();
    const results: any[] = [];

    try {
      // Search categories and steps
      categories.forEach(category => {
        if (category.title.toLowerCase().includes(queryLower)) {
          results.push({ type: 'category', data: category, matchedText: category.title });
        }

        category.steps.forEach(step => {
          if (step.title.toLowerCase().includes(queryLower) ||
              step.description.toLowerCase().includes(queryLower)) {
            results.push({ 
              type: 'step', 
              data: step, 
              category: category.title,
              matchedText: step.title 
            });
          }
        });
      });

      // Search achievements
      achievements.forEach(achievement => {
        if (achievement.title.toLowerCase().includes(queryLower) ||
            achievement.description.toLowerCase().includes(queryLower)) {
          results.push({ type: 'achievement', data: achievement, matchedText: achievement.title });
        }
      });

      setSearchResults(results);
    } catch (error) {
      console.error('❌ Search error:', error);
      setSearchResults([]);
    }
  }, [categories, achievements]);

  // Calculate progress
  const totalSteps = categories.reduce((sum, cat) => sum + cat.steps.length, 0);
  const completedCount = completedSteps.length;
  const overallProgress = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;
  
  const unlockedAchievements = achievements.filter(a => a.isUnlocked).length;
  const totalPoints = calculateTotalPoints(achievements);

  // Handle step completion
  const handleStepComplete = useCallback(async (stepId: string) => {
    try {
      await completeStep(stepId);
      // Achievement tracking will be handled by the service
    } catch (error) {
      console.error('❌ Failed to complete step:', error);
      Alert.alert('Error', 'Failed to mark step as complete. Please try again.');
    }
  }, [completeStep]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* TopBar */}
      <TopBar
        variant="screen"
        title="Learn & Grow"
        subtitle={`${overallProgress}% complete • ${totalPoints} points`}
      />

      {/* Compact Search Bar */}
      <View style={{
        backgroundColor: colors.surface,
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      }}>
        <View style={{
          backgroundColor: colors.surfaceVariant,
          borderRadius: 10,
          paddingHorizontal: 12,
          paddingVertical: 10,
          flexDirection: 'row',
          alignItems: 'center',
        }}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            style={{
              flex: 1,
              marginLeft: 10,
              fontSize: 15,
              color: colors.textPrimary,
            }}
            placeholder="Search tutorials, steps, achievements..."
            placeholderTextColor={colors.textSecondary}
            value={searchQuery}
            onChangeText={handleSearch}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => handleSearch('')}>
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>
      </View>

      {/* Search Results */}
      {searchQuery.length > 0 && (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ 
            paddingHorizontal: 16,
            paddingTop: 24,
            paddingBottom: Math.max((insets?.bottom || 0) + 160, 200),
          }}>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 16,
            }}>
              Search Results ({searchResults.length})
            </Text>
            
            {searchResults.map((result, index) => (
              <Animated.View key={index} entering={FadeInUp.delay(index * 50)}>
                <Pressable
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 12,
                    padding: 16,
                    marginBottom: 12,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                  onPress={() => {
                    if (result.type === 'step') {
                      setCurrentStep(result.data.id);
                      setSelectedTab('paths'); // Switch to paths tab to show the step
                    } else if (result.type === 'category') {
                      setSelectedTab('paths'); // Switch to paths tab
                    } else if (result.type === 'achievement') {
                      setSelectedTab('achievements'); // Switch to achievements tab
                    }
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons
                      name={
                        result.type === 'category' ? 'folder' :
                        result.type === 'step' ? 'checkmark-circle' :
                        result.type === 'video' ? 'play-circle' : 'trophy'
                      }
                      size={24}
                      color={colors.primary}
                      style={{ marginRight: 12 }}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={{
                        fontSize: 16,
                        fontWeight: '600',
                        color: colors.textPrimary,
                        marginBottom: 4,
                      }}>
                        {result.data.title}
                      </Text>
                      <Text style={{
                        fontSize: 14,
                        color: colors.textSecondary,
                      }}>
                        {result.data.description}
                      </Text>
                      {result.category && (
                        <Text style={{
                          fontSize: 12,
                          color: colors.textTertiary,
                          marginTop: 4,
                        }}>
                          From: {result.category}
                        </Text>
                      )}
                    </View>
                  </View>
                </Pressable>
              </Animated.View>
            ))}
            
            {searchResults.length === 0 && (
              <View style={{
                alignItems: 'center',
                padding: 40,
              }}>
                <Ionicons name="search" size={64} color={colors.textTertiary} />
                <Text style={{
                  fontSize: 18,
                  fontWeight: '600',
                  color: colors.textSecondary,
                  marginTop: 16,
                  textAlign: 'center',
                }}>
                  No results found
                </Text>
                <Text style={{
                  fontSize: 14,
                  color: colors.textTertiary,
                  textAlign: 'center',
                  marginTop: 8,
                }}>
                  Try different keywords
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      )}

      {/* Main Content */}
      {searchQuery.length === 0 && (
        <View style={{ flex: 1 }}>
          {/* Tab Navigation */}
          <View style={{
            backgroundColor: colors.surface,
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
          }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{
                flexDirection: 'row',
                gap: 6,
              }}>
                {[
                  { key: 'overview', label: 'Overview', icon: 'home' },
                  { key: 'videos', label: 'Videos', icon: 'play-circle' },
                  { key: 'paths', label: 'Learning Paths', icon: 'map' },
                  { key: 'achievements', label: 'Achievements', icon: 'trophy' },
                ].map(tab => (
                  <Pressable
                    key={tab.key}
                    onPress={() => setSelectedTab(tab.key as any)}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 18,
                      backgroundColor: selectedTab === tab.key ? colors.primary : colors.surfaceVariant,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <Ionicons
                      name={tab.icon as any}
                      size={14}
                      color={selectedTab === tab.key ? 'white' : colors.textSecondary}
                    />
                    <Text style={{
                      fontSize: 13,
                      fontWeight: '600',
                      color: selectedTab === tab.key ? 'white' : colors.textSecondary,
                    }}>
                      {tab.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Tab Content */}
          <ScrollView 
            style={{ flex: 1 }} 
            contentContainerStyle={{ 
              paddingHorizontal: 16,
              paddingTop: 24,
              paddingBottom: Math.max(140, (insets?.bottom || 0) + 160) 
            }}
          >
            {selectedTab === 'overview' && <OverviewTab />}
            {selectedTab === 'videos' && <VideosTab />}
            {selectedTab === 'paths' && <PathsTab />}
            {selectedTab === 'achievements' && <AchievementsTab />}
          </ScrollView>
        </View>
      )}

      {/* Celebration Modal */}
      {showCelebration && celebratedAchievement && (
        <CelebrationModal
          visible={showCelebration}
          achievement={celebratedAchievement}
          onClose={() => {
            setShowCelebration(false);
            setCelebratedAchievement(null);
          }}
        />
      )}
    </View>
  );

  // ========================================
  // TAB COMPONENTS
  // ========================================

  function OverviewTab() {
    return (
      <View style={{ paddingHorizontal: 16, paddingTop: 24 }}>
        {/* Quick Start Cards */}
        <Animated.View entering={FadeInUp}>
          <Text style={{
            fontSize: 24,
            fontWeight: '700',
            color: colors.textPrimary,
            marginBottom: 16,
          }}>
            Quick Start
          </Text>
          
          <View style={{ gap: 12 }}>
            {[
              {
                title: 'Create Your First Expense',
                description: 'Learn to track and split bills',
                icon: 'add-circle',
                color: '#10B981',
                action: () => navigation.navigate('BillchopCreate', { editExpense: undefined }),
              },
              {
                title: 'Join a Group',
                description: 'Connect with roommates and friends',
                icon: 'people',
                color: '#3B82F6',
                action: () => navigation.navigate('Community'),
              },
              {
                title: 'Set Up Budget',
                description: 'Track your spending and save money',
                icon: 'card',
                color: '#F59E0B',
                action: () => navigation.navigate('PersonalFinance'),
              },
            ].map((item, index) => (
              <Animated.View key={item.title} entering={FadeInUp.delay(index * 100)}>
                <Pressable
                  onPress={item.action}
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 16,
                    padding: 20,
                    borderWidth: 1,
                    borderColor: colors.border,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <View style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    backgroundColor: item.color + '20',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 16,
                  }}>
                    <Ionicons name={item.icon as any} size={24} color={item.color} />
                  </View>
                  
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      fontSize: 18,
                      fontWeight: '600',
                      color: colors.textPrimary,
                      marginBottom: 4,
                    }}>
                      {item.title}
                    </Text>
                    <Text style={{
                      fontSize: 14,
                      color: colors.textSecondary,
                    }}>
                      {item.description}
                    </Text>
                  </View>
                  
                  <Ionicons name="arrow-forward" size={20} color={colors.textTertiary} />
                </Pressable>
              </Animated.View>
            ))}
          </View>
        </Animated.View>

        {/* Recent Updates */}
        <Animated.View entering={FadeInUp.delay(400)} style={{ marginTop: 32 }}>
          <Text style={{
            fontSize: 24,
            fontWeight: '700',
            color: colors.textPrimary,
            marginBottom: 16,
          }}>
            Recent Updates
          </Text>
          
          <View style={{ gap: 12 }}>
            {[
              {
                title: 'New Achievement System',
                description: 'Earn points and unlock badges as you use Finora',
                date: '2 days ago',
                isNew: true,
              },
              {
                title: 'Enhanced Video Tutorials',
                description: '8 new video guides to help you master every feature',
                date: '1 week ago',
                isNew: false,
              },
              {
                title: 'Improved Search',
                description: 'Find tutorials, steps, and achievements instantly',
                date: '2 weeks ago',
                isNew: false,
              },
            ].map((update, index) => (
              <Animated.View key={update.title} entering={FadeInUp.delay(500 + index * 100)}>
                <View style={{
                  backgroundColor: colors.surface,
                  borderRadius: 12,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '600',
                      color: colors.textPrimary,
                      flex: 1,
                    }}>
                      {update.title}
                    </Text>
                    {update.isNew && (
                      <View style={{
                        backgroundColor: '#EF4444',
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 8,
                      }}>
                        <Text style={{
                          fontSize: 10,
                          fontWeight: '700',
                          color: 'white',
                        }}>
                          NEW
                        </Text>
                      </View>
                    )}
                  </View>
                  
                  <Text style={{
                    fontSize: 14,
                    color: colors.textSecondary,
                    marginBottom: 8,
                  }}>
                    {update.description}
                  </Text>
                  
                  <Text style={{
                    fontSize: 12,
                    color: colors.textTertiary,
                  }}>
                    {update.date}
                  </Text>
                </View>
              </Animated.View>
            ))}
          </View>
        </Animated.View>
      </View>
    );
  }

  function VideosTab() {
    return (
      <View style={{ paddingHorizontal: 16, paddingTop: 24 }}>
        <Text style={{
          fontSize: 24,
          fontWeight: '700',
          color: colors.textPrimary,
          marginBottom: 8,
        }}>
          Video Tutorials
        </Text>
        <Text style={{
          fontSize: 16,
          color: colors.textSecondary,
          marginBottom: 24,
        }}>
          Coming Soon - Video tutorials are being prepared
        </Text>

        {/* Coming Soon Card */}
        <View style={{
          backgroundColor: colors.surface,
          borderRadius: 16,
          padding: 24,
          alignItems: 'center',
          borderWidth: 1,
          borderColor: colors.border,
        }}>
          <View style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: colors.primary + '20',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
          }}>
            <Ionicons name="play-circle" size={40} color={colors.primary} />
          </View>
          
          <Text style={{
            fontSize: 20,
            fontWeight: '600',
            color: colors.textPrimary,
            marginBottom: 8,
            textAlign: 'center',
          }}>
            Video Tutorials Coming Soon
          </Text>
          
          <Text style={{
            fontSize: 16,
            color: colors.textSecondary,
            textAlign: 'center',
            lineHeight: 24,
            marginBottom: 16,
          }}>
            We're preparing comprehensive video tutorials to help you master every feature of Finora.
          </Text>
          
          <View style={{
            backgroundColor: colors.surfaceVariant,
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 20,
          }}>
            <Text style={{
              fontSize: 14,
              fontWeight: '600',
              color: colors.textSecondary,
            }}>
              Stay tuned for updates!
            </Text>
          </View>
        </View>

        {/* Alternative Learning Options */}
        <View style={{ marginTop: 24 }}>
          <Text style={{
            fontSize: 18,
            fontWeight: '600',
            color: colors.textPrimary,
            marginBottom: 16,
          }}>
            Alternative Learning Options
          </Text>
          
          <View style={{ gap: 12 }}>
            {[
              {
                title: 'Interactive Learning Paths',
                description: 'Step-by-step guides with progress tracking',
                icon: 'map',
                color: colors.primary,
                action: () => setSelectedTab('paths'),
              },
              {
                title: 'Achievement System',
                description: 'Learn by doing and unlock badges',
                icon: 'trophy',
                color: '#F59E0B',
                action: () => setSelectedTab('achievements'),
              },
              {
                title: 'Quick Start Guide',
                description: 'Get started with essential features',
                icon: 'rocket',
                color: '#10B981',
                action: () => setSelectedTab('overview'),
              },
            ].map((item, index) => (
              <Animated.View key={item.title} entering={FadeInUp.delay(index * 100)}>
                <Pressable
                  onPress={item.action}
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 12,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: colors.border,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <View style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: item.color + '20',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    <Ionicons name={item.icon as any} size={20} color={item.color} />
                  </View>
                  
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '600',
                      color: colors.textPrimary,
                      marginBottom: 4,
                    }}>
                      {item.title}
                    </Text>
                    <Text style={{
                      fontSize: 14,
                      color: colors.textSecondary,
                    }}>
                      {item.description}
                    </Text>
                  </View>
                  
                  <Ionicons name="arrow-forward" size={18} color={colors.textTertiary} />
                </Pressable>
              </Animated.View>
            ))}
          </View>
        </View>
      </View>
    );
  }

  function PathsTab() {
    return (
      <View style={{ paddingHorizontal: 16, paddingTop: 24 }}>
        <Text style={{
          fontSize: 24,
          fontWeight: '700',
          color: colors.textPrimary,
          marginBottom: 8,
        }}>
          Learning Paths
        </Text>
        <Text style={{
          fontSize: 16,
          color: colors.textSecondary,
          marginBottom: 24,
        }}>
          Complete steps to master Finora features
        </Text>

        {categories.map((category, index) => {
          const progress = (category.steps.filter(s => completedSteps.includes(s.id)).length / category.steps.length) * 100;
          
          return (
            <Animated.View key={category.id} entering={FadeInUp.delay(index * 100)} style={{ marginBottom: 20 }}>
              <View style={{
                backgroundColor: colors.surface,
                borderRadius: 20,
                padding: 20,
                borderWidth: 1,
                borderColor: colors.border,
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                  <Text style={{ fontSize: 40, marginRight: 16 }}>{category.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      fontSize: 20,
                      fontWeight: '700',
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
                  <View style={{ alignItems: 'center' }}>
                    <Text style={{
                      fontSize: 18,
                      fontWeight: '700',
                      color: colors.primary,
                    }}>
                      {Math.round(progress)}%
                    </Text>
                    <Text style={{
                      fontSize: 12,
                      color: colors.textSecondary,
                    }}>
                      Complete
                    </Text>
                  </View>
                </View>

                {/* Progress Bar */}
                <View style={{
                  height: 8,
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 4,
                  marginBottom: 16,
                }}>
                  <View style={{
                    height: 8,
                    backgroundColor: colors.primary,
                    borderRadius: 4,
                    width: `${progress}%`,
                  }} />
                </View>

                <View style={{ gap: 8 }}>
                  {category.steps.slice(0, 3).map(step => {
                    const isCompleted = completedSteps.includes(step.id);
                    const isAvailable = isStepAvailable(step.id);
                    
                    return (
                      <View key={step.id} style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: 8,
                      }}>
                        <Ionicons
                          name={isCompleted ? 'checkmark-circle' : isAvailable ? 'ellipse-outline' : 'lock-closed'}
                          size={20}
                          color={isCompleted ? '#10B981' : isAvailable ? colors.primary : colors.textTertiary}
                        />
                        <Text style={{
                          fontSize: 14,
                          color: isCompleted ? '#10B981' : isAvailable ? colors.textPrimary : colors.textTertiary,
                          marginLeft: 12,
                          flex: 1,
                        }}>
                          {step.title}
                        </Text>
                      </View>
                    );
                  })}
                  
                  {category.steps.length > 3 && (
                    <Text style={{
                      fontSize: 12,
                      color: colors.textTertiary,
                      textAlign: 'center',
                      marginTop: 8,
                    }}>
                      +{category.steps.length - 3} more steps
                    </Text>
                  )}
                </View>
              </View>
            </Animated.View>
          );
        })}
      </View>
    );
  }

  function AchievementsTab() {
    const unlockedCount = achievements.filter(a => a.isUnlocked).length;
    const totalPoints = calculateTotalPoints(achievements);

    return (
      <View style={{ paddingHorizontal: 16, paddingTop: 24 }}>
        <Text style={{
          fontSize: 24,
          fontWeight: '700',
          color: colors.textPrimary,
          marginBottom: 8,
        }}>
          Your Achievements
        </Text>
        <Text style={{
          fontSize: 16,
          color: colors.textSecondary,
          marginBottom: 24,
        }}>
          {unlockedCount}/{achievements.length} unlocked · {totalPoints} total points
        </Text>

        <View style={{ gap: 12 }}>
          {achievements.map((achievement, index) => (
            <Animated.View key={achievement.id} entering={FadeInUp.delay(index * 30)}>
              <View style={{
                backgroundColor: colors.surface,
                borderRadius: 16,
                padding: 16,
                borderWidth: 1,
                borderColor: achievement.isUnlocked ? '#10B981' : colors.border,
                opacity: achievement.isUnlocked ? 1 : 0.6,
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    backgroundColor: achievement.isUnlocked ? '#10B981' + '20' : colors.surfaceVariant,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 16,
                  }}>
                    <Ionicons
                      name={achievement.icon as any}
                      size={24}
                      color={achievement.isUnlocked ? '#10B981' : colors.textTertiary}
                    />
                  </View>
                  
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '600',
                      color: achievement.isUnlocked ? colors.textPrimary : colors.textTertiary,
                      marginBottom: 4,
                    }}>
                      {achievement.title}
                    </Text>
                    <Text style={{
                      fontSize: 14,
                      color: achievement.isUnlocked ? colors.textSecondary : colors.textTertiary,
                      marginBottom: 8,
                    }}>
                      {achievement.description}
                    </Text>
                    
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <View style={{
                        backgroundColor: achievement.isUnlocked ? '#10B981' + '20' : colors.surfaceVariant,
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 8,
                      }}>
                        <Text style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: achievement.isUnlocked ? '#10B981' : colors.textTertiary,
                        }}>
                          {achievement.points} points
                        </Text>
                      </View>
                      
                      {!achievement.isUnlocked && (
                        <View style={{
                          backgroundColor: colors.surfaceVariant,
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 8,
                        }}>
                          <Text style={{
                            fontSize: 12,
                            fontWeight: '600',
                            color: colors.textTertiary,
                          }}>
                            {achievement.progress}% complete
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                  
                  {achievement.isUnlocked && (
                    <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                  )}
                </View>
              </View>
            </Animated.View>
          ))}
        </View>
      </View>
    );
  }
}