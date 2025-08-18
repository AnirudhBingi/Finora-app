import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  TextInput,
  Switch,
  Modal,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import { RootStackParamList } from "../navigation/AppNavigator";
import { useUserStore } from "../state/useUserStore";
import { useExpenseStore } from "../state/useExpenseStore";
import { useTheme } from "../context/ThemeContext";
import { ExpenseCategory, Expense } from "../types";
import { aiAssistant } from "../services/AIAssistantService";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type ReceiptScanRouteProp = RouteProp<RootStackParamList, "ReceiptScan">;

interface ReceiptItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  category: ExpenseCategory;
  selected: boolean;
  splitWith: string[];
}

interface ReceiptData {
  merchant: string;
  date: string;
  total: number;
  tax: number;
  tip: number;
  items: ReceiptItem[];
}

const { width, height } = Dimensions.get("window");

export default function ReceiptScanScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<ReceiptScanRouteProp>();
  const { currentUser, friends } = useUserStore();
  const { addExpense } = useExpenseStore();
  const { colors, isDark } = useTheme();

  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [showItemEditor, setShowItemEditor] = useState(false);
  const [editingItem, setEditingItem] = useState<ReceiptItem | null>(null);
  const [showSplitModal, setShowSplitModal] = useState(false);
  const [splitType, setSplitType] = useState<"equal" | "custom">("equal");
  const [customSplitAmounts, setCustomSplitAmounts] = useState<{ [userId: string]: number }>({});
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);
  const [showProcessingModal, setShowProcessingModal] = useState(false);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== "granted") {
      Alert.alert("Permission needed", "Please grant permission to access your photo library.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setCapturedImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
      await analyzeReceipt(result.assets[0].base64);
    }
  };

  const analyzeReceipt = async (imageBase64: string) => {
    if (!currentUser) {
      Alert.alert("Error", "Please sign in to analyze receipts.");
      return;
    }

    setIsScanning(true);
    setShowProcessingModal(true);

    try {
      // Use AI service to analyze receipt
      const analysisResult = await aiAssistant.analyzeReceipt(imageBase64);

      if (analysisResult && analysisResult.items) {
        // Process AI analysis results
        const processedItems: ReceiptItem[] = analysisResult.items.map((item: any, index: number) => ({
          id: `item_${index}`,
          name: item.name || `Item ${index + 1}`,
          price: parseFloat(item.price.toString()) || 0,
          quantity: 1,
          category: (item.category as ExpenseCategory) || "other",
          selected: true,
          splitWith: [currentUser.id],
        }));

        const receiptData: ReceiptData = {
          merchant: analysisResult.merchant || "Unknown Store",
          date: analysisResult.date || new Date().toISOString().split("T")[0],
          total: parseFloat(analysisResult.total.toString()) || 0,
          tax: 0, // AI doesn't typically extract tax
          tip: 0, // AI doesn't typically extract tip
          items: processedItems,
        };

        setReceiptData(receiptData);
        setSelectedItems(processedItems.map((item) => item.id));

        // Auto-select all items for splitting
        setSelectedFriends([currentUser.id]);

        console.log("✅ Receipt analyzed successfully");
      } else {
        throw new Error("Invalid analysis result");
      }
    } catch (error) {
      console.error("❌ Receipt analysis failed:", error);

      // Fallback to manual entry
      Alert.alert(
        "Analysis Failed",
        "Could not automatically analyze the receipt. You can manually enter the details.",
        [
          { text: "Manual Entry", onPress: () => createManualReceipt() },
          { text: "Try Again", onPress: () => setShowProcessingModal(false) },
        ],
      );
    } finally {
      setIsScanning(false);
      setShowProcessingModal(false);
    }
  };

  const createManualReceipt = () => {
    const manualReceipt: ReceiptData = {
      merchant: "Manual Entry",
      date: new Date().toISOString().split("T")[0],
      total: 0,
      tax: 0,
      tip: 0,
      items: [
        {
          id: "manual_item_1",
          name: "Item 1",
          price: 0,
          quantity: 1,
          category: "other",
          selected: true,
          splitWith: [currentUser?.id || ""],
        },
      ],
    };

    setReceiptData(manualReceipt);
    setSelectedItems([manualReceipt.items[0].id]);
    setSelectedFriends([currentUser?.id || ""]);
  };

  const toggleItemSelection = (itemId: string) => {
    setSelectedItems((prev) => (prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]));
  };

  const updateItem = (itemId: string, updates: Partial<ReceiptItem>) => {
    if (!receiptData) return;

    setReceiptData((prev) => ({
      ...prev!,
      items: prev!.items.map((item) => (item.id === itemId ? { ...item, ...updates } : item)),
    }));
  };

  const addItem = () => {
    if (!receiptData || !currentUser) return;

    const newItem: ReceiptItem = {
      id: `item_${Date.now()}`,
      name: "New Item",
      price: 0,
      quantity: 1,
      category: "other",
      selected: true,
      splitWith: [currentUser.id],
    };

    setReceiptData((prev) => ({
      ...prev!,
      items: [...prev!.items, newItem],
    }));

    setSelectedItems((prev) => [...prev, newItem.id]);
  };

  const removeItem = (itemId: string) => {
    if (!receiptData) return;

    setReceiptData((prev) => ({
      ...prev!,
      items: prev!.items.filter((item) => item.id !== itemId),
    }));

    setSelectedItems((prev) => prev.filter((id) => id !== itemId));
  };

  const calculateTotal = () => {
    if (!receiptData) return 0;

    return receiptData.items
      .filter((item) => selectedItems.includes(item.id))
      .reduce((sum, item) => sum + item.price * item.quantity, 0);
  };

  const handleSplitExpense = () => {
    if (!receiptData || !currentUser || selectedItems.length === 0) {
      Alert.alert("Error", "Please select items and friends to split with.");
      return;
    }

    const totalAmount = calculateTotal();
    if (totalAmount <= 0) {
      Alert.alert("Error", "Total amount must be greater than 0.");
      return;
    }

    if (selectedFriends.length === 0) {
      Alert.alert("Error", "Please select at least one person to split with.");
      return;
    }

    // Create expense from receipt
    const expense: Expense = {
      id: `expense_${Date.now()}`,
      title: `📸 ${receiptData.merchant} - Receipt`,
      description: `Receipt from ${receiptData.merchant} with ${selectedItems.length} items`,
      amount: totalAmount,
      currency: "USD",
      category: "shopping",
      paidBy: currentUser.id,
      splitBetween: selectedFriends,
      groupId: undefined,
      date: new Date(receiptData.date),
      createdAt: new Date(),
      isDraft: false,
      receipt: capturedImage || undefined,
      splitMethod: splitType,
      splitAmounts: splitType === "custom" ? customSplitAmounts : undefined,
    };

    try {
      addExpense(expense);
      Alert.alert("Success!", "Receipt expense created and split successfully.", [
        {
          text: "View Expense",
          onPress: () => navigation.navigate("ExpenseDetail", { expenseId: expense.id }),
        },
        { text: "OK" },
      ]);
    } catch (error) {
      console.error("Error creating expense:", error);
      Alert.alert("Error", "Failed to create expense. Please try again.");
    }
  };

  const renderReceiptEditor = () => (
    <ScrollView style={styles.receiptEditor} showsVerticalScrollIndicator={false}>
      {/* Receipt Header */}
      <View style={[styles.receiptHeader, { backgroundColor: colors.surface }]}>
        <Text style={[styles.merchantName, { color: colors.textPrimary }]}>
          {receiptData?.merchant || "Store Name"}
        </Text>
        <Text style={[styles.receiptDate, { color: colors.textSecondary }]}>
          {receiptData?.date || new Date().toLocaleDateString()}
        </Text>
        <Text style={[styles.receiptTotal, { color: colors.primary }]}>Total: ${calculateTotal().toFixed(2)}</Text>
      </View>

      {/* Items List */}
      <View style={styles.itemsSection}>
        <View style={styles.itemsHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Receipt Items</Text>
          <TouchableOpacity style={styles.addButton} onPress={addItem}>
            <Ionicons name="add" size={20} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {receiptData?.items.map((item) => (
          <View key={item.id} style={[styles.itemCard, { backgroundColor: colors.surface }]}>
            <View style={styles.itemHeader}>
              <TouchableOpacity style={styles.itemCheckbox} onPress={() => toggleItemSelection(item.id)}>
                <Ionicons
                  name={selectedItems.includes(item.id) ? "checkmark-circle" : "ellipse-outline"}
                  size={24}
                  color={selectedItems.includes(item.id) ? colors.primary : colors.textSecondary}
                />
              </TouchableOpacity>

              <View style={styles.itemInfo}>
                <TextInput
                  style={[styles.itemNameInput, { color: colors.textPrimary }]}
                  value={item.name}
                  onChangeText={(text) => updateItem(item.id, { name: text })}
                  placeholder="Item name"
                  placeholderTextColor={colors.textSecondary}
                />

                <View style={styles.itemDetails}>
                  <TextInput
                    style={[styles.itemPriceInput, { color: colors.textPrimary }]}
                    value={item.price.toString()}
                    onChangeText={(text) => updateItem(item.id, { price: parseFloat(text) || 0 })}
                    placeholder="0.00"
                    placeholderTextColor={colors.textSecondary}
                    keyboardType="numeric"
                  />

                  <TextInput
                    style={[styles.itemQuantityInput, { color: colors.textPrimary }]}
                    value={item.quantity.toString()}
                    onChangeText={(text) => updateItem(item.id, { quantity: parseInt(text) || 1 })}
                    placeholder="1"
                    placeholderTextColor={colors.textSecondary}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <TouchableOpacity style={styles.removeButton} onPress={() => removeItem(item.id)}>
                <Ionicons name="trash" size={20} color={colors.error} />
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>

      {/* Split Options */}
      <View style={styles.splitSection}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Split With</Text>

        <View style={styles.friendsList}>
          {friends.map((friend) => (
            <TouchableOpacity
              key={friend.id}
              style={[
                styles.friendItem,
                { backgroundColor: colors.surface },
                selectedFriends.includes(friend.id) && { borderColor: colors.primary },
              ]}
              onPress={() => {
                setSelectedFriends((prev) =>
                  prev.includes(friend.id) ? prev.filter((id) => id !== friend.id) : [...prev, friend.id],
                );
              }}
            >
              <Ionicons
                name={selectedFriends.includes(friend.id) ? "checkmark-circle" : "ellipse-outline"}
                size={20}
                color={selectedFriends.includes(friend.id) ? colors.primary : colors.textSecondary}
              />
              <Text style={[styles.friendName, { color: colors.textPrimary }]}>{friend.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Split Method */}
      <View style={styles.splitMethodSection}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Split Method</Text>

        <View style={styles.splitMethodOptions}>
          <TouchableOpacity
            style={[
              styles.splitMethodOption,
              { backgroundColor: colors.surface },
              splitType === "equal" && { borderColor: colors.primary },
            ]}
            onPress={() => setSplitType("equal")}
          >
            <Ionicons name="people" size={20} color={splitType === "equal" ? colors.primary : colors.textSecondary} />
            <Text style={[styles.splitMethodText, { color: colors.textPrimary }]}>Equal Split</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.splitMethodOption,
              { backgroundColor: colors.surface },
              splitType === "custom" && { borderColor: colors.primary },
            ]}
            onPress={() => setSplitType("custom")}
          >
            <Ionicons
              name="calculator"
              size={20}
              color={splitType === "custom" ? colors.primary : colors.textSecondary}
            />
            <Text style={[styles.splitMethodText, { color: colors.textPrimary }]}>Custom Amounts</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Create Expense Button */}
      <TouchableOpacity style={[styles.createButton, { backgroundColor: colors.primary }]} onPress={handleSplitExpense}>
        <Ionicons name="checkmark" size={20} color="white" />
        <Text style={styles.createButtonText}>Create Split Expense</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Scan Receipt</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Receipt Editor */}
      {receiptData && renderReceiptEditor()}

      {/* Initial Actions */}
      {!receiptData && (
        <View style={styles.initialActions}>
          <View style={styles.actionButtons}>
            <TouchableOpacity style={[styles.actionButton, { backgroundColor: colors.primary }]} onPress={pickImage}>
              <Ionicons name="images" size={32} color="white" />
              <Text style={styles.actionButtonText}>Choose Photo</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={[styles.manualButton, { borderColor: colors.border }]} onPress={createManualReceipt}>
            <Ionicons name="create" size={20} color={colors.textSecondary} />
            <Text style={[styles.manualButtonText, { color: colors.textSecondary }]}>Enter Manually</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Processing Modal */}
      <Modal visible={showProcessingModal} transparent animationType="fade">
        <View style={styles.processingOverlay}>
          <View style={[styles.processingModal, { backgroundColor: colors.surface }]}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.processingText, { color: colors.textPrimary }]}>Analyzing Receipt...</Text>
            <Text style={[styles.processingSubtext, { color: colors.textSecondary }]}>This may take a few seconds</Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  backButton: {
    padding: 10,
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 20,
    fontWeight: "bold",
  },
  headerSpacer: {
    width: 50,
  },
  initialActions: {
    padding: 20,
    alignItems: "center",
  },
  actionButtons: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
    marginBottom: 20,
  },
  actionButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 15,
    borderRadius: 12,
    marginHorizontal: 5,
  },
  actionButtonText: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: "600",
    color: "white",
  },
  manualButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  manualButtonText: {
    marginLeft: 10,
    fontSize: 16,
  },
  receiptEditor: {
    flex: 1,
    padding: 20,
  },
  receiptHeader: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  merchantName: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 4,
  },
  receiptDate: {
    fontSize: 16,
    marginBottom: 8,
  },
  receiptTotal: {
    fontSize: 20,
    fontWeight: "bold",
  },
  itemsSection: {
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  itemsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  addButton: {
    padding: 8,
  },
  itemCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  itemCheckbox: {
    padding: 8,
  },
  itemInfo: {
    flex: 1,
    marginLeft: 12,
  },
  itemNameInput: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  itemDetails: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  itemPriceInput: {
    fontSize: 16,
    fontWeight: "600",
    width: "40%",
  },
  itemQuantityInput: {
    fontSize: 16,
    fontWeight: "600",
    width: "40%",
  },
  removeButton: {
    padding: 8,
  },
  splitSection: {
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  friendsList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  friendItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  friendName: {
    marginLeft: 10,
    fontSize: 14,
  },
  splitMethodSection: {
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  splitMethodOptions: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  splitMethodOption: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 15,
    borderRadius: 12,
    marginHorizontal: 5,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  splitMethodText: {
    marginTop: 8,
    fontSize: 14,
  },
  createButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 20,
  },
  createButtonText: {
    marginLeft: 10,
    fontSize: 16,
    fontWeight: "600",
    color: "white",
  },
  errorText: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 20,
  },
  permissionButton: {
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 12,
    marginTop: 20,
  },
  permissionButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "white",
  },
  processingOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  processingModal: {
    width: width * 0.8,
    padding: 30,
    borderRadius: 20,
    alignItems: "center",
  },
  processingText: {
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 20,
  },
  processingSubtext: {
    fontSize: 14,
    marginTop: 5,
  },
});
