import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import TopBar from "../components/TopBar";
import { BoldActionButton, BoldCard } from "../components/UIComponents";
import { useTheme } from "../context/ThemeContext";
import { useProfileStore } from "../state/stores/useProfileStore";
import { usePersonalFinanceStore } from "../state/stores/usePersonalFinanceStore";
import type { Budget, ExpenseCategory } from "../types";
import FinanceWizardModal, {
  type FinanceWizardConfig,
} from "./FinanceWizardModal";

interface BudgetManagerModalProps {
  visible: boolean;
  onClose: () => void;
  selectedMode?: "local" | "home";
  initialTab?: "templates" | "active";
  openCreateOnMount?: boolean;
}

const BUDGET_TEMPLATES: Array<{
  id: string;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  gradient: [string, string];
  suggestedAmount: number;
  category: ExpenseCategory;
}> = [
  {
    id: "food",
    title: "Food & Dining",
    description: "Restaurants, groceries, and dining out",
    icon: "restaurant",
    gradient: ["#FF6B6B", "#FF5252"],
    suggestedAmount: 500,
    category: "food",
  },
  {
    id: "transportation",
    title: "Transportation",
    description: "Gas, public transport, rideshare",
    icon: "car",
    gradient: ["#4ECDC4", "#26A69A"],
    suggestedAmount: 300,
    category: "transportation",
  },
  {
    id: "entertainment",
    title: "Entertainment",
    description: "Movies, games, subscriptions",
    icon: "game-controller",
    gradient: ["#45B7D1", "#2196F3"],
    suggestedAmount: 200,
    category: "entertainment",
  },
  {
    id: "shopping",
    title: "Shopping",
    description: "Clothes, electronics, personal items",
    icon: "bag",
    gradient: ["#96CEB4", "#4CAF50"],
    suggestedAmount: 400,
    category: "shopping",
  },
  {
    id: "utilities",
    title: "Utilities",
    description: "Electricity, water, internet",
    icon: "flash",
    gradient: ["#FF9FF3", "#E91E63"],
    suggestedAmount: 250,
    category: "utilities",
  },
  {
    id: "healthcare",
    title: "Health & Fitness",
    description: "Medical, gym, wellness",
    icon: "fitness",
    gradient: ["#FECA57", "#FF9800"],
    suggestedAmount: 150,
    category: "healthcare",
  },
];

