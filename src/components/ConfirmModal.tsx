import React from "react";
import { Modal, View, Text, Pressable, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { cn } from "../utils/cn";

export type ConfirmVariant = "default" | "destructive";

interface ConfirmModalProps {
  visible: boolean;
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: ConfirmVariant;
  loading?: boolean;
  onClose: () => void;
  onConfirm?: () => void;
}

export default function ConfirmModal({
  visible,
  title = "Are you sure?",
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "default",
  loading = false,
  onClose,
  onConfirm,
}: ConfirmModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" presentationStyle="overFullScreen">
      <View className="flex-1 items-center justify-end bg-black/40">
        <View className="w-full rounded-t-2xl bg-white dark:bg-gray-900 p-5">
          <View className="flex-row items-start justify-between mb-3">
            <Text className="text-lg font-semibold text-gray-900 dark:text-white">{title}</Text>
            <Pressable onPress={onClose} accessibilityLabel="Close dialog">
              <Ionicons name="close" size={22} color="#6B7280" />
            </Pressable>
          </View>

          {message ? (
            <Text className="text-base text-gray-700 dark:text-gray-300 mb-4">{message}</Text>
          ) : null}

          <View className="flex-row gap-3">
            <Pressable
              onPress={onClose}
              disabled={loading}
              className={cn(
                "flex-1 items-center justify-center px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700",
                loading && "opacity-50"
              )}
              accessibilityLabel="Cancel"
            >
              <Text className="text-base font-semibold text-gray-800 dark:text-gray-100">{cancelText}</Text>
            </Pressable>

            <Pressable
              onPress={onConfirm}
              disabled={loading}
              className={cn(
                "flex-1 items-center justify-center px-4 py-3 rounded-xl",
                variant === "destructive" ? "bg-red-600 active:bg-red-700" : "bg-blue-600 active:bg-blue-700",
                loading && "opacity-60"
              )}
              accessibilityLabel="Confirm"
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-base font-semibold text-white">{confirmText}</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
