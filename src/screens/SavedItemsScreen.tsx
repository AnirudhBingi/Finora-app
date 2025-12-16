import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Pressable, Image, Alert, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useProfileStore } from '../state/stores/useProfileStore';
import { userInteractionService, SavedItem } from '../utils/userInteraction';
import { BoldCard } from '../components/UIComponents';
import TopBar from '../components/TopBar';
import Animated, { FadeInUp } from 'react-native-reanimated';

export default function SavedItemsScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { currentUser } = useProfileStore();
  const [savedItems, setSavedItems] = useState<SavedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadSavedItems();
  }, []);

  const loadSavedItems = async () => {
    if (!currentUser) return;
    
    try {
      setLoading(true);
      const items = await userInteractionService.getUserSavedItems(currentUser.id, 50);
      setSavedItems(items);
    } catch (error) {
      console.error('Error loading saved items:', error);
      Alert.alert('Error', 'Failed to load saved items');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadSavedItems();
    setRefreshing(false);
  };

  const handleItemPress = (item: SavedItem) => {
    try {
      switch (item.itemType) {
        case 'post':
        case 'marketplace':
        case 'room':
        case 'roommate':
        case 'event':
          (navigation as any).navigate('UnifiedCommunityDetail', { 
            contentId: item.itemId, 
            contentType: item.itemType as 'post' | 'marketplace' | 'room' | 'roommate' | 'event' 
          });
          break;
        default:
          Alert.alert('Error', 'Unknown item type');
      }
    } catch (error) {
      console.error('Navigation error:', error);
      Alert.alert('Error', 'Unable to open item');
    }
  };

  const handleUnsave = async (item: SavedItem) => {
    if (!currentUser) return;
    
    try {
      await userInteractionService.unsaveItem(item.itemId, currentUser.id);
      setSavedItems(prev => prev.filter(i => i.id !== item.id));
      Alert.alert('Removed', 'Item removed from saved items');
    } catch (error) {
      console.error('Error unsaving item:', error);
      Alert.alert('Error', 'Failed to remove item');
    }
  };

  const getItemIcon = (itemType: string) => {
    switch (itemType) {
      case 'post': return 'document-text';
      case 'marketplace': return 'bag';
      case 'room': return 'home';
      case 'roommate': return 'people';
      case 'event': return 'calendar';
      default: return 'document';
    }
  };

  const getItemTypeLabel = (itemType: string) => {
    switch (itemType) {
      case 'post': return 'Post';
      case 'marketplace': return 'Marketplace';
      case 'room': return 'Room';
      case 'roommate': return 'Roommate Search';
      case 'event': return 'Event';
      default: return 'Item';
    }
  };

  const renderSavedItem = (item: SavedItem, index: number) => (
    <Animated.View key={item.id} entering={FadeInUp.delay(index * 100)}>
      <BoldCard color={colors.surface} style={{ marginBottom: 12 }}>
        <Pressable
          onPress={() => handleItemPress(item)}
          style={{ flexDirection: 'row', alignItems: 'center' }}
        >
          {/* Item Image or Icon */}
          <View style={{ marginRight: 12 }}>
            {item.itemImage ? (
              <Image
                source={{ uri: item.itemImage }}
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: 8,
                  backgroundColor: colors.surfaceVariant,
                }}
              />
            ) : (
              <View style={{
                width: 60,
                height: 60,
                borderRadius: 8,
                backgroundColor: colors.primary + '20',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Ionicons 
                  name={getItemIcon(item.itemType) as any} 
                  size={24} 
                  color={colors.primary} 
                />
              </View>
            )}
          </View>

          {/* Item Details */}
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
              <Text style={{
                fontSize: 12,
                color: colors.primary,
                fontWeight: '600',
                backgroundColor: colors.primary + '20',
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 10,
                marginRight: 8,
              }}>
                {getItemTypeLabel(item.itemType)}
              </Text>
              <Text style={{
                fontSize: 11,
                color: colors.textTertiary,
              }}>
                {new Date(item.createdAt).toLocaleDateString()}
              </Text>
            </View>
            
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: colors.textPrimary,
              marginBottom: 4,
            }} numberOfLines={2}>
              {item.itemTitle}
            </Text>
            
            {item.itemDescription && (
              <Text style={{
                fontSize: 13,
                color: colors.textSecondary,
                lineHeight: 18,
              }} numberOfLines={2}>
                {item.itemDescription}
              </Text>
            )}
          </View>

          {/* Unsave Button */}
          <Pressable
            onPress={() => handleUnsave(item)}
            style={{
              padding: 8,
              borderRadius: 20,
              backgroundColor: colors.error + '20',
            }}
          >
            <Ionicons name="bookmark" size={20} color={colors.error} />
          </Pressable>
        </Pressable>
      </BoldCard>
    </Animated.View>
  );

  if (loading) {
    return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar
        variant="screen"
        title="Saved Items"
      />
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: colors.textSecondary }}>Loading saved items...</Text>
      </View>
    </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar
        variant="screen"
        title="Saved Items"
        subtitle={`${savedItems.length} saved items`}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ 
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: Math.max((insets?.bottom || 0) + 120, 160),
        }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {savedItems.length === 0 ? (
          <View style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingVertical: 60,
          }}>
            <Ionicons name="bookmark-outline" size={64} color={colors.textTertiary} />
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textSecondary,
              marginTop: 16,
              marginBottom: 8,
            }}>
              No Saved Items
            </Text>
            <Text style={{
              fontSize: 14,
              color: colors.textTertiary,
              textAlign: 'center',
              lineHeight: 20,
            }}>
              Items you save will appear here.{'\n'}Tap the bookmark icon on any listing to save it.
            </Text>
          </View>
        ) : (
          savedItems.map((item, index) => renderSavedItem(item, index))
        )}
      </ScrollView>
    </View>
  );
}
