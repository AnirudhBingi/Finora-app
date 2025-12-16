import React, { useState } from "react";
import { View, Text, TextInput, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { PersonalExpense } from "../types";

interface CompactSearchFilterProps {
  onSearch: (query: string) => void;
  onExportData: () => void;
  expenses: PersonalExpense[];
  searchQuery: string;
}

export default function CompactSearchFilter({ 
  onSearch, 
  onExportData, 
  expenses, 
  searchQuery 
}: CompactSearchFilterProps) {
  const { colors } = useTheme();
  const [localQuery, setLocalQuery] = useState(searchQuery);

  const handleSearch = () => {
    onSearch(localQuery);
  };

  const handleClearSearch = () => {
    setLocalQuery("");
    onSearch("");
  };

  return (
    <View style={{ 
      flexDirection: 'row', 
      alignItems: 'center', 
      gap: 12,
      paddingVertical: 8
    }}>
      {/* Search Input */}
      <View style={{ 
        flex: 1, 
        flexDirection: 'row', 
        alignItems: 'center',
        backgroundColor: colors.surfaceVariant,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderWidth: 1,
        borderColor: colors.border
      }}>
        <Ionicons name="search" size={18} color={colors.textSecondary} style={{ marginRight: 8 }} />
        <TextInput
          style={{
            flex: 1,
            fontSize: 14,
            color: colors.textPrimary,
            paddingVertical: 0,
          }}
          placeholder="Search transactions..."
          placeholderTextColor={colors.textSecondary}
          value={localQuery}
          onChangeText={setLocalQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />
        {localQuery.length > 0 && (
          <Pressable onPress={handleClearSearch} style={{ padding: 4 }}>
            <Ionicons name="close-circle" size={16} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>

      {/* Export Button */}
      <Pressable
        onPress={onExportData}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.success,
          paddingHorizontal: 16,
          paddingVertical: 10,
          borderRadius: 12,
          shadowColor: colors.success,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.2,
          shadowRadius: 4,
          elevation: 3,
        }}
      >
        <Ionicons name="download-outline" size={16} color="white" style={{ marginRight: 6 }} />
        <Text style={{ 
          color: 'white', 
          fontSize: 13, 
          fontWeight: '600' 
        }}>
          Export
        </Text>
      </Pressable>
    </View>
  );
}

