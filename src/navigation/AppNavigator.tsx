import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { View, Text, Pressable, Platform } from "react-native";
import { useTheme } from "../context/ThemeContext";
import { LinearGradient } from "expo-linear-gradient";
import { useAuthStore } from '../state/useAuthStore';
import { useExpenseStore } from '../state/useExpenseStore';

// Main App Screens
import DashboardScreen from "../screens/DashboardScreen";
import ExpensesScreen from "../screens/ExpensesScreen";
import ChoresScreen from "../screens/ChoresScreen";
import PersonalScreen from "../screens/PersonalScreen";
import EnhancedCommunityScreen from "../screens/EnhancedCommunityScreen";
import SettingsScreen from "../screens/SettingsScreen";
import UserGuideScreen from "../screens/UserGuideScreen";
import UserProfileScreen from "../screens/UserProfileScreen";
import NotificationCenterScreen from "../screens/NotificationCenterScreen";
import HelpCenterScreen from "../screens/HelpCenterScreen";
import CommunityGuidelinesScreen from "../screens/CommunityGuidelinesScreen";
import CommunityPreferencesScreen from "../screens/CommunityPreferencesScreen";
import EnhancedAIChatScreen from "../screens/EnhancedAIChatScreen";
import CurrencySelectionScreen from "../screens/CurrencySelectionScreen";
import UniversalReceiptScanScreen from "../screens/UniversalReceiptScanScreen";
import BillchopCreateScreen from "../screens/BillchopCreateScreen";
import ChoreCreateScreen from "../screens/ChoreCreateScreen";
import SettleUpScreen from "../screens/SettleUpScreen";
import AnalyticsScreen from "../screens/AnalyticsScreen";
import SmartInsightsScreen from "../screens/SmartInsightsScreen";
import CreateRideScreen from "../screens/CreateRideScreen";
import AddFriendScreen from "../screens/AddFriendScreen";
import CreateGroupScreen from "../screens/CreateGroupScreen";
import WelcomeOnboardingScreen from "../screens/WelcomeOnboardingScreen";
import UnifiedLoginScreen from "../screens/UnifiedLoginScreen";
import MyPostsScreen from "../screens/MyPostsScreen";
import MyListingsScreen from "../screens/MyListingsScreen";
import SearchScreen from "../screens/SearchScreen";
import BudgetManagerModal from "../screens/BudgetManagerModal";
import GoalManagerModal from "../screens/GoalManagerModal";

// ExpensesScreen Ecosystem - Detail Screens
import ExpenseDetailScreen from "../screens/ExpenseDetailScreen";
import GroupDetailScreen from "../screens/GroupDetailScreen";
import FriendDetailScreen from "../screens/FriendDetailScreen";
import FriendRequestsScreen from "../screens/FriendRequestsScreen";
import UserAccountScreen from "../screens/UserAccountScreen";
import SecuritySettingsScreen from "../screens/SecuritySettingsScreen";
import AccessibilitySettingsScreen from "../screens/AccessibilitySettingsScreen";
import RideLoggerScreen from "../screens/RideLoggerScreen";
// Removed redundant RideLogScreen
import RideshareHistoryScreen from "../screens/RideshareHistoryScreen";

// Community Detail Screens
import PostDetailScreen from "../screens/details/PostDetailScreen";
import MarketplaceItemDetailScreen from "../screens/details/MarketplaceItemDetailScreen";
import RoomListingDetailScreen from "../screens/details/RoomListingDetailScreen";
import RoommateSearchDetailScreen from "../screens/details/RoommateSearchDetailScreen";
import EventDetailScreen from "../screens/details/EventDetailScreen";

// NEWLY WIRED SCREENS (Option B - Critical Features)
import EditChoreScreen from "../screens/EditChoreScreen";
import ChatScreen from "../screens/ChatScreen";
import OnboardingChecklistScreen from "../screens/OnboardingChecklistScreen";
import TermsOfServiceScreen from "../screens/TermsOfServiceScreen";
import CreateListingScreen from "../screens/CreateListingScreen";
import ExpenseHistoryScreen from "../screens/ExpenseHistoryScreen";
import LeaderboardScreen from "../screens/LeaderboardScreen";
import SettlementConfirmationScreen from "../screens/SettlementConfirmationScreen";
import BillRemindersScreen from "../screens/BillRemindersScreen";

// Types
import { RootStackParamList } from "../types";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();

