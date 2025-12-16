/**
 * @fileoverview Quick Comment Modal
 * 
 * Allows users to quickly add comments without leaving the feed
 * Features:
 * - Inline commenting
 * - Quick reply templates
 * - Character counter
 * - Auto-focus input
 * 
 * @module QuickCommentModal
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import QuickReplyTemplates from './QuickReplyTemplates';

interface QuickCommentModalProps {
  visible: boolean;
  itemId: string;
  itemType: string;
  itemTitle: string;
  onClose: () => void;
  onSubmit: (comment: string) => Promise<void>;
}

const QUICK_REPLIES = [
  "Interested! 👍",
  "Is this still available?",
  "Can we chat about this?",
  "Looks great!",
  "What's the best price?",
  "When can I see it?",
];

export default function QuickCommentModal({
  visible,
  itemId,
  itemType,
  itemTitle,
  onClose,
  onSubmit
}: QuickCommentModalProps) {
  const { colors, isDark } = useTheme();
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<TextInput>(null);

  // Auto-focus input when modal opens
  useEffect(() => {
    if (visible) {
      // Small delay to ensure modal is fully rendered
      setTimeout(() => {
        inputRef.current?.focus();
      }, 300);
    } else {
      // Reset state when closing
      setComment('');
      setIsSubmitting(false);
    }
  }, [visible]);

  const handleSubmit = async () => {
    if (!comment.trim()) {
      return;
    }

    setIsSubmitting(true);
    
    try {
      await onSubmit(comment.trim());
      
      // Success feedback
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setComment('');
      onClose();
    } catch (error) {
      console.error('Failed to post comment:', error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      // Error is handled by parent component
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickReply = (template: string) => {
    setComment(template);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Focus input after selecting template
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const isValid = comment.trim().length >= 1 && comment.length <= 500;
  const canSubmit = isValid && !isSubmitting;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        {/* Backdrop */}
        <Pressable
          style={[styles.backdrop, { backgroundColor: isDark ? 'rgba(0,0,0,0.9)' : 'rgba(0,0,0,0.5)' }]}
          onPress={onClose}
        />

        {/* Modal Content */}
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={styles.headerLeft}>
              <Ionicons name="chatbubble" size={20} color={colors.primary} />
              <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
                Add Comment
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={styles.closeButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* Post Preview */}
          <View style={[styles.previewSection, { backgroundColor: colors.background }]}>
            <View style={[styles.previewBadge, { backgroundColor: colors.primary + '20' }]}>
              <Ionicons name={getIconForType(itemType)} size={14} color={colors.primary} />
              <Text style={[styles.previewType, { color: colors.primary }]}>
                {itemType.charAt(0).toUpperCase() + itemType.slice(1)}
              </Text>
            </View>
            <Text style={[styles.previewTitle, { color: colors.textPrimary }]} numberOfLines={2}>
              {itemTitle}
            </Text>
          </View>

          {/* Quick Reply Templates */}
          <View style={styles.templatesSection}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
              Quick Replies
            </Text>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.templatesScroll}
            >
              {QUICK_REPLIES.map((template, index) => (
                <Pressable
                  key={index}
                  style={[styles.templateChip, { 
                    backgroundColor: colors.background,
                    borderColor: colors.border 
                  }]}
                  onPress={() => handleQuickReply(template)}
                >
                  <Text style={[styles.templateText, { color: colors.textPrimary }]}>
                    {template}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* Comment Input */}
          <View style={styles.inputSection}>
            <TextInput
              ref={inputRef}
              style={[styles.input, { 
                backgroundColor: colors.background,
                borderColor: colors.border,
                color: colors.textPrimary 
              }]}
              placeholder="Write your comment..."
              placeholderTextColor={colors.textTertiary}
              value={comment}
              onChangeText={setComment}
              multiline
              maxLength={500}
              numberOfLines={4}
              textAlignVertical="top"
              autoCapitalize="sentences"
              autoCorrect={true}
            />
            <View style={styles.inputFooter}>
              <Text style={[
                styles.charCounter,
                { color: comment.length > 450 ? colors.error : colors.textTertiary }
              ]}>
                {comment.length}/500
              </Text>
              {comment.trim() && (
                <Pressable onPress={() => setComment('')}>
                  <Text style={[styles.clearButton, { color: colors.primary }]}>
                    Clear
                  </Text>
                </Pressable>
              )}
            </View>
          </View>

          {/* Actions */}
          <View style={styles.actionsSection}>
            <Pressable
              style={[styles.cancelButton, { borderColor: colors.border }]}
              onPress={onClose}
            >
              <Text style={[styles.cancelButtonText, { color: colors.textSecondary }]}>
                Cancel
              </Text>
            </Pressable>

            <LinearGradient
              colors={canSubmit ? ['#60A5FA', '#3B82F6'] : [colors.border, colors.border]}
              style={styles.submitButtonGradient}
            >
              <Pressable
                style={styles.submitButton}
                onPress={handleSubmit}
                disabled={!canSubmit}
              >
                {isSubmitting ? (
                  <>
                    <ActivityIndicator size="small" color="white" />
                    <Text style={styles.submitButtonText}>Posting...</Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="send" size={18} color="white" />
                    <Text style={styles.submitButtonText}>Post Comment</Text>
                  </>
                )}
              </Pressable>
            </LinearGradient>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// Helper function to get icon for content type
function getIconForType(type: string): keyof typeof Ionicons.glyphMap {
  switch (type) {
    case 'post': return 'chatbubble';
    case 'marketplace': return 'bag';
    case 'room': return 'home';
    case 'roommate': return 'people';
    case 'event': return 'calendar';
    default: return 'document';
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  closeButton: {
    padding: 4,
  },
  previewSection: {
    padding: 16,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    gap: 8,
  },
  previewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  previewType: {
    fontSize: 12,
    fontWeight: '600',
  },
  previewTitle: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
  },
  templatesSection: {
    paddingHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
  },
  templatesScroll: {
    gap: 8,
    paddingRight: 16,
  },
  templateChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  templateText: {
    fontSize: 13,
    fontWeight: '500',
  },
  inputSection: {
    paddingHorizontal: 16,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    minHeight: 100,
    maxHeight: 150,
  },
  inputFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingHorizontal: 4,
  },
  charCounter: {
    fontSize: 12,
    fontWeight: '500',
  },
  clearButton: {
    fontSize: 14,
    fontWeight: '600',
  },
  actionsSection: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    paddingTop: 20,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  submitButtonGradient: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
});

