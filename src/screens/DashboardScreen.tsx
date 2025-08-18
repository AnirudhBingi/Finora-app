import React, { useState, useEffect, useRef } from "react";
import { View, Text, ScrollView, Pressable, Dimensions, Alert, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";
import { useUserStore } from "../state/useUserStore";
import { useExpenseStore } from "../state/useExpenseStore";
import { useChoreStore } from "../state/useChoreStore";
import { useRideLoggerStore } from "../state/useRideLoggerStore";
import { mockUsers, mockGroups, mockExpenses, mockChores, mockPersonalExpenses } from "../utils/mockData";
import { cn } from "../utils/cn";
import Animated, { FadeInUp, FadeInDown, BounceIn } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import CurrencyService from "../services/CurrencyService";
import QuickRideModal from "../components/QuickRideModal";
import { HomeLayout } from "../components/ScreenLayout";
import AddChoreModal from "./AddChoreModal";
import { HomeTopBar } from "../components/TopBar";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Dynamic theme colors based on dark/light mode
const getThemeColors = (isDark: boolean) => ({
  // Backgrounds
  background: isDark ? "#111827" : "#FFFFFF",
  surface: isDark ? "#1F2937" : "#F8FAFC",
  card: isDark ? "#1F2937" : "#FFFFFF",

  // Primary colors - Modern and vibrant
  primary: "#6366F1", // Indigo
  primaryLight: "#818CF8",
  primaryDark: "#4338CA",

  // Secondary colors
  secondary: "#06B6D4", // Cyan
  secondaryLight: "#22D3EE",
  secondaryDark: "#0891B2",

  // Accent colors
  accent: "#F59E0B", // Amber
  accentLight: "#FBBF24",
  accentDark: "#D97706",

  // Status colors
  success: "#10B981", // Emerald
  successLight: "#34D399",
  error: "#EF4444", // Red
  errorLight: "#F87171",
  warning: "#F59E0B",

  // Text colors
  text: isDark ? "#F9FAFB" : "#111827",
  textSecondary: isDark ? "#D1D5DB" : "#6B7280",
  textLight: isDark ? "#9CA3AF" : "#9CA3AF",

  // Border and divider
  border: isDark ? "#374151" : "#E5E7EB",
  divider: isDark ? "#374151" : "#F3F4F6",
});

const { width } = Dimensions.get("window");

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { currentUser, settings, friends, loading: userLoading } = useUserStore();
  const {
    expenses,
    groups,
    personalExpenses,
    budgets,
    financialGoals,
    getUserBalance,
    getTotalOwed,
    getTotalOwing,
    getDetailedUserBalance,
    recalculateAllBalances,
  } = useExpenseStore();
  const { chores, getUserPoints, loading: choreLoading } = useChoreStore();

  // Force loading states to false if they're stuck for too long
  const [forceLoadingReset, setForceLoadingReset] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (userLoading || choreLoading) {
        setForceLoadingReset(true);
        // Force reset loading states
        useUserStore.setState({ loading: false });
        useChoreStore.setState({ loading: false });
      }
    }, 3000); // 3 second timeout

    return () => clearTimeout(timer);
  }, [userLoading, choreLoading]);
  const { favoriteRiders, logFixedRateRide, getMostUsedRiders } = useRideLoggerStore();

  const isDark = settings.theme === "dark";
  const userId = currentUser?.id || "";
  const THEME_COLORS = getThemeColors(isDark);

  // Quick Ride Modal State
  const [showQuickRideModal, setShowQuickRideModal] = useState(false);
  const [selectedRider, setSelectedRider] = useState<{ id: string; name: string } | null>(null);

  // Add Chore Modal State
  const [showAddChoreModal, setShowAddChoreModal] = useState(false);

  // Get favorite riders from RideLogger store

  // Initialize mock data and recalculate balances
  useEffect(() => {
    if (!currentUser && __DEV__) {
      try {
        useUserStore.getState().setCurrentUser(mockUsers[0]);
        mockUsers.slice(1).forEach((user) => {
          useUserStore.getState().addFriend(user);
        });
        mockGroups.forEach((group) => {
          useExpenseStore.getState().addGroup(group);
        });
        mockExpenses.forEach((expense) => {
          useExpenseStore.getState().addExpense(expense);
        });
        mockChores.forEach((chore) => {
          useChoreStore.getState().addChore(chore);
        });
        mockPersonalExpenses.forEach((expense) => {
          useExpenseStore.getState().addPersonalExpense(expense);
        });
        // Recalculate all balances after loading mock data
        recalculateAllBalances();
      } catch (error) {
        console.error("Error initializing mock data:", error);
      }
    }
  }, [currentUser]);

  // Ensure the component re-renders and recalculates balances on data changes
  useEffect(() => {
    recalculateAllBalances();
  }, [expenses, groups, friends, recalculateAllBalances]);

  // Get unified balance from the expense store
  const userBalance = getUserBalance(userId);
  const totalOwed = userBalance ? Object.values(userBalance.owedBy).reduce((sum, amount) => sum + amount, 0) : 0;
  const totalOwing = userBalance ? Object.values(userBalance.owes).reduce((sum, amount) => sum + amount, 0) : 0;
  const splitNetBalance = totalOwed - totalOwing;

  // Calculate financial data with combined currency conversion
  const [combinedBalance, setCombinedBalance] = useState<{
    totalIncome: number;
    totalExpenses: number;
    netBalance: number;
    currency: string;
  }>({ totalIncome: 0, totalExpenses: 0, netBalance: 0, currency: "USD" });

  // Calculate combined balance across both local and home currencies
  useEffect(() => {
    const calculateCombinedBalance = async () => {
      try {
        const currencyService = CurrencyService.getInstance();

        // Get all personal expenses for the user
        const userPersonalExpenses = personalExpenses.filter((e) => e.userId === userId);
        const localExpenses = userPersonalExpenses.filter((e) => !e.isHomeCountry);
        const homeExpenses = userPersonalExpenses.filter((e) => e.isHomeCountry);

        // Calculate local totals
        const localIncome = localExpenses.filter((e) => e.type === "income");
        const localExpenseItems = localExpenses.filter((e) => e.type === "expense");
        const localTotalIncome = localIncome.reduce((sum, item) => sum + item.amount, 0);
        const localTotalExpenses = localExpenseItems.reduce((sum, item) => sum + item.amount, 0);

        // Calculate home totals (convert each using locked rate if present)
        let homeIncomeInUSD = 0;
        let homeExpensesInUSD = 0;
        for (const entry of homeExpenses) {
          const rate = entry.lockedExchangeRate || (await currencyService.getExchangeRate(entry.currency, "USD"));
          if (entry.type === "income") {
            homeIncomeInUSD += entry.amount * rate;
          } else if (entry.type === "expense") {
            homeExpensesInUSD += entry.amount * rate;
          }
        }

        // Calculate combined totals in USD
        const combinedTotalIncome = localTotalIncome + homeIncomeInUSD;
        const combinedTotalExpenses = localTotalExpenses + homeExpensesInUSD;
        const combinedNetBalance = combinedTotalIncome - combinedTotalExpenses;

        setCombinedBalance({
          totalIncome: combinedTotalIncome,
          totalExpenses: combinedTotalExpenses,
          netBalance: combinedNetBalance,
          currency: "USD",
        });
      } catch (error) {
        console.error("Error calculating combined balance:", error);
        // Fallback to simple calculation
        const userPersonalExpenses = personalExpenses.filter((e) => e.userId === userId);
        const totalIncome = userPersonalExpenses
          .filter((e) => e.type === "income")
          .reduce((sum, e) => sum + e.amount, 0);
        const totalExpenses = userPersonalExpenses
          .filter((e) => e.type === "expense")
          .reduce((sum, e) => sum + e.amount, 0);
        const netBalance = totalIncome - totalExpenses;

        setCombinedBalance({
          totalIncome,
          totalExpenses,
          netBalance,
          currency: "USD",
        });
      }
    };

    if (userId) {
      calculateCombinedBalance();
    }
  }, [personalExpenses, userId]);

  // Use the state-managed balance calculations
  const { totalIncome, totalExpenses, netBalance } = combinedBalance;

  const userBudgets = budgets.filter((b) => b.userId === userId && b.isActive);
  const userGoals = financialGoals.filter((g) => g.userId === userId && !g.isCompleted);
  const activeGoal = userGoals.sort((a, b) => (b.priority === "high" ? 1 : -1))[0];

  const chorePoints = getUserPoints(userId);
  const pendingChores = chores.filter((c) => c.assignedTo === userId && c.status === "pending").length;

  // Enhanced Quick Actions - More comprehensive and properly aligned
  const quickActions: Array<{
    id: string;
    title: string;
    icon: keyof typeof Ionicons.glyphMap;
    colors: [string, string];
    onPress: () => void;
    isPinned?: boolean;
    category: "financial" | "social" | "utilities" | "ai";
  }> = [
    {
      id: "split-bill",
      title: "Split Bill",
      icon: "people",
      colors: [THEME_COLORS.primary, THEME_COLORS.primaryLight],
      onPress: () => navigation.navigate("SplitBill", { editExpense: undefined }),
      isPinned: true,
      category: "social",
    },
    {
      id: "add-chore",
      title: "Add Chores",
      icon: "checkmark-circle",
      colors: [THEME_COLORS.secondary, THEME_COLORS.secondaryLight],
      onPress: () => setShowAddChoreModal(true),
      isPinned: true,
      category: "utilities",
    },
    {
      id: "add-expense",
      title: "Add Expense",
      icon: "remove-circle",
      colors: [THEME_COLORS.error, THEME_COLORS.errorLight],
      onPress: () => navigation.navigate("PersonalFinance", { initialType: "expense", selectedMode: "local" }),
      isPinned: true,
      category: "financial",
    },
    {
      id: "add-income",
      title: "Add Income",
      icon: "add-circle",
      colors: [THEME_COLORS.success, THEME_COLORS.successLight],
      onPress: () => navigation.navigate("PersonalFinance", { initialType: "income", selectedMode: "local" }),
      isPinned: true,
      category: "financial",
    },
    {
      id: "scan-receipt",
      title: "Scan Receipt",
      icon: "camera",
      colors: [THEME_COLORS.accent, THEME_COLORS.accentLight],
      onPress: () => navigation.navigate("ReceiptScan"),
      isPinned: false,
      category: "financial",
    },
    {
      id: "ai-assistant",
      title: "AI Assistant",
      icon: "sparkles",
      colors: ["#8B5CF6", "#A855F7"],
      onPress: () => navigation.navigate("AIChat"),
      isPinned: false,
      category: "ai",
    },
    {
      id: "check-balance",
      title: "Check Balance",
      icon: "wallet",
      colors: ["#84CC16", "#A3E635"],
      onPress: () => navigation.navigate("PersonalFinance" as any),
      isPinned: false,
      category: "financial",
    },
    {
      id: "log-ride",
      title: "Log Ride",
      icon: "car",
      colors: ["#06B6D4", "#22D3EE"],
      onPress: () => setShowQuickRideModal(true),
      isPinned: false,
      category: "utilities",
    },
  ];

  // Additional Quick Actions (Secondary)
  const secondaryQuickActions: Array<{
    id: string;
    title: string;
    icon: keyof typeof Ionicons.glyphMap;
    colors: [string, string];
    onPress: () => void;
  }> = [
    {
      id: "user-guide",
      title: "User Guide",
      icon: "book",
      colors: ["#F59E0B", "#FBBF24"],
      onPress: () => navigation.navigate("UserGuide" as any),
    },
    {
      id: "community",
      title: "Community",
      icon: "people-circle",
      colors: ["#10B981", "#34D399"],
      onPress: () => navigation.navigate("CommunityFeed" as any),
    },
  ];

  const handleQuickRide = (riderId: string) => {
    const rider = favoriteRiders.find((r) => r.id === riderId);
    if (rider) {
      setSelectedRider({ id: riderId, name: rider.name });
      setShowQuickRideModal(true);
    }
  };

  // Add timeout to prevent infinite loading
  const [loadingTimeout, setLoadingTimeout] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (userLoading || choreLoading) {
        setLoadingTimeout(true);
      }
    }, 5000); // 5 second timeout

    return () => clearTimeout(timer);
  }, [userLoading, choreLoading]);

  // Debug loading states
  useEffect(() => {
    console.log("Dashboard loading states:", { userLoading, choreLoading, forceLoadingReset, loadingTimeout });
  }, [userLoading, choreLoading, forceLoadingReset, loadingTimeout]);

  // Determine if we should show loading screen
  const shouldShowLoading = (userLoading || choreLoading) && !loadingTimeout && !forceLoadingReset;

  // If loading is stuck, show dashboard anyway
  if (loadingTimeout) {
    console.warn("Dashboard loading timeout - showing dashboard anyway");
  }

  return (
    <View style={{ flex: 1, backgroundColor: THEME_COLORS.background }}>
      {shouldShowLoading ? (
        <View className="flex-1 justify-center items-center" style={{ backgroundColor: THEME_COLORS.background }}>
          <ActivityIndicator size="large" color={THEME_COLORS.primary} />
          <Text style={{ color: THEME_COLORS.textSecondary, marginTop: 16 }}>Loading your dashboard...</Text>
        </View>
      ) : (
        <>
          {/* Standardized Header */}
          <HomeTopBar
            title={`Welcome, ${currentUser?.name?.split(" ")[0] || "User"}`}
            subtitle="Manage your expenses effortlessly"
          />

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
            showsVerticalScrollIndicator={false}
          >
            {/* Enhanced Balance Cards - Clean, Consistent, Centered */}
            <Animated.View entering={FadeInUp.delay(100)} className="px-6 mb-8">
              <View className="space-y-4">
                {/* Personal Balance Card */}
                <Pressable
                  onPress={() =>
                    navigation.navigate("PersonalFinance", { initialType: "expense", selectedMode: "local" })
                  }
                  className="rounded-3xl overflow-hidden"
                  style={{
                    backgroundColor: THEME_COLORS.primary,
                    shadowColor: THEME_COLORS.primaryDark,
                    shadowOffset: { width: 0, height: 8 },
                    shadowOpacity: 0.12,
                    shadowRadius: 24,
                    elevation: 8,
                    paddingVertical: 28,
                    paddingHorizontal: 24,
                    alignItems: "center",
                    justifyContent: "center",
                    minHeight: 120,
                  }}
                >
                  <Text className="text-white font-semibold text-lg mb-2">Personal Balance</Text>
                  <Text className="text-4xl font-extrabold text-white mb-1">
                    ${Math.abs(combinedBalance.netBalance).toFixed(2)}
                  </Text>
                  <Text className="text-white opacity-90 text-base mb-1">
                    {combinedBalance.netBalance >= 0 ? "Positive balance" : "Negative balance"}
                  </Text>
                  <Ionicons name="chevron-forward" size={22} color="white" style={{ marginTop: 2 }} />
                </Pressable>

                {/* Split Balances Row - Consistent Card Style */}
                <View className="flex-row justify-between space-x-4">
                  <Pressable
                    onPress={() => navigation.navigate("Split")}
                    className="flex-1 rounded-3xl overflow-hidden"
                    style={{
                      backgroundColor: THEME_COLORS.success,
                      shadowColor: THEME_COLORS.success,
                      shadowOffset: { width: 0, height: 8 },
                      shadowOpacity: 0.1,
                      shadowRadius: 20,
                      elevation: 7,
                      paddingVertical: 24,
                      paddingHorizontal: 18,
                      alignItems: "center",
                      justifyContent: "center",
                      minHeight: 100,
                    }}
                  >
                    <Text className="text-white font-semibold text-base mb-2">You Are Owed</Text>
                    <Text className="text-2xl font-bold text-white mb-1">${totalOwed.toFixed(2)}</Text>
                    <Ionicons name="chevron-forward" size={18} color="white" />
                  </Pressable>
                  <Pressable
                    onPress={() => navigation.navigate("Split")}
                    className="flex-1 rounded-3xl overflow-hidden"
                    style={{
                      backgroundColor: THEME_COLORS.error,
                      shadowColor: THEME_COLORS.error,
                      shadowOffset: { width: 0, height: 8 },
                      shadowOpacity: 0.1,
                      shadowRadius: 20,
                      elevation: 7,
                      paddingVertical: 24,
                      paddingHorizontal: 18,
                      alignItems: "center",
                      justifyContent: "center",
                      minHeight: 100,
                    }}
                  >
                    <Text className="text-white font-semibold text-base mb-2">You Owe</Text>
                    <Text className="text-2xl font-bold text-white mb-1">${totalOwing.toFixed(2)}</Text>
                    <Ionicons name="chevron-forward" size={18} color="white" />
                  </Pressable>
                </View>
              </View>
            </Animated.View>

            {/* Quick Actions - Fixed Layout with Proper Icon Alignment */}
            <Animated.View entering={FadeInUp.delay(150)} className="px-6 mb-8">
              <Text className="text-lg font-bold mb-4" style={{ color: THEME_COLORS.text }}>
                ⚡ Quick Actions
              </Text>
              <View className="flex-row flex-wrap justify-between gap-y-4">
                {quickActions.map((action, index) => (
                  <Animated.View key={action.id} entering={BounceIn.delay(100 * index)} style={{ width: "48%" }}>
                    <Pressable
                      onPress={action.onPress}
                      className="rounded-full overflow-hidden"
                      style={{
                        minHeight: 60,
                        backgroundColor: "transparent",
                        alignItems: "center",
                        justifyContent: "center",
                        shadowColor: action.colors[0],
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.1,
                        shadowRadius: 8,
                        elevation: 4,
                      }}
                    >
                      <LinearGradient
                        colors={action.colors as [string, string]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        className="w-full h-full px-0 py-0 justify-center items-center"
                        style={{
                          borderRadius: 9999,
                          minHeight: 60,
                          paddingVertical: 12,
                          paddingHorizontal: 0,
                          width: "100%",
                        }}
                      >
                        <View className="flex-row items-center justify-center w-full px-4">
                          <View
                            className="w-8 h-8 rounded-full items-center justify-center mr-3"
                            style={{ backgroundColor: "rgba(255,255,255,0.25)" }}
                          >
                            <Ionicons name={action.icon} size={18} color="white" />
                          </View>
                          <Text className="text-white font-bold text-sm text-center" style={{ flex: 1 }}>
                            {action.title}
                          </Text>
                        </View>
                      </LinearGradient>
                    </Pressable>
                  </Animated.View>
                ))}
              </View>
            </Animated.View>

            {/* Simplified Ride Log - Users with + icons */}
            <Animated.View entering={FadeInUp.delay(200)} className="px-6 mb-6">
              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-lg font-bold" style={{ color: THEME_COLORS.text }}>
                  🚗 Quick Ride Log
                </Text>
                <Pressable onPress={() => navigation.navigate("RideLog")} className="flex-row items-center">
                  <Text className="text-sm font-medium mr-1" style={{ color: THEME_COLORS.primary }}>
                    View All
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={THEME_COLORS.primary} />
                </Pressable>
              </View>

              <View
                className="rounded-2xl p-4"
                style={{
                  backgroundColor: THEME_COLORS.card,
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.05,
                  shadowRadius: 8,
                  elevation: 3,
                  borderWidth: 1,
                  borderColor: THEME_COLORS.border,
                }}
              >
                <Text className="text-sm font-medium mb-4" style={{ color: THEME_COLORS.textSecondary }}>
                  Favorite Riders
                </Text>

                <View className="space-y-3">
                  {favoriteRiders.slice(0, 3).map((rider, index) => (
                    <Pressable
                      key={rider.id}
                      onPress={() => handleQuickRide(rider.id)}
                      className="flex-row items-center justify-between p-3 rounded-xl"
                      style={{ backgroundColor: THEME_COLORS.surface }}
                    >
                      <View className="flex-row items-center flex-1">
                        <View
                          className="w-10 h-10 rounded-full items-center justify-center mr-3"
                          style={{ backgroundColor: THEME_COLORS.primary + "20" }}
                        >
                          <Text className="text-lg">{rider.avatar}</Text>
                        </View>
                        <View className="flex-1">
                          <Text className="font-semibold" style={{ color: THEME_COLORS.text }}>
                            {rider.name}
                          </Text>
                          <Text className="text-xs" style={{ color: THEME_COLORS.textLight }}>
                            {rider.totalRides} rides
                          </Text>
                        </View>
                      </View>
                      <Pressable
                        onPress={() => handleQuickRide(rider.id)}
                        className="w-8 h-8 rounded-full items-center justify-center"
                        style={{ backgroundColor: THEME_COLORS.primary }}
                      >
                        <Ionicons name="add" size={16} color="white" />
                      </Pressable>
                    </Pressable>
                  ))}
                </View>

                <Pressable
                  onPress={() => navigation.navigate("RideLogger")}
                  className="mt-4 rounded-xl p-3"
                  style={{ backgroundColor: THEME_COLORS.primary }}
                >
                  <View className="flex-row items-center justify-center">
                    <Ionicons name="car-sport" size={20} color="white" style={{ marginRight: 8 }} />
                    <Text className="text-white font-semibold">Rideshare Center</Text>
                  </View>
                </Pressable>
              </View>
            </Animated.View>

            {/* Stats Row */}
            <Animated.View entering={FadeInUp.delay(250)} className="px-6 mb-4">
              <View className="flex-row justify-between">
                <View
                  className="flex-1 mr-2 p-4 rounded-xl items-center"
                  style={{
                    backgroundColor: THEME_COLORS.card,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.05,
                    shadowRadius: 4,
                    elevation: 2,
                    borderWidth: 1,
                    borderColor: THEME_COLORS.border,
                  }}
                >
                  <View
                    className="w-10 h-10 rounded-lg items-center justify-center mb-2"
                    style={{ backgroundColor: THEME_COLORS.accent + "15" }}
                  >
                    <Ionicons name="trophy" size={20} color={THEME_COLORS.accent} />
                  </View>
                  <Text className="text-lg font-bold" style={{ color: THEME_COLORS.accent }}>
                    {chorePoints}
                  </Text>
                  <Text style={{ color: THEME_COLORS.textSecondary, fontSize: 11 }}>Chore Points</Text>
                </View>

                <View
                  className="flex-1 ml-2 p-4 rounded-xl items-center"
                  style={{
                    backgroundColor: THEME_COLORS.card,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.05,
                    shadowRadius: 4,
                    elevation: 2,
                    borderWidth: 1,
                    borderColor: THEME_COLORS.border,
                  }}
                >
                  <View
                    className="w-10 h-10 rounded-lg items-center justify-center mb-2"
                    style={{ backgroundColor: THEME_COLORS.secondary + "15" }}
                  >
                    <Ionicons name="time" size={20} color={THEME_COLORS.secondary} />
                  </View>
                  <Text className="text-lg font-bold" style={{ color: THEME_COLORS.secondary }}>
                    {pendingChores}
                  </Text>
                  <Text style={{ color: THEME_COLORS.textSecondary, fontSize: 11 }}>Pending Tasks</Text>
                </View>
              </View>
            </Animated.View>

            {/* AI Chat now handled by global FloatingAIButton component */}
          </ScrollView>
        </>
      )}

      {/* Quick Ride Modal */}
      <QuickRideModal
        visible={showQuickRideModal}
        onClose={() => setShowQuickRideModal(false)}
        riderName={selectedRider?.name || ""}
        riderId={selectedRider?.id || ""}
        isDark={isDark}
      />

      {/* Add Chore Modal */}
      <AddChoreModal visible={showAddChoreModal} onClose={() => setShowAddChoreModal(false)} />
    </View>
  );
}
