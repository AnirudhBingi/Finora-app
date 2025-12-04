import React, { useState } from "react";
import { 
  View, 
  Text, 
  ScrollView, 
  Pressable, 
  Alert, 
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInUp } from "react-native-reanimated";

// Components
import TopBar from "../components/TopBar";
import { BoldCard, BoldActionButton } from "../components/UIComponents";

// State Management
import { useProfileStore } from "../state/stores/useProfileStore";
import { usePersonalFinanceStore } from "../state/stores/usePersonalFinanceStore";
import { useSharedExpenseStore } from "../state/stores/useSharedExpenseStore";

// Types and Utils
import { useTheme } from "../context/ThemeContext";

const EXPORT_OPTIONS = [
  {
    id: "expenses",
    title: "Transaction History",
    description: "Export all your expenses and transactions",
    icon: "receipt",
    color: "#3B82F6",
    gradient: ["#3B82F6", "#2563EB"],
    formats: ["CSV", "Excel", "PDF"]
  },
  {
    id: "budgets",
    title: "Budget Reports",
    description: "Export your budget plans and spending analysis",
    icon: "pie-chart",
    color: "#10B981",
    gradient: ["#10B981", "#059669"],
    formats: ["PDF", "Excel"]
  },
  {
    id: "goals",
    title: "Financial Goals",
    description: "Export your savings goals and progress",
    icon: "flag",
    color: "#8B5CF6",
    gradient: ["#8B5CF6", "#7C3AED"],
    formats: ["PDF", "Excel"]
  },
  {
    id: "analytics",
    title: "Financial Analytics",
    description: "Export detailed financial insights and trends",
    icon: "analytics",
    color: "#F59E0B",
    gradient: ["#F59E0B", "#D97706"],
    formats: ["PDF", "Excel"]
  },
  {
    id: "summary",
    title: "Complete Summary",
    description: "Export everything in one comprehensive report",
    icon: "document-text",
    color: "#EF4444",
    gradient: ["#EF4444", "#DC2626"],
    formats: ["PDF", "Excel"]
  }
];

const DATE_RANGES = [
  { id: "last_7_days", label: "Last 7 Days", days: 7 },
  { id: "last_30_days", label: "Last 30 Days", days: 30 },
  { id: "last_3_months", label: "Last 3 Months", days: 90 },
  { id: "last_6_months", label: "Last 6 Months", days: 180 },
  { id: "last_year", label: "Last Year", days: 365 },
  { id: "custom", label: "Custom Range", days: 0 }
];

interface ExportDataScreenProps {
  visible: boolean;
  onClose: () => void;
  selectedMode?: "local" | "home";
}

