import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  Alert,
  Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useUserStore } from '../state/useUserStore';
import { useTheme } from '../context/ThemeContext';
import { BoldMetricCard } from '../components/UIComponents';
import { 
  CommunityBadge
} from '../types';
import { EnhancedTrustMetricsService } from '../services/EnhancedTrustMetricsService';
import { RoommateReliabilityScoringService, RoommateReliabilityScore } from '../services/RoommateReliabilityScoringService';
import ReliabilityScoreDisplay from '../components/ReliabilityScoreDisplay';
import { DemoDataGenerator } from '../utils/demoDataGenerator';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface UserProfileScreenProps {
  userId?: string;
}

export default function UserProfileScreen({ userId }: UserProfileScreenProps) {
  const navigation = useNavigation();
  const route = useRoute();
  const { 
    currentUser, 
    reliabilityScores,
    communityBadges,
    vibeTags,
    roomListings,
    marketplaceItems,
    calculateTrustMetrics
  } = useUserStore();
  
  const [selectedTab, setSelectedTab] = useState<'overview' | 'activity' | 'listings'>((route.params as { initialTab?: 'overview' | 'activity' | 'listings' })?.initialTab || 'overview');
  const [showBadgeModal, setShowBadgeModal] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState<CommunityBadge | null>(null);
  const [roommateReliabilityScore, setRoommateReliabilityScore] = useState<RoommateReliabilityScore | null>(null);
  const [showReliabilityBreakdown, setShowReliabilityBreakdown] = useState(false);
  
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const targetUserId = userId || (route.params as { userId?: string })?.userId || currentUser?.id;
  
  // Get user data
  const userReliabilityScore = reliabilityScores.find(s => s.userId === targetUserId);
  const userBadges = communityBadges.filter(b => b.userId === targetUserId);
  const userVibeTags = vibeTags.filter(t => t.userId === targetUserId);
  const userRooms = roomListings.filter(r => r.userId === targetUserId);
  const userItems = marketplaceItems.filter(i => i.userId === targetUserId);
  
  const isCurrentUser = targetUserId === currentUser?.id;

  // Header action handlers
  const handleEditProfile = () => {
    navigation.navigate('UserAccount' as never);
  };
  const handleShareProfile = () => {
    Alert.alert('Share Profile', 'Profile link copied to clipboard.');
  };
  const handleSendMessage = () => {
    if (!targetUserId || isCurrentUser) return;
    
    // Navigate to messaging screen or create a new conversation
    Alert.alert(
      'Start Conversation',
      `Send a message to ${currentUser?.name || 'this user'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Send Message', 
          onPress: () => {
            // For now, show a success message
            // In a real app, this would navigate to a messaging screen
            Alert.alert('Success', 'Message sent! (Messaging feature coming soon)');
          }
        }
      ]
    );
  };

  // Calculate trust metrics when the screen loads
  useEffect(() => {
    if (targetUserId) {
      calculateTrustMetrics(targetUserId);
      calculateRoommateReliabilityScore();
    }
  }, [targetUserId, calculateTrustMetrics]);

  // Calculate roommate reliability score
  const calculateRoommateReliabilityScore = async () => {
    if (!targetUserId || isCurrentUser) return;
    
    try {
      const scoringService = RoommateReliabilityScoringService.getInstance();
      
      // Try to get cached score first
      let score = await scoringService.getReliabilityScore(targetUserId);
      
      // If no cached score or score is older than 7 days, calculate new one
      if (!score || (Date.now() - score.lastUpdated.getTime()) > 7 * 24 * 60 * 60 * 1000) {
        // Use demo data for testing - replace with real data from stores
        const demoData = DemoDataGenerator.generateCompleteDemoData(targetUserId);
        
        score = await scoringService.calculateReliabilityScore(
          targetUserId,
          demoData.expenses,
          demoData.chores,
          demoData.transactions,
          demoData.friends
        );
      }
      
      setRoommateReliabilityScore(score);
    } catch {
      // Failed to calculate reliability score
    }
  };

  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    profile: true,
    reliability: true,
    badges: true,
    vibes: true,
    activity: true,
    listings: true
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const getTrustScoreColor = (score: number) => {
    return EnhancedTrustMetricsService.getScoreColor(score);
  };

  const handleSendFriendRequest = () => {
    Alert.alert(
      'Send Friend Request',
      'Would you like to send a friend request?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Send Request', onPress: () => {
          Alert.alert('Success', 'Friend request sent!');
        }}
      ]
    );
  };

  const handleViewBadge = (badge: CommunityBadge) => {
    setSelectedBadge(badge);
    setShowBadgeModal(true);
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

  const renderProfileInfo = () => {
    if (!currentUser) return null;

    return (
      <Animated.View entering={FadeInUp}>
        <CollapsibleSectionHeader
          title="Profile Information"
          subtitle="Personal details and contact information"
          icon="person"
          isExpanded={expandedSections.profile}
          onToggle={() => toggleSection('profile')}
          color="#3B82F6"
        />
        
        {expandedSections.profile && (
          <View style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            marginHorizontal: 16,
            padding: 16,
            marginBottom: 16,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <View style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: colors.surfaceVariant,
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden'
              }}>
                {currentUser.profileImage ? (
                  <Image source={{ uri: currentUser.profileImage }} style={{ width: 64, height: 64 }} />
                ) : (
                  <Ionicons name="person" size={28} color={colors.textTertiary} />
                )}
              </View>
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                  {currentUser.name || 'Unnamed User'}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                  @{currentUser.name || currentUser.id?.slice(0, 6)}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {isCurrentUser ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Edit profile"
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 8,
                      backgroundColor: colors.surfaceVariant,
                      borderWidth: 1,
                      borderColor: colors.border,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6
                    }}
                    onPress={handleEditProfile}
                  >
                    <Ionicons name="create" size={16} color={colors.textPrimary} />
                    <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>Edit</Text>
                  </Pressable>
                ) : (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Send message"
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 8,
                        backgroundColor: colors.surfaceVariant,
                        borderWidth: 1,
                        borderColor: colors.border,
                        marginRight: 8
                      }}
                      onPress={handleSendMessage}
                    >
                      <Ionicons name="chatbubble" size={16} color={colors.textPrimary} />
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Share profile"
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 8,
                        backgroundColor: colors.surfaceVariant,
                        borderWidth: 1,
                        borderColor: colors.border
                      }}
                      onPress={handleShareProfile}
                    >
                      <Ionicons name="share-social" size={16} color={colors.textPrimary} />
                    </Pressable>
                  </>
                )}
              </View>
            </View>
            
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {currentUser?.phone && (
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 8,
                  paddingVertical: 8,
                  paddingHorizontal: 12,
                  marginBottom: 8,
                }}>
                  <Ionicons name="call" size={16} color="#10B981" />
                  <Text style={{
                    marginLeft: 8,
                    fontSize: 14,
                    color: colors.textPrimary
                  }}>
                    {currentUser.phone}
                  </Text>
                </View>
              )}
              
              {currentUser?.location && (
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 8,
                  paddingVertical: 8,
                  paddingHorizontal: 12,
                  marginBottom: 8,
                }}>
                  <Ionicons name="location" size={16} color="#10B981" />
                  <Text style={{
                    marginLeft: 8,
                    fontSize: 14,
                    color: colors.textPrimary
                  }}>
                    {currentUser.location}
                  </Text>
                </View>
              )}
              
              {currentUser?.useCase && currentUser.useCase !== 'personal' && (
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 8,
                  paddingVertical: 8,
                  paddingHorizontal: 12,
                  marginBottom: 8,
                }}>
                  <Ionicons name="people" size={16} color="#10B981" />
                  <Text style={{
                    marginLeft: 8,
                    fontSize: 14,
                    color: colors.textPrimary
                  }}>
                    {currentUser.useCase.charAt(0).toUpperCase() + currentUser.useCase.slice(1)} expenses
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}
      </Animated.View>
    );
  };

  const renderTrustScore = () => {
    if (!userReliabilityScore) {
      return (
        <Animated.View entering={FadeInUp}>
          <CollapsibleSectionHeader
            title="Trust Score"
            subtitle="Build trust by completing tasks and settling splits on time"
            icon="shield-checkmark"
            isExpanded={expandedSections.reliability}
            onToggle={() => toggleSection('reliability')}
            color={colors.border}
          />
          {expandedSections.reliability && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 20,
              marginBottom: 16,
              alignItems: 'center'
            }}>
              <Ionicons name="shield-outline" size={28} color={colors.textTertiary} />
              <Text style={{ marginTop: 8, color: colors.textSecondary }}>
                No trust data yet. Start using splits and chores.
              </Text>
            </View>
          )}
        </Animated.View>
      );
    }

    return (
      <Animated.View entering={FadeInUp}>
        <CollapsibleSectionHeader
          title="Trust Score"
          subtitle={`${userReliabilityScore.score}/100 - ${EnhancedTrustMetricsService.getTrustScoreInterpretation(userReliabilityScore.score)}`}
          icon="shield-checkmark"
          isExpanded={expandedSections.reliability}
          onToggle={() => toggleSection('reliability')}
          color={getTrustScoreColor(userReliabilityScore.score)}
        />
        
        {expandedSections.reliability && (
          <View style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            marginHorizontal: 16,
            padding: 16,
            marginBottom: 16,
          }}>
            {/* Main Trust Metrics */}
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
              <View style={{ flex: 1 }}>
                <BoldMetricCard
                  title="Split Bills"
                  value={userReliabilityScore.splitBillScore.toString()}
                  color={getTrustScoreColor(userReliabilityScore.splitBillScore)}
                  onPress={() => {/* Navigate to split bill history */}}
                />
              </View>
              <View style={{ flex: 1 }}>
                <BoldMetricCard
                  title="Chores"
                  value={userReliabilityScore.choreScore.toString()}
                  color={getTrustScoreColor(userReliabilityScore.choreScore)}
                  onPress={() => {/* Navigate to chore history */}}
                />
              </View>
            </View>
            
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
              <View style={{ flex: 1 }}>
                <BoldMetricCard
                  title="Verification"
                  value={userReliabilityScore.verificationScore.toString()}
                  color={getTrustScoreColor(userReliabilityScore.verificationScore)}
                  onPress={() => {/* Navigate to verification details */}}
                />
              </View>
              <View style={{ flex: 1 }}>
                <BoldMetricCard
                  title="Overall"
                  value={userReliabilityScore.score.toString()}
                  color={getTrustScoreColor(userReliabilityScore.score)}
                  onPress={() => {/* Navigate to detailed breakdown */}}
                />
              </View>
            </View>

            {/* Detailed Split Bill Metrics */}
            {userReliabilityScore.splitBillMetrics && (
              <View style={{ marginBottom: 16 }}>
                <Text style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: colors.textPrimary,
                  marginBottom: 8
                }}>
                  Split Bill Performance
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <View style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 16,
                    backgroundColor: colors.surfaceVariant,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {userReliabilityScore.splitBillMetrics.settlementTimeliness}% On Time
                    </Text>
                  </View>
                  <View style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 16,
                    backgroundColor: colors.surfaceVariant,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {userReliabilityScore.splitBillMetrics.averageSettlementDays} days avg
                    </Text>
                  </View>
                  <View style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 16,
                    backgroundColor: colors.surfaceVariant,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {userReliabilityScore.splitBillMetrics.groupParticipationLevel} participation
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Detailed Chore Metrics */}
            {userReliabilityScore.choreMetrics && (
              <View>
                <Text style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: colors.textPrimary,
                  marginBottom: 8
                }}>
                  Chore Performance
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <View style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 16,
                    backgroundColor: colors.surfaceVariant,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {userReliabilityScore.choreMetrics.completionRate}% Complete
                    </Text>
                  </View>
                  <View style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 16,
                    backgroundColor: colors.surfaceVariant,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {userReliabilityScore.choreMetrics.punctualityScore}% On Time
                    </Text>
                  </View>
                  <View style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 16,
                    backgroundColor: colors.surfaceVariant,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {userReliabilityScore.choreMetrics.qualityScore}% Quality
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </View>
        )}
      </Animated.View>
    );
  };

  const renderRoommateReliabilityScore = () => {
    if (!roommateReliabilityScore || isCurrentUser) return null;

    return (
      <Animated.View entering={FadeInUp}>
        <CollapsibleSectionHeader
          title="Roommate Reliability"
          subtitle={`${roommateReliabilityScore.breakdown.overallScore}/100 - ${roommateReliabilityScore.interpretation.description}`}
          icon="home"
          isExpanded={expandedSections.reliability}
          onToggle={() => toggleSection('reliability')}
          color={roommateReliabilityScore.interpretation.color}
        />
        
        {expandedSections.reliability && (
          <View style={{ marginHorizontal: 16, marginBottom: 16 }}>
            <ReliabilityScoreDisplay
              score={roommateReliabilityScore}
              size="medium"
              showBreakdown={showReliabilityBreakdown}
              onPress={() => setShowReliabilityBreakdown(!showReliabilityBreakdown)}
            />
          </View>
        )}
      </Animated.View>
    );
  };

  const renderBadges = () => {
    if (userBadges.length === 0) {
      return (
        <Animated.View entering={FadeInUp}>
          <CollapsibleSectionHeader
            title="Community Badges"
            subtitle="Earn badges by participating positively"
            icon="trophy"
            isExpanded={expandedSections.badges}
            onToggle={() => toggleSection('badges')}
            color="#F59E0B"
          />
          {expandedSections.badges && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 20,
              marginBottom: 16,
              alignItems: 'center'
            }}>
              <Ionicons name="trophy-outline" size={28} color={colors.textTertiary} />
              <Text style={{ marginTop: 8, color: colors.textSecondary }}>
                No badges yet. Join activities to earn some.
              </Text>
            </View>
          )}
        </Animated.View>
      );
    }

    return (
      <Animated.View entering={FadeInUp}>
        <CollapsibleSectionHeader
          title="Community Badges"
          subtitle={`${userBadges.length} badge${userBadges.length !== 1 ? 's' : ''} earned`}
          icon="trophy"
          isExpanded={expandedSections.badges}
          onToggle={() => toggleSection('badges')}
          color="#F59E0B"
        />
        
        {expandedSections.badges && (
          <View style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            marginHorizontal: 16,
            padding: 16,
            marginBottom: 16,
          }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {userBadges.map((badge) => (
                <Pressable
                  key={badge.id}
                  style={{
                    flex: 1,
                    minWidth: '45%',
                    padding: 16,
                    borderRadius: 12,
                    backgroundColor: colors.surfaceVariant,
                    borderWidth: 1,
                    borderColor: colors.border,
                    alignItems: 'center'
                  }}
                  onPress={() => handleViewBadge(badge)}
                >
                  <Ionicons name={badge.icon as keyof typeof Ionicons.glyphMap} size={24} color="#F59E0B" />
                  <Text style={{ 
                    fontSize: 14, 
                    fontWeight: '600', 
                    marginTop: 8,
                    color: colors.textPrimary,
                    textAlign: 'center'
                  }}>
                    {badge.name}
                  </Text>
                  <Text style={{ 
                    fontSize: 12, 
                    marginTop: 4,
                    color: colors.textSecondary,
                    textAlign: 'center'
                  }}>
                    {badge.description}
                  </Text>
                  <Text style={{ 
                    fontSize: 10, 
                    marginTop: 4,
                    color: colors.textTertiary
                  }}>
                    {badge.earnedAt.toLocaleDateString()}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </Animated.View>
    );
  };

  const renderVibeTags = () => {
    if (userVibeTags.length === 0) {
      return (
        <Animated.View entering={FadeInUp}>
          <CollapsibleSectionHeader
            title="Vibe Tags"
            subtitle="Let others know your style and strengths"
            icon="star"
            isExpanded={expandedSections.vibes}
            onToggle={() => toggleSection('vibes')}
            color="#8B5CF6"
          />
          {expandedSections.vibes && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 20,
              marginBottom: 16,
              alignItems: 'center'
            }}>
              <Ionicons name="star-outline" size={28} color={colors.textTertiary} />
              <Text style={{ marginTop: 8, color: colors.textSecondary }}>
                No vibe tags yet. Add a few to personalize your profile.
              </Text>
              {isCurrentUser && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Add vibe tag"
                  style={{
                    marginTop: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 8,
                    backgroundColor: colors.surfaceVariant,
                    borderWidth: 1,
                    borderColor: colors.border
                  }}
                  onPress={() => {
                    Alert.alert(
                      'Add Vibe Tag',
                      'What vibe best describes you?',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Fun', onPress: () => Alert.alert('Success', 'Added "Fun" vibe tag!') },
                        { text: 'Reliable', onPress: () => Alert.alert('Success', 'Added "Reliable" vibe tag!') },
                        { text: 'Creative', onPress: () => Alert.alert('Success', 'Added "Creative" vibe tag!') },
                        { text: 'Adventurous', onPress: () => Alert.alert('Success', 'Added "Adventurous" vibe tag!') },
                        { text: 'Custom', onPress: () => {
                          Alert.prompt(
                            'Custom Vibe',
                            'Enter your custom vibe tag:',
                            (text) => {
                              if (text && text.trim()) {
                                Alert.alert('Success', `Added "${text.trim()}" vibe tag!`);
                              }
                            }
                          );
                        }}
                      ]
                    );
                  }}
                >
                  <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>Add Vibe</Text>
                </Pressable>
              )}
            </View>
          )}
        </Animated.View>
      );
    }

    return (
      <Animated.View entering={FadeInUp}>
        <CollapsibleSectionHeader
          title="Vibe Tags"
          subtitle={`${userVibeTags.length} personality trait${userVibeTags.length !== 1 ? 's' : ''} verified`}
          icon="star"
          isExpanded={expandedSections.vibes}
          onToggle={() => toggleSection('vibes')}
          color="#8B5CF6"
        />
        
        {expandedSections.vibes && (
          <View style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            marginHorizontal: 16,
            padding: 16,
            marginBottom: 16,
          }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {userVibeTags.map((tag) => (
                <View
                  key={tag.id}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 16,
                    backgroundColor: colors.surfaceVariant,
                    borderWidth: 1,
                    borderColor: colors.border,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4
                  }}
                >
                  <Text style={{ 
                    fontSize: 14,
                    color: colors.textPrimary,
                    fontWeight: '500'
                  }}>
                    {tag.tag.replace('_', ' ')}
                  </Text>
                  {tag.isVerified && (
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                  )}
                  <Text style={{ 
                    fontSize: 12,
                    color: colors.textTertiary
                  }}>
                    {tag.verificationCount} verifications
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </Animated.View>
    );
  };

  const renderActivityStats = () => {
    if (!userReliabilityScore) return null;

    return (
      <Animated.View entering={FadeInUp}>
        <CollapsibleSectionHeader
          title="Shared Activity Statistics"
          subtitle="Track record in shared expenses and group tasks"
          icon="bar-chart"
          isExpanded={expandedSections.activity}
          onToggle={() => toggleSection('activity')}
          color="#10B981"
        />
        
        {expandedSections.activity && (
          <View style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            marginHorizontal: 16,
            padding: 16,
            marginBottom: 16,
          }}>
            {/* Split Bill Activity */}
            {userReliabilityScore.splitBillMetrics && (
              <View style={{ marginBottom: 16 }}>
                <Text style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: colors.textPrimary,
                  marginBottom: 12
                }}>
                  Split Bill Activity
                </Text>
                <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
                  <View style={{ flex: 1 }}>
                    <BoldMetricCard
                      title="Total Splits"
                      value={userReliabilityScore.splitBillMetrics.totalSplitExpenses.toString()}
                      icon="card"
                      color={colors.success}
                      onPress={() => {/* Navigate to split bill history */}}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <BoldMetricCard
                      title="On Time"
                      value={userReliabilityScore.splitBillMetrics.onTimeSettlements.toString()}
                      icon="time"
                      color={colors.success}
                      onPress={() => {/* Navigate to settlement history */}}
                    />
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <BoldMetricCard
                      title="Currencies"
                      value={userReliabilityScore.splitBillMetrics.currencyDiversity.toString()}
                      icon="globe"
                      color={colors.success}
                      onPress={() => {/* Navigate to currency details */}}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <BoldMetricCard
                      title="Dispute Rate"
                      value={`${100 - userReliabilityScore.splitBillMetrics.disputeResolutionRate}%`}
                      icon="shield-checkmark"
                      color={userReliabilityScore.splitBillMetrics.disputeResolutionRate > 90 ? colors.success : colors.warning}
                      onPress={() => {/* Navigate to dispute history */}}
                    />
                  </View>
                </View>
              </View>
            )}

            {/* Chore Activity */}
            {userReliabilityScore.choreMetrics && (
              <View>
                <Text style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: colors.textPrimary,
                  marginBottom: 12
                }}>
                  Group Task Activity
                </Text>
                <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
                  <View style={{ flex: 1 }}>
                    <BoldMetricCard
                      title="Total Tasks"
                      value={userReliabilityScore.choreMetrics.totalGroupChores.toString()}
                      icon="list"
                      color={colors.success}
                      onPress={() => {/* Navigate to chore history */}}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <BoldMetricCard
                      title="Completed"
                      value={userReliabilityScore.choreMetrics.completedGroupChores.toString()}
                      icon="checkmark-circle"
                      color={colors.success}
                      onPress={() => {/* Navigate to completed chores */}}
                    />
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <BoldMetricCard
                      title="Grab Tasks"
                      value={`${userReliabilityScore.choreMetrics.grabTaskParticipation}%`}
                      icon="hand-left"
                      color={colors.success}
                      onPress={() => {/* Navigate to grab task history */}}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <BoldMetricCard
                      title="Initiative"
                      value={`${userReliabilityScore.choreMetrics.initiativeRate}%`}
                      icon="bulb"
                      color={colors.success}
                      onPress={() => {/* Navigate to initiative details */}}
                    />
                  </View>
                </View>
              </View>
            )}
          </View>
        )}
      </Animated.View>
    );
  };

  const renderListings = () => {
    const hasRooms = userRooms.length > 0;
    const hasItems = userItems.length > 0;

    return (
      <Animated.View entering={FadeInUp}>
        <CollapsibleSectionHeader
          title="Active Listings"
          subtitle={`${userRooms.length + userItems.length} active listing${(userRooms.length + userItems.length) !== 1 ? 's' : ''}`}
          icon="list"
          isExpanded={expandedSections.listings}
          onToggle={() => toggleSection('listings')}
          color="#EF4444"
        />
        
        {expandedSections.listings && (
          <View style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            marginHorizontal: 16,
            padding: 16,
            marginBottom: 16,
          }}>
            {!hasRooms && !hasItems ? (
              <View style={{ paddingVertical: 32, alignItems: 'center' }}>
                <View style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: colors.surfaceVariant,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 16,
                }}>
                  <Ionicons name="list-outline" size={24} color={colors.textTertiary} />
                </View>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: colors.textPrimary,
                  marginBottom: 8
                }}>
                  No Active Listings
                </Text>
                <Text style={{
                  fontSize: 12,
                  color: colors.textSecondary,
                  textAlign: 'center'
                }}>
                  This user hasn't posted any listings yet
                </Text>
              </View>
            ) : (
              <>
                {hasRooms && (
                  <View style={{ marginBottom: 16 }}>
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: colors.textPrimary,
                      marginBottom: 12
                    }}>
                      Rooms ({userRooms.length})
                    </Text>
                    {userRooms.slice(0, 2).map((room) => (
                      <View key={room.id} style={{
                        padding: 12,
                        borderRadius: 8,
                        backgroundColor: colors.surfaceVariant,
                        marginBottom: 8,
                      }}>
                        <Text style={{
                          fontSize: 14,
                          fontWeight: '600',
                          color: colors.textPrimary,
                          marginBottom: 4
                        }}>
                          {room.title}
                        </Text>
                        <Text style={{
                          fontSize: 16,
                          fontWeight: 'bold',
                          color: '#10B981',
                          marginBottom: 4
                        }}>
                          ${room.rent}/month
                        </Text>
                        <Text style={{
                          fontSize: 12,
                          color: colors.textSecondary
                        }}>
                          {room.city}, {room.state}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
                
                {hasItems && (
                  <View>
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: colors.textPrimary,
                      marginBottom: 12
                    }}>
                      Marketplace Items ({userItems.length})
                    </Text>
                    {userItems.slice(0, 2).map((item) => (
                      <View key={item.id} style={{
                        padding: 12,
                        borderRadius: 8,
                        backgroundColor: colors.surfaceVariant,
                        marginBottom: 8,
                      }}>
                        <Text style={{
                          fontSize: 14,
                          fontWeight: '600',
                          color: colors.textPrimary,
                          marginBottom: 4
                        }}>
                          {item.title}
                        </Text>
                        <Text style={{
                          fontSize: 16,
                          fontWeight: 'bold',
                          color: '#10B981',
                          marginBottom: 4
                        }}>
                          ${item.price}
                        </Text>
                        <Text style={{
                          fontSize: 12,
                          color: colors.textSecondary
                        }}>
                          {item.city}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </>
            )}
          </View>
        )}
      </Animated.View>
    );
  };

  return (
    <View style={{ 
      flex: 1, 
      backgroundColor: isDark ? "#111827" : "#F3F4F6"
    }}>
      {/* Unified TopBar */}
      <TopBar
        variant="screen"
        title={isCurrentUser ? 'My Profile' : 'User Profile'}
        showBack={true}
        showSettings={isCurrentUser}
        showProfile={false}
        showNotifications={false}
        rightIcon={!isCurrentUser ? "person-add" : undefined}
        onRightPress={!isCurrentUser ? handleSendFriendRequest : undefined}
      />

      {/* Tab Navigation */}
      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 8, padding: 4 }}>
          <Pressable
            style={{
              flex: 1,
              paddingVertical: 8,
              alignItems: 'center',
              borderRadius: 6,
              backgroundColor: selectedTab === 'overview' ? 'rgba(255,255,255,0.2)' : 'transparent',
            }}
            onPress={() => setSelectedTab('overview')}
          >
            <Text style={{ 
              fontSize: 14,
              fontWeight: '600',
              color: 'white'
            }}>
              Overview
            </Text>
          </Pressable>
          <Pressable
            style={{
              flex: 1,
              paddingVertical: 8,
              alignItems: 'center',
              borderRadius: 6,
              backgroundColor: selectedTab === 'activity' ? 'rgba(255,255,255,0.2)' : 'transparent',
            }}
            onPress={() => setSelectedTab('activity')}
          >
            <Text style={{ 
              fontSize: 14,
              fontWeight: '600',
              color: 'white'
            }}>
              Activity
            </Text>
          </Pressable>
          <Pressable
            style={{
              flex: 1,
              paddingVertical: 8,
              alignItems: 'center',
              borderRadius: 6,
              backgroundColor: selectedTab === 'listings' ? 'rgba(255,255,255,0.2)' : 'transparent',
            }}
            onPress={() => setSelectedTab('listings')}
          >
            <Text style={{ 
              fontSize: 14,
              fontWeight: '600',
              color: 'white'
            }}>
              Listings
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Content */}
      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {selectedTab === 'overview' && (
          <>
            {renderProfileInfo()}
            {renderTrustScore()}
            {renderRoommateReliabilityScore()}
            {renderBadges()}
            {renderVibeTags()}
          </>
        )}

        {selectedTab === 'activity' && (
          <>
            {renderActivityStats()}
          </>
        )}

        {selectedTab === 'listings' && (
          <>
            {renderListings()}
          </>
        )}
      </ScrollView>

      {/* Badge Modal */}
      <Modal
        visible={showBadgeModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: 50 }}>
          <View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: 20,
            paddingVertical: 16,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
          }}>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary
            }}>
              Badge Details
            </Text>
            <Pressable onPress={() => setShowBadgeModal(false)}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </Pressable>
          </View>
          
          {selectedBadge && (
            <View style={{ flex: 1, padding: 20 }}>
              <View style={{ alignItems: 'center', marginBottom: 24 }}>
                <Ionicons name={selectedBadge.icon as keyof typeof Ionicons.glyphMap} size={48} color="#F59E0B" />
                <Text style={{
                  fontSize: 24,
                  fontWeight: 'bold',
                  marginTop: 12,
                  marginBottom: 8,
                  color: colors.textPrimary
                }}>
                  {selectedBadge.name}
                </Text>
                <Text style={{
                  fontSize: 16,
                  textAlign: 'center',
                  lineHeight: 24,
                  color: colors.textSecondary
                }}>
                  {selectedBadge.description}
                </Text>
              </View>
              
              <View style={{ gap: 16 }}>
                <View style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 12,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                }}>
                  <Text style={{
                    fontSize: 16,
                    color: colors.textSecondary
                  }}>
                    Type
                  </Text>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: colors.textPrimary,
                    textTransform: 'capitalize'
                  }}>
                    {selectedBadge.type}
                  </Text>
                </View>
                <View style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 12,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                }}>
                  <Text style={{
                    fontSize: 16,
                    color: colors.textSecondary
                  }}>
                    Earned
                  </Text>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: colors.textPrimary
                  }}>
                    {selectedBadge.earnedAt.toLocaleDateString()}
                  </Text>
                </View>
                <View style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 12,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                }}>
                  <Text style={{
                    fontSize: 16,
                    color: colors.textSecondary
                  }}>
                    Status
                  </Text>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: selectedBadge.isActive ? '#10B981' : '#EF4444'
                  }}>
                    {selectedBadge.isActive ? 'Active' : 'Inactive'}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}