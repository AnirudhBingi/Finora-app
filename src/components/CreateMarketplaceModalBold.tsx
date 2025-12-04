import React from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  StyleSheet,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import CreateMarketplaceFormUnified from './CreateMarketplaceFormUnified';
import { PrimaryGradient } from './OptimizedGradient';
import TopBar from './TopBar';

interface CreateMarketplaceModalBoldProps {
  visible: boolean;
  onClose: () => void;
  onItemCreated: (itemId: string) => void;
}

export default function CreateMarketplaceModalBold({ visible, onClose, onItemCreated }: CreateMarketplaceModalBoldProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <TopBar
          variant="modal"
          title="Sell Item"
          showBack={false}
          showSettings={false}
          showProfile={false}
          showNotifications={false}
          leftIcon="close"
          onLeftPress={onClose}
        />

        {/* Form Content */}
        <ScrollView 
          style={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <CreateMarketplaceFormUnified
            onClose={onClose}
            onSuccess={onItemCreated}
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
  content: {
    flex: 1,
  },
});
