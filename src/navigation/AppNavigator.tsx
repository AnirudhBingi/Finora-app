import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '../state/useUserStore';
import { useTheme } from '../context/ThemeContext';

// Screens
import DashboardScreen from '../screens/DashboardScreen';
import ExpensesScreen from '../screens/ExpensesScreen';
import ChoresScreen from '../screens/ChoresScreen';
import PersonalScreen from '../screens/PersonalScreen';
import ProfileScreen from '../screens/ProfileScreen';
import SplitBillScreen from '../screens/SplitBillScreen';
import AnalyticsScreen from '../screens/AnalyticsScreen';
import ExpenseHistoryScreen from '../screens/ExpenseHistoryScreen';
import AddFriendScreen from '../screens/AddFriendScreen';
import CreateGroupScreen from '../screens/CreateGroupScreen';
import EditChoreScreen from '../screens/EditChoreScreen';
import GroupDetailScreen from '../screens/GroupDetailScreen';
import SettingsScreen from '../screens/SettingsScreen';

import BudgetManagerModal from '../screens/BudgetManagerModal';
import GoalManagerModal from '../screens/GoalManagerModal';
import CreateRideScreen from '../screens/CreateRideScreen';
import RideLogScreen from '../screens/RideLogScreen';
import RideLoggerScreen from '../screens/RideLoggerScreen';
import RideshareHistoryScreen from '../screens/RideshareHistoryScreen';
import PaymentMethodsScreen from '../screens/PaymentMethodsScreen';
import AIChatScreen from '../screens/AIChatScreen';
import SettleUpScreen from '../screens/SettleUpScreen';
import ExpenseDetailScreen from '../screens/ExpenseDetailScreen';
import FriendDetailScreen from '../screens/FriendDetailScreen';
import CurrencySelectionScreen from '../screens/CurrencySelectionScreen';
import ReceiptScanScreen from '../screens/ReceiptScanScreen';

import FriendRequestsScreen from '../screens/FriendRequestsScreen';
import FloatingAIButton from '../components/FloatingAIButton';
import CommunityFeedScreen from '../screens/CommunityFeedScreen';
import UserProfileScreen from '../screens/UserProfileScreen';
import OnboardingChecklistScreen from '../screens/OnboardingChecklistScreen';
import ChatScreen from '../screens/ChatScreen';
import CreateListingScreen from '../screens/CreateListingScreen';
import NotificationCenterScreen from '../screens/NotificationCenterScreen';
import SecuritySettingsScreen from '../screens/SecuritySettingsScreen';
import AccessibilitySettingsScreen from '../screens/AccessibilitySettingsScreen';
import CommunityPreferencesScreen from '../screens/CommunityPreferencesScreen';
import HelpCenterScreen from '../screens/HelpCenterScreen';
import PrivacyPolicyScreen from '../screens/PrivacyPolicyScreen';
import TermsScreen from '../screens/TermsScreen';
import CommunityGuidelinesScreen from '../screens/CommunityGuidelinesScreen';
import MyListingsScreen from '../screens/MyListingsScreen';
import MyPostsScreen from '../screens/MyPostsScreen';
import ListingDetailScreen from '../screens/ListingDetailScreen';
import SearchScreen from '../screens/SearchScreen';
import UserAccountScreen from '../screens/UserAccountScreen';
import { PersonalExpense, Budget, FinancialGoal, Expense } from '../types';

export type RootStackParamList = {
  MainTabs: undefined;
  SplitBill: { editExpense?: Expense };

  Analytics: undefined;
  ExpenseHistory: undefined;
  AddFriend: undefined;
  CreateGroup: undefined;

  EditChore: { choreId: string };
  GroupDetail: { groupId: string };
  Settings: undefined;

  BudgetManager: { selectedMode?: 'local' | 'home'; budgetId?: string; prefill?: Budget };
  GoalManager: { selectedMode?: 'local' | 'home'; goalId?: string; prefill?: FinancialGoal };
  CreateRide: { selectedPassenger?: string; rideDescription?: string };
  RideLog: undefined;
  RideLogger: undefined;
  RideshareHistory: undefined;
  PaymentMethods: undefined;
  AIChat: undefined;
  SettleUp: { groupId?: string; friendId?: string };
  ExpenseDetail: { expenseId: string };
  FriendDetail: { friendId: string };
  CurrencySelection: undefined;
  ReceiptScan: undefined;

  FriendRequests: undefined;
  Community: undefined;
  CommunityFeed: undefined;
  UserProfile: { userId?: string; initialTab?: 'overview' | 'activity' | 'listings' };
  OnboardingChecklist: undefined;
  Chat: { chatId?: string; otherUserId?: string };
  CreateListing: undefined;
  NotificationCenter: undefined;
  ListingDetail: { itemType: 'marketplace' | 'room'; item: any };
  Search: undefined;
  SecuritySettings: undefined;
  AccessibilitySettings: undefined;
  CommunityPreferences: undefined;
  HelpCenter: undefined;
  PrivacyPolicy: undefined;
  Terms: undefined;
  CommunityGuidelines: undefined;
  MyListings: undefined;
  MyPosts: undefined;
  UserAccount: undefined;
  
  // Add missing routes
  PersonalFinance: { initialType?: 'expense' | 'income'; selectedMode?: 'local' | 'home' };
  CreatePersonalBudget: undefined;
  CreatePersonalGoal: undefined;
  Personal: undefined;
  Split: undefined;
  Profile: undefined;
  Login: undefined;
  Signup: undefined;
};

