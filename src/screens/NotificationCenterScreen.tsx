import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useUserStore } from '../state/useUserStore';
import { NotificationService, NotificationData } from '../services/notificationService';

export default function NotificationCenterScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { currentUser, settings } = useUserStore();
  const { colors } = useTheme();
  
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'unread' | 'messages' | 'payments' | 'community'>('all');
  
  const isDark = settings.theme === 'dark';

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    if (!currentUser?.id) return;
    
    try {
      const notificationHistory = await NotificationService.getNotificationHistory(currentUser.id);
      setNotifications(notificationHistory);
    } catch (error) {
      console.error('Failed to load notifications:', error);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  };

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      await NotificationService.markAsRead(notificationId);
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId ? { ...n, isRead: true } : n
        )
      );
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!currentUser?.id) return;
    
    try {
      await NotificationService.markAllAsRead(currentUser.id);
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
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
              await NotificationService.deleteNotification(notificationId);
              setNotifications(prev => prev.filter(n => n.id !== notificationId));
            } catch (error) {
              console.error('Failed to delete notification:', error);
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

    // Navigate based on notification type
    switch (notification.type) {
      case 'message':
        if (notification.data?.chatId) {
          (navigation as any).navigate('Chat', { 
            chatId: notification.data.chatId,
            otherUserId: notification.data.senderId 
          });
        }
        break;
      case 'listing':
        if (notification.data?.listingId) {
          // Navigate to listing detail
          Alert.alert('Coming Soon', 'This will open the listing details.');
        }
        break;
      case 'payment':
        if (notification.data?.transactionId) {
          // Navigate to payment details
          Alert.alert('Coming Soon', 'This will open the payment details.');
        }
        break;
      case 'community':
        if (notification.data?.communityType === 'badge') {
          // Navigate to user profile to see new badge
          (navigation as any).navigate('UserProfile', { userId: currentUser?.id });
        } else if (notification.data?.communityType === 'friend_request') {
          // Navigate to friend requests
          (navigation as any).navigate('FriendRequests');
        }
        break;
    }
  };

  const getNotificationIcon = (type: NotificationData['type']) => {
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

  const renderNotification = (notification: NotificationData) => (
    <TouchableOpacity
      key={notification.id}
      style={[
        styles.notificationCard,
        { 
          backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
          borderColor: isDark ? '#374151' : '#E5E7EB',
          opacity: notification.isRead ? 0.7 : 1
        }
      ]}
      onPress={() => handleNotificationPress(notification)}
    >
      <View style={styles.notificationHeader}>
        <View style={styles.notificationIcon}>
          <Ionicons 
            name={getNotificationIcon(notification.type) as any} 
            size={20} 
            color={getNotificationColor(notification.type)} 
          />
        </View>
        <View style={styles.notificationContent}>
          <Text style={[
            styles.notificationTitle,
            { color: isDark ? '#F9FAFB' : '#111827' },
            !notification.isRead && { fontWeight: '600' }
          ]}>
            {notification.title}
          </Text>
          <Text style={[
            styles.notificationBody,
            { color: isDark ? '#9CA3AF' : '#6B7280' }
          ]}>
            {notification.body}
          </Text>
          <Text style={[
            styles.notificationTime,
            { color: isDark ? '#6B7280' : '#9CA3AF' }
          ]}>
            {formatTime(notification.createdAt)}
          </Text>
        </View>
        <View style={styles.notificationActions}>
          {!notification.isRead && (
            <View style={[styles.unreadDot, { backgroundColor: getNotificationColor(notification.type) }]} />
          )}
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDeleteNotification(notification.id)}
          >
            <Ionicons 
              name="close" 
              size={16} 
              color={isDark ? '#9CA3AF' : '#6B7280'} 
            />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  const filters = [
    { key: 'all', label: 'All' },
    { key: 'unread', label: 'Unread' },
    { key: 'messages', label: 'Messages' },
    { key: 'payments', label: 'Payments' },
    { key: 'community', label: 'Community' },
  ];

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={colors.textPrimary}
          />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          Notifications
        </Text>
        <View style={styles.headerActions}>
          {unreadCount > 0 && (
            <TouchableOpacity
              style={styles.markAllButton}
              onPress={handleMarkAllAsRead}
            >
              <Text style={[styles.markAllText, { color: colors.primary }]}>
                Mark All Read
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filter Segmented Control */}
      <View style={{ flexDirection: 'row', marginHorizontal: 16, marginVertical: 8, padding: 4, borderWidth: 1, borderColor: colors.border, borderRadius: 9999, backgroundColor: colors.surface }}>
        {filters.map(filter => (
          <TouchableOpacity key={filter.key} onPress={() => setSelectedFilter(filter.key as any)} style={{ flex: 1, paddingVertical: 10, borderRadius: 9999, alignItems: 'center', backgroundColor: selectedFilter === filter.key ? colors.primary : 'transparent' }}>
            <Text style={{ color: selectedFilter === filter.key ? colors.textInverse : colors.textSecondary, fontWeight: '700', fontSize: 12 }}>{filter.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Notifications List */}
      <ScrollView 
        style={[styles.content, { backgroundColor: colors.background }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.textPrimary}
          />
        }
      >
        {filteredNotifications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons 
              name="notifications-off" 
              size={64} 
              color={colors.textTertiary} 
            />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              No notifications
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              {selectedFilter === 'all' 
                ? 'You\'re all caught up!' 
                : `No ${selectedFilter} notifications`
              }
            </Text>
          </View>
        ) : (
          <View style={styles.notificationsContainer}>
            {filteredNotifications.map(renderNotification)}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  markAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  markAllText: {
    fontSize: 14,
    fontWeight: '600',
  },
  filterContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'transparent',
    marginRight: 12,
    gap: 6,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    textAlign: 'center',
  },
  notificationsContainer: {
    padding: 16,
  },
  notificationCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  notificationIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  notificationContent: {
    flex: 1,
    marginRight: 12,
  },
  notificationTitle: {
    fontSize: 16,
    marginBottom: 4,
  },
  notificationBody: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  notificationTime: {
    fontSize: 12,
  },
  notificationActions: {
    alignItems: 'flex-end',
    gap: 8,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  deleteButton: {
    padding: 4,
  },
}); 