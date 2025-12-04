import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  StyleSheet,
  Dimensions,
  Pressable,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import CreatePostFormUnified from './CreatePostFormUnified';
import TopBar from './TopBar';

const { width } = Dimensions.get("window");

interface CreatePostModalBoldProps {
  visible: boolean;
  onClose: () => void;
  onPostCreated: (postId: string) => void;
}

export default function CreatePostModalBold({ visible, onClose, onPostCreated }: CreatePostModalBoldProps) {
  const { colors } = useTheme();

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <TopBar 
          variant="modal"
          title="Create Post"
          leftIcon="close"
          onLeftPress={onClose}
          showBack={false}
          showSettings={false}
        />

        {/* Form Content */}
        <ScrollView 
          style={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
        <CreatePostFormUnified
          onClose={onClose}
          onSuccess={onPostCreated}
        />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: 4,
  },
  headerText: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '400',
    color: 'rgba(255,255,255,0.8)',
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
  },
});