// Custom FC Icon Component for Finora Community
const FinoraCommunityIcon = ({ size = 24, color = "#FFFFFF" }: { size?: number; color?: string }) => (
  <View style={{ alignItems: 'center', justifyContent: 'center' }}>
    {/* FC Shield Design */}
    <View style={{
      width: size * 0.8,
      height: size * 0.9,
      backgroundColor: 'transparent',
      position: 'relative',
    }}>
      {/* Shield Background */}
      <View style={{
        width: size * 0.8,
        height: size * 0.9,
        backgroundColor: color,
        borderRadius: size * 0.1,
        borderTopLeftRadius: size * 0.4,
        borderTopRightRadius: size * 0.4,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        {/* FC Text */}
        <Text style={{
          color: color === '#FFFFFF' ? '#8B5CF6' : '#FFFFFF',
          fontSize: size * 0.4,
          fontWeight: '900',
          letterSpacing: -0.5,
        }}>
          FC
        </Text>
      </View>
      
      {/* Shield Highlight */}
      <View style={{
        position: 'absolute',
        top: size * 0.05,
        left: size * 0.05,
        width: size * 0.2,
        height: size * 0.2,
        backgroundColor: 'rgba(255,255,255,0.3)',
        borderRadius: size * 0.1,
      }} />
    </View>
  </View>
);

// Custom Tab Navigator with Theme Support and Standout Community Button
function MainTabNavigator() {
  const { isDark } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          switch (route.name) {
            case "Dashboard":
              iconName = focused ? "home" : "home-outline";
              break;
            case "Billchop":
              iconName = focused ? "git-branch" : "git-branch-outline";
              break;
            case "Chores":
              iconName = focused ? "checkbox" : "checkbox-outline";
              break;
            case "PersonalFinance":
              iconName = focused ? "trending-up" : "trending-up-outline";
              break;
            case "Community":
              // Community uses custom tabBarButton, so no icon needed
              return null;
            default:
              iconName = "help-outline";
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: "#60A5FA", // Light blue to match TopBar gradient
        tabBarInactiveTintColor: isDark ? "#9CA3AF" : "#6B7280",
        tabBarStyle: {
          backgroundColor: isDark ? "#1F2937" : "#FFFFFF",
          borderTopWidth: 1,
          borderTopColor: isDark ? "#374151" : "#E5E7EB",
          paddingBottom: 8,
          paddingTop: 8,
          height: 70,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: isDark ? 0.3 : 0.1,
          shadowRadius: 8,
          elevation: 8,
          // Ensure proper alignment of tab labels
          justifyContent: 'space-between',
        },
        headerShown: false,
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600', // Increased from '500' for better readability
          marginTop: 4,
          fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : 'sans-serif-medium',
          letterSpacing: 0.2, // Added letter spacing for elegance
          textAlign: 'center', // Ensure center alignment
          width: '100%', // Full width for proper centering
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: "Home" }} />
      <Tab.Screen name="Billchop" component={ExpensesScreen} options={{ title: "Billchop" }} />
      
      {/* Center Community Button - Finora Community FC */}
      <Tab.Screen
        name="Community"
        component={EnhancedCommunityScreen}
        options={{
          title: "Community",
          tabBarButton: (props) => (
            <Pressable
              accessible
              accessibilityRole="button"
              accessibilityLabel="Open Finora Community"
              {...props}
              style={({ pressed }) => [
                {
                  alignItems: "center",
                  justifyContent: "center",
                  width: 70, // Reduced from 80 to prevent overlap
                  height: 70, // Reduced from 80 to prevent overlap
                  borderRadius: 35,
                  marginTop: Platform.select({ ios: -15, android: -20, default: -15 }), // Reduced protrusion
                  backgroundColor: "transparent",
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
                  width: 70, // Reduced to match button size
                  height: 70, // Reduced to match button size
                  borderRadius: 35,
                  backgroundColor: "transparent",
                  borderWidth: 3,
                  borderColor: "#60A5FA", // Light blue to match TopBar gradient
                  opacity: 0.3,
                }}
              />
              
              {/* Main Button with Gradient */}
              <LinearGradient
                colors={["#60A5FA", "#A78BFA"]} // Light blue to light purple to match TopBar
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  width: 56, // Reduced from 64 to match new button size
                  height: 56, // Reduced from 64 to match new button size
                  borderRadius: 28,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 3,
                  borderColor: "#FFFFFF",
                  shadowColor: "#60A5FA", // Light blue to match TopBar gradient
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.4,
                  shadowRadius: 8,
                  elevation: 6,
                }}
              >
                {/* Custom FC Icon */}
                <FinoraCommunityIcon size={28} color="#FFFFFF" />
              </LinearGradient>
              
              {/* Finora Text Below */}
              <Text style={{
                position: 'absolute',
                bottom: -18, // Adjusted for smaller button
                fontSize: 9, // Slightly smaller for better proportion
                fontWeight: '700',
                color: '#60A5FA', // Light blue to match TopBar gradient
                textAlign: 'center',
                width: 70, // Match button width
                fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : 'sans-serif-bold',
                letterSpacing: 0.5, // Added letter spacing for elegance
              }}>
                FINORA
              </Text>
            </Pressable>
          ),
        }}
      />
      
      <Tab.Screen name="Chores" component={ChoresScreen} options={{ title: "Chores" }} />
      <Tab.Screen name="PersonalFinance" component={PersonalScreen} options={{ title: "Finance" }} />
    </Tab.Navigator>
  );
}

