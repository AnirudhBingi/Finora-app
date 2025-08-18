import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Alert,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
  FlatList,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "../navigation/AppNavigator";
import { useUserStore } from "../state/useUserStore";
import { useExpenseStore } from "../state/useExpenseStore";
import { Expense, ExpenseCategory } from "../types";
import { mockGroups } from "../utils/mockData";
import { Picker } from "@react-native-picker/picker";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system";
import { aiAssistant } from "../services/AIAssistantService";
import { getOpenAIClient } from "../api/openai";
import { ScreenTopBar } from "../components/TopBar";
import PeoplePicker from "../components/PeoplePicker";
import { useUIStore } from "../state/useUIStore";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type SplitBillRouteProp = RouteProp<RootStackParamList, "SplitBill">;

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "food",
  "transportation",
  "utilities",
  "entertainment",
  "shopping",
  "healthcare",
  "education",
  "rent",
  "groceries",
  "other",
];

// AI-powered category detection
const detectCategory = (text: string): ExpenseCategory => {
  const lowerText = text.toLowerCase();

  // Food & Groceries
  if (
    lowerText.match(
      /\b(food|meal|lunch|dinner|breakfast|snack|restaurant|cafe|pizza|burger|sushi|fruit|vegetable|meat|bread|milk|cheese|grocery|groceries|supermarket|walmart|target|costco|safeway)\b/,
    )
  ) {
    return "groceries";
  }

  // Food specific (different from groceries)
  if (lowerText.match(/\b(takeout|delivery|dine|dining|eat|eating|cook|cooking|kitchen|recipe)\b/)) {
    return "food";
  }

  // Transportation
  if (
    lowerText.match(
      /\b(uber|lyft|taxi|cab|bus|train|subway|metro|gas|fuel|parking|car|vehicle|flight|airline|plane|ticket)\b/,
    )
  ) {
    return "transportation";
  }

  // Entertainment
  if (
    lowerText.match(
      /\b(movie|cinema|theater|concert|show|game|gaming|club|bar|party|liquor|beer|wine|alcohol|drink|netflix|spotify|entertainment)\b/,
    )
  ) {
    return "entertainment";
  }

  // Shopping
  if (
    lowerText.match(
      /\b(shop|shopping|store|mall|amazon|buy|purchase|clothes|clothing|shoes|electronics|gadget|phone|computer|laptop)\b/,
    )
  ) {
    return "shopping";
  }

  // Healthcare
  if (
    lowerText.match(/\b(doctor|hospital|pharmacy|medicine|medical|health|dentist|clinic|prescription|drug|vitamin)\b/)
  ) {
    return "healthcare";
  }

  // Education
  if (
    lowerText.match(
      /\b(book|textbook|school|university|college|tuition|course|class|education|study|student|pen|pencil|notebook)\b/,
    )
  ) {
    return "education";
  }

  // Utilities
  if (
    lowerText.match(
      /\b(electric|electricity|water|internet|wifi|phone|cell|utility|utilities|bill|heating|cooling|trash|garbage)\b/,
    )
  ) {
    return "utilities";
  }

  // Rent
  if (lowerText.match(/\b(rent|rental|lease|apartment|house|home|mortgage|deposit)\b/)) {
    return "rent";
  }

  // Default to other
  return "other";
};

