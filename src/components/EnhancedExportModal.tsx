import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { BoldCard, BoldActionButton } from './UIComponents';
import { PersonalExpense, Budget, Goal } from '../types';

interface EnhancedExportModalProps {
  visible: boolean;
  onClose: () => void;
  selectedMode: 'local' | 'home';
  currentCurrency: { symbol: string; code: string };
  userId: string;
}

type ExportPeriod = '1month' | '3months' | '6months' | 'tilldate';
type ExportFormat = 'pdf' | 'csv' | 'excel';

interface ExportData {
  transactions: PersonalExpense[];
  budgets: Budget[];
  goals: Goal[];
  period: ExportPeriod;
  format: ExportFormat;
  mode: 'local' | 'home';
}

export default function EnhancedExportModal({ 
  visible, 
  onClose, 
  selectedMode, 
  currentCurrency, 
  userId 
}: EnhancedExportModalProps) {
  const { colors } = useTheme();
  const [selectedPeriod, setSelectedPeriod] = useState<ExportPeriod>('1month');
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('pdf');
  const [isExporting, setIsExporting] = useState(false);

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

  const getDateRange = (period: ExportPeriod) => {
    const now = new Date();
    const startDate = new Date();

    switch (period) {
      case '1month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case '3months':
        startDate.setMonth(now.getMonth() - 3);
        break;
      case '6months':
        startDate.setMonth(now.getMonth() - 6);
        break;
      case 'tilldate':
        startDate.setFullYear(2020); // Start from a reasonable date
        break;
    }

    return { startDate, endDate: now };
  };

  const handleExport = async () => {
    setIsExporting(true);
    
    try {
      const { startDate, endDate } = getDateRange(selectedPeriod);
      
      // TODO: Implement actual data fetching from Firebase
      const exportData: ExportData = {
        transactions: [], // Will be fetched from Firebase
        budgets: [], // Will be fetched from Firebase
        goals: [], // Will be fetched from Firebase
        period: selectedPeriod,
        format: selectedFormat,
        mode: selectedMode
      };

      // TODO: Implement actual export functionality
      console.log('Exporting data:', exportData);
      
      Alert.alert(
        'Export Started',
        `Your ${selectedMode} financial data for ${exportPeriods.find(p => p.id === selectedPeriod)?.label} will be exported as ${exportFormats.find(f => f.id === selectedFormat)?.label}.`,
        [{ text: 'OK', onPress: onClose }]
      );
      
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('Export Failed', 'There was an error exporting your data. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  if (!visible) return null;

  return (
    <View style={{
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 1000,
    }}>
      <View style={{
        backgroundColor: colors.surface,
        borderRadius: 20,
        padding: 24,
        margin: 20,
        maxHeight: '80%',
        width: '90%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
      }}>
        {/* Header */}
        <View style={{ 
          flexDirection: 'row', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          marginBottom: 24 
        }}>
          <View>
            <Text style={{ fontSize: 20, fontWeight: '700', color: colors.textPrimary }}>
              Export Financial Data
            </Text>
            <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 4 }}>
              {selectedMode === 'local' ? 'Local' : 'Home Country'} Finances
            </Text>
          </View>
          <Pressable onPress={onClose} style={{ padding: 8 }}>
            <Ionicons name="close" size={24} color={colors.textSecondary} />
          </Pressable>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Export Period Selection */}
          <View style={{ marginBottom: 24 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
              Time Period
            </Text>
            {exportPeriods.map((period) => (
              <Pressable
                key={period.id}
                onPress={() => setSelectedPeriod(period.id)}
                style={{ marginBottom: 8 }}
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
                      <Text style={{ 
                        fontSize: 14, 
                        fontWeight: '600', 
                        color: selectedPeriod === period.id ? colors.primary : colors.textPrimary 
                      }}>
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

          {/* Export Format Selection */}
          <View style={{ marginBottom: 24 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
              Export Format
            </Text>
            {exportFormats.map((format) => (
              <Pressable
                key={format.id}
                onPress={() => setSelectedFormat(format.id)}
                style={{ marginBottom: 8 }}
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
                      <Text style={{ 
                        fontSize: 14, 
                        fontWeight: '600', 
                        color: selectedFormat === format.id ? colors.success : colors.textPrimary 
                      }}>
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

          {/* Export Summary */}
          <BoldCard color={colors.surfaceVariant + '50'} style={{ marginBottom: 24 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Ionicons name="information-circle-outline" size={20} color={colors.primary} style={{ marginRight: 8 }} />
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                Export Summary
              </Text>
            </View>
            <Text style={{ fontSize: 12, color: colors.textSecondary, lineHeight: 18 }}>
              This export will include all transactions, budgets, and goals for {selectedMode === 'local' ? 'Local' : 'Home Country'} finances from the selected time period. The data will be formatted as a {exportFormats.find(f => f.id === selectedFormat)?.label.toLowerCase()}.
            </Text>
          </BoldCard>
        </ScrollView>

        {/* Action Buttons */}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Pressable
            onPress={onClose}
            style={{
              flex: 1,
              paddingVertical: 14,
              borderRadius: 12,
              backgroundColor: colors.surfaceVariant,
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary }}>
              Cancel
            </Text>
          </Pressable>
          
          <BoldActionButton
            onPress={handleExport}
            title={isExporting ? "Exporting..." : "Export Data"}
            icon="download-outline"
            variant="success"
            disabled={isExporting}
            loading={isExporting}
            style={{ flex: 2 }}
          />
        </View>
      </View>
    </View>
  );
}

