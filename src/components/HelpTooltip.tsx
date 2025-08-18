import React, { useState, useEffect } from "react";
import { View, Text, Pressable, StyleSheet, Dimensions, Animated as RNAnimated, Modal } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useUserGuideStore } from "../state/useUserGuideStore";
import { BlurView } from "expo-blur";

const { width, height } = Dimensions.get("window");

interface HelpTooltipProps {
  stepId: string;
  position?: "top" | "bottom" | "left" | "right";
  children: React.ReactNode;
  showOnFirstVisit?: boolean;
  customMessage?: string;
}

export default function HelpTooltip({
  stepId,
  position = "top",
  children,
  showOnFirstVisit = true,
  customMessage,
}: HelpTooltipProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const { showHelpTooltips, isFirstTimeUser, completedSteps } = useUserGuideStore();

  const isCompleted = completedSteps.includes(stepId);
  const shouldShow = showHelpTooltips && (!isCompleted || showOnFirstVisit);

  useEffect(() => {
    // Auto-show tooltip for first-time users on first visit
    if (isFirstTimeUser && shouldShow && showOnFirstVisit) {
      const timer = setTimeout(() => {
        setShowTooltip(true);
      }, 2000); // Show after 2 seconds

      return () => clearTimeout(timer);
    }
  }, [isFirstTimeUser, shouldShow, showOnFirstVisit]);

  const handlePress = () => {
    if (showTooltip) {
      setShowTooltip(false);
      setShowModal(true);
    }
  };

  const handleDismiss = () => {
    setShowTooltip(false);
    setShowModal(false);
  };

  if (!shouldShow) {
    return <>{children}</>;
  }

  return (
    <View style={styles.container}>
      {children}

      {/* Floating Help Button */}
      <Pressable
        onPress={handlePress}
        style={[
          styles.helpButton,
          position === "top" && styles.helpButtonTop,
          position === "bottom" && styles.helpButtonBottom,
          position === "left" && styles.helpButtonLeft,
          position === "right" && styles.helpButtonRight,
        ]}
      >
        <Ionicons name="help-circle" size={20} color="#3B82F6" />
      </Pressable>

      {/* Tooltip */}
      {showTooltip && (
        <View
          style={[
            styles.tooltip,
            position === "top" && styles.tooltipTop,
            position === "bottom" && styles.tooltipBottom,
            position === "left" && styles.tooltipLeft,
            position === "right" && styles.tooltipRight,
          ]}
        >
          <View style={styles.tooltipContent}>
            <Text style={styles.tooltipText}>💡 Tap for help with this feature</Text>
            <Pressable onPress={handleDismiss} style={styles.tooltipClose}>
              <Ionicons name="close" size={16} color="#6B7280" />
            </Pressable>
          </View>
          <View
            style={[
              styles.tooltipArrow,
              position === "top" && styles.tooltipArrowTop,
              position === "bottom" && styles.tooltipArrowBottom,
              position === "left" && styles.tooltipArrowLeft,
              position === "right" && styles.tooltipArrowRight,
            ]}
          />
        </View>
      )}

      {/* Help Modal */}
      <Modal visible={showModal} transparent animationType="fade" onRequestClose={handleDismiss}>
        <View style={styles.modalOverlay}>
          <BlurView intensity={20} style={styles.modalBlur}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>💡 Help & Tips</Text>
                <Pressable onPress={handleDismiss} style={styles.modalClose}>
                  <Ionicons name="close" size={24} color="#6B7280" />
                </Pressable>
              </View>

              <Text style={styles.modalMessage}>
                {customMessage ||
                  "This feature helps you manage your expenses more effectively. Explore the different options to find what works best for you!"}
              </Text>

              <View style={styles.modalActions}>
                <Pressable onPress={handleDismiss} style={styles.modalButton}>
                  <Text style={styles.modalButtonText}>Got it!</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    handleDismiss();
                    // Navigate to user guide
                    // You can add navigation logic here
                  }}
                  style={[styles.modalButton, styles.modalButtonSecondary]}
                >
                  <Text style={styles.modalButtonSecondaryText}>Learn More</Text>
                </Pressable>
              </View>
            </View>
          </BlurView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "relative",
  },
  helpButton: {
    position: "absolute",
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(59, 130, 246, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
  },
  helpButtonTop: {
    top: -40,
    right: 0,
  },
  helpButtonBottom: {
    bottom: -40,
    right: 0,
  },
  helpButtonLeft: {
    left: -40,
    top: "50%",
    marginTop: -16,
  },
  helpButtonRight: {
    right: -40,
    top: "50%",
    marginTop: -16,
  },
  tooltip: {
    position: "absolute",
    zIndex: 1001,
    maxWidth: 200,
  },
  tooltipTop: {
    bottom: "100%",
    right: 0,
    marginBottom: 8,
  },
  tooltipBottom: {
    top: "100%",
    right: 0,
    marginTop: 8,
  },
  tooltipLeft: {
    right: "100%",
    top: "50%",
    marginRight: 8,
    marginTop: -20,
  },
  tooltipRight: {
    left: "100%",
    top: "50%",
    marginLeft: 8,
    marginTop: -20,
  },
  tooltipContent: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  tooltipText: {
    fontSize: 12,
    color: "#374151",
    flex: 1,
    marginRight: 8,
  },
  tooltipClose: {
    padding: 4,
  },
  tooltipArrow: {
    position: "absolute",
    width: 0,
    height: 0,
    backgroundColor: "transparent",
    borderStyle: "solid",
  },
  tooltipArrowTop: {
    top: "100%",
    right: 16,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 6,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: "white",
  },
  tooltipArrowBottom: {
    bottom: "100%",
    right: 16,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderBottomWidth: 6,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: "white",
  },
  tooltipArrowLeft: {
    left: "100%",
    top: 16,
    borderTopWidth: 6,
    borderBottomWidth: 6,
    borderLeftWidth: 6,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    borderLeftColor: "white",
  },
  tooltipArrowRight: {
    right: "100%",
    top: 16,
    borderTopWidth: 6,
    borderBottomWidth: 6,
    borderRightWidth: 6,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    borderRightColor: "white",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalBlur: {
    borderRadius: 20,
    overflow: "hidden",
    margin: 20,
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 24,
    minWidth: 300,
    maxWidth: width - 40,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#111827",
  },
  modalClose: {
    padding: 4,
  },
  modalMessage: {
    fontSize: 16,
    color: "#374151",
    lineHeight: 24,
    marginBottom: 24,
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
  },
  modalButton: {
    flex: 1,
    backgroundColor: "#3B82F6",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: "center",
  },
  modalButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  modalButtonSecondary: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#D1D5DB",
  },
  modalButtonSecondaryText: {
    color: "#374151",
    fontSize: 16,
    fontWeight: "600",
  },
});
