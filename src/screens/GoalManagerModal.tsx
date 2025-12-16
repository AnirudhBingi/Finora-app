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
import type { FinancialGoal } from "../types";
import FinanceWizardModal, {
  type FinanceWizardConfig,
} from "./FinanceWizardModal";

interface GoalManagerModalProps {
  visible: boolean;
  onClose: () => void;
  selectedMode?: "local" | "home";
  initialTab?: "templates" | "active" | "completed";
  openCreateOnMount?: boolean;
}

const GOAL_TEMPLATES: Array<{
  id: string;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  suggestedAmount: number;
  months: number;
  priority: FinancialGoal["priority"];
  category: string;
}> = [
  {
    id: "emergency",
    title: "Emergency Fund",
    description: "Build a safety net for unexpected expenses",
    icon: "shield",
    suggestedAmount: 5000,
    months: 12,
    priority: "high",
    category: "savings",
  },
  {
    id: "vacation",
    title: "Vacation Fund",
    description: "Save for your dream vacation",
    icon: "airplane",
    suggestedAmount: 2000,
    months: 8,
    priority: "medium",
    category: "travel",
  },
  {
    id: "car",
    title: "Car Purchase",
    description: "Save for a new or used car",
    icon: "car",
    suggestedAmount: 15000,
    months: 24,
    priority: "high",
    category: "transport",
  },
  {
    id: "education",
    title: "Education Fund",
    description: "Invest in education or certification",
    icon: "school",
    suggestedAmount: 10000,
    months: 18,
    priority: "medium",
    category: "education",
  },
  {
    id: "home",
    title: "Home Down Payment",
    description: "Plan for a future home purchase",
    icon: "home",
    suggestedAmount: 50000,
    months: 36,
    priority: "high",
    category: "housing",
  },
];