export default function BudgetManagerModal({
  visible,
  onClose,
  selectedMode = "local",
  initialTab = "templates",
  openCreateOnMount = false,
}: BudgetManagerModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const { currentUser } = useProfileStore();
  const { budgets, deleteBudget } = usePersonalFinanceStore();

  const [selectedTab, setSelectedTab] =
    useState<"templates" | "active">(initialTab);
  const [wizardConfig, setWizardConfig] =
    useState<FinanceWizardConfig | null>(null);
  const [wizardVisible, setWizardVisible] = useState(false);

  const userId = currentUser?.id ?? "";
  const isHomeMode = selectedMode === "home";

  const userBudgets = useMemo(
    () =>
      budgets.filter(
        (budget) =>
          budget.userId === userId && budget.isHomeCountry === isHomeMode
      ),
    [budgets, userId, isHomeMode]
  );

  const openWizard = (config: FinanceWizardConfig) => {
    setWizardConfig(config);
    setWizardVisible(true);
  };

  const closeWizard = () => {
    setWizardVisible(false);
    setWizardConfig(null);
  };

  useEffect(() => {
    if (!visible) {
      setSelectedTab(initialTab);
      closeWizard();
      return;
    }
    setSelectedTab(initialTab);
    if (openCreateOnMount) {
      openWizard({ flow: "budget", mode: "create" });
    }
  }, [visible, initialTab, openCreateOnMount]);

  if (!visible) {
    return null;
  }

  const handleTemplateSelect = (template: (typeof BUDGET_TEMPLATES)[number]) =>
    openWizard({
      flow: "budget",
      mode: "create",
      template: {
        limit: template.suggestedAmount,
        category: template.category,
        period: "monthly",
        alertThreshold: 80,
      },
    });

  const handleEditBudget = (budget: Budget) =>
    openWizard({ flow: "budget", mode: "edit", entity: budget });

  const handleDeleteBudget = (budget: Budget) => {
    Alert.alert(
      "Delete Budget",
      "Are you sure you want to delete this budget?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteBudget(budget.id),
        },
      ]
    );
  };

  const currencySymbol = selectedMode === "local" ? "$" : "₹";
  const scrollPaddingBottom = Math.max(insets.bottom + 160, 220);

  const renderTemplateCard = (template: (typeof BUDGET_TEMPLATES)[number]) => (
    <BoldCard
      key={template.id}
      color={colors.surface}
      style={{
        marginBottom: 12,
        borderWidth: 1,
        borderColor: colors.surfaceVariant,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: template.gradient[0],
            alignItems: "center",
            justifyContent: "center",
            marginRight: 12,
          }}
        >
          <Ionicons name={template.icon} size={22} color="#FFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text
            style={{ fontSize: 15, fontWeight: "700", color: colors.textPrimary }}
          >
            {template.title}
          </Text>
          <Text style={{ fontSize: 12, color: colors.textSecondary }}>
            {template.description}
          </Text>
        </View>
        <BoldActionButton
          title="Use"
          size="small"
          variant="primary"
          onPress={() => handleTemplateSelect(template)}
        />
      </View>
    </BoldCard>
  );

  const renderBudgetCard = (budget: Budget) => {
    const usage =
      budget.limit > 0 ? Math.min((budget.spent / budget.limit) * 100, 999) : 0;
    const formattedLimit = `${currencySymbol}${budget.limit.toFixed(0)}`;
    const formattedSpent = `${currencySymbol}${budget.spent.toFixed(0)}`;

    return (
      <BoldCard
        key={budget.id}
        color={colors.surface}
        style={{ marginBottom: 12 }}
      >
        <View style={{ marginBottom: 16 }}>
          <Text
            style={{ fontSize: 16, fontWeight: "700", color: colors.textPrimary }}
          >
            {budget.category.charAt(0).toUpperCase() + budget.category.slice(1)}
          </Text>
          <Text style={{ fontSize: 12, color: colors.textSecondary }}>
            {formattedSpent} spent of {formattedLimit}
          </Text>
        </View>

        <View
          style={{
            height: 8,
            borderRadius: 4,
            backgroundColor: colors.surfaceVariant,
            marginBottom: 16,
          }}
        >
          <View
            style={{
              height: "100%",
              width: `${Math.min(usage, 100)}%`,
              borderRadius: 4,
              backgroundColor:
                usage >= 100
                  ? colors.error
                  : usage >= budget.alertThreshold
                  ? colors.warning
                  : colors.primary,
            }}
          />
        </View>

        <View
          style={{ flexDirection: "row", justifyContent: "space-between" }}
        >
          <Text style={{ fontSize: 12, color: colors.textSecondary }}>
            {usage.toFixed(1)}% used
          </Text>
          <Text style={{ fontSize: 12, color: colors.textSecondary }}>
            Alert at {budget.alertThreshold}%
          </Text>
        </View>

        <View
          style={{
            flexDirection: "row",
            marginTop: 16,
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <BoldActionButton
            title="Edit"
            icon="create"
            variant="warning"
            size="small"
            fullWidth
            onPress={() => handleEditBudget(budget)}
          />
          <BoldActionButton
            title="Delete"
            icon="trash"
            variant="error"
            size="small"
            fullWidth
            onPress={() => handleDeleteBudget(budget)}
          />
        </View>
      </BoldCard>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={Platform.OS === "ios" ? "pageSheet" : "fullScreen"}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: colors.background,
          }}
        >
          <TopBar
            variant="modal"
            title="Budget Manager"
            onBackPress={onClose}
            rightIcon="add"
            onRightPress={() => openWizard({ flow: "budget", mode: "create" })}
          />

          <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
            <View
              style={{
                flexDirection: "row",
                backgroundColor: colors.surfaceVariant,
                borderRadius: 12,
                padding: 4,
              }}
            >
              {(["templates", "active"] as const).map((tab) => (
                <Pressable
                  key={tab}
                  onPress={() => setSelectedTab(tab)}
                  style={{
                    flex: 1,
                    paddingVertical: 8,
                    borderRadius: 8,
                    alignItems: "center",
                    backgroundColor:
                      selectedTab === tab ? colors.primary : "transparent",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: selectedTab === tab ? "#FFF" : colors.textPrimary,
                      textTransform: "capitalize",
                    }}
                  >
                    {tab}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 24,
              paddingBottom: scrollPaddingBottom,
            }}
            showsVerticalScrollIndicator={false}
          >
            {selectedTab === "templates" ? (
              <View>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 16,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 18,
                      fontWeight: "600",
                      color: colors.textPrimary,
                    }}
                  >
                    Budget Templates
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {BUDGET_TEMPLATES.length} templates
                  </Text>
                </View>
                {BUDGET_TEMPLATES.map(renderTemplateCard)}
              </View>
            ) : (
              <View>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 16,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 18,
                      fontWeight: "600",
                      color: colors.textPrimary,
                    }}
                  >
                    Active Budgets
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {userBudgets.length} budgets
                  </Text>
                </View>

                {userBudgets.length > 0 ? (
                  userBudgets.map(renderBudgetCard)
                ) : (
                  <BoldCard color={colors.surface}>
                    <View style={{ alignItems: "center", padding: 32 }}>
                      <Ionicons
                        name="pie-chart-outline"
                        size={48}
                        color={colors.textSecondary}
                      />
                      <Text
                        style={{
                          fontSize: 16,
                          fontWeight: "600",
                          color: colors.textPrimary,
                          marginTop: 16,
                          textAlign: "center",
                        }}
                      >
                        No Active Budgets
                      </Text>
                      <Text
                        style={{
                          fontSize: 14,
                          color: colors.textSecondary,
                          textAlign: "center",
                          marginTop: 8,
                        }}
                      >
                        Create your first budget or explore templates to get
                        started.
                      </Text>
                      <BoldActionButton
                        title="Create Budget"
                        icon="add-circle"
                        variant="primary"
                        size="medium"
                        style={{ marginTop: 16 }}
                        onPress={() =>
                          openWizard({ flow: "budget", mode: "create" })
                        }
                      />
                    </View>
                  </BoldCard>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>

      {wizardConfig && (
        <FinanceWizardModal
          visible={wizardVisible}
          onClose={closeWizard}
          selectedMode={selectedMode}
          config={wizardConfig}
        />
      )}
    </Modal>
  );
}

