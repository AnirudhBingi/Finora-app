/**
 * Modern Step 0: Content Type Discovery
 * 
 * Immersive content type selection with visual storytelling
 * - Animated content type cards
 * - Interactive previews and examples
 * - Gesture-based selection
 * - Visual feedback and animations
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { PanGestureHandler, State } from 'react-native-gesture-handler';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { ModernWizardState, ContentType } from '../ModernCreationWizard';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

type ContentTypeCard = {
  id: ContentType;
  title: string;
  subtitle: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  gradient: [string, string];
  examples: Array<{ text: string; icon: keyof typeof Ionicons.glyphMap }>;
  features: string[];
};

const CONTENT_TYPES: ContentTypeCard[] = [
  {
    id: 'post' as ContentType,
    title: 'Share Your Story',
    subtitle: 'Express yourself',
    description: 'Share thoughts, ask questions, or make announcements with your community',
    icon: 'chatbubble-ellipses',
    gradient: ['#667eea', '#764ba2'],
    examples: [
      { text: 'What\'s the best study spot on campus?', icon: 'help-circle' },
      { text: 'Just finished an amazing book!', icon: 'book' },
      { text: 'Looking for workout buddies', icon: 'fitness' },
    ],
    features: ['Voice-to-text', 'Smart suggestions', 'Visual enhancements']
  },
  {
    id: 'marketplace' as ContentType,
    title: 'Sell Something',
    subtitle: 'Turn clutter into cash',
    description: 'List products or services and connect with buyers in your community',
    icon: 'bag-handle',
    gradient: ['#f093fb', '#f5576c'],
    examples: [
      { text: 'Vintage camera for sale', icon: 'camera' },
      { text: 'Textbooks from last semester', icon: 'book' },
      { text: 'Design services available', icon: 'brush' },
    ],
    features: ['Price suggestions', 'Photo optimization', 'Market insights']
  },
  {
    id: 'room' as ContentType,
    title: 'List Your Space',
    subtitle: 'Find the perfect tenant',
    description: 'Rent out rooms or find roommates with our smart matching system',
    icon: 'home',
    gradient: ['#4facfe', '#00f2fe'],
    examples: [
      { text: 'Cozy 2BR near campus', icon: 'home' },
      { text: 'Private room available', icon: 'person' },
      { text: 'Shared living space', icon: 'people' },
    ],
    features: ['Virtual tours', 'Tenant screening', 'Rent optimization']
  },
  {
    id: 'roommate' as ContentType,
    title: 'Find Your Match',
    subtitle: 'Discover compatible roommates',
    description: 'Connect with like-minded people for shared living experiences',
    icon: 'people',
    gradient: ['#43e97b', '#38f9d7'],
    examples: [
      { text: 'Looking for quiet roommate', icon: 'volume-low' },
      { text: 'Social butterfly seeking fun', icon: 'happy' },
      { text: 'Study-focused and organized', icon: 'school' },
    ],
    features: ['Compatibility matching', 'Lifestyle assessment', 'Safe connections']
  },
  {
    id: 'event' as ContentType,
    title: 'Create an Event',
    subtitle: 'Bring people together',
    description: 'Organize meetups, workshops, or social events for your community',
    icon: 'calendar',
    gradient: ['#fa709a', '#fee140'],
    examples: [
      { text: 'Study group meetup', icon: 'book' },
      { text: 'Coffee chat networking', icon: 'cafe' },
      { text: 'Weekend hiking adventure', icon: 'trail-sign' },
    ],
    features: ['Event planning', 'RSVP management', 'Community building']
  }
];

interface ModernStep0Props {
  state: ModernWizardState;
  onUpdateField: (field: keyof ModernWizardState, value: any) => void;
  onNext: () => void;
  onPrev: () => void;
  onSetContentType: (contentType: ContentType) => void;
  isCreating: boolean;
}

export const ModernStep0_ContentTypeDiscovery: React.FC<ModernStep0Props> = ({
  state,
  onUpdateField,
  onNext,
  onPrev,
  onSetContentType,
  isCreating,
}) => {
  const [selectedType, setSelectedType] = useState<ContentType | null>(null);
  const [hoveredCard, setHoveredCard] = useState<number | null>(null);
  
  // Animation values
  const cardAnimations = useRef(
    CONTENT_TYPES.map(() => new Animated.Value(0))
  ).current;
  const selectedCardAnim = useRef(new Animated.Value(0)).current;
  const titleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animate cards in sequence
    const animations = cardAnimations.map((anim, index) =>
      Animated.timing(anim, {
        toValue: 1,
        duration: 600,
        delay: index * 100,
        useNativeDriver: true,
      })
    );

    Animated.parallel([
      Animated.timing(titleAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      ...animations,
    ]).start();
  }, []);

  useEffect(() => {
    if (selectedType) {
      Animated.spring(selectedCardAnim, {
        toValue: 1,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.spring(selectedCardAnim, {
        toValue: 0,
        useNativeDriver: true,
      }).start();
    }
  }, [selectedType]);

  const handleCardSelect = (contentType: ContentType, index: number) => {
    setSelectedType(contentType);
    onUpdateField('contentType', contentType);
    // Immediately advance to next step on selection
    onSetContentType(contentType);
    
    // Haptic feedback
    // Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handleContinue = () => {
    if (selectedType) {
      onSetContentType(selectedType);
    }
  };

  const renderContentTypeCard = (contentType: typeof CONTENT_TYPES[0], index: number) => {
    const isSelected = selectedType === contentType.id;
    const isHovered = hoveredCard === index;
    
    return (
      <Animated.View
        key={contentType.id}
        style={[
          styles.cardContainer,
          {
            opacity: cardAnimations[index],
            transform: [
              {
                translateY: cardAnimations[index].interpolate({
                  inputRange: [0, 1],
                  outputRange: [50, 0],
                }),
              },
              {
                scale: isSelected ? selectedCardAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 1.05],
                }) : 1,
              },
            ],
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.card,
            {
              borderColor: isSelected ? 'white' : 'rgba(255, 255, 255, 0.3)',
              borderWidth: isSelected ? 2 : 1,
            },
          ]}
          onPress={() => handleCardSelect(contentType.id, index)}
          onPressIn={() => setHoveredCard(index)}
          onPressOut={() => setHoveredCard(null)}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={contentType.gradient}
            style={styles.cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <BlurView intensity={10} style={styles.cardBlur} />
            
            <View style={styles.cardContent}>
              <View style={styles.cardHeader}>
                <View style={styles.iconContainer}>
                  <Ionicons name={contentType.icon as any} size={32} color="white" />
                </View>
                <View style={styles.titleContainer}>
                  <Text style={styles.cardTitle}>{contentType.title}</Text>
                  <Text style={styles.cardSubtitle}>{contentType.subtitle}</Text>
                </View>
              </View>
              
              <Text style={styles.cardDescription}>{contentType.description}</Text>
              
              <View style={styles.examplesContainer}>
                {contentType.examples.slice(0, 2).map((example, exampleIndex) => (
                  <View key={exampleIndex} style={styles.exampleItem}>
                    <Ionicons name={example.icon as any} size={16} color="white" />
                    <Text style={styles.exampleText}>{example.text}</Text>
                  </View>
                ))}
              </View>
              
              <View style={styles.featuresContainer}>
                {contentType.features.map((feature, featureIndex) => (
                  <View key={featureIndex} style={styles.featureTag}>
                    <Text style={styles.featureText}>{feature}</Text>
                  </View>
                ))}
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View
        style={[
          styles.header,
          {
            opacity: titleAnim,
            transform: [
              {
                translateY: titleAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [30, 0],
                }),
              },
            ],
          },
        ]}
      >
        <Text style={styles.title}>What would you like to create?</Text>
        <Text style={styles.subtitle}>
          Choose your creation journey and let's bring your ideas to life
        </Text>
      </Animated.View>

      <View style={styles.cardsContainer}>
        {CONTENT_TYPES.map(renderContentTypeCard)}
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.continueButton,
            {
              opacity: selectedType ? 1 : 0.5,
              transform: [
                {
                  scale: selectedType ? selectedCardAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.1],
                  }) : 1,
                },
              ],
            },
          ]}
          onPress={handleContinue}
          disabled={!selectedType}
        >
          <LinearGradient
            colors={selectedType ? ['#667eea', '#764ba2'] : ['#666', '#888']}
            style={styles.continueButtonGradient}
          >
            <Text style={styles.continueButtonText}>
              Start Creating {selectedType ? CONTENT_TYPES.find(t => t.id === selectedType)?.title : ''}
            </Text>
            <Ionicons name="arrow-forward" size={20} color="white" />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 40,
  },
  header: {
    marginBottom: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: 'white',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 8,
  },
  cardsContainer: {
    gap: 20,
    paddingHorizontal: 8,
  },
  cardContainer: {
    marginHorizontal: 0,
  },
  card: {
    borderRadius: 24,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
  },
  cardGradient: {
    padding: 24,
  },
  cardBlur: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  cardContent: {
    zIndex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  titleContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
  },
  cardDescription: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 24,
    marginBottom: 20,
  },
  examplesContainer: {
    marginBottom: 16,
  },
  exampleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  exampleText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginLeft: 8,
    flex: 1,
  },
  featuresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  featureTag: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  featureText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  footer: {
    marginTop: 40,
    paddingHorizontal: 20,
  },
  continueButton: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  continueButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  continueButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
    marginRight: 8,
  },
});
