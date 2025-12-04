import React, { useState } from "react";
import { View, Text, ScrollView, Pressable, Alert, Modal, TextInput, KeyboardAvoidingView, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types";
import { useUserStore } from "../state/useUserStore";
import { useExpenseStore } from "../state/useExpenseStore";
import { FinancialGoal } from "../types";
import Animated, { FadeInUp } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import TopBar from "../components/TopBar";
import { BoldCard, BoldActionButton } from "../components/UIComponents";
import { useTheme } from "../context/ThemeContext";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface GoalManagerModalProps {
  visible: boolean;
  onClose: () => void;
  selectedMode?: "local" | "home";
}

const GOAL_TEMPLATES = [
  {
    id: "emergency",
    title: "Emergency Fund",
    description: "Build a safety net for unexpected expenses",
    icon: "shield",
    color: "#FF6B6B",
    gradient: ["#FF6B6B", "#FF5252"],
    suggestedAmount: 5000,
    category: "emergency" as any,
    priority: "high" as const
  },
  {
    id: "vacation",
    title: "Vacation Fund",
    description: "Save for your dream vacation",
    icon: "airplane",
    color: "#4ECDC4",
    gradient: ["#4ECDC4", "#26A69A"],
    suggestedAmount: 2000,
    category: "travel" as any,
    priority: "medium" as const
  },
  {
    id: "car",
    title: "Car Purchase",
    description: "Save for a new or used car",
    icon: "car",
    color: "#45B7D1",
    gradient: ["#45B7D1", "#2196F3"],
    suggestedAmount: 15000,
    category: "transport" as any,
    priority: "high" as const
  },
  {
    id: "home",
    title: "Home Down Payment",
    description: "Save for a house down payment",
    icon: "home",
    color: "#96CEB4",
    gradient: ["#96CEB4", "#4CAF50"],
    suggestedAmount: 50000,
    category: "housing" as any,
    priority: "high" as const
  },
  {
    id: "education",
    title: "Education Fund",
    description: "Save for education or training",
    icon: "school",
    color: "#FECA57",
    gradient: ["#FECA57", "#FF9800"],
    suggestedAmount: 10000,
    category: "education" as any,
    priority: "medium" as const
  },
  {
    id: "retirement",
    title: "Retirement Fund",
    description: "Build your retirement savings",
    icon: "trending-up",
    color: "#FF9FF3",
    gradient: ["#FF9FF3", "#E91E63"],
    suggestedAmount: 100000,
    category: "retirement" as any,
    priority: "high" as const
  }
];

const PRIORITY_LEVELS = [
  { id: "low", label: "Low", color: "#4CAF50" },
  { id: "medium", label: "Medium", color: "#FF9800" },
  { id: "high", label: "High", color: "#F44336" }
];

export default function GoalManagerModal({ visible, onClose, selectedMode = "local" }: GoalManagerModalProps) {
    const insets = useSafeAreaInsets();
    const navigation = useNavigation<NavigationProp>();
  const { colors, isDark } = useTheme();
  
    const { currentUser, settings } = useUserStore();
  const { 
    financialGoals, 
    addGoal, 
    updateGoal, 
    deleteGoal 
  } = useExpenseStore();

  const [selectedTab, setSelectedTab] = useState<"templates" | "active" | "completed">("templates");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<FinancialGoal | null>(null);
  const [isEdit, setIsEdit] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    targetAmount: "",
    category: "emergency" as any,
    priority: "medium" as "low" | "medium" | "high",
    targetDate: ""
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

  // Filter goals by user and mode
  const userGoals = financialGoals.filter(goal => 
    goal.userId === userId && goal.isHomeCountry === isHomeCountry
  );

  const activeGoals = userGoals.filter(goal => goal.isActive);
  const completedGoals = userGoals.filter(goal => !goal.isActive);

  // Handle template selection
  const handleTemplateSelect = (template: typeof GOAL_TEMPLATES[0]) => {
    setFormData({
      title: template.title,
      description: template.description,
      targetAmount: template.suggestedAmount.toString(),
      category: template.category,
      priority: template.priority,
      targetDate: ""
    });
    setShowCreateModal(true);
  };

  // Handle goal creation
  const handleCreateGoal = () => {
    if (!formData.title.trim() || !formData.targetAmount || parseFloat(formData.targetAmount) <= 0) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }

    const targetDate = formData.targetDate ? new Date(formData.targetDate) : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year from now

    const newGoal: FinancialGoal = {
      id: Date.now().toString(),
      title: formData.title.trim(),
      description: formData.description.trim(),
      targetAmount: parseFloat(formData.targetAmount),
        currentAmount: 0,
      category: formData.category as any,
      priority: formData.priority,
        targetDate,
        isActive: true,
      isHomeCountry,
      currency: currentCurrency.code,
      userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      progress: 0, // Added missing property
      status: 'active' as const // Added missing property
    };

    addGoal(newGoal);
    setShowCreateModal(false);
    resetForm();
        Alert.alert("Success", "Goal created successfully!");
  };

  // Handle goal update
  const handleUpdateGoal = () => {
    if (!editingGoal || !formData.title.trim() || !formData.targetAmount || parseFloat(formData.targetAmount) <= 0) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }

    const targetDate = formData.targetDate ? new Date(formData.targetDate) : editingGoal.targetDate;

    const updatedGoal = {
      ...editingGoal,
      title: formData.title.trim(),
      description: formData.description.trim(),
      targetAmount: parseFloat(formData.targetAmount),
      category: formData.category as any,
      priority: formData.priority,
      targetDate
    };

    updateGoal(editingGoal.id, updatedGoal);
    setShowEditModal(false);
    setEditingGoal(null);
    resetForm();
    Alert.alert("Success", "Goal updated successfully!");
  };

  // Handle goal deletion
  const handleDeleteGoal = (goal: FinancialGoal) => {
      Alert.alert(
        "Delete Goal",
      "Are you sure you want to delete this goal?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
          onPress: () => {
            deleteGoal(goal.id);
              Alert.alert("Success", "Goal deleted successfully!");
            }
          }
        ]
      );
  };

  // Handle edit goal
  const handleEditGoal = (goal: FinancialGoal) => {
    setEditingGoal(goal);
    setFormData({
      title: goal.title,
      description: goal.description || "",
      targetAmount: goal.targetAmount.toString(),
      category: goal.category as any,
      priority: goal.priority,
      targetDate: goal.targetDate ? goal.targetDate.toISOString().split('T')[0] : ""
    });
    setShowEditModal(true);
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      targetAmount: "",
      category: "emergency" as any,
      priority: "medium" as "low" | "medium" | "high",
      targetDate: ""
    });
    setEditingGoal(null);
    setIsEdit(false);
  };

  // Render template card
  const renderTemplateCard = (template: typeof GOAL_TEMPLATES[0]) => (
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
                {currentCurrency.symbol}{template.suggestedAmount.toLocaleString()}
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

  // Render goal card
  const renderGoalCard = (goal: FinancialGoal) => {
    const progressPercentage = (goal.currentAmount / goal.targetAmount) * 100;
    const isCompleted = progressPercentage >= 100;
    const isNearTarget = progressPercentage >= 80;

    const getStatusColor = () => {
      if (isCompleted) return colors.success;
      if (isNearTarget) return colors.warning;
      return colors.primary;
    };

    const getPriorityColor = () => {
      const priority = PRIORITY_LEVELS.find(p => p.id === goal.priority);
      return priority?.color || colors.textSecondary;
    };
    
    return (
      <Animated.View entering={FadeInUp} key={goal.id} style={{ marginBottom: 12 }}>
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
              <Ionicons name="flag" size={24} color={getStatusColor()} />
            </View>
            
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary }}>
              {goal.title}
            </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                {goal.description}
            </Text>
          </View>
          
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                {currentCurrency.symbol}{goal.currentAmount.toLocaleString()}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                of {currentCurrency.symbol}{goal.targetAmount.toLocaleString()}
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
              width: `${Math.min(progressPercentage, 100)}%`,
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
                backgroundColor: getPriorityColor(),
                marginRight: 6
              }} />
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                {progressPercentage.toFixed(1)}% complete
            </Text>
        </View>
        
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <View style={{ flex: 1 }}>
                <BoldActionButton
                  title="Edit"
                  icon="create"
                  variant="warning"
                  size="small"
                  fullWidth
                  onPress={() => handleEditGoal(goal)}
                />
              </View>
              <View style={{ flex: 1 }}>
                <BoldActionButton
                  title="Delete"
                  icon="trash"
                  variant="error"
                  size="small"
                  fullWidth
                  onPress={() => handleDeleteGoal(goal)}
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
            title={isEditMode ? "Edit Goal" : "Create Goal"}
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
            {/* Goal Title */}
            <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                Goal Title
                    </Text>
              <TextInput
                value={formData.title}
                onChangeText={(text) => setFormData({ ...formData, title: text })}
                placeholder="Enter goal title"
                    style={{
                      fontSize: 16,
                  color: colors.textPrimary,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: colors.surfaceVariant,
                  borderRadius: 8,
                  backgroundColor: colors.background
                }}
              />
            </BoldCard>

            {/* Goal Description */}
            <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                Description
            </Text>
            <TextInput
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
                placeholder="Describe your goal"
                multiline
                numberOfLines={3}
              style={{
                fontSize: 16,
                  color: colors.textPrimary,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: colors.surfaceVariant,
                  borderRadius: 8,
                  backgroundColor: colors.background,
                  minHeight: 80
                }}
              />
            </BoldCard>

            {/* Target Amount */}
            <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                Target Amount
            </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 18, color: colors.textPrimary, marginRight: 8 }}>
                {currentCurrency.symbol}
              </Text>
              <TextInput
                  value={formData.targetAmount}
                  onChangeText={(text) => setFormData({ ...formData, targetAmount: text })}
                  placeholder="Enter target amount"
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

            {/* Category Selection */}
            <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
              Category
            </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {GOAL_TEMPLATES.map((template) => (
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

            {/* Priority Selection */}
            <BoldCard color={colors.surface} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                Priority
            </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {PRIORITY_LEVELS.map((priority) => (
                <Pressable
                    key={priority.id}
                    onPress={() => setFormData({ ...formData, priority: priority.id as "low" | "medium" | "high" })}
                  style={{
                    flex: 1,
                    padding: 12,
                      borderRadius: 8,
                      backgroundColor: formData.priority === priority.id ? priority.color : colors.surfaceVariant,
                      alignItems: 'center'
                    }}
                  >
                    <Text style={{ 
                      fontSize: 14, 
                      fontWeight: '600',
                      color: formData.priority === priority.id ? 'white' : colors.textPrimary
                    }}>
                      {priority.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            </BoldCard>

            {/* Target Date */}
            <BoldCard color={colors.surface} style={{ marginBottom: 24 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginBottom: 12 }}>
                Target Date (Optional)
              </Text>
              <TextInput
                value={formData.targetDate}
                onChangeText={(text) => setFormData({ ...formData, targetDate: text })}
                placeholder="YYYY-MM-DD"
              style={{
                fontSize: 16,
                  color: colors.textPrimary,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: colors.surfaceVariant,
                  borderRadius: 8,
                  backgroundColor: colors.background
                }}
              />
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>
                Leave empty to set 1 year from now
            </Text>
            </BoldCard>

            {/* Action Buttons */}
            <View style={{ flexDirection: 'row', gap: 8 }}>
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
                  title={isEditMode ? "Update Goal" : "Create Goal"}
                  icon={isEditMode ? "checkmark" : "add-circle"}
                  variant="primary"
                  size="large"
                  fullWidth
                  onPress={isEditMode ? handleUpdateGoal : handleCreateGoal}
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
            title="Goal Manager"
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
            {(["templates", "active", "completed"] as const).map((tab) => (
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
                    Goal Templates
            </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {GOAL_TEMPLATES.length} templates
                  </Text>
          </View>

                {GOAL_TEMPLATES.map((template) => (
                  renderTemplateCard(template)
                ))}
              </View>
            )}

            {selectedTab === "active" && (
              <View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary }}>
                    Active Goals
                </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {activeGoals.length} goals
                </Text>
              </View>

                {activeGoals.length > 0 ? (
                  activeGoals.map((goal) => (
                    renderGoalCard(goal)
                  ))
                ) : (
                  <Animated.View entering={FadeInUp}>
                    <BoldCard color={colors.surface}>
                      <View style={{ alignItems: 'center', padding: 32 }}>
                        <Ionicons name="flag-outline" size={48} color={colors.textSecondary} />
                        <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginTop: 16, textAlign: 'center' }}>
                          No Active Goals
              </Text>
                        <Text style={{ fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 8 }}>
                          Create your first goal or check out our templates
                        </Text>
                        <BoldActionButton
                          title="Create Goal"
                          icon="add-circle"
                          variant="primary"
                          onPress={() => setShowCreateModal(true)}
                        />
            </View>
                    </BoldCard>
          </Animated.View>
                )}
              </View>
            )}

            {selectedTab === "completed" && (
              <View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary }}>
                    Completed Goals
            </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {completedGoals.length} goals
                  </Text>
                </View>

                {completedGoals.length > 0 ? (
                  completedGoals.map((goal) => (
                    renderGoalCard(goal)
                  ))
                ) : (
                  <Animated.View entering={FadeInUp}>
                    <BoldCard color={colors.surface}>
                      <View style={{ alignItems: 'center', padding: 32 }}>
                        <Ionicons name="trophy-outline" size={48} color={colors.textSecondary} />
                        <Text style={{ fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginTop: 16, textAlign: 'center' }}>
                          No Completed Goals
            </Text>
                        <Text style={{ fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 8 }}>
                          Complete your first goal to see it here
                        </Text>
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