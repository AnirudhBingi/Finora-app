import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  RefreshControl,
  ActivityIndicator
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useTransactionStore } from '../state/stores/useTransactionStore';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { useGroupStore } from '../state/stores/useGroupStore';
import TopBar from '../components/TopBar';
import { BoldCard } from '../components/UIComponents';
import { RootStackParamList } from '../types';
import { Transaction } from '../types';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { format } from 'date-fns';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

type FilterType = 'all' | 'sent' | 'received';
type SortType = 'newest' | 'oldest' | 'amount_high' | 'amount_low';

export default function SettlementHistoryScreen() {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { currentUser } = useProfileStore();
  const { friends } = useFriendsStore();
  const { groups } = useGroupStore();
  const { transactions, getTransactionHistory, subscribeToTransactions } = useTransactionStore();

  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('all');
  const [selectedSort, setSelectedSort] = useState<SortType>('newest');
  const [selectedFriend, setSelectedFriend] = useState<string | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [dateRange, setDateRange] = useState<{ start: Date | null; end: Date | null }>({
    start: null,
    end: null
  });

  // Subscribe to transactions
  useEffect(() => {
    if (!currentUser?.id) return;
    const unsubscribe = subscribeToTransactions(currentUser.id);
    return unsubscribe;
  }, [currentUser?.id, subscribeToTransactions]);

  // Get settlement transactions
  const settlementTransactions = useMemo(() => {
    if (!currentUser?.id) return [];
    
    const allTransactions = getTransactionHistory(currentUser.id);
    let settlements = allTransactions.filter(t => t.type === 'settlement');

    // Filter by sent/received
    if (selectedFilter === 'sent') {
      settlements = settlements.filter(t => t.fromUserId === currentUser.id);
    } else if (selectedFilter === 'received') {
      settlements = settlements.filter(t => t.toUserId === currentUser.id);
    }

    // Filter by friend
    if (selectedFriend) {
      settlements = settlements.filter(t => 
        t.fromUserId === selectedFriend || t.toUserId === selectedFriend
      );
    }

    // Filter by date range
    if (dateRange.start) {
      settlements = settlements.filter(t => new Date(t.date) >= dateRange.start!);
    }
    if (dateRange.end) {
      const endDate = new Date(dateRange.end);
      endDate.setHours(23, 59, 59, 999);
      settlements = settlements.filter(t => new Date(t.date) <= endDate);
    }

    // Sort
    settlements.sort((a, b) => {
      switch (selectedSort) {
        case 'newest':
          return new Date(b.date).getTime() - new Date(a.date).getTime();
        case 'oldest':
          return new Date(a.date).getTime() - new Date(b.date).getTime();
        case 'amount_high':
          return b.amount - a.amount;
        case 'amount_low':
          return a.amount - b.amount;
        default:
          return 0;
      }
    });

    return settlements;
  }, [transactions, currentUser?.id, selectedFilter, selectedFriend, selectedGroup, dateRange, selectedSort, getTransactionHistory]);

  const handleRefresh = async () => {
    setRefreshing(true);
    // Transactions are already subscribed, just wait a bit
    setTimeout(() => setRefreshing(false), 1000);
  };

  const getFriendName = (userId: string): string => {
    if (userId === currentUser?.id) return 'You';
    const friend = friends.find(f => f.id === userId);
    return friend?.name || 'Unknown';
  };

  const getGroupName = (groupId: string): string => {
    const group = groups.find(g => g.id === groupId);
    return group?.name || 'Unknown Group';
  };

  const formatCurrency = (amount: number, currency: string = 'USD'): string => {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
        minimumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `$${amount.toFixed(2)}`;
    }
  };

  const handleExport = async (format: 'CSV' | 'PDF') => {
    if (settlementTransactions.length === 0) {
      Alert.alert('No Data', 'There are no settlements to export.');
      return;
    }

    setIsExporting(true);
    try {
      const { dataExportService } = await import('../utils/dataExport');
      
      // Convert transactions to export format
      const exportData = settlementTransactions.map(t => ({
        date: format(new Date(t.date), 'yyyy-MM-dd'),
        from: getFriendName(t.fromUserId),
        to: getFriendName(t.toUserId),
        amount: t.amount,
        currency: t.currency,
        description: t.description,
        type: t.type,
      }));

      if (format === 'CSV') {
        // Create CSV content
        const headers = ['Date', 'From', 'To', 'Amount', 'Currency', 'Description'];
        const rows = exportData.map(d => [
          d.date,
          d.from,
          d.to,
          d.amount.toFixed(2),
          d.currency,
          d.description
        ]);
        
        const csvContent = [
          headers.join(','),
          ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');

        const fileName = `settlements_${Date.now()}.csv`;
        const fileUri = `${FileSystem.documentDirectory}${fileName}`;
        
        await FileSystem.writeAsStringAsync(fileUri, csvContent);
        
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(fileUri);
        } else {
          Alert.alert('Export Complete', `File saved: ${fileName}`);
        }
      } else {
        // PDF export
        const htmlContent = `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="UTF-8">
              <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                h1 { color: #333; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                th { background-color: #f2f2f2; }
                tr:nth-child(even) { background-color: #f9f9f9; }
              </style>
            </head>
            <body>
              <h1>Settlement History</h1>
              <p>Generated: ${format(new Date(), 'MMMM dd, yyyy')}</p>
              <p>Total Settlements: ${settlementTransactions.length}</p>
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>From</th>
                    <th>To</th>
                    <th>Amount</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  ${exportData.map(d => `
                    <tr>
                      <td>${d.date}</td>
                      <td>${d.from}</td>
                      <td>${d.to}</td>
                      <td>${formatCurrency(d.amount, d.currency)}</td>
                      <td>${d.description}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </body>
          </html>
        `;

        const { Print } = await import('expo-print');
        const { uri } = await Print.printToFileAsync({ html: htmlContent });
        
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri);
        } else {
          Alert.alert('Export Complete', 'PDF generated successfully');
        }
      }
    } catch (error) {
      console.error('Export failed:', error);
      Alert.alert('Export Failed', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setIsExporting(false);
    }
  };

  const totalAmount = useMemo(() => {
    return settlementTransactions.reduce((sum, t) => {
      if (t.fromUserId === currentUser?.id) {
        return sum - t.amount; // Sent (negative)
      } else {
        return sum + t.amount; // Received (positive)
      }
    }, 0);
  }, [settlementTransactions, currentUser?.id]);

  return (
    <View style={{ flex: 1, backgroundColor: isDark ? "#111827" : "#F3F4F6" }}>
      <TopBar
        variant="screen"
        title="Settlement History"
        subtitle={settlementTransactions.length > 0 ? `${settlementTransactions.length} settlements` : undefined}
        rightIcon="download-outline"
        onRightPress={() => {
          Alert.alert(
            'Export Settlements',
            'Choose export format',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'CSV', onPress: () => handleExport('CSV') },
              { text: 'PDF', onPress: () => handleExport('PDF') },
            ]
          );
        }}
      />

      {/* Summary Card */}
      {settlementTransactions.length > 0 && (
        <Animated.View entering={FadeInUp} style={{ padding: 16 }}>
          <BoldCard style={{ padding: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View>
                <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4 }}>
                  Net Settlement
                </Text>
                <Text style={{ 
                  fontSize: 24, 
                  fontWeight: '700', 
                  color: totalAmount >= 0 ? colors.success : colors.error 
                }}>
                  {formatCurrency(Math.abs(totalAmount))}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textTertiary, marginTop: 4 }}>
                  {totalAmount >= 0 ? 'Net received' : 'Net sent'}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4 }}>
                  Total Settlements
                </Text>
                <Text style={{ fontSize: 20, fontWeight: '700', color: colors.textPrimary }}>
                  {settlementTransactions.length}
                </Text>
              </View>
            </View>
          </BoldCard>
        </Animated.View>
      )}

      {/* Filters */}
      <Animated.View entering={FadeInUp.delay(100)} style={{ paddingHorizontal: 16, marginBottom: 8 }}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {(['all', 'sent', 'received'] as FilterType[]).map(filter => (
            <Pressable
              key={filter}
              onPress={() => setSelectedFilter(filter)}
              style={{
                paddingVertical: 8,
                paddingHorizontal: 16,
                borderRadius: 20,
                backgroundColor: selectedFilter === filter ? colors.primary : colors.surfaceVariant,
              }}
            >
              <Text style={{
                color: selectedFilter === filter ? 'white' : colors.textSecondary,
                fontWeight: selectedFilter === filter ? '600' : '500',
                fontSize: 14,
              }}>
                {filter === 'all' ? 'All' : filter === 'sent' ? 'Sent' : 'Received'}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </Animated.View>

      {/* Sort Options */}
      <Animated.View entering={FadeInUp.delay(200)} style={{ paddingHorizontal: 16, marginBottom: 16 }}>
        <Pressable
          onPress={() => {
            Alert.alert(
              'Sort By',
              'Choose sorting option',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Newest First', onPress: () => setSelectedSort('newest') },
                { text: 'Oldest First', onPress: () => setSelectedSort('oldest') },
                { text: 'Amount (High to Low)', onPress: () => setSelectedSort('amount_high') },
                { text: 'Amount (Low to High)', onPress: () => setSelectedSort('amount_low') },
              ]
            );
          }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 12,
            backgroundColor: colors.surface,
            borderRadius: 12,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="swap-vertical" size={20} color={colors.primary} />
            <Text style={{ color: colors.textPrimary, fontWeight: '500' }}>
              Sort: {selectedSort === 'newest' ? 'Newest First' : 
                    selectedSort === 'oldest' ? 'Oldest First' :
                    selectedSort === 'amount_high' ? 'Amount (High to Low)' :
                    'Amount (Low to High)'}
            </Text>
          </View>
          <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
        </Pressable>
      </Animated.View>

      {/* Settlement List */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingBottom: Math.max(140, (insets?.bottom || 0) + 120),
          paddingHorizontal: 16,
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
        {isExporting && (
          <View style={{ padding: 16, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={{ color: colors.textSecondary, marginTop: 8 }}>
              Exporting...
            </Text>
          </View>
        )}

        {settlementTransactions.length === 0 ? (
          <Animated.View entering={FadeInUp} style={{ 
            alignItems: 'center', 
            paddingVertical: 64,
          }}>
            <Ionicons name="receipt-outline" size={64} color={colors.textTertiary} />
            <Text style={{
              fontSize: 18,
              fontWeight: '600',
              color: colors.textPrimary,
              marginTop: 16,
            }}>
              No Settlements Yet
            </Text>
            <Text style={{
              fontSize: 14,
              color: colors.textSecondary,
              marginTop: 8,
              textAlign: 'center',
            }}>
              Your settlement history will appear here once you settle balances with friends.
            </Text>
          </Animated.View>
        ) : (
          settlementTransactions.map((transaction, index) => {
            const isSent = transaction.fromUserId === currentUser?.id;
            const otherUserId = isSent ? transaction.toUserId : transaction.fromUserId;
            const otherUserName = getFriendName(otherUserId);

            return (
              <Animated.View
                key={transaction.id}
                entering={FadeInUp.delay(index * 50)}
              >
                <BoldCard style={{ marginBottom: 12, padding: 16 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                        <View style={{
                          width: 40,
                          height: 40,
                          borderRadius: 20,
                          backgroundColor: isSent ? colors.error + '20' : colors.success + '20',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: 12,
                        }}>
                          <Ionicons
                            name={isSent ? 'arrow-up' : 'arrow-down'}
                            size={20}
                            color={isSent ? colors.error : colors.success}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{
                            fontSize: 16,
                            fontWeight: '700',
                            color: colors.textPrimary,
                            marginBottom: 4,
                          }}>
                            {isSent ? `Paid ${otherUserName}` : `Received from ${otherUserName}`}
                          </Text>
                          <Text style={{
                            fontSize: 12,
                            color: colors.textSecondary,
                          }}>
                            {format(new Date(transaction.date), 'MMM dd, yyyy • h:mm a')}
                          </Text>
                        </View>
                      </View>
                      
                      {transaction.description && (
                        <Text style={{
                          fontSize: 14,
                          color: colors.textSecondary,
                          marginTop: 8,
                        }}>
                          {transaction.description}
                        </Text>
                      )}
                    </View>
                    
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{
                        fontSize: 20,
                        fontWeight: '700',
                        color: isSent ? colors.error : colors.success,
                      }}>
                        {isSent ? '-' : '+'}{formatCurrency(transaction.amount, transaction.currency)}
                      </Text>
                    </View>
                  </View>
                </BoldCard>
              </Animated.View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