// ULTIMATE NUCLEAR OPTION: Main App Navigator - completely static without problematic components
export default function AppNavigator() {
  const { isAuthenticated, currentUser, isLoading, attemptAutoLogin, isAutoLoginEnabled } = useAuthStore();
  const [booting, setBooting] = React.useState(true);

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const enabled = await isAutoLoginEnabled();
        if (enabled && !isAuthenticated && !currentUser) {
          await attemptAutoLogin();
        }
      } finally {
        if (mounted) setBooting(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  // Ensure core data subscriptions are active as soon as user is authenticated
  React.useEffect(() => {
    if (!booting && isAuthenticated && currentUser?.id) {
      try {
        const es = useExpenseStore.getState();
        es.subscribeCoreData(currentUser.id);
        es.reconcileLocalData(currentUser.id);
        // Defensive initial loads for critical entities that sometimes lag
        es.loadGroupsFromFirebase(currentUser.id);
        es.loadPersonalExpensesFromFirebase(currentUser.id);
        es.loadBudgetsFromFirebase(currentUser.id);
      } catch (e) {
        console.warn('⚠️ Failed to prime core data on startup:', e);
      }
    }
  }, [booting, isAuthenticated, currentUser?.id]);

  if (booting) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>Loading...</Text>
      </View>
    );
  }

  return (
    <Stack.Navigator
      initialRouteName={isAuthenticated ? "MainTabs" : "UnifiedLogin"}
      screenOptions={{
        headerShown: false,
        presentation: "modal",
      }}
    >
      {/* Main Tab Navigator */}
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />

      {/* Main App Screens */}
      <Stack.Screen 
        name="BillchopCreate" 
        component={BillchopCreateScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen 
        name="ChoreCreate" 
        component={ChoreCreateScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen 
        name="SettleUp" 
        component={SettleUpScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen name="Analytics" component={AnalyticsScreen} />
      <Stack.Screen name="SmartInsights" component={SmartInsightsScreen} />
      <Stack.Screen name="Community" component={EnhancedCommunityScreen} />
      <Stack.Screen name="Chores" component={ChoresScreen} />
      <Stack.Screen name="PersonalFinance" component={PersonalScreen} />

      {/* ExpensesScreen Ecosystem - Detail Screens */}
      <Stack.Screen
        name="ExpenseDetail"
        component={ExpenseDetailScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="GroupDetail"
        component={GroupDetailScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="FriendDetail"
        component={FriendDetailScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="CreateGroup"
        component={CreateGroupScreen}
        options={{
          headerShown: false, // Use custom TopBar instead
        }}
      />
      <Stack.Screen
        name="FriendRequests"
        component={FriendRequestsScreen}
        options={{
          headerShown: false,
        }}
      />

      {/* Community Detail Screens */}
      <Stack.Screen
        name="PostDetail"
        component={PostDetailScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="MarketplaceItemDetail"
        component={MarketplaceItemDetailScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="RoomListingDetail"
        component={RoomListingDetailScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="RoommateSearchDetail"
        component={RoommateSearchDetailScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="EventDetail"
        component={EventDetailScreen}
        options={{
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="ReceiptScan"
        component={UniversalReceiptScanScreen}
        options={{
          headerShown: false, // Use custom TopBar instead
        }}
      />

      {/* Utility Screens */}
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          headerShown: false,
        }}
      />


      <Stack.Screen
        name="AddFriend"
        component={AddFriendScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="UserAccount"
        component={UserAccountScreen}
        options={{
          headerShown: true,
          title: "Account Settings",
        }}
      />
      <Stack.Screen
        name="SecuritySettings"
        component={SecuritySettingsScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="AccessibilitySettings"
        component={AccessibilitySettingsScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="RideLogger"
        component={RideLoggerScreen}
        options={{
          headerShown: false,
        }}
      />
      
      <Stack.Screen
        name="RideshareHistory"
        component={RideshareHistoryScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="RiderManager"
        component={require('../screens/RiderManagerScreen').default}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="RideDetails"
        component={require('../screens/RideDetailsScreen').default}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="CreateRide"
        component={CreateRideScreen}
        options={{
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="NotificationCenter"
        component={NotificationCenterScreen}
        options={{
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="Search"
        component={SearchScreen}
        options={{
          headerShown: false,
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
      
      <Stack.Screen
        name="HelpCenter"
        component={HelpCenterScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="CommunityGuidelines"
        component={CommunityGuidelinesScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="CommunityPreferences"
        component={CommunityPreferencesScreen}
        options={{
          headerShown: false,
        }}
      />
      
      <Stack.Screen
        name="AIChat"
        component={EnhancedAIChatScreen}
        options={{
          headerShown: false,
          title: "AI Financial Coach",
        }}
      />
      
      <Stack.Screen
        name="CurrencySelection"
        component={CurrencySelectionScreen}
        options={{
          headerShown: true,
          title: "Currency Selection",
        }}
      />
      
      <Stack.Screen
        name="MyPosts"
        component={MyPostsScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="MyListings"
        component={MyListingsScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="WelcomeOnboarding"
        component={WelcomeOnboardingScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="UnifiedLogin"
        component={UnifiedLoginScreen}
        options={{
          headerShown: false,
        }}
      />
      
      {/* Budget and Goal Management Screens */}
      <Stack.Screen
        name="BudgetManager"
        component={BudgetManagerModal}
        options={{
          headerShown: true,
          title: "Budget Manager",
          presentation: "modal",
        }}
      />
      <Stack.Screen
        name="GoalManager"
        component={GoalManagerModal}
        options={{
          headerShown: true,
          title: "Goal Manager",
          presentation: "modal",
        }}
      />

      {/* ===== NEWLY WIRED SCREENS (Option B - Critical Features) ===== */}
      
      {/* Chore Management */}
      <Stack.Screen
        name="EditChore"
        component={EditChoreScreen}
        options={{
          headerShown: false,
          presentation: "modal",
        }}
      />
      
      {/* Communication - One-on-one Chat */}
      <Stack.Screen
        name="Chat"
        component={ChatScreen}
        options={{
          headerShown: false,
        }}
      />
      
      {/* Onboarding - Post-signup Checklist */}
      <Stack.Screen
        name="OnboardingChecklist"
        component={OnboardingChecklistScreen}
        options={{
          headerShown: false,
        }}
      />
      
      {/* Legal - Terms & Privacy */}
      <Stack.Screen
        name="TermsOfService"
        component={TermsOfServiceScreen}
        options={{
          headerShown: false,
        }}
      />
      
      {/* Community - Create Listings (Marketplace/Room) */}
      <Stack.Screen
        name="CreateListing"
        component={CreateListingScreen}
        options={{
          headerShown: false,
          presentation: "modal",
        }}
      />
      
      {/* Split Expenses - Transaction History with Search/Filter */}
      <Stack.Screen
        name="ExpenseHistory"
        component={ExpenseHistoryScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="Leaderboard"
        component={LeaderboardScreen}
        options={{
          headerShown: false,
        }}
      />
      
      {/* Settlement Confirmation - NEW */}
      <Stack.Screen
        name="SettlementConfirmation"
        component={SettlementConfirmationScreen}
        options={{
          headerShown: false,
          presentation: "modal",
        }}
      />
      
      {/* Bill Reminders Screen */}
      <Stack.Screen
        name="BillReminders"
        component={BillRemindersScreen}
        options={{
          headerShown: false,
        }}
      />
      
    </Stack.Navigator>
  );
}
