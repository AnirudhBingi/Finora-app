import React from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  StyleSheet,
  Pressable,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import CreateRoommateFormUnified from './CreateRoommateFormUnified';
import TopBar from './TopBar';

interface CreateRoommateModalBoldProps {
  visible: boolean;
  onClose: () => void;
  onSearchCreated: (searchId: string) => void;
}

export default function CreateRoommateModalBold({ visible, onClose, onSearchCreated }: CreateRoommateModalBoldProps) {
  const { colors } = useTheme();

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <TopBar 
          variant="modal"
          title="Find Roommate"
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
        <CreateRoommateFormUnified
          onClose={onClose}
          onSuccess={onSearchCreated}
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
