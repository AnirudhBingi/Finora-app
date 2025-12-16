import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, Switch } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppIcon from '../components/AppIcon';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useProfileStore } from '../state/stores/useProfileStore';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import TopBar from '../components/TopBar';
import { BoldActionButton, BoldMetricCard } from '../components/UIComponents';
import { useNavigation } from '@react-navigation/native';

export default function AccessibilitySettingsScreen() {
  const { colors, isDark } = useTheme();
  const { settings, setSettings } = useProfileStore();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  
  const a11y = settings.accessibility || { 
    fontScale: 'medium', 
    reduceMotion: false, 
    highContrast: false, 
    haptics: true 
  };

  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    display: true,
    interaction: true,
    reading: true,
    vision: true
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  function toggle(key: keyof typeof a11y) {
    setSettings({ accessibility: { ...a11y, [key]: !a11y[key] } });
  }

  const CollapsibleSectionHeader = ({
    title, 
    subtitle,
    icon, 
    isExpanded,
    onToggle,
    color = colors.primary,
    style
  }: {
    title: string;
    subtitle: string;
    icon: string;
    isExpanded: boolean;
    onToggle: () => void;
    color?: string;
    style?: object;
  }) => (
    <Pressable onPress={onToggle} style={[{ marginHorizontal: 16, marginBottom: 16 }, style]}>
    <View style={{ 
      flexDirection: 'row', 
      alignItems: 'center', 
      justifyContent: 'space-between', 
        padding: 16,
        backgroundColor: color,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: color,
    }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <View style={{
              width: 32, 
              height: 32, 
              borderRadius: 16, 
            backgroundColor: 'rgba(255,255,255,0.2)',
              alignItems: 'center', 
              justifyContent: 'center',
              marginRight: 12,
          }}>
            <AppIcon name={icon as any} size={18} color="white" />
          </View>
        <View style={{ flex: 1 }}>
          <Text style={{ 
              fontWeight: '600',
              fontSize: 16,
              color: 'white'
          }}>
            {title}
          </Text>
            <Text style={{ 
              fontSize: 14, 
              marginTop: 2,
              color: 'rgba(255,255,255,0.8)'
            }}>
              {subtitle}
            </Text>
          </View>
        </View>
        <AppIcon
          name={(isExpanded ? 'chevron-up' : 'chevron-down') as any}
          size={20}
          color="white"
        />
    </View>
    </Pressable>
  );

  const FontSizeSelector = () => (
    <View style={{ marginBottom: 16 }}>
      <Text style={{ 
        fontSize: 14, 
        fontWeight: '500', 
        marginBottom: 12, 
        color: colors.textSecondary 
      }}>
        Text Size
      </Text>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {(['small', 'medium', 'large'] as const).map(size => (
          <Pressable 
            key={size} 
            onPress={() => setSettings({ accessibility: { ...a11y, fontScale: size } })}
            style={({ pressed }) => [
              {
              flex: 1, 
              paddingVertical: 12, 
              paddingHorizontal: 16, 
              borderRadius: 12, 
              alignItems: 'center',
                backgroundColor: pressed ? colors.ripple : (a11y.fontScale === size ? colors.primary : colors.surface),
              borderWidth: 1,
              borderColor: a11y.fontScale === size ? colors.primary : colors.border
              }
            ]}
          >
            <Text 
              style={{ 
                fontWeight: '600',
                color: a11y.fontScale === size ? colors.textInverse : colors.textPrimary,
                fontSize: size === 'small' ? 14 : size === 'medium' ? 16 : 18
              }}
            >
              {size.charAt(0).toUpperCase() + size.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  return (
    <View style={{ 
      flex: 1, 
      backgroundColor: colors.background
    }}>
      <TopBar
        variant="screen"
        title="Accessibility"
        subtitle="Adjust visual and interaction preferences"
      />

      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100, paddingHorizontal: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Display Settings */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 24 }}>
          <CollapsibleSectionHeader
          title="Display"
            subtitle="Visual appearance and text settings"
          icon="eye"
            isExpanded={expandedSections.display}
            onToggle={() => toggleSection('display')}
            color="#3B82F6"
          />
          
          {expandedSections.display && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              <FontSizeSelector />
              
              {[
                {
                  title: "High Contrast",
                  subtitle: "Increase contrast for better visibility",
                  value: a11y.highContrast,
                  onToggle: (value: boolean) => toggle('highContrast'),
                  type: "switch" as const,
                  icon: "contrast" as keyof typeof Ionicons.glyphMap,
                  color: "#3B82F6"
                },
                {
                  title: "Dark Mode",
                  subtitle: "Use dark theme for better readability",
                  value: settings.theme === 'dark',
                  onToggle: (value: boolean) => setSettings({ theme: value ? 'dark' : 'light' }),
                  type: "switch" as const,
                  icon: "moon" as keyof typeof Ionicons.glyphMap,
                  color: "#3B82F6"
                }
              ].map((item, index, array) => (
                <Pressable
                  key={item.title}
                  style={({ pressed }) => [
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 12,
                      backgroundColor: pressed ? colors.ripple : 'transparent',
                    },
                    index < array.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                    }
                  ]}
                  onPress={() => item.onToggle(!item.value)}
                >
                  <View style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: colors.surfaceVariant,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    <AppIcon name={item.icon as any} size={18} color={item.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: colors.textPrimary
                    }}>
                      {item.title}
                    </Text>
                    <Text style={{
                      fontSize: 12,
                      color: colors.textSecondary,
                      marginTop: 2
                    }}>
                      {item.subtitle}
                    </Text>
                  </View>
                  {item.type === 'switch' && (
                    <Switch
                      value={item.value}
                      onValueChange={item.onToggle}
                      trackColor={{ false: colors.border, true: item.color + '40' }}
                      thumbColor={item.value ? item.color : colors.textTertiary}
                    />
                  )}
                </Pressable>
              ))}
            </View>
          )}
        </Animated.View>

        {/* Interaction Settings */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 24 }}>
          <CollapsibleSectionHeader
          title="Interaction"
            subtitle="Touch and feedback preferences"
          icon="hand-left"
            isExpanded={expandedSections.interaction}
            onToggle={() => toggleSection('interaction')}
            color="#10B981"
          />
          
          {expandedSections.interaction && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              {[
                {
                  title: "Reduce Motion",
                  subtitle: "Minimize animations and transitions",
                  value: a11y.reduceMotion,
                  onToggle: (value: boolean) => toggle('reduceMotion'),
                  type: "switch" as const,
                  icon: "pause-circle" as keyof typeof Ionicons.glyphMap,
                  color: "#10B981"
                },
                {
                  title: "Haptic Feedback",
                  subtitle: "Provide tactile feedback for interactions",
                  value: a11y.haptics,
                  onToggle: (value: boolean) => toggle('haptics'),
                  type: "switch" as const,
                  icon: "phone-portrait" as keyof typeof Ionicons.glyphMap,
                  color: "#10B981"
                },
                {
                  title: "Sound Effects",
                  subtitle: "Play sounds for important actions",
                  value: true,
                  onToggle: (_value: boolean) => {},
                  type: "switch" as const,
                  icon: "volume-high" as keyof typeof Ionicons.glyphMap,
                  color: "#10B981"
                }
              ].map((item, index, array) => (
                <Pressable
                  key={item.title}
                  style={({ pressed }) => [
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 12,
                      backgroundColor: pressed ? colors.ripple : 'transparent',
                    },
                    index < array.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                    }
                  ]}
                  onPress={() => item.onToggle(!item.value)}
                >
                  <View style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: colors.surfaceVariant,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    <AppIcon name={item.icon as any} size={18} color={item.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: colors.textPrimary
                    }}>
                      {item.title}
                    </Text>
                    <Text style={{
                      fontSize: 12,
                      color: colors.textSecondary,
                      marginTop: 2
                    }}>
                      {item.subtitle}
                    </Text>
                  </View>
                  {item.type === 'switch' && (
                    <Switch
                      value={item.value}
                      onValueChange={item.onToggle}
                      trackColor={{ false: colors.border, true: item.color + '40' }}
                      thumbColor={item.value ? item.color : colors.textTertiary}
                    />
                  )}
                </Pressable>
              ))}
            </View>
          )}
        </Animated.View>

        {/* Reading & Navigation */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 24 }}>
          <CollapsibleSectionHeader
          title="Reading & Navigation"
            subtitle="Screen reader and navigation support"
          icon="book"
            isExpanded={expandedSections.reading}
            onToggle={() => toggleSection('reading')}
            color="#F59E0B"
          />
          
          {expandedSections.reading && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              {[
                {
                  title: "Screen Reader Support",
                  subtitle: "Optimize for screen readers",
                  value: true,
                  onToggle: (_value: boolean) => {},
                  type: "switch" as const,
                  icon: "accessibility" as keyof typeof Ionicons.glyphMap,
                  color: "#F59E0B"
                },
                {
                  title: "Large Touch Targets",
                  subtitle: "Increase size of interactive elements",
                  value: false,
                  onToggle: (_value: boolean) => {},
                  type: "switch" as const,
                  icon: "hand-left" as keyof typeof Ionicons.glyphMap,
                  color: "#F59E0B"
                },
                {
                  title: "Auto-Play Prevention",
                  subtitle: "Prevent automatic media playback",
                  value: true,
                  onToggle: (_value: boolean) => {},
                  type: "switch" as const,
                  icon: "play-circle" as keyof typeof Ionicons.glyphMap,
                  color: "#F59E0B"
                }
              ].map((item, index, array) => (
                <Pressable
                  key={item.title}
                  style={({ pressed }) => [
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 12,
                      backgroundColor: pressed ? colors.ripple : 'transparent',
                    },
                    index < array.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                    }
                  ]}
                  onPress={() => item.onToggle(!item.value)}
                >
                  <View style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: colors.surfaceVariant,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    <AppIcon name={item.icon as any} size={18} color={item.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: colors.textPrimary
                    }}>
                      {item.title}
                    </Text>
                    <Text style={{
                      fontSize: 12,
                      color: colors.textSecondary,
                      marginTop: 2
                    }}>
                      {item.subtitle}
                    </Text>
                  </View>
                  {item.type === 'switch' && (
                    <Switch
                      value={item.value}
                      onValueChange={item.onToggle}
                      trackColor={{ false: colors.border, true: item.color + '40' }}
                      thumbColor={item.value ? item.color : colors.textTertiary}
                    />
                  )}
                </Pressable>
              ))}
            </View>
          )}
        </Animated.View>

        {/* Color & Vision */}
        <Animated.View entering={FadeInUp} style={{ marginTop: 24 }}>
          <CollapsibleSectionHeader
          title="Color & Vision"
            subtitle="Color accessibility and vision support"
          icon="color-palette"
            isExpanded={expandedSections.vision}
            onToggle={() => toggleSection('vision')}
            color="#EF4444"
          />
          
          {expandedSections.vision && (
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              marginHorizontal: 16,
              padding: 16,
            }}>
              {[
                {
                  title: "Color Blind Support",
                  subtitle: "Optimize colors for color vision deficiency",
                  value: false,
                  onToggle: (_value: boolean) => {},
                  type: "switch" as const,
                  icon: "eye-outline" as keyof typeof Ionicons.glyphMap,
                  color: "#EF4444"
                },
                {
                  title: "Custom Color Themes",
                  subtitle: "Choose your preferred color scheme",
                  value: false,
                  onToggle: (_value: boolean) => {},
                  type: "switch" as const,
                  icon: "brush" as keyof typeof Ionicons.glyphMap,
                  color: "#EF4444"
                }
              ].map((item, index, array) => (
                <Pressable
                  key={item.title}
                  style={({ pressed }) => [
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 12,
                      backgroundColor: pressed ? colors.ripple : 'transparent',
                    },
                    index < array.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                    }
                  ]}
                  onPress={() => item.onToggle(!item.value)}
                >
                  <View style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: colors.surfaceVariant,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    <AppIcon name={item.icon as any} size={18} color={item.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: colors.textPrimary
                    }}>
                      {item.title}
                    </Text>
                    <Text style={{
                      fontSize: 12,
                      color: colors.textSecondary,
                      marginTop: 2
                    }}>
                      {item.subtitle}
                    </Text>
                  </View>
                  {item.type === 'switch' && (
                    <Switch
                      value={item.value}
                      onValueChange={item.onToggle}
                      trackColor={{ false: colors.border, true: item.color + '40' }}
                      thumbColor={item.value ? item.color : colors.textTertiary}
                    />
                  )}
                </Pressable>
              ))}
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}