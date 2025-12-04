import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  StyleSheet,
  Dimensions,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useUIStore } from "../state/useUIStore";
import { useTheme } from "../context/ThemeContext";
import { useUserStore } from "../state/useUserStore";
import { UnifiedCommunityService } from "../services/UnifiedCommunityService";
import { CommunityPost } from "../types";
import * as ImagePicker from "expo-image-picker";
import { 
  safePickImageFromLibrary, 
  requestMediaLibraryPermissions,
  validateImageUri 
} from "../utils/imageUtils";

const { width } = Dimensions.get("window");

interface CreatePostModalProps {
  visible: boolean;
  onClose: () => void;
  onPostCreated: (postId: string) => void;
}

export default function CreatePostModal({ visible, onClose, onPostCreated }: CreatePostModalProps) {
  const { colors: themeColors, isDark } = useTheme();
  const colors: any = { ...themeColors, text: themeColors.textPrimary, textSecondary: themeColors.textSecondary };
  const { currentUser } = useUserStore();
  const { showBanner } = useUIStore();

  const [createType, setCreateType] = useState<"post" | "marketplace" | "room" | "roommate">("post");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [isPublic, setIsPublic] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  // Marketplace specific fields
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("furniture");
  const [condition, setCondition] = useState("good");
  const [isNegotiable, setIsNegotiable] = useState(false);

  // Room specific fields
  const [rent, setRent] = useState("");
  const [roomType, setRoomType] = useState("private");
  const [availableFrom, setAvailableFrom] = useState("");
  const [leaseTerm, setLeaseTerm] = useState("monthly");
  const [utilities, setUtilities] = useState("");
  const [deposit, setDeposit] = useState("");

  // Roommate search specific fields
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [roommateCount, setRoommateCount] = useState("1");
  const [moveInDate, setMoveInDate] = useState("");
  const [lifestyleTags, setLifestyleTags] = useState("");

  const resetForm = () => {
    setTitle("");
    setContent("");
    setTags("");
    setImages([]);
    setPrice("");
    setCategory("furniture");
    setCondition("good");
    setIsNegotiable(false);
    setRent("");
    setRoomType("private");
    setAvailableFrom("");
    setLeaseTerm("monthly");
    setUtilities("");
    setDeposit("");
    setBudgetMin("");
    setBudgetMax("");
    setRoommateCount("1");
    setMoveInDate("");
    setLifestyleTags("");
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const pickImage = async () => {
    try {
      const hasPermission = await requestMediaLibraryPermissions();
      
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Please allow access to your photo library.');
        return;
      }

      const imageUri = await safePickImageFromLibrary({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (imageUri && validateImageUri(imageUri)) {
        setImages([...images, imageUri]);
      } else {
        Alert.alert('Error', 'Failed to select image. Please try again.');
      }
    } catch (error) {
      showBanner({ type: "error", message: "Failed to pick image" });
    }
  };

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const validateForm = (): boolean => {
    if (!title.trim() || !content.trim()) {
      showBanner({ type: "error", message: "Please fill in all required fields" });
      return false;
    }

    switch (createType) {
      case "marketplace":
        if (!price.trim()) {
          showBanner({ type: "error", message: "Please enter a price" });
          return false;
        }
        break;
      case "room":
        if (!rent.trim()) {
          showBanner({ type: "error", message: "Please enter rent amount" });
          return false;
        }
        break;
      case "roommate":
        if (!budgetMin.trim() || !budgetMax.trim()) {
          showBanner({ type: "error", message: "Please enter budget range" });
          return false;
        }
        break;
    }

    return true;
  };

  const createPost = async () => {
    if (!validateForm() || !currentUser) return;

    setIsLoading(true);
    try {
      const postData: Omit<
        CommunityPost,
        | "id"
        | "createdAt"
        | "updatedAt"
        | "likes"
        | "comments"
        | "shares"
        | "views"
        | "userLiked"
        | "userCommented"
        | "userShared"
      > = {
        userId: currentUser.id,
        userName: currentUser.name,
        userProfilePicture: currentUser.profilePicture,
        userReliabilityScore: 85, // Mock score - integrate with actual service
        type:
          createType === "room"
            ? "accommodation"
            : createType === "roommate"
              ? "roommate_search"
              : createType === "post"
                ? "general"
                : createType,
        title: title.trim(),
        content: content.trim(),
        images,
        location: currentUser.location || { city: "Unknown", country: "Unknown" },
        tags: tags
          .split(",")
          .map((tag) => tag.trim())
          .filter((tag) => tag.length > 0),
        isActive: true,
        isVerified: true,
        isPublic,
        status: "active",
      };

      // Add type-specific details
      switch (createType) {
        case "marketplace":
          Object.assign(postData, {
            marketplaceDetails: {
              price: parseFloat(price),
              currency: "USD",
              category: category as any,
              condition: condition as any,
              isNegotiable,
            },
          });
          break;

        case "room":
          Object.assign(postData, {
            accommodationDetails: {
              rent: parseFloat(rent),
              currency: "USD",
              roomType: roomType as any,
              availableFrom: new Date(availableFrom || Date.now()),
              leaseTerm: leaseTerm as any,
              utilities: parseFloat(utilities) || 0,
              deposit: parseFloat(deposit) || 0,
            },
          });
          break;

        case "roommate":
          Object.assign(postData, {
            roommateSearchDetails: {
              budget: {
                min: parseFloat(budgetMin),
                max: parseFloat(budgetMax),
                currency: "USD",
              },
              roommateCount: parseInt(roommateCount),
              moveInDate: new Date(moveInDate || Date.now()),
              lifestyleTags: lifestyleTags
                .split(",")
                .map((tag) => tag.trim())
                .filter((tag) => tag.length > 0),
            },
          });
          break;
      }

      const postId = await UnifiedCommunityService.getInstance().createCommunityPost(postData);
      showBanner({ type: "success", message: "Post created successfully" });
      onPostCreated(postId);
      handleClose();
    } catch (error) {
      showBanner({ type: "error", message: "Failed to create post. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  const renderPostTypeSelector = () => (
    <View style={styles.typeSelector}>
      {[
        { id: "post", label: "General Post", icon: "chatbubble" },
        { id: "marketplace", label: "Sell Item", icon: "bag" },
        { id: "room", label: "List Room", icon: "home" },
        { id: "roommate", label: "Find Roommate", icon: "people" },
      ].map((type) => (
        <TouchableOpacity
          key={type.id}
          style={[styles.typeButton, createType === type.id && { backgroundColor: colors.primary }]}
          onPress={() => setCreateType(type.id as any)}
        >
          <Ionicons
            name={type.icon as keyof typeof Ionicons.glyphMap}
            size={20}
            color={createType === type.id ? "white" : colors.text}
          />
          <Text style={[styles.typeButtonText, { color: createType === type.id ? "white" : colors.text }]}>
            {type.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderGeneralForm = () => (
    <View style={styles.formSection}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Post Details</Text>

      <TextInput
        style={[
          styles.input,
          {
            color: colors.text,
            backgroundColor: isDark ? "#374151" : "#F9FAFB",
            borderColor: colors.border,
          },
        ]}
        placeholder="What's on your mind?"
        placeholderTextColor={colors.textSecondary}
        value={title}
        onChangeText={setTitle}
        multiline
        numberOfLines={3}
      />

      <TextInput
        style={[
          styles.input,
          {
            color: colors.text,
            backgroundColor: isDark ? "#374151" : "#F9FAFB",
            borderColor: colors.border,
          },
        ]}
        placeholder="Add tags (separated by commas)"
        placeholderTextColor={colors.textSecondary}
        value={tags}
        onChangeText={setTags}
      />

      <View style={styles.imageSection}>
        <TouchableOpacity style={styles.addImageButton} onPress={pickImage}>
          <Ionicons name="camera" size={24} color={colors.primary} />
          <Text style={[styles.addImageText, { color: colors.primary }]}>Add Image</Text>
        </TouchableOpacity>

        {images.map((image, index) => (
          <View key={index} style={styles.imageContainer}>
            <Image source={{ uri: image }} style={styles.image} />
            <TouchableOpacity style={styles.removeImageButton} onPress={() => removeImage(index)}>
              <Ionicons name="close-circle" size={20} color="red" />
            </TouchableOpacity>
          </View>
        ))}
      </View>
    </View>
  );

  const renderMarketplaceForm = () => (
    <View style={styles.formSection}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Item Details</Text>

      <TextInput
        style={[
          styles.input,
          {
            color: colors.text,
            backgroundColor: isDark ? "#374151" : "#F9FAFB",
            borderColor: colors.border,
          },
        ]}
        placeholder="Item title"
        placeholderTextColor={colors.textSecondary}
        value={title}
        onChangeText={setTitle}
      />

      <TextInput
        style={[
          styles.input,
          {
            color: colors.text,
            backgroundColor: isDark ? "#374151" : "#F9FAFB",
            borderColor: colors.border,
          },
        ]}
        placeholder="Description"
        placeholderTextColor={colors.textSecondary}
        value={content}
        onChangeText={setContent}
        multiline
        numberOfLines={3}
      />

      <View style={styles.row}>
        <TextInput
          style={[
            styles.inputHalf,
            {
              color: colors.text,
              backgroundColor: isDark ? "#374151" : "#F9FAFB",
              borderColor: colors.border,
            },
          ]}
          placeholder="Price ($)"
          placeholderTextColor={colors.textSecondary}
          value={price}
          onChangeText={setPrice}
          keyboardType="numeric"
        />

        <TouchableOpacity style={styles.dropdown}>
          <Text style={[styles.dropdownText, { color: colors.text }]}>
            {category.charAt(0).toUpperCase() + category.slice(1)}
          </Text>
          <Ionicons name="chevron-down" size={16} color={colors.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.row}>
        <TouchableOpacity style={styles.dropdown}>
          <Text style={[styles.dropdownText, { color: colors.text }]}>
            {condition.charAt(0).toUpperCase() + condition.slice(1)}
          </Text>
          <Ionicons name="chevron-down" size={16} color={colors.text} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toggleButton, isNegotiable && { backgroundColor: colors.primary }]}
          onPress={() => setIsNegotiable(!isNegotiable)}
        >
          <Text style={[styles.toggleText, { color: isNegotiable ? "white" : colors.text }]}>
            {isNegotiable ? "Negotiable" : "Fixed Price"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderRoomForm = () => (
    <View style={styles.formSection}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Room Details</Text>

      <TextInput
        style={[
          styles.input,
          {
            color: colors.text,
            backgroundColor: isDark ? "#374151" : "#F9FAFB",
            borderColor: colors.border,
          },
        ]}
        placeholder="Room title"
        placeholderTextColor={colors.textSecondary}
        value={title}
        onChangeText={setTitle}
      />

      <TextInput
        style={[
          styles.input,
          {
            color: colors.text,
            backgroundColor: isDark ? "#374151" : "#F9FAFB",
            borderColor: colors.border,
          },
        ]}
        placeholder="Description"
        placeholderTextColor={colors.textSecondary}
        value={content}
        onChangeText={setContent}
        multiline
        numberOfLines={3}
      />

      <View style={styles.row}>
        <TextInput
          style={[
            styles.inputHalf,
            {
              color: colors.text,
              backgroundColor: isDark ? "#374151" : "#F9FAFB",
              borderColor: colors.border,
            },
          ]}
          placeholder="Rent/month ($)"
          placeholderTextColor={colors.textSecondary}
          value={rent}
          onChangeText={setRent}
          keyboardType="numeric"
        />

        <TouchableOpacity style={styles.dropdown}>
          <Text style={[styles.dropdownText, { color: colors.text }]}>
            {roomType.charAt(0).toUpperCase() + roomType.slice(1)}
          </Text>
          <Ionicons name="chevron-down" size={16} color={colors.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.row}>
        <TextInput
          style={[
            styles.inputHalf,
            {
              color: colors.text,
              backgroundColor: isDark ? "#374151" : "#F9FAFB",
              borderColor: colors.border,
            },
          ]}
          placeholder="Utilities/month ($)"
          placeholderTextColor={colors.textSecondary}
          value={utilities}
          onChangeText={setUtilities}
          keyboardType="numeric"
        />

        <TextInput
          style={[
            styles.inputHalf,
            {
              color: colors.text,
              backgroundColor: isDark ? "#374151" : "#F9FAFB",
              borderColor: colors.border,
            },
          ]}
          placeholder="Deposit ($)"
          placeholderTextColor={colors.textSecondary}
          value={deposit}
          onChangeText={setDeposit}
          keyboardType="numeric"
        />
      </View>
    </View>
  );

  const renderRoommateForm = () => (
    <View style={styles.formSection}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Roommate Search</Text>

      <TextInput
        style={[
          styles.input,
          {
            color: colors.text,
            backgroundColor: isDark ? "#374151" : "#F9FAFB",
            borderColor: colors.border,
          },
        ]}
        placeholder="Looking for roommate"
        placeholderTextColor={colors.textSecondary}
        value={title}
        onChangeText={setTitle}
      />

      <TextInput
        style={[
          styles.input,
          {
            color: colors.text,
            backgroundColor: isDark ? "#374151" : "#F9FAFB",
            borderColor: colors.border,
          },
        ]}
        placeholder="Tell us about yourself and what you're looking for"
        placeholderTextColor={colors.textSecondary}
        value={content}
        onChangeText={setContent}
        multiline
        numberOfLines={4}
      />

      <View style={styles.row}>
        <TextInput
          style={[
            styles.inputHalf,
            {
              color: colors.text,
              backgroundColor: isDark ? "#374151" : "#F9FAFB",
              borderColor: colors.border,
            },
          ]}
          placeholder="Min budget ($)"
          placeholderTextColor={colors.textSecondary}
          value={budgetMin}
          onChangeText={setBudgetMin}
          keyboardType="numeric"
        />

        <TextInput
          style={[
            styles.inputHalf,
            {
              color: colors.text,
              backgroundColor: isDark ? "#374151" : "#F9FAFB",
              borderColor: colors.border,
            },
          ]}
          placeholder="Max budget ($)"
          placeholderTextColor={colors.textSecondary}
          value={budgetMax}
          onChangeText={setBudgetMax}
          keyboardType="numeric"
        />
      </View>

      <TextInput
        style={[
          styles.input,
          {
            color: colors.text,
            backgroundColor: isDark ? "#374151" : "#F9FAFB",
            borderColor: colors.border,
          },
        ]}
        placeholder="Lifestyle tags (quiet, clean, social, etc.)"
        placeholderTextColor={colors.textSecondary}
        value={lifestyleTags}
        onChangeText={setLifestyleTags}
      />
    </View>
  );

  const renderForm = () => {
    switch (createType) {
      case "post":
        return renderGeneralForm();
      case "marketplace":
        return renderMarketplaceForm();
      case "room":
        return renderRoomForm();
      case "roommate":
        return renderRoommateForm();
      default:
        return null;
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={handleClose}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Create {createType.charAt(0).toUpperCase() + createType.slice(1)}
          </Text>
          <TouchableOpacity
            style={[styles.publishButton, { backgroundColor: colors.primary }]}
            onPress={createPost}
            disabled={isLoading}
          >
            <Text style={styles.publishText}>{isLoading ? "Creating..." : "Publish"}</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          {/* Post Type Selector */}
          {renderPostTypeSelector()}

          {/* Form */}
          {renderForm()}

          {/* Privacy Settings */}
          <View style={styles.formSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Privacy</Text>
            <TouchableOpacity style={styles.privacyToggle} onPress={() => setIsPublic(!isPublic)}>
              <Ionicons name={isPublic ? "globe" : "lock-closed"} size={20} color={colors.text} />
              <Text style={[styles.privacyText, { color: colors.text }]}>
                {isPublic ? "Public - Visible to all community members" : "Private - Only visible to friends"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  publishButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  publishText: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  typeSelector: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginVertical: 20,
  },
  typeButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  typeButtonText: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: "500",
  },
  formSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
  },
  input: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    fontSize: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  inputHalf: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    fontSize: 16,
    borderWidth: 1,
    marginRight: 8,
  },
  row: {
    flexDirection: "row",
    marginBottom: 12,
  },
  dropdown: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#F9FAFB",
  },
  dropdownText: {
    fontSize: 16,
    fontWeight: "500",
  },
  toggleButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    alignItems: "center",
  },
  toggleText: {
    fontSize: 14,
    fontWeight: "500",
  },
  imageSection: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
  },
  addImageButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#E5E7EB",
    borderStyle: "dashed",
    marginRight: 12,
    marginBottom: 12,
  },
  addImageText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: "500",
  },
  imageContainer: {
    position: "relative",
    marginRight: 12,
    marginBottom: 12,
  },
  image: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  removeImageButton: {
    position: "absolute",
    top: -8,
    right: -8,
    backgroundColor: "white",
    borderRadius: 10,
  },
  privacyToggle: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  privacyText: {
    marginLeft: 12,
    fontSize: 14,
  },
});
