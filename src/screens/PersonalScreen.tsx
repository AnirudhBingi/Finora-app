import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  FlatList,
  Alert,
  Modal,
  TextInput,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppIcon from "../components/AppIcon";
import { useRoute, RouteProp, useNavigation } from "@react-navigation/native";
import { useProfileStore } from "../state/stores/useProfileStore";
import { useFriendsStore } from "../state/stores/useFriendsStore";
import { useAuthStore } from "../state/useAuthStore";
import { usePersonalFinanceStore } from "../state/stores/usePersonalFinanceStore";
import { useSharedExpenseStore } from "../state/stores/useSharedExpenseStore";
import { useInsightsStore } from "../state/stores/useInsightsStore";
import { useTransactionStore } from "../state/stores/useTransactionStore";
import { useGroupStore } from "../state/stores/useGroupStore";
import { advancedFeaturesService } from "../services/facade/advancedFeaturesService";
import { BoldCard } from "../components/UIComponents";
import InlineBanner from "../components/InlineBanner";
import { PersonalExpense } from "../types";
// Optimized imports to avoid Metro resolver warnings
import { format } from 'date-fns/format';
import { startOfMonth } from 'date-fns/startOfMonth';
import { endOfMonth } from 'date-fns/endOfMonth';
import Animated, { FadeInUp } from "react-native-reanimated";
import { useUIStore } from "../state/useUIStore";
import { useTheme } from "../context/ThemeContext";
import { getPresetColor } from "../utils/darkModeColors";
import TopBar from "../components/TopBar";
import PersonalFinanceWizardModal from "./PersonalFinanceWizardModal";
import CompactSearchFilter from "../components/CompactSearchFilter";
import BudgetTrackerCard from "../components/BudgetTrackerCard";
import GoalTrackerCard from "../components/GoalTrackerCard";
import { getCurrentUserId, requireCurrentUserId } from "../utils/authUtils";
import EnhancedBudgetTab from "../components/EnhancedBudgetTab";
import EnhancedGoalsTab from "../components/EnhancedGoalsTab";
import EnhancedExportModal from "../components/EnhancedExportModal";
import { useTransactionManager } from "../components/forms/useTransactionManager";
import { useCurrencyManager } from "../components/forms/useCurrencyManager";
import { useInsightsManager } from "../components/forms/useInsightsManager";
import { RootStackParamList } from "../types/navigation";
import { runDataSyncDiagnostic, logDataSyncDiagnostic } from "../utils/dataSyncDiagnostic";
import { useNavigationChromeStore } from "../state/useNavigationChromeStore";
import { FinanceHero } from "../components/personalfinance/FinanceHero";
import CompactFinancialHealthScore from "../components/CompactFinancialHealthScore";
import CompactBarChart from "../components/CompactBarChart";
import { Ionicons } from "@expo/vector-icons";
import { devConsole } from "../utils/consoleCleanup";
import type { Reminder, ReminderStats, ReminderMode } from "../utils/reminderService";
import type { FinancialOverview } from "../utils/lazyServices";
import ReminderManager from "../components/ReminderManager";
import FinanceWizardModal, { FinanceWizardConfig } from "./FinanceWizardModal";
import { calculateIndividualAmounts } from "../utils/balanceCalculator";
import { LinearGradient } from "expo-linear-gradient";

type PersonalFinanceRouteProp = RouteProp<RootStackParamList, "PersonalFinance">;

type ThemeColorsType = ReturnType<typeof useTheme>['colors'];

interface TransactionItemProps {
  item: PersonalExpense;
  index: number;
  colors: ThemeColorsType;
  currencySymbol: string;
  onEdit: (expense: PersonalExpense) => void;
  onDelete: (expense: PersonalExpense) => void;
  onRecurringAction?: (expense: PersonalExpense) => void;
}

const TransactionItem = React.memo(function TransactionItem({
  item,
  index,
  colors,
  currencySymbol,
  onEdit,
  onDelete,
  onRecurringAction,
}: TransactionItemProps) {
  return (
    <Animated.View 
      entering={FadeInUp.delay(index * 50)}
      style={{ marginBottom: 12 }}
    >
      <BoldCard 
        color={colors.surface} 
        style={{ 
          borderLeftWidth: 4,
          borderLeftColor: item.type === "income" ? colors.success : colors.error,
          shadowColor: item.type === "income" ? colors.success : colors.error,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 2,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                {item.title}
              </Text>
              <View style={{ 
                marginLeft: 8, 
                paddingHorizontal: 6, 
                paddingVertical: 2, 
                borderRadius: 8, 
                backgroundColor: item.type === "income" ? colors.success + '15' : colors.error + '15'
              }}>
                <Text style={{ 
                  fontSize: 10, 
                  fontWeight: '600', 
                  color: item.type === "income" ? colors.success : colors.error,
                  textTransform: 'uppercase'
                }}>
                  {item.type}
                </Text>
              </View>
            </View>
            <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 2 }}>
              {/* ✅ FIX: Safe access to category */}
              {item.category ? item.category.charAt(0).toUpperCase() + item.category.slice(1) : 'Uncategorized'} • {item.date ? new Date(item.date).toLocaleDateString() : 'No date'}
            </Text>
            {item.description && (
              <Text style={{ fontSize: 12, color: colors.textSecondary, opacity: 0.8 }}>
                {item.description}
              </Text>
            )}
            {item.isRecurring && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <Ionicons name="repeat" size={12} color={colors.primary} style={{ marginRight: 4 }} />
                <Text style={{ fontSize: 11, fontWeight: '600', color: colors.primary }}>
                  Recurring • {(item.recurringStatus ?? 'active')}
                </Text>
              </View>
            )}
          </View>
          
          <View style={{ alignItems: 'flex-end', marginLeft: 12 }}>
            <Text
              style={{
                fontSize: 18,
                fontWeight: '700',
                color: item.type === "income" ? colors.success : colors.error,
                marginBottom: 2
              }}
            >
              {item.type === "income" ? "+" : "-"}
              {currencySymbol}
              {item.amount.toFixed(2)}
            </Text>
            <Text style={{ fontSize: 11, color: colors.textSecondary, opacity: 0.7 }}>
              {item.currency}
            </Text>
          </View>
          
          <View style={{ flexDirection: 'row', marginLeft: 8 }}>
            {item.isRecurring && (
              <Pressable
                onPress={() => onRecurringAction?.(item)}
                accessibilityLabel="Manage recurring schedule"
                style={{ 
                  padding: 10, 
                  marginRight: 6, 
                  borderRadius: 12, 
                  backgroundColor: colors.primary + '15',
                  shadowColor: colors.primary,
                  shadowOffset: { width: 0, height: 1 },
                  shadowOpacity: 0.15,
                  shadowRadius: 2,
                  elevation: 1,
                }}
              >
                <AppIcon name={'repeat-outline' as any} size={16} color={colors.primary} />
              </Pressable>
            )}
            <Pressable
              onPress={() => onEdit(item)}
              accessibilityLabel="Edit transaction"
              style={{ 
                padding: 10, 
                marginRight: 6, 
                borderRadius: 12, 
                backgroundColor: colors.primary + '15',
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.2,
                shadowRadius: 2,
                elevation: 1,
              }}
            >
              <AppIcon name={'create-outline' as any} size={16} color={colors.primary} />
            </Pressable>
            <Pressable
              onPress={() => onDelete(item)}
              accessibilityLabel="Delete transaction"
              style={{ 
                padding: 10, 
                borderRadius: 12, 
                backgroundColor: colors.error + '15',
                shadowColor: colors.error,
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.2,
                shadowRadius: 2,
                elevation: 1,
              }}
            >
              <AppIcon name={'trash-outline' as any} size={16} color={colors.error} />
            </Pressable>
          </View>
        </View>
      </BoldCard>
    </Animated.View>
  );
});

interface TransactionsSectionProps {
  isDark: boolean;
  colors: ThemeColorsType;
  currencySymbol: string;
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  changePercent?: number | null;
  filteredRecentTransactions: any[];
  recentSearchQuery: string;
  onSearch: (q: string) => void;
  onClearSearch: () => void;
  onOpenIncome: () => void;
  onOpenExpense: () => void;
  onOpenExport: () => void;
  selectedDateRange: string;
  onSetDateRange: (v: string) => void;
  selectedTypeFilter: string;
  onSetTypeFilter: (v: string) => void;
  selectedSortOption: string;
  onSetSort: (v: string) => void;
  showFilterDropdown: boolean;
  setShowFilterDropdown: (v: boolean) => void;
  showSortDropdown: boolean;
  setShowSortDropdown: (v: boolean) => void;
  onEditTransaction: (e: PersonalExpense) => void;
  onDeleteTransaction: (e: PersonalExpense) => void;
  onRecurringAction: (e: PersonalExpense) => void;
}

