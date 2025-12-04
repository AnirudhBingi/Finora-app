import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Alert,
  RefreshControl,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../../components/TopBar';
import { useTheme } from '../../context/ThemeContext';
import { useUserStore } from '../../state/useUserStore';
import { RoommateSearch } from '../../types';
import { UnifiedCommunityService } from '../../services/UnifiedCommunityService';
import { BoldCard, BoldActionButton } from '../../components/UIComponents';
import { handleContactAction, handleShareAction, handleReportAction, createShareContent, getContactInfo } from '../../utils/detailScreenUtils';
import { RoommateReliabilityScoringService, RoommateReliabilityScore } from '../../services/RoommateReliabilityScoringService';
import ReliabilityScoreDisplay from '../../components/ReliabilityScoreDisplay';
import { DemoDataGenerator } from '../../utils/demoDataGenerator';
import { formatPostDate } from '../../utils/dateUtils';

// Removed unused width variable

type NavigationProp = NativeStackNavigationProp<any>;
type RoommateSearchDetailRouteProp = RouteProp<any, 'RoommateSearchDetail'>;

interface RoommateSearchDetailScreenProps {
  navigation: NavigationProp;
  route: RoommateSearchDetailRouteProp;
}

export default function RoommateSearchDetailScreen({ navigation, route }: RoommateSearchDetailScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { currentUser } = useUserStore();
  const [roommate, setRoommate] = useState<RoommateSearch | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [reliabilityScore, setReliabilityScore] = useState<RoommateReliabilityScore | null>(null);
  const [showReliabilityBreakdown, setShowReliabilityBreakdown] = useState(false);

  const { searchId } = route.params || {};

  useEffect(() => {
    loadRoommateDetails();
  }, [searchId]);

  const loadRoommateDetails = async () => {
    try {
      setIsLoading(true);
      const communityService = UnifiedCommunityService.getInstance();
      
      // Load roommate details
      const roommateData = await communityService.getRoommateSearch(searchId);
      setRoommate(roommateData);
      
      // Check if user has saved this search
      if (currentUser) {
        setIsSaved(false); // RoommateSearch doesn't have userSaved property
      }
      
      // Calculate reliability score for this roommate
      await calculateReliabilityScore(roommateData.userId);
    } catch (error) {
      Alert.alert('Error', 'Failed to load roommate details');
    } finally {
      setIsLoading(false);
    }
  };

  const calculateReliabilityScore = async (userId: string) => {
    try {
      const scoringService = RoommateReliabilityScoringService.getInstance();
      
      // Try to get cached score first
      let score = await scoringService.getReliabilityScore(userId);
      
      // If no cached score or score is older than 7 days, calculate new one
      if (!score || (Date.now() - score.lastUpdated.getTime()) > 7 * 24 * 60 * 60 * 1000) {
        // Use demo data for testing - replace with real data from stores
        const demoData = DemoDataGenerator.generateCompleteDemoData(userId);
        
        score = await scoringService.calculateReliabilityScore(
          userId,
          demoData.expenses,
          demoData.chores,
          demoData.transactions,
          demoData.friends
        );
      }
      
      setReliabilityScore(score);
    } catch (error) {
      // Handle error silently for reliability score calculation
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadRoommateDetails();
    setRefreshing(false);
  };

  const handleLike = async () => {
    if (!roommate || !currentUser) return;
    
    // Like functionality not available for RoommateSearch
    Alert.alert('Info', 'Like functionality not available for roommate searches');
  };

  const handleSave = async () => {
    if (!roommate || !currentUser) return;
    
    try {
      const communityService = UnifiedCommunityService.getInstance();
      const newSavedState = !isSaved;
      
      if (newSavedState) {
        await communityService.saveRoommateSearch(searchId, currentUser.id);
      } else {
        await communityService.unsaveRoommateSearch(searchId, currentUser.id);
      }
      
      setIsSaved(newSavedState);
    } catch (error) {
      Alert.alert('Error', 'Failed to update save status');
    }
  };

  const handleContact = async () => {
    if (!roommate || !currentUser) return;
    
    try {
      const contactInfo = await getContactInfo(roommate.userId);
      if (contactInfo) {
        await handleContactAction(contactInfo, currentUser.name || 'Anonymous');
      } else {
        Alert.alert('Error', 'Unable to get roommate contact information');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to get contact information');
    }
  };

  const handleShare = async () => {
    if (!roommate) return;
    
    try {
      const shareData = createShareContent(
        'roommate',
        roommate.id,
        roommate.title,
        roommate.description,
        undefined // RoommateSearch doesn't have photos property
      );
      await handleShareAction(shareData);
    } catch (error) {
      Alert.alert('Error', 'Failed to share roommate profile');
    }
  };

  const handleReport = async () => {
    if (!roommate || !currentUser) return;
    
    try {
      await handleReportAction(
        roommate.id,
        'roommate',
        roommate.title,
        currentUser.id,
        currentUser.name || 'Anonymous'
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to report roommate profile');
    }
  };

  const renderImageGallery = () => {
    // RoommateSearch doesn't have photos property
    // This would need to be implemented separately if photo support is needed
    return null;
  };

  const renderLifestylePreferences = () => {
    if (!roommate?.lifestyleTags || roommate.lifestyleTags.length === 0) return null;
    
    return (
      <View style={{ marginBottom: 16 }}>
        <Text style={{
          fontSize: 18,
          fontWeight: '600',
          color: colors.textPrimary,
          marginBottom: 12,
        }}>
          Lifestyle Preferences
        </Text>
        
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {roommate.lifestyleTags.map((tag, index) => (
            <View key={index} style={{
              backgroundColor: colors.primary + '20',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 16,
            }}>
              <Text style={{
                fontSize: 12,
                color: colors.primary,
                fontWeight: '500',
              }}>
                {tag}
              </Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderReliabilityScore = () => {
    if (!reliabilityScore) return null;

    return (
      <View style={{
        backgroundColor: colors.surface,
        padding: 16,
        borderRadius: 12,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: colors.border,
      }}>
        <Text style={{
          fontSize: 18,
          fontWeight: '600',
          color: colors.textPrimary,
          marginBottom: 12,
        }}>
          Roommate Reliability Score
        </Text>
        
        <ReliabilityScoreDisplay
          score={reliabilityScore}
          size="small"
          showBreakdown={showReliabilityBreakdown}
          onPress={() => setShowReliabilityBreakdown(!showReliabilityBreakdown)}
        />
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={{
        flex: 1,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
      }}>
        <Text style={{ color: colors.textPrimary }}>Loading profile...</Text>
      </View>
    );
  }

  if (!roommate) {
    return (
      <View style={{
        flex: 1,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
      }}>
        <Ionicons name="person-outline" size={64} color={colors.textSecondary} />
        <Text style={{
          fontSize: 18,
          color: colors.textSecondary,
          marginTop: 16,
        }}>
          Profile not found
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar
        variant="screen"
        title="Roommate Profile"
        showBack={true}
        showSettings={true}
        showProfile={false}
        showNotifications={false}
      />

      <ScrollView
        style={{ flex: 1 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Images */}
        {renderImageGallery()}

        {/* Profile Content */}
        <BoldCard color={colors.surface} style={{ margin: 16, marginBottom: 0 }}>
          {/* Profile Info */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <View style={{
              width: 50,
              height: 50,
              borderRadius: 25,
              backgroundColor: colors.primary,
              marginRight: 12,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Ionicons name="person" size={24} color="white" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: colors.textPrimary,
              }}>
                {roommate.userName}
              </Text>
              <Text style={{
                fontSize: 12,
                color: colors.textSecondary,
              }}>
                {formatPostDate(roommate.createdAt)}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <Ionicons name="star" size={12} color="#F59E0B" />
                <Text style={{
                  fontSize: 12,
                  color: colors.textSecondary,
                  marginLeft: 4,
                }}>
                  {roommate.userReliabilityScore?.toFixed(1) || 'New user'}
                </Text>
              </View>
            </View>
          </View>

          {/* Profile Title */}
          <Text style={{
            fontSize: 24,
            fontWeight: '700',
            color: colors.textPrimary,
            marginBottom: 8,
          }}>
            {roommate.title}
          </Text>

          {/* Budget */}
          <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 16 }}>
            <Text style={{
              fontSize: 20,
              fontWeight: '600',
              color: colors.primary,
            }}>
              ${roommate.budget.min}-${roommate.budget.max}
            </Text>
            <Text style={{
              fontSize: 16,
              color: colors.textSecondary,
              marginLeft: 4,
            }}>
              /month budget
            </Text>
          </View>

          {/* Profile Description */}
          <Text style={{
            fontSize: 16,
            color: colors.textPrimary,
            lineHeight: 24,
            marginBottom: 16,
          }}>
            {roommate.description}
          </Text>

          {/* Profile Details */}
          <View style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 12,
            }}>
              About Me
            </Text>
            
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <View style={{
                backgroundColor: colors.primary + '20',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
              }}>
                <Text style={{
                  fontSize: 12,
                  color: colors.primary,
                  fontWeight: '500',
                }}>
                  Budget: {roommate.budget.min}-{roommate.budget.max} {roommate.budget.currency}
                </Text>
              </View>
              
              <View style={{
                backgroundColor: colors.success + '20',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
              }}>
                <Text style={{
                  fontSize: 12,
                  color: colors.success,
                  fontWeight: '500',
                }}>
                  {roommate.leaseTerm.replace('_', ' ')}
                </Text>
              </View>
              
              <View style={{
                backgroundColor: colors.warning + '20',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
              }}>
                <Text style={{
                  fontSize: 12,
                  color: colors.warning,
                  fontWeight: '500',
                }}>
                  {roommate.roommateCount} roommates
                </Text>
              </View>
            </View>
          </View>

          {/* Reliability Score */}
          {renderReliabilityScore()}

          {/* Lifestyle Preferences */}
          {renderLifestylePreferences()}

          {/* Location */}
          {roommate.preferredCities && roommate.preferredCities.length > 0 && (
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 16,
            }}>
              <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
              <Text style={{
                fontSize: 14,
                color: colors.textSecondary,
                marginLeft: 6,
              }}>
                {roommate.preferredCities.join(', ')}
              </Text>
            </View>
          )}

          {/* Engagement Stats - RoommateSearch doesn't have views/shares */}
          <View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: 16,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
            }}>
              Posted {formatPostDate(roommate.createdAt)}
            </Text>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
            }}>
              Status: {roommate.status}
            </Text>
          </View>
        </BoldCard>
      </ScrollView>

      {/* Action Buttons */}
      <View style={{
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        paddingHorizontal: 16,
        paddingVertical: 12,
        paddingBottom: Math.max(insets.bottom, 12),
      }}>
        {/* Action Buttons with Better Visual Design */}
        <View style={{ 
          flexDirection: 'row', 
          gap: 8,
          marginBottom: 16,
          paddingHorizontal: 4
        }}>
          {/* Like Button */}
          <Pressable
            onPress={handleLike}
            style={{
              flex: 1,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 8,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons 
              name="heart-outline" 
              size={20} 
              color={colors.textSecondary} 
            />
            <Text style={{
              fontSize: 11,
              color: colors.textSecondary,
              fontWeight: '500',
              marginTop: 4,
            }}>
              Like
            </Text>
          </Pressable>

          {/* Save Button */}
          <Pressable
            onPress={handleSave}
            style={{
              flex: 1,
              backgroundColor: isSaved ? colors.success + '20' : colors.surface,
              borderWidth: 1,
              borderColor: isSaved ? colors.success : colors.border,
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 8,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons 
              name={isSaved ? 'bookmark' : 'bookmark-outline'} 
              size={20} 
              color={isSaved ? colors.success : colors.textSecondary} 
            />
            <Text style={{
              fontSize: 11,
              color: isSaved ? colors.success : colors.textSecondary,
              fontWeight: '500',
              marginTop: 4,
            }}>
              {isSaved ? 'Saved' : 'Save'}
            </Text>
          </Pressable>

          {/* Share Button */}
          <Pressable
            onPress={handleShare}
            style={{
              flex: 1,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 8,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons 
              name="share-outline" 
              size={20} 
              color={colors.textSecondary} 
            />
            <Text style={{
              fontSize: 11,
              color: colors.textSecondary,
              fontWeight: '500',
              marginTop: 4,
            }}>
              Share
            </Text>
          </Pressable>

          {/* Report Button */}
          <Pressable
            onPress={handleReport}
            style={{
              flex: 1,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 8,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons 
              name="flag-outline" 
              size={20} 
              color={colors.textSecondary} 
            />
            <Text style={{
              fontSize: 11,
              color: colors.textSecondary,
              fontWeight: '500',
              marginTop: 4,
            }}>
              Report
            </Text>
          </Pressable>
        </View>
        
        {/* Message Button */}
        <BoldActionButton
          title="Message"
          icon="chatbubble-outline"
          variant="primary"
          size="medium"
          onPress={handleContact}
        />
      </View>
    </View>
  );
}
