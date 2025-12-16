/**
 * ModernCreationWizard - Revolutionary Creation Experience
 * 
 * A modern, immersive, and ergonomic creation wizard that transforms
 * content creation into an engaging, story-driven experience.
 * 
 * Features:
 * - Immersive full-screen experience
 * - Story-driven creation flows
 * - Gesture-based interactions
 * - Real-time visual feedback
 * - Smart suggestions and assistance
 */

import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

// Types and state
import { RootStackParamList } from "../../types";
import {
  CommunityPost,
  MarketplaceItem,
  RoomListing,
  RoommateSearch,
  CommunityEvent,
} from "../../types/community";
import { useProfileStore } from "../../state/stores/useProfileStore";
import { useCommunityPostsStore } from "../../state/stores/useCommunityPostsStore";
import { useCommunityMarketplaceStore } from "../../state/stores/useCommunityMarketplaceStore";
import { useCommunityRoomsStore } from "../../state/stores/useCommunityRoomsStore";
import { useCommunityMetaStore } from "../../state/stores/useCommunityMetaStore";
import { loadCommunityOverview } from "../../state/stores/communityDataLoader";
import { useTheme } from "../../context/ThemeContext";

// Modern step components
import { ModernStep0_ContentTypeDiscovery } from "./wizard/ModernStep0_ContentTypeDiscovery";
import { ModernStep1_ContentCreation } from "./wizard/ModernStep1_ContentCreation";
import { ModernStep2_VisualEnhancement } from "./wizard/ModernStep2_VisualEnhancement";
import { ModernStep3_AudienceTargeting } from "./wizard/ModernStep3_AudienceTargeting";
import { ModernStep4_PublishAndLaunch } from "./wizard/ModernStep4_PublishAndLaunch";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

type ModernCreationRouteProp = RouteProp<{
  CommunityCreation: {
    type?: 'post' | 'marketplace' | 'room' | 'roommate' | 'event';
    initialTab?: 'post' | 'marketplace' | 'room' | 'roommate' | 'event';
    editItemId?: string;
    context?: any;
  };
}, 'CommunityCreation'>;

export type ContentType = 'post' | 'marketplace' | 'room' | 'roommate' | 'event';

export interface ModernWizardState {
  currentStep: number;
  completedSteps: Set<number>;
  contentType: ContentType;
  
  // Common fields
  title: string;
  description: string;
  shareToStories?: boolean;
  
  // Post-specific fields
  mood?: string;
  category?: string;
  tags?: string[];
  vibe?: string;
  isPublic?: boolean;
  
  // Marketplace-specific fields
  itemCategory?: string;
  condition?: string;
  price?: number;
  photos?: string[];
  
  // Room-specific fields
  roomType?: 'private' | 'shared';
  rent?: number;
  deposit?: number;
  utilities?: number;
  currency?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  availableFrom?: string;
  leaseTerm?: 'monthly' | '6_months' | '12_months' | 'flexible';
  furnished?: boolean;
  petFriendly?: boolean;
  smokingAllowed?: boolean;
  amenities?: string[];
  location?: string;
  
  // Roommate-specific fields
  roommateMode?: 'find_roommate' | 'find_shared';
  preferences?: string;
  budget?: { min: number; max: number; currency?: string };
  lifestyle?: string[];
  lifestyleTags?: string[];
  preferredCities?: string;
  preferredNeighborhoods?: string[];
  moveInDate?: string;
  genderPreference?: 'male' | 'female' | 'any';
  ageRange?: { min: number; max: number };
  roommateCount?: number;
  maxDistance?: number;
  contactPhone?: string;
  contactEmail?: string;
  workSchedule?: string;
  studySchedule?: string;
  guestPolicy?: string;
  socialLevel?: string;
  accessibilityNeeds?: string;
  parkingNeed?: boolean;
  desiredRoomType?: 'private' | 'shared';
  amenitiesDesired?: string[];
  
  // Event-specific fields
  eventDate?: string;
  eventTime?: string;
  eventLocation?: string;
  eventType?: string;
  maxAttendees?: number;
  
  // Common fields
  additionalInfo?: string;
  targetAudience?: string[];
  promotionStrategy?: string;

  // Smart assistance fields
  smartSuggestions?: string[];

