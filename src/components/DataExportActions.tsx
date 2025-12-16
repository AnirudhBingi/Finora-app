import React, { useState } from "react";
import { View, Text, Pressable, ActivityIndicator, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { dataExportService } from "../utils/dataExport";
import { billchopService } from "../services/facade/billchopService";

interface DataExportActionsProps {
  userId: string;
}

export function DataExportActions({ userId }: DataExportActionsProps) {
  const { colors, isDark } = useTheme();
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const handleExportCsv = async () => {
    if (!userId) {
      Alert.alert("Export Error", "No user ID found.");
      return;
    }
    setIsExportingCsv(true);
    try {
      const expenses = await billchopService.expenses.list(userId);
      const result = await dataExportService.exportExpenses(expenses, "CSV");
      if (!result.success) {
        Alert.alert("Export Failed", result.error || "Unknown error.");
      } else {
        Alert.alert("Export Complete", "CSV file generated and share sheet opened.");
      }
    } catch (error: any) {
      Alert.alert("Export Failed", error?.message || "Unknown error.");
    } finally {
      setIsExportingCsv(false);
    }
  };

  const handleExportPdf = async () => {
    if (!userId) {
      Alert.alert("Export Error", "No user ID found.");
      return;
    }
    setIsExportingPdf(true);
    try {
      const result = await dataExportService.exportFinancialReport(userId);
      if (!result.success) {
        Alert.alert("Export Failed", result.error || "Unknown error.");
      } else {
        Alert.alert("Export Complete", "PDF report generated and share sheet opened.");
      }
    } catch (error: any) {
      Alert.alert("Export Failed", error?.message || "Unknown error.");
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <View style={{ flexDirection: "row", gap: 12 }}>
      <Pressable
        onPress={handleExportCsv}
        accessibilityLabel="Export CSV"
        style={{
          flex: 1,
          paddingVertical: 12,
          borderRadius: 12,
          backgroundColor: colors.primary,
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "row",
          gap: 8,
        }}
      >
        {isExportingCsv ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Ionicons name="document-text-outline" size={18} color="#fff" />
        )}
        <Text style={{ color: "#fff", fontWeight: "600" }}>Export CSV</Text>
      </Pressable>

      <Pressable
        onPress={handleExportPdf}
        accessibilityLabel="Export PDF"
        style={{
          flex: 1,
          paddingVertical: 12,
          borderRadius: 12,
          backgroundColor: isDark ? "#374151" : "#111827",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "row",
          gap: 8,
        }}
      >
        {isExportingPdf ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Ionicons name="print-outline" size={18} color="#fff" />
        )}
        <Text style={{ color: "#fff", fontWeight: "600" }}>Export PDF</Text>
      </Pressable>
    </View>
  );
}

export default DataExportActions;
