import React from "react";
import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { cn } from "../utils/cn";

export type BannerType = "info" | "success" | "warning" | "error";

interface InlineBannerProps {
  type?: BannerType;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onClose?: () => void;
  className?: string;
}

const typeConfig: Record<BannerType, { icon: keyof typeof Ionicons.glyphMap; container: string; text: string }> = {
  info: { icon: "information-circle", container: "bg-blue-50 border-blue-300", text: "text-blue-900" },
  success: { icon: "checkmark-circle", container: "bg-green-50 border-green-300", text: "text-green-900" },
  warning: { icon: "alert-circle", container: "bg-yellow-50 border-yellow-300", text: "text-yellow-900" },
  error: { icon: "warning", container: "bg-red-50 border-red-300", text: "text-red-900" },
};

export default function InlineBanner({ type = "info", message, actionLabel, onAction, onClose, className = "" }: InlineBannerProps) {
  const cfg = typeConfig[type];
  return (
    <View className={cn("w-full rounded-xl border px-3 py-2 flex-row items-center gap-2", cfg.container, className)}>
      <Ionicons name={cfg.icon} size={18} color="#1F2937" />
      <Text className={cn("flex-1 text-sm", cfg.text)}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} className="px-2 py-1 rounded-lg active:bg-black/5">
          <Text className="text-sm font-semibold text-blue-700">{actionLabel}</Text>
        </Pressable>
      ) : null}
      {onClose ? (
        <Pressable onPress={onClose} accessibilityLabel="Dismiss banner" className="p-1 rounded-lg active:bg-black/5">
          <Ionicons name="close" size={16} color="#6B7280" />
        </Pressable>
      ) : null}
    </View>
  );
}
