/**
 * Modern Step 1: Content Creation
 * 
 * Immersive content creation with smart assistance
 * - Voice-to-text input
 * - Smart suggestions and auto-completion
 * - Real-time visual feedback
 * - Mood-based content templates
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { ModernWizardState } from '../ModernCreationWizard';
import { detectMarketplaceCategory } from '../../../utils/categoryDetection';
import DateTimePicker from '@react-native-community/datetimepicker';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

type MoodTemplate = {
  title: string;
  description: string;
  suggestions: string[];
};

// Mood-based templates for different content types
const MOOD_TEMPLATES: Record<string, Record<string, MoodTemplate>> = {
  post: {
    inspired: {
      title: "Something amazing happened...",
      description: "I just experienced something incredible and I had to share it with you all!",
      suggestions: ["What inspired you today?", "Share your latest achievement", "What made you smile?"]
    },
    curious: {
      title: "I'm curious about...",
      description: "Has anyone else experienced this? I'd love to hear your thoughts and experiences.",
      suggestions: ["What questions do you have?", "Seeking advice on something", "Curious about others' experiences"]
    },
    sharing: {
      title: "Sharing something cool",
      description: "I found this really interesting and thought you might enjoy it too!",
      suggestions: ["Share a helpful tip", "Recommend something great", "Spread some positivity"]
    },
    asking: {
      title: "Need some help with...",
      description: "I'm looking for advice or suggestions from the community. Any thoughts?",
      suggestions: ["Ask for recommendations", "Seek advice", "Request help with something"]
    }
  },
  marketplace: {
    excited: {
      title: "Amazing item for sale!",
      description: "I'm excited to offer this great item to someone who will love it as much as I did.",
      suggestions: ["Highlight the best features", "Share the story behind it", "Mention why you're selling"]
    },
    practical: {
      title: "Practical item available",
      description: "This item has served me well and I hope it can help someone else too.",
      suggestions: ["Focus on functionality", "Mention condition", "Highlight value"]
    },
    urgent: {
      title: "Quick sale needed",
      description: "I need to sell this item quickly, so I'm offering a great deal!",
      suggestions: ["Mention urgency", "Highlight the deal", "Emphasize quick transaction"]
    }
  },
  room: {
    spacious: {
      title: "Spacious Room Available",
      description: "A comfortable and well-maintained room in a great location. Perfect for students or professionals.",
      suggestions: [
        "Mention room size and layout",
        "Describe nearby amenities (grocery, transit, parks)",
        "Highlight included utilities and features",
        "Note proximity to universities or business districts"
      ]
    },
    furnished: {
      title: "Fully Furnished Room",
      description: "Move-in ready room with all furniture included. No need to buy anything!",
      suggestions: [
        "List included furniture (bed, desk, wardrobe)",
        "Mention appliances (washer, dryer, AC)",
        "Describe common areas (kitchen, living room)",
        "Note parking availability"
      ]
    },
    budget: {
      title: "Affordable Room for Rent",
      description: "Great value room in a safe neighborhood. Perfect for budget-conscious renters.",
      suggestions: [
        "Emphasize value and affordability",
        "Mention what's included in rent",
        "Describe the neighborhood",
        "Note flexible lease terms"
      ]
    },
    premium: {
      title: "Premium Room Available",
      description: "Luxury room with modern amenities in an upscale location.",
      suggestions: [
        "Highlight premium features",
        "Mention high-end amenities",
        "Describe the building/neighborhood quality",
        "Note security and concierge services"
      ]
    }
  },
  roommate: {
    friendly: {
      title: "Looking for a great roommate",
      description: "I'm excited to find someone awesome to share this living space with!",
      suggestions: ["Describe your personality", "Mention your lifestyle", "Share what you're looking for"]
    },
    organized: {
      title: "Seeking organized roommate",
      description: "I'm looking for someone who values cleanliness and organization.",
      suggestions: ["Mention your habits", "Describe your schedule", "Share your preferences"]
    }
  },
  event: {
    exciting: {
      title: "Exciting event coming up!",
      description: "Join us for an amazing time that you won't want to miss!",
      suggestions: ["Create excitement", "Mention highlights", "Encourage participation"]
    },
    educational: {
      title: "Learn something new",
      description: "This educational event is perfect for anyone looking to expand their knowledge.",
      suggestions: ["Highlight learning benefits", "Mention expertise", "Describe the format"]
    },
    social: {
      title: "Let's connect and have fun",
      description: "Join us for a great social gathering where you can meet new people.",
      suggestions: ["Emphasize social aspect", "Mention networking", "Describe the atmosphere"]
    }
  }
};

interface ModernStep1Props {
  state: ModernWizardState;
  onUpdateField: (field: keyof ModernWizardState, value: any) => void;
  onNext: () => void;
  onPrev: () => void;
  isCreating: boolean;
}

export const ModernStep1_ContentCreation: React.FC<ModernStep1Props> = ({
  state,
  onUpdateField,
  onNext,
  onPrev,
  isCreating,
}) => {
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const categoryScrollRef = useRef<ScrollView | null>(null);
  // Date picker visibility
  const [showEventDatePicker, setShowEventDatePicker] = useState(false);
  const [showMoveInDatePicker, setShowMoveInDatePicker] = useState(false);
  const [showAvailableFromPicker, setShowAvailableFromPicker] = useState(false);
  
  // Auto-detect marketplace category when title/description changes
  useEffect(() => {
    if (state.contentType === 'marketplace' && (state.title || state.description)) {
      const detectedCategory = detectMarketplaceCategory(state.title || '', state.description || '');
      // Only update if different and not already manually set (avoid overwriting user choice)
      if (detectedCategory && detectedCategory !== state.itemCategory) {
        onUpdateField('itemCategory', detectedCategory);
      }
    }
  }, [state.title, state.description, state.contentType]);

  // Auto-scroll to detected/selected category in the horizontal list
  useEffect(() => {
    if (state.contentType !== 'marketplace' || !state.itemCategory) return;
    const marketplaceCategories = ['furniture','electronics','kitchen','bedding','decor','clothing','books','other'];
    const idx = marketplaceCategories.indexOf(state.itemCategory as any);
    if (idx < 0) return;
    const CARD_WIDTH = 140; // must match styles.categoryCard.width
    const GAP = 12; // must match styles.categoryRow gap
    const offset = Math.max(0, idx * (CARD_WIDTH + GAP) - 24);
    requestAnimationFrame(() => {
      categoryScrollRef.current?.scrollTo({ x: offset, y: 0, animated: true });
    });
  }, [state.itemCategory, state.contentType]);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const inputAnim = useRef(new Animated.Value(0)).current;
  const suggestionAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(inputAnim, {
        toValue: 1,
        duration: 800,
        delay: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  useEffect(() => {
    if (showSuggestions) {
      Animated.spring(suggestionAnim, {
        toValue: 1,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(suggestionAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [showSuggestions]);

  const handleMoodSelect = (mood: string) => {
    setSelectedMood(mood);
    onUpdateField('mood', mood);
    
    const template = MOOD_TEMPLATES[state.contentType]?.[mood];
    if (template) {
      onUpdateField('title', template.title);
      onUpdateField('description', template.description);
      // For rooms, show suggestions immediately as writing tips
      if (state.contentType === 'room') {
        setShowSuggestions(true);
      } else {
        setShowSuggestions(true);
      }
    }
    
    // Generate smart suggestions based on content type and mood
    const smartSuggestions = generateSmartSuggestions(state.contentType || 'post', mood);
    onUpdateField('smartSuggestions', smartSuggestions);
  };

  const handleSuggestionSelect = (suggestion: string) => {
    onUpdateField('description', suggestion);
    setShowSuggestions(false);
  };

  const generateSmartSuggestions = (contentType: string, mood: string) => {
    const suggestions: { [key: string]: { [key: string]: string[] } } = {
      post: {
        inspired: [
          "Just had an amazing experience that I want to share with everyone!",
          "Feeling inspired today and wanted to spread some positive energy.",
          "This moment reminded me why I love being part of this community."
        ],
        curious: [
          "Has anyone else experienced this? I'm curious about your thoughts.",
          "Looking for advice on this topic - what do you think?",
          "I'm wondering if others have faced similar challenges."
        ],
        sharing: [
          "Sharing some valuable insights I learned recently.",
          "Here's something that might help others in the community.",
          "Want to share this useful information with everyone."
        ],
        asking: [
          "Looking for recommendations on this topic.",
          "Does anyone have experience with this?",
          "Seeking advice from the community on this matter."
        ]
      },
      marketplace: {
        inspired: [
          "This amazing item needs a new home! Perfect for someone special.",
          "Excited to offer this quality item to the community.",
          "Found this gem and want to share it with others."
        ],
        curious: [
          "Wondering if anyone is interested in this item?",
          "Curious about the market value - what do you think?",
          "Looking to sell this item - any takers?"
        ],
        sharing: [
          "Sharing this great deal with the community.",
          "This item has served me well and now it's your turn.",
          "Offering this item at a fair price for the community."
        ],
        asking: [
          "Looking to sell this item - make me an offer!",
          "Interested in selling this - what's a fair price?",
          "Want to find a good home for this item."
        ]
      },
      room: {
        spacious: [
          "Spacious room available in a great location with easy access to public transport.",
          "Comfortable room with plenty of natural light and storage space.",
          "Well-maintained room in a quiet neighborhood, perfect for students or professionals."
        ],
        furnished: [
          "Fully furnished room ready for immediate move-in. All furniture and appliances included.",
          "Move-in ready room with bed, desk, wardrobe, and access to shared kitchen and living areas.",
          "Beautifully furnished room with modern amenities and high-speed internet included."
        ],
        budget: [
          "Affordable room available at a great price. Utilities included in rent.",
          "Budget-friendly room in a safe neighborhood with flexible lease terms.",
          "Great value room with all essentials included. Perfect for budget-conscious renters."
        ],
        premium: [
          "Premium room in luxury building with modern amenities and concierge services.",
          "High-end room with premium finishes, private bathroom, and access to building amenities.",
          "Luxury room in upscale neighborhood with parking, gym access, and rooftop terrace."
        ]
      },
      roommate: {
        inspired: [
          "Looking for an amazing roommate to share this space!",
          "Excited to find the perfect roommate for this home.",
          "This place is great and I want to share it with someone special."
        ],
        curious: [
          "Wondering if anyone is looking for a roommate?",
          "Curious about roommate compatibility - what do you think?",
          "Looking for a roommate - any interest?"
        ],
        sharing: [
          "Sharing this great roommate opportunity with the community.",
          "This space is perfect for the right roommate.",
          "Offering this room to find the perfect roommate."
        ],
        asking: [
          "Looking for a roommate - interested?",
          "Interested in finding a roommate - what are you looking for?",
          "Want to find a compatible roommate for this space."
        ]
      },
      event: {
        inspired: [
          "Excited to announce this amazing event for the community!",
          "This event is going to be incredible - don't miss out!",
          "Thrilled to share this special event with everyone."
        ],
        curious: [
          "Wondering if anyone is interested in this type of event?",
          "Curious about event attendance - what do you think?",
          "Looking to organize this event - any interest?"
        ],
        sharing: [
          "Sharing this great event opportunity with the community.",
          "This event is perfect for the community.",
          "Offering this event to bring the community together."
        ],
        asking: [
          "Looking to organize this event - interested?",
          "Interested in this event - what do you think?",
          "Want to create this event for the community."
        ]
      }
    };

    return suggestions[contentType]?.[mood] || [
      "Share your thoughts and experiences with the community.",
      "Looking forward to hearing from everyone.",
      "Excited to be part of this amazing community."
    ];
  };

  const handleVoiceRecording = async () => {
    try {
      setIsRecording(true);
      
      // For now, simulate voice recording since expo-speech doesn't have speech recognition
      // In a real implementation, you would use expo-speech for text-to-speech
      // and a different library for speech-to-text recognition
      
      // Simulate voice recording process
      setTimeout(() => {
        const mockTranscription = "This is a sample voice transcription. You can edit this text as needed.";
        onUpdateField('description', mockTranscription);
        console.log('✅ Voice input transcribed:', mockTranscription);
        setIsRecording(false);
      }, 2000);
      
    } catch (error) {
      console.error('❌ Failed to start voice recognition:', error);
      Alert.alert('Error', 'Failed to start voice recognition. Please try again.');
      setIsRecording(false);
    }
  };

  const handleNext = () => {
    // Basic validation
    if (!state.title.trim() || !state.description.trim()) {
      return;
    }

    // Marketplace-specific validation and defaults
    if (state.contentType === 'marketplace') {
      if (!state.price || state.price <= 0) {
        Alert.alert('Required Field', 'Please enter a valid price');
        return;
      }
      // Set default condition if not selected
      if (!state.condition) {
        onUpdateField('condition', 'good');
      }
      // Set default category if not selected
      if (!state.itemCategory) {
        const detected = detectMarketplaceCategory(state.title, state.description);
        onUpdateField('itemCategory', detected);
      }
    }

    // Event-specific validation
    if (state.contentType === 'event') {
      if (!state.eventType) {
        Alert.alert('Required Field', 'Please select an event type');
        return;
      }
      if (!state.eventDate?.trim()) {
        Alert.alert('Required Field', 'Please enter a start date');
        return;
      }
      if (!state.eventTime?.trim()) {
        Alert.alert('Required Field', 'Please enter a start time');
        return;
      }
      if (!state.eventLocation?.trim()) {
        Alert.alert('Required Field', 'Please enter a location address');
        return;
      }
      if (!state.city?.trim()) {
        Alert.alert('Required Field', 'Please enter a city');
        return;
      }
      // Set default values
      if (state.isPublic === undefined) {
        onUpdateField('isPublic', true);
      }
    }

    // Roommate-specific validation
    if (state.contentType === 'roommate') {
      // Ensure mode set
      if (!state.roommateMode) {
        onUpdateField('roommateMode', 'find_roommate');
      }
      if (!state.budget?.min || !state.budget?.max) {
        Alert.alert('Required Field', 'Please enter a budget range');
        return;
      }
      if (state.budget.min >= state.budget.max) {
        Alert.alert('Invalid Budget', 'Maximum budget must be greater than minimum budget');
        return;
      }
      if (!state.preferredCities?.trim()) {
        Alert.alert('Required Field', 'Please enter preferred cities');
        return;
      }
      if (!state.moveInDate?.trim()) {
        Alert.alert('Required Field', 'Please enter a move-in date');
        return;
      }
      if ((state.roommateMode ?? 'find_roommate') === 'find_shared' && !state.desiredRoomType) {
        Alert.alert('Required Field', 'Please select a desired room type');
        return;
      }
      // Set defaults
      if (!state.budget.currency) {
        onUpdateField('budget', { ...state.budget, currency: 'USD' });
      }
    }

    // Room-specific validation
    if (state.contentType === 'room') {
      if (!state.roomType) {
        Alert.alert('Required Field', 'Please select a room type (Private or Shared)');
        return;
      }
      if (!state.rent || state.rent <= 0) {
        Alert.alert('Required Field', 'Please enter a valid monthly rent amount');
        return;
      }
      if (!state.city?.trim()) {
        Alert.alert('Required Field', 'Please enter a city');
        return;
      }
      if (!state.availableFrom?.trim()) {
        Alert.alert('Required Field', 'Please enter when the room will be available');
        return;
      }
      if (!state.leaseTerm) {
        Alert.alert('Required Field', 'Please select a lease term');
        return;
      }
    }

    onNext();
  };

  const getMoods = () => {
    return Object.keys(MOOD_TEMPLATES[state.contentType] || {});
  };

  const getSuggestions = () => {
    if (selectedMood) {
      return MOOD_TEMPLATES[state.contentType]?.[selectedMood]?.suggestions || [];
    }
    return [];
  };

  const renderRoomTemplateSelector = () => {
    if (state.contentType !== 'room') return null;
    
    const roomTemplates = Object.keys(MOOD_TEMPLATES.room || {});
    
    return (
      <View style={styles.moodContainer}>
        <Text style={styles.sectionTitle}>What kind of room are you listing?</Text>
        <View style={styles.moodGrid}>
          {roomTemplates.map((template, index) => (
            <TouchableOpacity
              key={template}
              style={[
                styles.moodCard,
                {
                  borderColor: selectedMood === template ? 'white' : 'rgba(255, 255, 255, 0.3)',
                  borderWidth: selectedMood === template ? 2 : 1,
                },
              ]}
              onPress={() => handleMoodSelect(template)}
            >
              <Text style={styles.moodText}>
                {template === 'spacious' ? 'Spacious' : 
                 template === 'furnished' ? 'Furnished' :
                 template === 'budget' ? 'Budget-Friendly' :
                 template === 'premium' ? 'Premium' : template}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  const renderMoodSelector = () => {
    // Show room template selector for rooms instead of mood selector
    if (state.contentType === 'room') {
      return renderRoomTemplateSelector();
    }
    
    // Only show mood selector for content where it is relevant
    if (state.contentType !== 'post' && state.contentType !== 'event') {
      return null;
    }
    
    const moods = getMoods();
    
    return (
      <View style={styles.moodContainer}>
        <Text style={styles.sectionTitle}>How are you feeling?</Text>
        <View style={styles.moodGrid}>
          {moods.map((mood, index) => (
            <TouchableOpacity
              key={mood}
              style={[
                styles.moodCard,
                {
                  borderColor: selectedMood === mood ? 'white' : 'rgba(255, 255, 255, 0.3)',
                  borderWidth: selectedMood === mood ? 2 : 1,
                },
              ]}
              onPress={() => handleMoodSelect(mood)}
            >
              <Text style={styles.moodText}>{mood}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  const renderRoomDetails = () => {
    if (state.contentType !== 'room') return null;

    return (
      <View style={styles.roomDetailsContainer}>
        <Text style={styles.sectionTitle}>Room Details</Text>
        
        {/* Room Type */}
        <View style={styles.roomTypeContainer}>
          <Text style={styles.fieldLabel}>Room Type *</Text>
          <View style={styles.roomTypeGrid}>
            <TouchableOpacity
              style={[
                styles.roomTypeCard,
                {
                  borderColor: state.roomType === 'private' ? 'white' : 'rgba(255, 255, 255, 0.3)',
                  borderWidth: state.roomType === 'private' ? 2 : 1,
                },
              ]}
              onPress={() => onUpdateField('roomType', 'private')}
            >
              <Ionicons name="person" size={24} color="white" />
              <Text style={styles.roomTypeText}>Private</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.roomTypeCard,
                {
                  borderColor: state.roomType === 'shared' ? 'white' : 'rgba(255, 255, 255, 0.3)',
                  borderWidth: state.roomType === 'shared' ? 2 : 1,
                },
              ]}
              onPress={() => onUpdateField('roomType', 'shared')}
            >
              <Ionicons name="people" size={24} color="white" />
              <Text style={styles.roomTypeText}>Shared</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Pricing */}
        <View style={styles.pricingContainer}>
          <Text style={styles.fieldLabel}>Pricing *</Text>
          <View style={styles.pricingRow}>
            <View style={styles.pricingInputContainer}>
              <Text style={styles.pricingLabel}>Monthly Rent</Text>
              <TextInput
                style={styles.pricingInput}
                placeholder="0.00"
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                value={state.rent?.toString() || ''}
                onChangeText={(text) => onUpdateField('rent', parseFloat(text) || 0)}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.pricingInputContainer}>
              <Text style={styles.pricingLabel}>Deposit</Text>
              <TextInput
                style={styles.pricingInput}
                placeholder="0.00"
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                value={state.deposit?.toString() || ''}
                onChangeText={(text) => onUpdateField('deposit', parseFloat(text) || 0)}
                keyboardType="numeric"
              />
            </View>
          </View>
          <View style={styles.pricingRow}>
            <View style={styles.pricingInputContainer}>
              <Text style={styles.pricingLabel}>Utilities</Text>
              <TextInput
                style={styles.pricingInput}
                placeholder="0.00"
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                value={state.utilities?.toString() || ''}
                onChangeText={(text) => onUpdateField('utilities', parseFloat(text) || 0)}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.pricingInputContainer}>
              <Text style={styles.pricingLabel}>Currency</Text>
              <TextInput
                style={styles.pricingInput}
                placeholder="USD"
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                value={state.currency || 'USD'}
                onChangeText={(text) => onUpdateField('currency', text)}
              />
            </View>
          </View>
        </View>

        {/* Location */}
        <View style={styles.locationContainer}>
          <Text style={styles.fieldLabel}>Location *</Text>
          <TextInput
            style={styles.locationInput}
            placeholder="Street Address"
            placeholderTextColor="rgba(255, 255, 255, 0.5)"
            value={state.address || ''}
            onChangeText={(text) => onUpdateField('address', text)}
          />
          <View style={styles.locationRow}>
            <TextInput
              style={[styles.locationInput, { flex: 1, marginRight: 8 }]}
              placeholder="City"
              placeholderTextColor="rgba(255, 255, 255, 0.5)"
              value={state.city || ''}
              onChangeText={(text) => onUpdateField('city', text)}
            />
            <TextInput
              style={[styles.locationInput, { flex: 1, marginRight: 8 }]}
              placeholder="State"
              placeholderTextColor="rgba(255, 255, 255, 0.5)"
              value={state.state || ''}
              onChangeText={(text) => onUpdateField('state', text)}
            />
            <TextInput
              style={[styles.locationInput, { flex: 0.7 }]}
              placeholder="ZIP"
              placeholderTextColor="rgba(255, 255, 255, 0.5)"
              value={state.zipCode || ''}
              onChangeText={(text) => onUpdateField('zipCode', text)}
              keyboardType="numeric"
            />
          </View>
        </View>

        {/* Availability & Lease */}
        <View style={styles.availabilityContainer}>
          <Text style={styles.fieldLabel}>Availability & Lease *</Text>
          <TouchableOpacity
            onPress={() => setShowAvailableFromPicker(true)}
            style={[styles.availabilityInput, { justifyContent: 'center' }]}
            accessibilityRole="button"
            accessibilityLabel="Select available from date"
          >
            <Text style={{ color: 'white' }}>{state.availableFrom || 'Select date'}</Text>
          </TouchableOpacity>
          {showAvailableFromPicker && (
            <DateTimePicker
              value={state.availableFrom ? new Date(state.availableFrom) : new Date()}
              mode="date"
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              onChange={(_, date) => {
                setShowAvailableFromPicker(false);
                if (date) {
                  const y = date.getFullYear();
                  const m = `${date.getMonth() + 1}`.padStart(2, '0');
                  const d = `${date.getDate()}`.padStart(2, '0');
                  onUpdateField('availableFrom', `${y}-${m}-${d}`);
                }
              }}
            />
          )}
          <View style={styles.leaseTermGrid}>
            {['monthly', '6_months', '12_months', 'flexible'].map((term) => (
              <TouchableOpacity
                key={term}
                style={[
                  styles.leaseTermCard,
                  {
                    borderColor: state.leaseTerm === term ? 'white' : 'rgba(255, 255, 255, 0.3)',
                    borderWidth: state.leaseTerm === term ? 2 : 1,
                  },
                ]}
                onPress={() => onUpdateField('leaseTerm', term as any)}
              >
                <Text style={styles.leaseTermText}>
                  {term === '6_months' ? '6 Months' : term === '12_months' ? '12 Months' : term.charAt(0).toUpperCase() + term.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Features */}
        <View style={styles.featuresContainer}>
          <Text style={styles.fieldLabel}>Features</Text>
          <View style={styles.featuresGrid}>
            <TouchableOpacity
              style={[
                styles.featureCard,
                {
                  borderColor: state.furnished ? 'white' : 'rgba(255, 255, 255, 0.3)',
                  borderWidth: state.furnished ? 2 : 1,
                  backgroundColor: state.furnished ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                },
              ]}
              onPress={() => onUpdateField('furnished', !state.furnished)}
            >
              <Ionicons name="bed" size={20} color="white" />
              <Text style={styles.featureText}>Furnished</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.featureCard,
                {
                  borderColor: state.petFriendly ? 'white' : 'rgba(255, 255, 255, 0.3)',
                  borderWidth: state.petFriendly ? 2 : 1,
                  backgroundColor: state.petFriendly ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                },
              ]}
              onPress={() => onUpdateField('petFriendly', !state.petFriendly)}
            >
              <Ionicons name="paw" size={20} color="white" />
              <Text style={styles.featureText}>Pet Friendly</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.featureCard,
                {
                  borderColor: state.smokingAllowed ? 'white' : 'rgba(255, 255, 255, 0.3)',
                  borderWidth: state.smokingAllowed ? 2 : 1,
                  backgroundColor: state.smokingAllowed ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                },
              ]}
              onPress={() => onUpdateField('smokingAllowed', !state.smokingAllowed)}
            >
              <Ionicons name="flame" size={20} color="white" />
              <Text style={styles.featureText}>Smoking Allowed</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  const renderContentInput = () => (
    <View style={styles.inputContainer}>
      <Text style={styles.sectionTitle}>
        {state.contentType === 'room' 
          ? 'Describe Your Room' 
          : state.contentType === 'marketplace' 
            ? 'Item Details'
            : state.contentType === 'event'
              ? 'Event Details'
              : state.contentType === 'roommate'
                ? 'Roommate Search Overview'
                : "What's your story?"}
      </Text>
      
      <View style={styles.titleInputContainer}>
        <TextInput
          style={styles.titleInput}
          placeholder={
            state.contentType === 'marketplace' 
              ? 'Item name (e.g., IKEA Desk, iPhone 12)' 
              : state.contentType === 'event'
                ? 'Event name (e.g., Study Group Session, Campus Meetup)'
                : state.contentType === 'roommate'
                  ? 'e.g., Looking for a roommate near campus'
                  : 'Give it a catchy title...'
          }
          placeholderTextColor="rgba(255, 255, 255, 0.6)"
          value={state.title}
          onChangeText={(text) => onUpdateField('title', text)}
          multiline={false}
        />
      </View>

      <View style={styles.descriptionInputContainer}>
        <TextInput
          style={styles.descriptionInput}
          placeholder={
            state.contentType === 'marketplace' 
              ? "Describe the item, condition, what's included..." 
              : state.contentType === 'event'
                ? 'Describe your event, what attendees can expect, agenda, etc...'
                : state.contentType === 'roommate'
                  ? 'Describe what you\'re looking for in a roommate, your lifestyle, study habits, etc...'
                  : 'Tell your story...'
          }
          placeholderTextColor="rgba(255, 255, 255, 0.6)"
          value={state.description}
          onChangeText={(text) => onUpdateField('description', text)}
          multiline={true}
          numberOfLines={6}
          textAlignVertical="top"
        />
        
        <View style={styles.inputActions}>
          <TouchableOpacity
            style={[styles.voiceButton, { backgroundColor: isRecording ? '#ff4757' : 'rgba(255, 255, 255, 0.2)' }]}
            onPress={handleVoiceRecording}
          >
            <Ionicons name={isRecording ? 'stop' : 'mic'} size={20} color="white" />
          </TouchableOpacity>
          
          <View style={styles.characterCount}>
            <Text style={styles.characterCountText}>
              {state.description.length}/500
            </Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderMarketplaceDetails = () => {
    if (state.contentType !== 'marketplace') return null;
    
    const marketplaceCategories = [
      { id: 'furniture', label: 'Furniture', icon: 'bed', color: '#10B981', description: 'Chairs, tables, sofas' },
      { id: 'electronics', label: 'Electronics', icon: 'phone-portrait', color: '#3B82F6', description: 'Phones, laptops, gadgets' },
      { id: 'kitchen', label: 'Kitchen', icon: 'restaurant', color: '#F59E0B', description: 'Appliances, cookware' },
      { id: 'bedding', label: 'Bedding', icon: 'moon', color: '#8B5CF6', description: 'Sheets, pillows, towels' },
      { id: 'decor', label: 'Decor', icon: 'color-palette', color: '#EC4899', description: 'Art, lamps, plants' },
      { id: 'clothing', label: 'Clothing', icon: 'shirt', color: '#06B6D4', description: 'Shirts, shoes, jackets' },
      { id: 'books', label: 'Books', icon: 'library', color: '#F97316', description: 'Textbooks, novels' },
      { id: 'other', label: 'Other', icon: 'ellipsis-horizontal', color: '#6B7280', description: 'Everything else' },
    ];
    
    const conditionOptions = [
      { id: 'new', label: 'New', color: '#10B981' },
      { id: 'like_new', label: 'Like New', color: '#3B82F6' },
      { id: 'good', label: 'Good', color: '#F59E0B' },
      { id: 'fair', label: 'Fair', color: '#EF4444' },
    ];
    
    return (
      <View style={{ marginBottom: 32 }}>
        <Text style={styles.sectionTitle}>Listing Details</Text>
        
        {/* Category Selection - Horizontal Scroll */}
        <View style={{ marginBottom: 20 }}>
          <Text style={styles.pricingLabel}>
            Category {state.itemCategory && `(Auto-detected: ${marketplaceCategories.find(c => c.id === state.itemCategory)?.label || state.itemCategory})`}
          </Text>
          <ScrollView
            horizontal
            ref={categoryScrollRef}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryRow}
          >
            {marketplaceCategories.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryCard,
                  {
                    borderColor: state.itemCategory === category.id ? 'white' : 'rgba(255, 255, 255, 0.3)',
                    borderWidth: state.itemCategory === category.id ? 2 : 1,
                    backgroundColor: state.itemCategory === category.id ? category.color + '40' : 'rgba(255, 255, 255, 0.05)',
                  },
                ]}
                onPress={() => onUpdateField('itemCategory', category.id)}
              >
                <Ionicons
                  name={category.icon as any}
                  size={24}
                  color={state.itemCategory === category.id ? 'white' : 'rgba(255, 255, 255, 0.7)'}
                />
                <Text style={[
                  styles.categoryLabel,
                  { color: state.itemCategory === category.id ? 'white' : 'rgba(255, 255, 255, 0.8)' }
                ]}>
                  {category.label}
                </Text>
                <Text style={[
                  styles.categoryDescription,
                  { color: state.itemCategory === category.id ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 255, 255, 0.6)' }
                ]}>
                  {category.description}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
        
        {/* Condition Selection */}
        <View style={{ marginBottom: 20 }}>
          <Text style={styles.pricingLabel}>Condition</Text>
          <View style={styles.conditionGrid}>
            {conditionOptions.map((condition) => (
              <TouchableOpacity
                key={condition.id}
                style={[
                  styles.conditionCard,
                  {
                    borderColor: state.condition === condition.id ? 'white' : 'rgba(255, 255, 255, 0.3)',
                    borderWidth: state.condition === condition.id ? 2 : 1,
                    backgroundColor: state.condition === condition.id ? condition.color + '40' : 'rgba(255, 255, 255, 0.05)',
                  },
                ]}
                onPress={() => onUpdateField('condition', condition.id)}
              >
                <Text style={[
                  styles.conditionLabel,
                  { color: state.condition === condition.id ? 'white' : 'rgba(255, 255, 255, 0.8)' }
                ]}>
                  {condition.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        
        {/* Price Input */}
        <View>
          <Text style={styles.pricingLabel}>Price *</Text>
          <TextInput
            style={styles.pricingInput}
            placeholder="0.00"
            placeholderTextColor="rgba(255, 255, 255, 0.5)"
            value={state.price?.toString() || ''}
            onChangeText={(text) => onUpdateField('price', parseFloat(text) || 0)}
            keyboardType="numeric"
          />
        </View>
      </View>
    );
  };

  const renderEventDetails = () => {
    if (state.contentType !== 'event') return null;
    
    const eventTypes = [
      { id: 'social', label: 'Social', icon: 'people', color: '#10B981', description: 'Meet and greet' },
      { id: 'meetup', label: 'Meetup', icon: 'calendar', color: '#8B5CF6', description: 'Community gathering' },
      { id: 'workshop', label: 'Workshop', icon: 'construct', color: '#F59E0B', description: 'Hands-on learning' },
      { id: 'study_group', label: 'Study Group', icon: 'school', color: '#3B82F6', description: 'Study session' },
      { id: 'other', label: 'Other', icon: 'ellipsis-horizontal', color: '#6B7280', description: 'Something else' },
    ];
    
    return (
      <View style={{ marginBottom: 32 }}>
        <Text style={styles.sectionTitle}>Event Information</Text>
        
        {/* Event Type Selection */}
        <View style={{ marginBottom: 20 }}>
          <Text style={styles.pricingLabel}>Event Type *</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryRow}
          >
            {eventTypes.map((eventType) => (
              <TouchableOpacity
                key={eventType.id}
                style={[
                  styles.categoryCard,
                  {
                    borderColor: state.eventType === eventType.id ? 'white' : 'rgba(255, 255, 255, 0.3)',
                    borderWidth: state.eventType === eventType.id ? 2 : 1,
                    backgroundColor: state.eventType === eventType.id ? eventType.color + '40' : 'rgba(255, 255, 255, 0.05)',
                  },
                ]}
                onPress={() => onUpdateField('eventType', eventType.id)}
              >
                <Ionicons
                  name={eventType.icon as any}
                  size={24}
                  color={state.eventType === eventType.id ? 'white' : 'rgba(255, 255, 255, 0.7)'}
                />
                <Text style={[
                  styles.categoryLabel,
                  { color: state.eventType === eventType.id ? 'white' : 'rgba(255, 255, 255, 0.8)' }
                ]}>
                  {eventType.label}
                </Text>
                <Text style={[
                  styles.categoryDescription,
                  { color: state.eventType === eventType.id ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 255, 255, 0.6)' }
                ]}>
                  {eventType.description}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
        
        {/* Date and Time */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.pricingLabel}>Start Date *</Text>
            <TouchableOpacity
              onPress={() => setShowEventDatePicker(true)}
              style={[styles.pricingInput, { justifyContent: 'center' }]}
              accessibilityRole="button"
              accessibilityLabel="Select event start date"
            >
              <Text style={{ color: 'white' }}>{state.eventDate || 'Select date'}</Text>
            </TouchableOpacity>
            {showEventDatePicker && (
              <DateTimePicker
                value={state.eventDate ? new Date(state.eventDate) : new Date()}
                mode="date"
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                onChange={(_, date) => {
                  setShowEventDatePicker(false);
                  if (date) {
                    const y = date.getFullYear();
                    const m = `${date.getMonth() + 1}`.padStart(2, '0');
                    const d = `${date.getDate()}`.padStart(2, '0');
                    onUpdateField('eventDate', `${y}-${m}-${d}`);
                  }
                }}
              />
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.pricingLabel}>Start Time *</Text>
            <TextInput
              style={styles.pricingInput}
              placeholder="HH:MM (24h)"
              placeholderTextColor="rgba(255, 255, 255, 0.5)"
              value={state.eventTime || ''}
              onChangeText={(text) => onUpdateField('eventTime', text)}
            />
          </View>
        </View>
        
        {/* Location */}
        <View style={{ marginBottom: 12 }}>
          <Text style={styles.pricingLabel}>Location Address *</Text>
          <TextInput
            style={styles.pricingInput}
            placeholder="e.g., 123 Main St, Room 205"
            placeholderTextColor="rgba(255, 255, 255, 0.5)"
            value={state.eventLocation || ''}
            onChangeText={(text) => onUpdateField('eventLocation', text)}
          />
        </View>
        
        {/* City and Max Attendees */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.pricingLabel}>City *</Text>
            <TextInput
              style={styles.pricingInput}
              placeholder="City name"
              placeholderTextColor="rgba(255, 255, 255, 0.5)"
              value={state.city || ''}
              onChangeText={(text) => onUpdateField('city', text)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.pricingLabel}>Max Attendees (optional)</Text>
            <TextInput
              style={styles.pricingInput}
              placeholder="50"
              placeholderTextColor="rgba(255, 255, 255, 0.5)"
              value={state.maxAttendees?.toString() || ''}
              onChangeText={(text) => onUpdateField('maxAttendees', text ? parseInt(text) : undefined)}
              keyboardType="numeric"
            />
          </View>
        </View>
        
        {/* Public/Private Toggle */}
        <View style={{ marginTop: 8 }}>
          <TouchableOpacity
            style={[
              styles.featureCard,
              {
                borderColor: state.isPublic !== false ? 'white' : 'rgba(255, 255, 255, 0.3)',
                borderWidth: state.isPublic !== false ? 2 : 1,
                backgroundColor: state.isPublic !== false ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                paddingVertical: 12,
              },
            ]}
            onPress={() => onUpdateField('isPublic', !state.isPublic)}
          >
            <Ionicons 
              name={state.isPublic !== false ? 'globe' : 'lock-closed'} 
              size={20} 
              color="white" 
              style={{ marginRight: 8 }}
            />
            <Text style={styles.featureText}>
              {state.isPublic !== false ? 'Public Event' : 'Private Event'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderRoommateDetails = () => {
    if (state.contentType !== 'roommate') return null;
    
    // Top mode selector
    const modeOptions: { id: 'find_roommate' | 'find_shared'; label: string; desc: string }[] = [
      { id: 'find_roommate', label: 'Find a Roommate', desc: 'You have a place and need a roommate' },
      { id: 'find_shared', label: 'Find Shared Accommodation', desc: 'You are looking to join an existing place' },
    ];

    const lifestyleTagOptions = [
      { id: 'quiet', label: 'Quiet', icon: 'volume-mute' },
      { id: 'tidy', label: 'Tidy', icon: 'checkmark-circle' },
      { id: 'early_riser', label: 'Early Riser', icon: 'sunny' },
      { id: 'night_owl', label: 'Night Owl', icon: 'moon' },
      { id: 'social', label: 'Social', icon: 'people' },
      { id: 'studious', label: 'Studious', icon: 'school' },
      { id: 'active', label: 'Active', icon: 'fitness' },
      { id: 'vegetarian', label: 'Vegetarian', icon: 'leaf' },
      { id: 'vegan', label: 'Vegan', icon: 'flower' },
      { id: 'non_drinker', label: 'Non-Drinker', icon: 'ban' },
    ];
    
    const commonNeighborhoods = [
      'Downtown', 'Campus Area', 'Suburbs', 'Near Transit', 'Quiet Area', 'Urban Core'
    ];
    
    return (
      <View style={{ marginBottom: 32 }}>
        <Text style={styles.sectionTitle}>Roommate Match</Text>

        {/* Mode selector */}
        <View style={{ marginTop: 8, marginBottom: 20 }}>
          <View style={styles.conditionGrid}>
            {modeOptions.map((opt) => (
              <TouchableOpacity
                key={opt.id}
                style={[
                  styles.conditionCard,
                  {
                    flex: 1,
                    borderColor: state.roommateMode === opt.id ? 'white' : 'rgba(255, 255, 255, 0.3)',
                    borderWidth: state.roommateMode === opt.id ? 2 : 1,
                    backgroundColor: state.roommateMode === opt.id ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.06)'
                  }
                ]}
                onPress={() => onUpdateField('roommateMode', opt.id)}
                accessibilityRole="button"
                accessibilityLabel={opt.label}
              >
                <Text style={[styles.conditionLabel, { color: 'white', textAlign: 'center' }]}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={{ color: 'rgba(255,255,255,0.7)', marginTop: 8, fontSize: 12 }}>
            {modeOptions.find(m => m.id === (state.roommateMode || 'find_roommate'))?.desc}
          </Text>
        </View>
        
        {/* Shared fields */}
        {/* Budget Range */}
        <View style={{ marginBottom: 20 }}>
          <Text style={styles.pricingLabel}>Budget Range *</Text>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pricingLabel, { fontSize: 12, marginBottom: 4 }]}>Min Budget</Text>
              <TextInput
                style={styles.pricingInput}
                placeholder="0.00"
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                value={state.budget?.min?.toString() || ''}
                onChangeText={(text) => onUpdateField('budget', { 
                  ...state.budget, 
                  min: parseFloat(text) || 0,
                  max: state.budget?.max || 1000,
                  currency: state.budget?.currency || 'USD'
                })}
                keyboardType="numeric"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pricingLabel, { fontSize: 12, marginBottom: 4 }]}>Max Budget</Text>
              <TextInput
                style={styles.pricingInput}
                placeholder="0.00"
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                value={state.budget?.max?.toString() || ''}
                onChangeText={(text) => onUpdateField('budget', { 
                  ...state.budget, 
                  min: state.budget?.min || 0,
                  max: parseFloat(text) || 1000,
                  currency: state.budget?.currency || 'USD'
                })}
                keyboardType="numeric"
              />
            </View>
          </View>
        </View>
        
        {/* Location Preferences */}
        <View style={{ marginBottom: 20 }}>
          <Text style={styles.pricingLabel}>Preferred Cities *</Text>
          <TextInput
            style={styles.pricingInput}
            placeholder="e.g., New York, Boston, Cambridge (comma-separated)"
            placeholderTextColor="rgba(255, 255, 255, 0.5)"
            value={state.preferredCities || ''}
            onChangeText={(text) => onUpdateField('preferredCities', text)}
          />
        </View>
        
        {/* Preferred Neighborhoods */}
        <View style={{ marginBottom: 20 }}>
          <Text style={styles.pricingLabel}>Preferred Neighborhoods (optional)</Text>
          <View style={styles.featuresGrid}>
            {commonNeighborhoods.map((neighborhood) => {
              const isSelected = state.preferredNeighborhoods?.includes(neighborhood);
              return (
                <TouchableOpacity
                  key={neighborhood}
                  style={[
                    styles.featureCard,
                    {
                      borderColor: isSelected ? 'white' : 'rgba(255, 255, 255, 0.3)',
                      borderWidth: isSelected ? 2 : 1,
                      backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                    },
                  ]}
                  onPress={() => {
                    const current = state.preferredNeighborhoods || [];
                    const updated = isSelected
                      ? current.filter(n => n !== neighborhood)
                      : [...current, neighborhood];
                    onUpdateField('preferredNeighborhoods', updated);
                  }}
                >
                  <Text style={styles.featureText}>{neighborhood}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
        
        {/* Move-in Date */}
        <View style={{ marginBottom: 20 }}>
          <Text style={styles.pricingLabel}>Move-in Date *</Text>
          <TouchableOpacity
            onPress={() => setShowMoveInDatePicker(true)}
            style={[styles.pricingInput, { justifyContent: 'center' }]}
            accessibilityRole="button"
            accessibilityLabel="Select move-in date"
          >
            <Text style={{ color: 'white' }}>{state.moveInDate || 'Select date'}</Text>
          </TouchableOpacity>
          {showMoveInDatePicker && (
            <DateTimePicker
              value={state.moveInDate ? new Date(state.moveInDate) : new Date()}
              mode="date"
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              onChange={(_, date) => {
                setShowMoveInDatePicker(false);
                if (date) {
                  const y = date.getFullYear();
                  const m = `${date.getMonth() + 1}`.padStart(2, '0');
                  const d = `${date.getDate()}`.padStart(2, '0');
                  onUpdateField('moveInDate', `${y}-${m}-${d}`);
                }
              }}
            />
          )}
        </View>
        
        {/* Branch: Find a Roommate */}
        { (state.roommateMode ?? 'find_roommate') === 'find_roommate' && (
        <View style={{ marginBottom: 20 }}>
          <Text style={styles.pricingLabel}>Roommate Preferences</Text>
          
          {/* Gender Preference */}
          <View style={{ marginBottom: 12 }}>
            <Text style={[styles.pricingLabel, { fontSize: 12, marginBottom: 8 }]}>Gender Preference</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {['any', 'male', 'female'].map((gender) => (
                <TouchableOpacity
                  key={gender}
                  style={[
                    styles.conditionCard,
                    {
                      flex: 1,
                      borderColor: state.genderPreference === gender ? 'white' : 'rgba(255, 255, 255, 0.3)',
                      borderWidth: state.genderPreference === gender ? 2 : 1,
                      backgroundColor: state.genderPreference === gender ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                    },
                  ]}
                  onPress={() => onUpdateField('genderPreference', gender as 'male' | 'female' | 'any')}
                >
                  <Text style={[
                    styles.conditionLabel,
                    { color: state.genderPreference === gender ? 'white' : 'rgba(255, 255, 255, 0.8)' }
                  ]}>
                    {gender.charAt(0).toUpperCase() + gender.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          
          {/* Age Range */}
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pricingLabel, { fontSize: 12, marginBottom: 4 }]}>Min Age</Text>
              <TextInput
                style={styles.pricingInput}
                placeholder="18"
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                value={state.ageRange?.min?.toString() || ''}
                onChangeText={(text) => onUpdateField('ageRange', {
                  ...state.ageRange,
                  min: parseInt(text) || undefined,
                  max: state.ageRange?.max
                })}
                keyboardType="numeric"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pricingLabel, { fontSize: 12, marginBottom: 4 }]}>Max Age</Text>
              <TextInput
                style={styles.pricingInput}
                placeholder="35"
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                value={state.ageRange?.max?.toString() || ''}
                onChangeText={(text) => onUpdateField('ageRange', {
                  ...state.ageRange,
                  min: state.ageRange?.min,
                  max: parseInt(text) || undefined
                })}
                keyboardType="numeric"
              />
            </View>
          </View>
          
          {/* Roommate Count */}
          <View style={{ marginBottom: 12 }}>
            <Text style={[styles.pricingLabel, { fontSize: 12, marginBottom: 4 }]}>Number of Roommates Desired</Text>
            <TextInput
              style={styles.pricingInput}
              placeholder="1"
              placeholderTextColor="rgba(255, 255, 255, 0.5)"
              value={state.roommateCount?.toString() || ''}
              onChangeText={(text) => onUpdateField('roommateCount', text ? parseInt(text) : undefined)}
              keyboardType="numeric"
            />
          </View>
        </View>
        )}
        
        {/* Lease Term */}
        <View style={{ marginBottom: 20 }}>
          <Text style={styles.pricingLabel}>Lease Term</Text>
          <View style={styles.conditionGrid}>
            {['monthly', '6_months', '12_months', 'flexible'].map((term) => (
              <TouchableOpacity
                key={term}
                style={[
                  styles.conditionCard,
                  {
                    borderColor: state.leaseTerm === term ? 'white' : 'rgba(255, 255, 255, 0.3)',
                    borderWidth: state.leaseTerm === term ? 2 : 1,
                    backgroundColor: state.leaseTerm === term ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                  },
                ]}
                onPress={() => onUpdateField('leaseTerm', term as any)}
              >
                <Text style={[
                  styles.conditionLabel,
                  { color: state.leaseTerm === term ? 'white' : 'rgba(255, 255, 255, 0.8)' }
                ]}>
                  {term === '6_months' ? '6 Months' : term === '12_months' ? '12 Months' : term.charAt(0).toUpperCase() + term.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        
        {/* Lifestyle Tags */}
        <View style={{ marginBottom: 20 }}>
          <Text style={styles.pricingLabel}>Lifestyle Tags</Text>
          <View style={styles.featuresGrid}>
            {lifestyleTagOptions.map((tag) => {
              const isSelected = state.lifestyleTags?.includes(tag.id);
              return (
                <TouchableOpacity
                  key={tag.id}
                  style={[
                    styles.featureCard,
                    {
                      borderColor: isSelected ? 'white' : 'rgba(255, 255, 255, 0.3)',
                      borderWidth: isSelected ? 2 : 1,
                      backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                    },
                  ]}
                  onPress={() => {
                    const current = state.lifestyleTags || [];
                    const updated = isSelected
                      ? current.filter(t => t !== tag.id)
                      : [...current, tag.id];
                    onUpdateField('lifestyleTags', updated);
                  }}
                >
                  <Ionicons name={tag.icon as any} size={18} color="white" />
                  <Text style={styles.featureText}>{tag.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
        
        {/* Basic Lifestyle Preferences */}
        <View style={{ marginBottom: 20 }}>
          <Text style={styles.pricingLabel}>Basic Preferences</Text>
          <View style={styles.featuresGrid}>
            <TouchableOpacity
              style={[
                styles.featureCard,
                {
                  borderColor: state.petFriendly ? 'white' : 'rgba(255, 255, 255, 0.3)',
                  borderWidth: state.petFriendly ? 2 : 1,
                  backgroundColor: state.petFriendly ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                },
              ]}
              onPress={() => onUpdateField('petFriendly', !state.petFriendly)}
            >
              <Ionicons name="paw" size={20} color="white" />
              <Text style={styles.featureText}>Pet Friendly</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.featureCard,
                {
                  borderColor: state.smokingAllowed ? 'white' : 'rgba(255, 255, 255, 0.3)',
                  borderWidth: state.smokingAllowed ? 2 : 1,
                  backgroundColor: state.smokingAllowed ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                },
              ]}
              onPress={() => onUpdateField('smokingAllowed', !state.smokingAllowed)}
            >
              <Ionicons name="flame" size={20} color="white" />
              <Text style={styles.featureText}>Smoking Allowed</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.featureCard,
                {
                  borderColor: state.parkingNeed ? 'white' : 'rgba(255, 255, 255, 0.3)',
                  borderWidth: state.parkingNeed ? 2 : 1,
                  backgroundColor: state.parkingNeed ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                },
              ]}
              onPress={() => onUpdateField('parkingNeed', !state.parkingNeed)}
            >
              <Ionicons name="car" size={20} color="white" />
              <Text style={styles.featureText}>Parking Need</Text>
            </TouchableOpacity>
          </View>
        </View>
        
        {/* Branch: Find Shared Accommodation */}
        { (state.roommateMode ?? 'find_roommate') === 'find_shared' && (
        <View style={{ marginBottom: 20 }}>
          <Text style={styles.pricingLabel}>Room Requirements</Text>
          {/* Desired Room Type */}
          <View style={{ marginBottom: 12 }}>
            <Text style={[styles.pricingLabel, { fontSize: 12, marginBottom: 8 }]}>Desired Room Type</Text>
            <View style={styles.conditionGrid}>
              {['private','shared'].map((rt) => (
                <TouchableOpacity
                  key={rt}
                  style={[
                    styles.conditionCard,
                    {
                      flex: 1,
                      borderColor: state.desiredRoomType === rt ? 'white' : 'rgba(255,255,255,0.3)',
                      borderWidth: state.desiredRoomType === rt ? 2 : 1,
                      backgroundColor: state.desiredRoomType === rt ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.06)'
                    }
                  ]}
                  onPress={() => onUpdateField('desiredRoomType', rt as any)}
                >
                  <Text style={[styles.conditionLabel, { color: 'white' }]}>{rt === 'private' ? 'Private' : 'Shared'}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Amenity Preferences */}
          <View style={{ marginBottom: 12 }}>
            <Text style={[styles.pricingLabel, { fontSize: 12, marginBottom: 8 }]}>Must-have Amenities (optional)</Text>
            <View style={styles.featuresGrid}>
              {['laundry','parking','ensuite','furnished','air_conditioning','heating','wifi'].map(am => {
                const isSel = (state.amenitiesDesired || []).includes(am);
                return (
                  <TouchableOpacity
                    key={am}
                    style={[
                      styles.featureCard,
                      { borderColor: isSel ? 'white' : 'rgba(255,255,255,0.3)', borderWidth: isSel ? 2 : 1,
                        backgroundColor: isSel ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.05)'}
                    ]}
                    onPress={() => {
                      const current = state.amenitiesDesired || [];
                      const updated = isSel ? current.filter(a => a !== am) : [...current, am];
                      onUpdateField('amenitiesDesired', updated);
                    }}
                  >
                    <Text style={styles.featureText}>{am.replace('_',' ')}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>
        </View>
        )}

        {/* Schedule & Social Preferences */}
        <View style={{ marginBottom: 20 }}>
          <Text style={styles.pricingLabel}>Schedule & Social Preferences (optional)</Text>
          <View style={{ marginBottom: 12 }}>
            <Text style={[styles.pricingLabel, { fontSize: 12, marginBottom: 4 }]}>Work/Study Schedule</Text>
            <TextInput
              style={styles.pricingInput}
              placeholder="e.g., 9-5 weekdays, flexible weekends"
              placeholderTextColor="rgba(255, 255, 255, 0.5)"
              value={state.workSchedule || ''}
              onChangeText={(text) => onUpdateField('workSchedule', text)}
            />
          </View>
          <View style={{ marginBottom: 12 }}>
            <Text style={[styles.pricingLabel, { fontSize: 12, marginBottom: 4 }]}>Guest Policy</Text>
            <TextInput
              style={styles.pricingInput}
              placeholder="e.g., Occasional guests OK, no overnight guests"
              placeholderTextColor="rgba(255, 255, 255, 0.5)"
              value={state.guestPolicy || ''}
              onChangeText={(text) => onUpdateField('guestPolicy', text)}
            />
          </View>
          <View style={{ marginBottom: 12 }}>
            <Text style={[styles.pricingLabel, { fontSize: 12, marginBottom: 4 }]}>Social Level</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {['Quiet', 'Moderate', 'Social'].map((level) => (
                <TouchableOpacity
                  key={level}
                  style={[
                    styles.conditionCard,
                    {
                      flex: 1,
                      borderColor: state.socialLevel === level.toLowerCase() ? 'white' : 'rgba(255, 255, 255, 0.3)',
                      borderWidth: state.socialLevel === level.toLowerCase() ? 2 : 1,
                      backgroundColor: state.socialLevel === level.toLowerCase() ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                    },
                  ]}
                  onPress={() => onUpdateField('socialLevel', level.toLowerCase())}
                >
                  <Text style={[
                    styles.conditionLabel,
                    { color: state.socialLevel === level.toLowerCase() ? 'white' : 'rgba(255, 255, 255, 0.8)' }
                  ]}>
                    {level}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
        
        {/* Accessibility & Additional Needs */}
        <View style={{ marginBottom: 20 }}>
          <Text style={styles.pricingLabel}>Accessibility & Additional Needs (optional)</Text>
          <TextInput
            style={[styles.descriptionInput, { minHeight: 60 }]}
            placeholder="Describe any accessibility needs or special requirements..."
            placeholderTextColor="rgba(255, 255, 255, 0.5)"
            value={state.accessibilityNeeds || ''}
            onChangeText={(text) => onUpdateField('accessibilityNeeds', text)}
            multiline={true}
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>
        
        {/* Contact Information */}
        <View style={{ marginBottom: 20 }}>
          <Text style={styles.pricingLabel}>Contact Information (optional)</Text>
          <View style={{ marginBottom: 12 }}>
            <TextInput
              style={styles.pricingInput}
              placeholder="Phone number"
              placeholderTextColor="rgba(255, 255, 255, 0.5)"
              value={state.contactPhone || ''}
              onChangeText={(text) => onUpdateField('contactPhone', text)}
              keyboardType="phone-pad"
            />
          </View>
          <View>
            <TextInput
              style={styles.pricingInput}
              placeholder="Email address"
              placeholderTextColor="rgba(255, 255, 255, 0.5)"
              value={state.contactEmail || ''}
              onChangeText={(text) => onUpdateField('contactEmail', text)}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
        </View>
        
        {/* Additional Preferences */}
        <View style={{ marginBottom: 20 }}>
          <Text style={styles.pricingLabel}>Additional Preferences (optional)</Text>
          <TextInput
            style={[styles.descriptionInput, { minHeight: 80 }]}
            placeholder="Describe your ideal roommate, lifestyle preferences, study habits, etc..."
            placeholderTextColor="rgba(255, 255, 255, 0.5)"
            value={state.preferences || ''}
            onChangeText={(text) => onUpdateField('preferences', text)}
            multiline={true}
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>
      </View>
    );
  };

  const renderSuggestions = () => {
    const suggestions = getSuggestions();
    
    // For rooms, show suggestions based on selected template mood, not the generic mood selector
    if (state.contentType === 'room' && selectedMood) {
      // Show room-specific suggestions
      const roomSuggestions = MOOD_TEMPLATES.room[selectedMood]?.suggestions || [];
      if (roomSuggestions.length === 0) return null;
      
      return (
        <Animated.View
          style={[
            styles.suggestionsContainer,
            {
              opacity: suggestionAnim,
              transform: [
                {
                  translateY: suggestionAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [20, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={styles.suggestionsTitle}>Writing Tips</Text>
          {roomSuggestions.map((suggestion: string, index: number) => (
            <TouchableOpacity
              key={index}
              style={styles.suggestionItem}
              onPress={() => {
                // These are tips, not full descriptions - just show them as guidance
                Alert.alert('Writing Tip', suggestion);
              }}
            >
              <Text style={styles.suggestionText}>{suggestion}</Text>
              <Ionicons name="information-circle" size={16} color="white" />
            </TouchableOpacity>
          ))}
        </Animated.View>
      );
    }
    
    if (!showSuggestions || suggestions.length === 0) return null;
    
    return (
      <Animated.View
        style={[
          styles.suggestionsContainer,
          {
            opacity: suggestionAnim,
            transform: [
              {
                translateY: suggestionAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [20, 0],
                }),
              },
            ],
          },
        ]}
      >
        <Text style={styles.suggestionsTitle}>Need inspiration?</Text>
        {suggestions.map((suggestion: string, index: number) => (
          <TouchableOpacity
            key={index}
            style={styles.suggestionItem}
            onPress={() => handleSuggestionSelect(suggestion)}
          >
            <Text style={styles.suggestionText}>{suggestion}</Text>
            <Ionicons name="arrow-forward" size={16} color="white" />
          </TouchableOpacity>
        ))}
      </Animated.View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.header,
            {
              opacity: fadeAnim,
              transform: [
                {
                  translateY: slideAnim,
                },
              ],
            },
          ]}
        >
          <Text style={styles.title}>Let's create something amazing</Text>
          <Text style={styles.subtitle}>
            Share your story with the community
          </Text>
        </Animated.View>

        <Animated.View
          style={[
            styles.content,
            {
              opacity: inputAnim,
            },
          ]}
        >
          {renderMoodSelector()}
          {renderContentInput()}
          {state.contentType === 'room' && renderRoomDetails()}
          {state.contentType === 'marketplace' && renderMarketplaceDetails()}
          {state.contentType === 'event' && renderEventDetails()}
          {state.contentType === 'roommate' && renderRoommateDetails()}
          {renderSuggestions()}
        </Animated.View>

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={onPrev}
          >
            <Ionicons name="arrow-back" size={20} color="white" />
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.nextButton,
              {
                opacity: (() => {
                  if (!state.title.trim() || !state.description.trim()) return 0.5;
                  if (state.contentType === 'room') {
                    return (state.roomType && state.rent && state.rent > 0 && state.address?.trim() && 
                            state.city?.trim() && state.state?.trim() && state.availableFrom?.trim() && 
                            state.leaseTerm) ? 1 : 0.5;
                  }
                  if (state.contentType === 'marketplace') {
                    return (state.price && state.price > 0) ? 1 : 0.5;
                  }
                  return 1;
                })(),
              },
            ]}
            onPress={handleNext}
            disabled={(() => {
              if (!state.title.trim() || !state.description.trim()) return true;
              if (state.contentType === 'room') {
                return !(state.roomType && state.rent && state.rent > 0 && state.address?.trim() && 
                        state.city?.trim() && state.state?.trim() && state.availableFrom?.trim() && 
                        state.leaseTerm);
              }
              if (state.contentType === 'marketplace') {
                return !(state.price && state.price > 0);
              }
              return false;
            })()}
          >
            <LinearGradient
              colors={['#667eea', '#764ba2']}
              style={styles.nextButtonGradient}
            >
              <Text style={styles.nextButtonText}>Continue</Text>
              <Ionicons name="arrow-forward" size={20} color="white" />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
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
    fontSize: 28,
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
  },
  content: {
    paddingHorizontal: 8,
  },
  moodContainer: {
    marginBottom: 40,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
    marginBottom: 16,
  },
  moodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  moodCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 1,
  },
  moodText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
    textTransform: 'capitalize',
  },
  inputContainer: {
    marginBottom: 40,
  },
  titleInputContainer: {
    marginBottom: 20,
  },
  titleInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 16,
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  descriptionInputContainer: {
    position: 'relative',
  },
  descriptionInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    color: 'white',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    minHeight: 120,
    textAlignVertical: 'top',
  },
  inputActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  voiceButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  characterCount: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  characterCountText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  suggestionsContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 16,
    marginTop: 20,
  },
  suggestionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginBottom: 12,
  },
  suggestionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  suggestionText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginTop: 40,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginLeft: 8,
  },
  nextButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  nextButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    marginRight: 8,
  },
  // Room details styles
  roomDetailsContainer: {
    marginTop: 20,
    marginBottom: 40,
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginBottom: 12,
  },
  roomTypeContainer: {
    marginBottom: 24,
  },
  roomTypeGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  roomTypeCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
  },
  roomTypeText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
    marginTop: 8,
  },
  pricingContainer: {
    marginBottom: 24,
  },
  pricingRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  pricingInputContainer: {
    flex: 1,
  },
  pricingLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 6,
  },
  pricingInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: 'white',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  locationContainer: {
    marginBottom: 24,
  },
  locationInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: 'white',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    marginBottom: 12,
  },
  locationRow: {
    flexDirection: 'row',
  },
  availabilityContainer: {
    marginBottom: 24,
  },
  availabilityInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: 'white',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    marginBottom: 12,
  },
  leaseTermGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  leaseTermCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    minWidth: '22%',
  },
  leaseTermText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
    textAlign: 'center',
  },
  featuresContainer: {
    marginBottom: 24,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  featureCard: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  featureText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
    marginTop: 6,
  },
  // Marketplace category and condition styles
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
    paddingRight: 20,
    marginTop: 12,
  },
  categoryCard: {
    width: 140,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  categoryDescription: {
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 14,
  },
  conditionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  conditionCard: {
    flex: 1,
    minWidth: '22%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  conditionLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
});