const TransactionsSection = React.memo(function TransactionsSection(props: TransactionsSectionProps) {
  const {
    isDark, colors, currencySymbol, totalIncome, totalExpenses, netBalance, changePercent,
    filteredRecentTransactions, recentSearchQuery, onSearch, onClearSearch,
    onOpenIncome, onOpenExpense, onOpenExport, selectedDateRange, onSetDateRange,
    selectedTypeFilter, onSetTypeFilter, selectedSortOption, onSetSort,
    showFilterDropdown, setShowFilterDropdown, showSortDropdown, setShowSortDropdown,
    onEditTransaction, onDeleteTransaction, onRecurringAction
  } = props;

  return (
    <View style={{ gap: 20 }}>
      <LinearGradient
        colors={isDark ? ['#0F172A', '#111827'] : ['#0EA5E9', '#6366F1']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          marginHorizontal: 16,
          borderRadius: 24,
          padding: 24,
          shadowColor: '#0EA5E9',
          shadowOpacity: 0.3,
          shadowRadius: 24,
          shadowOffset: { width: 0, height: 16 },
          elevation: 10,
          gap: 16,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={{ color: 'rgba(255,255,255,0.72)', fontSize: 13, fontWeight: '600' }}>Transactions</Text>
            <Text style={{ color: 'white', fontSize: 26, fontWeight: '800', marginTop: 4 }}>Activity Hub</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable onPress={onOpenIncome} style={{ padding: 10, borderRadius: 999, backgroundColor: 'rgba(15,23,42,0.35)' }}>
              <Ionicons name="trending-up" size={18} color="white" />
            </Pressable>
            <Pressable onPress={onOpenExpense} style={{ padding: 10, borderRadius: 999, backgroundColor: 'rgba(15,23,42,0.35)' }}>
              <Ionicons name="trending-down" size={18} color="white" />
            </Pressable>
            <Pressable onPress={onOpenExport} style={{ padding: 10, borderRadius: 999, backgroundColor: 'rgba(15,23,42,0.35)' }}>
              <Ionicons name="download" size={18} color="white" />
            </Pressable>
          </View>
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: 'rgba(255,255,255,0.68)', fontSize: 12 }}>Income</Text>
            <Text style={{ color: 'white', fontSize: 18, fontWeight: '700', marginTop: 4 }}>
              {currencySymbol}{totalIncome.toFixed(2)}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: 'rgba(255,255,255,0.68)', fontSize: 12 }}>Expenses</Text>
            <Text style={{ color: 'white', fontSize: 18, fontWeight: '700', marginTop: 4 }}>
              {currencySymbol}{totalExpenses.toFixed(2)}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: 'rgba(255,255,255,0.68)', fontSize: 12 }}>Balance</Text>
            <Text style={{ color: 'white', fontSize: 18, fontWeight: '700', marginTop: 4 }}>
              {currencySymbol}{netBalance.toFixed(2)}
            </Text>
          </View>
        </View>
      </LinearGradient>

      <FinanceSection
        title="Transactions"
        icon="swap-vertical"
        accentColor={colors.primary}
        colors={colors}
        isDark={isDark}
      >
        <View style={{ gap: 20 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.surfaceVariant,
              borderRadius: 12,
              paddingHorizontal: 12,
              paddingVertical: 10,
              borderWidth: 1,
              borderColor: colors.border,
            }}>
              <AppIcon name={'search' as any} size={18} color={colors.textSecondary} style={{ marginRight: 8 }} />
              <TextInput
                style={{ flex: 1, fontSize: 14, color: colors.textPrimary, paddingVertical: 0 }}
                placeholder="Search transactions..."
                placeholderTextColor={colors.textSecondary}
                value={recentSearchQuery}
                onChangeText={onSearch}
                onSubmitEditing={() => onSearch(recentSearchQuery)}
                returnKeyType="search"
              />
              {recentSearchQuery.length > 0 && (
                <Pressable onPress={onClearSearch} style={{ padding: 4 }}>
                  <AppIcon name={'close-circle' as any} size={16} color={colors.textSecondary} />
                </Pressable>
              )}
            </View>
            <Pressable
              onPress={onOpenExport}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: colors.success,
                paddingHorizontal: 16,
                paddingVertical: 10,
                borderRadius: 12,
                shadowColor: colors.success,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.2,
                shadowRadius: 4,
                elevation: 3,
              }}
            >
              <AppIcon name={'download-outline' as any} size={16} color="white" style={{ marginRight: 6 }} />
              <Text style={{ color: 'white', fontSize: 13, fontWeight: '600' }}>Export</Text>
            </Pressable>
          </View>

          <View style={{ gap: 12 }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setShowFilterDropdown(!showFilterDropdown);
                setShowSortDropdown(false);
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                backgroundColor: colors.surfaceVariant,
              }}
            >
              <View>
                <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary }}>Filters</Text>
                <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                  {selectedDateRange ? (selectedDateRange === 'week' ? 'This Week' : selectedDateRange === 'month' ? 'This Month' : selectedDateRange === 'quarter' ? 'This Quarter' : 'This Year') : 'All Dates'} · {selectedTypeFilter ? (selectedTypeFilter === 'income' ? 'Income only' : 'Expense only') : 'All types'}
                </Text>
              </View>
              <AppIcon
                name={(showFilterDropdown ? 'chevron-up' : 'chevron-down') as any}
                size={18}
                color={colors.textSecondary}
              />
            </Pressable>
            {showFilterDropdown && (
              <View style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 12,
                backgroundColor: colors.surface,
                paddingVertical: 12,
                paddingHorizontal: 16,
                gap: 12,
              }}>
                <View style={{ gap: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textPrimary }}>Date range</Text>
                  {(['week', 'month', 'quarter', 'year'] as const).map((range) => {
                    const isSelected = selectedDateRange === range;
                    return (
                      <Pressable
                        key={range}
                        onPress={() => {
                          onSetDateRange(isSelected ? '' : range);
                          setShowFilterDropdown(false);
                        }}
                        style={{
                          paddingVertical: 8,
                          borderRadius: 8,
                          paddingHorizontal: 8,
                          backgroundColor: isSelected ? colors.primary + '15' : 'transparent',
                        }}
                      >
                        <Text style={{ fontSize: 12.5, fontWeight: isSelected ? '600' : '500', color: isSelected ? colors.primary : colors.textPrimary }}>
                          {range === 'week' ? 'This Week' : range === 'month' ? 'This Month' : range === 'quarter' ? 'This Quarter' : 'This Year'}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={{ height: 1, backgroundColor: colors.border }} />
                <View style={{ gap: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textPrimary }}>Transaction type</Text>
                  {(['income', 'expense'] as const).map((type) => {
                    const isSelected = selectedTypeFilter === type;
                    return (
                      <Pressable
                        key={type}
                        onPress={() => {
                          onSetTypeFilter(isSelected ? '' : type);
                          setShowFilterDropdown(false);
                        }}
                        style={{
                          paddingVertical: 8,
                          borderRadius: 8,
                          paddingHorizontal: 8,
                          backgroundColor: isSelected ? colors.primary + '15' : 'transparent',
                        }}
                      >
                        <Text style={{ fontSize: 12.5, fontWeight: isSelected ? '600' : '500', color: isSelected ? colors.primary : colors.textPrimary }}>
                          {type === 'income' ? 'Income only' : 'Expense only'}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
          </View>

          <View style={{ gap: 12 }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setShowSortDropdown(!showSortDropdown);
                setShowFilterDropdown(false);
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                backgroundColor: colors.surfaceVariant,
              }}
            >
              <View>
                <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary }}>Sort by</Text>
                <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                  {selectedSortOption === 'date'
                    ? 'Date'
                    : selectedSortOption === 'amount'
                    ? 'Amount'
                    : selectedSortOption === 'type'
                    ? 'Type'
                    : 'Category'}
                </Text>
              </View>
              <AppIcon
                name={(showSortDropdown ? 'chevron-up' : 'chevron-down') as any}
                size={18}
                color={colors.textSecondary}
              />
            </Pressable>
            {showSortDropdown && (
              <View style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 12,
                backgroundColor: colors.surface,
                paddingVertical: 10,
                paddingHorizontal: 16,
                gap: 10,
              }}>
                {(['date', 'amount', 'type', 'category'] as const).map((sort) => {
                  const isSelected = selectedSortOption === sort;
                  return (
                    <Pressable
                      key={sort}
                      onPress={() => {
                        onSetSort(sort);
                        setShowSortDropdown(false);
                      }}
                      style={{
                        paddingVertical: 8,
                        borderRadius: 8,
                        paddingHorizontal: 8,
                        backgroundColor: isSelected ? colors.primary + '15' : 'transparent',
                      }}
                    >
                      <Text style={{ fontSize: 12.5, fontWeight: isSelected ? '600' : '500', color: isSelected ? colors.primary : colors.textPrimary }}>
                        {sort === 'date'
                          ? 'Date'
                          : sort === 'amount'
                          ? 'Amount'
                          : sort === 'type'
                          ? 'Type'
                          : 'Category'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          {filteredRecentTransactions.length > 0 ? (
            <View style={{ gap: 12 }}>
              {filteredRecentTransactions.map((item, index) => (
                <TransactionItem
                  key={item.id}
                  item={item}
                  index={index}
                  colors={colors}
                  currencySymbol={currencySymbol}
                  onEdit={onEditTransaction}
                  onDelete={onDeleteTransaction}
                  onRecurringAction={onRecurringAction}
                />
              ))}
            </View>
          ) : (
            <FinanceEmptyState
              icon="wallet-outline"
              title={recentSearchQuery ? 'No matching transactions' : 'No transactions yet'}
              description={recentSearchQuery ? 'Try adjusting your search filters.' : 'Add income or expense entries to populate your timeline.'}
              accentColor={colors.primary}
              colors={colors}
              actionLabel={recentSearchQuery ? undefined : 'Add expense'}
              onAction={recentSearchQuery ? undefined : onOpenExpense}
            />
          )}
        </View>
      </FinanceSection>
    </View>
  );
});

interface FinanceModalsProps {
  showAddIncomeModal: boolean;
  setShowAddIncomeModal: (v: boolean) => void;
  showAddExpenseModal: boolean;
  setShowAddExpenseModal: (v: boolean) => void;
  showEditTransactionModal: boolean;
  handleEditTransactionClose: () => void;
  selectedExpense: PersonalExpense | null;
  showExportModal: boolean;
  setShowExportModal: (v: boolean) => void;
  currencyMode: any;
  currentCurrency: { code: string; symbol: string };
  userId: string;
  secureUserId: string;
  showReminderManager: boolean;
  closeReminderManager: () => void;
}

const FinanceModals = React.memo(function FinanceModals({
  showAddIncomeModal,
  setShowAddIncomeModal,
  showAddExpenseModal,
  setShowAddExpenseModal,
  showEditTransactionModal,
  handleEditTransactionClose,
  selectedExpense,
  showExportModal,
  setShowExportModal,
  currencyMode,
  currentCurrency,
  userId,
  secureUserId,
  showReminderManager,
  closeReminderManager,
}: FinanceModalsProps) {
  return (
    <>
      <PersonalFinanceWizardModal
        visible={showAddIncomeModal}
        onClose={() => setShowAddIncomeModal(false)}
        selectedMode={currencyMode}
        initialType="income"
      />
      <PersonalFinanceWizardModal
        visible={showAddExpenseModal}
        onClose={() => setShowAddExpenseModal(false)}
        selectedMode={currencyMode}
        initialType="expense"
      />
      <PersonalFinanceWizardModal
        visible={showEditTransactionModal}
        onClose={handleEditTransactionClose}
        selectedMode={currencyMode}
        initialType={selectedExpense?.type || "expense"}
        editExpense={selectedExpense || undefined}
      />
      <EnhancedExportModal
        visible={showExportModal}
        onClose={() => setShowExportModal(false)}
        selectedMode={currencyMode}
        currentCurrency={currentCurrency}
        userId={userId}
      />
      <ReminderManager
        visible={showReminderManager}
        userId={secureUserId}
        mode={currencyMode as ReminderMode}
        currencyCode={currentCurrency.code || 'USD'}
        currencySymbol={currentCurrency.symbol || '$'}
        onClose={closeReminderManager}
      />
    </>
  );
});

interface UpcomingReminder {
  id: string;
  title: string;
  nextDueDate?: string | number | Date;
  dueDate?: string | number | Date;
  amount?: number;
  category?: string;
}

interface OverviewContentProps {
  isDark: boolean;
  colors: ThemeColorsType;
  reminderStats: ReminderStats;
  overdueReminderCount: number;
  upcomingReminders: UpcomingReminder[];
  currencySymbol: string;
  financialOverview: any | null;
  overviewLoading: boolean;
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  onOpenReminderManager: () => void;
  onAddExpense: () => void;
  onSetTab: (tab: 'transactions' | 'goals' | 'budget' | 'overview') => void;
  safeFormatDate: (date: any, format: string) => string;
  onNavigateToRecurringExpenses?: () => void;
}

const OverviewContent = React.memo(function OverviewContent({
  isDark,
  colors,
  reminderStats,
  overdueReminderCount,
  upcomingReminders,
  currencySymbol,
  financialOverview,
  overviewLoading,
  totalIncome,
  totalExpenses,
  netBalance,
  onOpenReminderManager,
  onAddExpense,
  onSetTab,
  safeFormatDate,
  onNavigateToRecurringExpenses,
}: OverviewContentProps) {
  const FinanceSectionComponent = FinanceSection;
  const FinanceEmptyStateComponent = FinanceEmptyState;

  return (
    <View style={{ paddingBottom: 20, gap: 20 }}>
      <FinanceSectionComponent
        title="Reminders"
        icon="document-text"
        accentColor={colors.warning}
        actionLabel={reminderStats.total > 0 ? 'Manage' : 'Create'}
        onAction={onOpenReminderManager}
        colors={colors}
        isDark={isDark}
      >
        {reminderStats.total === 0 ? (
          <FinanceEmptyStateComponent
            icon="add-circle"
            title="No reminders yet"
            description="Track bills, EMIs, subscriptions, and more."
            actionLabel="Create reminder"
            onAction={onOpenReminderManager}
            accentColor={colors.warning}
            colors={colors}
          />
        ) : (
          <View style={{ gap: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <View style={{
                flex: 1,
                padding: 12,
                borderRadius: 12,
                backgroundColor: isDark ? 'rgba(15,23,42,0.45)' : colors.surfaceVariant,
                alignItems: 'center'
              }}>
                <Text style={{ color: colors.textSecondary, fontSize: 11, marginBottom: 4 }}>Active</Text>
                <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: '700' }}>
                  {reminderStats.active}
                </Text>
              </View>
              <View style={{
                flex: 1,
                padding: 12,
                borderRadius: 12,
                backgroundColor: isDark ? 'rgba(15,23,42,0.45)' : colors.surfaceVariant,
                alignItems: 'center'
              }}>
                <Text style={{ color: colors.textSecondary, fontSize: 11, marginBottom: 4 }}>Upcoming</Text>
                <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: '700' }}>
                  {reminderStats.upcoming}
                </Text>
              </View>
              <View style={{
                flex: 1,
                padding: 12,
                borderRadius: 12,
                backgroundColor: isDark ? 'rgba(15,23,42,0.45)' : colors.surfaceVariant,
                alignItems: 'center'
              }}>
                <Text style={{ color: colors.textSecondary, fontSize: 11, marginBottom: 4 }}>Overdue</Text>
                <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: '700' }}>
                  {reminderStats.overdue}
                </Text>
              </View>
              <View style={{
                flex: 1,
                padding: 12,
                borderRadius: 12,
                backgroundColor: isDark ? 'rgba(15,23,42,0.45)' : colors.surfaceVariant,
                alignItems: 'center'
              }}>
                <Text style={{ color: colors.textSecondary, fontSize: 11, marginBottom: 4 }}>Overdue</Text>
                <Text style={{ color: overdueReminderCount > 0 ? colors.error : colors.textPrimary, fontSize: 16, fontWeight: '700' }}>
                  {overdueReminderCount}
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <View style={{
                flex: 1,
                padding: 14,
                borderRadius: 12,
                backgroundColor: isDark ? 'rgba(15,23,42,0.45)' : colors.surfaceVariant,
                gap: 4,
              }}>
                <Text style={{ color: colors.textSecondary, fontSize: 11 }}>Due this week</Text>
                <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: '700' }}>
                  {currencySymbol}
                  {reminderStats.upcomingAmount.toFixed(2)}
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 11 }}>
                  Next 7 days
                </Text>
              </View>
              <View style={{
                flex: 1,
                padding: 14,
                borderRadius: 12,
                backgroundColor: isDark ? 'rgba(15,23,42,0.45)' : colors.surfaceVariant,
                gap: 4,
              }}>
                <Text style={{ color: colors.textSecondary, fontSize: 11 }}>Active reminders</Text>
                <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: '700' }}>
                  {reminderStats.active}
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 11 }}>Tracked payments</Text>
              </View>
            </View>

            <View style={{ gap: 12 }}>
              {upcomingReminders.map((reminder) => {
                const dueDate = new Date(reminder.nextDueDate || reminder.dueDate || new Date());
                const msPerDay = 1000 * 60 * 60 * 24;
                const daysUntilDue = Math.ceil((dueDate.getTime() - Date.now()) / msPerDay);
                const dueLabel =
                  daysUntilDue < 0
                    ? `Overdue by ${Math.abs(daysUntilDue)} day${Math.abs(daysUntilDue) === 1 ? '' : 's'}`
                    : daysUntilDue === 0
                      ? 'Due today'
                      : `Due in ${daysUntilDue} day${daysUntilDue === 1 ? '' : 's'}`;

                return (
                  <Pressable
                    key={reminder.id}
                    onPress={onOpenReminderManager}
                    accessibilityRole="button"
                    style={{
                      padding: 14,
                      borderRadius: 14,
                      backgroundColor: isDark ? 'rgba(15,23,42,0.45)' : colors.surfaceVariant,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: '600' }}>
                        {reminder.title}
                      </Text>
                      <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 4 }}>
                        {safeFormatDate(reminder.nextDueDate || reminder.dueDate, "MMM dd, yyyy")} • {dueLabel}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: '700' }}>
                        {currencySymbol}
                        {Number(reminder.amount || 0).toFixed(2)}
                      </Text>
                      <Text style={{ color: colors.textSecondary, fontSize: 11, marginTop: 2 }}>
                        {reminder.category?.toString().replace('_', ' ') || 'Bill'}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </FinanceSectionComponent>

      {onNavigateToRecurringExpenses && (
        <FinanceSectionComponent
          title="Recurring Expenses"
          icon="repeat"
          accentColor={colors.accent}
          actionLabel="Manage All"
          onAction={onNavigateToRecurringExpenses}
          colors={colors}
          isDark={isDark}
        >
          <FinanceEmptyStateComponent
            icon="repeat"
            title="Manage recurring expenses"
            description="View, pause, resume, or stop your recurring transactions."
            actionLabel="View Recurring"
            onAction={onNavigateToRecurringExpenses}
            accentColor={colors.accent}
            colors={colors}
          />
        </FinanceSectionComponent>
      )}

      <FinanceSectionComponent
        title="Financial Health"
        icon="pulse"
        accentColor={colors.primary}
        actionLabel={financialOverview ? 'Improve plan' : undefined}
        onAction={financialOverview ? () => onSetTab('goals') : undefined}
        colors={colors}
        isDark={isDark}
      >
        {(() => {
          const healthScore = financialOverview?.healthScore;
          if (overviewLoading) {
            return (
              <FinanceEmptyStateComponent
                icon="time"
                title="Crunching numbers"
                description="We're analyzing your latest transactions to build a health score."
                accentColor={colors.primary}
                colors={colors}
              />
            );
          }

          if (!healthScore || typeof healthScore.overall !== 'number') {
            return (
              <FinanceEmptyStateComponent
                icon="analytics"
                title="No financial health score yet"
                description="Add income and expense entries to unlock personalized health insights."
                actionLabel="Add a transaction"
                onAction={onAddExpense}
                accentColor={colors.primary}
                colors={colors}
              />
            );
          }

        return (
            <View style={{ gap: 16 }}>
              <CompactFinancialHealthScore score={healthScore} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <View style={{ alignItems: 'center', flex: 1 }}>
                  <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Spending</Text>
                  <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '700' }}>
                    {healthScore.spending.toFixed(0)}
                  </Text>
                </View>
                <View style={{ alignItems: 'center', flex: 1 }}>
                  <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Savings</Text>
                  <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '700' }}>
                    {healthScore.savings.toFixed(0)}
                  </Text>
                </View>
                <View style={{ alignItems: 'center', flex: 1 }}>
                  <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Budgeting</Text>
                  <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '700' }}>
                    {healthScore.budgeting.toFixed(0)}
                  </Text>
                </View>
              </View>
            </View>
          );
        })()}
      </FinanceSectionComponent>

      {financialOverview && financialOverview.insights.length > 0 && (
        <FinanceSectionComponent
          title="AI Coach"
          icon="bulb"
          accentColor="#FBBF24"
          actionLabel="See all"
          onAction={() => onSetTab('transactions')}
          colors={colors}
          isDark={isDark}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 12, paddingVertical: 4 }}
          >
            {financialOverview.insights.map((insight: any) => (
              <Pressable
                key={insight.id}
                onPress={() => devConsole.log('Insight action', insight.id)}
                style={{
                  width: 220,
                  padding: 16,
                  borderRadius: 18,
                  backgroundColor: colors.surfaceVariant,
                  borderLeftWidth: 4,
                  borderLeftColor:
                    insight.type === 'warning'
                      ? '#F87171'
                      : insight.type === 'achievement'
                      ? '#34D399'
                      : colors.primary,
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, marginBottom: 6 }}>
                  {insight.title}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>{insight.description}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </FinanceSectionComponent>
      )}

      <FinanceSectionComponent
        title="Cashflow Tracker"
        icon="bar-chart"
        accentColor="#22D3EE"
        actionLabel="View report"
        onAction={() => onSetTab('transactions')}
        colors={colors}
        isDark={isDark}
      >
        {totalIncome === 0 && totalExpenses === 0 ? (
          <FinanceEmptyStateComponent
            icon="add-circle"
            title="Track your cashflow"
            description="Log your first income or expense to see how money moves each month."
            actionLabel="Add expense"
            onAction={onAddExpense}
            accentColor="#22D3EE"
            colors={colors}
          />
        ) : (
          <View style={{ gap: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>Income this month</Text>
                <Text style={{ fontSize: 18, fontWeight: '700', color: colors.success }}>
                  {currencySymbol}{totalIncome.toFixed(2)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>Expenses this month</Text>
                <Text style={{ fontSize: 18, fontWeight: '700', color: colors.error }}>
                  {currencySymbol}{totalExpenses.toFixed(2)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>Balance</Text>
                <Text style={{ fontSize: 18, fontWeight: '700', color: netBalance >= 0 ? colors.primary : colors.error }}>
                  {currencySymbol}{netBalance.toFixed(2)}
                </Text>
              </View>
            </View>
            <CompactBarChart
              title=""
              data={[
                {
                  label: 'Income',
                  value: totalIncome,
                  maxValue: Math.max(totalIncome, totalExpenses, 1000),
                  color: colors.success,
                  trend:
                    (financialOverview?.monthlyComparison?.changes?.income ?? 0) > 0
                      ? 'up'
                      : (financialOverview?.monthlyComparison?.changes?.income ?? 0) < 0
                      ? 'down'
                      : 'stable',
                  trendPercentage: financialOverview?.monthlyComparison?.changes?.income ?? 0,
                },
                {
                  label: 'Expenses',
                  value: totalExpenses,
                  maxValue: Math.max(totalIncome, totalExpenses, 1000),
                  color: colors.error,
                  trend:
                    (financialOverview?.monthlyComparison?.changes?.expenses ?? 0) > 0
                      ? 'up'
                      : (financialOverview?.monthlyComparison?.changes?.expenses ?? 0) < 0
                      ? 'down'
                      : 'stable',
                  trendPercentage: financialOverview?.monthlyComparison?.changes?.expenses ?? 0,
                },
                {
                  label: 'Savings',
                  value: netBalance,
                  maxValue: Math.max(Math.abs(netBalance), 1000),
                  color: colors.primary,
                  trend:
                    (financialOverview?.monthlyComparison?.changes?.savings ?? 0) > 0
                      ? 'up'
                      : (financialOverview?.monthlyComparison?.changes?.savings ?? 0) < 0
                      ? 'down'
                      : 'stable',
                  trendPercentage: financialOverview?.monthlyComparison?.changes?.savings ?? 0,
                },
              ]}
              formatValue={(value) => `${currencySymbol}${value.toFixed(0)}`}
            />
          </View>
        )}
      </FinanceSectionComponent>

      {financialOverview && financialOverview.topCategories.length > 0 && (
        <FinanceSectionComponent
          title="Top Spending Categories"
          icon="pricetag"
          accentColor="#FB923C"
          actionLabel="Manage budgets"
          onAction={() => onSetTab('budget')}
          colors={colors}
          isDark={isDark}
        >
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
            {financialOverview.topCategories.map((category: any) => (
              <Pressable
                key={category.category}
                style={{
                  width: '48%',
                  borderRadius: 18,
                  padding: 16,
                  backgroundColor: colors.surfaceVariant,
                  shadowColor: 'rgba(15,23,42,0.08)',
                  shadowOpacity: 1,
                  shadowRadius: 8,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: 2,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary, marginBottom: 4 }}>
                  {/* ✅ FIX: Safe access to category.category */}
                  {category?.category ? category.category.charAt(0).toUpperCase() + category.category.slice(1) : 'Unknown'}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 12 }}>
                  {currencySymbol}
                  {category.amount.toFixed(2)} • {category.percentage.toFixed(1)}%
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons
                      name={
                        category.trend === 'increasing'
                          ? 'trending-up'
                          : category.trend === 'decreasing'
                          ? 'trending-down'
                          : 'remove'
                      }
                      size={16}
                      color={category.trend === 'increasing' ? colors.error : category.trend === 'decreasing' ? colors.success : colors.textSecondary}
                    />
                    <Text style={{ fontSize: 11, color: colors.textSecondary }}>Trend</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                </View>
              </Pressable>
            ))}
          </View>
        </FinanceSectionComponent>
      )}

      <FinanceSectionComponent
        title="Quick Stats"
        icon="flash"
        accentColor={colors.primary}
        colors={colors}
        isDark={isDark}
      >
        {financialOverview ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
            <View style={{ width: '48%', padding: 16, borderRadius: 18, backgroundColor: colors.surfaceVariant }}>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>Next income in</Text>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>
                {financialOverview.quickStats?.daysUntilNextIncome ?? '-'} days
              </Text>
            </View>
            <View style={{ width: '48%', padding: 16, borderRadius: 18, backgroundColor: colors.surfaceVariant }}>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>Avg. spend/day</Text>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>
                {currencySymbol}
                {(financialOverview.quickStats?.averageDailySpending ?? 0).toFixed(2)}
              </Text>
            </View>
            {typeof financialOverview.quickStats?.savingsRate === 'number' && (
              <View style={{ width: '48%', padding: 16, borderRadius: 18, backgroundColor: colors.surfaceVariant }}>
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>Savings rate</Text>
                <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>
                  {financialOverview.quickStats?.savingsRate.toFixed(1)}%
                </Text>
              </View>
            )}
          </View>
        ) : (
          <FinanceEmptyStateComponent
            icon="pulse"
            title="Stats will appear here"
            description="Add a few transactions to unlock insights."
            accentColor={colors.primary}
            colors={colors}
          />
        )}
      </FinanceSectionComponent>
    </View>
  );
});
interface FinanceSectionProps {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  accentColor: string;
  actionLabel?: string;
  onAction?: () => void;
  colors: ThemeColorsType;
  isDark: boolean;
  children: React.ReactNode;
}

