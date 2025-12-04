import React, { useState, useEffect } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Modal, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { ExpenseCategory, PersonalExpense } from "../types";

interface ExpenseSearchFilterProps {
  onSearch: (query: string, filters: ExpenseFilters) => void;
  onClear: () => void;
  expenses: PersonalExpense[];
  onExportData?: () => void; // NEW: Export data callback
}

export interface ExpenseFilters {
  categories: string[];
  dateRange: "all" | "today" | "week" | "month" | "year" | "custom";
  amountRange: "all" | "low" | "medium" | "high" | "custom";
  type: "all" | "expense" | "income";
  customStartDate?: Date;
  customEndDate?: Date;
  customMinAmount?: number;
  customMaxAmount?: number;
}

const CATEGORIES: { value: string; label: string; icon: string }[] = [
  { value: "food", label: "Food & Dining", icon: "🍕" },
  { value: "transportation", label: "Transportation", icon: "🚗" },
  { value: "entertainment", label: "Entertainment", icon: "🎬" },
  { value: "shopping", label: "Shopping", icon: "🛍️" },
  { value: "utilities", label: "Utilities", icon: "💡" },
  { value: "healthcare", label: "Healthcare", icon: "🏥" },
  { value: "education", label: "Education", icon: "📚" },
  { value: "rent", label: "Rent", icon: "🏠" },
  { value: "groceries", label: "Groceries", icon: "🛒" },
  { value: "other", label: "Other", icon: "📦" },
];

const DATE_RANGES = [
  { value: "all", label: "All Time" },
  { value: "today", label: "Today" },
  { value: "week", label: "This Week" },
  { value: "month", label: "This Month" },
  { value: "year", label: "This Year" },
  { value: "custom", label: "Custom Range" },
];

const AMOUNT_RANGES = [
  { value: "all", label: "All Amounts" },
  { value: "low", label: "Low (< $50)" },
  { value: "medium", label: "Medium ($50 - $200)" },
  { value: "high", label: "High (> $200)" },
  { value: "custom", label: "Custom Range" },
];

