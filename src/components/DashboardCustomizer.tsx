import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Modal, Switch, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface DashboardWidget {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: "financial" | "insights" | "goals" | "community";
  isEnabled: boolean;
  isRequired: boolean;
  order: number;
}

interface DashboardCustomizerProps {
  visible: boolean;
  onClose: () => void;
  onSave: (widgets: DashboardWidget[]) => void;
  currentWidgets: DashboardWidget[];
}

const DEFAULT_WIDGETS: DashboardWidget[] = [
  {
    id: "balance-overview",
    title: "Balance Overview",
    description: "Quick view of your income, expenses, and net balance",
    icon: "wallet",
    category: "financial",
    isEnabled: true,
    isRequired: true,
    order: 1,
  },
  {
    id: "recent-transactions",
    title: "Recent Transactions",
    description: "Latest income and expense entries",
    icon: "list",
    category: "financial",
    isEnabled: true,
    isRequired: false,
    order: 2,
  },
  {
    id: "budget-progress",
    title: "Budget Progress",
    description: "Track your spending against budgets",
    icon: "pie-chart",
    category: "financial",
    isEnabled: true,
    isRequired: false,
    order: 3,
  },
  {
    id: "financial-goals",
    title: "Financial Goals",
    description: "Monitor your savings and investment goals",
    icon: "flag",
    category: "goals",
    isEnabled: true,
    isRequired: false,
    order: 4,
  },
  {
    id: "spending-insights",
    title: "Spending Insights",
    description: "AI-powered analysis of your spending patterns",
    icon: "bulb",
    category: "insights",
    isEnabled: true,
    isRequired: false,
    order: 5,
  },
  {
    id: "community-activity",
    title: "Community Activity",
    description: "Recent activity from your friends and groups",
    icon: "people",
    category: "community",
    isEnabled: false,
    isRequired: false,
    order: 6,
  },
  {
    id: "quick-actions",
    title: "Quick Actions",
    description: "Fast access to add expenses, income, or budgets",
    icon: "flash",
    category: "financial",
    isEnabled: true,
    isRequired: false,
    order: 7,
  },
  {
    id: "currency-converter",
    title: "Currency Converter",
    description: "Quick currency conversion tool",
    icon: "swap-horizontal",
    category: "financial",
    isEnabled: false,
    isRequired: false,
    order: 8,
  },
];