const FinanceSection = ({
  title,
  icon,
  accentColor,
  actionLabel,
  onAction,
  colors,
  isDark,
  children,
}: FinanceSectionProps) => (
  <View
    style={{
      backgroundColor: isDark ? 'rgba(15,23,42,0.5)' : '#FFFFFF',
      borderRadius: 22,
      padding: 22,
      marginHorizontal: 16,
      shadowColor: 'rgba(15,23,42,0.15)',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: isDark ? 0.45 : 0.25,
      shadowRadius: 22,
      elevation: 8,
      borderWidth: isDark ? 0 : 1,
      borderColor: isDark ? 'transparent' : colors.border,
    }}
  >
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: accentColor + '25',
          }}
        >
          <Ionicons name={icon} size={18} color={accentColor} />
        </View>
        <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>{title}</Text>
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{ color: accentColor, fontSize: 13, fontWeight: '600' }}>{actionLabel}</Text>
          <Ionicons name="chevron-forward" size={16} color={accentColor} />
        </Pressable>
      ) : null}
    </View>
    {children}
  </View>
);

interface FinanceEmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  accentColor: string;
  colors: ThemeColorsType;
  actionLabel?: string;
  onAction?: () => void;
}

const FinanceEmptyState = ({
  icon,
  title,
  description,
  accentColor,
  colors,
  actionLabel,
  onAction,
}: FinanceEmptyStateProps) => (
  <View style={{ alignItems: 'center', paddingVertical: 24, gap: 12 }}>
    <View
      style={{
        width: 60,
        height: 60,
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: accentColor + '18',
      }}
    >
      <Ionicons name={icon} size={26} color={accentColor} />
    </View>
    <Text style={{ fontSize: 15, fontWeight: '600', color: colors.textPrimary }}>{title}</Text>
    <Text style={{ fontSize: 13, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: 12 }}>
      {description}
    </Text>
    {actionLabel && onAction ? (
      <Pressable
        onPress={onAction}
        style={{
          paddingHorizontal: 16,
          paddingVertical: 10,
          borderRadius: 999,
          backgroundColor: accentColor,
          shadowColor: accentColor,
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.35,
          shadowRadius: 12,
          elevation: 4,
        }}
      >
        <Text style={{ color: 'white', fontWeight: '600', fontSize: 13 }}>{actionLabel}</Text>
      </Pressable>
    ) : null}
  </View>
);

