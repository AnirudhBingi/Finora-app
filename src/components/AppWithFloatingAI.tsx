import React from 'react';
import { View } from 'react-native';
import AppNavigator from '../navigation/AppNavigator';
import FloatingAIChatButton from './FloatingAIChatButton';

export default function AppWithFloatingAI() {
  return (
    <View style={{ flex: 1 }}>
      <AppNavigator />
      <FloatingAIChatButton />
    </View>
  );
}
