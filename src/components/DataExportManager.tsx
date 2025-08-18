import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  Alert,
  Switch,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";

interface ExportOption {
  id: string;
  title: string;
  description: string;
  icon: string;
  format: "csv" | "json" | "pdf" | "excel";
  isEnabled: boolean;
  isSelected: boolean;
}

interface DataCategory {
  id: string;
  title: string;
  description: string;
  icon: string;
  isSelected: boolean;
  dataCount: number;
}

interface DateRange {
  id: string;
  title: string;
  description: string;
  isSelected: boolean;
  startDate?: Date;
  endDate?: Date;
}

interface DataExportManagerProps {
  visible: boolean;
  onClose: () => void;
  onExport: (options: ExportOption[], categories: DataCategory[], dateRange: DateRange) => void;
  availableData: {
    expenses: number;
    income: number;
    budgets: number;
    goals: number;
    chores: number;
    rides: number;
  };
}

const EXPORT_FORMATS: ExportOption[] = [
  {
    id: "csv",
    title: "CSV Export",
    description: "Compatible with Excel, Google Sheets, and other spreadsheet apps",
    icon: "document-text",
    format: "csv",
    isEnabled: true,
    isSelected: true,
  },
  {
    id: "json",
    title: "JSON Export",
    description: "Raw data format for developers and data analysis",
    icon: "code",
    format: "json",
    isEnabled: true,
    isSelected: false,
  },
  {
    id: "pdf",
    title: "PDF Report",
    description: "Formatted report with charts and summaries",
    icon: "document",
    format: "pdf",
    isEnabled: true,
    isSelected: false,
  },
  {
    id: "excel",
    title: "Excel Export",
    description: "Native Excel format with formatting and charts",
    icon: "grid",
    format: "excel",
    isEnabled: false, // Placeholder for future implementation
    isSelected: false,
  },
];

const DATA_CATEGORIES: DataCategory[] = [
  {
    id: "expenses",
    title: "Expenses",
    description: "All your expense transactions",
    icon: "receipt",
    isSelected: true,
    dataCount: 0,
  },
  {
    id: "income",
    title: "Income",
    description: "All your income transactions",
    icon: "trending-up",
    isSelected: true,
    dataCount: 0,
  },
  {
    id: "budgets",
    title: "Budgets",
    description: "Budget settings and progress",
    icon: "pie-chart",
    isSelected: true,
    dataCount: 0,
  },
  {
    id: "goals",
    title: "Financial Goals",
    description: "Goal settings and progress tracking",
    icon: "flag",
    isSelected: true,
    dataCount: 0,
  },
  {
    id: "chores",
    title: "Chores",
    description: "Chore assignments and completion history",
    icon: "checkmark-circle",
    isSelected: false,
    dataCount: 0,
  },
  {
    id: "rides",
    title: "Rideshares",
    description: "Rideshare logs and arrangements",
    icon: "car",
    isSelected: false,
    dataCount: 0,
  },
];

const DATE_RANGES: DateRange[] = [
  {
    id: "all",
    title: "All Time",
    description: "Export all available data",
    isSelected: true,
  },
  {
    id: "this-year",
    title: "This Year",
    description: "Data from January 1st to today",
    isSelected: false,
  },
  {
    id: "this-month",
    title: "This Month",
    description: "Data from the beginning of this month",
    isSelected: false,
  },
  {
    id: "last-month",
    title: "Last Month",
    description: "Data from the previous month",
    isSelected: false,
  },
  {
    id: "custom",
    title: "Custom Range",
    description: "Select specific start and end dates",
    isSelected: false,
  },
];