export default function PersonalScreen() {
  const route = useRoute<PersonalFinanceRouteProp>();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  
  // Safety check for insets
  const safeInsets = insets || { top: 0, bottom: 0, left: 0, right: 0 };
  
  // ✅ SECURITY: Use getCurrentUserId() helper for consistent, secure user ID retrieval
  const userId = getCurrentUserId() || "";
  
  // Get user object for display purposes only - userId is the source of truth
  const authStore = useAuthStore();
  const { currentUser: profileUser } = useProfileStore();
  const currentUser = authStore.currentUser || profileUser;
  
  // ✅ SECURITY: Validate user is authenticated before proceeding
  React.useEffect(() => {
    if (!userId) {
      devConsole.warn('⚠️ [PersonalScreen] No authenticated user found - personal finance data requires authentication');
      Alert.alert('Authentication Required', 'Please log in to access your personal finance data.');
      // Navigation could redirect to login if needed
    }
  }, [userId]);
  
  const personalExpenses = usePersonalFinanceStore((state) => state.personalExpenses);
  const budgets = usePersonalFinanceStore((state) => state.budgets);
  const financialGoals = usePersonalFinanceStore((state) => state.financialGoals);
  const deletePersonalExpense = usePersonalFinanceStore((state) => state.deletePersonalExpense);
  const subscribeToPersonalExpenses = usePersonalFinanceStore((state) => state.subscribeToPersonalExpenses);
  const subscribeToBudgets = usePersonalFinanceStore((state) => state.subscribeToBudgets);
  const subscribeToGoals = usePersonalFinanceStore((state) => state.subscribeToGoals);
  const pauseRecurringExpense = usePersonalFinanceStore((state) => state.pauseRecurringExpense);
  const resumeRecurringExpense = usePersonalFinanceStore((state) => state.resumeRecurringExpense);
  const skipNextRecurringExpense = usePersonalFinanceStore((state) => state.skipNextRecurringExpense);

  const spendingInsights = useInsightsStore((state) => state.spendingInsights);
  const generateInsights = useInsightsStore((state) => state.generateInsights);
  const markInsightAsRead = useInsightsStore((state) => state.markInsightAsRead);

  const allExpenses = useSharedExpenseStore((state) => state.expenses);
  const subscribeToSharedExpenses = useSharedExpenseStore((state) => state.subscribeToExpenses);
  const subscribeToSettlements = useSharedExpenseStore((state) => state.subscribeToSettlements);
  const getSharedTotalOwed = useSharedExpenseStore((state) => state.getTotalOwed);
  const getSharedTotalOwing = useSharedExpenseStore((state) => state.getTotalOwing);

  const transactions = useTransactionStore((state) => state.transactions);
  const subscribeToTransactions = useTransactionStore((state) => state.subscribeToTransactions);

  const subscribeToGroups = useGroupStore((state) => state.subscribeToGroups);
const { banner, hideBanner } = useUIStore();
const currencyManager = useCurrencyManager();

  // Modal states
  const [showAddIncomeModal, setShowAddIncomeModal] = useState(false);
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [showEditTransactionModal, setShowEditTransactionModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showReminderManager, setShowReminderManager] = useState(false);
const [showQuickReminderWizard, setShowQuickReminderWizard] = useState(false);
const [quickReminderConfig, setQuickReminderConfig] = useState<FinanceWizardConfig | null>(null);
  const [selectedExpense, setSelectedExpense] = useState<PersonalExpense | null>(null);
  const [selectedTab, setSelectedTab] = useState<"overview" | "budget" | "goals" | "transactions">("overview");
  
  // Bulk operations state
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [selectedTransactionIds, setSelectedTransactionIds] = useState<string[]>([]);

  const openAddIncomeModal = useCallback(() => setShowAddIncomeModal(true), []);
  const openAddExpenseModal = useCallback(() => setShowAddExpenseModal(true), []);
  const openExportModal = useCallback(() => setShowExportModal(true), []);
const openReminderManager = useCallback(() => setShowReminderManager(true), []);
const closeReminderManager = useCallback(() => setShowReminderManager(false), []);
const openQuickReminderWizard = useCallback(() => {
  setQuickReminderConfig({
    flow: "reminder",
    mode: "create",
    selectedMode: currencyManager.componentMode === "home" ? "home" : "local",
  });
  setShowQuickReminderWizard(true);
}, [currencyManager.componentMode]);
const closeQuickReminderWizard = useCallback(() => {
  setShowQuickReminderWizard(false);
  setQuickReminderConfig(null);
}, []);

  // Bill reminders state
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [reminderStats, setReminderStats] = useState<ReminderStats>({
    total: 0,
    active: 0,
    overdue: 0,
    upcoming: 0,
    upcomingAmount: 0,
    totalsByType: {
      bill: 0,
      emi: 0,
      loan: 0,
      subscription: 0,
      insurance: 0,
      savings: 0,
      other: 0,
    },
  });

  const activeReminders = useMemo(() => {
    const items = reminders.filter((reminder) => reminder.isActive);
    return items
      .slice()
      .sort((a, b) => {
        const aDate = new Date(a.nextDueDate || a.dueDate || new Date());
        const bDate = new Date(b.nextDueDate || b.dueDate || new Date());
        return aDate.getTime() - bDate.getTime();
      });
  }, [reminders]);

  const upcomingReminders = useMemo(
    () => activeReminders.slice(0, 3),
    [activeReminders]
  );

  const overdueReminderCount = useMemo(
    () =>
      reminders.filter((reminder) => {
        if (!reminder.isActive) return false;
        const dueDate = new Date(reminder.nextDueDate || reminder.dueDate || new Date());
        return dueDate.getTime() < Date.now();
      }).length,
    [reminders]
  );

  // ✅ NEW: Recurring transaction stats
  const [recurringStats, setRecurringStats] = useState({
    totalRecurring: 0,
    activeRecurring: 0,
    nextDueCount: 0,
    processedToday: 0,
  });

  // Financial overview state
  const [financialOverview, setFinancialOverview] = useState<FinancialOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);

  // ✅ SECURITY: Use getCurrentUserId() - this ensures we have the correct authenticated user ID
  // Personal finance data MUST be filtered by authenticated userId for security
  const secureUserId = getCurrentUserId() || "";

  // Get route parameters
  const routeParams = route.params;
  const selectedMode = routeParams?.selectedMode;
  const initialType = routeParams?.initialType;
  const initialTabParam = (routeParams as any)?.initialTab as 'overview' | 'budget' | 'goals' | 'transactions' | undefined;
  const actionParam = (routeParams as any)?.action as string | undefined;
  const initialMode = selectedMode || "local";
  const updateRouteScroll = useNavigationChromeStore((state) => state.updateRouteScroll);
  const routeName = route.name;
  const lastOffsetRef = useRef(0);
  const directionRef = useRef<'up' | 'down' | 'idle'>('idle');

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const y = contentOffset.y;
    const delta = y - lastOffsetRef.current;
    if (Math.abs(delta) > 2) {
      directionRef.current = delta > 0 ? 'down' : 'up';
      lastOffsetRef.current = y;
    }
    const maxScrollable = Math.max(1, contentSize.height - layoutMeasurement.height);
    const progress = maxScrollable <= 1 ? 0 : Math.min(1, Math.max(0, y / maxScrollable));
    updateRouteScroll(routeName, {
      scrollY: y,
      direction: directionRef.current,
      progress,
    });
  }, [routeName, updateRouteScroll]);

  useEffect(() => {
    updateRouteScroll(routeName, { scrollY: 0, direction: 'idle', progress: 0 });
  }, [routeName, updateRouteScroll]);
  
  // Set initial mode based on route parameters
  useEffect(() => {
    if (selectedMode) {
      if (selectedMode === "local") {
        currencyManager.switchToLocal();
      } else if (selectedMode === "home") {
        currencyManager.switchToHome();
      }
    }
    if (initialTabParam) {
      setSelectedTab(initialTabParam);
    }
  }, [selectedMode]);
  
  // Open appropriate modal based on initialType parameter
  useEffect(() => {
    if (initialType === 'expense') {
      openAddExpenseModal();
    } else if (initialType === 'income') {
      openAddIncomeModal();
    }
  }, [initialType, openAddExpenseModal, openAddIncomeModal]);
  
  // Memoize hook dependencies to prevent unnecessary re-renders
  const hookDependencies = useMemo(() => ({
    userId,
    isHomeCountry: currencyManager.isHomeCountry,
  }), [userId, currencyManager.isHomeCountry]);

  const transactionManager = useTransactionManager({
    ...hookDependencies,
    personalExpenses,
  });

  // Debug logging for currency mode and filtering (only log when data actually changes)
  const prevDebugDataRef = useRef<string>('');
  useEffect(() => {
    if (__DEV__) {
      const debugData = JSON.stringify({
        selectedMode: currencyManager.selectedMode,
        isHomeCountry: currencyManager.isHomeCountry,
        currentCurrency: currencyManager.currentCurrency.code,
        personalExpensesCount: personalExpenses.length,
        userExpensesCount: transactionManager.userExpenses.length,
      });
      
      // Only log if data actually changed
      if (debugData !== prevDebugDataRef.current) {
        devConsole.log('🔍 Currency Mode Debug:', {
          selectedMode: currencyManager.selectedMode,
          isHomeCountry: currencyManager.isHomeCountry,
          currentCurrency: currencyManager.currentCurrency,
          personalExpensesCount: personalExpenses.length,
          userExpensesCount: transactionManager.userExpenses.length,
          userExpenses: transactionManager.userExpenses.slice(0, 3).map(exp => ({
            id: exp.id,
            title: exp.title,
            amount: exp.amount,
            type: exp.type,
            isHomeCountry: exp.isHomeCountry,
            currency: exp.currency
          }))
        });
        prevDebugDataRef.current = debugData;
      }
    }
  }, [
    currencyManager.selectedMode,
    currencyManager.isHomeCountry,
    currencyManager.currentCurrency.code,
    personalExpenses.length,
    transactionManager.userExpenses.length,
  ]);

  // Data sync diagnostic function
  const runDiagnostic = async () => {
    try {
      devConsole.log('🔍 Running data sync diagnostic...');
      const diagnostic = await runDataSyncDiagnostic();
      logDataSyncDiagnostic(diagnostic);
      
      // Show results in alert
      const issuesText = diagnostic.issues.length > 0 ? 
        `\n\nIssues:\n${diagnostic.issues.map(issue => `• ${issue}`).join('\n')}` : '';
      const recommendationsText = diagnostic.recommendations.length > 0 ? 
        `\n\nRecommendations:\n${diagnostic.recommendations.map(rec => `• ${rec}`).join('\n')}` : '';
      
      Alert.alert(
        'Data Sync Diagnostic',
        `Authentication: ${diagnostic.authentication.isAuthenticated ? '✅' : '❌'}\n` +
        `Firebase Connected: ${diagnostic.firebase.authConnected ? '✅' : '❌'}\n` +
        `Personal Expenses: ${diagnostic.data.personalExpenses.local} local, ${diagnostic.data.personalExpenses.firebase} Firebase\n` +
        `Synced: ${diagnostic.data.personalExpenses.synced ? '✅' : '❌'}` +
        issuesText + recommendationsText,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('❌ Diagnostic failed:', error);
      Alert.alert('Diagnostic Error', `Failed to run diagnostic: ${error}`);
    }
  };
  
  const insightsManager = useInsightsManager({
    ...hookDependencies,
    spendingInsights,
  });

  // Track if component is mounted to prevent operations after unmount
  const isMountedRef = useRef(true);

  // ✅ FIXED: Use centralized date utilities instead of duplicating logic
  // Import from utils/dateUtils.ts
  const { isValidDate, safeFormatDate } = React.useMemo(() => {
    const dateUtils = require('../utils/dateUtils');
    return {
      isValidDate: dateUtils.isValidDate,
      safeFormatDate: (dateValue: any, formatString: string) => 
        dateUtils.safeFormatDate(dateValue, formatString, "No date")
    };
  }, []);


  // Debug logging to understand data flow (only log when data actually changes)
  const prevPersonalDebugRef = useRef<string>('');
  useEffect(() => {
    if (__DEV__) {
      const debugData = JSON.stringify({
        userId,
        personalExpensesCount: personalExpenses.length,
        userExpensesCount: transactionManager.userExpenses.length,
      });
      
      // Only log if data actually changed
      if (debugData !== prevPersonalDebugRef.current) {
        devConsole.log('🔍 PersonalScreen Debug:', {
          userId,
          personalExpensesCount: personalExpenses.length,
          userExpensesCount: transactionManager.userExpenses.length,
          personalExpenses: personalExpenses.slice(0, 3), // Show first 3 for debugging
          userExpenses: transactionManager.userExpenses.slice(0, 3), // Show first 3 for debugging
        });
        prevPersonalDebugRef.current = debugData;
      }
    }
  }, [userId, personalExpenses.length, transactionManager.userExpenses.length]);

  // Enhanced debugging for date issues (only log once when expenses are first loaded)
  const hasLoggedDateDebugRef = useRef(false);
  useEffect(() => {
    if (__DEV__ && transactionManager.userExpenses.length > 0 && !hasLoggedDateDebugRef.current) {
      devConsole.log('📅 Date Debug - First few expenses:', transactionManager.userExpenses.slice(0, 3).map(expense => ({
        id: expense.id,
        title: expense.title,
        date: expense.date,
        dateType: typeof expense.date,
        dateValue: expense.date,
        isValidDate: expense.date ? !isNaN(new Date(expense.date).getTime()) : false
      })));
      hasLoggedDateDebugRef.current = true;
    }
  }, [transactionManager.userExpenses.length]);
  
  // Safety check for userId
  if (!userId) {
    devConsole.warn('PersonalScreen: No user ID available');
  }

  const activeSubscriptionsRef = useRef<Array<() => void>>([]);

  const subscribeToData = useCallback(() => {
    activeSubscriptionsRef.current.forEach((unsubscribe) => {
      if (typeof unsubscribe === 'function') {
        try {
          unsubscribe();
        } catch (error) {
          console.warn('⚠️ PersonalScreen: Error during unsubscribe cleanup:', error);
        }
      }
    });
    activeSubscriptionsRef.current = [];

    if (!userId) {
      return;
    }

    // Subscribe with cache-first loading (async)
    (async () => {
      const newUnsubs: Array<(() => void) | undefined> = await Promise.all([
        subscribeToPersonalExpenses?.(userId),
        subscribeToBudgets?.(userId),
        subscribeToGoals?.(userId),
        Promise.resolve(subscribeToSharedExpenses?.(userId)),
        Promise.resolve(subscribeToSettlements?.(userId)),
        Promise.resolve(subscribeToTransactions?.(userId)),
        subscribeToGroups?.(userId),
      ]);

      activeSubscriptionsRef.current = newUnsubs.filter((unsub): unsub is () => void => typeof unsub === 'function');
    })();
  }, [
    userId,
    subscribeToPersonalExpenses,
    subscribeToBudgets,
    subscribeToGoals,
    subscribeToSharedExpenses,
    subscribeToSettlements,
    subscribeToTransactions,
    subscribeToGroups,
  ]);

  // Subscribe to Firebase data when component mounts
  useEffect(() => {
    if (!userId) {
      return;
    }

    devConsole.log('📱 PersonalScreen: Subscribing to finance data for user:', userId);
    subscribeToData();

    // Load bill reminders
    loadRemindersData();

    // ✅ NEW: Load recurring transaction stats
    loadRecurringStats();

    // Generate financial overview
    generateFinancialOverview();

    // Fallback: If no data after 3 seconds, try to reload (only once)
    const fallbackTimer = setTimeout(() => {
      if (isMountedRef.current && personalExpenses.length === 0) {
        devConsole.log('🔄 PersonalScreen: No data received, retrying subscriptions...');
        subscribeToData();
      }
    }, 3000);

    return () => {
      clearTimeout(fallbackTimer);
      devConsole.log('📱 PersonalScreen: Cleaning up finance subscriptions');
      activeSubscriptionsRef.current.forEach((unsubscribe) => {
        if (typeof unsubscribe === 'function') {
          try {
            unsubscribe();
          } catch (error) {
            devConsole.warn('⚠️ PersonalScreen: Error during subscription cleanup:', error);
          }
        }
      });
      activeSubscriptionsRef.current = [];
    };
  }, [userId, currencyManager.componentMode, subscribeToData]);

  // Generate overview when data changes
  useEffect(() => {
    if (userId && currencyManager.selectedMode !== "selection" && 
        transactionManager.userExpenses && transactionManager.userExpenses.length > 0) {
      generateFinancialOverview();
    }
  }, [currencyManager.selectedMode, transactionManager.userExpenses, reminders]);

  // Generate financial overview
  const generateFinancialOverview = async () => {
    if (!userId || currencyManager.selectedMode === "selection") return;
    
    setOverviewLoading(true);
    try {
      // Ensure we have valid data before generating overview
      const safeExpenses = transactionManager.userExpenses || [];
      const safeBudgets = budgets.filter(b => b.userId === userId) || [];
      const safeGoals = financialGoals.filter(g => g.userId === userId) || [];
      const safeReminders = reminders || [];
      
      const overview = await advancedFeaturesService.analytics.insights.generateOverview(
        safeExpenses,
        safeBudgets,
        safeGoals,
        safeReminders,
        currencyManager.componentMode as 'local' | 'home',
        currentUser ? { name: currentUser.name } : undefined
      );
      setFinancialOverview(overview);
    } catch (error) {
      console.error('Failed to generate financial overview:', error);
      // Set a fallback overview to prevent UI issues
      setFinancialOverview(null);
    } finally {
      setOverviewLoading(false);
    }
  };

  // Load bill reminders
  const loadRemindersData = async () => {
    if (!userId) return;
    
    try {
      const reminderServiceModule = await import("../utils/reminderService");
      const reminderService = reminderServiceModule.default;
      const remindersResponse = await reminderService.getUserReminders(userId, reminderMode);
      const stats = await reminderService.getReminderStats(userId, reminderMode);
      setReminders(remindersResponse);
      setReminderStats(stats);
    } catch (error) {
      console.error('Failed to load reminders:', error);
    }
  };

  // ✅ NEW: Load recurring transaction stats
  const loadRecurringStats = async () => {
    if (!userId) return;
    
    try {
      const { personalFinanceService } = await import('../services/facade/personalFinanceService');
      const { personalExpenses } = usePersonalFinanceStore.getState();
      const raw = personalFinanceService.getRecurringStats(userId, personalExpenses);
      setRecurringStats({
        totalRecurring: raw?.totalRecurring ?? 0,
        activeRecurring: 0,
        nextDueCount: Array.isArray((raw as any)?.upcoming) ? (raw as any).upcoming.length : 0,
        processedToday: 0,
      });
    } catch (error) {
      console.error('Failed to load recurring stats:', error);
    }
  };

  // ✅ NEW: Manually process recurring transactions
  const handleProcessRecurring = async () => {
    if (!userId) return;
    
    try {
      const { personalFinanceService } = await import('../services/facade/personalFinanceService');
      useUIStore.getState().showBanner({
        type: 'info',
        message: 'Processing recurring transactions...'
      });
      
      // Get personal finance data and actions
      const result = await personalFinanceService.forceProcessRecurring(userId);
      const processed = result?.processed ? 1 : 0;
      
      if (processed > 0) {
        useUIStore.getState().showBanner({
          type: 'success',
          message: `✅ Created ${processed} recurring transaction(s)`
        });
        // Reload stats
        loadRecurringStats();
        // Reload overview since new transactions were added
        generateFinancialOverview();
      } else {
        useUIStore.getState().showBanner({
          type: 'info',
          message: 'No recurring transactions are due yet'
        });
      }
    } catch (error) {
      console.error('Failed to process recurring transactions:', error);
      useUIStore.getState().showBanner({
        type: 'error',
        message: 'Failed to process recurring transactions'
      });
    }
  };

  // Cleanup effect to track component unmount
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Memoized filtered expenses for performance optimization
  const filteredExpenses = useMemo(() => {
    const { searchQuery, searchFilters } = transactionManager;
    let filtered = transactionManager.userExpenses;

    // Apply text search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (expense) =>
          expense.title.toLowerCase().includes(query) ||
          expense.description?.toLowerCase().includes(query) ||
          (expense.category || '').toLowerCase().includes(query),
      );
    }

    // Apply category filters
    if (searchFilters.categories && searchFilters.categories.length > 0) {
      filtered = filtered.filter((expense) => expense.category && searchFilters.categories!.includes(expense.category));
    }

    // Apply type filter
    if (searchFilters.type && searchFilters.type !== "all") {
      filtered = filtered.filter((expense) => expense.type === searchFilters.type);
    }

    // Apply date range filter
    if (searchFilters.dateRange && searchFilters.dateRange !== "all") {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      filtered = filtered.filter((expense) => {
        // Use safe date validation
        if (!isValidDate(expense.date)) return false;
        
        try {
          const expenseDate = new Date(expense.date);
          
          switch (searchFilters.dateRange) {
            case "today":
              return expenseDate >= today;
            case "week":
              const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
              return expenseDate >= weekAgo;
            case "month":
              const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
              return expenseDate >= monthAgo;
            case "year":
              const yearAgo = new Date(today.getTime() - 365 * 24 * 60 * 60 * 1000);
              return expenseDate >= yearAgo;
            default:
              return true;
          }
        } catch (error) {
          console.warn('PersonalScreen: Invalid date in expense:', expense.id, expense.date);
          return false;
        }
      });
    }

    // Apply amount range filter
    if (searchFilters.amountRange && searchFilters.amountRange !== "all") {
      filtered = filtered.filter((expense) => {
        switch (searchFilters.amountRange) {
          case "low":
            return expense.amount < 50;
          case "medium":
            return expense.amount >= 50 && expense.amount <= 200;
          case "high":
            return expense.amount > 200;
          default:
            return true;
        }
      });
    }

    return filtered;
  }, [transactionManager.userExpenses, transactionManager.searchQuery, transactionManager.searchFilters]);

  // Filter transactions to show only last month
  const getRecentTransactions = useCallback(() => {
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    
    return transactionManager.userExpenses.filter(expense => {
      const expenseDate = new Date(expense.date);
      return expenseDate >= oneMonthAgo;
    });
  }, [transactionManager.userExpenses]);

  const recentTransactions = getRecentTransactions();

  // Simple search for recent transactions
  const [recentSearchQuery, setRecentSearchQuery] = useState("");
  
  // Filter and sort states for transactions tab
  const [selectedDateRange, setSelectedDateRange] = useState<string>("");
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>("");
  const [selectedSortOption, setSelectedSortOption] = useState<string>("date");
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  
  const filteredRecentTransactions = useMemo(() => {
    if (!recentSearchQuery.trim()) {
      return recentTransactions;
    }
    
    const query = recentSearchQuery.toLowerCase();
    return recentTransactions.filter(expense => 
      expense.title.toLowerCase().includes(query) ||
      (expense.category || '').toLowerCase().includes(query) ||
      expense.description?.toLowerCase().includes(query)
    );
  }, [recentTransactions, recentSearchQuery]);

  const handleRecentSearch = useCallback((query: string) => {
    setRecentSearchQuery(query);
  }, []);

  // Calculate financial metrics for current mode including rideshare earnings with enhanced error handling
  // Use useMemo to prevent unnecessary recalculations
  const expenses = useMemo(() => 
    transactionManager.userExpenses.filter((e) => e && e.type === "expense"), 
    [transactionManager.userExpenses]
  );
  const income = useMemo(() => 
    transactionManager.userExpenses.filter((e) => e && e.type === "income"), 
    [transactionManager.userExpenses]
  );
  
  // Safety check for data integrity
  if (!Array.isArray(transactionManager.userExpenses)) {
    console.warn('PersonalScreen: transactionManager.userExpenses is not an array');
  }

  // ✅ FIXED: Calculate rideshare earnings (money owed to user from rides)
  // Uses calculateIndividualAmounts to correctly handle give_ride (full amount per passenger) 
  // and split_ride (equal split) scenarios
  const rideshareEarnings = useMemo(() => {
    try {
      if (!Array.isArray(allExpenses)) {
        console.warn('PersonalScreen: allExpenses is not an array');
        return 0;
      }
      
      return allExpenses
        .filter((e) => e && e.paidBy === userId && e.isRideShare && !e.isDraft)
        .reduce((sum, expense) => {
          try {
            // Use calculateIndividualAmounts to get correct amount each passenger owes
            // This handles give_ride (full amount each) and split_ride (equal split) correctly
            const individualAmounts = calculateIndividualAmounts(expense);
            
            // Sum up all amounts owed to driver (by passengers)
            const totalOwedToDriver = Object.values(individualAmounts).reduce(
              (acc, amount) => acc + (amount || 0),
              0
            );
            
            return sum + totalOwedToDriver;
          } catch (error) {
            console.warn('PersonalScreen: Error calculating rideshare earnings for expense:', expense?.id, error);
            return sum;
          }
        }, 0);
    } catch (error) {
      devConsole.warn('PersonalScreen: Error calculating rideshare earnings:', error);
      return 0;
    }
  }, [allExpenses, userId]);

  const totalIncome = useMemo(() => 
    income.reduce((sum, item) => sum + (item?.amount || 0), 0) + rideshareEarnings,
    [income, rideshareEarnings]
  );
  const totalExpenses = useMemo(() => 
    expenses.reduce((sum, item) => sum + (item?.amount || 0), 0),
    [expenses]
  );
  const netBalance = useMemo(() => 
    totalIncome - totalExpenses,
    [totalIncome, totalExpenses]
  );

  // Debug logging for balance calculations (only log when values actually change)
  const prevBalanceDebugRef = useRef<string>('');
  useEffect(() => {
    if (__DEV__) {
      const debugData = JSON.stringify({
        incomeCount: income.length,
        expensesCount: expenses.length,
        totalIncome: Math.round(totalIncome * 100) / 100, // Round to avoid floating point differences
        totalExpenses: Math.round(totalExpenses * 100) / 100,
        netBalance: Math.round(netBalance * 100) / 100,
      });
      
      // Only log if data actually changed
      if (debugData !== prevBalanceDebugRef.current) {
        devConsole.log('💰 PersonalScreen Balance Debug:', {
          incomeCount: income.length,
          expensesCount: expenses.length,
          totalIncome,
          totalExpenses,
          netBalance,
          rideshareEarnings,
          income: income.slice(0, 2), // Show first 2 for debugging
          expenses: expenses.slice(0, 2), // Show first 2 for debugging
        });
        prevBalanceDebugRef.current = debugData;
      }
    }
  }, [income.length, expenses.length, totalIncome, totalExpenses, netBalance, rideshareEarnings]);

  // Shared expense net (groups + direct) using store balances
  const sharedNet = useMemo(() => {
    if (!userId) {
      return 0;
    }

    try {
      const friendsList = useFriendsStore.getState().friends;
      const totalOwedToYou = getSharedTotalOwed?.(userId, friendsList) ?? 0;
      const totalYouOwe = getSharedTotalOwing?.(userId, friendsList) ?? 0;
      return totalOwedToYou - totalYouOwe;
    } catch (error) {
      console.warn('PersonalScreen: Error calculating shared expenses:', error);
      return 0;
    }
  }, [userId, getSharedTotalOwed, getSharedTotalOwing]);



  // ✅ OPTIMIZED: Generate insights only when needed with caching and debouncing
  useEffect(() => {
    try {
      if (userId && currencyManager.selectedMode !== "selection") {
        // Generate insights only if we have expenses
        if (transactionManager.userExpenses.length > 0) {
          // Use debouncing to prevent rapid successive calls
          const debouncedGenerateInsights = async () => {
            try {
              // Import cache service
              // Calculate signature for caching
              const totalAmount = transactionManager.userExpenses.reduce(
                (sum, e) => sum + e.amount, 
                0
              );
              
              // Try to get from cache first (now async)
              const cachedInsights = await advancedFeaturesService.analytics.cache.insights.getFromCache(
                userId,
                currencyManager.isHomeCountry ? 'home' : 'local',
                transactionManager.userExpenses.length,
                totalAmount
              );

              const cachedList = Array.isArray(cachedInsights) ? cachedInsights : [];

              if (cachedList.length > 0) {
                console.log('✅ Using cached insights');
                return; // Use cached insights
              }

              // Generate new insights if cache miss
              console.log('🔄 Generating fresh insights...');
              await generateInsights(userId, currencyManager.isHomeCountry);
              
              // Note: Insights will be cached after generation in the store
            } catch (error) {
              console.warn('PersonalScreen: Error generating insights:', error);
            }
          };

          // Debounce the generation by 1 second
          const timer = setTimeout(debouncedGenerateInsights, 1000);
          return () => clearTimeout(timer);
        }
      }
    } catch (error) {
      console.warn('PersonalScreen: Error in useEffect:', error);
    }
  }, [currencyManager.selectedMode, userId, transactionManager.userExpenses.length]); // Only depend on length, not the full array


  const handleEditTransaction = (expense: PersonalExpense) => {
    setSelectedExpense(expense);
    setShowEditTransactionModal(true);
  };

  const handleEditTransactionClose = () => {
    setShowEditTransactionModal(false);
    setSelectedExpense(null);
    // Show success feedback if transaction was edited
    if (selectedExpense) {
      useUIStore.getState().showBanner({
        type: "success",
        message: "Transaction updated successfully"
      });
    }
  };

  const handleRecurringAction = useCallback((expense: PersonalExpense) => {
    if (!expense.isRecurring) {
      handleEditTransaction(expense);
      return;
    }
    Alert.alert(
      "Recurring options",
      `Manage ${expense.title}`,
      [
        expense.recurringStatus === 'paused'
          ? { text: "Resume automation", onPress: () => resumeRecurringExpense(expense.id) }
          : { text: "Pause automation", onPress: () => pauseRecurringExpense(expense.id) },
        { text: "Skip next occurrence", onPress: () => skipNextRecurringExpense(expense.id) },
        { text: "Edit schedule", onPress: () => handleEditTransaction(expense) },
        { text: "Cancel", style: "cancel" },
      ],
      { cancelable: true }
    );
  }, [handleEditTransaction, pauseRecurringExpense, resumeRecurringExpense, skipNextRecurringExpense]);

  // Bulk operations handlers
  const handleToggleBulkMode = () => {
    setIsBulkMode(!isBulkMode);
    setSelectedTransactionIds([]);
  };

  const handleToggleTransactionSelection = (transactionId: string) => {
    setSelectedTransactionIds(prev => 
      prev.includes(transactionId) 
        ? prev.filter(id => id !== transactionId)
        : [...prev, transactionId]
    );
  };

  const handleBulkDelete = () => {
    if (selectedTransactionIds.length === 0) return;
    
    useUIStore.getState().showConfirm({
      title: "Delete Transactions",
      message: `Are you sure you want to delete ${selectedTransactionIds.length} transaction${selectedTransactionIds.length > 1 ? 's' : ''}?\n\nThis action cannot be undone.`,
      variant: "destructive",
      confirmText: "Delete All",
      cancelText: "Cancel",
      onConfirm: async () => {
        try {
          for (const transactionId of selectedTransactionIds) {
            await deletePersonalExpense(transactionId);
          }
          setSelectedTransactionIds([]);
          setIsBulkMode(false);
          useUIStore.getState().showBanner({
            type: "success",
            message: `${selectedTransactionIds.length} transaction${selectedTransactionIds.length > 1 ? 's' : ''} deleted successfully`
          });
        } catch (error) {
          useUIStore.getState().showBanner({
            type: "error",
            message: "Failed to delete some transactions. Please try again."
          });
        }
      },
    });
  };

  const handleSelectAllTransactions = () => {
    const allTransactions = transactionManager.searchQuery ||
      (transactionManager.searchFilters.categories.length > 0 || 
       transactionManager.searchFilters.dateRange !== "all" || 
       transactionManager.searchFilters.amountRange !== "all" || 
       transactionManager.searchFilters.type !== "all")
        ? transactionManager.filteredExpenses
        : transactionManager.userExpenses;
    
    const allIds = allTransactions.map(t => t.id);
    setSelectedTransactionIds(allIds);
  };

  const handleDeleteTransaction = (expense: PersonalExpense) => {
    const transactionType = expense.type === 'income' ? 'income' : 'expense';
    const amount = `${currencyManager.currentCurrency.symbol}${expense.amount.toFixed(2)}`;
    
    useUIStore.getState().showConfirm({
      title: "Delete Transaction",
      message: `Are you sure you want to delete this ${transactionType}?\n\n"${expense.title}"\n${amount}\n\nThis will update your financial summary and cannot be undone.`,
      variant: "destructive",
      confirmText: "Delete",
      cancelText: "Cancel",
      onConfirm: async () => {
        try {
          await deletePersonalExpense(expense.id);
          // Show success feedback
          useUIStore.getState().showBanner({
            type: "success",
            message: `${transactionType.charAt(0).toUpperCase() + transactionType.slice(1)} deleted successfully`
          });
        } catch (error) {
          useUIStore.getState().showBanner({
            type: "error",
            message: "Failed to delete transaction. Please try again."
          });
        }
      },
    });
  };

  const heroMode = currencyManager.componentMode === 'home' ? 'home' : 'local';
  const reminderMode: ReminderMode = currencyManager.componentMode === 'home' ? 'home' : 'local';
  const heroTabs = [
    { key: 'overview' as const, label: 'Overview' },
    { key: 'budget' as const, label: 'Budget' },
    { key: 'goals' as const, label: 'Goals' },
    { key: 'transactions' as const, label: 'Transactions' },
  ];

  const changePercent =
    (financialOverview?.monthlyComparison?.changes?.income ?? 0) -
    (financialOverview?.monthlyComparison?.changes?.expenses ?? 0);

  const FinanceSectionComponent = FinanceSection;
  const FinanceEmptyStateComponent = FinanceEmptyState;

  // Currency Selection Screen
  if (currencyManager.selectedMode === "selection") {
    return (
      <View style={{ flex: 1, backgroundColor: isDark ? "#111827" : "#F3F4F6" }}>
        <TopBar
          variant="finance"
          title="Personal Finance"
          subtitle="Select your currency mode"
          showProfile={true}
          showNotifications={true}
        />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
          <Animated.View entering={FadeInUp} style={{ marginBottom: 24 }}>
            <Text
              style={{
                fontSize: 18,
                fontWeight: "600",
                color: colors.textPrimary,
                marginBottom: 8,
              }}
            >
              Currency Mode
            </Text>
            <Text
              style={{
                fontSize: 14,
                color: colors.textSecondary,
              }}
            >
              Choose how you want to manage your finances
            </Text>
          </Animated.View>

          <View style={{ flexDirection: "row", gap: 12, marginBottom: 20 }}>
            <Pressable
              onPress={() => currencyManager.switchToLocal()}
              style={{
                flex: 1,
                padding: 24,
                borderRadius: 16,
                backgroundColor: getPresetColor('primary', isDark),
                alignItems: "center",
              }}
            >
              <AppIcon name={'location' as any} size={32} color="white" />
              <Text
                style={{
                  color: "white",
                  fontWeight: "600",
                  marginTop: 12,
                  textAlign: "center",
                }}
              >
                Local Finances
              </Text>
              <Text
                style={{
                  color: "white",
                  opacity: 0.8,
                  fontSize: 12,
                  marginTop: 4,
                  textAlign: "center",
                }}
              >
                {currencyManager.localCurrency.symbol}{currencyManager.localCurrency.code}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => currencyManager.switchToHome()}
              style={{
                flex: 1,
                padding: 24,
                borderRadius: 16,
                backgroundColor: getPresetColor('success', isDark),
                alignItems: "center",
              }}
            >
              <AppIcon name={'home' as any} size={32} color="white" />
              <Text
                style={{
                  color: "white",
                  fontWeight: "600",
                  marginTop: 12,
                  textAlign: "center",
                }}
              >
                Home Country
              </Text>
              <Text
                style={{
                  color: "white",
                  opacity: 0.8,
                  fontSize: 12,
                  marginTop: 4,
                  textAlign: "center",
                }}
              >
                {currencyManager.homeCurrency.symbol}{currencyManager.homeCurrency.code}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <TopBar
        variant="finance"
        title={`${currencyManager.selectedMode === "local" ? "Local" : "Home"} Finances`}
        showBalance={true}
        showBudget={true}
        showAnalytics={true}
        currentBalance={0}
        budgetAmount={0}
        rightIcon="swap-horizontal"
        onRightPress={() => currencyManager.showSelection()}
        secondaryRightIcon="document-text"
        onSecondaryRightPress={() => navigation.navigate('PersonalFinanceTemplates')}
      />
      
      {/* ✅ REMOVED: Context Indicator Badge - now integrated into topbar */}
      
      {/* ✅ REMOVED: Export Data Button - now moved to transactions bar */}
      
      {banner ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
          <InlineBanner
            type={banner.type}
            message={banner.message}
            actionLabel={banner.actionLabel}
            onAction={banner.onAction}
            onClose={hideBanner}
          />
        </View>
      ) : null}

      <ScrollView 
        style={{ flex: 1 }} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ 
          paddingTop: 0,
          paddingBottom: Math.max(140, (insets?.bottom || 0) + 120),
        }}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        <View style={{ gap: 20 }}>
        <FinanceHero
          mode={heroMode}
          onSwitchMode={(mode) => {
            if (mode === 'local') currencyManager.switchToLocal();
            else currencyManager.switchToHome();
          }}
          onOpenModeSelector={currencyManager.showSelection}
          netWorth={netBalance}
          currencySymbol={currencyManager.currentCurrency.symbol || '$'}
          currencyCode={currencyManager.currentCurrency.code || ''}
          changePercentage={changePercent}
          sharedNet={sharedNet}
          nextIncomeDays={undefined}
          onAddIncome={openAddIncomeModal}
          onAddExpense={openAddExpenseModal}
          onExport={openExportModal}
          onManageBills={openQuickReminderWizard}
          tabs={heroTabs}
          selectedTab={selectedTab}
          onSelectTab={setSelectedTab}
        />

        {selectedTab === "overview" && (
          <OverviewContent
            isDark={isDark}
            colors={colors}
            reminderStats={reminderStats}
            overdueReminderCount={overdueReminderCount}
            upcomingReminders={upcomingReminders as any}
            currencySymbol={currencyManager.currentCurrency.symbol}
            financialOverview={financialOverview}
            overviewLoading={overviewLoading}
            totalIncome={totalIncome}
            totalExpenses={totalExpenses}
            netBalance={netBalance}
            onOpenReminderManager={openReminderManager}
            onAddExpense={openAddExpenseModal}
            onSetTab={setSelectedTab as any}
            safeFormatDate={safeFormatDate}
            onNavigateToRecurringExpenses={() => navigation.navigate('RecurringExpenses')}
          />
        )}


          {selectedTab === "budget" && (currencyManager.selectedMode === "local" || currencyManager.selectedMode === "home") && (
            <EnhancedBudgetTab 
              selectedMode={currencyManager.componentMode} 
              currentCurrency={currencyManager.currentCurrency}
              userId={userId}
              openCreateOnMount={actionParam === 'create' && initialTabParam === 'budget'}
            />
          )}

          {selectedTab === "goals" && (currencyManager.selectedMode === "local" || currencyManager.selectedMode === "home") && (
            <EnhancedGoalsTab 
              selectedMode={currencyManager.componentMode} 
              currentCurrency={currencyManager.currentCurrency}
              userId={userId}
              openCreateOnMount={actionParam === 'create' && initialTabParam === 'goals'}
            />
          )}


          {selectedTab === "transactions" && (
            <TransactionsSection
              isDark={isDark}
              colors={colors}
              currencySymbol={currencyManager.currentCurrency.symbol}
              totalIncome={totalIncome}
              totalExpenses={totalExpenses}
              netBalance={netBalance}
              changePercent={changePercent}
              filteredRecentTransactions={filteredRecentTransactions}
              recentSearchQuery={recentSearchQuery}
              onSearch={(q) => handleRecentSearch(q)}
              onClearSearch={() => handleRecentSearch("")}
              onOpenIncome={openAddIncomeModal}
              onOpenExpense={openAddExpenseModal}
              onOpenExport={openExportModal}
              selectedDateRange={selectedDateRange}
              onSetDateRange={setSelectedDateRange}
              selectedTypeFilter={selectedTypeFilter}
              onSetTypeFilter={setSelectedTypeFilter}
              selectedSortOption={selectedSortOption}
              onSetSort={setSelectedSortOption}
              showFilterDropdown={showFilterDropdown}
              setShowFilterDropdown={setShowFilterDropdown}
              showSortDropdown={showSortDropdown}
              setShowSortDropdown={setShowSortDropdown}
              onEditTransaction={handleEditTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onRecurringAction={handleRecurringAction}
            />
        )}
        </View>
      </ScrollView>

      {/* Modals */}
      {(currencyManager.selectedMode === "local" || currencyManager.selectedMode === "home") && (
        <FinanceModals
          showAddIncomeModal={showAddIncomeModal}
          setShowAddIncomeModal={setShowAddIncomeModal}
          showAddExpenseModal={showAddExpenseModal}
          setShowAddExpenseModal={setShowAddExpenseModal}
          showEditTransactionModal={showEditTransactionModal}
          handleEditTransactionClose={handleEditTransactionClose}
          selectedExpense={selectedExpense}
          showExportModal={showExportModal}
          setShowExportModal={setShowExportModal}
          currencyMode={currencyManager.componentMode}
          currentCurrency={currencyManager.currentCurrency}
          userId={userId}
          secureUserId={secureUserId}
          showReminderManager={showReminderManager}
          closeReminderManager={closeReminderManager}
        />
      )}

      {showQuickReminderWizard && quickReminderConfig && (
        <FinanceWizardModal
          visible={showQuickReminderWizard}
          onClose={closeQuickReminderWizard}
          config={quickReminderConfig}
          selectedMode={currencyManager.componentMode === "home" ? "home" : "local"}
          onCompleted={() => {
            loadRemindersData();
            closeQuickReminderWizard();
          }}
        />
      )}

    </View>
  );
}
