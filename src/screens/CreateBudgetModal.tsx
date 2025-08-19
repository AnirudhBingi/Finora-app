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
import { Budget } from "../types";
import { useUIStore } from "../state/useUIStore";
import { useAuthStore } from "../state/useAuthStore";
import { LinearGradient } from "expo-linear-gradient";

interface CreateBudgetModalProps {
  visible: boolean;
  onClose: () => void;
  selectedMode?: "local" | "home";
}

const { width, height } = Dimensions.get("window");

const CreateBudgetModal: React.FC<CreateBudgetModalProps> = ({ visible, onClose, selectedMode = "local" }) => {
  const { addBudget } = useExpenseStore();
  const { currentUser, settings } = useUserStore();

  const isDark = settings.theme === "dark";
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("general");
  const [categoryManuallySet, setCategoryManuallySet] = useState(false);
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">("monthly");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const CATEGORY_KEYWORDS = [
    {
      value: "food",
      label: "🍕 Food & Dining",
      keywords: ["food", "dining", "restaurant", "groceries"],
      icon: "restaurant",
    },
    { value: "rent", label: "🏠 Rent", keywords: ["rent", "apartment", "lease"], icon: "home" },
    { value: "shopping", label: "🛍️ Shopping", keywords: ["shopping", "clothes", "mall"], icon: "cart" },
    {
      value: "entertainment",
      label: "🎬 Entertainment",
      keywords: ["entertainment", "movie", "cinema", "netflix", "show"],
      icon: "film",
    },
    {
      value: "utilities",
      label: "💡 Utilities",
      keywords: ["utility", "utilities", "electric", "water", "gas", "internet"],
      icon: "flash",
    },
    {
      value: "healthcare",
      label: "🏥 Healthcare",
      keywords: ["health", "doctor", "medicine", "hospital"],
      icon: "heart",
    },
    {
      value: "education",
      label: "📚 Education",
      keywords: ["education", "school", "college", "university", "tuition"],
      icon: "school",
    },
    { value: "groceries", label: "🛒 Groceries", keywords: ["grocery", "groceries", "supermarket"], icon: "basket" },
    { value: "savings", label: "💰 Savings", keywords: ["saving", "savings", "save"], icon: "piggy-bank" },
    {
      value: "transportation",
      label: "🚗 Transportation",
      keywords: ["transport", "bus", "train", "taxi", "uber", "lyft", "car"],
      icon: "car",
    },
    {
      value: "subscriptions",
      label: "📱 Subscriptions",
      keywords: ["netflix", "spotify", "gym", "membership"],
      icon: "phone-portrait",
    },
    {
      value: "coffee",
      label: "☕ Coffee & Drinks",
      keywords: ["coffee", "starbucks", "drink", "beverage"],
      icon: "cafe",
    },
    { value: "gifts", label: "🎁 Gifts", keywords: ["gift", "birthday", "anniversary", "present"], icon: "gift" },
    { value: "travel", label: "✈️ Travel", keywords: ["flight", "hotel", "vacation", "trip"], icon: "airplane" },
    {
      value: "personal_care",
      label: "💄 Personal Care",
      keywords: ["haircut", "spa", "beauty", "cosmetics"],
      icon: "cut",
    },
    {
      value: "fitness",
      label: "💪 Fitness & Sports",
      keywords: ["gym", "workout", "sports", "fitness"],
      icon: "fitness",
    },
    { value: "general", label: "📊 General Budget", keywords: [], icon: "list" },
  ];

  function detectCategory(name: string) {
    const lower = name.toLowerCase();
    for (const cat of CATEGORY_KEYWORDS) {
      if (cat.keywords.some((kw) => lower.includes(kw))) return cat.value;
    }
    return "general";
  }

  const periods = [
    { value: "weekly", label: "📅 Weekly" },
    { value: "monthly", label: "📅 Monthly" },
    { value: "daily", label: "📅 Daily" },
  ];

  const handleSubmit = async () => {
    if (!name.trim() || !amount.trim()) {
      useUIStore.getState().showBanner({ type: "error", message: "Please fill in all required fields" });
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      useUIStore.getState().showBanner({ type: "error", message: "Please enter a valid amount" });
      return;
    }

    const fbUser = useAuthStore.getState().getCurrentUser();
    if (!fbUser) {
      useUIStore.getState().showBanner({ type: "warning", message: "Please sign in to save your budget" });
      return;
    }

    setLoading(true);
    try {
      const now = new Date();
      const newBudget: Budget = {
        id: Date.now().toString(),
        category,
        limit: numAmount,
        spent: 0,
        currency: getCurrencyForMode(selectedMode, settings.primaryCurrency, settings.homeCurrency),
        period,
        isHomeCountry: selectedMode === "home",
        userId: fbUser.id,
        createdAt: now,
        alertThreshold: 80,
        isActive: true,
      };

      await addBudget(newBudget);
      useUIStore.getState().showBanner({ type: "success", message: "Budget created successfully" });
      onClose();
    } catch (error) {
      console.error("Error creating budget:", error);
      useUIStore.getState().showBanner({ type: "error", message: "Failed to create budget. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (name.trim() || amount.trim() || description.trim()) {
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
    if (name.trim() && !categoryManuallySet) {
      const suggestedCategory = detectCategory(name);
      if (suggestedCategory !== category) {
        setCategory(suggestedCategory);
      }
    }
  }, [name, categoryManuallySet]);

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
                Create Budget
              </Text>
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={loading || !name.trim() || !amount.trim()}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 8,
                  backgroundColor:
                    loading || !name.trim() || !amount.trim() ? (isDark ? "#374151" : "#E5E7EB") : "#F59E0B",
                  opacity: loading || !name.trim() || !amount.trim() ? 0.5 : 1,
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: loading || !name.trim() || !amount.trim() ? (isDark ? "#9CA3AF" : "#6B7280") : "white",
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
                paddingHorizontal: 24,
              }}
              showsVerticalScrollIndicator={false}
              bounces={true}
              alwaysBounceVertical={true}
            >
              {/* Budget Name */}
              <View style={styles.section}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: isDark ? "#FFFFFF" : "#111827",
                    marginBottom: 8,
                  }}
                >
                  Budget Name *
                </Text>
                <TextInput
                  style={{
                    backgroundColor: isDark ? "#374151" : "#FFFFFF",
                    borderRadius: 16,
                    paddingHorizontal: 16,
                    paddingVertical: 16,
                    fontSize: 16,
                    color: isDark ? "#FFFFFF" : "#111827",
                    borderWidth: 1,
                    borderColor: isDark ? "#4B5563" : "#E5E7EB",
                  }}
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g., Monthly Food Budget"
                  placeholderTextColor={isDark ? "#9CA3AF" : "#6B7280"}
                />
              </View>

              {/* Amount Input */}
              <View style={styles.section}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: isDark ? "#FFFFFF" : "#111827",
                    marginBottom: 8,
                  }}
                >
                  Budget Amount
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: isDark ? "#374151" : "#FFFFFF",
                    borderRadius: 16,
                    paddingHorizontal: 16,
                    paddingVertical: 16,
                    borderWidth: 1,
                    borderColor: isDark ? "#4B5563" : "#E5E7EB",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 24,
                      fontWeight: "600",
                      color: isDark ? "#FFFFFF" : "#111827",
                      marginRight: 8,
                    }}
                  >
                    {getCurrencySymbol(
                      getCurrencyForMode(selectedMode, settings.primaryCurrency, settings.homeCurrency),
                    )}
                  </Text>
                  <TextInput
                    style={{
                      flex: 1,
                      fontSize: 24,
                      fontWeight: "600",
                      color: isDark ? "#FFFFFF" : "#111827",
                    }}
                    value={amount}
                    onChangeText={setAmount}
                    placeholder="0.00"
                    keyboardType="decimal-pad"
                    placeholderTextColor={isDark ? "#9CA3AF" : "#6B7280"}
                  />
                </View>
              </View>

              {/* Category Pill Selector */}
              <View style={styles.section}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: isDark ? "#FFFFFF" : "#111827",
                    marginBottom: 8,
                  }}
                >
                  Category
                </Text>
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
                          backgroundColor: category === cat.value ? "#3B82F6" : "transparent",
                          borderWidth: 1,
                          borderColor: category === cat.value ? "#3B82F6" : isDark ? "#4B5563" : "#E5E7EB",
                          marginRight: idx !== CATEGORY_KEYWORDS.length - 1 ? 10 : 0,
                          shadowColor: category === cat.value ? "#3B82F6" : "transparent",
                          shadowOpacity: category === cat.value ? 0.15 : 0,
                          shadowRadius: 4,
                          elevation: category === cat.value ? 2 : 0,
                        }}
                      >
                        <Ionicons
                          name={cat.icon as any}
                          size={18}
                          color={category === cat.value ? "white" : isDark ? "#FFFFFF" : "#111827"}
                        />
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: "600",
                            color: category === cat.value ? "white" : isDark ? "#FFFFFF" : "#111827",
                          }}
                        >
                          {cat.label.replace(/^[^ ]+ /, "")}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>

              {/* Period Pill Selector */}
              <View style={styles.section}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: isDark ? "#FFFFFF" : "#111827",
                    marginBottom: 8,
                  }}
                >
                  Budget Period
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    {periods.map((p, idx) => (
                      <TouchableOpacity
                        key={p.value}
                        onPress={() => setPeriod(p.value as "daily" | "weekly" | "monthly")}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          paddingHorizontal: 16,
                          paddingVertical: 8,
                          borderRadius: 999,
                          backgroundColor: period === p.value ? "#3B82F6" : "transparent",
                          borderWidth: 1,
                          borderColor: period === p.value ? "#3B82F6" : isDark ? "#4B5563" : "#E5E7EB",
                          marginRight: idx !== periods.length - 1 ? 10 : 0,
                          shadowColor: period === p.value ? "#3B82F6" : "transparent",
                          shadowOpacity: period === p.value ? 0.15 : 0,
                          shadowRadius: 4,
                          elevation: period === p.value ? 2 : 0,
                        }}
                      >
                        <Text style={{ fontSize: 18, marginRight: 6 }}>📅</Text>
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: "600",
                            color: period === p.value ? "white" : isDark ? "#FFFFFF" : "#111827",
                          }}
                        >
                          {p.label.replace(/^[^ ]+ /, "")}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>

              {/* Description Input */}
              <View style={styles.section}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: isDark ? "#FFFFFF" : "#111827",
                    marginBottom: 8,
                  }}
                >
                  Description (Optional)
                </Text>
                <TextInput
                  style={{
                    backgroundColor: isDark ? "#374151" : "#FFFFFF",
                    borderRadius: 16,
                    paddingHorizontal: 16,
                    paddingVertical: 16,
                    fontSize: 16,
                    color: isDark ? "#FFFFFF" : "#111827",
                    borderWidth: 1,
                    borderColor: isDark ? "#4B5563" : "#E5E7EB",
                    height: 80,
                    textAlignVertical: "top",
                  }}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Add notes about this budget..."
                  placeholderTextColor={isDark ? "#9CA3AF" : "#6B7280"}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>

              {/* Budget Preview */}
              <View style={styles.section}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: isDark ? "#FFFFFF" : "#111827",
                    marginBottom: 8,
                  }}
                >
                  Budget Preview
                </Text>
                <View
                  style={{
                    backgroundColor: isDark ? "#374151" : "#FFFFFF",
                    borderRadius: 16,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: isDark ? "#4B5563" : "#E5E7EB",
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingVertical: 8,
                      borderBottomWidth: 1,
                      borderBottomColor: isDark ? "#4B5563" : "#F3F4F6",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        color: isDark ? "#9CA3AF" : "#6B7280",
                        fontWeight: "500",
                      }}
                    >
                      Budget Name:
                    </Text>
                    <Text
                      style={{
                        fontSize: 14,
                        color: isDark ? "#FFFFFF" : "#111827",
                        fontWeight: "600",
                      }}
                    >
                      {name || "Not set"}
                    </Text>
                  </View>
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingVertical: 8,
                      borderBottomWidth: 1,
                      borderBottomColor: isDark ? "#4B5563" : "#F3F4F6",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        color: isDark ? "#9CA3AF" : "#6B7280",
                        fontWeight: "500",
                      }}
                    >
                      Amount:
                    </Text>
                    <Text
                      style={{
                        fontSize: 14,
                        color: isDark ? "#FFFFFF" : "#111827",
                        fontWeight: "600",
                      }}
                    >
                      {amount ? `$${parseFloat(amount).toFixed(2)}` : "$0.00"}
                    </Text>
                  </View>
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingVertical: 8,
                      borderBottomWidth: 1,
                      borderBottomColor: isDark ? "#4B5563" : "#F3F4F6",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        color: isDark ? "#9CA3AF" : "#6B7280",
                        fontWeight: "500",
                      }}
                    >
                      Category:
                    </Text>
                    <Text
                      style={{
                        fontSize: 14,
                        color: isDark ? "#FFFFFF" : "#111827",
                        fontWeight: "600",
                      }}
                    >
                      {CATEGORY_KEYWORDS.find((c) => c.value === category)?.label || "General"}
                    </Text>
                  </View>
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingVertical: 8,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        color: isDark ? "#9CA3AF" : "#6B7280",
                        fontWeight: "500",
                      }}
                    >
                      Period:
                    </Text>
                    <Text
                      style={{
                        fontSize: 14,
                        color: isDark ? "#FFFFFF" : "#111827",
                        fontWeight: "600",
                      }}
                    >
                      {periods.find((p) => p.value === period)?.label || "Monthly"}
                    </Text>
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
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e9ecef",
  },
  headerButton: {
    padding: 8,
  },
  headerButtonDisabled: {
    opacity: 0.5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#007AFF",
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: "#fff",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 16,
    color: "#333",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  amountContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  currencySymbol: {
    fontSize: 24,
    fontWeight: "600",
    color: "#333",
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 24,
    fontWeight: "600",
    color: "#333",
  },
  textArea: {
    height: 80,
    textAlignVertical: "top",
  },
  pickerContainer: {
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    overflow: "hidden",
  },
  picker: {
    height: 50,
  },
  pickerItem: {
    fontSize: 16,
    color: "#333",
  },
  previewContainer: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  previewRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f3f4",
  },
  previewLabel: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  previewValue: {
    fontSize: 14,
    color: "#333",
    fontWeight: "600",
  },
});

export default CreateBudgetModal;
