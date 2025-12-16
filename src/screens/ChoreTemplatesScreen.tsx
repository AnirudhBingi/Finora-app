/**
 * ChoreTemplatesScreen
 * 
 * Manages chore templates - view, edit, delete user templates
 * Shows both user templates and default templates
 * Fully redesigned with theme-aware design system
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInUp } from 'react-native-reanimated';

import TopBar from '../components/TopBar';
import { BoldCard, BoldActionButton, SectionHeader } from '../components/UIComponents';
import { useTheme } from '../context/ThemeContext';
import { templatesService, ChoreTemplate } from '../services/facade/templatesService';
import { getCurrentUserId } from '../utils/authUtils';
import AppIcon from '../components/AppIcon';
import { RootStackParamList } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function ChoreTemplatesScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const userId = getCurrentUserId();

  const [userTemplates, setUserTemplates] = useState<ChoreTemplate[]>([]);
  const [defaultTemplates, setDefaultTemplates] = useState<ChoreTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'user' | 'default'>('user');

  useEffect(() => {
    loadTemplates();
  }, [userId]);

  const loadTemplates = async () => {
    if (!userId) return;
    
    setLoading(true);
    try {
      // Load user templates
      const user = await templatesService.getUserTemplates(userId, 'chore');
      setUserTemplates(user || []);

      // Load default templates
      const defaults = await templatesService.getDefaultTemplates('chore');
      setDefaultTemplates(defaults || []);
    } catch (error) {
      console.error('Failed to load templates:', error);
      Alert.alert('Error', 'Failed to load templates. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTemplates();
  };

  const handleDeleteTemplate = (template: ChoreTemplate) => {
    if (template.isDefault) {
      Alert.alert('Cannot Delete', 'Default templates cannot be deleted. You can create your own templates based on them.');
      return;
    }

    Alert.alert(
      'Delete Template',
      `Are you sure you want to delete "${template.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await templatesService.deleteTemplate(template.id);
              await loadTemplates();
              Alert.alert('Success', 'Template deleted successfully.');
            } catch (error) {
              console.error('Failed to delete template:', error);
              Alert.alert('Error', 'Failed to delete template. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleUseTemplate = (template: ChoreTemplate) => {
    // Navigate to ChoreCreate with template data
    navigation.navigate('ChoreCreate', {
      templateId: template.id,
    } as any);
  };

  const currentTemplates = selectedTab === 'user' ? userTemplates : defaultTemplates;

  const renderTemplate = (template: ChoreTemplate, index: number) => {
    const isDefault = template.isDefault || false;
    
    return (
      <Animated.View
        key={template.id}
        entering={FadeInUp.delay(index * 50)}
        style={{ marginBottom: 12 }}
      >
        <BoldCard
          color={colors.surface}
          style={{
            padding: 16,
            borderLeftWidth: 4,
            borderLeftColor: isDefault ? colors.accent : colors.primary
          }}
        >
          {/* Template Header */}
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 }}>
            <View style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: (isDefault ? colors.accent : colors.primary) + '20',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12
            }}>
              <AppIcon
                name={isDefault ? 'star' : 'document-text'}
                size={24}
                color={isDefault ? colors.accent : colors.primary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                <Text style={{
                  fontSize: 17,
                  fontWeight: '700',
                  color: colors.textPrimary,
                  flex: 1
                }}>
                  {template.name}
                </Text>
                {isDefault && (
                  <View style={{
                    backgroundColor: colors.accent + '20',
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 12,
                    marginLeft: 8
                  }}>
                    <Text style={{
                      fontSize: 10,
                      fontWeight: '700',
                      color: colors.accent,
                      textTransform: 'uppercase'
                    }}>
                      Default
                    </Text>
                  </View>
                )}
              </View>
              
              {template.description && (
                <Text style={{
                  fontSize: 14,
                  color: colors.textSecondary,
                  marginBottom: 8,
                  lineHeight: 20
                }}>
                  {template.description}
                </Text>
              )}
              
              {/* Template Meta Info */}
              <View style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 8,
                marginTop: 4
              }}>
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: colors.surfaceVariant,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 8
                }}>
                  <AppIcon name="grid" size={12} color={colors.textSecondary} />
                  <Text style={{
                    fontSize: 12,
                    color: colors.textSecondary,
                    marginLeft: 4,
                    fontWeight: '500'
                  }}>
                    {template.category || 'General'}
                  </Text>
                </View>
                
                {template.points && template.points > 0 && (
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: colors.surfaceVariant,
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 8
                  }}>
                    <AppIcon name="star" size={12} color={colors.warning} />
                    <Text style={{
                      fontSize: 12,
                      color: colors.textSecondary,
                      marginLeft: 4,
                      fontWeight: '500'
                    }}>
                      {template.points} pts
                    </Text>
                  </View>
                )}
                
                {template.isRecurring && template.recurringPattern && (
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: colors.surfaceVariant,
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 8
                  }}>
                    <AppIcon name="repeat" size={12} color={colors.info} />
                    <Text style={{
                      fontSize: 12,
                      color: colors.textSecondary,
                      marginLeft: 4,
                      fontWeight: '500'
                    }}>
                      {template.recurringPattern}
                    </Text>
                  </View>
                )}
                
                {template.usageCount && template.usageCount > 0 && (
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: colors.surfaceVariant,
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 8
                  }}>
                    <AppIcon name="stats-chart" size={12} color={colors.success} />
                    <Text style={{
                      fontSize: 12,
                      color: colors.textSecondary,
                      marginLeft: 4,
                      fontWeight: '500'
                    }}>
                      Used {template.usageCount}x
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>

          {/* Template Actions */}
          <View style={{
            flexDirection: 'row',
            gap: 8,
            marginTop: 12,
            paddingTop: 12,
            borderTopWidth: 1,
            borderTopColor: colors.border
          }}>
            <View style={{ flex: 1 }}>
              <BoldActionButton
                title="Use Template"
                icon="play"
                color={colors.primary}
                onPress={() => handleUseTemplate(template)}
                size="small"
                fullWidth
              />
            </View>
            {!isDefault && (
              <View style={{ flex: 1 }}>
                <BoldActionButton
                  title="Delete"
                  icon="trash"
                  variant="error"
                  onPress={() => handleDeleteTemplate(template)}
                  size="small"
                  fullWidth
                />
              </View>
            )}
          </View>
        </BoldCard>
      </Animated.View>
    );
  };

  const renderEmptyState = () => (
    <View style={{
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 32,
      paddingVertical: 64
    }}>
      <View style={{
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: colors.surfaceVariant,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24
      }}>
        <AppIcon
          name="document-text"
          size={40}
          color={colors.textTertiary}
        />
      </View>
      <Text style={{
        fontSize: 20,
        fontWeight: '700',
        color: colors.textPrimary,
        marginBottom: 8,
        textAlign: 'center'
      }}>
        {selectedTab === 'user'
          ? 'No Templates Yet'
          : 'No Default Templates'}
      </Text>
      <Text style={{
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 24
      }}>
        {selectedTab === 'user'
          ? 'Create a chore and save it as a template to reuse later. Templates help you quickly create similar chores.'
          : 'Default templates will appear here once they are added to the system.'}
      </Text>
      {selectedTab === 'user' && (
        <BoldActionButton
          title="Create Your First Template"
          icon="add-circle"
          variant="primary"
          onPress={() => navigation.navigate('ChoreCreate')}
          size="medium"
        />
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar
        variant="screen"
        title="Chore Templates"
        showBack
        onBackPress={() => navigation.goBack()}
      />
      
      {/* Tab Selector - Modern Design */}
      <View style={{
        backgroundColor: colors.surface,
        marginHorizontal: 16,
        marginTop: 8,
        marginBottom: 16,
        borderRadius: 12,
        padding: 4,
        borderWidth: 1,
        borderColor: colors.border
      }}>
        <View style={{ flexDirection: 'row' }}>
          <Pressable
            onPress={() => setSelectedTab('user')}
            style={{
              flex: 1,
              paddingVertical: 12,
              paddingHorizontal: 16,
              borderRadius: 8,
              backgroundColor: selectedTab === 'user' ? colors.primary : 'transparent',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Text style={{
              fontSize: 14,
              fontWeight: selectedTab === 'user' ? '700' : '500',
              color: selectedTab === 'user' ? 'white' : colors.textSecondary
            }}>
              My Templates ({userTemplates.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSelectedTab('default')}
            style={{
              flex: 1,
              paddingVertical: 12,
              paddingHorizontal: 16,
              borderRadius: 8,
              backgroundColor: selectedTab === 'default' ? colors.primary : 'transparent',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Text style={{
              fontSize: 14,
              fontWeight: selectedTab === 'default' ? '700' : '500',
              color: selectedTab === 'default' ? 'white' : colors.textSecondary
            }}>
              Default ({defaultTemplates.length})
            </Text>
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center'
        }}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={{
            fontSize: 16,
            color: colors.textSecondary,
            marginTop: 16
          }}>
            Loading templates...
          </Text>
        </View>
      ) : currentTemplates.length === 0 ? (
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        >
          {renderEmptyState()}
        </ScrollView>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            padding: 16,
            paddingBottom: Math.max(80, (insets?.bottom || 0) + 80)
          }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        >
          {/* Section Header */}
          <SectionHeader
            title={selectedTab === 'user' ? 'My Templates' : 'Default Templates'}
            subtitle={`${currentTemplates.length} template${currentTemplates.length !== 1 ? 's' : ''} available`}
            icon={selectedTab === 'user' ? 'document-text' : 'star'}
          />

          {/* Templates List */}
          <View style={{ marginTop: 8 }}>
            {currentTemplates.map((template, index) =>
              renderTemplate(template, index)
            )}
          </View>
        </ScrollView>
      )}
    </View>
  );
}
