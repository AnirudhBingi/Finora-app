import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  RefreshControl
} from 'react-native';
import AppIcon from '../components/AppIcon';
import { useTheme } from '../context/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useNotificationStore, type Notification as NotificationData } from '../state/useNotificationStore';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';
import { BoldCard, BoldActionButton, BoldMetricCard } from '../components/UIComponents';
import { RootStackParamList } from '../types';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, { FadeInUp } from 'react-native-reanimated';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function NotificationCenterScreen() {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const { currentUser, settings } = useProfileStore();
  const { colors, isDark } = useTheme();
  const {
    notifications,
    markAsRead: markNotificationAsRead,
    markAllAsRead: markAllNotificationsAsRead,
    deleteNotification: deleteNotificationFromStore,
  } = useNotificationStore();
  
  const [refreshing, setRefreshing] = useState(false);
  type FilterType = 'all' | 'unread' | 'messages' | 'payments' | 'community';
  
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('all');
  
  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    filters: true,
    notifications: true
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const loadNotifications = useCallback(async () => {
    // Notifications are driven by the local notification store which already
    // syncs with Firebase when events occur. For now we only refresh the UI
    // state (no remote fetch needed here).
    if (!currentUser?.id) return;
    // No-op: hook exists to support pull-to-refresh UX.
  }, [currentUser?.id]);

  useEffect(() => {
    loadNotifications();
  }, [currentUser?.id, loadNotifications]);

  // Sync badge count with unread notifications
  useEffect(() => {
    if (!currentUser?.id) return;

    const updateBadgeCount = async () => {
      try {
        const { pushNotificationService } = await import('../services/pushNotifications');
        const unreadCount = useNotificationStore.getState().getUnreadCount(currentUser.id);
        await pushNotificationService.setBadgeCount(unreadCount);
      } catch (error) {
        console.error('Failed to update badge count:', error);
      }
    };

    updateBadgeCount();

    // Subscribe to notification changes
    const unsubscribe = useNotificationStore.subscribe(() => {
      updateBadgeCount();
    });

    return unsubscribe;
  }, [currentUser?.id]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  };

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      markNotificationAsRead(notificationId);
      // Update badge count
      if (currentUser?.id) {
        const { pushNotificationService } = await import('../services/pushNotifications');
        const unreadCount = useNotificationStore.getState().getUnreadCount(currentUser.id);
        await pushNotificationService.setBadgeCount(unreadCount);
      }
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!currentUser?.id) return;
    
    try {
      markAllNotificationsAsRead(currentUser.id);
      // Update badge count
      const { pushNotificationService } = await import('../services/pushNotifications');
      await pushNotificationService.setBadgeCount(0);
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
    }
  };

  const handleDeleteNotification = async (notificationId: string) => {
    Alert.alert(
      'Delete Notification',
      'Are you sure you want to delete this notification?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteNotificationFromStore(notificationId);
            } catch (error) {
              console.error('Failed to delete notification:', error);
            }
          }
        }
      ]
    );
  };

  const handleSnoozeReminder = async (notification: NotificationData) => {
    const notifData = notification.data || {};
    const reminderId = notifData.reminderId;
    
    if (!reminderId) {
      Alert.alert('Error', 'Reminder ID not found');
      return;
    }

    const { useNotificationStore } = await import('../state/useNotificationStore');
    const { settings } = useNotificationStore.getState();
    const snoozeHours = settings.reminders?.defaultSnoozeHours || 24;

    Alert.alert(
      'Snooze Reminder',
      `Snooze this reminder for ${snoozeHours} hours?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Snooze',
          onPress: async () => {
            try {
              const { billchopService } = await import('../services/facade/billchopService');
              const success = await billchopService.reminders.snooze(reminderId, snoozeHours);
              
              if (success) {
                Alert.alert('Success', `Reminder snoozed for ${snoozeHours} hours`);
                // Mark notification as read
                handleMarkAsRead(notification.id);
              } else {
                Alert.alert('Error', 'Failed to snooze reminder');
              }
            } catch (error) {
              console.error('Failed to snooze reminder:', error);
              Alert.alert('Error', 'Failed to snooze reminder');
            }
          }
        }
      ]
    );
  };

  const handleNotificationPress = (notification: NotificationData) => {
    // Mark as read
    if (!notification.isRead) {
      handleMarkAsRead(notification.id);
    }

    // Navigate based on notification type and data
    const notifData = notification.data || {};
    
    switch (notification.type) {
      case 'message':
        if (notifData.chatId) {
          navigation.navigate('Chat', { 
            chatId: notifData.chatId,
            otherUserId: notifData.senderId 
          });
        }
        break;
        
      case 'payment':
        // Navigate to relevant expense or settlement screen
        if (notifData.expenseId) {
          navigation.navigate('ExpenseDetail', { expenseId: notifData.expenseId });
        } else if (notifData.type === 'settlement_confirmed') {
          // Show settlement success
          Alert.alert('Settlement Confirmed', notification.body);
        } else {
          // Generic payment view - go to billchop
          navigation.navigate('Billchop');
        }
        break;
        
      case 'system':
        // Handle various system notifications
        if (notifData.type === 'split_request' && notifData.expenseId) {
          navigation.navigate('ExpenseDetail', { expenseId: notifData.expenseId });
        } else if (notifData.type === 'chore' && notifData.choreId) {
          navigation.navigate('EditChore', { choreId: notifData.choreId });
        } else if (notifData.type === 'budget') {
          navigation.navigate('PersonalFinance', { selectedMode: 'local' });
        } else if (notifData.type === 'goal') {
          navigation.navigate('PersonalFinance', { selectedMode: 'local' });
        } else {
          // Generic system notification - show detail
          Alert.alert(notification.title, notification.body);
        }
        break;
        
      case 'community':
        // ✅ ENHANCED: Handle community message notifications
        if (notifData.communityType === 'message' && notifData.senderId) {
          navigation.navigate('Chat', {
            otherUserId: notifData.senderId,
            chatType: 'community',
            communityContext: notifData.listingContext ? {
              listingId: notifData.listingContext.listingId,
              listingType: notifData.listingContext.listingType,
              listingTitle: notifData.listingContext.listingTitle,
              listingPrice: notifData.listingContext.listingPrice,
              listingImage: notifData.listingContext.listingImage,
            } : undefined,
          });
        } else if (notifData.communityType === 'badge') {
          navigation.navigate('MySpace', { userId: currentUser?.id });
        } else if (notifData.communityType === 'friend_request') {
          navigation.navigate('FriendRequests');
        } else if (notifData.postId) {
          navigation.navigate('UnifiedCommunityDetail', { contentId: notifData.postId, contentType: 'post' });
        } else {
          navigation.navigate('Community');
        }
        break;
        
      case 'listing':
        if (notifData.listingId) {
          // Navigate to marketplace
          navigation.navigate('Community');
        }
        break;
        
      default:
        // Show notification detail
        Alert.alert(notification.title, notification.body);
    }
  };

  const getNotificationIcon = (type: NotificationData['type']): string => {
    switch (type) {
      case 'message':
        return 'chatbubble';
      case 'listing':
        return 'home';
      case 'payment':
        return 'card';
      case 'community':
        return 'people';
      case 'system':
        return 'settings';
      default:
        return 'notifications';
    }
  };

  const getNotificationColor = (type: NotificationData['type']) => {
    switch (type) {
      case 'message':
        return '#3B82F6';
      case 'listing':
        return '#10B981';
      case 'payment':
        return '#F59E0B';
      case 'community':
        return '#8B5CF6';
      case 'system':
        return '#6B7280';
      default:
        return '#EF4444';
    }
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  const filteredNotifications = notifications.filter(notification => {
    if (selectedFilter === 'unread') return !notification.isRead;
    if (selectedFilter === 'messages') return notification.type === 'message';
    if (selectedFilter === 'payments') return notification.type === 'payment';
    if (selectedFilter === 'community') return notification.type === 'community';
    return true;
  });

  const unreadCount = notifications.filter(n => !n.isRead).length;
  
  // ✅ NEW: Community inbox metrics
  const communityNotifications = notifications.filter(n => n.type === 'community');
  const communityUnreadCount = communityNotifications.filter(n => !n.isRead).length;
  const communityMessageCount = communityNotifications.filter(
    (n) => (n as any).communityType === 'message',
  ).length;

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
    icon: string;
    isExpanded: boolean;
    onToggle: () => void;
    color?: string;
    style?: object;
  }) => (
    <Pressable 
      onPress={onToggle} 
      style={({ pressed }) => [
        { 
          marginHorizontal: 16, 
          marginBottom: 16,
          opacity: pressed ? 0.95 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }]
        }, 
        style
      ]}
    >
      <View style={{ 
        flexDirection: 'row', 
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 20,
        backgroundColor: color,
        borderRadius: 16,
        shadowColor: '#000',
        shadowOffset: {
          width: 0,
          height: 4,
        },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 6,
        borderWidth: 0,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <View style={{ 
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: 'rgba(255,255,255,0.25)',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 16,
            shadowColor: '#000',
            shadowOffset: {
              width: 0,
              height: 2,
            },
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 2,
          }}>
            <AppIcon name={icon as any} size={20} color="white" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{
              fontWeight: '700',
              fontSize: 17,
              color: 'white',
              letterSpacing: 0.2,
            }}>
              {title}
            </Text>
            <Text style={{
              fontSize: 14,
              marginTop: 4,
              color: 'rgba(255,255,255,0.85)',
              fontWeight: '500',
            }}>
              {subtitle}
            </Text>
          </View>
        </View>
        <View style={{
          width: 32,
          height: 32,
          borderRadius: 16,
          backgroundColor: 'rgba(255,255,255,0.2)',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <AppIcon
            name={(isExpanded ? 'chevron-down' : 'chevron-forward') as any}
            size={18}
            color="white"
          />
        </View>
      </View>
    </Pressable>
  );

  const filters: Array<{
    key: FilterType;
    label: string;
    count?: number;
  }> = [
    { key: 'all', label: 'All', count: notifications.length },
    { key: 'unread', label: 'Unread', count: unreadCount },
    { key: 'messages', label: 'Messages', count: notifications.filter(n => n.type === 'message').length },
    { key: 'payments', label: 'Payments', count: notifications.filter(n => n.type === 'payment').length },
    { key: 'community', label: 'Community', count: communityMessageCount }, // ✅ Show community message count
  ];

  return (
    <View style={{ flex: 1, backgroundColor: isDark ? "#111827" : "#F3F4F6" }}>
      {/* Unified TopBar */}
      <TopBar
        variant="screen"
        title="Notifications"
        subtitle={unreadCount > 0 ? `${unreadCount} unread` : undefined}
        rightIcon={unreadCount > 0 ? "checkmark-done" : undefined}
        onRightPress={unreadCount > 0 ? handleMarkAllAsRead : undefined}
      />

      {/* Removed redundant unread summary card - information already shown in header */}

      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ 
          paddingBottom: Math.max(140, (insets?.bottom || 0) + 120),
          paddingHorizontal: 16,
          paddingTop: 24
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
      {/* Modern Filter Tabs */}
        <Animated.View entering={FadeInUp}>
          <View style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            padding: 16,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08,
            shadowRadius: 8,
            elevation: 3,
            borderWidth: 1,
            borderColor: colors.border + '20',
          }}>

            {/* Modern Tab Pills */}
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 4 }}
            >
              <View style={{ 
                flexDirection: 'row', 
                gap: 8,
              }}>
                {filters.map(filter => (
                  <Pressable 
                    key={filter.key} 
                    onPress={() => setSelectedFilter(filter.key)} 
                    style={({ pressed }) => [
                      {
                        paddingVertical: 10,
                        paddingHorizontal: 16,
                        borderRadius: 20,
                        backgroundColor: selectedFilter === filter.key 
                          ? colors.primary 
                          : colors.surfaceVariant,
                        borderWidth: 1,
                        borderColor: selectedFilter === filter.key 
                          ? colors.primary 
                          : colors.border + '40',
                        shadowColor: selectedFilter === filter.key ? colors.primary : 'transparent',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: selectedFilter === filter.key ? 0.15 : 0,
                        shadowRadius: 4,
                        elevation: selectedFilter === filter.key ? 2 : 0,
                        transform: [{ scale: pressed ? 0.95 : 1 }],
                        minWidth: 70,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }
                    ]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={{ 
                        color: selectedFilter === filter.key ? 'white' : colors.textSecondary, 
                        fontWeight: selectedFilter === filter.key ? '600' : '500', 
                        fontSize: 14,
                        letterSpacing: 0.2,
                      }}>
                        {filter.label}
                      </Text>
                      {/* ✅ NEW: Show count badge */}
                      {filter.count !== undefined && filter.count > 0 && (
                        <View style={{
                          backgroundColor: selectedFilter === filter.key ? 'rgba(255,255,255,0.3)' : colors.primary + '20',
                          paddingHorizontal: 6,
                          paddingVertical: 2,
                          borderRadius: 10,
                          minWidth: 20,
                          alignItems: 'center',
                        }}>
                          <Text style={{
                            color: selectedFilter === filter.key ? 'white' : colors.primary,
                            fontSize: 11,
                            fontWeight: '700',
                          }}>
                            {filter.count}
                          </Text>
                        </View>
                      )}
                    </View>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          </View>
        </Animated.View>

      {/* Notifications List */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 16 }}>
          {expandedSections.notifications && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
              shadowColor: '#000',
              shadowOffset: {
                width: 0,
                height: 2,
              },
              shadowOpacity: 0.08,
              shadowRadius: 8,
              elevation: 3,
              borderWidth: 1,
              borderColor: colors.border + '20',
            }}>
        {filteredNotifications.length === 0 ? (
                <View style={{ 
              alignItems: 'center', 
              paddingVertical: 32,
                }}>
                  <View style={{
                    width: 60,
                    height: 60,
                    borderRadius: 30,
                    backgroundColor: colors.surfaceVariant,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 16,
                    shadowColor: '#000',
                    shadowOffset: {
                      width: 0,
                      height: 2,
                    },
                    shadowOpacity: 0.1,
                    shadowRadius: 4,
                    elevation: 2,
                  }}>
                      <AppIcon 
                        name={'notifications-off' as any} 
                        size={28} 
                        color={colors.textTertiary} 
                      />
                  </View>
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              marginBottom: 6,
              color: colors.textPrimary,
              textAlign: 'center',
              letterSpacing: 0.2,
            }}>
              No notifications
            </Text>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
              textAlign: 'center',
              fontWeight: '500',
              lineHeight: 20,
            }}>
              {selectedFilter === 'all' 
                ? 'You\'re all caught up!' 
                : `No ${selectedFilter} notifications`
              }
            </Text>
                </View>
              ) : (
                <View>
                  {filteredNotifications.map((notification, index) => (
                    <Pressable
                      key={notification.id}
                      style={({ pressed }) => [
                        {
                          flexDirection: 'row',
                          alignItems: 'flex-start',
                          paddingVertical: 12,
                          paddingHorizontal: 4,
                          backgroundColor: pressed ? colors.ripple + '30' : 'transparent',
                          borderRadius: 12,
                          marginBottom: index < filteredNotifications.length - 1 ? 8 : 0,
                          opacity: notification.isRead ? 0.75 : 1,
                          transform: [{ scale: pressed ? 0.98 : 1 }],
                        },
                      ]}
                      onPress={() => handleNotificationPress(notification)}
                    >
                      <View style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: colors.surfaceVariant,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12,
                        shadowColor: getNotificationColor(notification.type),
                        shadowOffset: {
                          width: 0,
                          height: 2,
                        },
                        shadowOpacity: 0.15,
                        shadowRadius: 4,
                        elevation: 3,
                      }}>
                        <AppIcon 
                          name={getNotificationIcon(notification.type) as any} 
                          size={18} 
                          color={getNotificationColor(notification.type)} 
                        />
                      </View>
                      <View style={{ flex: 1, marginRight: 8 }}>
                        <Text style={{
                          fontSize: 14,
                          fontWeight: !notification.isRead ? '700' : '600',
                          color: colors.textPrimary,
                          marginBottom: 4,
                          letterSpacing: 0.2,
                          lineHeight: 18,
                        }}>
                          {notification.title}
                        </Text>
                        <Text style={{
                          fontSize: 12,
                          lineHeight: 16,
                          color: colors.textSecondary,
                          marginBottom: 4,
                          fontWeight: '500',
                        }}>
                          {notification.body}
                        </Text>
                        <Text style={{
                          fontSize: 10,
                          color: colors.textTertiary,
                          fontWeight: '600',
                          letterSpacing: 0.3,
                        }}>
                          {formatTime(notification.createdAt)}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end', justifyContent: 'space-between', minHeight: 48 }}>
                        {!notification.isRead && (
                          <View style={{
                            width: 12,
                            height: 12,
                            borderRadius: 6,
                            backgroundColor: '#EF4444',
                            shadowColor: '#EF4444',
                            shadowOffset: {
                              width: 0,
                              height: 2,
                            },
                            shadowOpacity: 0.4,
                            shadowRadius: 4,
                            elevation: 4,
                            borderWidth: 2,
                            borderColor: 'white',
                          }} />
                        )}
                        {/* Snooze button for payment reminders */}
                        {notification.type === 'payment' && notification.data?.reminderId && (
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              handleSnoozeReminder(notification);
                            }}
                            style={({ pressed }) => [
                              {
                                padding: 6,
                                borderRadius: 12,
                                backgroundColor: pressed ? colors.ripple + '50' : colors.surfaceVariant,
                                marginBottom: 4,
                                alignItems: 'center',
                                justifyContent: 'center',
                              }
                            ]}
                          >
                            <AppIcon 
                              name="time-outline" as any
                              size={16}
                              color={colors.primary}
                            />
                          </Pressable>
                        )}
                        <Pressable
                          style={({ pressed }) => [
                            { 
                              padding: 8,
                              borderRadius: 16,
                              backgroundColor: pressed ? colors.ripple + '50' : 'transparent',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }
                          ]}
                          onPress={() => handleDeleteNotification(notification.id)}
                        >
                          <AppIcon 
                            name={'close' as any} 
                            size={16} 
                            color={colors.textSecondary} 
                          />
                        </Pressable>
                      </View>
                    </Pressable>
                  ))}
                </View>
              )}
          </View>
        )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}