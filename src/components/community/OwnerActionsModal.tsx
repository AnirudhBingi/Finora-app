import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import * as Haptics from 'expo-haptics';

interface OwnerActionsModalProps {
  visible: boolean;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onMarkAsSold?: () => void;
  onDuplicate: () => void;
  contentType: string;
  isMarketplace?: boolean;
}

export default function OwnerActionsModal({
  visible,
  onClose,
  onEdit,
  onDelete,
  onMarkAsSold,
  onDuplicate,
  contentType,
  isMarketplace = false,
}: OwnerActionsModalProps) {
  const { colors } = useTheme();

  const handleDelete = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      'Delete Content',
      'Are you sure you want to delete this content? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel', onPress: onClose },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            onDelete();
            onClose();
          },
        },
      ]
    );
  };

  const actions = [
    {
      id: 'edit',
      label: 'Edit',
      icon: 'create-outline' as const,
      color: colors.primary,
      onPress: () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onEdit();
        onClose();
      },
    },
    ...(isMarketplace
      ? [
          {
            id: 'markAsSold',
            label: 'Mark as Sold',
            icon: 'checkmark-circle-outline' as const,
            color: '#10B981',
            onPress: () => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onMarkAsSold?.();
              onClose();
            },
          },
        ]
      : []),
    {
      id: 'duplicate',
      label: 'Duplicate',
      icon: 'copy-outline' as const,
      color: '#F59E0B',
      onPress: () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onDuplicate();
        onClose();
      },
    },
    {
      id: 'delete',
      label: 'Delete',
      icon: 'trash-outline' as const,
      color: colors.error,
      onPress: handleDelete,
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        style={styles.overlay}
        onPress={onClose}
      >
        <Pressable
          style={[styles.modal, { backgroundColor: colors.surface }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              Content Actions
            </Text>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.actionsList}>
            {actions.map((action) => (
              <Pressable
                key={action.id}
                style={[
                  styles.actionItem,
                  { borderBottomColor: colors.border },
                  action.id === 'delete' && styles.deleteAction,
                ]}
                onPress={action.onPress}
              >
                <Ionicons name={action.icon} size={24} color={action.color} />
                <Text style={[styles.actionLabel, { color: action.color }]}>
                  {action.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modal: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 32,
    maxHeight: '70%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  closeButton: {
    padding: 4,
  },
  actionsList: {
    paddingVertical: 8,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    gap: 16,
    borderBottomWidth: 1,
  },
  deleteAction: {
    marginTop: 8,
  },
  actionLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
});