export default function ExpenseSearchFilter({ onSearch, onClear, expenses, onExportData }: ExpenseSearchFilterProps) {
  const { colors, isDark } = useTheme();
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<ExpenseFilters>({
    categories: [],
    dateRange: "all",
    amountRange: "all",
    type: "all",
  });

  const [activeFilters, setActiveFilters] = useState(0);

  useEffect(() => {
    // Count active filters
    let count = 0;
    if (filters.categories.length > 0) count++;
    if (filters.dateRange !== "all") count++;
    if (filters.amountRange !== "all") count++;
    if (filters.type !== "all") count++;
    setActiveFilters(count);
  }, [filters]);

  const handleSearch = () => {
    if (!searchQuery.trim() && activeFilters === 0) {
      Alert.alert("Search", "Please enter a search term or select filters");
      return;
    }
    onSearch(searchQuery.trim(), filters);
  };

  const handleClear = () => {
    setSearchQuery("");
    setFilters({
      categories: [],
      dateRange: "all",
      amountRange: "all",
      type: "all",
    });
    onClear();
  };

  const toggleCategory = (category: string) => {
    setFilters((prev) => ({
      ...prev,
      categories: prev.categories.includes(category)
        ? prev.categories.filter((c) => c !== category)
        : [...prev.categories, category],
    }));
  };

  const toggleFilter = (filterType: keyof ExpenseFilters, value: any) => {
    setFilters((prev) => ({
      ...prev,
      [filterType]: value,
    }));
  };

  const getFilterLabel = () => {
    if (activeFilters === 0) return "Filters";
    return `Filters (${activeFilters})`;
  };

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={[styles.searchInputContainer, { backgroundColor: colors.surface }]}>
          <Ionicons name="search" size={20} color={colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.textPrimary }]}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search expenses..."
            placeholderTextColor={colors.textSecondary}
            onSubmitEditing={handleSearch}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.filterButton,
            { backgroundColor: activeFilters > 0 ? colors.primary : colors.surface },
            { borderColor: colors.border },
          ]}
          onPress={() => setShowFilters(true)}
        >
          <Ionicons name="filter" size={20} color={activeFilters > 0 ? "white" : colors.textSecondary} />
          <Text style={[styles.filterButtonText, { color: activeFilters > 0 ? "white" : colors.textSecondary }]}>
            {getFilterLabel()}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <TouchableOpacity style={[styles.actionButton, { backgroundColor: colors.primary }]} onPress={handleSearch}>
          <Ionicons name="search" size={16} color="white" />
          <Text style={styles.actionButtonText}>Search</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={handleClear}
        >
          <Ionicons name="refresh" size={16} color={colors.textSecondary} />
          <Text style={[styles.actionButtonText, { color: colors.textSecondary }]}>Clear</Text>
        </TouchableOpacity>

        {/* ✅ NEW: Export Data Button */}
        {onExportData && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.success }]}
            onPress={onExportData}
          >
            <Ionicons name="download-outline" size={16} color="white" />
            <Text style={styles.actionButtonText}>Export</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Filters Modal */}
      <Modal visible={showFilters} animationType="slide" transparent onRequestClose={() => setShowFilters(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Search Filters</Text>
              <TouchableOpacity onPress={() => setShowFilters(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Transaction Type */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterSectionTitle, { color: colors.textPrimary }]}>Transaction Type</Text>
                <View style={styles.filterOptions}>
                  {["all", "expense", "income"].map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.filterOption,
                        { backgroundColor: colors.surface },
                        filters.type === type && { borderColor: colors.primary },
                      ]}
                      onPress={() => toggleFilter("type", type)}
                    >
                      <Text
                        style={[
                          styles.filterOptionText,
                          { color: filters.type === type ? colors.primary : colors.textPrimary },
                        ]}
                      >
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Categories */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterSectionTitle, { color: colors.textPrimary }]}>Categories</Text>
                <View style={styles.categoriesGrid}>
                  {CATEGORIES.map((category) => (
                    <TouchableOpacity
                      key={category.value}
                      style={[
                        styles.categoryOption,
                        { backgroundColor: colors.surface },
                        filters.categories.includes(category.value) && { borderColor: colors.primary },
                      ]}
                      onPress={() => toggleCategory(category.value)}
                    >
                      <Text style={styles.categoryIcon}>{category.icon}</Text>
                      <Text
                        style={[
                          styles.categoryLabel,
                          { color: filters.categories.includes(category.value) ? colors.primary : colors.textPrimary },
                        ]}
                      >
                        {category.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Date Range */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterSectionTitle, { color: colors.textPrimary }]}>Date Range</Text>
                <View style={styles.filterOptions}>
                  {DATE_RANGES.map((range) => (
                    <TouchableOpacity
                      key={range.value}
                      style={[
                        styles.filterOption,
                        { backgroundColor: colors.surface },
                        filters.dateRange === range.value && { borderColor: colors.primary },
                      ]}
                      onPress={() => toggleFilter("dateRange", range.value)}
                    >
                      <Text
                        style={[
                          styles.filterOptionText,
                          { color: filters.dateRange === range.value ? colors.primary : colors.textPrimary },
                        ]}
                      >
                        {range.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Amount Range */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterSectionTitle, { color: colors.textPrimary }]}>Amount Range</Text>
                <View style={styles.filterOptions}>
                  {AMOUNT_RANGES.map((range) => (
                    <TouchableOpacity
                      key={range.value}
                      style={[
                        styles.filterOption,
                        { backgroundColor: colors.surface },
                        filters.amountRange === range.value && { borderColor: colors.primary },
                      ]}
                      onPress={() => toggleFilter("amountRange", range.value)}
                    >
                      <Text
                        style={[
                          styles.filterOptionText,
                          { color: filters.amountRange === range.value ? colors.primary : colors.textPrimary },
                        ]}
                      >
                        {range.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </ScrollView>

            {/* Footer */}
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => setShowFilters(false)}
              >
                <Text style={[styles.modalButtonText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.primary }]}
                onPress={() => {
                  setShowFilters(false);
                  handleSearch();
                }}
              >
                <Text style={styles.modalButtonText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  searchContainer: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
  },
  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: "500",
  },
  actionButtons: {
    flexDirection: "row",
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "white",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  modalBody: {
    padding: 20,
  },
  filterSection: {
    marginBottom: 24,
  },
  filterSectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
  },
  filterOptions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  filterOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "transparent",
  },
  filterOptionText: {
    fontSize: 14,
    fontWeight: "500",
  },
  categoriesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryOption: {
    width: "48%",
    padding: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "transparent",
    alignItems: "center",
  },
  categoryIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: "500",
    textAlign: "center",
  },
  modalFooter: {
    flexDirection: "row",
    gap: 12,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "white",
  },
});
