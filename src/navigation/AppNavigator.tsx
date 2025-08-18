import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../state/useAuthStore';

// Main App Screens
import DashboardScreen from '../screens/DashboardScreen';
import ExpensesScreen from '../screens/ExpensesScreen';
import ChoresScreen from '../screens/ChoresScreen';
import PersonalScreen from '../screens/PersonalScreen';
import UserProfileScreen from '../screens/UserProfileScreen';
import SplitBillScreen from '../screens/SplitBillScreen';
import AnalyticsScreen from '../screens/AnalyticsScreen';
import CommunityScreen from '../screens/CommunityScreen';
import RideLoggerScreen from '../screens/RideLoggerScreen';

// Modal Screens
import CreateBudgetModal from '../screens/CreateBudgetModal';
import CreateGoalModal from '../screens/CreateGoalModal';
import EditBudgetModal from '../screens/EditBudgetModal';
import EditGoalModal from '../screens/EditGoalModal';
import AddExpenseModal from '../screens/AddExpenseModal';
import AddChoreModal from '../screens/AddChoreModal';
import AddIncomeModal from '../screens/AddIncomeModal';
import GoalManagerModal from '../screens/GoalManagerModal';
import BudgetManagerModal from '../screens/BudgetManagerModal';

// Detail Screens
import ExpenseDetailScreen from '../screens/ExpenseDetailScreen';
import ExpenseHistoryScreen from '../screens/ExpenseHistoryScreen';
import GroupDetailScreen from '../screens/GroupDetailScreen';
import FriendDetailScreen from '../screens/FriendDetailScreen';
import CreateGroupScreen from '../screens/CreateGroupScreen';
import EditChoreScreen from '../screens/EditChoreScreen';
import SettleUpScreen from '../screens/SettleUpScreen';
import ReceiptScanScreen from '../screens/ReceiptScanScreen';

// Utility Screens
import SettingsScreen from '../screens/SettingsScreen';
import HelpCenterScreen from '../screens/HelpCenterScreen';
import TermsOfServiceScreen from '../screens/TermsOfServiceScreen';
import CommunityGuidelinesScreen from '../screens/CommunityGuidelinesScreen';
import OnboardingChecklistScreen from '../screens/OnboardingChecklistScreen';

