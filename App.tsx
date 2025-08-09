import React from 'react';
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NavigationContainer } from "@react-navigation/native";
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import RootNavigator from "./src/navigation/RootNavigator";
import AppNavigator from "./src/navigation/AppNavigator";
import { useUserStore } from "./src/state/useUserStore";
import { calendarService } from "./src/services/calendarService";
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { ThemeProvider } from './src/context/ThemeContext';
import { NotificationService } from './src/services/notificationService';
import 'react-native-get-random-values'; // Required for UUID generation

/*
IMPORTANT NOTICE: DO NOT REMOVE
There are already environment keys in the project. 
Before telling the user to add them, check if you already have access to the required keys through bash.
Directly access them with process.env.${key}

Correct usage:
process.env.EXPO_PUBLIC_VIBECODE_{key}
//directly access the key

Incorrect usage:
import { OPENAI_API_KEY } from '@env';
//don't use @env, its depreicated

Incorrect usage:
import Constants from 'expo-constants';
const openai_api_key = Constants.expoConfig.extra.apikey;
//don't use expo-constants, its depreicated

*/

export default function App() {
  // Emergency bypass for development - uncomment if navigation issues persist
  const { setCurrentUser, currentUser } = useUserStore();
  React.useEffect(() => {
    if (__DEV__) {
      const { hasManuallySignedOut } = useUserStore.getState();
      // Only set emergency user if no user is already persisted (dev only) and not after manual sign-out
      if (!currentUser && !hasManuallySignedOut) {
        setCurrentUser({
          id: 'emergency-user',
          name: 'Emergency User',
          email: 'emergency@example.com',
          createdAt: new Date(),
          isActive: true,
          joinedAt: new Date(),
          preferences: { currency: 'USD', language: 'en', notifications: true }
        });
      }
    }
  }, [currentUser, setCurrentUser]);

  // Setup notification handling
  useEffect(() => {
    calendarService.setupNotificationHandler();

    // Initialize OS-specific notification channels and register for push tokens
    NotificationService.setupNotificationChannels();
    NotificationService.initialize().catch(() => {});

    // Handle notification responses
    const notificationListener = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data;
      if (data?.type === 'chore_due' || data?.type === 'chore_reminder') {
        // Navigate to chore detail or mark as completed
        console.log('Chore notification tapped:', data);
      }
    });

    // Handle notifications received while app is in foreground
    const foregroundListener = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification received:', notification);
    });

    return () => {
      Notifications.removeNotificationSubscription(notificationListener);
      Notifications.removeNotificationSubscription(foregroundListener);
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <NavigationContainer>
            <RootNavigator />
          </NavigationContainer>
          <StatusBar style="auto" />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
