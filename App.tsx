import React from 'react';
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NavigationContainer } from "@react-navigation/native";
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import SimpleRootNavigator from "./src/navigation/SimpleRootNavigator";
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
  // Simple notification setup
  useEffect(() => {
    // Simple notification initialization without complex dependencies
    try {
      NotificationService.setupNotificationChannels();
      NotificationService.initialize().catch(error => {
        console.log('Notification service not available:', error);
      });
    } catch (error) {
      console.log('Notification setup failed:', error);
    }
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <NavigationContainer>
            <SimpleRootNavigator />
          </NavigationContainer>
          <StatusBar style="auto" />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
