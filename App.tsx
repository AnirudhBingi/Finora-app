// Import console override first to disable console logging in production
import "./src/utils/consoleOverride";

import React from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NavigationContainer } from "@react-navigation/native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import SimpleRootNavigator from "./src/navigation/SimpleRootNavigator";
import { useEffect, useState } from "react";
import { NotificationService } from "./src/services/notificationService";
import "react-native-get-random-values"; // Required for UUID generation
import { View, Text, TouchableOpacity } from "react-native"; // Added missing imports
import { useFonts } from "expo-font";

// Error boundary component to catch any rendering errors
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; error: Error | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("❌ App Error Boundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: "#F3F4F6",
            padding: 20,
          }}
        >
          <Text style={{ color: "#EF4444", fontSize: 18, textAlign: "center", marginBottom: 16 }}>
            Something went wrong
          </Text>
          <Text style={{ color: "#6B7280", fontSize: 14, textAlign: "center", marginBottom: 20 }}>
            {this.state.error?.message || "An unexpected error occurred"}
          </Text>
          <TouchableOpacity
            onPress={() => this.setState({ hasError: false, error: null })}
            style={{
              backgroundColor: "#3B82F6",
              paddingVertical: 12,
              paddingHorizontal: 24,
              borderRadius: 8,
            }}
          >
            <Text style={{ color: "white", fontSize: 16, textAlign: "center" }}>Try again</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return this.props.children;
  }
}

// Safe ThemeProvider that doesn't depend on stores
const SafeThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  const colors =
    theme === "light"
      ? {
          background: "#FFFFFF",
          text: "#1A1A1A",
          primary: "#3B82F6",
        }
      : {
          background: "#1F2937",
          text: "#F9FAFB",
          primary: "#60A5FA",
        };

  return (
    <View
      style={{
        backgroundColor: colors.background,
        flex: 1,
      }}
    >
      {children}
    </View>
  );
};

export default function App() {
  const [fontsLoaded] = useFonts({
    Ionicons: require("@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.ttf"),
  });
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Simple notification setup
  useEffect(() => {
    console.log("🚀 App component mounting...");

    const initializeApp = async () => {
      try {
        // Simple notification initialization without complex dependencies
        try {
          NotificationService.setupNotificationChannels();
          await NotificationService.initialize();
          console.log("✅ Notification service initialized");
        } catch (notificationError) {
          console.log("⚠️ Notification service not available:", notificationError);
        }

        // Mark app as ready
        setIsReady(true);
        console.log("✅ App initialization complete");
      } catch (error) {
        console.error("❌ App initialization failed:", error);
        setError(error instanceof Error ? error.message : "Unknown error");
      }
    };

    initializeApp();

    return () => {
      console.log("🔄 App component unmounting...");
    };
  }, []);

  // Show loading while initializing
  if (!isReady || !fontsLoaded) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#F3F4F6",
        }}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderWidth: 4,
            borderColor: "#E5E7EB",
            borderTopColor: "#3B82F6",
            borderRadius: 20,
            marginBottom: 16,
          }}
        />
        <Text style={{ color: "#6B7280", fontSize: 16 }}>Initializing BillChop...</Text>
      </View>
    );
  }

  // Show error if initialization failed
  if (error) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#F3F4F6",
          padding: 20,
        }}
      >
        <Text style={{ color: "#EF4444", fontSize: 18, textAlign: "center", marginBottom: 16 }}>
          Initialization Failed
        </Text>
        <Text style={{ color: "#6B7280", fontSize: 14, textAlign: "center", marginBottom: 20 }}>{error}</Text>
        <TouchableOpacity
          onPress={() => {
            // For React Native, we'll just reset the error state
            setError(null);
            setIsReady(false);
          }}
          style={{
            backgroundColor: "#3B82F6",
            paddingVertical: 12,
            paddingHorizontal: 24,
            borderRadius: 8,
          }}
        >
          <Text style={{ color: "white", fontSize: 16 }}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <SafeThemeProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <SafeAreaProvider>
            <NavigationContainer>
              <SimpleRootNavigator />
            </NavigationContainer>
            <StatusBar style="auto" />
          </SafeAreaProvider>
        </GestureHandlerRootView>
      </SafeThemeProvider>
    </ErrorBoundary>
  );
}
