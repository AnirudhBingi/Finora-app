import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, FlatList, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { format } from 'date-fns';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import AddFavoriteRiderModal from '../components/AddFavoriteRiderModal';
import { User } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Refined Color Palette
const THEME_COLORS = {
  background: '#FFFFFF',
  surface: '#F8FAFC',
  card: '#FFFFFF',
  primary: '#6366F1',
  secondary: '#06B6D4',
  accent: '#F59E0B',
  success: '#10B981',
  error: '#EF4444',
  text: '#111827',
  textSecondary: '#6B7280',
  textLight: '#9CA3AF',
  border: '#E5E7EB',
  divider: '#F3F4F6'
};

export default function RideLogScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { currentUser, friends, settings } = useUserStore();
  const { expenses } = useExpenseStore();
  
  const [selectedTab, setSelectedTab] = useState<'recent' | 'favorites'>('recent');
  const [showAddFavoriteModal, setShowAddFavoriteModal] = useState(false);

  // Get ride-related expenses
  const rideExpenses = expenses.filter(e => 
    e.category === 'transportation' && 
    e.title.includes('🚗')
  ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Mock favorite riders data - in real app this would come from user preferences
  const [favoriteRiders, setFavoriteRiders] = useState([
    { id: '1', name: 'Sarah Chen', avatar: '👩🏻‍💼', rides: 12, totalAmount: 245.50, commonTrips: ['Airport', 'Grocery'] },
    { id: '2', name: 'Mike Rodriguez', avatar: '👨🏽‍🎓', rides: 8, totalAmount: 120.00, commonTrips: ['Campus', 'Mall'] },
    { id: '3', name: 'Emma Wilson', avatar: '👩🏼‍🦰', rides: 15, totalAmount: 380.25, commonTrips: ['Doctor', 'Grocery'] },
    { id: '4', name: 'David Kim', avatar: '👨🏻‍💻', rides: 6, totalAmount: 95.75, commonTrips: ['Airport', 'Campus'] }
  ]);

  const handleAddFavorite = () => {
    if (newFavoriteName.trim()) {
      const newFavorite = {
        id: Date.now().toString(),
        name: newFavoriteName.trim(),
        avatar: '👤',
        rides: 0,
        totalAmount: 0,
        commonTrips: []
      };
      setFavoriteRiders([...favoriteRiders, newFavorite]);
      setNewFavoriteName('');
      setShowAddFavorite(false);
    }
  };

  const handleRemoveFavorite = (riderId: string) => {
    Alert.alert(
      'Remove Favorite',
      'Are you sure you want to remove this favorite rider?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: () => {
            setFavoriteRiders(favoriteRiders.filter(r => r.id !== riderId));
          }
        }
      ]
    );
  };

  const RideExpenseItem = ({ expense }: { expense: any }) => (
    <View 
      className="rounded-xl p-4 mb-3"
      style={{ 
        backgroundColor: THEME_COLORS.card,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
        borderWidth: 1,
        borderColor: THEME_COLORS.border
      }}
    >
      <View className="flex-row justify-between items-start mb-2">
        <Text 
          className="font-semibold flex-1"
          style={{ color: THEME_COLORS.text }}
        >
          {expense.title}
        </Text>
        <Text 
          className="font-bold"
          style={{ color: THEME_COLORS.primary }}
        >
          ${expense.amount.toFixed(2)}
        </Text>
      </View>
      
      <Text 
        className="text-sm mb-2"
        style={{ color: THEME_COLORS.textSecondary }}
      >
        {expense.description}
      </Text>
      
      <View className="flex-row justify-between items-center">
        <Text 
          className="text-xs"
          style={{ color: THEME_COLORS.textLight }}
        >
          {format(new Date(expense.date), 'MMM dd, yyyy')}
        </Text>
        <Text 
          className="text-xs"
          style={{ color: THEME_COLORS.textLight }}
        >
          Split between {expense.splitBetween.length} people
        </Text>
      </View>
    </View>
  );

  const FavoriteRiderItem = ({ rider }: { rider: any }) => (
    <View 
      className="rounded-xl p-4 mb-3"
      style={{ 
        backgroundColor: THEME_COLORS.card,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
        borderWidth: 1,
        borderColor: THEME_COLORS.border
      }}
    >
      <View className="flex-row items-center mb-3">
        <View 
          className="w-12 h-12 rounded-full items-center justify-center mr-3"
          style={{ backgroundColor: THEME_COLORS.surface }}
        >
          <Text className="text-lg">{rider.avatar}</Text>
        </View>
        <View className="flex-1">
          <Text 
            className="font-semibold"
            style={{ color: THEME_COLORS.text }}
          >
            {rider.name}
          </Text>
          <Text 
            className="text-sm"
            style={{ color: THEME_COLORS.textSecondary }}
          >
            {rider.rides} rides • ${rider.totalAmount.toFixed(2)} total
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
        <Pressable
          onPress={() => {
              navigation.navigate('CreateRide', { 
                selectedPassenger: rider.id,
                rideDescription: 'Quick ride with ' + rider.name
              });
          }}
          className="w-8 h-8 rounded-full items-center justify-center"
          style={{ backgroundColor: THEME_COLORS.primary }}
        >
          <Ionicons name="add" size={16} color="white" />
        </Pressable>
          <Pressable
            onPress={() => handleRemoveFavorite(rider.id)}
            className="w-8 h-8 rounded-full items-center justify-center"
            style={{ backgroundColor: THEME_COLORS.error }}
          >
            <Ionicons name="trash" size={14} color="white" />
          </Pressable>
        </View>
      </View>
      
      {rider.commonTrips.length > 0 && (
      <View className="flex-row gap-2">
        {rider.commonTrips.map((trip: string, index: number) => (
          <View 
            key={index}
            className="rounded-lg px-2 py-1"
            style={{ backgroundColor: THEME_COLORS.surface }}
          >
            <Text 
              className="text-xs"
              style={{ color: THEME_COLORS.textSecondary }}
            >
              {trip}
            </Text>
          </View>
        ))}
      </View>
      )}
    </View>
  );

  return (
    <View 
      style={{ 
        flex: 1, 
        backgroundColor: THEME_COLORS.background,
        paddingTop: insets.top 
      }}
    >
      {/* Header */}
      <View className="flex-row items-center px-6 py-4">
        <Pressable
          onPress={() => navigation.goBack()}
          className="mr-4 p-2 rounded-full"
          style={{ backgroundColor: THEME_COLORS.surface }}
        >
          <Ionicons name="arrow-back" size={24} color={THEME_COLORS.text} />
        </Pressable>
        <Text className="text-2xl font-bold flex-1" style={{ color: THEME_COLORS.text }}>
          🚗 Ride History
        </Text>
        <Pressable
          onPress={() => navigation.navigate('CreateRide' as any)}
          className="p-2 rounded-full"
          style={{ backgroundColor: THEME_COLORS.primary }}
        >
          <Ionicons name="add" size={24} color="white" />
        </Pressable>
      </View>

      {/* Tab Navigation */}
      <View className="flex-row px-6 mb-4">
        <Pressable
          onPress={() => setSelectedTab('recent')}
          className={`flex-1 py-3 px-4 rounded-xl mr-2 ${
            selectedTab === 'recent' ? 'bg-primary' : 'bg-surface'
          }`}
          style={{ 
            backgroundColor: selectedTab === 'recent' ? THEME_COLORS.primary : THEME_COLORS.surface
          }}
        >
          <Text 
            className="font-semibold text-center"
            style={{ color: selectedTab === 'recent' ? 'white' : THEME_COLORS.text }}
          >
            Recent Rides
          </Text>
        </Pressable>
            <Pressable
          onPress={() => setSelectedTab('favorites')}
          className={`flex-1 py-3 px-4 rounded-xl ml-2 ${
            selectedTab === 'favorites' ? 'bg-primary' : 'bg-surface'
          }`}
              style={{
            backgroundColor: selectedTab === 'favorites' ? THEME_COLORS.primary : THEME_COLORS.surface
              }}
            >
              <Text 
            className="font-semibold text-center"
            style={{ color: selectedTab === 'favorites' ? 'white' : THEME_COLORS.text }}
              >
            Favorite Riders
              </Text>
            </Pressable>
      </View>

      <ScrollView 
        className="flex-1 px-6" 
        showsVerticalScrollIndicator={false}
      >
        {selectedTab === 'recent' ? (
          <Animated.View entering={FadeInUp}>
            {rideExpenses.length > 0 ? (
              rideExpenses.map((expense, index) => (
                <Animated.View
                  key={expense.id}
                  entering={FadeInUp.delay(index * 100)}
                >
                  <RideExpenseItem expense={expense} />
                </Animated.View>
              ))
            ) : (
              <View className="items-center py-12">
                <View 
                  className="w-16 h-16 rounded-full items-center justify-center mb-4"
                  style={{ backgroundColor: THEME_COLORS.surface }}
                >
                  <Ionicons name="car" size={32} color={THEME_COLORS.textSecondary} />
                </View>
                <Text 
                  className="text-lg font-semibold mb-2"
                  style={{ color: THEME_COLORS.text }}
                >
                  No rides yet
                </Text>
                <Text 
                  className="text-center"
                  style={{ color: THEME_COLORS.textSecondary }}
                >
                  Start logging your rides to see them here
                </Text>
                <Pressable
                  onPress={() => navigation.navigate('CreateRide' as any)}
                  className="mt-4 px-6 py-3 rounded-xl"
                  style={{ backgroundColor: THEME_COLORS.primary }}
                >
                  <Text className="text-white font-semibold">Log Your First Ride</Text>
                </Pressable>
              </View>
            )}
          </Animated.View>
        ) : (
          <Animated.View entering={FadeInUp}>


            {/* Favorite Riders List */}
            {favoriteRiders.length > 0 ? (
              favoriteRiders.map((rider, index) => (
                <Animated.View
                  key={rider.id}
                  entering={FadeInUp.delay(index * 100)}
                >
                  <FavoriteRiderItem rider={rider} />
                </Animated.View>
              ))
            ) : (
              <View className="items-center py-12">
                <View 
                  className="w-16 h-16 rounded-full items-center justify-center mb-4"
                  style={{ backgroundColor: THEME_COLORS.surface }}
                >
                  <Ionicons name="people" size={32} color={THEME_COLORS.textSecondary} />
                </View>
                <Text 
                  className="text-lg font-semibold mb-2"
                  style={{ color: THEME_COLORS.text }}
                >
                  No favorite riders
                </Text>
                <Text 
                  className="text-center mb-4"
                  style={{ color: THEME_COLORS.textSecondary }}
                >
                  Add your frequent riders to quickly log rides with them
                </Text>
              </View>
            )}

            {/* Add Favorite Button */}
            <Pressable
              onPress={() => setShowAddFavoriteModal(true)}
              className="mt-4 p-4 rounded-xl border-2 border-dashed"
              style={{ borderColor: THEME_COLORS.border }}
            >
              <View className="items-center">
                <Ionicons name="add-circle" size={32} color={THEME_COLORS.primary} />
                <Text 
                  className="font-semibold mt-2"
                  style={{ color: THEME_COLORS.primary }}
                >
                  Add Favorite Rider
                </Text>
              </View>
            </Pressable>
          </Animated.View>
        )}
      </ScrollView>

      {/* Add Favorite Rider Modal */}
      <AddFavoriteRiderModal
        visible={showAddFavoriteModal}
        onClose={() => setShowAddFavoriteModal(false)}
        onAddFavorite={(user: User) => {
          const newFavorite = {
            id: user.id,
            name: user.name,
            avatar: '👤',
            rides: 0,
            totalAmount: 0,
            commonTrips: []
          };
          setFavoriteRiders([...favoriteRiders, newFavorite]);
          setShowAddFavoriteModal(false);
        }}
        isDark={settings.theme === 'dark'}
      />
    </View>
  );
}