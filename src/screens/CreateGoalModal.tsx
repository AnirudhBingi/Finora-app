import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  StyleSheet,
  SafeAreaView,
  Modal,
  FlatList,
  Pressable,
  Dimensions,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useUserStore } from "../state/useUserStore";
import { useExpenseStore } from "../state/useExpenseStore";
import { getCurrencySymbol, getCurrencyForMode } from "../utils/currencyUtils";
import { FinancialGoal } from "../types";
import { useUIStore } from "../state/useUIStore";
import { useAuthStore } from "../state/useAuthStore";
import { LinearGradient } from "expo-linear-gradient";

interface CreateGoalModalProps {
  visible: boolean;
  onClose: () => void;
  selectedMode?: "local" | "home";
}

const { width, height } = Dimensions.get("window");

const CreateGoalModal: React.FC<CreateGoalModalProps> = ({ visible, onClose, selectedMode = "local" }) => {
  const { addGoal } = useExpenseStore();
  const { currentUser, settings } = useUserStore();

  const isDark = settings.theme === "dark";
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  const [title, setTitle] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [category, setCategory] = useState("savings");
  const [categoryManuallySet, setCategoryManuallySet] = useState(false);
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [deadline, setDeadline] = useState(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)); // 30 days from now
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const CATEGORY_KEYWORDS = [
    { value: "savings", label: "💰 Savings", keywords: ["save", "savings", "emergency"], icon: "piggy-bank" },
    { value: "vacation", label: "✈️ Vacation", keywords: ["vacation", "trip", "travel", "holiday"], icon: "airplane" },
    {
      value: "education",
      label: "📚 Education",
      keywords: ["education", "school", "college", "university", "tuition"],
      icon: "school",
    },
    { value: "car", label: "🚗 Car", keywords: ["car", "vehicle", "automobile", "transport"], icon: "car" },
    { value: "house", label: "🏠 House", keywords: ["house", "home", "property", "real estate"], icon: "home" },
    { value: "wedding", label: "💒 Wedding", keywords: ["wedding", "marriage", "ceremony"], icon: "heart" },
    { value: "business", label: "💼 Business", keywords: ["business", "startup", "entrepreneur"], icon: "briefcase" },
    {
      value: "electronics",
      label: "📱 Electronics",
      keywords: ["phone", "laptop", "computer", "electronics"],
      icon: "phone-portrait",
    },
    { value: "furniture", label: "🪑 Furniture", keywords: ["furniture", "couch", "table", "chair"], icon: "bed" },
    { value: "fitness", label: "💪 Fitness", keywords: ["gym", "fitness", "workout", "exercise"], icon: "fitness" },
    { value: "hobby", label: "🎨 Hobby", keywords: ["hobby", "craft", "art", "music"], icon: "color-palette" },
    {
      value: "investment",
      label: "📈 Investment",
      keywords: ["investment", "stock", "crypto", "trading"],
      icon: "trending-up",
    },
    { value: "debt", label: "💳 Debt", keywords: ["debt", "loan", "credit", "payoff"], icon: "card" },
    { value: "other", label: "📦 Other", keywords: [], icon: "list" },
  ];

  function detectCategory(name: string) {
    const lower = name.toLowerCase();
    for (const cat of CATEGORY_KEYWORDS) {
      if (cat.keywords.some((kw) => lower.includes(kw))) return cat.value;
    }
    return "savings";
  }

  const handleSubmit = async () => {
    if (!title.trim() || !targetAmount.trim()) {
      useUIStore.getState().showBanner({ type: "error", message: "Please fill in all required fields" });
      return;
    }

    const numAmount = parseFloat(targetAmount);
    if (isNaN(numAmount) || numAmount <= 0) {
      useUIStore.getState().showBanner({ type: "error", message: "Please enter a valid amount" });
      return;
    }

    const fbUser = useAuthStore.getState().getCurrentUser();
    if (!fbUser) {
      useUIStore.getState().showBanner({ type: "warning", message: "Please sign in to save your goal" });
      return;
    }

    setLoading(true);
    try {
      const now = new Date();
      const newGoal: FinancialGoal = {
        id: Date.now().toString(),
        title: title.trim(),
        targetAmount: numAmount,
        currentAmount: 0,
        category,
        targetDate: deadline,
        description: description.trim(),
        currency: getCurrencyForMode(selectedMode, settings.primaryCurrency, settings.homeCurrency),
        isHomeCountry: selectedMode === "home",
        userId: fbUser.id,
        createdAt: now,
        isCompleted: false,
        priority: "medium",
      };

      await addGoal(newGoal);
      useUIStore.getState().showBanner({ type: "success", message: "Goal created successfully" });
      onClose();
    } catch (error) {
      console.error("Error creating goal:", error);
      useUIStore.getState().showBanner({ type: "error", message: "Failed to create goal. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (title.trim() || targetAmount.trim() || description.trim()) {
      Alert.alert("Discard Changes?", "You have unsaved changes. Are you sure you want to discard them?", [
        { text: "Keep Editing", style: "cancel" },
        { text: "Discard", style: "destructive", onPress: onClose },
      ]);
    } else {
      onClose();
    }
  };

  // Auto-suggest category based on name
  useEffect(() => {
    if (title.trim() && !categoryManuallySet) {
      const suggestedCategory = detectCategory(title);
      if (suggestedCategory !== category) {
        setCategory(suggestedCategory);
      }
    }
  }, [title, categoryManuallySet]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: isDark ? "#111827" : "#FFFFFF",
        }}
      >
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
          <LinearGradient
            colors={isDark ? ["#1F2937", "#111827"] : ["#FFFFFF", "#F9FAFB"]}
            style={{
              flex: 1,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingTop: 24,
              backgroundColor: isDark ? "#111827" : "#FFFFFF",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: -4 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
              elevation: 8,
            }}
          >
            {/* Header */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                paddingHorizontal: 20,
                paddingVertical: 15,
                borderBottomWidth: 1,
                borderBottomColor: isDark ? "#374151" : "#E5E7EB",
              }}
            >
              <TouchableOpacity
                onPress={handleCancel}
                style={{
                  padding: 8,
                  borderRadius: 8,
                  backgroundColor: isDark ? "#374151" : "#F3F4F6",
                }}
              >
                <Ionicons name="close" size={24} color={isDark ? "#FFFFFF" : "#111827"} />
              </TouchableOpacity>
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "600",
                  color: isDark ? "#FFFFFF" : "#111827",
                }}
              >
                Create Goal
              </Text>
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={loading || !title.trim() || !targetAmount.trim()}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 8,
                  backgroundColor:
                    loading || !title.trim() || !targetAmount.trim() ? (isDark ? "#374151" : "#E5E7EB") : "#10B981",
                  opacity: loading || !title.trim() || !targetAmount.trim() ? 0.5 : 1,
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color:
                      loading || !title.trim() || !targetAmount.trim() ? (isDark ? "#9CA3AF" : "#6B7280") : "white",
                  }}
                >
                  {loading ? "Creating..." : "Create"}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Pull to close indicator */}
            <View
              style={{
                alignItems: "center",
                marginTop: 8,
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 4,
                  backgroundColor: isDark ? "#4B5563" : "#D1D5DB",
                  borderRadius: 2,
                }}
              />
            </View>

            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{
                backgroundColor: "transparent",
                paddingBottom: 50,
              }}
              showsVerticalScrollIndicator={false}
              bounces={true}
              alwaysBounceVertical={true}
            >
              {/* Goal Title */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Goal Title *</Text>
                <TextInput
                  style={styles.textInput}
                  value={title}
                  onChangeText={setTitle}
                  placeholder="e.g., Save for Vacation"
                  placeholderTextColor="#999"
                />
              </View>

              {/* Target Amount Input */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Target Amount</Text>
                <View style={styles.amountContainer}>
                  <Text style={styles.currencySymbol}>
                    {getCurrencySymbol(
                      getCurrencyForMode(selectedMode, settings.primaryCurrency, settings.homeCurrency),
                    )}
                  </Text>
                  <TextInput
                    style={styles.amountInput}
                    value={targetAmount}
                    onChangeText={setTargetAmount}
                    placeholder="0.00"
                    keyboardType="decimal-pad"
                    placeholderTextColor="#999"
                  />
                </View>
              </View>

              {/* Category Pill Selector */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Category</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    {CATEGORY_KEYWORDS.map((cat, idx) => (
                      <TouchableOpacity
                        key={cat.value}
                        onPress={() => {
                          setCategory(cat.value);
                          setCategoryManuallySet(true);
                        }}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          paddingHorizontal: 16,
                          paddingVertical: 8,
                          borderRadius: 999,
                          backgroundColor: category === cat.value ? "#10B981" : "transparent",
                          borderWidth: 1,
                          borderColor: category === cat.value ? "#10B981" : "#e9ecef",
                          marginRight: idx !== CATEGORY_KEYWORDS.length - 1 ? 10 : 0,
                          shadowColor: category === cat.value ? "#10B981" : "transparent",
                          shadowOpacity: category === cat.value ? 0.15 : 0,
                          shadowRadius: 4,
                          elevation: category === cat.value ? 2 : 0,
                        }}
                      >
                        <Ionicons name={cat.icon as any} size={18} color={category === cat.value ? "white" : "#333"} />
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: "600",
                            color: category === cat.value ? "white" : "#333",
                          }}
                        >
                          {cat.label.replace(/^[^ ]+ /, "")}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>

              {/* Description Input */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Description (Optional)</Text>
                <TextInput
                  style={[styles.textInput, styles.textArea]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Add notes about this goal..."
                  placeholderTextColor="#999"
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>

              {/* Goal Preview */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Goal Preview</Text>
                <View style={styles.previewContainer}>
                  <View style={styles.previewRow}>
                    <Text style={styles.previewLabel}>Goal Title:</Text>
                    <Text style={styles.previewValue}>{title || "Not set"}</Text>
                  </View>
                  <View style={styles.previewRow}>
                    <Text style={styles.previewLabel}>Target Amount:</Text>
                    <Text style={styles.previewValue}>
                      {targetAmount ? `$${parseFloat(targetAmount).toFixed(2)}` : "$0.00"}
                    </Text>
                  </View>
                  <View style={styles.previewRow}>
                    <Text style={styles.previewLabel}>Category:</Text>
                    <Text style={styles.previewValue}>
                      {CATEGORY_KEYWORDS.find((c) => c.value === category)?.label || "Savings"}
                    </Text>
                  </View>
                  <View style={styles.previewRow}>
                    <Text style={styles.previewLabel}>Deadline:</Text>
                    <Text style={styles.previewValue}>{deadline.toLocaleDateString()}</Text>
                  </View>
                </View>
              </View>
            </ScrollView>
          </LinearGradient>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
    color: "#374151",
  },
  textInput: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: "#FFFFFF",
    color: "#111827",
  },
  textArea: {
    height: 80,
    textAlignVertical: "top",
  },
  amountContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: "600",
    color: "#374151",
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
    paddingVertical: 12,
  },
  previewContainer: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  previewRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  previewLabel: {
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "500",
  },
  previewValue: {
    fontSize: 14,
    color: "#111827",
    fontWeight: "600",
  },
});

export default CreateGoalModal;
