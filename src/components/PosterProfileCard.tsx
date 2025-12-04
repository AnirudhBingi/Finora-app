import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Image, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { BoldCard } from './UIComponents';

interface PosterProfileCardProps {
  userId: string;
  userName: string;
  userProfilePicture?: string;
  userReliabilityScore?: number;
  isVerified?: boolean;
  isPremium?: boolean;
  showMutualFriends?: boolean;
  showResponseTime?: boolean;
  responseTime?: string;
  memberSince?: Date;
  onViewProfile?: () => void;
  onMessage?: () => void;
}

export default function PosterProfileCard({
  userId,
  userName,
  userProfilePicture,
  userReliabilityScore = 0,
  isVerified = false,
  isPremium = false,
  showMutualFriends = true,
  showResponseTime = false,
  responseTime,
  memberSince,
  onViewProfile,
  onMessage,
}: PosterProfileCardProps) {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { currentUser } = useProfileStore();
  const { friends, friendRequests } = useFriendsStore();
  
  // Calculate mutual friends
  const [mutualFriends, setMutualFriends] = useState<any[]>([]);
  
  useEffect(() => {
    if (showMutualFriends && userId && currentUser && userId !== currentUser.id) {
      // Get target user's friend IDs
      const targetUserFriendIds = friendRequests
        .filter((fr: any) => 
          (fr.fromUserId === userId || fr.toUserId === userId) && 
          fr.status === 'accepted'
        )
        .map((fr: any) => fr.fromUserId === userId ? fr.toUserId : fr.fromUserId);
      
      // Find mutual friends
      const mutual = friends.filter(friend => targetUserFriendIds.includes(friend.id));
      setMutualFriends(mutual);
    }
  }, [userId, currentUser, friends, friendRequests, showMutualFriends]);

  const handleViewProfile = () => {
    if (onViewProfile) {
      onViewProfile();
    } else {
      try {
        (navigation as any).navigate('UserProfile', { userId });
      } catch (error) {
        Alert.alert('Error', 'Unable to open profile');
      }
    }
  };

  const handleMessage = () => {
    if (onMessage) {
      onMessage();
    } else {
      try {
        (navigation as any).navigate('Chat', { otherUserId: userId });
      } catch (error) {
        Alert.alert('Error', 'Unable to open chat');
      }
    }
  };

  const getTrustScoreColor = (score: number) => {
    if (score >= 80) return '#10B981'; // Green - Excellent
    if (score >= 60) return '#3B82F6'; // Blue - Good
    if (score >= 40) return '#F59E0B'; // Orange - Fair
    return '#EF4444'; // Red - Poor
  };

  const getTrustScoreLabel = (score: number) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Building';
  };

  return (
    <Animated.View entering={FadeInUp}>
      <BoldCard color={colors.surface} style={{ margin: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {/* Profile Picture - Tappable */}
          <Pressable onPress={handleViewProfile}>
            <View style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 16,
              overflow: 'hidden',
              borderWidth: 2,
              borderColor: getTrustScoreColor(userReliabilityScore)
            }}>
              {userProfilePicture ? (
                <Image 
                  source={{ uri: userProfilePicture }} 
                  style={{ width: 64, height: 64 }} 
                />
              ) : (
                <Text style={{ 
                  color: '#FFFFFF', 
                  fontSize: 24, 
                  fontWeight: 'bold' 
                }}>
                  {userName?.charAt(0).toUpperCase() || 'U'}
                </Text>
              )}
            </View>
          </Pressable>

          {/* User Info - Tappable */}
          <Pressable onPress={handleViewProfile} style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Text style={{ 
                fontSize: 16, 
                fontWeight: '700', 
                color: colors.textPrimary 
              }}>
                {userName}
              </Text>
              
              {/* Verification Badge */}
              {isVerified && (
                <View style={{
                  backgroundColor: '#10B981',
                  borderRadius: 10,
                  padding: 2
                }}>
                  <Ionicons name="checkmark-circle" size={14} color="white" />
                </View>
              )}
              
              {/* Premium Badge */}
              {isPremium && (
                <View style={{
                  backgroundColor: '#8B5CF6',
                  borderRadius: 10,
                  padding: 2
                }}>
                  <Ionicons name="star" size={14} color="white" />
                </View>
              )}
            </View>

            {/* Trust Score */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
              <View style={{
                backgroundColor: getTrustScoreColor(userReliabilityScore) + '20',
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 8,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4
              }}>
                <Ionicons name="shield-checkmark" size={12} color={getTrustScoreColor(userReliabilityScore)} />
                <Text style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: getTrustScoreColor(userReliabilityScore)
                }}>
                  {userReliabilityScore}/100 · {getTrustScoreLabel(userReliabilityScore)}
                </Text>
              </View>
            </View>

            {/* Mutual Friends */}
            {showMutualFriends && mutualFriends.length > 0 && (
              <Pressable
                onPress={() => Alert.alert(
                  'Mutual Friends',
                  mutualFriends.map(f => f.name).join(', ')
                )}
                style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}
              >
                <Ionicons name="people" size={12} color={colors.accent} />
                <Text style={{
                  fontSize: 11,
                  color: colors.accent,
                  marginLeft: 4,
                  fontWeight: '600'
                }}>
                  {mutualFriends.length} mutual friend{mutualFriends.length !== 1 ? 's' : ''}
                </Text>
              </Pressable>
            )}

            {/* Response Time */}
            {showResponseTime && responseTime && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="time-outline" size={12} color={colors.textSecondary} />
                <Text style={{
                  fontSize: 11,
                  color: colors.textSecondary,
                  marginLeft: 4
                }}>
                  Responds in {responseTime}
                </Text>
              </View>
            )}

            {/* Member Since */}
            {memberSince && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                <Ionicons name="calendar-outline" size={12} color={colors.textTertiary} />
                <Text style={{
                  fontSize: 11,
                  color: colors.textTertiary,
                  marginLeft: 4
                }}>
                  Member since {new Date(memberSince).getFullYear()}
                </Text>
              </View>
            )}
          </Pressable>
        </View>

        {/* Action Buttons */}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
          <Pressable
            onPress={handleViewProfile}
            style={{
              flex: 1,
              backgroundColor: colors.primary,
              paddingVertical: 10,
              paddingHorizontal: 16,
              borderRadius: 10,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6
            }}
          >
            <Ionicons name="person-outline" size={16} color="white" />
            <Text style={{ 
              color: 'white', 
              fontWeight: '600', 
              fontSize: 13 
            }}>
              View Profile
            </Text>
          </Pressable>

          <Pressable
            onPress={handleMessage}
            style={{
              flex: 1,
              backgroundColor: colors.accent,
              paddingVertical: 10,
              paddingHorizontal: 16,
              borderRadius: 10,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6
            }}
          >
            <Ionicons name="chatbubble-outline" size={16} color="white" />
            <Text style={{ 
              color: 'white', 
              fontWeight: '600', 
              fontSize: 13 
            }}>
              Message
            </Text>
          </Pressable>
        </View>
      </BoldCard>
    </Animated.View>
  );
}