// Types
export type RootStackParamList = {
  MainTabs: undefined;
  
  // Main App Screens
  Dashboard: undefined;
  Expenses: undefined;
  Chores: undefined;
  Personal: undefined;
  Profile: undefined;
  SplitBill: { editExpense?: any };
  Analytics: undefined;
  Community: undefined;
  RideLogger: undefined;
  
  // Modal Screens
  CreateBudget: { selectedMode?: 'local' | 'home' };
  CreateGoal: { selectedMode?: 'local' | 'home' };
  EditBudget: { budgetId: string; prefill?: any };
  EditGoal: { goalId: string; prefill?: any };
  AddExpense: undefined;
  AddChore: undefined;
  AddIncome: undefined;
  GoalManager: { selectedMode?: 'local' | 'home'; goalId?: string; prefill?: any };
  BudgetManager: { selectedMode?: 'local' | 'home'; budgetId?: string; prefill?: any };
  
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
            case 'Dashboard':
              iconName = focused ? 'home' : 'home-outline';
              break;
            case 'Expenses':
              iconName = focused ? 'card' : 'card-outline';
              break;
            case 'Chores':
              iconName = focused ? 'list' : 'list-outline';
              break;
            case 'Personal':
              iconName = focused ? 'person' : 'person-outline';
              break;
            case 'Profile':
              iconName = focused ? 'settings' : 'settings-outline';
              break;
            default:
              iconName = 'help-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#3B82F6',
        tabBarInactiveTintColor: '#6B7280',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E5E7EB',
          paddingBottom: 5,
          paddingTop: 5,
          height: 60,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={DashboardScreen}
        options={{ title: 'Home' }}
      />
      <Tab.Screen 
        name="Expenses" 
        component={ExpensesScreen}
        options={{ title: 'Expenses' }}
      />
      <Tab.Screen 
        name="Chores" 
        component={ChoresScreen}
        options={{ title: 'Tasks' }}
      />
      <Tab.Screen 
        name="Personal" 
        component={PersonalScreen}
        options={{ title: 'Finance' }}
      />
      <Tab.Screen 
        name="Profile" 
        component={UserProfileScreen}
        options={{ title: 'Profile' }}
      />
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
        presentation: 'modal',
      }}
    >
      {/* Main Tab Navigator */}
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />
      
      {/* Main App Screens */}
      <Stack.Screen name="SplitBill" component={SplitBillScreen} />
      <Stack.Screen name="Analytics" component={AnalyticsScreen} />
      <Stack.Screen name="Community" component={CommunityScreen} />
      <Stack.Screen name="RideLogger" component={RideLoggerScreen} />
      
      {/* Modal Screens */}
      <Stack.Screen 
        name="CreateBudget" 
        component={CreateBudgetModal}
        options={{ 
          presentation: 'modal',
          headerShown: true,
          title: 'Create Budget'
        }}
      />
      <Stack.Screen 
        name="CreateGoal" 
        component={CreateGoalModal}
        options={{ 
          presentation: 'modal',
          headerShown: true,
          title: 'Create Goal'
        }}
      />
      <Stack.Screen 
        name="EditBudget" 
        component={EditBudgetModal}
        options={{ 
          presentation: 'modal',
          headerShown: true,
          title: 'Edit Budget'
        }}
      />
      <Stack.Screen 
        name="EditGoal" 
        component={EditGoalModal}
        options={{ 
          presentation: 'modal',
          headerShown: true,
          title: 'Edit Goal'
        }}
      />
      <Stack.Screen 
        name="AddExpense" 
        component={AddExpenseModal}
        options={{ 
          presentation: 'modal',
          headerShown: true,
          title: 'Add Expense'
        }}
      />
      <Stack.Screen 
        name="AddChore" 
        component={AddChoreModal}
        options={{ 
          presentation: 'modal',
          headerShown: true,
          title: 'Add Task'
        }}
      />
      <Stack.Screen 
        name="AddIncome" 
        component={AddIncomeModal}
        options={{ 
          presentation: 'modal',
          headerShown: true,
          title: 'Add Income'
        }}
      />
      <Stack.Screen 
        name="GoalManager" 
        component={GoalManagerModal}
        options={{ 
          presentation: 'modal',
          headerShown: true,
          title: 'Manage Goals'
        }}
      />
      <Stack.Screen 
        name="BudgetManager" 
        component={BudgetManagerModal}
        options={{ 
          presentation: 'modal',
          headerShown: true,
          title: 'Manage Budgets'
        }}
      />
      
      {/* Detail Screens */}
      <Stack.Screen 
        name="ExpenseDetail" 
        component={ExpenseDetailScreen}
        options={{ 
          headerShown: true,
          title: 'Expense Details'
        }}
      />
      <Stack.Screen 
        name="ExpenseHistory" 
        component={ExpenseHistoryScreen}
        options={{ 
          headerShown: true,
          title: 'Expense History'
        }}
      />
      <Stack.Screen 
        name="GroupDetail" 
        component={GroupDetailScreen}
        options={{ 
          headerShown: true,
          title: 'Group Details'
        }}
      />
      <Stack.Screen 
        name="FriendDetail" 
        component={FriendDetailScreen}
        options={{ 
          headerShown: true,
          title: 'Friend Details'
        }}
      />
      <Stack.Screen 
        name="CreateGroup" 
        component={CreateGroupScreen}
        options={{ 
          headerShown: true,
          title: 'Create Group'
        }}
      />
      <Stack.Screen 
        name="EditChore" 
        component={EditChoreScreen}
        options={{ 
          headerShown: true,
          title: 'Edit Task'
        }}
      />
      <Stack.Screen 
        name="SettleUp" 
        component={SettleUpScreen}
        options={{ 
          headerShown: true,
          title: 'Settle Up'
        }}
      />
      <Stack.Screen 
        name="ReceiptScan" 
        component={ReceiptScanScreen}
        options={{ 
          headerShown: true,
          title: 'Scan Receipt'
        }}
      />
      
      {/* Utility Screens */}
      <Stack.Screen 
        name="Settings" 
        component={SettingsScreen}
        options={{ 
          headerShown: true,
          title: 'Settings'
        }}
      />
      <Stack.Screen 
        name="HelpCenter" 
        component={HelpCenterScreen}
        options={{ 
          headerShown: true,
          title: 'Help Center'
        }}
      />
      <Stack.Screen 
        name="TermsOfService" 
        component={TermsOfServiceScreen}
        options={{ 
          headerShown: true,
          title: 'Legal Information'
        }}
      />
      <Stack.Screen 
        name="CommunityGuidelines" 
        component={CommunityGuidelinesScreen}
        options={{ 
          headerShown: true,
          title: 'Community Guidelines'
        }}
      />
      <Stack.Screen 
        name="OnboardingChecklist" 
        component={OnboardingChecklistScreen}
        options={{ 
          headerShown: true,
          title: 'Onboarding Checklist'
        }}
      />
    </Stack.Navigator>
  );
}