  // Visual enhancement fields
  visualFilter?: string;
  textOverlay?: string;

  // Audience & privacy fields
  privacy?: string;
  schedule?: string;
  allowComments?: boolean;
  allowSharing?: boolean;
  showInFeed?: boolean;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const initialWizardState: ModernWizardState = {
  currentStep: 0,
  completedSteps: new Set(),
  contentType: 'post',
  title: '',
  description: '',
  shareToStories: true,
};

export default function ModernCreationWizard() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<ModernCreationRouteProp>();
  const { currentUser } = useProfileStore();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  
  const { type, initialTab, editItemId, context } = route.params || {};
  const contentTypeFromParams = initialTab || type;

  const createPostAction = useCommunityPostsStore((state) => state.createPost);
  const createMarketplaceItemAction = useCommunityMarketplaceStore((state) => state.createMarketplaceItem);
  const createRoomListingAction = useCommunityRoomsStore((state) => state.createRoomListing);
  const createRoommateSearchAction = useCommunityRoomsStore((state) => state.createRoommateSearch);
  const createEventAction = useCommunityMetaStore((state) => state.createEvent);
  
  // Edit mode state
  const [editMode, setEditMode] = useState<boolean>(!!editItemId);
  const [editingItem, setEditingItem] = useState<CommunityPost | MarketplaceItem | RoomListing | RoommateSearch | CommunityEvent | null>(null);
  const [isLoadingEditData, setIsLoadingEditData] = useState<boolean>(false);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(screenWidth)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  
  // Initialize wizard state
  const getDefaultStoryShare = (contentType: ContentType) => {
    switch (contentType) {
      case 'post':
      case 'event':
        return true;
      case 'marketplace':
      case 'room':
      case 'roommate':
      default:
        return false;
    }
  };

  // Load existing item data for editing
  useEffect(() => {
    const loadEditData = async () => {
      if (!editItemId || !contentTypeFromParams) return;
      
      try {
        setIsLoadingEditData(true);
        const { communityService } = await import('../../services/facade/communityService');
        const services = communityService;
        
        let loadedItem: any = null;
        
        switch (contentTypeFromParams) {
          case 'post':
            loadedItem = await services.posts.getPost(editItemId);
            break;
          case 'marketplace':
            loadedItem = await services.marketplace.getMarketplaceItem(editItemId);
            break;
          case 'room':
            loadedItem = await services.rooms.getRoomListing(editItemId);
            break;
          case 'roommate':
            loadedItem = await services.rooms.getRoommateSearch(editItemId);
            break;
          case 'event':
            loadedItem = await services.events.getEvent(editItemId);
            break;
        }
        
        if (loadedItem) {
          setEditingItem(loadedItem);
          
          // Map loaded item to wizard state
          const mappedState: Partial<ModernWizardState> = {
            contentType: contentTypeFromParams,
            currentStep: 1, // Skip content type discovery
            title: loadedItem.title || '',
            description: loadedItem.content || loadedItem.description || '',
            photos: loadedItem.images || [],
            tags: loadedItem.tags || [],
            isPublic: loadedItem.isPublic !== false,
            shareToStories: !!loadedItem.isStory,
            city: loadedItem.location?.city,
            state: loadedItem.location?.country,
          };
          
          // Marketplace-specific fields
          if (contentTypeFromParams === 'marketplace' && loadedItem.marketplaceDetails) {
            mappedState.itemCategory = loadedItem.marketplaceDetails.category;
            mappedState.condition = loadedItem.marketplaceDetails.condition;
            mappedState.price = loadedItem.marketplaceDetails.price;
          }
          
          // Event-specific fields
          if (contentTypeFromParams === 'event' && loadedItem.eventDetails) {
            mappedState.eventDate = loadedItem.eventDetails.date;
            mappedState.eventTime = loadedItem.eventDetails.time;
            mappedState.eventLocation = loadedItem.eventDetails.location;
            mappedState.eventType = loadedItem.eventDetails.type;
            mappedState.maxAttendees = loadedItem.eventDetails.maxAttendees;
          }
          
          // Room-specific fields
          if (contentTypeFromParams === 'room' && loadedItem.accommodationDetails) {
            mappedState.roomType = loadedItem.accommodationDetails.roomType;
            mappedState.rent = loadedItem.accommodationDetails.rent;
            mappedState.deposit = loadedItem.accommodationDetails.deposit;
            mappedState.utilities = loadedItem.accommodationDetails.utilities;
            mappedState.currency = loadedItem.accommodationDetails.currency;
            mappedState.address = loadedItem.accommodationDetails.address;
            mappedState.city = loadedItem.accommodationDetails.city;
            mappedState.state = loadedItem.accommodationDetails.state;
            mappedState.zipCode = loadedItem.accommodationDetails.zipCode;
          }
          
          setWizardState(prev => ({ ...prev, ...mappedState }));
        }
      } catch (error) {
        console.error('❌ Failed to load edit data:', error);
        Alert.alert('Error', 'Failed to load content for editing');
      } finally {
        setIsLoadingEditData(false);
      }
    };
    
    loadEditData();
  }, [editItemId, contentTypeFromParams]);

