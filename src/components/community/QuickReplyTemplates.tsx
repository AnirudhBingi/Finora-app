import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

interface QuickReplyTemplatesProps {
  listingType: 'marketplace' | 'room' | 'roommate' | 'event';
  listingPrice?: number;
  onSelectTemplate: (message: string) => void;
}

const MARKETPLACE_TEMPLATES = [
  { id: 1, icon: 'checkmark-circle', text: 'Is this still available?' },
  { id: 2, icon: 'time', text: 'Can I see it today?' },
  { id: 3, icon: 'cash', text: 'Would you consider $[PRICE]?' },
  { id: 4, icon: 'help-circle', text: 'Can you share more details?' },
  { id: 5, icon: 'camera', text: 'Do you have more photos?' },
];

const ROOM_TEMPLATES = [
  { id: 1, icon: 'checkmark-circle', text: 'Is the room still available?' },
  { id: 2, icon: 'calendar', text: 'When can I view it?' },
  { id: 3, icon: 'document-text', text: 'What is the lease term?' },
  { id: 4, icon: 'paw', text: 'Are pets allowed?' },
  { id: 5, icon: 'wifi', text: 'Is WiFi included?' },
];

const ROOMMATE_TEMPLATES = [
  { id: 1, icon: 'people', text: 'I would like to know more about you!' },
  { id: 2, icon: 'calendar', text: 'When are you moving in?' },
  { id: 3, icon: 'home', text: 'Have you found a place yet?' },
  { id: 4, icon: 'chatbubbles', text: 'Want to schedule a call?' },
];

const EVENT_TEMPLATES = [
  { id: 1, icon: 'checkmark-circle', text: 'I would like to attend!' },
  { id: 2, icon: 'information-circle', text: 'Can you share more details?' },
  { id: 3, icon: 'people', text: 'Can I bring a friend?' },
  { id: 4, icon: 'location', text: 'Where exactly is it?' },
];

export default function QuickReplyTemplates({
  listingType,
  listingPrice,
  onSelectTemplate,
}: QuickReplyTemplatesProps) {
  const { colors, isDark } = useTheme();

  const templates =
    listingType === 'marketplace'
      ? MARKETPLACE_TEMPLATES
      : listingType === 'room'
      ? ROOM_TEMPLATES
      : listingType === 'roommate'
      ? ROOMMATE_TEMPLATES
      : EVENT_TEMPLATES;

  const handleTemplatePress = (templateText: string) => {
    // Replace [PRICE] placeholder with actual price
    if (templateText.includes('[PRICE]') && listingPrice) {
      const offerPrice = Math.floor(listingPrice * 0.9); // 10% discount
      templateText = templateText.replace('[PRICE]', offerPrice.toString());
    } else {
      templateText = templateText.replace('[PRICE]', '___');
    }

    onSelectTemplate(templateText);
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { borderBottomColor: isDark ? '#374151' : '#E5E7EB' }]}>
        <Ionicons name="flash" size={16} color={colors.primary} />
        <Text style={[styles.headerText, { color: colors.textPrimary }]}>
          Quick Replies
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.templatesList}
      >
        {templates.map((template) => (
          <TouchableOpacity
            key={template.id}
            style={[
              styles.templateButton,
              {
                backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
                borderColor: isDark ? '#374151' : '#E5E7EB',
              },
            ]}
            onPress={() => handleTemplatePress(template.text)}
          >
            <Ionicons
              name={template.icon as any}
              size={18}
              color={colors.primary}
              style={styles.templateIcon}
            />
            <Text style={[styles.templateText, { color: colors.textPrimary }]} numberOfLines={2}>
              {template.text}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  headerText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  templatesList: {
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  templateButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
    minWidth: 120,
    maxWidth: 180,
    flexDirection: 'row',
    alignItems: 'center',
  },
  templateIcon: {
    marginRight: 6,
  },
  templateText: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
});

