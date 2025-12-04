import React, { useState } from "react";
import { View, Text, ScrollView, Pressable, Alert, Modal, TextInput, KeyboardAvoidingView, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types";
import { useUserStore } from "../state/useUserStore";
import { useExpenseStore } from "../state/useExpenseStore";
import { Budget, ExpenseCategory } from "../types";
import Animated, { FadeInUp } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import TopBar from "../components/TopBar";
import { BoldCard, BoldActionButton } from "../components/UIComponents";
import { useTheme } from "../context/ThemeContext";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface BudgetManagerModalProps {
  visible: boolean;
  onClose: () => void;
  selectedMode?: "local" | "home";
}

const BUDGET_TEMPLATES = [
  {
    id: "food",
    title: "Food & Dining",
    description: "Restaurants, groceries, and dining out",
    icon: "restaurant",
    color: "#FF6B6B",
    gradient: ["#FF6B6B", "#FF5252"],
    suggestedAmount: 500,
    category: "food" as ExpenseCategory
  },
  {
    id: "transportation",
    title: "Transportation",
    description: "Gas, public transport, rideshare",
    icon: "car",
    color: "#4ECDC4",
    gradient: ["#4ECDC4", "#26A69A"],
    suggestedAmount: 300,
    category: "transportation" as ExpenseCategory
  },
  {
    id: "entertainment",
    title: "Entertainment",
    description: "Movies, games, subscriptions",
    icon: "game-controller",
    color: "#45B7D1",
    gradient: ["#45B7D1", "#2196F3"],
    suggestedAmount: 200,
    category: "entertainment" as ExpenseCategory
  },
  {
    id: "shopping",
    title: "Shopping",
    description: "Clothes, electronics, personal items",
    icon: "bag",
    color: "#96CEB4",
    gradient: ["#96CEB4", "#4CAF50"],
    suggestedAmount: 400,
    category: "shopping" as ExpenseCategory
  },
  {
    id: "healthcare",
    title: "Health & Fitness",
    description: "Medical, gym, wellness",
    icon: "fitness",
    color: "#FECA57",
    gradient: ["#FECA57", "#FF9800"],
    suggestedAmount: 150,
    category: "healthcare" as ExpenseCategory
  },
  {
    id: "utilities",
    title: "Utilities",
    description: "Electricity, water, internet",
    icon: "flash",
    color: "#FF9FF3",
    gradient: ["#FF9FF3", "#E91E63"],
    suggestedAmount: 250,
    category: "utilities" as ExpenseCategory
  }
];

const CATEGORY_ICONS: Record<ExpenseCategory, keyof typeof Ionicons.glyphMap> = {
  food: "restaurant",
  transportation: "car",
  entertainment: "game-controller",
  shopping: "bag",
  healthcare: "fitness",
  utilities: "flash",
  education: "school",
  rent: "home",
  groceries: "basket",
  subscriptions: "card",
  coffee: "cafe",
  gifts: "gift",
  travel: "airplane",
  personal_care: "person",
  fitness: "fitness",
  other: "ellipse"
};

const PERIODS = ["daily", "weekly", "monthly"] as const;

export default function BudgetManagerModal({ visible, onClose, selectedMode = "local" }: BudgetManagerModalProps) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { colors, isDark } = useTheme();
  
  const { currentUser, settings } = useUserStore();
  const { 
    budgets, 
    addBudget, 
    updateBudget, 
    deleteBudget 
  } = useExpenseStore();

  const [selectedTab, setSelectedTab] = useState<"templates" | "active">("templates");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [isEdit, setIsEdit] = useState(false);
  const [formData, setFormData] = useState({
    category: "food" as ExpenseCategory,
    limit: "",
    period: "monthly" as "daily" | "weekly" | "monthly",
    alertThreshold: "80"
  });

  const userId = currentUser?.id || "";

  // Safety check for route parameters
  if (!visible) {
    return null;
  }

  const isHomeCountry = selectedMode === "home";

  // Currency setup
  const currentCurrency = selectedMode === "local" 
    ? { code: "USD", symbol: "$" } 
    : { code: "INR", symbol: "₹" };

  // Filter budgets by user and mode
  const userBudgets = budgets.filter(budget => 
    budget.userId === userId && budget.isHomeCountry === isHomeCountry
  );

  // Handle template selection
  const handleTemplateSelect = (template: typeof BUDGET_TEMPLATES[0]) => {
    setFormData({
      category: template.category,
      limit: template.suggestedAmount.toString(),
      period: "monthly",
      alertThreshold: "80"
    });
    setShowCreateModal(true);
  };

  // Handle budget creation
  const handleCreateBudget = async () => {
    if (!formData.limit || parseFloat(formData.limit) <= 0) {
      Alert.alert("Error", "Please enter a valid budget amount");
      return;
    }

    const newBudget: Budget = {
      id: Date.now().toString(),
      category: formData.category as ExpenseCategory,
      limit: parseFloat(formData.limit),
      spent: 0,
      currency: currentCurrency.code,
      period: formData.period,
      isHomeCountry,
      userId,
      createdAt: new Date(),
      alertThreshold: parseFloat(formData.alertThreshold),
      isActive: true
    };

    await addBudget(newBudget);
    setShowCreateModal(false);
    resetForm();
    Alert.alert("Success", "Budget created successfully!");
  };

  // Handle budget update
  const handleUpdateBudget = async () => {
    if (!editingBudget || !formData.limit || parseFloat(formData.limit) <= 0) {
      Alert.alert("Error", "Please enter a valid budget amount");
      return;
    }

    const updatedBudget = {
      category: formData.category as ExpenseCategory,
      limit: parseFloat(formData.limit),
      period: formData.period,
      alertThreshold: parseFloat(formData.alertThreshold)
    };

    await updateBudget(editingBudget.id, updatedBudget);
    setShowEditModal(false);
    setEditingBudget(null);
    resetForm();
    Alert.alert("Success", "Budget updated successfully!");
  };

  // Handle budget deletion
  const handleDeleteBudget = (budget: Budget) => {
    Alert.alert(
      "Delete Budget",
      "Are you sure you want to delete this budget?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: () => {
            deleteBudget(budget.id);
            Alert.alert("Success", "Budget deleted successfully!");
          }
        }
      ]
    );
  };

  // Handle edit budget
  const handleEditBudget = (budget: Budget) => {
    setEditingBudget(budget);
    setFormData({
      category: budget.category as ExpenseCategory, // Cast to ExpenseCategory
      limit: budget.limit.toString(),
      period: budget.period,
      alertThreshold: budget.alertThreshold.toString()
    });
    setShowEditModal(true);
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      category: "food" as ExpenseCategory,
      limit: "",
      period: "monthly" as "daily" | "weekly" | "monthly",
      alertThreshold: "80"
    });
    setEditingBudget(null);
    setIsEdit(false);
  };

  // Render template card
  const renderTemplateCard = (template: typeof BUDGET_TEMPLATES[0]) => (
    <Animated.View entering={FadeInUp} key={template.id} style={{ marginBottom: 12 }}>
      <Pressable onPress={() => handleTemplateSelect(template)}>
        <LinearGradient
          colors={template.gradient as [string, string]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ borderRadius: 16, padding: 16 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: 'rgba(255,255,255,0.2)',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12
            }}>
              <Ionicons name={template.icon as any} size={20} color="white" />
            </View>
            
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: 'white' }}>
                {template.title}
              </Text>
              <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)', marginTop: 2 }}>
                {template.description}
              </Text>
            </View>

            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: 'white' }}>
                {currentCurrency.symbol}{template.suggestedAmount}
              </Text>
              <Text style={{ fontSize: 9, color: 'rgba(255,255,255,0.8)' }}>
                suggested
              </Text>
            </View>
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );

  // Render budget card
  const renderBudgetCard = (budget: Budget) => {
    const usagePercentage = (budget.spent / budget.limit) * 100;
    const isOverBudget = usagePercentage > 100;
    const isNearLimit = usagePercentage >= budget.alertThreshold;

    const getStatusColor = () => {
      if (isOverBudget) return colors.error;
      if (isNearLimit) return colors.warning;
      return colors.success;
  };

  return (
      <Animated.View entering={FadeInUp} key={budget.id} style={{ marginBottom: 12 }}>
        <BoldCard color={colors.surface}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <View style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: getStatusColor() + '20',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12
            }}>
              <Ionicons
                name={CATEGORY_ICONS[budget.category as ExpenseCategory] || "ellipse"} // Cast to ExpenseCategory
                size={24}
                color={getStatusColor()}
              />
            </View>
            
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
                {budget.category.charAt(0).toUpperCase() + budget.category.slice(1)}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                {budget.period} budget
              </Text>
            </View>

            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                {currentCurrency.symbol}{budget.spent.toFixed(0)}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                of {currentCurrency.symbol}{budget.limit.toFixed(0)}
              </Text>
            </View>
          </View>

          {/* Progress Bar */}
          <View style={{
            height: 8,
            backgroundColor: colors.surfaceVariant,
            borderRadius: 4,
            marginBottom: 12,
            overflow: 'hidden'
          }}>
            <View style={{
              height: '100%',
              width: `${Math.min(usagePercentage, 100)}%`,
              backgroundColor: getStatusColor(),
              borderRadius: 4
            }} />
          </View>

          {/* Status and Actions */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: getStatusColor(),
                marginRight: 6
              }} />
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                {usagePercentage.toFixed(1)}% used
              </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <BoldActionButton
                  title="Edit"
                  icon="create"
                  variant="warning"
                  size="small"
                  fullWidth
                  onPress={() => handleEditBudget(budget)}
                />
              </View>
              <View style={{ flex: 1 }}>
                <BoldActionButton
                  title="Delete"
                  icon="trash"
                  variant="error"
                  size="small"
                  fullWidth
                  onPress={() => handleDeleteBudget(budget)}
                />
              </View>
            </View>
          </View>
        </BoldCard>
      </Animated.View>
    );
  };

  // Render create/edit modal
  const renderCreateEditModal = (isEditMode: boolean) => (
    <Modal
      visible={isEditMode ? showEditModal : showCreateModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => {
        if (isEditMode) {
          setShowEditModal(false);
        } else {
          setShowCreateModal(false);
        }
        resetForm();
      }}
    >
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <TopBar
            variant="modal"
            title={isEditMode ? "Edit Budget" : "Create Budget"}
            showBack={true}
            leftIcon="close"
            onLeftPress={() => {
              if (isEditMode) {
                setShowEditModal(false);
              } else {
                setShowCreateModal(false);
              }
              resetForm();
            }}
          />

          <ScrollView style={{ flex: 1, padding: 16 }} showsVerticalScrollIndicator={false}>
            {/* Category Selection */}
            <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
            Category
          </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {BUDGET_TEMPLATES.map((template) => (
              <Pressable
                      key={template.id}
                      onPress={() => setFormData({ ...formData, category: template.category })}
                style={{
                  paddingHorizontal: 16,
                        paddingVertical: 8,
                        borderRadius: 20,
                        backgroundColor: formData.category === template.category ? colors.primary : colors.surfaceVariant,
                        flexDirection: 'row',
                        alignItems: 'center'
                }}
              >
                <Ionicons
                        name={template.icon as any} 
                        size={16} 
                        color={formData.category === template.category ? 'white' : colors.textPrimary}
                        style={{ marginRight: 6 }}
                      />
                      <Text style={{ 
                        fontSize: 12, 
                        fontWeight: '600',
                        color: formData.category === template.category ? 'white' : colors.textPrimary
                      }}>
                        {template.title}
                </Text>
              </Pressable>
            ))}
          </View>
              </ScrollView>
            </BoldCard>

            {/* Budget Amount */}
            <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                Budget Amount
          </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 18, color: colors.textPrimary, marginRight: 8 }}>
                {currentCurrency.symbol}
              </Text>
              <TextInput
                  value={formData.limit}
                  onChangeText={(text) => setFormData({ ...formData, limit: text })}
                  placeholder="Enter amount"
                  keyboardType="numeric"
                  style={{
                    flex: 1,
                    fontSize: 16,
                    color: colors.textPrimary,
                    padding: 12,
                    borderWidth: 1,
                    borderColor: colors.surfaceVariant,
                    borderRadius: 8,
                    backgroundColor: colors.background
                  }}
                />
              </View>
            </BoldCard>

            {/* Period Selection */}
            <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                Period
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {PERIODS.map((period) => (
                  <Pressable
                    key={period}
                    onPress={() => setFormData({ ...formData, period })}
                    style={{
                      flex: 1,
                      padding: 12,
                      borderRadius: 8,
                      backgroundColor: formData.period === period ? colors.primary : colors.surfaceVariant,
                      alignItems: 'center'
                    }}
                  >
                    <Text style={{ 
                      fontSize: 14, 
                      fontWeight: '600',
                      color: formData.period === period ? 'white' : colors.textPrimary
                    }}>
                      {period.charAt(0).toUpperCase() + period.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>
            </BoldCard>

            {/* Alert Threshold */}
            <BoldCard color={colors.surface} style={{ marginBottom: 24 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                Alert Threshold
            </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TextInput
                  value={formData.alertThreshold}
                  onChangeText={(text) => setFormData({ ...formData, alertThreshold: text })}
              placeholder="80"
              keyboardType="numeric"
                  style={{
                    flex: 1,
                    fontSize: 16,
                    color: colors.textPrimary,
                    padding: 12,
                    borderWidth: 1,
                    borderColor: colors.surfaceVariant,
                    borderRadius: 8,
                    backgroundColor: colors.background,
                    marginRight: 8
                  }}
                />
                <Text style={{ fontSize: 16, color: colors.textPrimary }}>
                  %
                </Text>
              </View>
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>
                Get notified when you reach this percentage of your budget
              </Text>
            </BoldCard>

            {/* Action Buttons */}
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <BoldActionButton
                  title="Cancel"
                  icon="close"
                  variant="secondary"
                  size="medium"
                  fullWidth
                  onPress={() => {
                    if (isEditMode) {
                      setShowEditModal(false);
                    } else {
                      setShowCreateModal(false);
                    }
                    resetForm();
                  }}
                />
              </View>
              <View style={{ flex: 2 }}>
                <BoldActionButton
                  title={isEditMode ? "Update Budget" : "Create Budget"}
                  icon={isEditMode ? "checkmark" : "bar-chart"}
                  variant="primary"
                  size="large"
                  fullWidth
                  onPress={isEditMode ? handleUpdateBudget : handleCreateBudget}
                />
              </View>
            </View>
      </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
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
          {/* TopBar */}
          <TopBar
            variant="modal"
            title="Budget Manager"
            showBack={true}
            leftIcon="close"
            onLeftPress={onClose}
            rightIcon="add"
            onRightPress={() => setShowCreateModal(true)}
          />

          {/* Tabs */}
          <View style={{ 
            flexDirection: 'row', 
            backgroundColor: colors.surfaceVariant, 
            marginHorizontal: 16, 
            marginTop: 16,
            borderRadius: 12,
            padding: 4 
          }}>
            {(["templates", "active"] as const).map((tab) => (
          <Pressable
                key={tab}
                onPress={() => setSelectedTab(tab)}
            style={{
              flex: 1,
                  paddingVertical: 8,
                  borderRadius: 8,
                  alignItems: 'center',
                  backgroundColor: selectedTab === tab ? colors.primary : 'transparent'
                }}
              >
                <Text style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: selectedTab === tab ? 'white' : colors.textPrimary,
                  textTransform: 'capitalize'
                }}>
                  {tab}
            </Text>
          </Pressable>
            ))}
          </View>

          {/* Content */}
          <ScrollView style={{ flex: 1, padding: 16 }} showsVerticalScrollIndicator={false}>
            {selectedTab === "templates" && (
              <View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary }}>
                    Budget Templates
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {BUDGET_TEMPLATES.length} templates
                  </Text>
                </View>

                {BUDGET_TEMPLATES.map((template) => (
                  renderTemplateCard(template)
                ))}
              </View>
            )}

            {selectedTab === "active" && (
              <View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary }}>
                    Active Budgets
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {userBudgets.length} budgets
                  </Text>
                </View>

                {userBudgets.length > 0 ? (
                  userBudgets.map((budget) => (
                    renderBudgetCard(budget)
                  ))
                ) : (
                  <Animated.View entering={FadeInUp}>
                    <BoldCard color={colors.surface}>
                      <View style={{ alignItems: 'center', padding: 32 }}>
                        <Ionicons name="pie-chart-outline" size={48} color={colors.textSecondary} />
                        <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginTop: 16, textAlign: 'center' }}>
                          No Active Budgets
                        </Text>
                        <Text style={{ fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 8 }}>
                          Create your first budget or check out our templates
            </Text>
                        <BoldActionButton
                          title="Create Budget"
                          icon="add-circle"
                          variant="primary"
                          size="medium"
                          onPress={() => setShowCreateModal(true)}
                          style={{ marginTop: 16 }}
                        />
                      </View>
                    </BoldCard>
                  </Animated.View>
                )}
              </View>
            )}
          </ScrollView>

          {/* Modals */}
          {renderCreateEditModal(false)}
          {renderCreateEditModal(true)}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}