export default function DashboardCustomizer({ visible, onClose, onSave, currentWidgets }: DashboardCustomizerProps) {
  const { colors, isDark } = useTheme();
  const [widgets, setWidgets] = useState<DashboardWidget[]>(currentWidgets);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (visible) {
      setWidgets(currentWidgets);
      setHasChanges(false);
    }
  }, [visible, currentWidgets]);

  const toggleWidget = (widgetId: string) => {
    setWidgets((prev) =>
      prev.map((widget) => (widget.id === widgetId ? { ...widget, isEnabled: !widget.isEnabled } : widget)),
    );
    setHasChanges(true);
  };

  const moveWidget = (widgetId: string, direction: "up" | "down") => {
    setWidgets((prev) => {
      const newWidgets = [...prev];
      const currentIndex = newWidgets.findIndex((w) => w.id === widgetId);

      if (direction === "up" && currentIndex > 0) {
        // Swap with previous widget
        const temp = newWidgets[currentIndex];
        newWidgets[currentIndex] = newWidgets[currentIndex - 1];
        newWidgets[currentIndex - 1] = temp;

        // Update order
        newWidgets[currentIndex].order = currentIndex + 1;
        newWidgets[currentIndex - 1].order = currentIndex;
      } else if (direction === "down" && currentIndex < newWidgets.length - 1) {
        // Swap with next widget
        const temp = newWidgets[currentIndex];
        newWidgets[currentIndex] = newWidgets[currentIndex + 1];
        newWidgets[currentIndex + 1] = temp;

        // Update order
        newWidgets[currentIndex].order = currentIndex + 1;
        newWidgets[currentIndex + 1].order = currentIndex + 2;
      }

      return newWidgets;
    });
    setHasChanges(true);
  };

  const handleSave = async () => {
    try {
      // Save to AsyncStorage for persistence
      await AsyncStorage.setItem("dashboard-widgets", JSON.stringify(widgets));

      // Call parent save function
      onSave(widgets);

      setHasChanges(false);
      onClose();

      Alert.alert("Success", "Dashboard layout saved successfully!");
    } catch (error) {
      console.error("Error saving dashboard layout:", error);
      Alert.alert("Error", "Failed to save dashboard layout. Please try again.");
    }
  };

  const handleReset = () => {
    Alert.alert("Reset Dashboard", "This will restore the default dashboard layout. Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        style: "destructive",
        onPress: () => {
          setWidgets(DEFAULT_WIDGETS);
          setHasChanges(true);
        },
      },
    ]);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "financial":
        return "💳";
      case "insights":
        return "🧠";
      case "goals":
        return "🎯";
      case "community":
        return "👥";
      default:
        return "📱";
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "financial":
        return "#3B82F6";
      case "insights":
        return "#8B5CF6";
      case "goals":
        return "#10B981";
      case "community":
        return "#F59E0B";
      default:
        return "#6B7280";
    }
  };

  const enabledWidgets = widgets.filter((w) => w.isEnabled);
  const disabledWidgets = widgets.filter((w) => !w.isEnabled);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: colors.surface }]}>
          <TouchableOpacity onPress={onClose} style={styles.headerButton}>
            <Ionicons name="close" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Customize Dashboard</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={handleReset} style={styles.resetButton}>
              <Ionicons name="refresh" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.saveButton,
                { backgroundColor: hasChanges ? colors.primary : colors.surface },
                { borderColor: colors.border },
              ]}
              onPress={handleSave}
              disabled={!hasChanges}
            >
              <Text style={[styles.saveButtonText, { color: hasChanges ? "white" : colors.textSecondary }]}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Enabled Widgets */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Active Widgets ({enabledWidgets.length})
            </Text>
            <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
              Drag to reorder or toggle to disable
            </Text>

            {enabledWidgets.map((widget, index) => (
              <View
                key={widget.id}
                style={[styles.widgetCard, { backgroundColor: colors.surface }, { borderColor: colors.border }]}
              >
                <View style={styles.widgetHeader}>
                  <View style={styles.widgetInfo}>
                    <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(widget.category) + "20" }]}>
                      <Text style={styles.categoryIcon}>{getCategoryIcon(widget.category)}</Text>
                    </View>
                    <View style={styles.widgetText}>
                      <Text style={[styles.widgetTitle, { color: colors.textPrimary }]}>{widget.title}</Text>
                      <Text style={[styles.widgetDescription, { color: colors.textSecondary }]}>
                        {widget.description}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.widgetActions}>
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => moveWidget(widget.id, "up")}
                      disabled={index === 0}
                    >
                      <Ionicons
                        name="chevron-up"
                        size={20}
                        color={index === 0 ? colors.textSecondary : colors.primary}
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => moveWidget(widget.id, "down")}
                      disabled={index === enabledWidgets.length - 1}
                    >
                      <Ionicons
                        name="chevron-down"
                        size={20}
                        color={index === enabledWidgets.length - 1 ? colors.textSecondary : colors.primary}
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => toggleWidget(widget.id)}
                      disabled={widget.isRequired}
                    >
                      <Ionicons
                        name="eye-off"
                        size={20}
                        color={widget.isRequired ? colors.textSecondary : colors.error}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.widgetFooter}>
                  <Text style={[styles.widgetCategory, { color: colors.textSecondary }]}>
                    {widget.category.charAt(0).toUpperCase() + widget.category.slice(1)}
                  </Text>
                  <Text style={[styles.widgetOrder, { color: colors.textSecondary }]}>Position {widget.order}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Disabled Widgets */}
          {disabledWidgets.length > 0 && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                Available Widgets ({disabledWidgets.length})
              </Text>
              <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
                Tap to enable and add to your dashboard
              </Text>

              {disabledWidgets.map((widget) => (
                <TouchableOpacity
                  key={widget.id}
                  style={[styles.widgetCard, { backgroundColor: colors.surface }, { borderColor: colors.border }]}
                  onPress={() => toggleWidget(widget.id)}
                >
                  <View style={styles.widgetHeader}>
                    <View style={styles.widgetInfo}>
                      <View
                        style={[styles.categoryBadge, { backgroundColor: getCategoryColor(widget.category) + "20" }]}
                      >
                        <Text style={styles.categoryIcon}>{getCategoryIcon(widget.category)}</Text>
                      </View>
                      <View style={styles.widgetText}>
                        <Text style={[styles.widgetTitle, { color: colors.textPrimary }]}>{widget.title}</Text>
                        <Text style={[styles.widgetDescription, { color: colors.textSecondary }]}>
                          {widget.description}
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      style={[styles.enableButton, { backgroundColor: colors.primary }]}
                      onPress={() => toggleWidget(widget.id)}
                    >
                      <Ionicons name="add" size={20} color="white" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.widgetFooter}>
                    <Text style={[styles.widgetCategory, { color: colors.textSecondary }]}>
                      {widget.category.charAt(0).toUpperCase() + widget.category.slice(1)}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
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
  resetButton: {
    padding: 8,
  },
  saveButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  saveButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 32,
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
  widgetCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  widgetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  widgetInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  categoryBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryIcon: {
    fontSize: 20,
  },
  widgetText: {
    flex: 1,
  },
  widgetTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  widgetDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  widgetActions: {
    flexDirection: "row",
    gap: 8,
  },
  actionButton: {
    padding: 8,
    borderRadius: 8,
  },
  enableButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  widgetFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  widgetCategory: {
    fontSize: 12,
    fontWeight: "500",
    textTransform: "capitalize",
  },
  widgetOrder: {
    fontSize: 12,
    fontWeight: "500",
  },
});
