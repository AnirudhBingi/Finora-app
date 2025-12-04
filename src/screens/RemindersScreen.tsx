import React, { useState, useEffect } from "react";
import { View, ActivityIndicator, Text } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { useTheme } from "../context/ThemeContext";
import { useAuthStore } from "../state/useAuthStore";
import { RootStackParamList } from "../types/navigation";
import { useCurrencyManager } from "../components/forms/useCurrencyManager";
import ReminderManager from "../components/ReminderManager";
import type { ReminderMode } from "../utils/reminderService";

type RemindersScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, "Reminders">;

export default function RemindersScreen() {
  const navigation = useNavigation<RemindersScreenNavigationProp>();
  const { colors } = useTheme();
  const { currentUser } = useAuthStore();
  const currencyManager = useCurrencyManager();

  const [managerVisible, setManagerVisible] = useState(true);

  useEffect(() => {
    setManagerVisible(true);
  }, []);

  const userId = currentUser?.id;

  if (!userId) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ marginTop: 12, color: colors.textSecondary }}>Signing you in…</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ReminderManager
        visible={managerVisible}
        userId={userId}
        mode={currencyManager.componentMode as ReminderMode}
        currencyCode={currencyManager.currentCurrency.code || "USD"}
        currencySymbol={currencyManager.currentCurrency.symbol || "$"}
        onClose={() => {
          setManagerVisible(false);
          navigation.goBack();
        }}
      />
    </View>
  );
}

