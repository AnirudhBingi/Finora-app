import React, { useState, useEffect } from "react";
import { View, Text, Pressable, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types";
import { useAIService } from "../hooks/useAIService";
import { usePersonalFinanceStore } from "../state/stores/usePersonalFinanceStore";
import { useSharedExpenseStore } from "../state/stores/useSharedExpenseStore";
import { useProfileStore } from "../state/stores/useProfileStore";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "../context/ThemeContext";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface CoachingInsight {
  id: string;
  type: "warning" | "tip" | "achievement" | "opportunity";
  title: string;
  message: string;
  action?: {
    label: string;
    type: "navigate" | "modal" | "function";
    destination?: keyof RootStackParamList | string;
    execute?: () => void;
  };
  priority: number;
  bookReference?: string;
}

interface FinancialCoachingCardProps {
  trigger?: "expense_added" | "budget_exceeded" | "weekly_review" | "manual";
  position?: "top" | "bottom" | "inline";
  showBookReference?: boolean;
  maxInsights?: number;
}

export default function FinancialCoachingCard({
  trigger = "manual",
  position = "inline",
  showBookReference = true,
  maxInsights = 1,
}: FinancialCoachingCardProps) {
  const navigation = useNavigation<NavigationProp>();
  const { colors: themeColors } = useTheme();
  const { currentUser } = useProfileStore();
  const personalExpenses = usePersonalFinanceStore((state) => state.personalExpenses);
  const budgets = usePersonalFinanceStore((state) => state.budgets);
  const financialGoals = usePersonalFinanceStore((state) => state.financialGoals);
  const getUserBalance = useSharedExpenseStore((state) => state.getUserBalance);
  const aiService = useAIService();

  const [insights, setInsights] = useState<CoachingInsight[]>([]);
  const [isVisible, setIsVisible] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    generateInsights();
  }, [personalExpenses, budgets, financialGoals, aiService]);

  const generateInsights = async () => {
    if (!aiService) {
      return;
    }
    try {
      const userBalance = getUserBalance(currentUser?.id || "");
      const balanceSummary = userBalance
        ? {
            net:
              Object.values(userBalance.owedBy ?? {}).reduce((sum, amount) => sum + Number(amount), 0) -
              Object.values(userBalance.owes ?? {}).reduce((sum, amount) => sum + Number(amount), 0),
          }
        : undefined;
      const coachingInsights = await aiService.generateCoachingInsights(
        personalExpenses.filter((e) => e.userId === currentUser?.id),
        budgets.filter((b) => b.userId === currentUser?.id),
        financialGoals.filter((g) => g.userId === currentUser?.id),
        balanceSummary,
        currentUser ?? undefined,
      );

      if (coachingInsights.length > 0) {
        setInsights(coachingInsights.slice(0, maxInsights));
        setIsVisible(true);
      }
    } catch (error) {
      console.error("Error generating insights:", error);
    }
  };

  const getInsightIcon = (type: string) => {
    switch (type) {
      case "warning":
        return "warning";
      case "tip":
        return "bulb";
      case "achievement":
        return "trophy";
      case "opportunity":
        return "trending-up";
      default:
        return "information-circle";
    }
  };

  const getInsightColor = (type: string) => {
    switch (type) {
      case "warning":
        return ["#EF4444", "#DC2626"];
      case "tip":
        return ["#3B82F6", "#2563EB"];
      case "achievement":
        return ["#10B981", "#059669"];
      case "opportunity":
        return ["#F59E0B", "#D97706"];
      default:
        return ["#6B7280", "#4B5563"];
    }
  };

  const handleAction = (insight: CoachingInsight) => {
    if (insight.action) {
      if (insight.action.type === "navigate" && insight.action.destination) {
        navigation.navigate(insight.action.destination as never);
      } else if (insight.action.execute) {
        insight.action.execute();
      }
    }
    setIsVisible(false);
  };

  const dismissInsight = () => {
    setIsVisible(false);
  };

  if (!isVisible || insights.length === 0) {
    return null;
  }

  const insight = insights[0]; // Show the highest priority insight
  const gradientColors = getInsightColor(insight.type);

  return (
    <Animated.View
      entering={FadeInUp.delay(300)}
      exiting={FadeOutUp}
      style={{
        marginHorizontal: 16,
        marginVertical: 8,
        borderRadius: 16,
        overflow: "hidden",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
      }}
    >
      <LinearGradient
        colors={[`${gradientColors[0]}15`, `${gradientColors[1]}10`] as [string, string]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View
          style={{
            padding: 16,
            borderWidth: 1,
            borderColor: `${gradientColors[0]}30`,
            borderRadius: 16,
            backgroundColor: "rgba(255,255,255,0.9)",
          }}
        >
          {/* Header */}
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: gradientColors[0],
                alignItems: "center",
                justifyContent: "center",
                marginRight: 12,
              }}
            >
              <Ionicons name={getInsightIcon(insight.type) as any} size={16} color="white" />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: "600", color: themeColors.textPrimary }}>{insight.title}</Text>
              {showBookReference && insight.bookReference && (
                <Text style={{ fontSize: 12, color: themeColors.textSecondary, marginTop: 2 }}>📚 {insight.bookReference}</Text>
              )}
            </View>

            <Pressable onPress={dismissInsight} style={{ padding: 4 }}>
              <Ionicons name="close" size={20} color={themeColors.textSecondary} />
            </Pressable>
          </View>

          {/* Message */}
          <Text
            style={{
              fontSize: 14,
              color: themeColors.textSecondary,
              lineHeight: 20,
              marginBottom: insight.action ? 12 : 0,
            }}
          >
            {insight.message}
          </Text>

          {/* Action Button */}
          {insight.action && (
            <Pressable
              onPress={() => handleAction(insight)}
              style={{
                backgroundColor: gradientColors[0],
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderRadius: 8,
                alignSelf: "flex-start",
              }}
            >
              <Text style={{ color: "white", fontSize: 14, fontWeight: "600" }}>{insight.action.label}</Text>
            </Pressable>
          )}

          {/* Multiple insights indicator */}
          {insights.length > 1 && (
            <Pressable
              onPress={() => setIsExpanded(!isExpanded)}
              style={{
                marginTop: 8,
                paddingTop: 8,
                borderTopWidth: 1,
                borderTopColor: themeColors.border,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ color: themeColors.textSecondary, fontSize: 12, marginRight: 4 }}>
                +{insights.length - 1} more insight{insights.length > 2 ? "s" : ""}
              </Text>
              <Ionicons name={isExpanded ? "chevron-up" : "chevron-down"} size={16} color={themeColors.textSecondary} />
            </Pressable>
          )}
        </View>
      </LinearGradient>
    </Animated.View>
  );
}
