import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useAuthStore } from "../state/useAuthStore";
import { Pressable, View, Platform } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

// Main App Screens
import DashboardScreen from "../screens/DashboardScreen";
import ExpensesScreen from "../screens/ExpensesScreen";
import ChoresScreen from "../screens/ChoresScreen";
import PersonalScreen from "../screens/PersonalScreen";
import UserProfileScreen from "../screens/UserProfileScreen";
import SplitBillScreen from "../screens/SplitBillScreen";
import AnalyticsScreen from "../screens/AnalyticsScreen";
import EnhancedCommunityScreen from "../screens/EnhancedCommunityScreen";
import RideLoggerScreen from "../screens/RideLoggerScreen";

// Missing Screen Imports
import AIChatScreen from "../screens/AIChatScreen";
import AddFriendScreen from "../screens/AddFriendScreen";
import CreateRideScreen from "../screens/CreateRideScreen";
import RideLogScreen from "../screens/RideLogScreen";
import NotificationCenterScreen from "../screens/NotificationCenterScreen";
import FriendRequestsScreen from "../screens/FriendRequestsScreen";
import SearchScreen from "../screens/SearchScreen";
import CommunityFeedScreen from "../screens/CommunityFeedScreen";
import ListingDetailScreen from "../screens/ListingDetailScreen";
import SecuritySettingsScreen from "../screens/SecuritySettingsScreen";
import AccessibilitySettingsScreen from "../screens/AccessibilitySettingsScreen";
import CommunityPreferencesScreen from "../screens/CommunityPreferencesScreen";
import ChatScreen from "../screens/ChatScreen";
import CreateListingScreen from "../screens/CreateListingScreen";
import UserGuideScreen from "../screens/UserGuideScreen";

// Detail Screens
import ExpenseDetailScreen from "../screens/ExpenseDetailScreen";
import ExpenseHistoryScreen from "../screens/ExpenseHistoryScreen";
import GroupDetailScreen from "../screens/GroupDetailScreen";
import FriendDetailScreen from "../screens/FriendDetailScreen";
import CreateGroupScreen from "../screens/CreateGroupScreen";
import EditChoreScreen from "../screens/EditChoreScreen";
import SettleUpScreen from "../screens/SettleUpScreen";
import ReceiptScanScreen from "../screens/ReceiptScanScreen";

// Utility Screens
import SettingsScreen from "../screens/SettingsScreen";
import HelpCenterScreen from "../screens/HelpCenterScreen";
import TermsOfServiceScreen from "../screens/TermsOfServiceScreen";
import CommunityGuidelinesScreen from "../screens/CommunityGuidelinesScreen";
import OnboardingChecklistScreen from "../screens/OnboardingChecklistScreen";