export default function DataExportManager({ visible, onClose, onExport, availableData }: DataExportManagerProps) {
  const { colors, isDark } = useTheme();
  const [exportFormats, setExportFormats] = useState<ExportOption[]>(EXPORT_FORMATS);
  const [dataCategories, setDataCategories] = useState<DataCategory[]>(DATA_CATEGORIES);
  const [dateRanges, setDateRanges] = useState<DateRange[]>(DATE_RANGES);
  const [isExporting, setIsExporting] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<string>("csv");

  useEffect(() => {
    if (visible) {
      // Update data counts
      setDataCategories((prev) =>
        prev.map((category) => ({
          ...category,
          dataCount: availableData[category.id as keyof typeof availableData] || 0,
        })),
      );
    }
  }, [visible, availableData]);

  const toggleFormat = (formatId: string) => {
    setExportFormats((prev) =>
      prev.map((format) => ({
        ...format,
        isSelected: format.id === formatId,
      })),
    );
    setSelectedFormat(formatId);
  };

  const toggleCategory = (categoryId: string) => {
    setDataCategories((prev) =>
      prev.map((category) =>
        category.id === categoryId ? { ...category, isSelected: !category.isSelected } : category,
      ),
    );
  };

  const toggleDateRange = (rangeId: string) => {
    setDateRanges((prev) =>
      prev.map((range) => ({
        ...range,
        isSelected: range.id === rangeId,
      })),
    );
  };

  const getSelectedCategories = () => {
    return dataCategories.filter((category) => category.isSelected);
  };

  const getSelectedDateRange = () => {
    return dateRanges.find((range) => range.isSelected) || dateRanges[0];
  };

  const getTotalDataCount = () => {
    return getSelectedCategories().reduce((total, category) => total + category.dataCount, 0);
  };

  const validateExport = () => {
    const selectedCategories = getSelectedCategories();
    if (selectedCategories.length === 0) {
      Alert.alert("No Data Selected", "Please select at least one data category to export.");
      return false;
    }

    const selectedFormat = exportFormats.find((f) => f.isSelected);
    if (!selectedFormat) {
      Alert.alert("No Format Selected", "Please select an export format.");
      return false;
    }

    return true;
  };

  const handleExport = async () => {
    if (!validateExport()) return;

    setIsExporting(true);

    try {
      // Simulate export process
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const selectedCategories = getSelectedCategories();
      const selectedDateRange = getSelectedDateRange();
      const selectedFormat = exportFormats.find((f) => f.isSelected)!;

      // Call parent export function
      onExport([selectedFormat], selectedCategories, selectedDateRange);

      // Show success message
      Alert.alert(
        "Export Successful",
        `Your data has been exported in ${selectedFormat.format.toUpperCase()} format.\n\nTotal records: ${getTotalDataCount()}`,
        [
          {
            text: "OK",
            onPress: () => onClose(),
          },
        ],
      );
    } catch (error) {
      console.error("Export error:", error);
      Alert.alert("Export Failed", "There was an error exporting your data. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleSelectAllCategories = () => {
    setDataCategories((prev) => prev.map((category) => ({ ...category, isSelected: true })));
  };

  const handleDeselectAllCategories = () => {
    setDataCategories((prev) => prev.map((category) => ({ ...category, isSelected: false })));
  };

  const getFormatIcon = (format: string) => {
    switch (format) {
      case "csv":
        return "📊";
      case "json":
        return "🔧";
      case "pdf":
        return "📄";
      case "excel":
        return "📈";
      default:
        return "📁";
    }
  };

  const getFormatColor = (format: string) => {
    switch (format) {
      case "csv":
        return "#10B981";
      case "json":
        return "#6366F1";
      case "pdf":
        return "#EF4444";
      case "excel":
        return "#059669";
      default:
        return "#6B7280";
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: colors.surface }]}>
          <TouchableOpacity onPress={onClose} style={styles.headerButton}>
            <Ionicons name="close" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Export Data</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.exportButton, { backgroundColor: colors.primary }]}
              onPress={handleExport}
              disabled={isExporting || getSelectedCategories().length === 0}
            >
              {isExporting ? (
                <ActivityIndicator size={16} color="white" />
              ) : (
                <Ionicons name="download" size={16} color="white" />
              )}
              <Text style={styles.exportButtonText}>{isExporting ? "Exporting..." : "Export"}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Export Summary */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Export Summary</Text>
            <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Format:</Text>
                <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>
                  {exportFormats.find((f) => f.isSelected)?.format.toUpperCase() || "CSV"}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Categories:</Text>
                <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>
                  {getSelectedCategories().length} selected
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Date Range:</Text>
                <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>
                  {getSelectedDateRange()?.title || "All Time"}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Total Records:</Text>
                <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>{getTotalDataCount()}</Text>
              </View>
            </View>
          </View>

          {/* Export Format */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Export Format</Text>
            <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
              Choose the format for your exported data
            </Text>

            {exportFormats.map((format) => (
              <TouchableOpacity
                key={format.id}
                style={[
                  styles.formatCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  format.isSelected && { borderColor: colors.primary, borderWidth: 2 },
                ]}
                onPress={() => toggleFormat(format.id)}
                disabled={!format.isEnabled}
              >
                <View style={styles.formatHeader}>
                  <View style={styles.formatInfo}>
                    <Text style={styles.formatIcon}>{getFormatIcon(format.format)}</Text>
                    <View style={styles.formatText}>
                      <Text style={[styles.formatTitle, { color: colors.textPrimary }]}>{format.title}</Text>
                      <Text style={[styles.formatDescription, { color: colors.textSecondary }]}>
                        {format.description}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.formatActions}>
                    {!format.isEnabled && (
                      <Text style={[styles.comingSoon, { color: colors.textSecondary }]}>Coming Soon</Text>
                    )}
                    {format.isSelected && format.isEnabled && (
                      <View style={[styles.selectedIndicator, { backgroundColor: colors.primary }]}>
                        <Ionicons name="checkmark" size={16} color="white" />
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Data Categories */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Data Categories</Text>
              <View style={styles.sectionActions}>
                <TouchableOpacity onPress={handleSelectAllCategories} style={styles.actionButton}>
                  <Text style={[styles.actionButtonText, { color: colors.primary }]}>Select All</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleDeselectAllCategories} style={styles.actionButton}>
                  <Text style={[styles.actionButtonText, { color: colors.error }]}>Clear All</Text>
                </TouchableOpacity>
              </View>
            </View>
            <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
              Choose which data to include in your export
            </Text>

            {dataCategories.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  category.isSelected && { borderColor: colors.primary, borderWidth: 2 },
                ]}
                onPress={() => toggleCategory(category.id)}
              >
                <View style={styles.categoryHeader}>
                  <View style={styles.categoryInfo}>
                    <View style={[styles.categoryIcon, { backgroundColor: getFormatColor(category.id) + "20" }]}>
                      <Ionicons name={category.icon as any} size={20} color={getFormatColor(category.id)} />
                    </View>
                    <View style={styles.categoryText}>
                      <Text style={[styles.categoryTitle, { color: colors.textPrimary }]}>{category.title}</Text>
                      <Text style={[styles.categoryDescription, { color: colors.textSecondary }]}>
                        {category.description}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.categoryActions}>
                    <Text style={[styles.dataCount, { color: colors.textSecondary }]}>
                      {category.dataCount} records
                    </Text>
                    {category.isSelected && (
                      <View style={[styles.selectedIndicator, { backgroundColor: colors.primary }]}>
                        <Ionicons name="checkmark" size={16} color="white" />
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Date Range */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Date Range</Text>
            <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
              Choose the time period for your data export
            </Text>

            {dateRanges.map((range) => (
              <TouchableOpacity
                key={range.id}
                style={[
                  styles.rangeCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  range.isSelected && { borderColor: colors.primary, borderWidth: 2 },
                ]}
                onPress={() => toggleDateRange(range.id)}
              >
                <View style={styles.rangeHeader}>
                  <View style={styles.rangeInfo}>
                    <Ionicons name="calendar" size={20} color={colors.primary} />
                    <View style={styles.rangeText}>
                      <Text style={[styles.rangeTitle, { color: colors.textPrimary }]}>{range.title}</Text>
                      <Text style={[styles.rangeDescription, { color: colors.textSecondary }]}>
                        {range.description}
                      </Text>
                    </View>
                  </View>

                  {range.isSelected && (
                    <View style={[styles.selectedIndicator, { backgroundColor: colors.primary }]}>
                      <Ionicons name="checkmark" size={16} color="white" />
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  headerButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  exportButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 8,
  },
  exportButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "white",
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    marginBottom: 16,
  },
  sectionActions: {
    flexDirection: "row",
    gap: 12,
  },
  actionButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: "500",
  },
  summaryCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: "600",
  },
  formatCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  formatHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  formatInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  formatIcon: {
    fontSize: 24,
  },
  formatText: {
    flex: 1,
  },
  formatTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  formatDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  formatActions: {
    alignItems: "center",
  },
  comingSoon: {
    fontSize: 12,
    fontStyle: "italic",
  },
  categoryCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  categoryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  categoryInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  categoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryText: {
    flex: 1,
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  categoryDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  categoryActions: {
    alignItems: "flex-end",
  },
  dataCount: {
    fontSize: 12,
    marginBottom: 4,
  },
  rangeCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  rangeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rangeInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  rangeText: {
    flex: 1,
  },
  rangeTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  rangeDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  selectedIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});
