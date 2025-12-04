import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useUserStore } from '../state/useUserStore';
import { OnboardingChecklist } from '../types';
import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  serverTimestamp,
  onSnapshot,
  limit
} from 'firebase/firestore';
import { firestore as db } from '../lib/firebase';
import { sanitizeForFirestore } from '../utils/firestoreSanitizer';

export default function OnboardingChecklistScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { currentUser, settings } = useUserStore();
  
  // Early return if user not available
  if (!currentUser) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#10B981" />
        <Text style={{ marginTop: 16, fontSize: 16 }}>Loading user data...</Text>
      </View>
    );
  }

  type CategoryType = 'essentials' | 'housing' | 'transportation' | 'finances' | 'social';

  const [selectedCategory, setSelectedCategory] = useState<CategoryType>('essentials');
  const [showItemModal, setShowItemModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [checklist, setChecklist] = useState<OnboardingChecklist | null>(null);
  const [userProgress, setUserProgress] = useState<{[key: string]: boolean}>({});

  const isDark = settings.theme === 'dark';

  useEffect(() => {
    if (currentUser?.id) {
      loadUserChecklist();
      setupProgressListener();
    }
  }, [currentUser?.id]);

  const loadUserChecklist = async () => {
    try {
      setIsLoading(true);
      console.log('🔄 Loading onboarding checklist for user:', currentUser?.id);
      
      // Check if Firebase is available
      if (!db) {
        throw new Error('Firebase not initialized');
      }
      
      // Get or create user's onboarding checklist
      const checklistRef = collection(db, "onboardingChecklists");
      const q = query(
        checklistRef,
        where("userId", "==", currentUser?.id),
        limit(1)
      );
      
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        // Create new checklist for user
        await createUserChecklist();
      } else {
        // Load existing checklist
        const checklistDoc = querySnapshot.docs[0];
        const checklistData = checklistDoc.data();
        
        setChecklist({
          id: checklistDoc.id,
          ...checklistData,
          createdAt: checklistData.createdAt?.toDate() || new Date(),
          updatedAt: checklistData.updatedAt?.toDate() || new Date(),
        } as OnboardingChecklist);
        
        // Load user progress
        await loadUserProgress(checklistDoc.id);
      }
      
    } catch (error) {
      console.error('❌ Failed to load user checklist:', error);
      Alert.alert('Error', 'Failed to load onboarding checklist. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const createUserChecklist = async () => {
    try {
      console.log('🔄 Creating new onboarding checklist for user');
      
      const defaultChecklist: Omit<OnboardingChecklist, 'id' | 'createdAt' | 'updatedAt'> = {
        userId: currentUser?.id || '',
    category: 'essentials',
    items: [
      {
        id: 'item_1',
        title: 'Get Social Security Number (SSN)',
        description: 'Apply for SSN at your local Social Security office. Required for work and banking.',
        isCompleted: false,
        priority: 'high',
            category: 'ssn',
            estimatedTime: '2-4 weeks',
            resources: ['Social Security Office', 'University International Office'],
            requirements: ['Passport', 'Visa', 'I-20/DS-2019']
      },
      {
        id: 'item_2',
        title: 'Set up US Phone Number',
        description: 'Get a local phone plan. Consider prepaid options for flexibility.',
        isCompleted: false,
        priority: 'high',
            category: 'phone',
            estimatedTime: '1-2 days',
            resources: ['AT&T', 'Verizon', 'T-Mobile', 'Mint Mobile'],
            requirements: ['Passport', 'Credit Card']
      },
      {
        id: 'item_3',
        title: 'Open US Bank Account',
        description: 'Choose a bank with good student accounts and low fees.',
        isCompleted: false,
        priority: 'high',
            category: 'bank',
            estimatedTime: '1-2 hours',
            resources: ['Chase', 'Bank of America', 'Wells Fargo', 'Local Credit Unions'],
            requirements: ['Passport', 'Visa', 'I-20/DS-2019', 'SSN or ITIN']
      },
      {
        id: 'item_4',
        title: 'Get Health Insurance',
        description: 'Enroll in school health plan or find affordable coverage.',
        isCompleted: false,
        priority: 'medium',
            category: 'insurance',
            estimatedTime: '1-2 weeks',
            resources: ['University Health Center', 'Healthcare.gov', 'Private Insurance'],
            requirements: ['Student ID', 'Visa Status']
      },
      {
        id: 'item_5',
        title: 'Set up Utilities',
        description: 'Arrange electricity, water, internet for your housing.',
        isCompleted: false,
        priority: 'medium',
            category: 'utilities',
            estimatedTime: '1-3 days',
            resources: ['Local Utility Companies', 'Internet Providers'],
            requirements: ['Lease Agreement', 'Proof of Address']
      },
      {
        id: 'item_6',
        title: 'Get Transportation',
        description: 'Consider public transit, bike, or car options.',
        isCompleted: false,
        priority: 'medium',
            category: 'other',
            estimatedTime: '1-2 weeks',
            resources: ['Public Transit', 'Bike Shops', 'Car Dealerships'],
            requirements: ['Driver\'s License', 'Insurance (if driving)']
      },
      {
        id: 'item_7',
        title: 'Join Student Groups',
        description: 'Connect with international student organizations.',
        isCompleted: false,
        priority: 'low',
            category: 'other',
            estimatedTime: '1-2 days',
            resources: ['University Clubs', 'International Student Office'],
            requirements: ['Student ID', 'Interest in Activities']
      },
      {
        id: 'item_8',
        title: 'Find Local Grocery Stores',
        description: 'Locate stores with international food sections.',
        isCompleted: false,
        priority: 'low',
            category: 'other',
            estimatedTime: '1 day',
            resources: ['Google Maps', 'Local Recommendations'],
            requirements: ['Transportation', 'Shopping List']
      }
    ],
    progress: 0,
        totalItems: 8,
        completedItems: 0,
        lastUpdated: new Date()
      };

      const checklistRef = collection(db, "onboardingChecklists");
      const docRef = await addDoc(checklistRef, sanitizeForFirestore({
        ...defaultChecklist,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }));

      const newChecklist: OnboardingChecklist = {
        ...defaultChecklist,
        id: docRef.id,
    createdAt: new Date(),
    updatedAt: new Date()
      };

      setChecklist(newChecklist);
      console.log('✅ New onboarding checklist created');
      
    } catch (error) {
      console.error('❌ Failed to create user checklist:', error);
      Alert.alert('Error', 'Failed to create onboarding checklist. Please try again.');
    }
  };

  const loadUserProgress = async (checklistId: string) => {
    try {
      console.log('🔄 Loading user progress for checklist:', checklistId);
      
      const progressRef = collection(db, "onboardingProgress");
      const q = query(
        progressRef,
        where("checklistId", "==", checklistId),
        where("userId", "==", currentUser?.id)
      );
      
      const querySnapshot = await getDocs(q);
      const progress: {[key: string]: boolean} = {};
      
      querySnapshot.forEach((doc) => {
        const progressData = doc.data();
        progress[progressData.itemId] = progressData.isCompleted;
      });
      
      setUserProgress(progress);
      console.log('✅ User progress loaded:', progress);
      
    } catch (error) {
      console.error('❌ Failed to load user progress:', error);
    }
  };

  const setupProgressListener = () => {
    if (!currentUser?.id) return;
    
    try {
      console.log('🔄 Setting up progress listener');
      
      const progressRef = collection(db, "onboardingProgress");
      const q = query(
        progressRef,
        where("userId", "==", currentUser.id)
      );
      
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const progress: {[key: string]: boolean} = {};
        
        querySnapshot.forEach((doc) => {
          const progressData = doc.data();
          progress[progressData.itemId] = progressData.isCompleted;
        });
        
        setUserProgress(progress);
        updateChecklistProgress(progress);
      });
      
      return unsubscribe;
    } catch (error) {
      console.error('❌ Failed to setup progress listener:', error);
    }
  };

  const updateChecklistProgress = (progress: {[key: string]: boolean}) => {
    if (!checklist) return;
    
    const completedItems = Object.values(progress).filter(Boolean).length;
    const totalItems = checklist.items.length;
    const newProgress = Math.round((completedItems / totalItems) * 100);
    
    setChecklist(prev => prev ? {
      ...prev,
      progress: newProgress,
      completedItems,
      lastUpdated: new Date()
    } : null);
  };

  const toggleItemCompletion = async (itemId: string) => {
    try {
      if (!currentUser?.id || !checklist) return;
      
      const isCompleted = !userProgress[itemId];
      console.log('🔄 Toggling item completion:', itemId, 'to:', isCompleted);
      
      // Update progress in Firebase
      const progressRef = collection(db, "onboardingProgress");
      const q = query(
        progressRef,
        where("checklistId", "==", checklist.id),
        where("userId", "==", currentUser.id),
        where("itemId", "==", itemId)
      );
      
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        // Create new progress entry
        await addDoc(progressRef, sanitizeForFirestore({
          checklistId: checklist.id,
          userId: currentUser.id,
          itemId,
          isCompleted,
          completedAt: isCompleted ? serverTimestamp() : null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        }));
      } else {
        // Update existing progress entry
        const progressDoc = querySnapshot.docs[0];
        await updateDoc(progressDoc.ref, {
          isCompleted,
          completedAt: isCompleted ? serverTimestamp() : null,
          updatedAt: serverTimestamp()
        });
      }
      
      // Update local state
      setUserProgress(prev => ({
        ...prev,
        [itemId]: isCompleted
      }));
      
      console.log('✅ Item completion updated:', itemId, isCompleted);
      
      // Show completion message
      if (isCompleted) {
        const item = checklist.items.find(i => i.id === itemId);
        if (item) {
          Alert.alert(
            '🎉 Task Completed!',
            `Great job completing "${item.title}"!`,
            [{ text: 'Continue' }]
          );
        }
      }
      
    } catch (error) {
      console.error('❌ Failed to toggle item completion:', error);
      Alert.alert('Error', 'Failed to update task status. Please try again.');
    }
  };

  const getCategoryItems = () => {
    if (!checklist) return [];
    
    const categoryMap = {
      'essentials': ['ssn', 'phone', 'bank'],
      'housing': ['utilities'],
      'transportation': ['transportation'],
      'finances': ['bank', 'insurance'],
      'social': ['social', 'other']
    };
    
    const categoryKeys = categoryMap[selectedCategory];
    return checklist.items.filter(item => 
      categoryKeys.includes(item.category)
    );
  };

  const getProgressPercentage = () => {
    if (!checklist) return 0;
    return checklist.progress;
  };

  const getCompletedCount = () => {
    if (!checklist) return 0;
    return checklist.completedItems;
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={[styles.loadingText, { color: isDark ? '#E5E7EB' : '#374151' }]}>
            Loading your onboarding checklist...
          </Text>
        </View>
      </View>
    );
  }

  if (!checklist) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={48} color="#EF4444" />
          <Text style={[styles.errorText, { color: isDark ? '#E5E7EB' : '#374151' }]}>
            Failed to load onboarding checklist
          </Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadUserChecklist}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const categories: Array<{
    key: CategoryType;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
  }> = [
    { key: 'essentials', label: 'Essentials', icon: 'checkmark-circle', color: '#EF4444' },
    { key: 'housing', label: 'Housing', icon: 'home', color: '#10B981' },
    { key: 'transportation', label: 'Transportation', icon: 'car', color: '#3B82F6' },
    { key: 'finances', label: 'Finances', icon: 'card', color: '#F59E0B' },
    { key: 'social', label: 'Social', icon: 'people', color: '#8B5CF6' }
  ];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return '#EF4444';
      case 'medium': return '#F59E0B';
      case 'low': return '#10B981';
      default: return '#6B7280';
    }
  };

  const getPriorityIcon = (priority: string): keyof typeof Ionicons.glyphMap => {
    switch (priority) {
      case 'high': return 'alert-circle';
      case 'medium': return 'time';
      case 'low': return 'checkmark-circle';
      default: return 'help-circle';
    }
  };

  const handleViewItem = (item: any) => {
    setSelectedItem(item);
    setShowItemModal(true);
  };

  const filteredItems = getCategoryItems();
  const progress = getProgressPercentage();
  const completedCount = getCompletedCount();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: isDark ? '#111827' : '#FFFFFF' }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={isDark ? '#F9FAFB' : '#111827'}
          />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
          Onboarding Checklist
        </Text>
        <View style={styles.headerRight} />
      </View>

      {/* Progress Bar */}
      <View style={[styles.progressContainer, { backgroundColor: isDark ? '#1F2937' : '#F9FAFB' }]}>
        <View style={styles.progressHeader}>
          <Text style={[styles.progressTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
            Overall Progress
          </Text>
          <Text style={[styles.progressPercentage, { color: '#10B981' }]}>
            {progress}%
          </Text>
        </View>
        <View style={[styles.progressBar, { backgroundColor: isDark ? '#374151' : '#E5E7EB' }]}>
          <View 
            style={[
              styles.progressFill, 
              { 
                width: `${progress}%`,
                backgroundColor: progress >= 80 ? '#10B981' : progress >= 50 ? '#F59E0B' : '#EF4444'
              }
            ]} 
          />
        </View>
        <Text style={[styles.progressSubtitle, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
          {completedCount} of {checklist.items.length} tasks completed
        </Text>
      </View>

      {/* Category Tabs */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={[styles.categoryContainer, { backgroundColor: isDark ? '#1F2937' : '#F9FAFB' }]}
      >
        {categories.map((category) => (
          <TouchableOpacity
            key={category.key}
            style={[
              styles.categoryTab,
              selectedCategory === category.key && { 
                backgroundColor: isDark ? '#374151' : '#E5E7EB',
                borderColor: category.color
              }
            ]}
            onPress={() => setSelectedCategory(category.key as any)}
          >
            <Ionicons 
              name={category.icon as any} 
              size={20} 
              color={selectedCategory === category.key ? category.color : isDark ? '#9CA3AF' : '#6B7280'} 
            />
            <Text style={[
              styles.categoryText,
              { color: selectedCategory === category.key ? category.color : isDark ? '#9CA3AF' : '#6B7280' }
            ]}>
              {category.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Checklist Items */}
      <ScrollView style={styles.content}>
        <View style={styles.itemsContainer}>
          {filteredItems.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.itemCard,
                { 
                  backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
                  borderColor: isDark ? '#374151' : '#E5E7EB',
                  opacity: userProgress[item.id] ? 0.6 : 1
                }
              ]}
              onPress={() => handleViewItem(item)}
            >
              <View style={styles.itemHeader}>
                <View style={styles.itemLeft}>
                  <TouchableOpacity
                    style={[
                      styles.checkbox,
                      userProgress[item.id] && { backgroundColor: '#10B981', borderColor: '#10B981' }
                    ]}
                    onPress={() => toggleItemCompletion(item.id)}
                  >
                    {userProgress[item.id] && (
                      <Ionicons name="checkmark" size={16} color="white" />
                    )}
                  </TouchableOpacity>
                  <View style={styles.itemInfo}>
                    <Text style={[
                      styles.itemTitle,
                      { color: isDark ? '#F9FAFB' : '#111827' },
                      userProgress[item.id] && { textDecorationLine: 'line-through' }
                    ]}>
                      {item.title}
                    </Text>
                    <Text style={[
                      styles.itemDescription,
                      { color: isDark ? '#9CA3AF' : '#6B7280' }
                    ]}>
                      {item.description}
                    </Text>
                  </View>
                </View>
                <View style={styles.itemRight}>
                  <View style={[
                    styles.priorityBadge,
                    { backgroundColor: getPriorityColor(item.priority) + '20' }
                  ]}>
                    <Ionicons 
                      name={getPriorityIcon(item.priority) as any} 
                      size={12} 
                      color={getPriorityColor(item.priority)} 
                    />
                    <Text style={[
                      styles.priorityText,
                      { color: getPriorityColor(item.priority) }
                    ]}>
                      {item.priority}
                    </Text>
                  </View>
                                     {userProgress[item.id] && (
                    <Text style={[styles.completedDate, { color: isDark ? '#6B7280' : '#9CA3AF' }]}>
                       {new Date().toLocaleDateString()}
                    </Text>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Item Detail Modal */}
      <Modal
        visible={showItemModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={[styles.modalContainer, { backgroundColor: isDark ? '#111827' : '#FFFFFF' }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
              Task Details
            </Text>
            <TouchableOpacity onPress={() => setShowItemModal(false)}>
              <Ionicons name="close" size={24} color={isDark ? '#F9FAFB' : '#111827'} />
            </TouchableOpacity>
          </View>
          
          {selectedItem && (
            <View style={styles.modalContent}>
              <View style={styles.modalItemHeader}>
                <View style={[
                  styles.modalCheckbox,
                  userProgress[selectedItem.id] && { backgroundColor: '#10B981', borderColor: '#10B981' }
                ]}>
                  {userProgress[selectedItem.id] && (
                    <Ionicons name="checkmark" size={20} color="white" />
                  )}
                </View>
                <View style={styles.modalItemInfo}>
                  <Text style={[styles.modalItemTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
                    {selectedItem.title}
                  </Text>
                  <View style={[
                    styles.modalPriorityBadge,
                    { backgroundColor: getPriorityColor(selectedItem.priority) + '20' }
                  ]}>
                    <Ionicons 
                      name={getPriorityIcon(selectedItem.priority) as any} 
                      size={14} 
                      color={getPriorityColor(selectedItem.priority)} 
                    />
                    <Text style={[
                      styles.modalPriorityText,
                      { color: getPriorityColor(selectedItem.priority) }
                    ]}>
                      {selectedItem.priority} priority
                    </Text>
                  </View>
                </View>
              </View>
              
              <Text style={[styles.modalItemDescription, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
                {selectedItem.description}
              </Text>
              
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[
                    styles.modalButton,
                    { backgroundColor: userProgress[selectedItem.id] ? '#EF4444' : '#10B981' }
                  ]}
                  onPress={() => {
                    toggleItemCompletion(selectedItem.id);
                    setShowItemModal(false);
                  }}
                >
                  <Ionicons 
                    name={userProgress[selectedItem.id] ? 'close' : 'checkmark'} 
                    size={20} 
                    color="white" 
                  />
                  <Text style={styles.modalButtonText}>
                    {userProgress[selectedItem.id] ? 'Mark Incomplete' : 'Mark Complete'}
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: '#3B82F6' }]}
                  onPress={() => {
                    setShowItemModal(false);
                    Alert.alert('Coming Soon', 'This will open helpful resources and guides!');
                  }}
                >
                  <Ionicons name="help-circle" size={20} color="white" />
                  <Text style={styles.modalButtonText}>Get Help</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerRight: {
    width: 40,
  },
  progressContainer: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  progressPercentage: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressSubtitle: {
    fontSize: 14,
  },
  categoryContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'transparent',
    marginRight: 12,
    gap: 6,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  itemsContainer: {
    padding: 16,
  },
  itemCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  itemLeft: {
    flexDirection: 'row',
    flex: 1,
    marginRight: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  itemDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  itemRight: {
    alignItems: 'flex-end',
  },
  priorityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
    marginBottom: 4,
  },
  priorityText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  completedDate: {
    fontSize: 12,
  },
  modalContainer: {
    flex: 1,
    paddingTop: 50,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  modalItemHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  modalCheckbox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  modalItemInfo: {
    flex: 1,
  },
  modalItemTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  modalPriorityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
    alignSelf: 'flex-start',
  },
  modalPriorityText: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  modalItemDescription: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 24,
  },
  modalActions: {
    gap: 12,
  },
  modalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  modalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F9FAFB',
  },
  errorText: {
    marginTop: 10,
    fontSize: 16,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 20,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#3B82F6',
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
   modalContainer: {
     flex: 1,
     backgroundColor: '#FFFFFF',
   },
   modalHeader: {
     flexDirection: 'row',
     alignItems: 'center',
     justifyContent: 'space-between',
     padding: 20,
     borderBottomWidth: 1,
     borderBottomColor: '#E5E7EB',
   },
   modalTitle: {
     fontSize: 20,
     fontWeight: '600',
   },
   modalContent: {
     flex: 1,
     padding: 20,
   },
   modalItemHeader: {
     flexDirection: 'row',
     alignItems: 'flex-start',
     marginBottom: 20,
   },
   modalCheckbox: {
     width: 24,
     height: 24,
     borderRadius: 12,
     borderWidth: 2,
     borderColor: '#D1D5DB',
     marginRight: 16,
     alignItems: 'center',
     justifyContent: 'center',
   },
   modalItemInfo: {
     flex: 1,
   },
   modalItemTitle: {
     fontSize: 18,
     fontWeight: '600',
     marginBottom: 8,
   },
   modalPriorityBadge: {
     flexDirection: 'row',
     alignItems: 'center',
     paddingHorizontal: 12,
     paddingVertical: 6,
     borderRadius: 16,
     alignSelf: 'flex-start',
   },
   modalPriorityText: {
     fontSize: 12,
     fontWeight: '600',
     marginLeft: 4,
   },
   modalItemDescription: {
     fontSize: 16,
     lineHeight: 24,
     marginBottom: 30,
   },
   modalActions: {
     gap: 12,
   },
   modalButton: {
     flexDirection: 'row',
     alignItems: 'center',
     justifyContent: 'center',
     padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  modalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
}); 