// Types
export type RootStackParamList = {
  MainTabs: undefined;

  // Main App Screens
  Dashboard: undefined;
  Split: undefined;
  Chores: undefined;
  PersonalFinance: { initialType?: "expense" | "income"; selectedMode?: "local" | "home" };
  Personal: undefined;
  Profile: undefined;
  SplitBill: { editExpense?: any };
  Analytics: undefined;
  Community: undefined;
  RideLogger: undefined;

  // Detail Screens
  ExpenseDetail: { expenseId: string };
  ExpenseHistory: undefined;
  GroupDetail: { groupId: string };
  FriendDetail: { friendId: string };
  CreateGroup: undefined;
  EditChore: { choreId: string };
  SettleUp: { groupId?: string; friendId?: string };
  ReceiptScan: undefined;

  // Utility Screens
  Settings: undefined;
  HelpCenter: undefined;
  TermsOfService: undefined;
  CommunityGuidelines: undefined;
  OnboardingChecklist: undefined;

  // Missing Routes (Found in navigation calls)
  AIChat: undefined;
  AddFriend: undefined;
  CreateRide: { selectedPassenger?: any; rideDescription?: string };
  RideLog: undefined;
  UserAccount: undefined;
  SecuritySettings: undefined;
  AccessibilitySettings: undefined;
  CommunityPreferences: undefined;
  NotificationCenter: undefined;
  FriendRequests: undefined;
  Chat: { otherUserId: string };
  CreateListing: undefined;
  ListingDetail: { itemType: "room" | "marketplace"; item: any };
  Search: undefined;
  CommunityFeed: undefined;
  UserProfile: { userId?: string; initialTab?: string };
  UserGuide: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();

// Bottom Tab Navigator
function MainTabNavigator() {
  const { currentUser } = useAuthStore();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          switch (route.name) {
            case "Dashboard":
              iconName = focused ? "home" : "home-outline";
              break;
            case "Split":
              iconName = focused ? "people" : "people-outline";
              break;
            case "Chores":
              iconName = focused ? "list" : "list-outline";
              break;
            case "PersonalFinance":
              iconName = focused ? "card" : "card-outline";
              break;
            case "Community":
              iconName = focused ? "people-circle" : "people-circle-outline";
              break;
            default:
              iconName = "help-outline";
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: "#3B82F6",
        tabBarInactiveTintColor: "#6B7280",
        tabBarStyle: {
          backgroundColor: "#FFFFFF",
          borderTopWidth: 1,
          borderTopColor: "#E5E7EB",
          paddingBottom: 5,
          paddingTop: 5,
          height: 60,
        },
        headerShown: false,
        tabBarShowLabel: true,
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: "Home" }} />
      <Tab.Screen name="Split" component={ExpensesScreen} options={{ title: "Split" }} />
      {/* Center Community Button - Next Generation Visually Stunning */}
      <Tab.Screen
        name="Community"
        component={EnhancedCommunityScreen}
        options={{
          title: "Community",
          tabBarButton: (props) => (
            <Pressable
              accessible
              accessibilityRole="button"
              accessibilityLabel="Open Community"
              {...props}
              style={({ pressed }) => [
                {
                  alignItems: "center",
                  justifyContent: "center",
                  width: 80,
                  height: 80,
                  borderRadius: 40,
                  marginTop: Platform.select({ ios: -20, android: -25, default: -20 }),
                  backgroundColor: "transparent",
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 8 },
                  shadowOpacity: 0.3,
                  shadowRadius: 16,
                  elevation: 12,
                },
                pressed && {
                  opacity: 0.9,
                  transform: [{ scale: 0.95 }],
                },
              ]}
            >
              {/* Outer Glow Ring */}
              <View
                style={{
                  position: "absolute",
                  width: 80,
                  height: 80,
                  borderRadius: 40,
                  backgroundColor: "transparent",
                  borderWidth: 3,
                  borderColor: "#10B981",
                  opacity: 0.3,
                }}
              />
              {/* Main Button with Gradient */}
              <LinearGradient
                colors={["#10B981", "#059669", "#047857"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  width: 70,
                  height: 70,
                  borderRadius: 35,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 4,
                  borderColor: "#FFFFFF",
                }}
              >
                <Ionicons name="people-circle" size={36} color="#FFFFFF" />
              </LinearGradient>
              {/* Inner Glow */}
              <View
                style={{
                  position: "absolute",
                  width: 60,
                  height: 60,
                  borderRadius: 30,
                  backgroundColor: "rgba(16, 185, 129, 0.2)",
                  opacity: 0.6,
                }}
              />
            </Pressable>
          ),
        }}
      />
      <Tab.Screen name="Chores" component={ChoresScreen} options={{ title: "Tasks" }} />
      <Tab.Screen name="PersonalFinance" component={PersonalScreen} options={{ title: "Finance" }} />
    </Tab.Navigator>
  );
}

