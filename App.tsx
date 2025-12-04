import React, { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NavigationContainer } from "@react-navigation/native";
// import { GestureHandlerRootView } from "react-native-gesture-handler";
import SimpleRootNavigator from "./src/navigation/SimpleRootNavigator";
import { NotificationService } from "./src/services/notificationService";
import "react-native-get-random-values";

export default function App() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const initializeApp = async () => {
      try {
        await NotificationService.setupNotificationChannels();
        await NotificationService.initialize();
        
        // ✅ NEW: Process recurring transactions on app startup
        try {
          const { recurringTransactionService } = await import('./src/services/recurringTransactionService');
          const { useAuthStore } = await import('./src/state/useAuthStore');
          
          // Wait a bit for auth state to load
          setTimeout(async () => {
            const currentUser = useAuthStore.getState().currentUser;
            if (currentUser?.id) {
              console.log('🔄 Checking for due recurring transactions...');
              const processed = await recurringTransactionService.processRecurringTransactions(currentUser.id);
              if (processed > 0) {
                console.log(`✅ Processed ${processed} recurring transaction(s)`);
              }

              // ✅ NEW: Check budgets and send alerts if needed
              try {
                const { budgetAlertService } = await import('./src/services/budgetAlertService');
                console.log('🔄 Checking budgets for alerts...');
                const alertsSent = await budgetAlertService.checkAllBudgets(currentUser.id);
                if (alertsSent > 0) {
                  console.log(`✅ Sent ${alertsSent} budget alert(s)`);
                }
              } catch (budgetError) {
                console.warn('⚠️ Failed to check budgets (non-blocking):', budgetError);
              }
            }
          }, 2000); // Wait 2 seconds for auth to settle
        } catch (recurringError) {
          console.warn('⚠️ Failed to process recurring transactions:', recurringError);
          // Non-blocking error - app can still function
        }
      } catch (error: any) {
        // Handle notification setup errors gracefully
        if (error.message && error.message.includes('projectId')) {
          console.log('📱 Push notifications require proper configuration - using local notifications');
        } else {
          console.warn("Notification setup failed:", error);
        }
      }
      setIsReady(true);
    };

    initializeApp();
  }, []);

  if (!isReady) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="auto" />
        <SimpleRootNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}