export default function GoalManagerModal({
  visible,
  onClose,
  selectedMode = "local",
  initialTab = "templates",
  openCreateOnMount = false,
}: GoalManagerModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const { currentUser } = useProfileStore();
  const { financialGoals, deleteGoal } = usePersonalFinanceStore();

  const [selectedTab, setSelectedTab] = useState<
    "templates" | "active" | "completed"
  >(initialTab);
  const [wizardConfig, setWizardConfig] =
    useState<FinanceWizardConfig | null>(null);
  const [wizardVisible, setWizardVisible] = useState(false);

  const userId = currentUser?.id ?? "";
  const isHomeMode = selectedMode === "home";

  const goalsByStatus = useMemo(() => {
    const userGoals = financialGoals.filter(
      (goal) => goal.userId === userId && goal.isHomeCountry === isHomeMode
    );
    return {
      active: userGoals.filter((goal) => goal.isActive !== false),
      completed: userGoals.filter((goal) => goal.isActive === false),
    };
  }, [financialGoals, userId, isHomeMode]);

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
      openWizard({ flow: "goal", mode: "create" });
    }
  }, [visible, initialTab, openCreateOnMount]);

  if (!visible) {
    return null;
  }

  const handleTemplateSelect = (template: (typeof GOAL_TEMPLATES)[number]) =>
    openWizard({
      flow: "goal",
      mode: "create",
      template: {
        title: template.title,
        description: template.description,
        targetAmount: template.suggestedAmount,
        months: template.months,
        priority: template.priority,
        category: template.category,
      },
    });

  const handleEditGoal = (goal: FinancialGoal) =>
    openWizard({ flow: "goal", mode: "edit", entity: goal });

  const handleDeleteGoal = (goal: FinancialGoal) => {
    Alert.alert(
      "Delete Goal",
      `Delete goal "${goal.title}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteGoal(goal.id),
        },
      ]
    );
  };

  const currencySymbol = selectedMode === "local" ? "$" : "₹";
  const scrollPaddingBottom = Math.max(insets.bottom + 160, 220);

  const renderTemplateCard = (template: (typeof GOAL_TEMPLATES)[number]) => (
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
            backgroundColor: colors.primary,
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

  const renderGoalCard = (goal: FinancialGoal) => {
    const progress = Math.min(goal.progress ?? 0, 100);
    const monthlySuggestion =
      goal.targetAmount > 0 && goal.progress !== undefined
        ? (goal.targetAmount - goal.currentAmount) /
          Math.max(
            1,
            Math.ceil(
              (goal.targetDate.getTime() - Date.now()) /
                (30 * 24 * 60 * 60 * 1000)
            )
          )
        : 0;

    return (
      <BoldCard
        key={goal.id}
        color={colors.surface}
        style={{ marginBottom: 12 }}
      >
        <View style={{ marginBottom: 16 }}>
          <Text
            style={{ fontSize: 16, fontWeight: "700", color: colors.textPrimary }}
          >
            {goal.title}
          </Text>
          <Text style={{ fontSize: 12, color: colors.textSecondary }}>
            Target {currencySymbol}
            {goal.targetAmount.toFixed(0)} • Current {currencySymbol}
            {goal.currentAmount.toFixed(0)}
          </Text>
        </View>

        <View
          style={{
            height: 8,
            borderRadius: 4,
            backgroundColor: colors.surfaceVariant,
            marginBottom: 12,
          }}
        >
          <View
            style={{
              height: "100%",
              width: `${progress}%`,
              borderRadius: 4,
              backgroundColor: colors.primary,
            }}
          />
        </View>
        <View
          style={{ flexDirection: "row", justifyContent: "space-between" }}
        >
          <Text style={{ fontSize: 12, color: colors.textSecondary }}>
            {progress.toFixed(0)}% complete
          </Text>
          <Text style={{ fontSize: 12, color: colors.textSecondary }}>
            Save {currencySymbol}
            {Math.max(0, monthlySuggestion).toFixed(0)}/month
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
            onPress={() => handleEditGoal(goal)}
          />
          <BoldActionButton
            title="Delete"
            icon="trash"
            variant="error"
            size="small"
            fullWidth
            onPress={() => handleDeleteGoal(goal)}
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
            title="Goal Manager"
            onBackPress={onClose}
            rightIcon="add"
            onRightPress={() => openWizard({ flow: "goal", mode: "create" })}
          />

          <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingVertical: 4 }}
            >
              <View
                style={{
                  flexDirection: "row",
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 12,
                  padding: 4,
                }}
              >
                {(["templates", "active", "completed"] as const).map((tab) => (
                  <Pressable
                    key={tab}
                    onPress={() => setSelectedTab(tab)}
                    style={{
                      paddingVertical: 8,
                      paddingHorizontal: 16,
                      borderRadius: 8,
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
            </ScrollView>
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
            {selectedTab === "templates" && (
              <View>
                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: "600",
                    color: colors.textPrimary,
                    marginBottom: 16,
                  }}
                >
                  Goal Templates
                </Text>
                {GOAL_TEMPLATES.map(renderTemplateCard)}
              </View>
            )}

            {selectedTab === "active" && (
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
                    Active Goals
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {goalsByStatus.active.length} goals
                  </Text>
                </View>

                {goalsByStatus.active.length > 0 ? (
                  goalsByStatus.active.map(renderGoalCard)
                ) : (
                  <BoldCard color={colors.surface}>
                    <View style={{ alignItems: "center", padding: 32 }}>
                      <Ionicons
                        name="flag-outline"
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
                        No Active Goals
                      </Text>
                      <Text
                        style={{
                          fontSize: 14,
                          color: colors.textSecondary,
                          textAlign: "center",
                          marginTop: 8,
                        }}
                      >
                        Create a savings goal to stay motivated and track
                        progress.
                      </Text>
                      <BoldActionButton
                        title="Create Goal"
                        icon="add-circle"
                        variant="primary"
                        size="medium"
                        style={{ marginTop: 16 }}
                        onPress={() =>
                          openWizard({ flow: "goal", mode: "create" })
                        }
                      />
                    </View>
                  </BoldCard>
                )}
              </View>
            )}

            {selectedTab === "completed" && (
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
                    Completed Goals
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {goalsByStatus.completed.length} goals
                  </Text>
                </View>

                {goalsByStatus.completed.length > 0 ? (
                  goalsByStatus.completed.map(renderGoalCard)
                ) : (
                  <BoldCard color={colors.surface}>
                    <View style={{ alignItems: "center", padding: 32 }}>
                      <Ionicons
                        name="trophy-outline"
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
                        No Completed Goals
                      </Text>
                      <Text
                        style={{
                          fontSize: 14,
                          color: colors.textSecondary,
                          textAlign: "center",
                          marginTop: 8,
                        }}
                      >
                        Achieve your first goal and it will appear here.
                      </Text>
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