export default function SplitBillScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<SplitBillRouteProp>();
  const { currentUser, settings, friends } = useUserStore();
  const { groups, addExpense, updateExpense } = useExpenseStore();
  const { showBanner, showConfirm } = useUIStore();

  // Check if we're editing an existing expense
  const editExpense = route.params?.editExpense;
  const isEditing = !!editExpense;

  const isDark = settings.theme === "dark";

  // Form state
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("other");
  const [categoryManuallySet, setCategoryManuallySet] = useState(false);
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [splitType, setSplitType] = useState<"friends" | "group">("friends");
  const [selectedGroup, setSelectedGroup] = useState("");
  const [selectedPayer, setSelectedPayer] = useState("");
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);

  // New state variables for enhanced features
  const [splitMethod, setSplitMethod] = useState<"equal" | "percentage" | "custom">("equal");
  const [showPayerDropdown, setShowPayerDropdown] = useState(false);
  const [showSplitMethodDropdown, setShowSplitMethodDropdown] = useState(false);
  const [includedMembers, setIncludedMembers] = useState<string[]>([]);
  const [showPeoplePicker, setShowPeoplePicker] = useState(false);

  // Split method specific state
  const [splitPercentages, setSplitPercentages] = useState<{ [key: string]: number }>({});
  const [splitAmounts, setSplitAmounts] = useState<{ [key: string]: number }>({});
  const [showSplitDetails, setShowSplitDetails] = useState(false);

  // Receipt scanning states
  const [receiptMode, setReceiptMode] = useState(false);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [receiptItems, setReceiptItems] = useState<any[]>([]);
  const [selectedReceiptItems, setSelectedReceiptItems] = useState<string[]>([]);

  const CATEGORY_KEYWORDS = [
    { value: "food", label: "🍕 Food", icon: "restaurant" },
    { value: "groceries", label: "🛒 Groceries", icon: "basket" },
    { value: "shopping", label: "🛍️ Shopping", icon: "cart" },
    { value: "entertainment", label: "🎬 Entertainment", icon: "film" },
    { value: "healthcare", label: "🏥 Healthcare", icon: "heart" },
    { value: "education", label: "📚 Education", icon: "school" },
    { value: "utilities", label: "💡 Utilities", icon: "flash" },
    { value: "rent", label: "🏠 Rent", icon: "home" },
    { value: "transportation", label: "🚗 Transportation", icon: "car" },
    { value: "other", label: "📦 Other", icon: "list" },
  ];

  // Initialize data
  useEffect(() => {
    if (isEditing && editExpense) {
      // Populate form with existing expense data
      setTitle(editExpense.title);
      setAmount(editExpense.amount.toString());
      setDescription(editExpense.description || "");
      setCategory(editExpense.category as ExpenseCategory);
      setSelectedPayer(editExpense.paidBy);
      setSelectedFriends(editExpense.splitBetween);
      setIncludedMembers(editExpense.splitBetween);
      if (editExpense.groupId) {
        setSplitType("group");
        setSelectedGroup(editExpense.groupId);
      } else {
        setSplitType("friends");
      }
    } else {
      // Initialize for new expense
      if (currentUser) {
        setSelectedPayer(currentUser.id);
        setSelectedFriends([currentUser.id]);
        setIncludedMembers([currentUser.id]);
      }
      if (groups.length > 0 && !selectedGroup) {
        setSelectedGroup(groups[0].id);
      }
    }
  }, [currentUser, groups, isEditing, editExpense]);

  // Load mock groups if none exist (for development/testing)
  useEffect(() => {
    if (groups.length === 0 && currentUser) {
      console.log("Loading mock groups for testing...");
      mockGroups.forEach((group) => {
        useExpenseStore.getState().addGroup(group);
      });
    }
  }, [groups.length, currentUser]);

  // Update included members when group changes
  useEffect(() => {
    if (selectedGroup && currentUser) {
      const group = groups.find((g) => g.id === selectedGroup);
      if (group) {
        setIncludedMembers([currentUser.id, ...group.members.filter((id) => id !== currentUser.id)]);
      }
    }
  }, [selectedGroup, groups, currentUser]);

  const availableFriends = friends.length > 0 ? friends : [];
  const groupMembers = selectedGroup
    ? groups
        .find((g) => g.id === selectedGroup)
        ?.members.map((id) => friends.find((f) => f.id === id) || (currentUser?.id === id ? currentUser : null))
        .filter(Boolean) || []
    : [];

  // Helper function to get current splitters
  const getCurrentSplitters = () => {
    return splitType === "group" ? includedMembers : selectedFriends;
  };

  // Filter payers to only include people involved in the split
  const getCurrentSplitParticipants = () => {
    const splitters = getCurrentSplitters();
    return [currentUser, ...friends].filter((person) => person && splitters.includes(person.id));
  };

  const allAvailablePayers = getCurrentSplitParticipants();
  const payerName = allAvailablePayers.find((p) => p?.id === selectedPayer)?.name || "You";

  // Initialize split percentages/amounts when splitters change
  useEffect(() => {
    const splitters = getCurrentSplitters();

    // Ensure selected payer is part of the split
    if (!splitters.includes(selectedPayer) && splitters.length > 0) {
      setSelectedPayer(splitters[0]);
    }

    if (splitMethod === "percentage") {
      const equalPercentage = 100 / splitters.length;
      const newPercentages: { [key: string]: number } = {};
      splitters.forEach((memberId) => {
        newPercentages[memberId] = equalPercentage;
      });
      setSplitPercentages(newPercentages);
    } else if (splitMethod === "custom" && parseFloat(amount) > 0) {
      const equalAmount = parseFloat(amount) / splitters.length;
      const newAmounts: { [key: string]: number } = {};
      splitters.forEach((memberId) => {
        newAmounts[memberId] = equalAmount;
      });
      setSplitAmounts(newAmounts);
    }
  }, [splitType, includedMembers, selectedFriends, splitMethod, amount, selectedPayer]);

  // Update splitters reference in the split details section
  const splitters = getCurrentSplitters();

  const handleSave = () => {
    // Receipt mode: Create multiple expenses from selected receipt items
    if (receiptMode && receiptItems.length > 0) {
      const selectedItems = receiptItems.filter(
        (item) => selectedReceiptItems.includes(item.id) && item.splitWith.length > 0,
      );

      if (selectedItems.length === 0) {
        showBanner({ type: "error", message: "Please select at least one item to split" });
        return;
      }

      // Group items by who they're split with to create separate expenses
      const expenseGroups = new Map<string, any[]>();

      selectedItems.forEach((item) => {
        const splitKey = item.splitWith.sort().join(",");
        if (!expenseGroups.has(splitKey)) {
          expenseGroups.set(splitKey, []);
        }
        expenseGroups.get(splitKey)!.push(item);
      });

      // Create expenses for each group
      expenseGroups.forEach((items, splitKey) => {
        const splitWith = splitKey.split(",");
        const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const itemNames = items.map((item) => item.name).join(", ");

        const expense: Expense = {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          title: `📸 ${title || "Receipt"} - ${itemNames}`,
          description: `Items: ${items.map((item) => `${item.name} (${item.quantity}x${item.price.toFixed(2)})`).join(", ")}`,
          amount: totalAmount,
          currency: "USD",
          category: items[0].category,
          paidBy: selectedPayer, // Use selected payer
          splitBetween: splitWith,
          groupId: splitType === "group" ? selectedGroup : undefined,
          date: new Date(),
          createdAt: new Date(),
          isDraft: false,
        };

        if (isEditing && editExpense) {
          updateExpense(editExpense.id, expense);
          showBanner({ type: "success", message: "Expense updated and balances recalculated" });
        } else {
          addExpense(expense);
        }
      });

      Alert.alert(
        "Receipt Split Successfully!",
        `Created ${expenseGroups.size} expense(s) from ${selectedItems.length} receipt items`,
        [{ text: "OK", onPress: () => navigation.goBack() }],
      );
      return;
    }

    // Manual mode: Regular expense creation
    if (!title.trim() || !amount.trim() || parseFloat(amount) <= 0) {
      showBanner({ type: "error", message: "Please fill in title and amount" });
      return;
    }

    if (splitters.length === 0) {
      showBanner({ type: "error", message: "Please select people to split with" });
      return;
    }

    // Validate split method data
    if (splitMethod === "percentage") {
      const totalPercentage = Object.values(splitPercentages).reduce((sum, p) => sum + p, 0);
      if (Math.abs(totalPercentage - 100) > 0.1) {
        showBanner({ type: "error", message: "Total percentage must equal 100%" });
        return;
      }
    }

    if (splitMethod === "custom") {
      const totalAmount = Object.values(splitAmounts).reduce((sum, a) => sum + a, 0);
      if (Math.abs(totalAmount - parseFloat(amount)) > 0.01) {
        showBanner({ type: "error", message: "Total custom amounts must equal the expense amount" });
        return;
      }
    }

    const expense: Expense = {
      id: Date.now().toString(),
      title: title.trim(),
      description: description.trim(),
      amount: parseFloat(amount),
      currency: "USD",
      category,
      paidBy: selectedPayer, // Use selected payer
      splitBetween: splitters,
      groupId: splitType === "group" ? selectedGroup : undefined,
      date: new Date(),
      createdAt: new Date(),
      isDraft: false,
      // Add split method data
      splitMethod: splitMethod,
      splitPercentages: splitMethod === "percentage" ? splitPercentages : undefined,
      splitAmounts: splitMethod === "custom" ? splitAmounts : undefined,
    };

    addExpense(expense);
    showBanner({ type: "success", message: "Bill split successfully" });

    navigation.goBack();
  };

  const toggleFriend = (friendId: string) => {
    setSelectedFriends((prev) =>
      prev.includes(friendId) ? prev.filter((id) => id !== friendId) : [...prev, friendId],
    );
  };

  const toggleMemberInclusion = (memberId: string) => {
    setIncludedMembers((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId],
    );
  };

  const getSplitMethodLabel = (method: string) => {
    switch (method) {
      case "equal":
        return "Split Equally";
      case "percentage":
        return "By Percentage";
      case "custom":
        return "Custom Amounts";
      default:
        return "Split Equally";
    }
  };

  const handleTitleChange = (text: string) => {
    setTitle(text);
    // Auto-detect category after user types at least 3 characters
    if (text.length >= 3) {
      const detectedCategory = detectCategory(text);
      setCategory(detectedCategory);
    }
  };

  // Enhanced receipt analysis with better prompt
  const analyzeReceipt = async (imageUri: string) => {
    try {
      setIsScanning(true);

      const openAIClient = getOpenAIClient();
      if (!openAIClient) {
        throw new Error("OpenAI client not available");
      }

      const base64 = await FileSystem.readAsStringAsync(imageUri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const response = await openAIClient.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `You are a receipt OCR expert. Analyze this receipt image and extract ALL visible items.

EXTRACT EVERYTHING:
- Store name, date, totals
- EVERY line item (be thorough, include all 10+ items if present)
- Product names (expand abbreviations: "TAL 64OZ" → "Tall 64oz Beverage")
- All prices and quantities
- Smart categorization

CATEGORIES:
- groceries: food, beverages, produce, dairy, meat, snacks
- food: prepared meals, deli, restaurant items  
- shopping: household, electronics, cleaning, personal care
- entertainment: alcohol, games, books, media
- healthcare: pharmacy, vitamins, medical
- other: unclear items

CRITICAL: Return ONLY valid JSON with NO extra text, explanations, or formatting.

{
  "merchant": "store name",
  "date": "2024-12-07", 
  "total": 145.49,
  "tax": 6.69,
  "tip": 0,
  "items": [
    {
      "name": "descriptive name",
      "price": 4.99,
      "quantity": 1,
      "category": "groceries"
    }
  ]
}

INCLUDE ALL ITEMS - be comprehensive, not conservative.`,
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${base64}`,
                },
              },
            ],
          },
        ],
        max_tokens: 2000,
      });

      const analysisText = response.choices[0]?.message?.content || "";

      try {
        // Clean the response to extract JSON
        let jsonText = analysisText.trim();

        // Find JSON boundaries
        const jsonStart = jsonText.indexOf("{");
        const jsonEnd = jsonText.lastIndexOf("}") + 1;

        if (jsonStart >= 0 && jsonEnd > jsonStart) {
          jsonText = jsonText.substring(jsonStart, jsonEnd);
        }

        const analysisData = JSON.parse(jsonText);

        // Validate the response has the expected structure
        if (!analysisData.items || !Array.isArray(analysisData.items)) {
          throw new Error("Invalid response structure");
        }

        // Process receipt items
        const processedItems = analysisData.items.map((item: any, index: number) => ({
          id: `receipt_item_${index}`,
          name: item.name || `Item ${index + 1}`,
          price: parseFloat(item.price) || 0,
          quantity: parseInt(item.quantity) || 1,
          category: item.category || "other",
          sku: item.sku || "",
          selected: true,
          splitWith: [currentUser?.id || ""],
        }));

        setReceiptItems(processedItems);
        setSelectedReceiptItems(processedItems.map((item: any) => item.id));

        // Auto-fill form with receipt data
        setTitle(`📸 ${analysisData.merchant || "Receipt"} - ${processedItems.length} items`);
        setAmount(analysisData.total?.toString() || "");
        setDescription(`Receipt from ${analysisData.merchant} with ${processedItems.length} items`);

        showBanner({
          type: "success",
          message: `Found ${processedItems.length} items. Review and select which ones to split.`,
        });
      } catch (parseError) {
        console.error("JSON Parse Error:", parseError);
        console.error("Raw response:", analysisText);

        showConfirm({
          title: "Analysis Issue",
          message: "AI response needs processing. Use demo data?",
          confirmText: "Use Demo Data",
          cancelText: "Cancel",
          onConfirm: useMockReceiptData,
        });
      }
    } catch (error) {
      console.error("Receipt analysis error:", error);
      showConfirm({
        title: "Analysis Failed",
        message: "Could not analyze receipt. Try demo data?",
        confirmText: "Use Demo Data",
        cancelText: "Cancel",
        onConfirm: useMockReceiptData,
      });
    } finally {
      setIsScanning(false);
    }
  };

  // Enhanced mock data based on the Walmart receipt - comprehensive 15 items
  const useMockReceiptData = () => {
    console.log("Using mock receipt data for demo");

    const mockItems = [
      {
        id: "item_0",
        name: "TAL 64OZ (Beverage)",
        price: 21.82,
        quantity: 1,
        category: "groceries" as ExpenseCategory,
        selected: true,
        splitWith: [currentUser?.id || ""],
      },
      {
        id: "item_1",
        name: "Blackberry",
        price: 4.94,
        quantity: 1,
        category: "groceries" as ExpenseCategory,
        selected: true,
        splitWith: [currentUser?.id || ""],
      },
      {
        id: "item_2",
        name: "Blueberries",
        price: 4.78,
        quantity: 1,
        category: "groceries" as ExpenseCategory,
        selected: true,
        splitWith: [currentUser?.id || ""],
      },
      {
        id: "item_3",
        name: "OIK PRO QT (Protein Drink)",
        price: 6.53,
        quantity: 1,
        category: "groceries" as ExpenseCategory,
        selected: true,
        splitWith: [currentUser?.id || ""],
      },
      {
        id: "item_4",
        name: "DESI WM YOG (Yogurt)",
        price: 3.98,
        quantity: 1,
        category: "groceries" as ExpenseCategory,
        selected: true,
        splitWith: [currentUser?.id || ""],
      },
      {
        id: "item_5",
        name: "Tomato Roma (2.70 lb)",
        price: 3.46,
        quantity: 1,
        category: "groceries" as ExpenseCategory,
        selected: true,
        splitWith: [currentUser?.id || ""],
      },
      {
        id: "item_6",
        name: "BRM ORG OAT (Organic Oats)",
        price: 6.28,
        quantity: 1,
        category: "groceries" as ExpenseCategory,
        selected: true,
        splitWith: [currentUser?.id || ""],
      },
      {
        id: "item_7",
        name: "Wheat Tart",
        price: 3.27,
        quantity: 1,
        category: "groceries" as ExpenseCategory,
        selected: true,
        splitWith: [currentUser?.id || ""],
      },
      {
        id: "item_8",
        name: "Red Onion (3 lbs)",
        price: 4.24,
        quantity: 1,
        category: "groceries" as ExpenseCategory,
        selected: true,
        splitWith: [currentUser?.id || ""],
      },
      {
        id: "item_9",
        name: "Red Onion (additional)",
        price: 4.24,
        quantity: 1,
        category: "groceries" as ExpenseCategory,
        selected: true,
        splitWith: [currentUser?.id || ""],
      },
      {
        id: "item_10",
        name: "Butter",
        price: 4.96,
        quantity: 1,
        category: "groceries" as ExpenseCategory,
        selected: true,
        splitWith: [currentUser?.id || ""],
      },
      {
        id: "item_11",
        name: "Foil",
        price: 13.46,
        quantity: 1,
        category: "shopping" as ExpenseCategory,
        selected: true,
        splitWith: [currentUser?.id || ""],
      },
      {
        id: "item_12",
        name: "Cheesecake",
        price: 7.98,
        quantity: 1,
        category: "food" as ExpenseCategory,
        selected: true,
        splitWith: [currentUser?.id || ""],
      },
      {
        id: "item_13",
        name: "53Q Touch Device",
        price: 18.93,
        quantity: 1,
        category: "shopping" as ExpenseCategory,
        selected: true,
        splitWith: [currentUser?.id || ""],
      },
      {
        id: "item_14",
        name: "Tray Table",
        price: 11.64,
        quantity: 1,
        category: "shopping" as ExpenseCategory,
        selected: true,
        splitWith: [currentUser?.id || ""],
      },
      {
        id: "item_15",
        name: "MS FLOORLAM (Flooring)",
        price: 17.74,
        quantity: 1,
        category: "shopping" as ExpenseCategory,
        selected: true,
        splitWith: [currentUser?.id || ""],
      },
    ];

    setReceiptItems(mockItems);
    setSelectedReceiptItems(mockItems.map((item) => item.id));
    setTitle("📸 Walmart Receipt - 16 items");
    setAmount("145.49");
    setDescription("Sample Walmart receipt with comprehensive item breakdown");
    setReceiptMode(true);

    showBanner({ type: "info", message: "Demo receipt loaded. 16 items ready for selective splitting." });
  };

  // Image picker without fixed aspect ratio
  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      showBanner({ type: "warning", message: "Please grant access to photos to scan receipts" });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false, // Remove fixed frame - allow full image
      quality: 1.0, // Higher quality for better OCR
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      setReceiptMode(true);
      await analyzeReceipt(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      showBanner({ type: "warning", message: "Please grant camera access to scan receipts" });
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: false, // Remove fixed frame - allow full capture
      quality: 1.0, // Higher quality for better OCR
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      setReceiptMode(true);
      await analyzeReceipt(result.assets[0].uri);
    }
  };

  const toggleReceiptItem = (itemId: string) => {
    setSelectedReceiptItems((prev) => (prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]));
  };

  const toggleReceiptItemSplitWith = (itemId: string, friendId: string) => {
    setReceiptItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              splitWith: item.splitWith.includes(friendId)
                ? item.splitWith.filter((id: string) => id !== friendId)
                : [...item.splitWith, friendId],
            }
          : item,
      ),
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
    >
      <View style={{ flex: 1, backgroundColor: isDark ? "#111827" : "#F3F4F6" }}>
        {/* Standardized Header */}
        <ScreenTopBar title="Split a Bill" subtitle="Add an expense and split it with friends" />

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
          {/* Split Type Selection */}
          <View
            style={{
              backgroundColor: isDark ? "#1F2937" : "#FFFFFF",
              borderRadius: 16,
              padding: 20,
              marginBottom: 20,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
              elevation: 3,
            }}
          >
            <View
              style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}
            >
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "600",
                  color: isDark ? "#FFFFFF" : "#111827",
                }}
              >
                Who are you splitting with?
              </Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Pressable
                  onPress={() => navigation.navigate("AddFriend")}
                  style={{
                    padding: 8,
                    borderRadius: 8,
                    backgroundColor: "#10B981",
                  }}
                >
                  <Ionicons name="person-add" size={16} color="white" />
                </Pressable>
                <Pressable
                  onPress={() => navigation.navigate("CreateGroup")}
                  style={{
                    padding: 8,
                    borderRadius: 8,
                    backgroundColor: "#8B5CF6",
                  }}
                >
                  <Ionicons name="add" size={16} color="white" />
                </Pressable>
                <Pressable
                  onPress={() => setShowPeoplePicker(true)}
                  style={{ padding: 8, borderRadius: 8, backgroundColor: "#3B82F6" }}
                >
                  <Ionicons name="list" size={16} color="white" />
                </Pressable>
              </View>
            </View>

            <View style={{ flexDirection: "row", gap: 12 }}>
              <Pressable
                onPress={() => setSplitType("friends")}
                style={{
                  flex: 1,
                  padding: 16,
                  borderRadius: 12,
                  borderWidth: 2,
                  borderColor: splitType === "friends" ? "#3B82F6" : "#E5E7EB",
                  backgroundColor: splitType === "friends" ? "#EBF5FF" : "transparent",
                  alignItems: "center",
                }}
              >
                <Ionicons name="people-outline" size={24} color={splitType === "friends" ? "#3B82F6" : "#6B7280"} />
                <Text
                  style={{
                    marginTop: 8,
                    fontWeight: "600",
                    color: splitType === "friends" ? "#3B82F6" : "#6B7280",
                  }}
                >
                  Individual Friends
                </Text>
                {friends.length > 0 && (
                  <Text
                    style={{
                      fontSize: 12,
                      color: "#6B7280",
                      marginTop: 4,
                    }}
                  >
                    {friends.length} friend{friends.length !== 1 ? "s" : ""}
                  </Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => setSplitType("group")}
                style={{
                  flex: 1,
                  padding: 16,
                  borderRadius: 12,
                  borderWidth: 2,
                  borderColor: splitType === "group" ? "#3B82F6" : "#E5E7EB",
                  backgroundColor: splitType === "group" ? "#EBF5FF" : "transparent",
                  alignItems: "center",
                }}
              >
                <Ionicons name="home-outline" size={24} color={splitType === "group" ? "#3B82F6" : "#6B7280"} />
                <Text
                  style={{
                    marginTop: 8,
                    fontWeight: "600",
                    color: splitType === "group" ? "#3B82F6" : "#6B7280",
                  }}
                >
                  Group
                </Text>
                {groups.length > 0 && (
                  <Text
                    style={{
                      fontSize: 12,
                      color: "#6B7280",
                      marginTop: 4,
                    }}
                  >
                    {groups.length} group{groups.length !== 1 ? "s" : ""}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>

          {/* Friend/Group Selection - Moved here right below split type */}
          {splitType === "friends" && (
            <View
              style={{
                backgroundColor: isDark ? "#1F2937" : "#FFFFFF",
                borderRadius: 16,
                padding: 20,
                marginBottom: 20,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "600",
                  color: isDark ? "#FFFFFF" : "#111827",
                  marginBottom: 16,
                }}
              >
                Select Friends ({selectedFriends.length} selected)
              </Text>

              {/* Include current user */}
              <Pressable
                onPress={() => toggleFriend(currentUser?.id || "")}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  padding: 12,
                  borderRadius: 12,
                  marginBottom: 8,
                  borderWidth: 2,
                  borderColor: selectedFriends.includes(currentUser?.id || "") ? "#3B82F6" : "#E5E7EB",
                  backgroundColor: selectedFriends.includes(currentUser?.id || "")
                    ? "#EBF5FF"
                    : isDark
                      ? "#374151"
                      : "#F9FAFB",
                }}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: selectedFriends.includes(currentUser?.id || "") ? "#3B82F6" : "#6B7280",
                    alignItems: "center",
                    justifyContent: "center",
                    marginRight: 12,
                  }}
                >
                  <Text style={{ color: "white", fontWeight: "600" }}>{currentUser?.name.charAt(0) || "Y"}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "500",
                      color: isDark ? "#FFFFFF" : "#111827",
                    }}
                  >
                    {currentUser?.name || "You"}
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: "#6B7280",
                    }}
                  >
                    {currentUser?.email || "you@email.com"}
                  </Text>
                </View>
                <Ionicons
                  name={selectedFriends.includes(currentUser?.id || "") ? "checkmark-circle" : "ellipse-outline"}
                  size={24}
                  color="#3B82F6"
                />
              </Pressable>

              {availableFriends.length > 0 ? (
                availableFriends.map((friend) => (
                  <Pressable
                    key={friend.id}
                    onPress={() => toggleFriend(friend.id)}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      padding: 12,
                      borderRadius: 12,
                      marginBottom: 8,
                      borderWidth: 2,
                      borderColor: selectedFriends.includes(friend.id) ? "#3B82F6" : "#E5E7EB",
                      backgroundColor: selectedFriends.includes(friend.id) ? "#EBF5FF" : isDark ? "#374151" : "#F9FAFB",
                    }}
                  >
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: selectedFriends.includes(friend.id) ? "#3B82F6" : "#6B7280",
                        alignItems: "center",
                        justifyContent: "center",
                        marginRight: 12,
                      }}
                    >
                      <Text style={{ color: "white", fontWeight: "600" }}>{friend.name.charAt(0)}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontSize: 16,
                          fontWeight: "500",
                          color: isDark ? "#FFFFFF" : "#111827",
                        }}
                      >
                        {friend.name}
                      </Text>
                      <Text
                        style={{
                          fontSize: 12,
                          color: "#6B7280",
                        }}
                      >
                        {friend.email}
                      </Text>
                    </View>
                    <Ionicons
                      name={selectedFriends.includes(friend.id) ? "checkmark-circle" : "ellipse-outline"}
                      size={24}
                      color="#3B82F6"
                    />
                  </Pressable>
                ))
              ) : (
                <View
                  style={{
                    padding: 20,
                    alignItems: "center",
                    backgroundColor: isDark ? "#374151" : "#F9FAFB",
                    borderRadius: 12,
                    borderWidth: 2,
                    borderColor: "#E5E7EB",
                    borderStyle: "dashed",
                  }}
                >
                  <Ionicons name="person-add-outline" size={48} color="#9CA3AF" />
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "500",
                      color: "#9CA3AF",
                      marginTop: 8,
                      textAlign: "center",
                    }}
                  >
                    No friends added yet
                  </Text>
                  <Text
                    style={{
                      fontSize: 14,
                      color: "#6B7280",
                      marginTop: 4,
                      textAlign: "center",
                    }}
                  >
                    Add friends in your profile to split expenses with them
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Group Selection with Member Inclusion */}
          {splitType === "group" && (
            <View
              style={{
                backgroundColor: isDark ? "#1F2937" : "#FFFFFF",
                borderRadius: 16,
                padding: 20,
                marginBottom: 20,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "600",
                  color: isDark ? "#FFFFFF" : "#111827",
                  marginBottom: 16,
                }}
              >
                Select Group & Members
              </Text>

              {groups.length > 0 ? (
                <View
                  style={{
                    backgroundColor: isDark ? "#374151" : "#F9FAFB",
                    borderWidth: 1,
                    borderColor: "#E5E7EB",
                    borderRadius: 12,
                    overflow: "hidden",
                    marginBottom: 16,
                  }}
                >
                  <Picker
                    selectedValue={selectedGroup}
                    onValueChange={setSelectedGroup}
                    style={{
                      color: isDark ? "#FFFFFF" : "#111827",
                      backgroundColor: "transparent",
                    }}
                    itemStyle={{
                      color: isDark ? "#FFFFFF" : "#111827",
                      backgroundColor: isDark ? "#374151" : "#F9FAFB",
                    }}
                  >
                    {groups.map((group) => (
                      <Picker.Item
                        key={group.id}
                        label={group.name}
                        value={group.id}
                        color={isDark ? "#FFFFFF" : "#111827"}
                      />
                    ))}
                  </Picker>
                </View>
              ) : (
                <View
                  style={{
                    backgroundColor: isDark ? "#374151" : "#F9FAFB",
                    borderWidth: 1,
                    borderColor: "#E5E7EB",
                    borderRadius: 12,
                    padding: 20,
                    marginBottom: 16,
                    alignItems: "center",
                  }}
                >
                  <Ionicons name="people-outline" size={48} color="#6B7280" style={{ marginBottom: 12 }} />
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "600",
                      color: isDark ? "#FFFFFF" : "#111827",
                      marginBottom: 8,
                      textAlign: "center",
                    }}
                  >
                    No Groups Available
                  </Text>
                  <Text
                    style={{
                      fontSize: 14,
                      color: "#6B7280",
                      textAlign: "center",
                      marginBottom: 16,
                    }}
                  >
                    Create a group to split expenses with multiple people
                  </Text>
                  <Pressable
                    onPress={() => navigation.navigate("CreateGroup")}
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      backgroundColor: "#3B82F6",
                      borderRadius: 8,
                    }}
                  >
                    <Text style={{ color: "white", fontWeight: "600" }}>Create Group</Text>
                  </Pressable>
                </View>
              )}

              {/* Show group members with inclusion toggle - now as pill-style */}
              {selectedGroup && groups.length > 0 && groupMembers.length > 0 && (
                <View>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "500",
                      color: isDark ? "#FFFFFF" : "#111827",
                      marginBottom: 12,
                    }}
                  >
                    Group Members ({includedMembers.length} included)
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                    {groupMembers.map((member, index) => (
                      <Pressable
                        key={member?.id || index}
                        onPress={() => toggleMemberInclusion(member?.id || "")}
                        style={{
                          paddingHorizontal: 14,
                          paddingVertical: 8,
                          borderRadius: 16,
                          marginBottom: 8,
                          backgroundColor: includedMembers.includes(member?.id || "")
                            ? "#3B82F6"
                            : isDark
                              ? "#374151"
                              : "#F9FAFB",
                          borderWidth: 1,
                          borderColor: includedMembers.includes(member?.id || "") ? "#3B82F6" : "#E5E7EB",
                          flexDirection: "row",
                          alignItems: "center",
                          marginRight: 8,
                        }}
                      >
                        <Text
                          style={{
                            color: includedMembers.includes(member?.id || "")
                              ? "white"
                              : isDark
                                ? "#FFFFFF"
                                : "#111827",
                            fontWeight: "600",
                            marginRight: 6,
                          }}
                        >
                          {member?.name?.charAt(0) || "?"}
                        </Text>
                        <Text
                          style={{
                            color: includedMembers.includes(member?.id || "")
                              ? "white"
                              : isDark
                                ? "#FFFFFF"
                                : "#111827",
                            fontWeight: "500",
                            fontSize: 14,
                          }}
                        >
                          {member?.name || "Unknown"}
                        </Text>
                        {includedMembers.includes(member?.id || "") && (
                          <Ionicons name="checkmark-circle" size={18} color="white" style={{ marginLeft: 4 }} />
                        )}
                      </Pressable>
                    ))}
                  </View>
                  <View
                    style={{
                      padding: 12,
                      backgroundColor: "#F0FDF4",
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: "#10B981",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        color: "#059669",
                        textAlign: "center",
                        fontWeight: "500",
                      }}
                    >
                      ✓ Bill will be split among {includedMembers.length} selected members
                    </Text>
                  </View>
                </View>
              )}
            </View>
          )}

          {/* Smart Receipt Scanning Card - ADDED BACK */}
          <View
            style={{
              backgroundColor: isDark ? "#1F2937" : "#FFFFFF",
              borderRadius: 16,
              padding: 20,
              marginBottom: 20,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
              elevation: 3,
            }}
          >
            <View
              style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}
            >
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "600",
                  color: isDark ? "#FFFFFF" : "#111827",
                }}
              >
                📸 Smart Receipt Scanning
              </Text>
              <View
                style={{
                  backgroundColor: "#8B5CF6",
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 12,
                }}
              >
                <Text style={{ color: "white", fontSize: 12, fontWeight: "600" }}>AI Powered</Text>
              </View>
            </View>

            <Text
              style={{
                fontSize: 14,
                color: isDark ? "#9CA3AF" : "#6B7280",
                marginBottom: 16,
                lineHeight: 20,
              }}
            >
              Take a photo of your receipt and let AI automatically extract all items, prices, and categories for easy
              splitting.
            </Text>

            <View style={{ flexDirection: "row", gap: 12 }}>
              <Pressable
                onPress={pickImage}
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: "#3B82F6",
                  alignItems: "center",
                  flexDirection: "row",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="images-outline" size={20} color="white" style={{ marginRight: 8 }} />
                <Text style={{ color: "white", fontWeight: "600" }}>Choose Photo</Text>
              </Pressable>

              <Pressable
                onPress={takePhoto}
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: "#10B981",
                  alignItems: "center",
                  flexDirection: "row",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="camera-outline" size={20} color="white" style={{ marginRight: 8 }} />
                <Text style={{ color: "white", fontWeight: "600" }}>Take Photo</Text>
              </Pressable>
            </View>

            {/* Demo button for testing */}
            <Pressable
              onPress={useMockReceiptData}
              style={{
                marginTop: 12,
                padding: 12,
                borderRadius: 12,
                backgroundColor: isDark ? "#374151" : "#F9FAFB",
                borderWidth: 1,
                borderColor: "#E5E7EB",
                alignItems: "center",
              }}
            >
              <Text
                style={{
                  color: isDark ? "#9CA3AF" : "#6B7280",
                  fontWeight: "500",
                  fontSize: 14,
                }}
              >
                🧪 Try Demo Receipt
              </Text>
            </Pressable>
          </View>

          {/* Paid By and Split Method - moved after manual entry for better UX */}
          <View
            style={{
              backgroundColor: isDark ? "#1F2937" : "#FFFFFF",
              borderRadius: 16,
              padding: 20,
              marginBottom: 20,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
              elevation: 3,
              position: "relative",
            }}
          >
            <Text
              style={{
                fontSize: 18,
                fontWeight: "600",
                color: isDark ? "#FFFFFF" : "#111827",
                marginBottom: 16,
              }}
            >
              Payment & Split Details
            </Text>

            <View style={{ flexDirection: "row", gap: 12, marginBottom: 16 }}>
              {/* Paid By Selection */}
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "500",
                    color: isDark ? "#FFFFFF" : "#111827",
                    marginBottom: 8,
                  }}
                >
                  Paid By
                </Text>
                <Pressable
                  onPress={() => setShowPayerDropdown(!showPayerDropdown)}
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: "#E5E7EB",
                    backgroundColor: isDark ? "#374151" : "#F9FAFB",
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 16,
                      color: isDark ? "#FFFFFF" : "#111827",
                    }}
                  >
                    {payerName}
                  </Text>
                  <Ionicons name="chevron-down" size={20} color={isDark ? "#9CA3AF" : "#6B7280"} />
                </Pressable>
              </View>

              {/* Split Method Selection */}
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "500",
                    color: isDark ? "#FFFFFF" : "#111827",
                    marginBottom: 8,
                  }}
                >
                  Split Method
                </Text>
                <Pressable
                  onPress={() => setShowSplitMethodDropdown(!showSplitMethodDropdown)}
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: "#E5E7EB",
                    backgroundColor: isDark ? "#374151" : "#F9FAFB",
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 16,
                      color: isDark ? "#FFFFFF" : "#111827",
                    }}
                  >
                    {getSplitMethodLabel(splitMethod)}
                  </Text>
                  <Ionicons name="chevron-down" size={20} color={isDark ? "#9CA3AF" : "#6B7280"} />
                </Pressable>
              </View>
            </View>

            {/* Split Details Section - shows when percentage or custom amount is selected */}
            {splitMethod !== "equal" && parseFloat(amount) > 0 && (
              <View
                style={{
                  backgroundColor: isDark ? "#374151" : "#F9FAFB",
                  borderRadius: 12,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: "#E5E7EB",
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: isDark ? "#FFFFFF" : "#111827",
                    marginBottom: 12,
                  }}
                >
                  {splitMethod === "percentage" ? "Split by Percentage" : "Split by Amount"}
                </Text>

                {splitMethod === "percentage" && (
                  <View>
                    <Text
                      style={{
                        fontSize: 14,
                        color: isDark ? "#9CA3AF" : "#6B7280",
                        marginBottom: 12,
                      }}
                    >
                      Total: ${parseFloat(amount).toFixed(2)} • Enter percentage for each person
                    </Text>
                    {splitters.map((memberId) => {
                      const member = allAvailablePayers.find((p) => p?.id === memberId);
                      const percentage = splitPercentages[memberId] || 0;
                      return (
                        <View key={memberId} style={{ marginBottom: 12 }}>
                          <View
                            style={{
                              flexDirection: "row",
                              justifyContent: "space-between",
                              alignItems: "center",
                              marginBottom: 8,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 14,
                                fontWeight: "500",
                                color: isDark ? "#FFFFFF" : "#111827",
                              }}
                            >
                              {member?.name || "Unknown"}
                            </Text>
                            <Text
                              style={{
                                fontSize: 14,
                                color: "#3B82F6",
                                fontWeight: "600",
                              }}
                            >
                              ${((percentage / 100) * parseFloat(amount)).toFixed(2)}
                            </Text>
                          </View>
                          <View style={{ flexDirection: "row", alignItems: "center" }}>
                            <TextInput
                              value={percentage.toString()}
                              onChangeText={(text) => {
                                const newPercentage = parseFloat(text) || 0;
                                setSplitPercentages((prev) => ({
                                  ...prev,
                                  [memberId]: newPercentage,
                                }));
                              }}
                              placeholder="0"
                              keyboardType="numeric"
                              placeholderTextColor="#9CA3AF"
                              style={{
                                flex: 1,
                                backgroundColor: isDark ? "#1F2937" : "#FFFFFF",
                                borderWidth: 1,
                                borderColor: "#E5E7EB",
                                borderRadius: 8,
                                padding: 8,
                                fontSize: 14,
                                color: isDark ? "#FFFFFF" : "#111827",
                                marginRight: 8,
                              }}
                            />
                            <Text
                              style={{
                                fontSize: 14,
                                color: isDark ? "#9CA3AF" : "#6B7280",
                                width: 30,
                              }}
                            >
                              %
                            </Text>
                          </View>
                        </View>
                      );
                    })}
                    <View
                      style={{
                        padding: 8,
                        backgroundColor: "#FEF3C7",
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: "#F59E0B",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          color: "#92400E",
                          textAlign: "center",
                        }}
                      >
                        Total:{" "}
                        {Object.values(splitPercentages)
                          .reduce((sum, p) => sum + p, 0)
                          .toFixed(1)}
                        %
                        {Object.values(splitPercentages).reduce((sum, p) => sum + p, 0) !== 100 &&
                          " (should equal 100%)"}
                      </Text>
                    </View>
                  </View>
                )}

                {splitMethod === "custom" && (
                  <View>
                    <Text
                      style={{
                        fontSize: 14,
                        color: isDark ? "#9CA3AF" : "#6B7280",
                        marginBottom: 12,
                      }}
                    >
                      Total: ${parseFloat(amount).toFixed(2)} • Enter amount for each person
                    </Text>
                    {splitters.map((memberId) => {
                      const member = allAvailablePayers.find((p) => p?.id === memberId);
                      const customAmount = splitAmounts[memberId] || 0;
                      return (
                        <View key={memberId} style={{ marginBottom: 12 }}>
                          <View
                            style={{
                              flexDirection: "row",
                              justifyContent: "space-between",
                              alignItems: "center",
                              marginBottom: 8,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 14,
                                fontWeight: "500",
                                color: isDark ? "#FFFFFF" : "#111827",
                              }}
                            >
                              {member?.name || "Unknown"}
                            </Text>
                          </View>
                          <TextInput
                            value={customAmount.toString()}
                            onChangeText={(text) => {
                              const newAmount = parseFloat(text) || 0;
                              setSplitAmounts((prev) => ({
                                ...prev,
                                [memberId]: newAmount,
                              }));
                            }}
                            placeholder="0.00"
                            keyboardType="decimal-pad"
                            placeholderTextColor="#9CA3AF"
                            style={{
                              backgroundColor: isDark ? "#1F2937" : "#FFFFFF",
                              borderWidth: 1,
                              borderColor: "#E5E7EB",
                              borderRadius: 8,
                              padding: 12,
                              fontSize: 14,
                              color: isDark ? "#FFFFFF" : "#111827",
                            }}
                          />
                        </View>
                      );
                    })}
                    <View
                      style={{
                        padding: 8,
                        backgroundColor: "#FEF3C7",
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: "#F59E0B",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          color: "#92400E",
                          textAlign: "center",
                        }}
                      >
                        Total: $
                        {Object.values(splitAmounts)
                          .reduce((sum, a) => sum + a, 0)
                          .toFixed(2)}
                        {Math.abs(Object.values(splitAmounts).reduce((sum, a) => sum + a, 0) - parseFloat(amount)) >
                          0.01 && ` (should equal $${parseFloat(amount).toFixed(2)})`}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Selection Modals - rendered at the end to ensure they're on top */}
          <PeoplePicker
            visible={showPeoplePicker}
            mode={splitType === "group" ? "groups" : "friends"}
            multi={splitType === "friends"}
            title={splitType === "group" ? "Select Group" : "Select Friends"}
            onClose={() => setShowPeoplePicker(false)}
            onSelect={({ selectedFriendIds, selectedGroupId }) => {
              if (selectedFriendIds) setSelectedFriends(selectedFriendIds);
              if (selectedGroupId) setSelectedGroup(selectedGroupId);
            }}
          />
          {showPayerDropdown && (
            <View
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: "rgba(0, 0, 0, 0.5)",
                justifyContent: "flex-end",
                zIndex: 99999,
                elevation: 20,
              }}
            >
              <Pressable
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                }}
                onPress={() => setShowPayerDropdown(false)}
              />
              <View
                style={{
                  backgroundColor: isDark ? "#374151" : "#FFFFFF",
                  borderTopLeftRadius: 20,
                  borderTopRightRadius: 20,
                  padding: 20,
                  paddingBottom: 40,
                  maxHeight: "60%",
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: -4 },
                  shadowOpacity: 0.3,
                  shadowRadius: 12,
                  elevation: 10,
                }}
              >
                <View
                  style={{
                    width: 40,
                    height: 4,
                    backgroundColor: "#D1D5DB",
                    borderRadius: 2,
                    alignSelf: "center",
                    marginBottom: 20,
                  }}
                />
                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: "600",
                    color: isDark ? "#FFFFFF" : "#111827",
                    marginBottom: 16,
                    textAlign: "center",
                  }}
                >
                  Select Who Paid
                </Text>
                <ScrollView showsVerticalScrollIndicator={false}>
                  {allAvailablePayers.map((payer) => (
                    <Pressable
                      key={payer?.id}
                      onPress={() => {
                        setSelectedPayer(payer?.id || "");
                        setShowPayerDropdown(false);
                      }}
                      style={{
                        padding: 16,
                        borderBottomWidth: 1,
                        borderBottomColor: "#E5E7EB",
                        backgroundColor: selectedPayer === payer?.id ? "#EBF5FF" : "transparent",
                        borderRadius: 8,
                        marginBottom: 4,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 16,
                          color: isDark ? "#FFFFFF" : "#111827",
                          fontWeight: selectedPayer === payer?.id ? "600" : "400",
                          textAlign: "center",
                        }}
                      >
                        {payer?.name || "Unknown"}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            </View>
          )}

          {showSplitMethodDropdown && (
            <View
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: "rgba(0, 0, 0, 0.5)",
                justifyContent: "flex-end",
                zIndex: 99999,
                elevation: 20,
              }}
            >
              <Pressable
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                }}
                onPress={() => setShowSplitMethodDropdown(false)}
              />
              <View
                style={{
                  backgroundColor: isDark ? "#374151" : "#FFFFFF",
                  borderTopLeftRadius: 20,
                  borderTopRightRadius: 20,
                  padding: 20,
                  paddingBottom: 40,
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: -4 },
                  shadowOpacity: 0.3,
                  shadowRadius: 12,
                  elevation: 10,
                }}
              >
                <View
                  style={{
                    width: 40,
                    height: 4,
                    backgroundColor: "#D1D5DB",
                    borderRadius: 2,
                    alignSelf: "center",
                    marginBottom: 20,
                  }}
                />
                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: "600",
                    color: isDark ? "#FFFFFF" : "#111827",
                    marginBottom: 16,
                    textAlign: "center",
                  }}
                >
                  Select Split Method
                </Text>
                {["equal", "percentage", "custom"].map((method) => (
                  <Pressable
                    key={method}
                    onPress={() => {
                      setSplitMethod(method as any);
                      setShowSplitMethodDropdown(false);
                    }}
                    style={{
                      padding: 16,
                      borderBottomWidth: 1,
                      borderBottomColor: "#E5E7EB",
                      backgroundColor: splitMethod === method ? "#EBF5FF" : "transparent",
                      borderRadius: 8,
                      marginBottom: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 16,
                        color: isDark ? "#FFFFFF" : "#111827",
                        fontWeight: splitMethod === method ? "600" : "400",
                        textAlign: "center",
                      }}
                    >
                      {getSplitMethodLabel(method)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {/* Receipt Preview */}
          {imageUri && (
            <View
              style={{
                backgroundColor: isDark ? "#1F2937" : "#FFFFFF",
                borderRadius: 16,
                padding: 16,
                marginBottom: 20,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: isDark ? "#FFFFFF" : "#111827",
                  marginBottom: 12,
                }}
              >
                📷 Receipt Image
              </Text>
              <Image
                source={{ uri: imageUri }}
                style={{
                  width: "100%",
                  height: 200,
                  borderRadius: 12,
                  marginBottom: 12,
                }}
                resizeMode="contain"
              />
              <Pressable
                onPress={() => {
                  setImageUri(null);
                  setReceiptMode(false);
                  setReceiptItems([]);
                  setSelectedReceiptItems([]);
                }}
                style={{
                  padding: 8,
                  borderRadius: 8,
                  backgroundColor: "#EF4444",
                  alignItems: "center",
                }}
              >
                <Text style={{ color: "white", fontWeight: "600" }}>🗑️ Remove Receipt</Text>
              </Pressable>
            </View>
          )}

          {/* AI Analysis Loading */}
          {isScanning && (
            <View
              style={{
                backgroundColor: isDark ? "#1F2937" : "#FFFFFF",
                borderRadius: 16,
                padding: 20,
                marginBottom: 20,
                alignItems: "center",
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
              <ActivityIndicator size="large" color="#3B82F6" />
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: isDark ? "#FFFFFF" : "#111827",
                  marginTop: 12,
                }}
              >
                🤖 AI Analyzing Receipt...
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  color: isDark ? "#9CA3AF" : "#6B7280",
                  marginTop: 4,
                  textAlign: "center",
                }}
              >
                Extracting all items, prices, and categories
              </Text>
            </View>
          )}

          {/* Receipt Items Selection */}
          {receiptMode && receiptItems.length > 0 && (
            <View
              style={{
                backgroundColor: isDark ? "#1F2937" : "#FFFFFF",
                borderRadius: 16,
                padding: 20,
                marginBottom: 20,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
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
                    color: isDark ? "#FFFFFF" : "#111827",
                  }}
                >
                  🛒 Select Items to Split
                </Text>
                <View style={{ alignItems: "flex-end" }}>
                  <Text
                    style={{
                      fontSize: 12,
                      color: isDark ? "#9CA3AF" : "#6B7280",
                    }}
                  >
                    {selectedReceiptItems.length}/{receiptItems.length} selected
                  </Text>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "bold",
                      color: "#3B82F6",
                    }}
                  >
                    $
                    {receiptItems
                      .filter((item) => selectedReceiptItems.includes(item.id))
                      .reduce((sum, item) => sum + item.price * item.quantity, 0)
                      .toFixed(2)}
                  </Text>
                </View>
              </View>

              {receiptItems.map((item) => (
                <View
                  key={item.id}
                  style={{
                    borderWidth: 2,
                    borderColor: selectedReceiptItems.includes(item.id) ? "#3B82F6" : "#E5E7EB",
                    borderRadius: 12,
                    padding: 16,
                    marginBottom: 12,
                    backgroundColor: selectedReceiptItems.includes(item.id)
                      ? "#EBF5FF"
                      : isDark
                        ? "#374151"
                        : "#F9FAFB",
                  }}
                >
                  <Pressable
                    onPress={() => toggleReceiptItem(item.id)}
                    style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}
                  >
                    <Ionicons
                      name={selectedReceiptItems.includes(item.id) ? "checkmark-circle" : "ellipse-outline"}
                      size={24}
                      color="#3B82F6"
                      style={{ marginRight: 12 }}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontSize: 16,
                          fontWeight: "600",
                          color: isDark ? "#FFFFFF" : "#111827",
                        }}
                      >
                        {item.name}
                      </Text>
                      <Text
                        style={{
                          fontSize: 14,
                          color: isDark ? "#9CA3AF" : "#6B7280",
                        }}
                      >
                        {item.quantity}x ${item.price.toFixed(2)} • {item.category}
                      </Text>
                    </View>
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: "600",
                        color: "#3B82F6",
                      }}
                    >
                      ${(item.price * item.quantity).toFixed(2)}
                    </Text>
                  </Pressable>

                  {/* Split With Section for selected items */}
                  {selectedReceiptItems.includes(item.id) && (
                    <View
                      style={{
                        borderTopWidth: 1,
                        borderTopColor: "#E5E7EB",
                        paddingTop: 12,
                        marginTop: 8,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: "500",
                          color: isDark ? "#FFFFFF" : "#111827",
                          marginBottom: 8,
                        }}
                      >
                        Split with:
                      </Text>

                      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                        {/* Current user */}
                        <Pressable
                          onPress={() => toggleReceiptItemSplitWith(item.id, currentUser?.id || "")}
                          style={{
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                            borderRadius: 16,
                            borderWidth: 1,
                            borderColor: item.splitWith.includes(currentUser?.id || "") ? "#3B82F6" : "#E5E7EB",
                            backgroundColor: item.splitWith.includes(currentUser?.id || "") ? "#3B82F6" : "transparent",
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: "500",
                              color: item.splitWith.includes(currentUser?.id || "") ? "white" : "#6B7280",
                            }}
                          >
                            You
                          </Text>
                        </Pressable>

                        {/* Friends */}
                        {friends.map((friend) => (
                          <Pressable
                            key={friend.id}
                            onPress={() => toggleReceiptItemSplitWith(item.id, friend.id)}
                            style={{
                              paddingHorizontal: 12,
                              paddingVertical: 6,
                              borderRadius: 16,
                              borderWidth: 1,
                              borderColor: item.splitWith.includes(friend.id) ? "#3B82F6" : "#E5E7EB",
                              backgroundColor: item.splitWith.includes(friend.id) ? "#3B82F6" : "transparent",
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 12,
                                fontWeight: "500",
                                color: item.splitWith.includes(friend.id) ? "white" : "#6B7280",
                              }}
                            >
                              {friend.name}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}

          {/* Manual Entry (shown when not in receipt mode) */}
          {!receiptMode && (
            <View
              style={{
                backgroundColor: isDark ? "#1F2937" : "#FFFFFF",
                borderRadius: 16,
                padding: 20,
                marginBottom: 20,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "600",
                  color: isDark ? "#FFFFFF" : "#111827",
                  marginBottom: 16,
                }}
              >
                ✏️ Manual Entry
              </Text>

              <TextInput
                value={title}
                onChangeText={(text) => {
                  setTitle(text);
                  if (!categoryManuallySet) setCategory(detectCategory(text));
                  if (categoryManuallySet && text === "") setCategoryManuallySet(false);
                }}
                placeholder="e.g., Groceries, Dinner, Uber, Beer"
                placeholderTextColor="#9CA3AF"
                style={{
                  backgroundColor: isDark ? "#374151" : "#F9FAFB",
                  borderWidth: 1,
                  borderColor: "#E5E7EB",
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: isDark ? "#FFFFFF" : "#111827",
                  marginBottom: 16,
                }}
              />

              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "500",
                  color: isDark ? "#FFFFFF" : "#111827",
                  marginBottom: 8,
                }}
              >
                Amount (USD)
              </Text>
              <TextInput
                value={amount}
                onChangeText={setAmount}
                placeholder="0.00"
                keyboardType="decimal-pad"
                placeholderTextColor="#9CA3AF"
                style={{
                  backgroundColor: isDark ? "#374151" : "#F9FAFB",
                  borderWidth: 1,
                  borderColor: "#E5E7EB",
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 18,
                  fontWeight: "600",
                  color: isDark ? "#FFFFFF" : "#111827",
                  marginBottom: 16,
                }}
              />

              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "500",
                  color: isDark ? "#FFFFFF" : "#111827",
                  marginBottom: 8,
                }}
              >
                Description (Optional)
              </Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Add any additional details..."
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={3}
                style={{
                  backgroundColor: isDark ? "#374151" : "#F9FAFB",
                  borderWidth: 1,
                  borderColor: "#E5E7EB",
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: isDark ? "#FFFFFF" : "#111827",
                  marginBottom: 16,
                  textAlignVertical: "top",
                }}
              />

              {/* Category Selector - Modal Bottom Sheet */}
              <Text style={{ fontSize: 16, fontWeight: "500", color: isDark ? "#FFFFFF" : "#111827", marginBottom: 8 }}>
                Category
              </Text>
              <Pressable
                style={{
                  backgroundColor: isDark ? "#374151" : "#F9FAFB",
                  borderWidth: 1,
                  borderColor: "#E5E7EB",
                  borderRadius: 12,
                  padding: 16,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 16,
                }}
                onPress={() => setCategoryModalVisible(true)}
                accessibilityRole="button"
                accessibilityLabel="Select category"
              >
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Ionicons
                    name={(CATEGORY_KEYWORDS.find((c) => c.value === category)?.icon as any) || "list"}
                    size={20}
                    color="#3B82F6"
                  />
                  <Text
                    style={{ fontSize: 16, color: isDark ? "#FFFFFF" : "#111827", marginLeft: 10, fontWeight: "500" }}
                  >
                    {CATEGORY_KEYWORDS.find((c) => c.value === category)?.label || "Select Category"}
                  </Text>
                </View>
                <Ionicons name="chevron-down" size={18} color="#888" />
              </Pressable>
              <Modal
                visible={categoryModalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setCategoryModalVisible(false)}
              >
                <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.3)", justifyContent: "flex-end" }}>
                  <View
                    style={{
                      backgroundColor: isDark ? "#1F2937" : "#fff",
                      borderTopLeftRadius: 16,
                      borderTopRightRadius: 16,
                      padding: 20,
                      maxHeight: 400,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 18,
                        fontWeight: "600",
                        marginBottom: 16,
                        color: isDark ? "#FFFFFF" : "#111827",
                      }}
                    >
                      Select Category
                    </Text>
                    <FlatList
                      data={CATEGORY_KEYWORDS}
                      keyExtractor={(item) => item.value}
                      renderItem={({ item }) => (
                        <Pressable
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            paddingVertical: 14,
                            borderBottomWidth: 1,
                            borderBottomColor: "#eee",
                            paddingHorizontal: 4,
                          }}
                          onPress={() => {
                            setCategory(item.value as ExpenseCategory);
                            setCategoryManuallySet(true);
                            setCategoryModalVisible(false);
                          }}
                          accessibilityRole="button"
                          accessibilityLabel={item.label}
                        >
                          <Ionicons name={(item.icon as any) || "list"} size={20} color="#3B82F6" />
                          <Text style={{ marginLeft: 12, fontSize: 16, color: isDark ? "#FFFFFF" : "#111827" }}>
                            {item.label}
                          </Text>
                        </Pressable>
                      )}
                    />
                    <Pressable onPress={() => setCategoryModalVisible(false)}>
                      <Text
                        style={{
                          color: "#007AFF",
                          textAlign: "center",
                          marginTop: 16,
                          fontWeight: "600",
                          fontSize: 16,
                        }}
                      >
                        Cancel
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </Modal>
            </View>
          )}

          {/* Bottom spacing */}
          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Bottom Action Buttons */}
        {!showPayerDropdown && !showSplitMethodDropdown && (
          <View
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              backgroundColor: isDark ? "#111827" : "#FFFFFF",
              paddingHorizontal: 20,
              paddingVertical: 16,
              paddingBottom: Platform.OS === "ios" ? 34 : 16,
              borderTopWidth: 1,
              borderTopColor: isDark ? "#374151" : "#E5E7EB",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: -2 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
              elevation: 5,
            }}
          >
            <View style={{ flexDirection: "row", gap: 12 }}>
              <Pressable
                onPress={() => navigation.goBack()}
                style={{
                  flex: 1,
                  padding: 16,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: isDark ? "#374151" : "#E5E7EB",
                  backgroundColor: isDark ? "#1F2937" : "#FFFFFF",
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: isDark ? "#FFFFFF" : "#111827",
                  }}
                >
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={handleSave}
                style={{
                  flex: 1,
                  padding: 16,
                  borderRadius: 12,
                  backgroundColor: "#3B82F6",
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: "white",
                  }}
                >
                  Split Bill
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
