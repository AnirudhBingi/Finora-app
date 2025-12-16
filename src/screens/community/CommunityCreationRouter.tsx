import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import ModernCreationWizard from './ModernCreationWizard';

type CommunityCreationRouteProp = RouteProp<{
  CommunityCreation: {
    type?: 'post' | 'marketplace' | 'room' | 'roommate' | 'event';
    initialTab?: 'post' | 'marketplace' | 'room' | 'roommate' | 'event';
    editItemId?: string;
    context?: any;
  };
}, 'CommunityCreation'>;

export default function CommunityCreationRouter() {
  const route = useRoute<CommunityCreationRouteProp>();
  const { colors } = useTheme();
  
  // Route params are passed to ModernCreationWizard via route.params
  // The wizard reads them using useRoute hook

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ModernCreationWizard reads type/context/editItemId from route; props are unsupported */}
      <ModernCreationWizard />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
