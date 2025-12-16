import React, { useMemo, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
// Removed unused useUserStore import
import { useCommunityMetaStore } from '../state/stores/useCommunityMetaStore';
import { useCommunityPostsStore } from '../state/stores/useCommunityPostsStore';
import { useCommunityRoomsStore } from '../state/stores/useCommunityRoomsStore';
import { useCommunityMarketplaceStore } from '../state/stores/useCommunityMarketplaceStore';
import { useTheme } from '../context/ThemeContext';
import TopBar from '../components/TopBar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { devConsole } from '../utils/consoleCleanup';
import { OptimizedFlatList } from '../components/OptimizedFlatList';

export default function SearchScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation();
  const communityMembers = useCommunityMetaStore((state) => state.members);
  const communityPosts = useCommunityPostsStore((state) => state.posts);
  const roomListings = useCommunityRoomsStore((state) => state.roomListings);
  const marketplaceItems = useCommunityMarketplaceStore((state) => state.items);
  const [q, setQ] = useState('');
  const insets = useSafeAreaInsets();
  
  // ✅ NEW: Advanced filters
  const [selectedType, setSelectedType] = useState<'all' | 'members' | 'posts' | 'rooms' | 'marketplace'>('all');
  const [priceRange, setPriceRange] = useState<{ min: number; max: number } | null>(null);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  
  // ✅ NEW: Community-specific filters (moved from community screen)
  const [communityFilters, setCommunityFilters] = useState([
    { id: 'all', label: 'All', icon: 'grid', active: true },
    { id: 'marketplace', label: 'Marketplace', icon: 'storefront', active: false },
    { id: 'rooms', label: 'Rooms', icon: 'home', active: false },
    { id: 'roommate', label: 'Roommate', icon: 'people', active: false },
    { id: 'events', label: 'Events', icon: 'calendar', active: false },
    { id: 'posts', label: 'Posts', icon: 'document-text', active: false },
  ]);
  
  // ✅ NEW: Search history
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [showHistory, setShowHistory] = useState(true);
  
  // Load search history on mount
  useEffect(() => {
    loadSearchHistory();
  }, []);
  
  const loadSearchHistory = async () => {
    try {
      const history = await AsyncStorage.getItem('searchHistory');
      if (history) {
        setSearchHistory(JSON.parse(history));
      }
    } catch (error) {
      devConsole.error('Failed to load search history:', error);
    }
  };
  
  const saveSearchToHistory = async (query: string) => {
    if (!query.trim()) return;
    
    try {
      const newHistory = [query, ...searchHistory.filter(h => h !== query)].slice(0, 10);
      await AsyncStorage.setItem('searchHistory', JSON.stringify(newHistory));
      setSearchHistory(newHistory);
    } catch (error) {
      devConsole.error('Failed to save search history:', error);
    }
  };
  
  const clearSearchHistory = async () => {
    try {
      await AsyncStorage.removeItem('searchHistory');
      setSearchHistory([]);
    } catch (error) {
      devConsole.error('Failed to clear search history:', error);
    }
  };
  
  // ✅ NEW: Community filter handler
  const handleCommunityFilterPress = (filterId: string) => {
    setCommunityFilters(prev => 
      prev.map(filter => ({
        ...filter,
        active: filter.id === filterId
      }))
    );
  };

  const results = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return [] as { type: string; id: string; title: string; subtitle?: string; price?: number; payload: any }[];
    
    // Get active community filter
    const activeFilter = communityFilters.find(f => f.active);
    
    // Search with type filter and community filter
    let members = selectedType === 'all' || selectedType === 'members'
      ? communityMembers
          .filter(m => m.userName?.toLowerCase().includes(query))
          .map(m => ({ type: 'member', id: m.id, title: m.userName, subtitle: m.userEmail, payload: m }))
      : [];
      
    let posts = (selectedType === 'all' || selectedType === 'posts') && (activeFilter?.id === 'all' || activeFilter?.id === 'posts')
      ? communityPosts
          .filter(p => (p.title || '').toLowerCase().includes(query) || (p.content || '').toLowerCase().includes(query))
          .map(p => ({ type: 'post', id: p.id, title: p.title || p.content.slice(0, 40), subtitle: p.type, payload: p }))
      : [];
      
    let rooms = (selectedType === 'all' || selectedType === 'rooms') && (activeFilter?.id === 'all' || activeFilter?.id === 'rooms')
      ? roomListings
          .filter(r => {
            const matchesQuery = (r.title || '').toLowerCase().includes(query);
            const matchesPrice = !priceRange || (r.rent >= priceRange.min && r.rent <= priceRange.max);
            return matchesQuery && matchesPrice;
          })
          .map(r => ({ type: 'room', id: r.id, title: r.title, subtitle: r.city, price: r.rent, payload: r }))
      : [];
      
    let items = (selectedType === 'all' || selectedType === 'marketplace') && (activeFilter?.id === 'all' || activeFilter?.id === 'marketplace')
      ? marketplaceItems
          .filter(it => {
            const matchesQuery = (it.title || '').toLowerCase().includes(query);
            const matchesPrice = !priceRange || (it.price >= priceRange.min && it.price <= priceRange.max);
            return matchesQuery && matchesPrice;
          })
          .map(it => ({ type: 'marketplace', id: it.id, title: it.title, subtitle: it.category, price: it.price, payload: it }))
      : [];
      
    return [...members, ...posts, ...rooms, ...items].slice(0, 50);
  }, [q, selectedType, priceRange, communityMembers, communityPosts, roomListings, marketplaceItems, communityFilters]);

  function handlePress(item: { type: string; payload: any }) {
    const nav: any = navigation;
    if (item.type === 'member') return nav.navigate('UserProfile', { userId: item.payload.userId });
    if (item.type === 'post') return nav.navigate('UnifiedCommunityDetail', { contentId: item.payload.id, contentType: 'post' });
    if (item.type === 'room') return nav.navigate('UnifiedCommunityDetail', { contentId: item.payload.id, contentType: 'room' });
    if (item.type === 'marketplace') return nav.navigate('UnifiedCommunityDetail', { contentId: item.payload.id, contentType: 'marketplace' });
  }

  const bottomPadding = Math.max((insets?.bottom || 0) + 160, 200);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}> 
      <TopBar
        variant="screen"
        title="Search"
      />
      <View style={{ paddingHorizontal: 16, paddingTop: 24 }}>
      <View style={[styles.searchBar, { backgroundColor: colors.input, borderColor: colors.border }]}> 
        <Ionicons name="search" size={18} color={colors.textSecondary} />
        <TextInput
          value={q}
          onChangeText={(text) => {
            setQ(text);
            setShowHistory(text.length === 0);
          }}
          onSubmitEditing={() => {
            if (q.trim()) {
              saveSearchToHistory(q.trim());
              setShowHistory(false);
            }
          }}
          placeholder="Search members, posts, rooms, items"
          placeholderTextColor={colors.placeholder}
          style={[styles.input, { color: colors.textPrimary }]}
          autoFocus
        />
        {q.length > 0 && (
          <TouchableOpacity onPress={() => {
            setQ('');
            setShowHistory(true);
          }}>
            <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
        <TouchableOpacity onPress={() => setShowAdvancedFilters(!showAdvancedFilters)}>
          <Ionicons 
            name={showAdvancedFilters ? "options" : "options-outline"} 
            size={20} 
            color={colors.primary} 
          />
        </TouchableOpacity>
      </View>
      
      {/* ✅ NEW: Filter Type Chips */}
      <View style={[styles.filterChipsContainer, { paddingHorizontal: 0 }]}>
        {['all', 'members', 'posts', 'rooms', 'marketplace'].map((type) => (
          <TouchableOpacity
            key={type}
            style={[
              styles.filterChip,
              {
                backgroundColor: selectedType === type ? colors.primary : (isDark ? '#1F2937' : '#FFFFFF'),
                borderColor: selectedType === type ? colors.primary : colors.border,
              }
            ]}
            onPress={() => setSelectedType(type as any)}
          >
            <Text style={[
              styles.filterChipText,
              { color: selectedType === type ? '#FFFFFF' : colors.textPrimary }
            ]}>
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      
      {/* ✅ NEW: Community Filter Chips (moved from community screen) */}
      <View style={[styles.communityFilterContainer, { paddingHorizontal: 0 }]}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.communityFilterScroll}
        >
          {communityFilters.map((filter) => (
            <TouchableOpacity
              key={filter.id}
              style={[
                styles.communityFilterChip,
                {
                  backgroundColor: filter.active ? colors.primary : 'transparent',
                  borderColor: filter.active ? colors.primary : colors.border,
                }
              ]}
              onPress={() => handleCommunityFilterPress(filter.id)}
            >
              <Ionicons 
                name={filter.icon as any} 
                size={14} 
                color={filter.active ? '#fff' : colors.textSecondary} 
              />
              <Text style={[
                styles.communityFilterText,
                { color: filter.active ? '#fff' : colors.textSecondary }
              ]}>
                {filter.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      
      {/* ✅ NEW: Advanced Filters Panel */}
      {showAdvancedFilters && (
        <View style={[styles.advancedFilters, { backgroundColor: isDark ? '#1F2937' : '#F9FAFB', borderColor: colors.border }]}>
          <Text style={[styles.filterTitle, { color: colors.textPrimary }]}>Price Range</Text>
          <View style={styles.priceInputs}>
            <TextInput
              style={[styles.priceInput, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border }]}
              placeholder="Min"
              placeholderTextColor={colors.placeholder}
              keyboardType="numeric"
              value={priceRange?.min.toString() || ''}
              onChangeText={(text) => {
                const min = parseInt(text) || 0;
                setPriceRange({ min, max: priceRange?.max || 1000 });
              }}
            />
            <Text style={{ color: colors.textSecondary, marginHorizontal: 8 }}>to</Text>
            <TextInput
              style={[styles.priceInput, { backgroundColor: colors.input, color: colors.textPrimary, borderColor: colors.border }]}
              placeholder="Max"
              placeholderTextColor={colors.placeholder}
              keyboardType="numeric"
              value={priceRange?.max.toString() || ''}
              onChangeText={(text) => {
                const max = parseInt(text) || 1000;
                setPriceRange({ min: priceRange?.min || 0, max });
              }}
            />
          </View>
          <TouchableOpacity
            style={[styles.clearFiltersButton, { backgroundColor: colors.primary }]}
            onPress={() => setPriceRange(null)}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>Clear Filters</Text>
          </TouchableOpacity>
        </View>
      )}
      
      </View>

      {/* ✅ NEW: Search History (shown when no query) */}
      {showHistory && searchHistory.length > 0 && q.length === 0 ? (
        <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary }}>Recent Searches</Text>
            <TouchableOpacity onPress={clearSearchHistory}>
              <Text style={{ fontSize: 13, color: colors.primary }}>Clear All</Text>
            </TouchableOpacity>
          </View>
          <OptimizedFlatList
            data={searchHistory}
            keyExtractor={(item, index) => `history-${index}`}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => {
                  setQ(item);
                  setShowHistory(false);
                  saveSearchToHistory(item);
                }}
                style={[styles.historyItem, { backgroundColor: isDark ? '#1F2937' : '#F9FAFB', borderColor: colors.border }]}
              >
                <Ionicons name="time-outline" size={18} color={colors.textSecondary} />
                <Text style={[styles.historyText, { color: colors.textPrimary }]}>{item}</Text>
                <TouchableOpacity
                  onPress={() => {
                    const newHistory = searchHistory.filter(h => h !== item);
                    setSearchHistory(newHistory);
                    AsyncStorage.setItem('searchHistory', JSON.stringify(newHistory));
                  }}
                  style={{ padding: 4 }}
                >
                  <Ionicons name="close" size={16} color={colors.textTertiary} />
                </TouchableOpacity>
              </TouchableOpacity>
            )}
            contentContainerStyle={{ paddingBottom: bottomPadding }}
          />
        </View>
      ) : (
      <OptimizedFlatList
        data={results}
        keyExtractor={(it) => `${it.type}-${it.id}`}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => handlePress(item)} style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}> 
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowText, { color: colors.textPrimary }]}>{item.title}</Text>
              {item.subtitle && (
                <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>{item.subtitle}</Text>
              )}
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              {item.price !== undefined && (
                <Text style={{ color: colors.primary, fontSize: 14, fontWeight: '700', marginBottom: 4 }}>
                  ${item.price}
                </Text>
              )}
              <Text style={{ color: colors.textSecondary, fontSize: 11 }}>{item.type}</Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={{ color: colors.textSecondary, paddingTop: 40, textAlign: 'center' }}>Type to search…</Text>}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: bottomPadding,
        }}
      />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchBar: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 16, 
    paddingHorizontal: 12, 
    borderRadius: 12, 
    borderWidth: 1 
  },
  input: { flex: 1, paddingVertical: 10, paddingHorizontal: 8 },
  filterChipsContainer: {
    flexDirection: 'row',
    paddingBottom: 12,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  advancedFilters: {
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  filterTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  priceInputs: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  priceInput: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 14,
  },
  clearFiltersButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  // ✅ NEW: Community Filter Styles (moved from community screen)
  communityFilterContainer: {
    marginBottom: 12,
  },
  communityFilterScroll: {
    gap: 8,
  },
  communityFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 6,
  },
  communityFilterText: {
    fontSize: 12,
    fontWeight: '500',
  },
  row: { 
    marginBottom: 12, 
    padding: 12, 
    borderRadius: 12, 
    borderWidth: 1, 
    flexDirection: 'row', 
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowText: { fontSize: 14, fontWeight: '600' },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  historyText: {
    flex: 1,
    fontSize: 14,
  },
});


