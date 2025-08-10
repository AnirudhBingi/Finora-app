import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSimpleUserStore } from '../state/useSimpleUserStore';

export default function TestNavigator() {
  const { setCurrentUser } = useSimpleUserStore();

  const handleLogin = () => {
    const testUser = {
      id: 'test-' + Date.now(),
      name: 'Test User',
      email: 'test@example.com',
      createdAt: new Date(),
      isActive: true,
      joinedAt: new Date(),
      preferences: {
        currency: 'USD',
        language: 'en',
        notifications: true,
        privacySettings: {
          showInCommunity: true,
          showDependencyScore: true,
          showActivityLevel: true,
          showInCommunityDirectory: true,
          allowSearchByEmailName: true
        }
      }
    };
    setCurrentUser(testUser);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F3F4F6' }}>
      <View style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center',
        padding: 24
      }}>
        <Text style={{ 
          fontSize: 32, 
          fontWeight: 'bold', 
          marginBottom: 16,
          color: '#111827'
        }}>
          🔧 Test Mode
        </Text>
        <Text style={{ 
          fontSize: 16, 
          marginBottom: 32,
          textAlign: 'center',
          color: '#6B7280'
        }}>
          Minimal test navigator to debug Firebase Auth issues
        </Text>
        <Pressable
          onPress={handleLogin}
          style={{
            backgroundColor: '#3B82F6',
            paddingVertical: 16,
            paddingHorizontal: 32,
            borderRadius: 12,
            marginBottom: 16
          }}
        >
          <Text style={{ color: 'white', fontSize: 16, fontWeight: '600' }}>
            🚀 Test Login (No Firebase)
          </Text>
        </Pressable>
        <Text style={{ 
          fontSize: 12, 
          color: '#6B7280',
          textAlign: 'center'
        }}>
          This tests if the basic app structure works{'\n'}
          without any Firebase Auth initialization
        </Text>
      </View>
    </SafeAreaView>
  );
}