import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import ModernCreationWizard from './ModernCreationWizard';

type CommunityCreationRouteProp = RouteProp<{
  CommunityCreation: {
    type: 'post' | 'marketplace' | 'room' | 'roommate' | 'event';
    context?: any;
  };
}, 'CommunityCreation'>;

export default function CommunityCreationRouter() {
  const route = useRoute<CommunityCreationRouteProp>();
  const { colors } = useTheme();
  
  const { type, context } = route.params;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ModernCreationWizard reads type/context from route; props are unsupported */}
      <ModernCreationWizard />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