  const getInitialState = (): ModernWizardState => {
    const initialState = { ...initialWizardState };
    
    if (contentTypeFromParams) {
      initialState.contentType = contentTypeFromParams;
      initialState.currentStep = 1; // Skip content type discovery
      initialState.shareToStories = getDefaultStoryShare(contentTypeFromParams);
    }
    
    if (context) {
      Object.keys(context).forEach(key => {
        if (key in initialState) {
          (initialState as any)[key] = context[key];
        }
      });
    }
    
    return initialState;
  };
  
  const [wizardState, setWizardState] = useState<ModernWizardState>(getInitialState());
  const [isCreating, setIsCreating] = useState(false);

  // Animation effects
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(progressAnim, {
        toValue: wizardState.currentStep / 4,
        duration: 600,
        useNativeDriver: false,
      }),
    ]).start();
  }, [wizardState.currentStep]);

  // Content creation functions
  const STORY_DEFAULT_WINDOW_MS = 24 * 60 * 60 * 1000;
  const POST_TYPE_MAP: Record<ContentType, CommunityPost['type']> = {
    post: 'general',
    marketplace: 'marketplace',
    room: 'accommodation',
    roommate: 'roommate_search',
    event: 'event',
  };

  const getReliabilityScore = (user: any): number => {
    if (!user) return 0;
    if (typeof user.reliabilityScore === 'number') {
      return user.reliabilityScore;
    }
    return user.communityStats?.reliabilityScore ?? 0;
  };

  const sanitizeText = (value?: string | null) => value?.trim() ?? '';

  const createPost = async (data: ModernWizardState) => {
    try {
      const { getCurrentUserId } = await import('../../utils/authUtils');
      const { useAuthStore } = await import('../../state/useAuthStore');
      const { communityService } = await import('../../services/facade/communityService');
      const effectiveUserId = getCurrentUserId();
      const effectiveUser = useAuthStore.getState().currentUser;
      if (!effectiveUserId) {
        Alert.alert('Login Required', 'Please login to continue.');
        throw new Error('No authenticated user');
      }
      
      // Upload new images to Firebase Storage if they exist
      let uploadedPhotos: string[] = [];
      let coverImageUrl: string | undefined = undefined;
      
      if (data.photos && data.photos.length > 0) {
        try {
          // Filter out already uploaded images (URLs starting with http)
          const newPhotos = data.photos.filter(photo => !photo.startsWith('http'));
          const existingPhotos = data.photos.filter(photo => photo.startsWith('http'));
          
          // Upload only new photos
          if (newPhotos.length > 0) {
            const uploadedImages = await communityService.media.uploadMany(newPhotos);
            const newUploadedUrls = uploadedImages
              .map(img => (typeof img === 'string' ? img : img.url))
              .filter(url => url !== '');
            uploadedPhotos = [...existingPhotos, ...newUploadedUrls];
          } else {
            uploadedPhotos = existingPhotos;
          }
          
          // Set cover image to first uploaded photo
          if (uploadedPhotos.length > 0) {
            coverImageUrl = uploadedPhotos[0];
          }
          
          console.log('✅ Images processed successfully:', uploadedPhotos.length);
        } catch (uploadError) {
          console.error('❌ Failed to upload images:', uploadError);
          // Continue with post creation/update even if image upload fails
          uploadedPhotos = data.photos || [];
          coverImageUrl = data.photos?.[0] || undefined;
        }
      }
      
      const now = new Date();
      
      // If editing, update existing post
      if (editMode && editItemId && editingItem) {
        const updateData: Partial<CommunityPost> = {
          title: sanitizeText(data.title) || 'Untitled Post',
          content: sanitizeText(data.description),
          images: uploadedPhotos,
          location: data.city
            ? {
                city: data.city,
                country: data.state || 'Unknown',
              }
            : undefined,
          isPublic: data.isPublic !== false,
          tags: data.tags || [],
          isStory: data.shareToStories !== false,
          storyExpiresAt: data.shareToStories ? new Date(Date.now() + STORY_DEFAULT_WINDOW_MS) : undefined,
          updatedAt: now,
        };

        await communityService.posts.updatePost(editItemId, updateData);
        console.log('✅ Post updated successfully:', editItemId);
        return;
      }
      
      // Create new post
      const postData: Omit<CommunityPost, 'id'> = {
        userId: effectiveUserId,
        userName: sanitizeText(effectiveUser?.name) || 'User',
        userProfilePicture: effectiveUser?.profilePicture || undefined,
        userReliabilityScore: getReliabilityScore(effectiveUser),
        type: POST_TYPE_MAP[data.contentType ?? 'post'],
        title: sanitizeText(data.title) || 'Untitled Post',
        content: sanitizeText(data.description),
        images: uploadedPhotos,
        location: data.city
          ? {
              city: data.city,
              country: data.state || 'Unknown',
            }
          : undefined,
        groupId: undefined,
        groupName: undefined,
        sharedWithFriends: undefined,
        isPublic: data.isPublic !== false,
        accommodationDetails: undefined,
        marketplaceDetails: undefined,
        roommateSearchDetails: undefined,
        likes: 0,
        comments: 0,
        shares: 0,
        views: 0,
        userLiked: false,
        userCommented: false,
        userShared: false,
        tags: data.tags || [],
        isActive: true,
        isVerified: false,
        isStory: data.shareToStories !== false,
        storyExpiresAt: data.shareToStories ? new Date(Date.now() + STORY_DEFAULT_WINDOW_MS) : undefined,
        createdAt: now,
        updatedAt: now,
        status: 'active',
      };

      await createPostAction(postData);
      console.log('✅ Post created successfully:', postData);
    } catch (error) {
      console.error('❌ Failed to create post:', error);
      throw error;
    }
  };
  
  const createMarketplaceItem = async (data: ModernWizardState) => {
    try {
      const { getCurrentUserId } = await import('../../utils/authUtils');
      const { useAuthStore } = await import('../../state/useAuthStore');
      const effectiveUserId = getCurrentUserId();
      const effectiveUser = useAuthStore.getState().currentUser;
      if (!effectiveUserId) {
        Alert.alert('Login Required', 'Please login to continue.');
        throw new Error('No authenticated user');
      }
      
      const now = new Date();
      const itemData: Omit<MarketplaceItem, 'id'> = {
        userId: effectiveUserId,
        userName: sanitizeText(effectiveUser?.name) || 'User',
        userReliabilityScore: getReliabilityScore(effectiveUser),
        title: sanitizeText(data.title) || 'Marketplace Item',
        description: sanitizeText(data.description),
        category: (data.itemCategory as MarketplaceItem['category']) || 'other',
        condition: (data.condition as MarketplaceItem['condition']) || 'good',
        price: Number(data.price) || 0,
        currency: data.currency || 'USD',
        isNegotiable: true,
        photos: data.photos || [],
        highlightInStories: data.shareToStories === true,
        storyExpiresAt: data.shareToStories ? new Date(Date.now() + STORY_DEFAULT_WINDOW_MS) : undefined,
        pickupLocation: data.address || 'Local pickup',
        city: data.city || 'Unknown',
        coordinates: undefined,
        availableFrom: now,
        availableUntil: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
        isBundle: false,
        bundleItems: [],
        status: 'available',
        createdAt: now,
        updatedAt: now,
        pickupScheduling: false,
        availablePickupTimes: undefined,
        bundleDiscount: undefined,
      };

      await createMarketplaceItemAction(itemData);
      console.log('✅ Marketplace item created successfully:', itemData);
    } catch (error) {
      console.error('❌ Failed to create marketplace item:', error);
      throw error;
    }
  };
  
  const createRoomListing = async (data: ModernWizardState) => {
    try {
      const { getCurrentUserId } = await import('../../utils/authUtils');
      const { useAuthStore } = await import('../../state/useAuthStore');
      const effectiveUserId = getCurrentUserId();
      const effectiveUser = useAuthStore.getState().currentUser;
      if (!effectiveUserId) {
        Alert.alert('Login Required', 'Please login to continue.');
        throw new Error('No authenticated user');
      }
      
      const roomData: Omit<RoomListing, 'id'> = {
        userId: effectiveUserId,
        userName: sanitizeText(effectiveUser?.name) || 'User',
        userReliabilityScore: getReliabilityScore(effectiveUser),
        title: sanitizeText(data.title) || 'Room Listing',
        description: sanitizeText(data.description),
        rent: data.rent || 0,
        currency: data.currency || 'USD',
        deposit: data.deposit || 0,
        utilities: data.utilities || 0,
        address: data.address || 'TBD',
        city: data.city || 'Unknown',
        state: data.state || 'Unknown',
        zipCode: data.zipCode || '00000',
        roomType: data.roomType || 'private',
        furnished: data.furnished || false,
        availableFrom: data.availableFrom ? new Date(data.availableFrom) : new Date(),
        leaseTerm: data.leaseTerm || 'monthly',
        photos: data.photos || [],
        lifestyleTags: data.amenities || [],
        petFriendly: data.petFriendly || false,
        smokingAllowed: data.smokingAllowed || false,
        availableForViewing: true,
        viewingTimes: undefined,
        status: 'active',
        escrowEnabled: false,
        highlightInStories: data.shareToStories === true,
        storyExpiresAt: data.shareToStories ? new Date(Date.now() + STORY_DEFAULT_WINDOW_MS) : undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const listing = await createRoomListingAction(roomData);
      console.log('✅ Room listing created successfully:', listing.id);
      return listing.id;
    } catch (error) {
      console.error('❌ Failed to create room listing:', error);
      throw error;
    }
  };
  
  const createRoommateSearch = async (data: ModernWizardState) => {
    try {
      const { getCurrentUserId } = await import('../../utils/authUtils');
      const { useAuthStore } = await import('../../state/useAuthStore');
      const effectiveUserId = getCurrentUserId();
      const effectiveUser = useAuthStore.getState().currentUser;
      if (!effectiveUserId) {
        Alert.alert('Login Required', 'Please login to continue.');
        throw new Error('No authenticated user');
      }
      
      // Parse preferred cities
      const preferredCities =
        data.preferredCities?.split(',').map((c) => c.trim()).filter((c) => c.length > 0) || [];
      
      const searchData: Omit<RoommateSearch, 'id' | 'createdAt' | 'updatedAt'> = {
        userId: effectiveUserId,
        userName: sanitizeText(effectiveUser?.name) || 'User',
        userReliabilityScore: getReliabilityScore(effectiveUser),
        title: sanitizeText(data.title) || 'Roommate Search',
        description: sanitizeText(data.description),
        budget: {
          min: data.budget?.min || 0,
          max: data.budget?.max || 1000,
          currency: data.budget?.currency || 'USD',
        },
        preferredCities,
        maxDistance: data.maxDistance || 50, // Default 50km
        lifestyleTags: data.lifestyleTags || [],
        petFriendly: data.petFriendly || false,
        smokingAllowed: data.smokingAllowed || false,
        roommateCount: data.roommateCount || 1,
        genderPreference: data.genderPreference || 'any',
        ageRange: data.ageRange
          ? {
              min: data.ageRange.min || 18,
              max: data.ageRange.max || 35,
            }
          : undefined,
        moveInDate: data.moveInDate ? new Date(data.moveInDate) : new Date(),
        leaseTerm: data.leaseTerm || 'flexible',
        contactPhone: data.contactPhone || undefined,
        contactEmail: data.contactEmail || undefined,
        status: 'active',
        highlightInStories: data.shareToStories === true,
        storyExpiresAt: data.shareToStories ? new Date(Date.now() + STORY_DEFAULT_WINDOW_MS) : undefined,
      };

      const search = await createRoommateSearchAction(searchData as any);
      console.log('✅ Roommate search created successfully:', search.id);
      return search.id;
    } catch (error) {
      console.error('❌ Failed to create roommate search:', error);
      throw error;
    }
  };
  
  const createEvent = async (data: ModernWizardState) => {
    try {
      const { getCurrentUserId } = await import('../../utils/authUtils');
      const { useAuthStore } = await import('../../state/useAuthStore');
      const effectiveUserId = getCurrentUserId();
      const effectiveUser = useAuthStore.getState().currentUser;
      if (!effectiveUserId) {
        Alert.alert('Login Required', 'Please login to continue.');
        throw new Error('No authenticated user');
      }
      
      // Parse date and time to create startDate and endDate
      const startDateStr = data.eventDate || new Date().toISOString().split('T')[0];
      const startTimeStr = data.eventTime || '12:00';
      const [hours, minutes] = startTimeStr.split(':').map(Number);
      const startDate = new Date(startDateStr);
      startDate.setHours(hours || 12, minutes || 0, 0, 0);
      
      // End date is 2 hours after start by default (can be adjusted later)
      const endDate = new Date(startDate);
      endDate.setHours(endDate.getHours() + 2);
      
      const eventData: Omit<CommunityEvent, 'id' | 'createdAt' | 'currentAttendees' | 'attendees'> = {
        organizerId: effectiveUserId,
        organizerName: sanitizeText(effectiveUser?.name) || 'User',
        title: sanitizeText(data.title) || 'Community Event',
        description: sanitizeText(data.description),
        eventType: (data.eventType as CommunityEvent['eventType']) || 'social',
        startDate,
        endDate,
        location: {
          address: data.eventLocation?.trim() || '',
          city: data.city?.trim() || '',
        },
        maxAttendees: data.maxAttendees || undefined,
        isPublic: data.isPublic !== false,
        images: data.photos || [],
        coverImage: data.photos?.[0] || undefined,
        status: 'upcoming',
        highlightInStories: data.shareToStories === true,
        storyExpiresAt: data.shareToStories ? new Date(Date.now() + STORY_DEFAULT_WINDOW_MS) : undefined,
        updatedAt: new Date(),
      };

      const event = await createEventAction(eventData as any);
      console.log('✅ Event created successfully:', event.id);
      return event.id;
    } catch (error) {
      console.error('❌ Failed to create event:', error);
      throw error;
    }
  };

  // Wizard actions
  const wizardActions = {
    updateField: (field: keyof ModernWizardState, value: any) => {
      setWizardState(prev => ({ ...prev, [field]: value }));
    },
    
    nextStep: () => {
      setWizardState(prev => ({
        ...prev,
        currentStep: Math.min(prev.currentStep + 1, 4),
        completedSteps: new Set([...prev.completedSteps, prev.currentStep])
      }));
    },
    
    prevStep: () => {
      setWizardState(prev => ({
        ...prev,
        currentStep: Math.max(prev.currentStep - 1, 0)
      }));
    },
    
    setContentType: (contentType: ContentType) => {
      setWizardState(prev => ({
        ...prev,
        contentType,
        currentStep: 1,
        completedSteps: new Set([...prev.completedSteps, 0]),
        shareToStories: getDefaultStoryShare(contentType),
      }));
    },
    
    createContent: async () => {
      // Use unified auth helper to avoid false negatives when profile store isn't hydrated
      const { getCurrentUserId } = await import('../../utils/authUtils');
      const { useAuthStore } = await import('../../state/useAuthStore');
      const effectiveUserId = getCurrentUserId();
      if (!effectiveUserId) {
        Alert.alert('Error', 'You must be logged in to create content');
        return;
      }
      
      setIsCreating(true);
      
      try {
        const contentData = {
          ...wizardState,
          userId: effectiveUserId,
          userName: (useAuthStore.getState().currentUser?.name) || 'User',
          userProfilePicture: useAuthStore.getState().currentUser?.profilePicture,
          createdAt: new Date(),
        };
        
        // Create content based on type
        switch (wizardState.contentType) {
          case 'post':
            await createPost(contentData);
            break;
          case 'marketplace':
            await createMarketplaceItem(contentData);
            break;
          case 'room':
            await createRoomListing(contentData);
            break;
          case 'roommate':
            await createRoommateSearch(contentData);
            break;
          case 'event':
            await createEvent(contentData);
            break;
        }
        
        // Send notification about successful content creation
        try {
          const { useNotificationStore } = await import('../../state/useNotificationStore');
          await useNotificationStore.getState().addNotification({
            userId: effectiveUserId,
            type: 'community',
            category: editMode ? 'content_updated' : 'content_created',
            title: editMode ? 'Content Updated Successfully!' : 'Content Created Successfully!',
            body: editMode 
              ? `Your ${wizardState.contentType} has been updated.`
              : `Your ${wizardState.contentType} has been published to the community.`,
            priority: 'normal',
            isRead: false,
            data: {
              contentType: wizardState.contentType,
              contentId: editItemId || Date.now().toString(),
              actionUrl: `/community/${wizardState.contentType}`,
            },
          } as any);
        } catch (error) {
          console.log('Failed to send notification:', error);
        }

        // Refresh community data to show the new content
        try {
          await loadCommunityOverview({ forceRefresh: true });
        } catch (error) {
          console.log('Failed to refresh community data:', error);
        }

        Alert.alert('Success', editMode ? 'Content updated successfully!' : 'Content created successfully!', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
        
      } catch (error) {
        console.error(`Failed to ${editMode ? 'update' : 'create'} content:`, error);
        Alert.alert('Error', `Failed to ${editMode ? 'update' : 'create'} content. Please try again.`);
      } finally {
        setIsCreating(false);
      }
    }
  };

  // Render current step
  const renderCurrentStep = () => {
    const stepProps = {
      state: wizardState,
      onUpdateField: wizardActions.updateField,
      onNext: wizardActions.nextStep,
      onPrev: wizardActions.prevStep,
      isCreating,
    };

    switch (wizardState.currentStep) {
      case 0:
        return (
          <ModernStep0_ContentTypeDiscovery
            {...stepProps}
            onSetContentType={wizardActions.setContentType}
          />
        );
      case 1:
        return <ModernStep1_ContentCreation {...stepProps} />;
      case 2:
        return <ModernStep2_VisualEnhancement {...stepProps} />;
      case 3:
        return <ModernStep3_AudienceTargeting {...stepProps} />;
      case 4:
        return <ModernStep4_PublishAndLaunch {...stepProps} onCreate={wizardActions.createContent} isEditing={editMode} />;
      default:
        return null;
    }
  };

  // Get background gradient based on content type
  const getBackgroundGradient = (): [string, string] => {
    switch (wizardState.contentType) {
      case 'post':
        return ['#667eea', '#764ba2'];
      case 'marketplace':
        return ['#f093fb', '#f5576c'];
      case 'room':
        return ['#4facfe', '#00f2fe'];
      case 'roommate':
        return ['#43e97b', '#38f9d7'];
      case 'event':
        return ['#fa709a', '#fee140'];
      default:
        return ['#667eea', '#764ba2'];
    }
  };

  return (
    <View style={styles.container}>
      {/* Dynamic Background */}
      <LinearGradient
        colors={getBackgroundGradient()}
        style={styles.background}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {/* Blur Overlay */}
        <BlurView intensity={20} style={styles.blurOverlay} />
        
        {/* Progress Indicator */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <Animated.View
              style={[
                styles.progressFill,
                {
                  width: progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            Step {wizardState.currentStep + 1} of 5
          </Text>
        </View>

        {/* Close Button */}
        <TouchableOpacity
          style={styles.closeButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="close" size={24} color="white" />
        </TouchableOpacity>

        {/* Step Content */}
        <Animated.View
          style={[
            styles.stepContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateX: slideAnim }],
            },
          ]}
        >
          {renderCurrentStep()}
        </Animated.View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
  },
  blurOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  progressContainer: {
    position: 'absolute',
    top: 60,
    left: 20,
    right: 20,
    zIndex: 10,
  },
  progressBar: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: 'white',
    borderRadius: 2,
  },
  progressText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 60,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  stepContainer: {
    flex: 1,
    paddingTop: 120,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
});