export type TabParamList = {
  Dashboard: undefined;
  Split: undefined;
  Chores: undefined;
  Community: undefined;
  Personal: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

function MainTabs() {
  const { settings } = useUserStore();
  const isDark = settings?.theme === 'dark' || false;
  const { colors } = useTheme();

  const CommunityTabButton = ({ accessibilityState, onPress }: any) => {
    const focused = accessibilityState?.selected;
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.9}
        style={{ top: -22, alignSelf: 'center' }}
      >
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: focused ? colors.primary : colors.secondary,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#000',
            shadowOpacity: 0.25,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 4 },
            elevation: 6,
            borderWidth: focused ? 0 : 1,
            borderColor: colors.border,
          }}
        >
          <Ionicons
            name={focused ? 'people' : 'people-outline'}
            size={28}
            color={colors.textInverse}
          />
        </View>
      </TouchableOpacity>
    );
  };
  
  return (
    <>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            let iconName: keyof typeof Ionicons.glyphMap = 'home-outline'; // Default fallback

            if (route.name === 'Dashboard') {
              iconName = focused ? 'home' : 'home-outline';
            } else if (route.name === 'Split') {
              iconName = focused ? 'people' : 'people-outline';
            } else if (route.name === 'Chores') {
              iconName = focused ? 'checkmark-circle' : 'checkmark-circle-outline';
            } else if (route.name === 'Community') {
              iconName = focused ? 'people-circle' : 'people-circle-outline';
            } else if (route.name === 'Personal') {
              iconName = focused ? 'wallet' : 'wallet-outline';
            }

            return <Ionicons name={iconName} size={size} color={color} />;
          },
          tabBarActiveTintColor: '#3B82F6',
          tabBarInactiveTintColor: isDark ? '#9CA3AF' : '#6B7280',
          tabBarStyle: {
            backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            borderTopColor: isDark ? '#374151' : '#E5E7EB',
            paddingTop: 6,
            paddingBottom: 10,
            height: 92,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '500',
          },
          headerShown: false,
        })}
      >
        <Tab.Screen name="Dashboard" component={DashboardScreen} />
        <Tab.Screen name="Split" component={ExpensesScreen} />
        <Tab.Screen 
          name="Community" 
          component={CommunityFeedScreen}
          options={{
            tabBarButton: (props) => <CommunityTabButton {...props} />,
            tabBarLabel: () => null,
          }}
        />
        <Tab.Screen name="Chores" component={ChoresScreen} />
        <Tab.Screen name="Personal" component={PersonalScreen} />
      </Tab.Navigator>
      <FloatingAIButton />
    </>
  );
}

