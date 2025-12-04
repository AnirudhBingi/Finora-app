import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, Pressable, Alert } from 'react-native';
import PeoplePicker from '../components/PeoplePicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { RideShare } from '../types';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';
import { BoldCard, BoldActionButton, BoldQuickActionGrid } from '../components/UIComponents';
import TopBar from '../components/TopBar';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Theme-aware color system - using Bold Design System

const RIDE_TEMPLATES = [
  { title: 'Airport Pickup/Drop', icon: '✈️', distance: 25, rate: 0.60 },
  { title: 'Grocery Run', icon: '🛒', distance: 8, rate: 0.50 },
  { title: 'Campus Commute', icon: '🎓', distance: 12, rate: 0.45 },
  { title: 'Mall/Shopping', icon: '🏬', distance: 15, rate: 0.55 },
  { title: 'Doctor Visit', icon: '🏥', distance: 10, rate: 0.50 },
  { title: 'Custom Ride', icon: '🚗', distance: 0, rate: 0.50 }
];

export default function CreateRideScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { currentUser, friends } = useUserStore();
  const { addExpense } = useExpenseStore();
  const { colors, isDark } = useTheme();
  
  const [rideDescription, setRideDescription] = useState('');
  const [selectedPassengers, setSelectedPassengers] = useState<string[]>([]);
  const [showPeoplePicker, setShowPeoplePicker] = useState(false);
  const [costType, setCostType] = useState<'fixed' | 'per_mile'>('per_mile');
  const [fixedCost, setFixedCost] = useState('');
  const [distance, setDistance] = useState('');
  const [perMileRate, setPerMileRate] = useState('0.50');
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);

  const userId = currentUser?.id || '';
  const totalCost = costType === 'fixed' 
    ? parseFloat(fixedCost || '0') 
    : parseFloat(distance || '0') * parseFloat(perMileRate || '0');
  const costPerPerson = selectedPassengers.length > 0 ? totalCost / selectedPassengers.length : 0;

  const handleTemplateSelect = (template: typeof RIDE_TEMPLATES[0]) => {
    setRideDescription(template.title);
    setSelectedTemplate(template.title);
    if (template.distance > 0) {
      setDistance(template.distance.toString());
      setPerMileRate(template.rate.toString());
      setCostType('per_mile');
    }
  };

  const togglePassenger = (friendId: string) => {
    setSelectedPassengers(prev => 
      prev.includes(friendId) 
        ? prev.filter(id => id !== friendId)
        : [...prev, friendId]
    );
  };

  const handleSaveRide = async () => {
    try {
      if (!rideDescription.trim()) {
        Alert.alert('Error', 'Please enter a ride description');
        return;
      }

      if (selectedPassengers.length === 0) {
        Alert.alert('Error', 'Please select at least one passenger');
        return;
      }

      if (totalCost <= 0) {
        Alert.alert('Error', 'Please enter a valid cost or distance');
        return;
      }

      if (costType === 'per_mile' && (!distance || parseFloat(distance) <= 0)) {
        Alert.alert('Error', 'Please enter a valid distance');
        return;
      }

      if (costType === 'fixed' && (!fixedCost || parseFloat(fixedCost) <= 0)) {
        Alert.alert('Error', 'Please enter a valid fixed cost');
        return;
      }

      // Resolve valid passenger IDs against friends list
      const friendIds = new Set((friends || []).map(f => f.id));
      const validPassengerIds = selectedPassengers.filter(id => id && friendIds.has(id));

      if (validPassengerIds.length === 0) {
        Alert.alert('Error', 'Please select at least one valid passenger');
        return;
      }

      // Ensure the creator is included in the split
      const splitBetween = Array.from(new Set([userId, ...validPassengerIds]));

      // Create the ride expense with enhanced validation
      const rideExpense = {
        id: Date.now().toString(),
        title: `🚗 ${rideDescription}`,
        description: `Ride expense - ${costType === 'fixed' ? `$${totalCost.toFixed(2)} total` : `${distance} miles @ $${perMileRate}/mile`}`,
        amount: totalCost,
        currency: 'USD',
        category: 'transportation',
        paidBy: userId,
        splitBetween,
        date: new Date(),
        createdAt: new Date(),
        isDraft: false,
        isRideShare: true,
        rideDetails: {
          type: costType,
          distance: costType === 'per_mile' ? parseFloat(distance) : undefined,
          rate: costType === 'per_mile' ? parseFloat(perMileRate) : undefined,
        }
      };

      await addExpense(rideExpense);

      // Send split request notifications to passengers
      try {
        const { NotificationService } = await import('../services/notificationService');
        const creatorName = currentUser?.name || 'Someone';
        const yourShare = totalCost / splitBetween.length;

        await Promise.all(
          splitBetween
            .filter(id => id !== userId)
            .map(async (passengerId) => {
              await NotificationService.sendSplitRequestNotification(
                passengerId,
                creatorName,
                rideExpense.title,
                totalCost,
                yourShare,
                rideExpense.id
              );
            })
        );
      } catch (notifErr) {
        // Non-blocking
        console.warn('Split notification failed:', notifErr);
      }

      Alert.alert(
        'Ride Logged Successfully!',
        `${rideDescription} - $${totalCost.toFixed(2)} split between ${splitBetween.length} participant${splitBetween.length > 1 ? 's' : ''}`,
        [
          {
            text: 'View Expenses',
            onPress: () => navigation.navigate('MainTabs')
          },
          {
            text: 'Add Another',
            onPress: () => {
              setRideDescription('');
              setSelectedPassengers([]);
              setFixedCost('');
              setDistance('');
              setSelectedTemplate(null);
            }
          },
          {
            text: 'Done',
            onPress: () => navigation.goBack()
          }
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to create ride. Please try again.');
    }
  };

  return (
    <View 
      style={{ 
        flex: 1, 
        backgroundColor: isDark ? "#111827" : "#F3F4F6"
      }}
    >
      <TopBar
        variant="finance"
        title="Create Ride"
        subtitle="Split your ride costs"
        showBack={true}
        showSettings={false}
        showProfile={false}
        showNotifications={false}
      />
      <ScrollView 
        style={{ flex: 1 }} 
        contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
      >

        {/* Quick Templates */}
        <Animated.View 
          entering={FadeInUp.delay(100)}
          style={{ marginBottom: 24 }}
        >
          <Text style={{ 
            fontSize: 18, 
            fontWeight: "700", 
            marginBottom: 16,
            color: isDark ? "#FFFFFF" : "#111827" 
          }}>
            Quick Templates
          </Text>
          <BoldCard variant="primary" style={{ marginBottom: 16 }}>
            <BoldQuickActionGrid
              actions={RIDE_TEMPLATES.map((template) => ({
                title: template.title,
                subtitle: template.distance > 0 ? `~${template.distance} miles` : 'Custom',
                icon: 'car' as keyof typeof Ionicons.glyphMap,
                color: selectedTemplate === template.title ? colors.primary : colors.info,
                onPress: () => handleTemplateSelect(template)
              }))}
              columns={2}
            />
          </BoldCard>
        </Animated.View>

        {/* Ride Details */}
        <Animated.View 
          entering={FadeInUp.delay(200)}
          style={{ marginBottom: 24 }}
        >
          <BoldCard variant="info" style={{ marginBottom: 16 }}>
            <Text style={{ 
              fontSize: 18, 
              fontWeight: "700", 
              marginBottom: 16,
              color: isDark ? "#FFFFFF" : "#111827" 
            }}>
              Ride Details
            </Text>
          
          <View style={{ marginBottom: 16 }}>
            <Text style={{ 
              fontSize: 16, 
              fontWeight: "600", 
              marginBottom: 8,
              color: isDark ? "#FFFFFF" : "#111827" 
            }}>
              Description *
            </Text>
            <TextInput
              value={rideDescription}
              onChangeText={setRideDescription}
              placeholder="e.g., Airport pickup, Grocery run"
              placeholderTextColor={isDark ? "#6B7280" : "#9CA3AF"}
              style={{
                backgroundColor: isDark ? "#374151" : "#F9FAFB",
                borderRadius: 12,
                padding: 16,
                fontSize: 16,
                color: isDark ? "#FFFFFF" : "#111827",
                borderWidth: 1,
                borderColor: isDark ? "#4B5563" : "#E5E7EB"
              }}
            />
          </View>

          {/* Cost Type Selection */}
          <Text style={{ 
            fontSize: 16, 
            fontWeight: "600", 
            marginBottom: 12,
            color: isDark ? "#FFFFFF" : "#111827" 
          }}>
            Pricing Mode
          </Text>
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
            <View style={{ flex: 1 }}>
              <BoldActionButton
                title="📏 Per Mile"
                variant={costType === 'per_mile' ? 'primary' : 'secondary'}
                size="medium"
                fullWidth
                onPress={() => setCostType('per_mile')}
              />
            </View>
            <View style={{ flex: 1 }}>
              <BoldActionButton
                title="💰 Fixed Rate"
                variant={costType === 'fixed' ? 'primary' : 'secondary'}
                size="medium"
                fullWidth
                onPress={() => setCostType('fixed')}
              />
            </View>
          </View>

          {/* Cost Input */}
          {costType === 'per_mile' ? (
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ 
                  fontSize: 16, 
                  fontWeight: "600", 
                  marginBottom: 8,
                  color: isDark ? "#FFFFFF" : "#111827" 
                }}>
                  Distance (miles) *
                </Text>
                <TextInput
                  value={distance}
                  onChangeText={setDistance}
                  placeholder="25"
                  keyboardType="decimal-pad"
                  placeholderTextColor={isDark ? "#6B7280" : "#9CA3AF"}
                  style={{
                    backgroundColor: isDark ? "#374151" : "#F9FAFB",
                    borderRadius: 12,
                    padding: 16,
                    fontSize: 16,
                    color: isDark ? "#FFFFFF" : "#111827",
                    borderWidth: 1,
                    borderColor: isDark ? "#4B5563" : "#E5E7EB"
                  }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ 
                  fontSize: 16, 
                  fontWeight: "600", 
                  marginBottom: 8,
                  color: isDark ? "#FFFFFF" : "#111827" 
                }}>
                  Rate per mile *
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ 
                    marginRight: 8, 
                    fontWeight: "700",
                    color: colors.primary 
                  }}>
                    $
                  </Text>
                  <TextInput
                    value={perMileRate}
                    onChangeText={setPerMileRate}
                    placeholder="0.50"
                    keyboardType="decimal-pad"
                    placeholderTextColor={isDark ? "#6B7280" : "#9CA3AF"}
                    style={{
                      flex: 1,
                      backgroundColor: isDark ? "#374151" : "#F9FAFB",
                      borderRadius: 12,
                      padding: 16,
                      fontSize: 16,
                      color: isDark ? "#FFFFFF" : "#111827",
                      borderWidth: 1,
                      borderColor: isDark ? "#4B5563" : "#E5E7EB"
                    }}
                  />
                </View>
              </View>
            </View>
          ) : (
            <View>
              <Text style={{ 
                fontSize: 16, 
                fontWeight: "600", 
                marginBottom: 8,
                color: isDark ? "#FFFFFF" : "#111827" 
              }}>
                Fixed Cost *
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ 
                  marginRight: 8, 
                  fontWeight: "700",
                  color: colors.primary 
                }}>
                  $
                </Text>
                <TextInput
                  value={fixedCost}
                  onChangeText={setFixedCost}
                  placeholder="25.00"
                  keyboardType="decimal-pad"
                  placeholderTextColor={isDark ? "#6B7280" : "#9CA3AF"}
                  style={{
                    flex: 1,
                    backgroundColor: isDark ? "#374151" : "#F9FAFB",
                    borderRadius: 12,
                    padding: 16,
                    fontSize: 16,
                    color: isDark ? "#FFFFFF" : "#111827",
                    borderWidth: 1,
                    borderColor: isDark ? "#4B5563" : "#E5E7EB"
                  }}
                />
              </View>
            </View>
          )}
          </BoldCard>
        </Animated.View>

        {/* Passenger Selection */}
        <Animated.View 
          entering={FadeInUp.delay(300)}
          style={{ marginBottom: 24 }}
        >
          <BoldCard variant="warning" style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <Text style={{ 
                fontSize: 18, 
                fontWeight: "700",
                color: isDark ? "#FFFFFF" : "#111827" 
              }}>
                Select Passengers ({selectedPassengers.length})
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <BoldActionButton
                    title="Add Friend"
                    icon="person-add"
                    variant="primary"
                    size="small"
                    fullWidth
                    onPress={() => navigation.navigate('AddFriend')}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <BoldActionButton
                    title="Pick"
                    icon="list"
                    variant="secondary"
                    size="small"
                    fullWidth
                    onPress={() => setShowPeoplePicker(true)}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <BoldActionButton
                    title="Invite"
                    icon="mail"
                    variant="success"
                    size="small"
                    fullWidth
                    onPress={() => {
                      // Invite from contacts functionality
                      Alert.alert('Invite Friends', 'This feature will allow you to invite friends from your contacts to join BillChop.');
                    }}
                  />
                </View>
              </View>
            </View>
          
          {friends.length > 0 ? (
            friends.map(friend => (
              <Pressable
                key={friend.id}
                onPress={() => togglePassenger(friend.id)}
                style={{ 
                  flexDirection: 'row', 
                  alignItems: 'center', 
                  justifyContent: 'space-between', 
                  paddingVertical: 12,
                  borderBottomWidth: 1,
                  borderBottomColor: isDark ? "#374151" : "#E5E7EB"
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <View 
                    style={{ 
                      width: 40, 
                      height: 40, 
                      borderRadius: 20, 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      marginRight: 12,
                      backgroundColor: colors.primary
                    }}
                  >
                    <Text style={{ color: 'white', fontWeight: '700' }}>
                      {(friend?.name || '?').toString().charAt(0)}
                    </Text>
                  </View>
                  <Text style={{ 
                    fontWeight: '500',
                    color: isDark ? "#FFFFFF" : "#111827"
                  }}>
                    {friend?.name || 'Unknown'}
                  </Text>
                </View>
                <View 
                  style={{ 
                    width: 24, 
                    height: 24, 
                    borderRadius: 12, 
                    borderWidth: 2, 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    borderColor: selectedPassengers.includes(friend.id) ? colors.primary : (isDark ? "#4B5563" : "#E5E7EB"),
                    backgroundColor: selectedPassengers.includes(friend.id) ? colors.primary : 'transparent'
                  }}
                >
                  {selectedPassengers.includes(friend.id) && (
                    <Ionicons name="checkmark" size={14} color="white" />
                  )}
                </View>
              </Pressable>
            ))
          ) : (
            <View style={{ alignItems: 'center', paddingVertical: 32 }}>
              <View 
                style={{ 
                  width: 64, 
                  height: 64, 
                  borderRadius: 32, 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  marginBottom: 16,
                  backgroundColor: isDark ? "#374151" : "#F9FAFB"
                }}
              >
                <Ionicons name="people-outline" size={32} color={isDark ? "#9CA3AF" : "#6B7280"} />
              </View>
              <Text style={{ 
                textAlign: 'center', 
                fontWeight: '500', 
                marginBottom: 8,
                color: isDark ? "#FFFFFF" : "#111827"
              }}>
                No friends added yet
              </Text>
              <Text style={{ 
                textAlign: 'center', 
                fontSize: 14, 
                marginBottom: 16,
                color: isDark ? "#9CA3AF" : "#6B7280"
              }}>
                Add friends to split ride costs with them
              </Text>
              <BoldActionButton
                title="Add Your First Friend"
                variant="primary"
                size="medium"
                fullWidth
                onPress={() => navigation.navigate('AddFriend')}
              />
            </View>
          )}
          </BoldCard>
        </Animated.View>

        {/* Cost Summary */}
        {totalCost > 0 && selectedPassengers.length > 0 && (
          <Animated.View 
            entering={FadeInUp.delay(400)}
            style={{ marginBottom: 24 }}
          >
            <BoldCard variant="success" style={{ marginBottom: 16 }}>
              <Text style={{ 
                fontSize: 18, 
                fontWeight: "700", 
                marginBottom: 12,
                color: isDark ? "#FFFFFF" : "#111827" 
              }}>
                💰 Cost Summary
              </Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Text style={{ color: isDark ? "#FFFFFF" : "#111827" }}>Total Cost:</Text>
                <Text style={{ fontWeight: "700", color: colors.success }}>
                  ${totalCost.toFixed(2)}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Text style={{ color: isDark ? "#FFFFFF" : "#111827" }}>Passengers:</Text>
                <Text style={{ fontWeight: "700", color: isDark ? "#FFFFFF" : "#111827" }}>
                  {selectedPassengers.length}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: isDark ? "#FFFFFF" : "#111827" }}>Cost per person:</Text>
                <Text style={{ fontWeight: "700", color: colors.success }}>
                  ${costPerPerson.toFixed(2)}
                </Text>
              </View>
            </BoldCard>
          </Animated.View>
        )}
      </ScrollView>
      <PeoplePicker
        visible={showPeoplePicker}
        mode="friends"
        multi
        title="Select Passengers"
        onClose={() => setShowPeoplePicker(false)}
        onSelect={({ selectedFriendIds }) => selectedFriendIds && setSelectedPassengers(selectedFriendIds)}
      />

      {/* Bottom Action Button */}
      <View 
        style={{ 
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          padding: 20,
          backgroundColor: isDark ? "#111827" : "#F3F4F6",
          borderTopWidth: 1,
          borderTopColor: isDark ? "#374151" : "#E5E7EB"
        }}
      >
        <BoldActionButton
          title={`💾 Log Ride - $${totalCost.toFixed(2)}`}
          variant="primary"
          size="large"
          fullWidth
          onPress={handleSaveRide}
        />
      </View>
    </View>
  );
}