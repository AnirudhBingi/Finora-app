import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { BoldCard } from './UIComponents';
import { PersonalExpense, Budget, FinancialGoal } from '../types';
import { usePersonalFinanceStore } from '../state/stores/usePersonalFinanceStore';
import dataExportService from '../utils/dataExport';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ExportPreviewMetrics {
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  transactionCount: number;
  budgetCount: number;
  goalCount: number;
  estimatedSizeKb: number;
  startDate: Date;
  endDate: Date;
}

interface EnhancedExportModalProps {
  visible: boolean;
  onClose: () => void;
  selectedMode: 'local' | 'home';
  currentCurrency: { symbol: string; code: string };
  userId: string;
}

type ExportPeriod = '1month' | '3months' | '6months' | 'tilldate';
type ExportFormat = 'pdf' | 'csv' | 'excel';

type ExportSectionMetrics = {
  expenses: PersonalExpense[];
  budgets: Budget[];
  goals: FinancialGoal[];
  metrics: ExportPreviewMetrics | null;
};

export default function EnhancedExportModal({ 
  visible, 
  onClose, 
  selectedMode, 
  currentCurrency, 
  userId 
}: EnhancedExportModalProps) {
  const { colors, isDark } = useTheme();
  const { personalExpenses, budgets, financialGoals } = usePersonalFinanceStore();
  const [selectedPeriod, setSelectedPeriod] = useState<ExportPeriod>('1month');
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('pdf');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<'all' | 'expense' | 'income'>('all');
  const [isExporting, setIsExporting] = useState(false);
  const insets = useSafeAreaInsets();

  const isHomeMode = selectedMode === 'home';

  const exportPeriods = [
    { 
      id: '1month' as ExportPeriod, 
      label: 'Last 1 Month', 
      description: 'Recent transactions and data',
      icon: 'calendar-outline'
    },
    { 
      id: '3months' as ExportPeriod, 
      label: 'Last 3 Months', 
      description: 'Quarterly financial overview',
      icon: 'calendar-outline'
    },
    { 
      id: '6months' as ExportPeriod, 
      label: 'Last 6 Months', 
      description: 'Half-yearly financial report',
      icon: 'calendar-outline'
    },
    { 
      id: 'tilldate' as ExportPeriod, 
      label: 'All Time', 
      description: 'Complete financial history',
      icon: 'time-outline'
    }
  ];

  const exportFormats = [
    { 
      id: 'pdf' as ExportFormat, 
      label: 'PDF Report', 
      description: 'Professional formatted report',
      icon: 'document-text-outline'
    },
    { 
      id: 'csv' as ExportFormat, 
      label: 'CSV Data',
      description: 'Raw data for analysis',
      icon: 'list-outline'
    },
    { 
      id: 'excel' as ExportFormat, 
      label: 'Excel Spreadsheet', 
      description: 'Editable spreadsheet format',
      icon: 'grid-outline'
    }
  ];

  const parseDate = (value: unknown): Date | null => {
    if (!value) return null;
    if (value instanceof Date) return value;
    if (typeof value === 'string' || typeof value === 'number') {
      const parsed = new Date(value);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    if (typeof value === 'object' && 'seconds' in (value as any)) {
      const seconds = (value as { seconds: number }).seconds;
      return new Date(seconds * 1000);
    }
    return null;
  };

  const getDateRange = (period: ExportPeriod) => {
    const endDate = new Date();
    const startDate = new Date(endDate);

    switch (period) {
      case '1month':
        startDate.setMonth(endDate.getMonth() - 1);
        break;
      case '3months':
        startDate.setMonth(endDate.getMonth() - 3);
        break;
      case '6months':
        startDate.setMonth(endDate.getMonth() - 6);
        break;
      case 'tilldate':
        startDate.setFullYear(endDate.getFullYear() - 5);
        break;
    }

    return { startDate, endDate };
  };

  const normaliseExpenses = (expenses: PersonalExpense[]): PersonalExpense[] => {
    return expenses
      .map((expense) => {
        const parsedDate = parseDate(expense.date) ?? new Date();
        return {
          ...expense,
          date: parsedDate,
        };
      })
      .sort((a, b) => (b.date as any) - (a.date as any));
  };

  const filteredData: ExportSectionMetrics = useMemo(() => {
    if (!userId) {
      return { expenses: [], budgets: [], goals: [], metrics: null };
    }

    const { startDate, endDate } = getDateRange(selectedPeriod);

    const expenses = normaliseExpenses(personalExpenses).filter((expense) => {
      if (expense.userId !== userId) return false;
      const isHome = expense.isHomeCountry ?? false;
      if (isHomeMode ? !isHome : isHome) return false;
      const expenseDate = expense.date instanceof Date ? expense.date : parseDate(expense.date);
      if (!expenseDate) return false;
      if (expenseDate < startDate || expenseDate > endDate) return false;
      
      // Apply type filter
      if (selectedType !== 'all' && expense.type !== selectedType) return false;
      
      // Apply category filter
      if (selectedCategory !== 'all' && expense.category !== selectedCategory) return false;
      
      return true;
    });

    const budgetsForMode = budgets.filter((budget) => {
      if (budget.userId !== userId) return false;
      const isHome = budget.isHomeCountry ?? false;
      if (isHomeMode ? !isHome : isHome) return false;
      return true;
    });

    const goalsForMode = financialGoals.filter((goal) => {
      if (goal.userId !== userId) return false;
      const isHome = goal.isHomeCountry ?? false;
      if (isHomeMode ? !isHome : isHome) return false;
      return true;
    });

    if (expenses.length === 0 && budgetsForMode.length === 0 && goalsForMode.length === 0) {
      return { expenses: [], budgets: [], goals: [], metrics: null };
    }

    const totalIncome = expenses
      .filter((expense) => expense.type === 'income')
      .reduce((sum, expense) => sum + (expense.amount || 0), 0);

    const totalExpenses = expenses
      .filter((expense) => expense.type === 'expense')
      .reduce((sum, expense) => sum + (expense.amount || 0), 0);

    const netBalance = totalIncome - totalExpenses;

    const estimatedSizeKb = Math.max(
      45,
      Math.round(expenses.length * 1.8 + budgetsForMode.length * 2.2 + goalsForMode.length * 2)
    );

    return {
      expenses,
      budgets: budgetsForMode,
      goals: goalsForMode,
      metrics: {
        totalIncome,
        totalExpenses,
        netBalance,
        transactionCount: expenses.length,
        budgetCount: budgetsForMode.length,
        goalCount: goalsForMode.length,
        estimatedSizeKb,
        startDate,
        endDate,
      },
    };
  }, [budgets, financialGoals, personalExpenses, selectedPeriod, selectedCategory, selectedType, userId, isHomeMode]);

  const selectedPeriodLabel = useMemo(() => {
    const found = exportPeriods.find((period) => period.id === selectedPeriod);
    return found ? found.label : 'Custom range';
  }, [selectedPeriod]);

  const handleExport = async () => {
    setIsExporting(true);
    
    try {
      if (!userId) {
        Alert.alert('Export Unavailable', 'We could not detect a valid user. Please sign in again.');
        return;
      }

      const { startDate, endDate } = getDateRange(selectedPeriod);
      if (!filteredData.metrics) {
        Alert.alert(
          'No Data Found',
          'We could not find any transactions, budgets, or goals for the selected time period and mode.'
        );
        return;
      }

      const expenseFormat: 'CSV' | 'Excel' | 'PDF' =
        selectedFormat === 'pdf' ? 'PDF' : selectedFormat === 'excel' ? 'Excel' : 'CSV';

      const aggregateExports = [] as Promise<{ success: boolean; error?: string }> [];

      if (filteredData.expenses.length > 0) {
        aggregateExports.push(
          dataExportService.exportExpenses(filteredData.expenses, expenseFormat, {
            type: 'expenses',
            format: expenseFormat,
            dateRange: { start: startDate, end: endDate },
            includeCategories: true,
            includeNotes: true,
            mode: selectedMode,
          })
        );
      }

      const budgetsFormat: 'PDF' | 'Excel' = selectedFormat === 'pdf' ? 'PDF' : 'Excel';

      if (filteredData.budgets.length > 0) {
        aggregateExports.push(
          dataExportService.exportBudgets(filteredData.budgets, filteredData.expenses, budgetsFormat)
        );
      }

      if (filteredData.goals.length > 0) {
        aggregateExports.push(
          dataExportService.exportGoals(filteredData.goals, budgetsFormat)
        );
      }

      if (aggregateExports.length === 0) {
        Alert.alert(
          'Nothing to Export',
          'Add a transaction, budget, or goal first, then try exporting again.'
        );
        return;
      }

      const results = await Promise.all(aggregateExports);
      const failed = results.find((result) => !result.success);

      if (failed) {
        Alert.alert('Export Failed', failed.error || 'An unknown error occurred while exporting.');
        return;
      }

      Alert.alert(
        'Export Complete',
        `Your ${selectedMode === 'home' ? 'home country' : 'local'} financial data for ${selectedPeriodLabel} was generated successfully.`,
        [{ text: 'Nice', onPress: onClose }]
      );
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('Export Failed', 'There was an error exporting your data. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  if (!visible) return null;

  const previewMetrics = filteredData.metrics;

  return (
    <View
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(12, 14, 22, 0.62)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
        paddingHorizontal: 18,
        paddingTop: Math.max(insets.top + 12, 32),
        paddingBottom: Math.max(insets.bottom + 12, 32),
      }}
    >
      <View
        style={{
          width: '100%',
          maxWidth: 420,
          borderRadius: 24,
          overflow: 'hidden',
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.06)',
          shadowColor: isDark ? '#000' : '#1F2937',
          shadowOpacity: 0.3,
          shadowRadius: 24,
          shadowOffset: { width: 0, height: 16 },
          elevation: 18,
          maxHeight: '85%',
        }}
      >
        <LinearGradient
          colors={
            isDark
              ? ['rgba(59, 90, 246, 0.45)', 'rgba(17, 24, 39, 0.9)']
              : ['rgba(59, 90, 246, 0.75)', 'rgba(59, 130, 246, 0.2)']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ padding: 24, paddingBottom: 20 }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ color: '#F8FAFC', fontSize: 20, fontWeight: '700' }}>
                Export Financial Data
              </Text>
              <View
                style={{
                  marginTop: 8,
                  backgroundColor: 'rgba(15, 23, 42, 0.25)',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 999,
                  alignSelf: 'flex-start',
                }}
              >
                <Text style={{ color: '#E0F2FE', fontSize: 11, fontWeight: '600', letterSpacing: 0.3 }}>
                  {selectedMode === 'home' ? 'Home Country Finances' : 'Local Finances'}
                </Text>
              </View>
              <Text
                style={{
                  marginTop: 12,
                  color: 'rgba(226, 232, 240, 0.85)',
                  fontSize: 13,
                  lineHeight: 18,
                  letterSpacing: 0.2,
                }}
              >
                Generate a share-ready {selectedFormat.toUpperCase()} file with a full breakdown of your
                transactions, budgets, and goals for {selectedPeriodLabel}.
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              style={{
                height: 32,
                width: 32,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(15, 23, 42, 0.4)',
              }}
            >
              <Ionicons name="close" size={20} color="#E2E8F0" />
            </Pressable>
          </View>

          {previewMetrics ? (
            <View
              style={{
                marginTop: 18,
                backgroundColor: 'rgba(15, 23, 42, 0.28)',
                borderRadius: 16,
                padding: 14,
                flexDirection: 'row',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#94A3B8', fontSize: 11, letterSpacing: 0.4 }}>Net Balance</Text>
                <Text style={{ color: '#F8FAFC', fontSize: 18, fontWeight: '700', marginTop: 4 }}>
                  {previewMetrics.netBalance >= 0 ? '+' : '-'}
                  {currentCurrency.symbol}
                  {Math.abs(previewMetrics.netBalance).toFixed(2)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#94A3B8', fontSize: 11, letterSpacing: 0.4 }}>Transactions</Text>
                <Text style={{ color: '#F8FAFC', fontSize: 18, fontWeight: '700', marginTop: 4 }}>
                  {previewMetrics.transactionCount}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#94A3B8', fontSize: 11, letterSpacing: 0.4 }}>Est. File Size</Text>
                <Text style={{ color: '#F8FAFC', fontSize: 18, fontWeight: '700', marginTop: 4 }}>
                  ~{previewMetrics.estimatedSizeKb}KB
                </Text>
              </View>
            </View>
          ) : (
            <View
              style={{
                marginTop: 18,
                borderRadius: 16,
                padding: 14,
                backgroundColor: 'rgba(15, 23, 42, 0.28)',
              }}
            >
              <Text style={{ color: '#BFDBFE', fontSize: 13 }}>
                No recent data found yet. Choose a different period or add a transaction to get started.
              </Text>
            </View>
          )}
        </LinearGradient>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingTop: 24,
            paddingBottom: Math.max(insets.bottom + 24, 32),
            backgroundColor: colors.surface,
            gap: 20,
          }}
        >
          <View style={{ gap: 12 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>Time Period</Text>
            {exportPeriods.map((period) => (
              <Pressable
                key={period.id}
                onPress={() => setSelectedPeriod(period.id)}
                accessibilityRole="button"
                accessibilityLabel={`Export period ${period.label}`}
                style={{ marginBottom: 6 }}
              >
                <BoldCard
                  color={selectedPeriod === period.id ? colors.primary + '15' : colors.surface}
                  style={{
                    borderWidth: selectedPeriod === period.id ? 2 : 1,
                    borderColor: selectedPeriod === period.id ? colors.primary : colors.border,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons
                      name={period.icon as any}
                      size={20}
                      color={selectedPeriod === period.id ? colors.primary : colors.textSecondary}
                      style={{ marginRight: 12 }}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: '600',
                          color: selectedPeriod === period.id ? colors.primary : colors.textPrimary,
                        }}
                      >
                        {period.label}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                        {period.description}
                      </Text>
                    </View>
                    {selectedPeriod === period.id && (
                      <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                    )}
                  </View>
                </BoldCard>
              </Pressable>
            ))}
          </View>

          <View style={{ gap: 12 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>Export Format</Text>
            {exportFormats.map((format) => (
              <Pressable
                key={format.id}
                onPress={() => setSelectedFormat(format.id)}
                accessibilityRole="button"
                accessibilityLabel={`Export format ${format.label}`}
                style={{ marginBottom: 6 }}
              >
                <BoldCard
                  color={selectedFormat === format.id ? colors.success + '15' : colors.surface}
                  style={{
                    borderWidth: selectedFormat === format.id ? 2 : 1,
                    borderColor: selectedFormat === format.id ? colors.success : colors.border,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons
                      name={format.icon as any}
                      size={20}
                      color={selectedFormat === format.id ? colors.success : colors.textSecondary}
                      style={{ marginRight: 12 }}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: '600',
                          color: selectedFormat === format.id ? colors.success : colors.textPrimary,
                        }}
                      >
                        {format.label}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                        {format.description}
                      </Text>
                    </View>
                    {selectedFormat === format.id && (
                      <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                    )}
                  </View>
                </BoldCard>
              </Pressable>
            ))}
          </View>

          {/* Type Filter */}
          <View style={{ gap: 12 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>Transaction Type</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['all', 'expense', 'income'] as const).map((type) => (
                <Pressable
                  key={type}
                  onPress={() => setSelectedType(type)}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    borderRadius: 12,
                    backgroundColor: selectedType === type ? colors.primary : colors.surfaceVariant,
                    borderWidth: 1,
                    borderColor: selectedType === type ? colors.primary : colors.border,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{
                    fontSize: 13,
                    fontWeight: '600',
                    color: selectedType === type ? 'white' : colors.textSecondary,
                  }}>
                    {type === 'all' ? 'All' : type.charAt(0).toUpperCase() + type.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Category Filter */}
          <View style={{ gap: 12 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>Category</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {useMemo(() => {
                const allCategories = new Set<string>();
                personalExpenses.forEach(e => {
                  if (e.userId === userId) {
                    const isHome = e.isHomeCountry ?? false;
                    if (isHomeMode ? !isHome : isHome) return;
                    allCategories.add(e.category as string);
                  }
                });
                const categories = ['all', ...Array.from(allCategories).sort()];
                return categories;
              }, [personalExpenses, userId, isHomeMode]).map((category) => (
                <Pressable
                  key={category}
                  onPress={() => setSelectedCategory(category)}
                  style={{
                    paddingVertical: 8,
                    paddingHorizontal: 12,
                    borderRadius: 8,
                    backgroundColor: selectedCategory === category ? colors.accent : colors.surfaceVariant,
                    borderWidth: 1,
                    borderColor: selectedCategory === category ? colors.accent : colors.border,
                  }}
                >
                  <Text style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: selectedCategory === category ? 'white' : colors.textSecondary,
                  }}>
                    {category === 'all' ? 'All Categories' : category.replace('_', ' ').toUpperCase()}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <BoldCard color={colors.surfaceVariant + '50'} style={{ marginBottom: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Ionicons name="information-circle-outline" size={20} color={colors.primary} style={{ marginRight: 8 }} />
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                Export Summary
              </Text>
            </View>
            {previewMetrics ? (
              <View style={{ gap: 10 }}>
                <Text style={{ fontSize: 12, color: colors.textSecondary, lineHeight: 18 }}>
                  {previewMetrics.transactionCount} transactions between {previewMetrics.startDate.toLocaleDateString()} and {previewMetrics.endDate.toLocaleDateString()}.
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                  Budgets included: {previewMetrics.budgetCount} categories • Goals included: {previewMetrics.goalCount} initiatives.
                </Text>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 12, color: colors.success, fontWeight: '600' }}>
                    Income: {currentCurrency.symbol}{previewMetrics.totalIncome.toFixed(2)}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.error, fontWeight: '600' }}>
                    Expenses: {currentCurrency.symbol}{previewMetrics.totalExpenses.toFixed(2)}
                  </Text>
                </View>
              </View>
            ) : (
              <Text style={{ fontSize: 12, color: colors.textSecondary, lineHeight: 18 }}>
                This export will include all transactions, budgets, and goals for {selectedMode === 'local' ? 'Local' : 'Home Country'} finances from the selected window.
              </Text>
            )}
          </BoldCard>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              borderRadius: 14,
              paddingHorizontal: 14,
              paddingVertical: 12,
              gap: 12,
              backgroundColor: isDark ? 'rgba(30, 41, 59, 0.8)' : 'rgba(226, 232, 240, 0.6)',
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <Ionicons name="shield-checkmark" size={18} color={colors.primary} />
            <Text style={{ flex: 1, fontSize: 12, color: colors.textSecondary, lineHeight: 17 }}>
              Reports are encrypted on-device before sharing. Keep exported files secure.
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 12, paddingBottom: 4 }}>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              style={{
                flex: 1,
                height: 46,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.surface,
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>Cancel</Text>
            </Pressable>

            <Pressable
              onPress={handleExport}
              accessibilityRole="button"
              disabled={isExporting || !previewMetrics}
              style={{
                flex: 1.25,
                height: 46,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
                gap: 6,
                backgroundColor: isExporting || !previewMetrics ? colors.surfaceVariant : colors.success,
                shadowColor: colors.success,
                shadowOpacity: previewMetrics ? 0.2 : 0,
                shadowRadius: previewMetrics ? 10 : 0,
                shadowOffset: { width: 0, height: previewMetrics ? 4 : 0 },
                elevation: previewMetrics ? 6 : 0,
              }}
            >
              {isExporting ? (
                <ActivityIndicator color={isDark ? '#E2E8F0' : '#ffffff'} />
              ) : (
                <Ionicons name="download-outline" size={18} color={previewMetrics ? '#ffffff' : colors.textSecondary} />
              )}
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '700',
                  color: previewMetrics ? '#ffffff' : colors.textSecondary,
                  marginLeft: 6,
                }}
              >
                {isExporting ? 'Preparing…' : previewMetrics ? 'Export Data' : 'No data'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

