/**
 * DraftsListScreen - Instagram-style Drafts Management
 * 
 * Displays all saved drafts organized by type, with preview, thumbnails, and actions.
 * Similar to Instagram's drafts screen where users can view, edit, or delete drafts.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  RefreshControl,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';

import { useTheme } from '../context/ThemeContext';
import TopBar from '../components/TopBar';
import { RootStackParamList } from '../types';
import { draftsService, type Draft, type DraftType } from '../services/draftsService';
import { devConsole } from '../utils/consoleCleanup';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const DRAFT_TYPE_LABELS: Record<DraftType, string> = {
  post: 'Post',
  marketplace: 'Marketplace',
  room: 'Room',
  roommate: 'Roommate',
  event: 'Event',
  billchop: 'Bill Split',
  chore: 'Chore',
};

const DRAFT_TYPE_ICONS: Record<DraftType, string> = {
  post: 'document-text',
  marketplace: 'bag',
  room: 'home',
  roommate: 'people',
  event: 'calendar',
  billchop: 'receipt',
  chore: 'checkmark-circle',
};

export default function DraftsListScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [filteredDrafts, setFilteredDrafts] = useState<Draft[]>([]);
  const [selectedType, setSelectedType] = useState<DraftType | 'all'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Get filter type from route params (if navigating from specific creation screen)
  const filterType = (route.params as any)?.filterType as DraftType | undefined;

  useEffect(() => {
    if (filterType) {
      setSelectedType(filterType);
    }
  }, [filterType]);

  const loadDrafts = useCallback(async () => {
    try {
      setIsLoading(true);
      const allDrafts = await draftsService.getAllDrafts();
      setDrafts(allDrafts);
      
      // Clean up old drafts periodically
      if (allDrafts.length > 0) {
        await draftsService.cleanupOldDrafts();
      }
    } catch (error) {
      devConsole.error('Failed to load drafts:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDrafts();
  }, [loadDrafts]);

  useEffect(() => {
    if (selectedType === 'all') {
      setFilteredDrafts(drafts);
    } else {
      setFilteredDrafts(drafts.filter(d => d.type === selectedType));
    }
  }, [drafts, selectedType]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadDrafts();
    setRefreshing(false);
  }, [loadDrafts]);

  const handleDraftPress = useCallback((draft: Draft) => {
    // Navigate to appropriate creation screen with draft data
    const draftId = draft.id;
    
    switch (draft.type) {
      case 'post':
      case 'marketplace':
      case 'room':
      case 'roommate':
      case 'event':
        navigation.navigate('CommunityCreation' as any, {
          type: draft.type,
          draftId,
        });
        break;
      case 'billchop':
        navigation.navigate('BillchopCreate' as any, { draftId });
        break;
      case 'chore':
        navigation.navigate('ChoreCreate' as any, { draftId });
        break;
    }
  }, [navigation]);

  const handleDeleteDraft = useCallback((draft: Draft) => {
    Alert.alert(
      'Delete Draft',
      'Are you sure you want to delete this draft?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await draftsService.deleteDraft(draft.id);
            await loadDrafts();
          },
        },
      ]
    );
  }, [loadDrafts]);

  const handleDeleteAll = useCallback(() => {
    Alert.alert(
      'Delete All Drafts',
      `Are you sure you want to delete all ${filteredDrafts.length} draft(s)?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: async () => {
            const type = selectedType === 'all' ? undefined : selectedType;
            await draftsService.deleteAllDrafts(type);
            await loadDrafts();
          },
        },
      ]
    );
  }, [filteredDrafts.length, selectedType, loadDrafts]);

  const renderDraftItem = (draft: Draft) => {
    const typeLabel = DRAFT_TYPE_LABELS[draft.type];
    const typeIcon = DRAFT_TYPE_ICONS[draft.type];
    const timeAgo = format(new Date(draft.updatedAt), 'MMM d, h:mm a');

    return (
      <TouchableOpacity
        key={draft.id}
        style={[styles.draftItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={() => handleDraftPress(draft)}
        activeOpacity={0.7}
      >
        {/* Thumbnail */}
        {draft.thumbnail ? (
          <Image
            source={{ uri: draft.thumbnail }}
            style={styles.thumbnail}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.thumbnail, styles.thumbnailPlaceholder, { backgroundColor: colors.surfaceVariant }]}>
            <Ionicons name={typeIcon as any} size={32} color={colors.textSecondary} />
          </View>
        )}

        {/* Content */}
        <View style={styles.draftContent}>
          <View style={styles.draftHeader}>
            <View style={styles.draftTypeBadge}>
              <Ionicons name={typeIcon as any} size={14} color={colors.primary} />
              <Text style={[styles.draftTypeText, { color: colors.primary }]}>{typeLabel}</Text>
            </View>
            <Text style={[styles.draftTime, { color: colors.textTertiary }]}>{timeAgo}</Text>
          </View>

          {draft.title && (
            <Text style={[styles.draftTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {draft.title}
            </Text>
          )}

          {draft.preview && (
            <Text style={[styles.draftPreview, { color: colors.textSecondary }]} numberOfLines={2}>
              {draft.preview}
            </Text>
          )}

          {draft.imageCount && draft.imageCount > 0 && (
            <View style={styles.draftMeta}>
              <Ionicons name="images" size={12} color={colors.textTertiary} />
              <Text style={[styles.draftMetaText, { color: colors.textTertiary }]}>
                {draft.imageCount} photo{draft.imageCount > 1 ? 's' : ''}
              </Text>
            </View>
          )}
        </View>

        {/* Actions */}
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeleteDraft(draft)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="trash-outline" size={20} color={colors.error} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const renderFilterTabs = () => {
    const types: Array<DraftType | 'all'> = ['all', 'post', 'marketplace', 'room', 'roommate', 'event', 'billchop', 'chore'];

    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterTabs}
        contentContainerStyle={styles.filterTabsContent}
      >
        {types.map((type) => {
          const isSelected = selectedType === type;
          const label = type === 'all' ? 'All' : DRAFT_TYPE_LABELS[type];
          const count = type === 'all' 
            ? drafts.length 
            : drafts.filter(d => d.type === type).length;

          return (
            <TouchableOpacity
              key={type}
              style={[
                styles.filterTab,
                isSelected && { backgroundColor: colors.primary },
                !isSelected && { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={() => setSelectedType(type)}
            >
              <Text
                style={[
                  styles.filterTabText,
                  { color: isSelected ? colors.textInverse : colors.textPrimary },
                ]}
              >
                {label} {count > 0 && `(${count})`}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    );
  };

  const listBottomPadding = Math.max((insets?.bottom || 0) + 160, 220);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        variant="screen"
        title="Drafts"
        onBackPress={() => navigation.goBack()}
        rightIcon="trash-outline"
        onRightPress={filteredDrafts.length > 0 ? handleDeleteAll : undefined}
      />

      <View style={{ paddingTop: 16 }}>
        {renderFilterTabs()}
      </View>

      {isLoading ? (
        <View style={[styles.emptyState, { paddingHorizontal: 16 }]}>
          <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>Loading drafts...</Text>
        </View>
      ) : filteredDrafts.length === 0 ? (
        <View style={[styles.emptyState, { paddingHorizontal: 16 }]}>
          <Ionicons name="document-text-outline" size={64} color={colors.textTertiary} />
          <Text style={[styles.emptyStateTitle, { color: colors.textPrimary }]}>
            No drafts found
          </Text>
          <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
            {selectedType === 'all'
              ? 'Start creating content and your drafts will appear here'
              : `No ${DRAFT_TYPE_LABELS[selectedType]} drafts yet`}
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.draftsList}
          contentContainerStyle={[
            styles.draftsListContent,
            {
              paddingHorizontal: 16,
              paddingTop: 24,
              paddingBottom: listBottomPadding,
            },
          ]}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
        >
          {filteredDrafts.map(renderDraftItem)}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filterTabs: {
    maxHeight: 50,
    borderBottomWidth: 1,
  },
  filterTabsContent: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  draftsList: {
    flex: 1,
  },
  draftsListContent: {
    gap: 12,
  },
  draftItem: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 12,
  },
  thumbnail: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  thumbnailPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  draftContent: {
    flex: 1,
    gap: 4,
  },
  draftHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  draftTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  draftTypeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  draftTime: {
    fontSize: 11,
  },
  draftTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 2,
  },
  draftPreview: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 2,
  },
  draftMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  draftMetaText: {
    fontSize: 11,
  },
  deleteButton: {
    padding: 8,
    justifyContent: 'center',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 12,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  emptyStateText: {
    fontSize: 14,
    textAlign: 'center',
  },
});

