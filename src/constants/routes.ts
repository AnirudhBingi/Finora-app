export const ROUTES = {
  MAIN_TABS: "MainTabs",

  // Tab roots
  DASHBOARD_TAB: "Dashboard",
  BILLCHOP_TAB: "Billchop",
  COMMUNITY_TAB: "Community",
  CHORES_TAB: "Chores",
  PERSONAL_FINANCE_TAB: "PersonalFinance",

  // Dashboard quick actions & flows
  BILLCHOP_CREATE: "BillchopCreate",
  RECEIPT_SCAN: "ReceiptScan",
  SETTLE_UP: "SettleUp",
  EXPENSE_HISTORY: "ExpenseHistory",
  SMART_INSIGHTS: "SmartInsights",
  PERSONAL_FINANCE: "PersonalFinance",
  BUDGET_MANAGER: "BudgetManager",
  GOAL_MANAGER: "GoalManager",

  // Engagement & onboarding
  ADD_FRIEND: "AddFriend",
  CREATE_GROUP: "CreateGroup",
  USER_GUIDE: "UserGuide",
  ONBOARDING_CHECKLIST: "OnboardingChecklist",
  COMMUNITY: "Community",

  // Chores & rideshare
  CHORE_CREATE: "ChoreCreate",
  CREATE_RIDE: "CreateRide",
  RIDESHARE_HISTORY: "RideshareHistory",
  RIDE_LOGGER: "RideLogger",
  RIDER_MANAGER: "RiderManager",
} as const;

export type RouteName = (typeof ROUTES)[keyof typeof ROUTES];

