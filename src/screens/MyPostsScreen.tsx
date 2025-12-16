import React from 'react';
import { View, Text, FlatList, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useCommunityPostsStore } from '../state/stores/useCommunityPostsStore';
import TopBar from '../components/TopBar';

export default function MyPostsScreen() {
  const { colors } = useTheme();
  const { currentUser } = useProfileStore();
  const communityPosts = useCommunityPostsStore((state) => state.posts);
  const insets = useSafeAreaInsets();
  const minePosts = communityPosts.filter(p => p.userId === currentUser?.id);
  const bottomPadding = Math.max((insets?.bottom || 0) + 120, 160);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar
        variant="screen"
        title="My Posts"
      />
      <FlatList
        data={minePosts}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => (
          <TouchableOpacity style={{ marginHorizontal: 16, marginTop: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
            <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{item.title || item.type}</Text>
            <Text style={{ color: colors.textSecondary }} numberOfLines={2}>{item.content}</Text>
          </TouchableOpacity>
        )}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: bottomPadding,
        }}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 80 }}>
            <Text style={{ color: colors.textSecondary }}>No posts yet</Text>
          </View>
        }
      />
    </View>
  );
}


