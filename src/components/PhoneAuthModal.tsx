import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { PhoneAuthProvider, signInWithCredential, RecaptchaVerifier } from "firebase/auth";
import { getAuth } from "../lib/firebase";
import { useAuthStore } from "../state/useAuthStore";

const { width } = Dimensions.get("window");

interface PhoneAuthModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (user: any) => void;
}

export default function PhoneAuthModal({ visible, onClose, onSuccess }: PhoneAuthModalProps) {
  const { colors, isDark } = useTheme();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [recaptchaVerifier, setRecaptchaVerifier] = useState<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (visible) {
      // Initialize reCAPTCHA verifier when modal becomes visible
      initializeRecaptcha();
    }
  }, [visible]);

  const initializeRecaptcha = () => {
    try {
      // Create reCAPTCHA verifier for phone authentication
      const verifier = new RecaptchaVerifier(getAuth(), "recaptcha-container", {
        size: "invisible",
        callback: () => {
          console.log("reCAPTCHA solved");
        },
        "expired-callback": () => {
          console.log("reCAPTCHA expired");
          Alert.alert("Error", "Verification expired. Please try again.");
        },
      });
      setRecaptchaVerifier(verifier);
    } catch (error) {
      console.error("Error initializing reCAPTCHA:", error);
    }
  };

  const formatPhoneNumber = (phone: string) => {
    const cleaned = phone.replace(/\D/g, "");
    const match = cleaned.match(/^(\d{3})(\d{3})(\d{4})$/);
    if (match) {
      return `(${match[1]}) ${match[2]}-${match[3]}`;
    }
    return phone;
  };

  const handleSendCode = async () => {
    if (!phoneNumber.trim()) {
      Alert.alert("Error", "Please enter a phone number");
      return;
    }

    // Basic phone validation
    const cleaned = phoneNumber.replace(/\D/g, "");
    if (cleaned.length !== 10) {
      Alert.alert("Error", "Please enter a valid 10-digit phone number");
      return;
    }

    if (!recaptchaVerifier) {
      Alert.alert("Error", "Verification system not ready. Please try again.");
      return;
    }

    setLoading(true);
    try {
      // Format phone number for Firebase
      const formattedPhone = `+1${cleaned}`;

      // Create phone auth provider
      const phoneProvider = new PhoneAuthProvider(getAuth());

      // Request verification code
      const verificationId = await phoneProvider.verifyPhoneNumber(formattedPhone, recaptchaVerifier);

      setVerificationId(verificationId);
      setStep("code");
      Alert.alert("Verification Code Sent", `A verification code has been sent to ${formatPhoneNumber(phoneNumber)}.`);
    } catch (error: any) {
      console.error("Phone auth error:", error);
      let errorMessage = "Failed to send verification code. Please try again.";

      if (error.code === "auth/invalid-phone-number") {
        errorMessage = "Invalid phone number format. Please enter a valid US phone number.";
      } else if (error.code === "auth/too-many-requests") {
        errorMessage = "Too many attempts. Please try again later.";
      } else if (error.code === "auth/quota-exceeded") {
        errorMessage = "Verification quota exceeded. Please try again later.";
      }

      Alert.alert("Error", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleCodeSubmit = async () => {
    if (!verificationCode.trim()) {
      Alert.alert("Error", "Please enter the verification code");
      return;
    }

    if (verificationCode.length !== 6) {
      Alert.alert("Error", "Please enter a valid 6-digit code");
      return;
    }

    if (!verificationId) {
      Alert.alert("Error", "Verification session expired. Please request a new code.");
      return;
    }

    setLoading(true);
    try {
      // Create credential with verification code
      const credential = PhoneAuthProvider.credential(verificationId, verificationCode);

      // Sign in with credential
      const result = await signInWithCredential(getAuth(), credential);

      if (result.user) {
        // Create user profile for phone-only users
        const phoneUser = {
          id: result.user.uid,
          name: `User ${result.user.phoneNumber?.slice(-4)}`,
          email: result.user.email || `phone-${Date.now()}@billchop.com`,
          phoneNumber: result.user.phoneNumber || `+1${phoneNumber.replace(/\D/g, "")}`,
          createdAt: new Date(),
          isActive: true,
          joinedAt: new Date(),
          preferences: {
            currency: "USD",
            language: "en",
            notifications: true,
            privacySettings: {
              showInCommunity: true,
              showDependencyScore: true,
              showActivityLevel: true,
              showInCommunityDirectory: true,
              allowSearchByEmailName: true,
            },
          },
          verificationStatus: "verified" as const,
          verificationMethod: "phone" as const,
        };

        onSuccess(phoneUser);
        onClose();
        resetModal();
      }
    } catch (error: any) {
      console.error("Code verification error:", error);
      let errorMessage = "Failed to verify code. Please try again.";

      if (error.code === "auth/invalid-verification-code") {
        errorMessage = "Invalid verification code. Please check and try again.";
      } else if (error.code === "auth/code-expired") {
        errorMessage = "Verification code expired. Please request a new one.";
      }

      Alert.alert("Error", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const resetModal = () => {
    setStep("phone");
    setPhoneNumber("");
    setVerificationCode("");
    setVerificationId(null);
    setLoading(false);
  };

  if (!visible) return null;

  return (
    <View style={styles.overlay}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.container}>
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {step === "phone" ? "Phone Verification" : "Enter Code"}
            </Text>
            <View style={styles.headerSpacer} />
          </View>

          {/* reCAPTCHA Container (invisible) */}
          <View id="recaptcha-container" style={styles.recaptchaContainer} />

          {step === "phone" ? (
            /* Phone Number Input */
            <View style={styles.content}>
              <View style={styles.iconContainer}>
                <Ionicons name="phone-portrait" size={48} color={colors.primary} />
              </View>

              <Text style={[styles.description, { color: colors.textSecondary }]}>
                Enter your phone number to receive a verification code
              </Text>

              <View style={styles.inputContainer}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Phone Number</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                  value={phoneNumber}
                  onChangeText={setPhoneNumber}
                  placeholder="(555) 123-4567"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="phone-pad"
                  maxLength={14}
                  autoFocus
                />
              </View>

              <TouchableOpacity
                style={[styles.button, { backgroundColor: colors.primary }]}
                onPress={handleSendCode}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <>
                    <Ionicons name="send" size={20} color="white" />
                    <Text style={styles.buttonText}>Send Code</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            /* Verification Code Input */
            <View style={styles.content}>
              <View style={styles.iconContainer}>
                <Ionicons name="key" size={48} color={colors.primary} />
              </View>

              <Text style={[styles.description, { color: colors.textSecondary }]}>
                Enter the 6-digit code sent to {formatPhoneNumber(phoneNumber)}
              </Text>

              <View style={styles.inputContainer}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Verification Code</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                  value={verificationCode}
                  onChangeText={setVerificationCode}
                  placeholder="123456"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="number-pad"
                  maxLength={6}
                  autoFocus
                />
              </View>

              <TouchableOpacity
                style={[styles.button, { backgroundColor: colors.primary }]}
                onPress={handleCodeSubmit}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <>
                    <Ionicons name="checkmark" size={20} color="white" />
                    <Text style={styles.buttonText}>Verify Code</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity style={styles.resendButton} onPress={() => setStep("phone")} disabled={loading}>
                <Text style={[styles.resendText, { color: colors.primary }]}>Change Phone Number</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  modal: {
    width: width * 0.85,
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    marginBottom: 20,
  },
  closeButton: {
    padding: 5,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
  },
  headerSpacer: {
    width: 40, // Adjust as needed for spacing
  },
  recaptchaContainer: {
    width: 0, // Invisible reCAPTCHA
    height: 0, // Invisible reCAPTCHA
  },
  content: {
    width: "100%",
    alignItems: "center",
  },
  iconContainer: {
    marginBottom: 15,
    padding: 10,
    borderRadius: 15,
    backgroundColor: "#f0f0f0", // Example background
  },
  description: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 20,
    lineHeight: 22,
  },
  inputContainer: {
    width: "100%",
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontSize: 16,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    paddingVertical: 12,
    borderRadius: 10,
    marginBottom: 10,
  },
  buttonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 8,
  },
  resendButton: {
    marginTop: 10,
  },
  resendText: {
    fontSize: 14,
    textDecorationLine: "underline",
  },
});