export default function AppNavigator() {
  const { settings } = useUserStore();
  
  // Safely access settings with fallbacks
  const isDark = settings?.theme === 'dark' || false;
  
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
        },
        headerTintColor: isDark ? '#FFFFFF' : '#111827',
        headerTitleStyle: {
          fontWeight: '600',
        },
      }}
    >
      <Stack.Screen 
        name="MainTabs" 
        component={MainTabs} 
        options={{ headerShown: false }}
      />
      <Stack.Screen 
        name="SplitBill" 
        component={SplitBillScreen}
        options={{ 
          title: 'Split Bill',
          headerShown: true
        }}
      />

      <Stack.Screen 
        name="Analytics" 
        component={AnalyticsScreen}
        options={{ 
          title: 'Smart Analytics',
          headerShown: true
        }}
      />
      <Stack.Screen 
        name="ExpenseHistory" 
        component={ExpenseHistoryScreen}
        options={{ 
          title: 'Expense History',
          headerShown: true
        }}
      />
      <Stack.Screen 
        name="AddFriend" 
        component={AddFriendScreen}
        options={{ 
          title: 'Add Friend',
          headerShown: true
        }}
      />
      <Stack.Screen 
        name="CreateGroup" 
        component={CreateGroupScreen}
        options={{ 
          title: 'Create Group',
          headerShown: true
        }}
      />
      {/* AddChoreScreen removed - now using AddChoreModal instead */}
      <Stack.Screen 
        name="EditChore" 
        component={EditChoreScreen}
        options={{ 
          title: 'Edit Chore',
          presentation: 'formSheet',
          sheetAllowedDetents: [0.8, 1.0],
          gestureEnabled: true
        }}
      />
      <Stack.Screen 
        name="GroupDetail" 
        component={GroupDetailScreen}
        options={{ title: 'Group Details' }}
      />
      <Stack.Screen 
        name="Settings" 
        component={SettingsScreen}
        options={{ 
          headerShown: false
        }}
      />


      <Stack.Screen 
        name="BudgetManager" 
        component={BudgetManagerModal}
        options={{ 
          title: 'Budget Manager',
          presentation: 'formSheet',
          sheetAllowedDetents: [0.7, 1.0]
        }}
      />
      <Stack.Screen 
        name="GoalManager" 
        component={GoalManagerModal}
        options={{ 
          title: 'Goal Manager',
          presentation: 'formSheet',
          sheetAllowedDetents: [0.8, 1.0]
        }}
      />
      <Stack.Screen 
        name="CreateRide" 
        component={CreateRideScreen}
        options={{ 
          title: 'Log Ride',
          headerShown: false
        }}
      />
      <Stack.Screen 
        name="RideLog" 
        component={RideLogScreen}
        options={{ 
          title: 'Ride History',
          headerShown: false
        }}
      />
      <Stack.Screen 
        name="AIChat" 
        component={AIChatScreen}
        options={{ 
          title: 'AI Assistant',
          headerShown: false
        }}
      />
      <Stack.Screen 
        name="SettleUp" 
        component={SettleUpScreen}
        options={{ title: 'Settle Up' }}
      />
      <Stack.Screen 
        name="ExpenseDetail" 
        component={ExpenseDetailScreen}
        options={{ title: 'Expense Details' }}
      />
      <Stack.Screen 
        name="FriendDetail" 
        component={FriendDetailScreen}
        options={{ title: 'Friend Details' }}
      />
      <Stack.Screen 
        name="CurrencySelection" 
        component={CurrencySelectionScreen}
        options={{ title: 'Select Currency' }}
      />
      <Stack.Screen 
        name="ReceiptScan" 
        component={ReceiptScanScreen}
        options={{ title: 'Scan Receipt' }}
      />

      <Stack.Screen 
        name="RideLogger" 
        component={RideLoggerScreen}
        options={{ 
          title: 'RideLogger Pro',
          headerShown: false
        }}
      />
      <Stack.Screen 
        name="PaymentMethods" 
        component={PaymentMethodsScreen}
        options={{ 
          title: 'Payment Methods',
          headerShown: false
        }}
      />
      <Stack.Screen 
        name="FriendRequests" 
        component={FriendRequestsScreen}
        options={{ 
          title: 'Friend Requests',
          headerShown: false
        }}
      />
      <Stack.Screen 
        name="Community" 
        component={CommunityFeedScreen}
        options={{ 
          title: 'Community',
          headerShown: false
        }}
      />
      <Stack.Screen 
        name="CommunityFeed" 
        component={CommunityFeedScreen}
        options={{ 
          title: 'Community Feed',
          headerShown: false
        }}
      />
      <Stack.Screen 
        name="UserProfile" 
        component={UserProfileScreen}
        options={{ 
          title: 'User Profile',
          headerShown: false
        }}
      />
      <Stack.Screen 
        name="OnboardingChecklist" 
        component={OnboardingChecklistScreen}
        options={{ 
          title: 'Onboarding Checklist',
          headerShown: false
        }}
      />
      <Stack.Screen 
        name="Chat" 
        component={ChatScreen}
        options={{ 
          title: 'Chat',
          headerShown: false
        }}
      />
      <Stack.Screen 
        name="CreateListing" 
        component={CreateListingScreen}
        options={{ 
          title: 'Create Listing',
          headerShown: false
        }}
      />
      <Stack.Screen 
        name="NotificationCenter" 
        component={NotificationCenterScreen}
        options={{ 
          title: 'Notifications',
          headerShown: false
        }}
      />
      <Stack.Screen name="SecuritySettings" component={SecuritySettingsScreen} options={{ title: 'Security', headerShown: true }} />
      <Stack.Screen name="AccessibilitySettings" component={AccessibilitySettingsScreen} options={{ title: 'Accessibility', headerShown: true }} />
      <Stack.Screen name="CommunityPreferences" component={CommunityPreferencesScreen} options={{ title: 'Community Preferences', headerShown: true }} />
      <Stack.Screen name="HelpCenter" component={HelpCenterScreen} options={{ title: 'Help Center', headerShown: true }} />
      <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} options={{ title: 'Privacy Policy', headerShown: true }} />
      <Stack.Screen name="Terms" component={TermsScreen} options={{ title: 'Terms of Service', headerShown: true }} />
      <Stack.Screen name="CommunityGuidelines" component={CommunityGuidelinesScreen} options={{ title: 'Community Guidelines', headerShown: true }} />
      <Stack.Screen name="MyListings" component={MyListingsScreen} options={{ title: 'My Listings', headerShown: true }} />
      <Stack.Screen name="MyPosts" component={MyPostsScreen} options={{ title: 'My Posts', headerShown: true }} />
      <Stack.Screen 
        name="ListingDetail" 
        component={ListingDetailScreen}
        options={{ 
          title: 'Listing',
          headerShown: true
        }}
      />
      <Stack.Screen 
        name="Search" 
        component={SearchScreen}
        options={{ 
          title: 'Search',
          headerShown: true
        }}
      />
      <Stack.Screen 
        name="UserAccount" 
        component={UserAccountScreen}
        options={{ 
          title: 'Account Settings',
          headerShown: false
        }}
      />
    </Stack.Navigator>
  );
}