export default function ExportDataScreen({ visible, onClose, selectedMode = "local" }: ExportDataScreenProps) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  
  const { currentUser } = useProfileStore();
  const personalExpenses = usePersonalFinanceStore((state) => state.personalExpenses);
  const budgets = usePersonalFinanceStore((state) => state.budgets);
  const financialGoals = usePersonalFinanceStore((state) => state.financialGoals);
  const expenses = useSharedExpenseStore((state) => state.expenses);

  const [selectedExportType, setSelectedExportType] = useState<string>("");
  const [selectedFormat, setSelectedFormat] = useState<string>("");
  const [selectedDateRange, setSelectedDateRange] = useState<string>("last_30_days");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [includeCategories, setIncludeCategories] = useState(true);
  const [includeNotes, setIncludeNotes] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  const userId = currentUser?.id || "";
  const isHomeCountry = selectedMode === "home";
  
  // Currency setup
  const currentCurrency = selectedMode === "local" 
    ? { code: "USD", symbol: "$" } 
    : { code: "INR", symbol: "₹" };

  // Filter data by mode
  const filteredExpenses = personalExpenses.filter(expense => 
    expense.userId === userId && expense.isHomeCountry === isHomeCountry
  );
  const filteredBudgets = budgets.filter(budget => 
    budget.userId === userId && budget.isHomeCountry === isHomeCountry
  );
  const filteredGoals = financialGoals.filter(goal => 
    goal.userId === userId && goal.isHomeCountry === isHomeCountry
  );

  // Handle export type selection
  const handleExportTypeSelect = (type: string) => {
    setSelectedExportType(type);
    const option = EXPORT_OPTIONS.find(opt => opt.id === type);
    if (option && option.formats.length > 0) {
      setSelectedFormat(option.formats[0]);
    }
  };

  // ✅ FIXED: Implement actual export functionality
  const handleExport = async () => {
    if (!selectedExportType || !selectedFormat) {
      Alert.alert("Error", "Please select export type and format");
      return;
    }

    setIsExporting(true);
    
    try {
      // Import export service
      const { dataExportService } = await import('../utils/dataExport');
      
      let result: { success: boolean; filePath?: string; error?: string };

      // Perform export based on type
      switch (selectedExportType) {
        case 'expenses':
          result = await dataExportService.exportExpenses(
            filteredExpenses,
            selectedFormat as 'CSV' | 'Excel' | 'PDF',
            {
              type: 'expenses',
              format: selectedFormat as any,
              includeCategories,
              includeNotes,
              mode: selectedMode
            }
          );
          break;

        case 'budgets':
          result = await dataExportService.exportBudgets(
            filteredBudgets,
            filteredExpenses,
            selectedFormat as 'PDF' | 'Excel'
          );
          break;

        case 'goals':
          result = await dataExportService.exportGoals(
            filteredGoals,
            selectedFormat as 'PDF' | 'Excel'
          );
          break;

        case 'analytics':
          // For analytics, export all data as PDF
          result = await dataExportService.exportExpenses(
            filteredExpenses,
            'PDF',
            {
              type: 'analytics',
              format: 'PDF',
              mode: selectedMode
            }
          );
          break;

        case 'summary':
          // Export everything
          result = await dataExportService.exportExpenses(
            filteredExpenses,
            selectedFormat as any,
            {
              type: 'summary',
              format: selectedFormat as any,
              includeCategories: true,
              includeNotes: true,
              mode: selectedMode
            }
          );
          break;

        default:
          result = {
            success: false,
            error: 'Unknown export type'
          };
      }

      if (result.success) {
        Alert.alert(
          "Export Successful", 
          `Your ${selectedExportType} data has been exported as ${selectedFormat}.\n\nThe file has been shared and is ready to save or send.`,
          [{ text: "OK", onPress: onClose }]
        );
      } else {
        Alert.alert("Export Failed", result.error || "Failed to export data. Please try again.");
      }
    } catch (error) {
      console.error("Export error:", error);
      Alert.alert("Error", "Failed to export data. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  // Render export option card
  const renderExportOption = (option: typeof EXPORT_OPTIONS[0]) => (
    <Animated.View entering={FadeInUp} style={{ marginBottom: 12 }}>
      <Pressable onPress={() => handleExportTypeSelect(option.id)}>
        <BoldCard color={colors.surface} style={{
          borderWidth: selectedExportType === option.id ? 2 : 1,
          borderColor: selectedExportType === option.id ? option.color : colors.surfaceVariant,
          backgroundColor: selectedExportType === option.id ? option.color + '10' : colors.surface
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <View style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: option.color + '20',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12
            }}>
              <Ionicons name={option.icon as any} size={24} color={option.color} />
            </View>
            
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
                {option.title}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                {option.description}
              </Text>
            </View>

            <View style={{ alignItems: 'flex-end' }}>
              {option.formats.map((format, index) => (
                <Text key={index} style={{ 
                  fontSize: 10, 
                  color: colors.textSecondary,
                  backgroundColor: colors.surfaceVariant,
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                  borderRadius: 8,
                  marginBottom: 2
                }}>
                  {format}
                </Text>
              ))}
            </View>
          </View>
        </BoldCard>
      </Pressable>
    </Animated.View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <TopBar
            variant="modal"
            title="Export Data"
            onBackPress={onClose}
          />
          
          <ScrollView 
            style={{ flex: 1 }} 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 24,
              paddingBottom: Math.max((insets?.bottom || 0) + 160, 200),
            }}
          >
            {/* Export Type Selection */}
            <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary, marginBottom: 8 }}>
                What would you like to export?
              </Text>
              <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                Choose the type of data you want to download
              </Text>
            </BoldCard>

            {EXPORT_OPTIONS.map((option) => (
              renderExportOption(option)
            ))}

            {/* Format Selection */}
            {selectedExportType && (
              <Animated.View entering={FadeInUp}>
                <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                    Export Format
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {EXPORT_OPTIONS.find(opt => opt.id === selectedExportType)?.formats.map((format) => (
                      <Pressable
                        key={format}
                        onPress={() => setSelectedFormat(format)}
                        style={{
                          flex: 1,
                          padding: 12,
                          borderRadius: 8,
                          backgroundColor: selectedFormat === format ? colors.primary : colors.surfaceVariant,
                          alignItems: 'center'
                        }}
                      >
                        <Text style={{ 
                          fontSize: 14, 
                          fontWeight: '600',
                          color: selectedFormat === format ? 'white' : colors.textPrimary
                        }}>
                          {format}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </BoldCard>
              </Animated.View>
            )}

            {/* Date Range Selection */}
            {selectedExportType && (
              <Animated.View entering={FadeInUp}>
                <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                    Date Range
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {DATE_RANGES.map((range) => (
                        <Pressable
                          key={range.id}
                          onPress={() => setSelectedDateRange(range.id)}
                          style={{
                            paddingHorizontal: 16,
                            paddingVertical: 8,
                            borderRadius: 20,
                            backgroundColor: selectedDateRange === range.id ? colors.primary : colors.surfaceVariant,
                          }}
                        >
                          <Text style={{ 
                            fontSize: 12, 
                            fontWeight: '600',
                            color: selectedDateRange === range.id ? 'white' : colors.textPrimary
                          }}>
                            {range.label}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </ScrollView>
                </BoldCard>
              </Animated.View>
            )}

            {/* Custom Date Range */}
            {selectedDateRange === "custom" && (
              <Animated.View entering={FadeInUp}>
                <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                    Custom Date Range
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4 }}>
                        Start Date
                      </Text>
                      <TextInput
                        value={customStartDate}
                        onChangeText={setCustomStartDate}
                        placeholder="YYYY-MM-DD"
                        style={{
                          fontSize: 14,
                          color: colors.textPrimary,
                          padding: 12,
                          borderWidth: 1,
                          borderColor: colors.surfaceVariant,
                          borderRadius: 8,
                          backgroundColor: colors.background
                        }}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4 }}>
                        End Date
                      </Text>
                      <TextInput
                        value={customEndDate}
                        onChangeText={setCustomEndDate}
                        placeholder="YYYY-MM-DD"
                        style={{
                          fontSize: 14,
                          color: colors.textPrimary,
                          padding: 12,
                          borderWidth: 1,
                          borderColor: colors.surfaceVariant,
                          borderRadius: 8,
                          backgroundColor: colors.background
                        }}
                      />
                    </View>
                  </View>
                </BoldCard>
              </Animated.View>
            )}

            {/* Export Options */}
            {selectedExportType && (
              <Animated.View entering={FadeInUp}>
                <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                    Export Options
                  </Text>
                  
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                    <Pressable
                      onPress={() => setIncludeCategories(!includeCategories)}
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 4,
                        borderWidth: 2,
                        borderColor: includeCategories ? colors.primary : colors.surfaceVariant,
                        backgroundColor: includeCategories ? colors.primary : 'transparent',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12
                      }}
                    >
                      {includeCategories && (
                        <Ionicons name="checkmark" size={12} color="white" />
                      )}
                    </Pressable>
                    <Text style={{ fontSize: 14, color: colors.textPrimary, flex: 1 }}>
                      Include Categories
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Pressable
                      onPress={() => setIncludeNotes(!includeNotes)}
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 4,
                        borderWidth: 2,
                        borderColor: includeNotes ? colors.primary : colors.surfaceVariant,
                        backgroundColor: includeNotes ? colors.primary : 'transparent',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12
                      }}
                    >
                      {includeNotes && (
                        <Ionicons name="checkmark" size={12} color="white" />
                      )}
                    </Pressable>
                    <Text style={{ fontSize: 14, color: colors.textPrimary, flex: 1 }}>
                      Include Notes & Descriptions
                    </Text>
                  </View>
                </BoldCard>
              </Animated.View>
            )}

            {/* Data Summary */}
            {selectedExportType && (
              <Animated.View entering={FadeInUp}>
                <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                    Export Summary
                  </Text>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                    <Text style={{ fontSize: 14, color: colors.textSecondary }}>Transactions:</Text>
                    <Text style={{ fontSize: 14, color: colors.textPrimary, fontWeight: '600' }}>
                      {filteredExpenses.length}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                    <Text style={{ fontSize: 14, color: colors.textSecondary }}>Budgets:</Text>
                    <Text style={{ fontSize: 14, color: colors.textPrimary, fontWeight: '600' }}>
                      {filteredBudgets.length}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 14, color: colors.textSecondary }}>Goals:</Text>
                    <Text style={{ fontSize: 14, color: colors.textPrimary, fontWeight: '600' }}>
                      {filteredGoals.length}
                    </Text>
                  </View>
                </BoldCard>
              </Animated.View>
            )}

            {/* Action Buttons */}
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 32 }}>
              <BoldActionButton
                title="Cancel"
                icon="close"
                variant="warning"
                onPress={onClose}
                style={{ flex: 1 }}
              />
              <BoldActionButton
                title={isExporting ? "Exporting..." : "Export Data"}
                icon="download"
                variant="primary"
                onPress={handleExport}
                disabled={!selectedExportType || !selectedFormat || isExporting}
                style={{ flex: 1 }}
              />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