// Main App Navigator
export default function AppNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="MainTabs"
      screenOptions={{
        headerShown: false,
        presentation: "modal",
      }}
    >
      {/* Main Tab Navigator */}
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />

      {/* Main App Screens */}
      <Stack.Screen name="SplitBill" component={SplitBillScreen} />
      <Stack.Screen name="Analytics" component={AnalyticsScreen} />
      <Stack.Screen name="Community" component={EnhancedCommunityScreen} />
      <Stack.Screen name="RideLogger" component={RideLoggerScreen} />

      {/* Detail Screens */}
      <Stack.Screen
        name="ExpenseDetail"
        component={ExpenseDetailScreen}
        options={{
          headerShown: true,
          title: "Expense Details",
        }}
      />
      <Stack.Screen
        name="ExpenseHistory"
        component={ExpenseHistoryScreen}
        options={{
          headerShown: true,
          title: "Expense History",
        }}
      />
      <Stack.Screen
        name="GroupDetail"
        component={GroupDetailScreen}
        options={{
          headerShown: true,
          title: "Group Details",
        }}
      />
      <Stack.Screen
        name="FriendDetail"
        component={FriendDetailScreen}
        options={{
          headerShown: true,
          title: "Friend Details",
        }}
      />
      <Stack.Screen
        name="CreateGroup"
        component={CreateGroupScreen}
        options={{
          headerShown: true,
          title: "Create Group",
        }}
      />
      <Stack.Screen
        name="EditChore"
        component={EditChoreScreen}
        options={{
          headerShown: true,
          title: "Edit Task",
        }}
      />
      <Stack.Screen
        name="SettleUp"
        component={SettleUpScreen}
        options={{
          headerShown: true,
          title: "Settle Up",
        }}
      />
      <Stack.Screen
        name="ReceiptScan"
        component={ReceiptScanScreen}
        options={{
          headerShown: true,
          title: "Scan Receipt",
        }}
      />

      {/* Utility Screens */}
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          headerShown: true,
          title: "Settings",
        }}
      />
      <Stack.Screen
        name="HelpCenter"
        component={HelpCenterScreen}
        options={{
          headerShown: true,
          title: "Help Center",
        }}
      />
      <Stack.Screen
        name="TermsOfService"
        component={TermsOfServiceScreen}
        options={{
          headerShown: true,
          title: "Legal Information",
        }}
      />
      <Stack.Screen
        name="CommunityGuidelines"
        component={CommunityGuidelinesScreen}
        options={{
          headerShown: true,
          title: "Community Guidelines",
        }}
      />
      <Stack.Screen
        name="OnboardingChecklist"
        component={OnboardingChecklistScreen}
        options={{
          headerShown: true,
          title: "Onboarding Checklist",
        }}
      />

      {/* Missing Screen Routes */}
      <Stack.Screen
        name="AIChat"
        component={AIChatScreen}
        options={{
          headerShown: true,
          title: "AI Chat",
        }}
      />
      <Stack.Screen
        name="AddFriend"
        component={AddFriendScreen}
        options={{
          headerShown: true,
          title: "Add Friend",
        }}
      />
      <Stack.Screen
        name="CreateRide"
        component={CreateRideScreen}
        options={{
          headerShown: true,
          title: "Create Ride",
        }}
      />
      <Stack.Screen
        name="RideLog"
        component={RideLogScreen}
        options={{
          headerShown: true,
          title: "Ride Log",
        }}
      />
      <Stack.Screen
        name="NotificationCenter"
        component={NotificationCenterScreen}
        options={{
          headerShown: true,
          title: "Notifications",
        }}
      />
      <Stack.Screen
        name="FriendRequests"
        component={FriendRequestsScreen}
        options={{
          headerShown: true,
          title: "Friend Requests",
        }}
      />
      <Stack.Screen
        name="Search"
        component={SearchScreen}
        options={{
          headerShown: true,
          title: "Search",
        }}
      />
      <Stack.Screen
        name="CommunityFeed"
        component={CommunityFeedScreen}
        options={{
          headerShown: true,
          title: "Community Feed",
        }}
      />
      <Stack.Screen
        name="ListingDetail"
        component={ListingDetailScreen}
        options={{
          headerShown: true,
          title: "Listing Details",
        }}
      />
      <Stack.Screen
        name="SecuritySettings"
        component={SecuritySettingsScreen}
        options={{
          headerShown: true,
          title: "Security Settings",
        }}
      />
      <Stack.Screen
        name="AccessibilitySettings"
        component={AccessibilitySettingsScreen}
        options={{
          headerShown: true,
          title: "Accessibility Settings",
        }}
      />
      <Stack.Screen
        name="CommunityPreferences"
        component={CommunityPreferencesScreen}
        options={{
          headerShown: true,
          title: "Community Preferences",
        }}
      />

      {/* Additional Missing Screens */}
      <Stack.Screen
        name="Chat"
        component={ChatScreen}
        options={{
          headerShown: true,
          title: "Chat",
        }}
      />
      <Stack.Screen
        name="CreateListing"
        component={CreateListingScreen}
        options={{
          headerShown: true,
          title: "Create Listing",
        }}
      />
      <Stack.Screen
        name="UserProfile"
        component={UserProfileScreen}
        options={{
          headerShown: true,
          title: "User Profile",
        }}
      />
      <Stack.Screen
        name="UserGuide"
        component={UserGuideScreen}
        options={{
          headerShown: false,
          title: "User Guide",
        }}
      />
    </Stack.Navigator>
  );
}
