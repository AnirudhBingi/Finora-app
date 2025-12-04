import React from 'react';
import { View, Text, FlatList, TouchableOpacity } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useUserStore } from '../state/useUserStore';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';

export default function MyPostsScreen() {
  const { colors } = useTheme();
  const { currentUser, communityPosts } = useUserStore();
  const minePosts = communityPosts.filter(p => p.userId === currentUser?.id);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar
        variant="screen"
        title="My Posts"
        showBack={true}
        showSettings={true}
        showProfile={false}
        showNotifications={false}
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
        ListEmptyComponent={<Text style={{ color: colors.textSecondary, padding: 16 }}>No posts yet</Text>}
      />
    </View>
  );
}


