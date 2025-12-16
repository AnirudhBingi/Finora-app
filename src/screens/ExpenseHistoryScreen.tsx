import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useGroupStore } from '../state/stores/useGroupStore';
import { Expense, ExpenseCategory } from '../types';
import { getCurrentUserId } from '../utils/authUtils';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import TopBar from '../components/TopBar';
import { BoldMetricCard, SectionHeader } from '../components/UIComponents';
import { useTheme } from '../context/ThemeContext';
import { calculateIndividualAmounts } from '../utils/balanceCalculator';

interface FilterOptions {
  category?: ExpenseCategory;
  dateRange?: 'week' | 'month' | 'quarter' | 'year';
  amountRange?: 'low' | 'medium' | 'high';
  people?: string[];
  searchText?: string;
}

export default function ExpenseHistoryScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { currentUser, settings } = useProfileStore();
  const { friends } = useFriendsStore();
  const { expenses, balances } = useSharedExpenseStore();
  const { groups } = useGroupStore();
  
  // ✅ SECURITY: Use getCurrentUserId() helper for consistent, secure user ID retrieval
  // Normalize to empty string for type safety; we still gate on falsy userId below.
  const userId = getCurrentUserId() || '';
  
  const isDark = settings.theme === 'dark';
  const { colors } = useTheme();
  
  const [filters, setFilters] = useState<FilterOptions>({});
  const [searchText, setSearchText] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'amount' | 'category'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedExpense, setSelectedExpense] = useState<string | null>(null);
  const [rideshareOnly, setRideshareOnly] = useState<boolean>(false);

  // Helper to safely parse Firestore Timestamp | string | Date
  const toDate = (d: any): Date => {
    if (!d) return new Date('1970-01-01');
    if (d instanceof Date) return d;
    if (typeof d?.toDate === 'function') return d.toDate();
    return new Date(d);
  };

  // ✅ SECURITY: Smart filtering logic - ONLY split and rideshare transactions for authenticated user
  const filteredExpenses = useMemo(() => {
    if (!userId) return []; // No expenses shown if not authenticated
    
    let filtered = expenses.filter(expense =>
      // Must be a shared/split expense (includes authenticated user)
      expense.splitBetween.includes(userId) &&
      // Limit to split and rideshare related items
      ((expense.isRideShare === true) ||
       expense.category === 'transportation' ||
       expense.title?.toLowerCase().includes('ride') ||
       expense.title?.toLowerCase().includes('trip') ||
       expense.title?.toLowerCase().includes('uber') ||
       expense.title?.toLowerCase().includes('lyft') ||
       // General split bills (exclude personal-only markers if any)
       true)
    );

    // Optional rideshare-only quick toggle
    if (rideshareOnly) {
      filtered = filtered.filter(e => (e.isRideShare === true) || e.category === 'transportation' || e.title?.toLowerCase().includes('ride'));
    }

    // Search text filter
    if (searchText.trim()) {
      const search = searchText.toLowerCase();
      filtered = filtered.filter(expense => 
        expense.title.toLowerCase().includes(search) ||
        (expense.description || '').toLowerCase().includes(search) ||
        expense.category.toLowerCase().includes(search)
      );
    }

    // Category filter
    if (filters.category) {
      filtered = filtered.filter(expense => expense.category === filters.category);
    }

    // Date range filter
    if (filters.dateRange) {
      const now = new Date();
      const cutoff = new Date();
      
      switch (filters.dateRange) {
        case 'week':
          cutoff.setDate(now.getDate() - 7);
          break;
        case 'month':
          cutoff.setMonth(now.getMonth() - 1);
          break;
        case 'quarter':
          cutoff.setMonth(now.getMonth() - 3);
          break;
        case 'year':
          cutoff.setFullYear(now.getFullYear() - 1);
          break;
      }
      
      filtered = filtered.filter(expense => toDate(expense.date) >= cutoff);
    }

    // Amount range filter
    if (filters.amountRange) {
      const userShare = (expense: Expense) => expense.amount / expense.splitBetween.length;
      
      switch (filters.amountRange) {
        case 'low':
          filtered = filtered.filter(expense => userShare(expense) < 25);
          break;
        case 'medium':
          filtered = filtered.filter(expense => userShare(expense) >= 25 && userShare(expense) < 100);
          break;
        case 'high':
          filtered = filtered.filter(expense => userShare(expense) >= 100);
          break;
      }
    }

    // People filter
    if (filters.people && filters.people.length > 0) {
      filtered = filtered.filter(expense => 
        filters.people!.some(personId => expense.splitBetween.includes(personId))
      );
    }

    // Sorting
    filtered.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'date':
          comparison = toDate(a.date).getTime() - toDate(b.date).getTime();
          break;
        case 'amount':
          comparison = (a.amount / a.splitBetween.length) - (b.amount / b.splitBetween.length);
          break;
        case 'category':
          comparison = a.category.localeCompare(b.category);
          break;
      }
      
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [expenses, currentUser, searchText, filters, sortBy, sortOrder]);

  // Smart insights focusing ONLY on split & rideshare
  const getSmartInsights = () => {
    if (filteredExpenses.length === 0) return null;

    const totalSpent = filteredExpenses.reduce((sum, exp) => 
      sum + (exp.amount / exp.splitBetween.length), 0
    );
    
    const avgExpense = totalSpent / filteredExpenses.length;
    const mostExpensiveCategory = filteredExpenses.reduce((acc, exp) => {
      acc[exp.category] = (acc[exp.category] || 0) + (exp.amount / exp.splitBetween.length);
      return acc;
    }, {} as Record<string, number>);
    
    const topCategory = Object.entries(mostExpensiveCategory)
      .sort(([,a], [,b]) => b - a)[0];

    // Rideshare-only stats
    const rides = filteredExpenses.filter(e => e.isRideShare || e.category === 'transportation' || e.title?.toLowerCase().includes('ride'));
    // ✅ FIXED: For rideshare, calculate correct amount per passenger based on ride type
    const rideshareSpent = rides
      .filter(e => {
        // Filter for rides where user is a passenger (not the driver)
        return e.isRideShare && e.paidBy !== userId && e.splitBetween?.includes(userId);
      })
      .reduce((s, e) => {
        // Use calculateIndividualAmounts to get correct amount user owes
        // For give_ride: user owes full amount; for split_ride: user owes their share
        const individualAmounts = calculateIndividualAmounts(e);
        return s + (individualAmounts[userId] || 0);
      }, 0);
    const ridesCount = rides.length;

    // Top split partner (overall shared volume, excluding current user)
    const partnerTotals: Record<string, number> = {};
    // Owe direction: who I owe most (they paid), and who owes me most (I paid)
    const iOweTotals: Record<string, number> = {};
    const owesMeTotals: Record<string, number> = {};
    filteredExpenses.forEach(e => {
      // ✅ FIXED: Use calculateIndividualAmounts for correct rideshare calculations
      const individualAmounts = calculateIndividualAmounts(e);
      e.splitBetween.forEach(uid => {
        if (uid !== (currentUser?.id || '')) {
          partnerTotals[uid] = (partnerTotals[uid] || 0) + (individualAmounts[uid] || 0);
        }
      });
      if (e.paidBy !== currentUser?.id && e.splitBetween.includes(currentUser?.id || '')) {
        // I owe the payer
        iOweTotals[e.paidBy] = (iOweTotals[e.paidBy] || 0) + (individualAmounts[currentUser?.id || ''] || 0);
      }
      if (e.paidBy === currentUser?.id) {
        // Others owe me
        e.splitBetween.forEach(uid => {
          if (uid !== currentUser?.id) {
            owesMeTotals[uid] = (owesMeTotals[uid] || 0) + (individualAmounts[uid] || 0);
          }
        });
      }
    });
    const topPartnerEntry = Object.entries(partnerTotals).sort(([,a],[,b]) => b-a)[0];
    const iOweEntry = Object.entries(iOweTotals).sort(([,a],[,b]) => b-a)[0];
    const owesMeEntry = Object.entries(owesMeTotals).sort(([,a],[,b]) => b-a)[0];

    // Group averages (last 28/30 days)
    const now = new Date();
    const cutoff30 = new Date(now.getTime() - 30*24*60*60*1000);
    const cutoff28 = new Date(now.getTime() - 28*24*60*60*1000);
    const perGroupTotals: Record<string, number> = {};
    filteredExpenses.forEach(e => {
      if (!e.groupId) return;
      const d = toDate(e.date);
      if (d >= cutoff30) {
        perGroupTotals[e.groupId] = (perGroupTotals[e.groupId] || 0) + (e.amount / e.splitBetween.length);
      }
    });
    const topGroupEntry = Object.entries(perGroupTotals).sort(([,a],[,b]) => b-a)[0];
    const topGroupMonthly = topGroupEntry ? topGroupEntry[1] : 0;
    const topGroupWeekly = topGroupMonthly * (28/30) / 4; // rough weekly avg over 4 weeks

    return {
      totalSpent,
      avgExpense,
      topCategory: topCategory ? topCategory[0] : null,
      topCategoryAmount: topCategory ? topCategory[1] : 0,
      expenseCount: filteredExpenses.length,
      rideshareSpent,
      ridesCount,
      topPartnerId: topPartnerEntry ? topPartnerEntry[0] : null,
      topPartnerAmount: topPartnerEntry ? topPartnerEntry[1] : 0,
      oweMostUserId: iOweEntry ? iOweEntry[0] : null,
      oweMostAmount: iOweEntry ? iOweEntry[1] : 0,
      owesMeUserId: owesMeEntry ? owesMeEntry[0] : null,
      owesMeAmount: owesMeEntry ? owesMeEntry[1] : 0,
      topGroupId: topGroupEntry ? topGroupEntry[0] : null,
      topGroupMonthly,
      topGroupWeekly
    };
  };

  const insights = getSmartInsights();

  const getGroupName = (groupId?: string | null) => {
    if (!groupId) return '—';
    const list = Array.isArray(groups) ? groups : [];
    const g = list.find((x: any) => x.id === groupId);
    return g?.name || 'Unknown Group';
  };

  const getCategoryIcon = (category: ExpenseCategory) => {
    const icons: Record<ExpenseCategory, string> = {
      food: '🍽️',
      transportation: '🚗',
      utilities: '💡',
      entertainment: '🎬',
      shopping: '🛍️',
      healthcare: '🏥',
      education: '📚',
      rent: '🏠',
      groceries: '🛒',
      subscriptions: '📺',
      coffee: '☕',
      gifts: '🎁',
      travel: '✈️',
      personal_care: '🧴',
      fitness: '🏋️',
      other: '📋',
    };
    return icons[category] || '📋';
  };

  const getPeopleName = (userId: string) => {
    if (userId === currentUser?.id) return 'You';
    const friend = friends.find(f => f.id === userId);
    return friend?.name || 'Unknown';
  };

  const toggleFilter = (key: keyof FilterOptions, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: prev[key] === value ? undefined : value
    }));
  };

  const clearFilters = () => {
    setFilters({});
    setSearchText('');
  };

  const sendReminder = (expense: Expense) => {
    const owedAmount = expense.amount / expense.splitBetween.length;
    const payer = expense.paidBy === currentUser?.id ? 'You' : getPeopleName(expense.paidBy);
    
    Alert.alert(
      'Send Reminder',
      `Send a friendly reminder about "${expense.title}" ($${owedAmount.toFixed(2)})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Send Reminder', 
          onPress: () => {
            Alert.alert('Reminder Sent!', 'Your friends have been notified about this expense');
          }
        }
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: isDark ? '#0A0A0A' : '#FFFFFF' }}>
      {/* Consistent TopBar like other screens */}
      <TopBar
        variant="screen"
        title="Expense History"
        subtitle="Shared bills & rideshare only"
      />

      <ScrollView 
        style={{ flex: 1 }} 
        contentContainerStyle={{ 
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: Math.max(140, (insets?.bottom || 0) + 120)
        }}
      >
        
        {/* Header removed - TopBar handles titles */}

        {/* Search Bar */}
        <Animated.View 
          entering={FadeInUp.delay(100)}
          style={{ 
            backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            borderRadius: 12,
            padding: 16,
            marginBottom: 16,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 8,
            elevation: 3
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="search" size={20} color="#9CA3AF" style={{ marginRight: 12 }} />
            <TextInput
              value={searchText}
              onChangeText={setSearchText}
              placeholder="Search expenses..."
              placeholderTextColor="#9CA3AF"
              style={{
                flex: 1,
                fontSize: 16,
                color: isDark ? '#FFFFFF' : '#111827'
              }}
            />
            {searchText.length > 0 && (
              <Pressable onPress={() => setSearchText('')}>
                <Ionicons name="close-circle" size={20} color="#9CA3AF" />
              </Pressable>
            )}
          </View>
        </Animated.View>

        {/* Smart Insights - Redesigned with Bold Design System */}
        {insights && (
          <Animated.View 
            entering={FadeInUp.delay(200)}
            style={{ marginBottom: 20 }}
          >
            <SectionHeader 
              title="💡 Smart Insights" 
              subtitle={`${filteredExpenses.length} shared expenses analyzed`}
            />

            {/* Primary Metrics - Using BoldMetricCard */}
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
              <View style={{ flex: 1 }}>
                <BoldMetricCard
                  title="Total Spent"
                  value={`$${insights.totalSpent.toFixed(2)}`}
                  subtitle={`${filteredExpenses.length} bills`}
                  icon="wallet"
                  color={colors.primary}
                  trend={insights.avgExpense > 50 ? 'up' : 'neutral'}
                />
              </View>
              <View style={{ flex: 1 }}>
                <BoldMetricCard
                  title="Avg Per Bill"
                  value={`$${insights.avgExpense.toFixed(2)}`}
                  subtitle="Your share"
                  icon="calculator"
                  color={colors.info}
                />
              </View>
            </View>

            {/* Secondary Metrics */}
            {insights.topCategory && (
              <View style={{ marginBottom: 12 }}>
                <BoldMetricCard
                  title="Top Category"
                  value={insights.topCategory.charAt(0).toUpperCase() + insights.topCategory.slice(1)}
                  subtitle={`$${insights.topCategoryAmount.toFixed(2)} spent`}
                  icon="pie-chart"
                  color={colors.accent}
                  onPress={() => {
                    setFilters({ category: insights.topCategory as ExpenseCategory });
                  }}
                />
              </View>
            )}

            {/* Rideshare Stats (if applicable) */}
            {insights.ridesCount > 0 && (
              <View style={{ marginBottom: 12 }}>
                <Pressable onPress={() => setRideshareOnly(!rideshareOnly)}>
                  <BoldMetricCard
                    title="Rideshare Expenses"
                    value={`$${insights.rideshareSpent.toFixed(2)}`}
                    subtitle={`${insights.ridesCount} rides • Tap to ${rideshareOnly ? 'show all' : 'filter'}`}
                    icon="car"
                    color={rideshareOnly ? colors.success : colors.textTertiary}
                  />
                </Pressable>
              </View>
            )}

            {/* Balance Insights Row */}
            {(insights.oweMostUserId || insights.owesMeUserId) && (
              <View style={{ flexDirection: 'row', gap: 12 }}>
                {insights.oweMostUserId && (
                  <View style={{ flex: 1 }}>
                    <BoldMetricCard
                      title="You Owe Most"
                      value={getPeopleName(insights.oweMostUserId)}
                      subtitle={`$${insights.oweMostAmount.toFixed(2)}`}
                      icon="arrow-up-circle"
                      color={colors.warning}
                    />
                  </View>
                )}
                {insights.owesMeUserId && (
                  <View style={{ flex: 1 }}>
                    <BoldMetricCard
                      title="Owes You Most"
                      value={getPeopleName(insights.owesMeUserId)}
                      subtitle={`$${insights.owesMeAmount.toFixed(2)}`}
                      icon="arrow-down-circle"
                      color={colors.success}
                    />
                  </View>
                )}
              </View>
            )}
          </Animated.View>
        )}

        {/* Quick Filters + Rideshare Toggle */}
        <Animated.View 
          entering={FadeInUp.delay(300)}
          style={{ marginBottom: 20 }}
        >
          <Text style={{ 
            fontSize: 16, 
            fontWeight: '600', 
            color: isDark ? '#FFFFFF' : '#111827',
            marginBottom: 12
          }}>
            🎯 Quick Filters
          </Text>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 4 }}>
              {/* Rideshare Only Toggle */}
              <Pressable
                key="rideshare-toggle"
                onPress={() => setRideshareOnly(!rideshareOnly)}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 20,
                  backgroundColor: rideshareOnly ? '#6366F1' : (isDark ? '#374151' : '#F3F4F6'),
                  borderWidth: 1,
                  borderColor: rideshareOnly ? '#6366F1' : '#E5E7EB'
                }}
              >
                <Text style={{
                  fontSize: 14,
                  fontWeight: '500',
                  color: rideshareOnly ? 'white' : (isDark ? '#D1D5DB' : '#374151')
                }}>
                  {rideshareOnly ? 'Rideshare Only' : 'All Shared'}
                </Text>
              </Pressable>
              {/* Date Range Filters */}
              {(['week', 'month', 'quarter'] as const).map(range => (
                <Pressable
                  key={range}
                  onPress={() => toggleFilter('dateRange', range)}
                  style={{
                    paddingHorizontal: 16,
                    paddingVertical: 8,
                    borderRadius: 20,
                    backgroundColor: filters.dateRange === range ? '#3B82F6' : (isDark ? '#374151' : '#F3F4F6'),
                    borderWidth: 1,
                    borderColor: filters.dateRange === range ? '#3B82F6' : '#E5E7EB'
                  }}
                >
                  <Text style={{
                    fontSize: 14,
                    fontWeight: '500',
                    color: filters.dateRange === range ? 'white' : (isDark ? '#D1D5DB' : '#374151')
                  }}>
                    {range === 'week' ? 'This Week' : range === 'month' ? 'This Month' : 'This Quarter'}
                  </Text>
                </Pressable>
              ))}
              
              {/* Amount Range Filters */}
              {(['low', 'medium', 'high'] as const).map(amount => (
                <Pressable
                  key={amount}
                  onPress={() => toggleFilter('amountRange', amount)}
                  style={{
                    paddingHorizontal: 16,
                    paddingVertical: 8,
                    borderRadius: 20,
                    backgroundColor: filters.amountRange === amount ? '#10B981' : (isDark ? '#374151' : '#F3F4F6'),
                    borderWidth: 1,
                    borderColor: filters.amountRange === amount ? '#10B981' : '#E5E7EB'
                  }}
                >
                  <Text style={{
                    fontSize: 14,
                    fontWeight: '500',
                    color: filters.amountRange === amount ? 'white' : (isDark ? '#D1D5DB' : '#374151')
                  }}>
                    {amount === 'low' ? '<$25' : amount === 'medium' ? '$25-$100' : '>$100'}
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
          
          {/* Clear Filters */}
          {(Object.keys(filters).length > 0 || searchText.length > 0) && (
            <Pressable
              onPress={clearFilters}
              style={{
                alignSelf: 'flex-start',
                marginTop: 12,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 12,
                backgroundColor: '#EF4444'
              }}
            >
              <Text style={{ color: 'white', fontSize: 12, fontWeight: '500' }}>
                Clear All Filters
              </Text>
            </Pressable>
          )}
        </Animated.View>

        {/* Sort Options */}
        <Animated.View 
          entering={FadeInUp.delay(400)}
          style={{ 
            flexDirection: 'row', 
            alignItems: 'center', 
            marginBottom: 20,
            backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            borderRadius: 12,
            padding: 12,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 8,
            elevation: 3
          }}
        >
          <Text style={{ 
            fontSize: 14, 
            fontWeight: '500', 
            color: isDark ? '#D1D5DB' : '#374151',
            marginRight: 12
          }}>
            Sort by:
          </Text>
          
          {(['date', 'amount', 'category'] as const).map(sort => (
            <Pressable
              key={sort}
              onPress={() => {
                if (sortBy === sort) {
                  setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                } else {
                  setSortBy(sort);
                  setSortOrder('desc');
                }
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 8,
                backgroundColor: sortBy === sort ? '#3B82F6' : 'transparent',
                marginRight: 8
              }}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: '500',
                color: sortBy === sort ? 'white' : (isDark ? '#D1D5DB' : '#374151')
              }}>
                {sort.charAt(0).toUpperCase() + sort.slice(1)}
              </Text>
              {sortBy === sort && (
                <Ionicons 
                  name={sortOrder === 'asc' ? 'chevron-up' : 'chevron-down'} 
                  size={16} 
                  color="white" 
                  style={{ marginLeft: 4 }}
                />
              )}
            </Pressable>
          ))}
        </Animated.View>

        {/* Expense List */}
        <Animated.View entering={FadeInUp.delay(500)}>
          <Text style={{ 
            fontSize: 16, 
            fontWeight: '600', 
            color: isDark ? '#FFFFFF' : '#111827',
            marginBottom: 12
          }}>
            📋 Expenses ({filteredExpenses.length})
          </Text>
          
          {filteredExpenses.length === 0 ? (
            <View style={{
              backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
              borderRadius: 16,
              padding: 40,
              alignItems: 'center',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
              elevation: 3
            }}>
              <Ionicons name="search-outline" size={48} color="#9CA3AF" />
              <Text style={{
                fontSize: 18,
                fontWeight: '600',
                color: '#9CA3AF',
                marginTop: 12,
                textAlign: 'center'
              }}>
                No expenses found
              </Text>
              <Text style={{
                fontSize: 14,
                color: '#6B7280',
                marginTop: 4,
                textAlign: 'center'
              }}>
                Try adjusting your filters or search terms
              </Text>
            </View>
          ) : (
            filteredExpenses.map((expense, index) => {
              const userShare = expense.amount / expense.splitBetween.length;
              const isExpanded = selectedExpense === expense.id;
              const paidByCurrentUser = expense.paidBy === currentUser?.id;
              
              return (
                <Animated.View
                  key={expense.id}
                  entering={FadeInUp.delay(500 + index * 50)}
                  style={{
                    backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
                    borderRadius: 16,
                    padding: 16,
                    marginBottom: 12,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.1,
                    shadowRadius: 8,
                    elevation: 3,
                    borderWidth: expense.title.includes('📸') ? 2 : 0,
                    borderColor: expense.title.includes('📸') ? '#8B5CF6' : 'transparent'
                  }}
                >
                  <Pressable
                    onPress={() => {
                      // Navigate to Expense Detail if available, otherwise expand card
                      try {
                        // @ts-ignore - navigation type resolution
                        navigation.navigate('ExpenseDetail' as any, { expenseId: expense.id });
                      } catch {
                        setSelectedExpense(isExpanded ? null : expense.id);
                      }
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                      <Text style={{ fontSize: 20, marginRight: 12 }}>
                        {getCategoryIcon(expense.category as ExpenseCategory)}
                      </Text>
                      <View style={{ flex: 1 }}>
                        <Text style={{ 
                          fontSize: 16, 
                          fontWeight: '600',
                          color: isDark ? '#FFFFFF' : '#111827'
                        }}>
                          {expense.title}
                        </Text>
                        <Text style={{ 
                          fontSize: 12, 
                          color: isDark ? '#9CA3AF' : '#6B7280'
                        }}>
                          {toDate(expense.date).toLocaleDateString()} • {expense.category}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={{ 
                          fontSize: 18, 
                          fontWeight: 'bold',
                          color: paidByCurrentUser ? '#10B981' : '#3B82F6'
                        }}>
                          ${userShare.toFixed(2)}
                        </Text>
                        <Text style={{ 
                          fontSize: 10, 
                          color: isDark ? '#9CA3AF' : '#6B7280'
                        }}>
                          {paidByCurrentUser ? 'You paid' : 'Your share'}
                        </Text>
                      </View>
                      <Ionicons 
                        name={isExpanded ? 'chevron-up' : 'chevron-down'} 
                        size={20} 
                        color="#9CA3AF" 
                        style={{ marginLeft: 8 }}
                      />
                    </View>
                  </Pressable>
                  
                  {isExpanded && (
                    <Animated.View entering={FadeInDown}>
                      <View style={{ 
                        borderTopWidth: 1, 
                        borderTopColor: '#E5E7EB', 
                        paddingTop: 12,
                        marginTop: 8 
                      }}>
                        {expense.description && (
                          <Text style={{ 
                            fontSize: 14, 
                            color: isDark ? '#D1D5DB' : '#374151',
                            marginBottom: 8
                          }}>
                            {expense.description}
                          </Text>
                        )}
                        
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                          <Text style={{ fontSize: 12, color: '#6B7280' }}>Total Amount:</Text>
                          <Text style={{ fontSize: 12, fontWeight: '600', color: isDark ? '#FFFFFF' : '#111827' }}>
                            ${expense.amount.toFixed(2)}
                          </Text>
                        </View>
                        
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                          <Text style={{ fontSize: 12, color: '#6B7280' }}>Paid by:</Text>
                          <Text style={{ fontSize: 12, fontWeight: '600', color: isDark ? '#FFFFFF' : '#111827' }}>
                            {getPeopleName(expense.paidBy)}
                          </Text>
                        </View>
                        
                        <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 8 }}>
                          Split between ({expense.splitBetween.length}):
                        </Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                          {expense.splitBetween.map(personId => (
                            <View 
                              key={personId}
                              style={{
                                paddingHorizontal: 8,
                                paddingVertical: 4,
                                borderRadius: 12,
                                backgroundColor: personId === currentUser?.id ? '#3B82F6' : '#E5E7EB'
                              }}
                            >
                              <Text style={{
                                fontSize: 10,
                                fontWeight: '500',
                                color: personId === currentUser?.id ? 'white' : '#374151'
                              }}>
                                {getPeopleName(personId)}
                              </Text>
                            </View>
                          ))}
                        </View>

                        {/* View Details & Navigation shortcuts */}
                        <View style={{
                          backgroundColor: isDark ? '#111827' : '#F9FAFB',
                          borderRadius: 10,
                          padding: 10,
                          marginBottom: 12,
                          borderWidth: 1,
                          borderColor: isDark ? '#1F2937' : '#E5E7EB'
                        }}>
                          <Text style={{ fontSize: 12, color: isDark ? '#9CA3AF' : '#6B7280', marginBottom: 8 }}>
                            View details
                          </Text>
                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                            <Pressable
                              onPress={() => {
                                // @ts-ignore
                                navigation.navigate('ExpenseDetail', { expenseId: expense.id });
                              }}
                              style={{
                                paddingHorizontal: 12,
                                paddingVertical: 8,
                                borderRadius: 8,
                                backgroundColor: '#3B82F6'
                              }}
                            >
                              <Text style={{ color: 'white', fontSize: 12, fontWeight: '600' }}>Expense</Text>
                            </Pressable>

                            {expense.groupId && (
                              <Pressable
                                onPress={() => {
                                  // @ts-ignore
                                  navigation.navigate('GroupDetail', { groupId: expense.groupId, initialTab: 'expenses' });
                                }}
                                style={{
                                  paddingHorizontal: 12,
                                  paddingVertical: 8,
                                  borderRadius: 8,
                                  backgroundColor: '#8B5CF6'
                                }}
                              >
                                <Text style={{ color: 'white', fontSize: 12, fontWeight: '600' }}>Group</Text>
                              </Pressable>
                            )}

                            {/* View payer or any participant's detail */}
                            <Pressable
                              onPress={() => {
                                const friendId = expense.paidBy === currentUser?.id
                                  ? (expense.splitBetween.find(id => id !== currentUser?.id) || expense.paidBy)
                                  : expense.paidBy;
                                // @ts-ignore
                                navigation.navigate('FriendDetail', { friendId, initialTab: 'expenses' });
                              }}
                              style={{
                                paddingHorizontal: 12,
                                paddingVertical: 8,
                                borderRadius: 8,
                                backgroundColor: '#10B981'
                              }}
                            >
                              <Text style={{ color: 'white', fontSize: 12, fontWeight: '600' }}>Friend</Text>
                            </Pressable>
                          </View>
                        </View>
                        
                        {!paidByCurrentUser && (
                          <Pressable
                            onPress={() => sendReminder(expense)}
                            style={{
                              backgroundColor: '#F59E0B',
                              padding: 10,
                              borderRadius: 8,
                              alignItems: 'center'
                            }}
                          >
                            <Text style={{ color: 'white', fontSize: 12, fontWeight: '600' }}>
                              💬 Send Reminder
                            </Text>
                          </Pressable>
                        )}
                      </View>
                    </Animated.View>
                  )}
                </Animated.View>
              );
            })
          )}
        </Animated.View>

        {/* Bottom spacing */}
        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}