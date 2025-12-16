/**
 * RideTemplatesScreen
 * 
 * Manages ride templates - view, use, edit, and delete user templates
 * Shows default templates and user-created templates
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  RefreshControl,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { format } from 'date-fns';

import TopBar from '../components/TopBar';
import { BoldCard, BoldActionButton, SectionHeader } from '../components/UIComponents';
import { useTheme } from '../context/ThemeContext';
import { getCurrentUserId } from '../utils/authUtils';
import { RootStackParamList } from '../types/navigation';
import { templatesService, RideshareTemplate } from '../services/facade/templatesService';
import AppIcon from '../components/AppIcon';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function RideTemplatesScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const userId = getCurrentUserId();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [templates, setTemplates] = useState<RideshareTemplate[]>([]);
  const [selectedTab, setSelectedTab] = useState<'my' | 'default'>('my');

  const loadTemplates = async () => {
    if (!userId) return;
    try {
      const allTemplates = await templatesService.getUserTemplates(userId, 'rideshare');
      const defaultTemplates = await templatesService.getDefaultTemplates('rideshare');
      setTemplates([...allTemplates, ...defaultTemplates].filter((t): t is RideshareTemplate => t.type === 'rideshare'));
    } catch (error) {
      console.error('Failed to load ride templates:', error);
      Alert.alert('Error', 'Failed to load templates');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadTemplates();
  }, [userId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTemplates();
  };

  const userTemplates = useMemo(() => {
    return templates.filter(t => !t.isDefault && t.userId === userId);
  }, [templates, userId]);

  const defaultTemplates = useMemo(() => {
    return templates.filter(t => t.isDefault);
  }, [templates]);

  const displayedTemplates = selectedTab === 'my' ? userTemplates : defaultTemplates;

  const handleUseTemplate = (template: RideshareTemplate) => {
    // Navigate to CreateRide with template pre-filled
    navigation.navigate('CreateRide', {
      template: {
        description: template.name,
        fromLocation: template.fromLocation,
        toLocation: template.toLocation,
        costType: template.rateType || 'per_mile',
        fixedCost: template.rateType === 'fixed' ? template.rate?.toString() : undefined,
        distance: template.rateType === 'per_mile' ? undefined : undefined, // Would need to calculate or store
        perMileRate: template.rateType === 'per_mile' ? template.rate?.toString() : undefined,
      },
    });
    
    // Increment usage
    templatesService.incrementUsage(template.id).catch(console.error);
  };

  const handleDeleteTemplate = async (template: RideshareTemplate) => {
    if (template.isDefault) {
      Alert.alert('Cannot Delete', 'Default templates cannot be deleted');
      return;
    }

    Alert.alert(
      'Delete Template',
      `Are you sure you want to delete "${template.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await templatesService.deleteTemplate(template.id);
              await loadTemplates();
            } catch (error) {
              console.error('Failed to delete template:', error);
              Alert.alert('Error', 'Failed to delete template');
            }
          },
        },
      ]
    );
  };

  const getRouteDisplay = (template: RideshareTemplate): string => {
    if (template.fromLocation && template.toLocation) {
      return `${template.fromLocation} → ${template.toLocation}`;
    }
    return template.description || 'No route details';
  };

  const getRateDisplay = (template: RideshareTemplate): string => {
    if (!template.rate) return '';
    const rateType = template.rateType || 'fixed';
    if (rateType === 'per_mile') {
      return `$${template.rate.toFixed(2)}/mi`;
    }
    return `$${template.rate.toFixed(2)}`;
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <TopBar
        title="Ride Templates"
        leftIcon="arrow-back"
        onLeftPress={() => navigation.goBack()}
        rightIcon="refresh"
        onRightPress={onRefresh}
      />

      {/* Tab Selector */}
      <View style={{ flexDirection: 'row', paddingHorizontal: 16, paddingTop: 16, gap: 8 }}>
        <Pressable
          onPress={() => setSelectedTab('my')}
          style={{
            flex: 1,
            paddingVertical: 10,
            borderRadius: 12,
            backgroundColor: selectedTab === 'my' ? colors.primary : colors.surfaceVariant,
            alignItems: 'center',
          }}
        >
          <Text style={{
            fontSize: 14,
            fontWeight: '600',
            color: selectedTab === 'my' ? 'white' : colors.textSecondary,
          }}>
            My Templates ({userTemplates.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setSelectedTab('default')}
          style={{
            flex: 1,
            paddingVertical: 10,
            borderRadius: 12,
            backgroundColor: selectedTab === 'default' ? colors.primary : colors.surfaceVariant,
            alignItems: 'center',
          }}
        >
          <Text style={{
            fontSize: 14,
            fontWeight: '600',
            color: selectedTab === 'default' ? 'white' : colors.textSecondary,
          }}>
            Default Templates ({defaultTemplates.length})
          </Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : displayedTemplates.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 }}>
          <AppIcon name="document-text" size={64} color={colors.textSecondary} />
          <Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary, marginTop: 16, textAlign: 'center' }}>
            No {selectedTab === 'my' ? 'user' : 'default'} templates
          </Text>
          <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 8, textAlign: 'center' }}>
            {selectedTab === 'my' 
              ? 'Create a ride and save it as a template to see it here' 
              : 'Default templates will appear here'}
          </Text>
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 16 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
        >
          <SectionHeader 
            title={selectedTab === 'my' ? 'My Templates' : 'Default Templates'} 
            icon="document-text" 
            style={{ marginBottom: 16 }} 
          />
          
          {displayedTemplates.map((template, index) => (
            <Animated.View key={template.id} entering={FadeInUp.delay(index * 50)}>
              <BoldCard
                color={colors.surface}
                style={{ marginBottom: 16, padding: 16 }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                      <View style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: colors.primary + '20',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12,
                      }}>
                        <Text style={{ fontSize: 20 }}>🚗</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>
                          {template.name}
                        </Text>
                        {template.isDefault && (
                          <View style={{ 
                            backgroundColor: colors.accent + '20', 
                            borderRadius: 6, 
                            paddingHorizontal: 6, 
                            paddingVertical: 2,
                            alignSelf: 'flex-start',
                            marginTop: 4,
                          }}>
                            <Text style={{ fontSize: 10, fontWeight: '600', color: colors.accent }}>
                              DEFAULT
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>

                    <View style={{ marginLeft: 52, gap: 6 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <AppIcon name="location" size={14} color={colors.textSecondary} />
                        <Text style={{ fontSize: 13, color: colors.textSecondary, marginLeft: 6 }}>
                          {getRouteDisplay(template)}
                        </Text>
                      </View>

                      {template.rate && (
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <AppIcon name="cash" size={14} color={colors.textSecondary} />
                          <Text style={{ fontSize: 13, color: colors.textSecondary, marginLeft: 6 }}>
                            {getRateDisplay(template)}
                          </Text>
                        </View>
                      )}

                      {template.description && (
                        <Text style={{ fontSize: 12, color: colors.textTertiary, marginTop: 4 }}>
                          {template.description}
                        </Text>
                      )}

                      {template.usageCount !== undefined && template.usageCount > 0 && (
                        <Text style={{ fontSize: 11, color: colors.textTertiary, marginTop: 4 }}>
                          Used {template.usageCount} time{template.usageCount > 1 ? 's' : ''}
                        </Text>
                      )}
                    </View>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
                  <BoldActionButton
                    title="Use"
                    icon="checkmark-circle"
                    color={colors.primary}
                    onPress={() => handleUseTemplate(template)}
                    size="small"
                    fullWidth
                  />
                  {!template.isDefault && (
                    <BoldActionButton
                      title="Delete"
                      icon="trash"
                      color={colors.error}
                      onPress={() => handleDeleteTemplate(template)}
                      size="small"
                      fullWidth
                    />
                  )}
                </View>
              </BoldCard>
            </Animated.View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Styles handled inline for simplicity
});

