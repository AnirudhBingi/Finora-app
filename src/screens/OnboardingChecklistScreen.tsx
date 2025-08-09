import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useUserStore } from '../state/useUserStore';
import { OnboardingChecklist } from '../types';

export default function OnboardingChecklistScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { currentUser, settings } = useUserStore();
  
  const [selectedCategory, setSelectedCategory] = useState<'essentials' | 'housing' | 'transportation' | 'finances' | 'social'>('essentials');
  const [showItemModal, setShowItemModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  
  const isDark = settings.theme === 'dark';

  // Mock checklist data - in real app this would come from the store
  const [checklist, setChecklist] = useState<OnboardingChecklist>({
    id: 'checklist_1',
    userId: currentUser?.id || '1',
    category: 'essentials',
    items: [
      {
        id: 'item_1',
        title: 'Get Social Security Number (SSN)',
        description: 'Apply for SSN at your local Social Security office. Required for work and banking.',
        isCompleted: false,
        priority: 'high',
        category: 'ssn'
      },
      {
        id: 'item_2',
        title: 'Set up US Phone Number',
        description: 'Get a local phone plan. Consider prepaid options for flexibility.',
        isCompleted: false,
        priority: 'high',
        category: 'phone'
      },
      {
        id: 'item_3',
        title: 'Open US Bank Account',
        description: 'Choose a bank with good student accounts and low fees.',
        isCompleted: false,
        priority: 'high',
        category: 'bank'
      },
      {
        id: 'item_4',
        title: 'Get Health Insurance',
        description: 'Enroll in school health plan or find affordable coverage.',
        isCompleted: false,
        priority: 'medium',
        category: 'insurance'
      },
      {
        id: 'item_5',
        title: 'Set up Utilities',
        description: 'Arrange electricity, water, internet for your housing.',
        isCompleted: false,
        priority: 'medium',
        category: 'utilities'
      },
      {
        id: 'item_6',
        title: 'Get Transportation',
        description: 'Consider public transit, bike, or car options.',
        isCompleted: false,
        priority: 'medium',
        category: 'transportation'
      },
      {
        id: 'item_7',
        title: 'Join Student Groups',
        description: 'Connect with international student organizations.',
        isCompleted: false,
        priority: 'low',
        category: 'social'
      },
      {
        id: 'item_8',
        title: 'Find Local Grocery Stores',
        description: 'Locate stores with international food sections.',
        isCompleted: false,
        priority: 'low',
        category: 'other'
      }
    ],
    progress: 0,
    createdAt: new Date(),
    updatedAt: new Date()
  });

  const categories = [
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

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high': return 'alert-circle';
      case 'medium': return 'time';
      case 'low': return 'checkmark-circle';
      default: return 'help-circle';
    }
  };

  const handleToggleItem = (itemId: string) => {
    setChecklist(prev => ({
      ...prev,
      items: prev.items.map(item => 
        item.id === itemId 
          ? { ...item, isCompleted: !item.isCompleted, completedAt: !item.isCompleted ? new Date() : undefined }
          : item
      )
    }));
  };

  const handleViewItem = (item: any) => {
    setSelectedItem(item);
    setShowItemModal(true);
  };

  const calculateProgress = () => {
    const completedItems = checklist.items.filter(item => item.isCompleted).length;
    return Math.round((completedItems / checklist.items.length) * 100);
  };

  const filteredItems = checklist.items.filter(item => {
    if (selectedCategory === 'essentials') {
      return ['ssn', 'phone', 'bank', 'insurance'].includes(item.category);
    }
    if (selectedCategory === 'housing') {
      return ['utilities'].includes(item.category);
    }
    if (selectedCategory === 'transportation') {
      return ['transportation'].includes(item.category);
    }
    if (selectedCategory === 'finances') {
      return ['bank'].includes(item.category);
    }
    if (selectedCategory === 'social') {
      return ['social'].includes(item.category);
    }
    return true;
  });

  const progress = calculateProgress();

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
          {checklist.items.filter(item => item.isCompleted).length} of {checklist.items.length} tasks completed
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
                  opacity: item.isCompleted ? 0.6 : 1
                }
              ]}
              onPress={() => handleViewItem(item)}
            >
              <View style={styles.itemHeader}>
                <View style={styles.itemLeft}>
                  <TouchableOpacity
                    style={[
                      styles.checkbox,
                      item.isCompleted && { backgroundColor: '#10B981', borderColor: '#10B981' }
                    ]}
                    onPress={() => handleToggleItem(item.id)}
                  >
                    {item.isCompleted && (
                      <Ionicons name="checkmark" size={16} color="white" />
                    )}
                  </TouchableOpacity>
                  <View style={styles.itemInfo}>
                    <Text style={[
                      styles.itemTitle,
                      { color: isDark ? '#F9FAFB' : '#111827' },
                      item.isCompleted && { textDecorationLine: 'line-through' }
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
                  {item.isCompleted && item.completedAt && (
                    <Text style={[styles.completedDate, { color: isDark ? '#6B7280' : '#9CA3AF' }]}>
                      {item.completedAt.toLocaleDateString()}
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
                  selectedItem.isCompleted && { backgroundColor: '#10B981', borderColor: '#10B981' }
                ]}>
                  {selectedItem.isCompleted && (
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
                    { backgroundColor: selectedItem.isCompleted ? '#EF4444' : '#10B981' }
                  ]}
                  onPress={() => {
                    handleToggleItem(selectedItem.id);
                    setShowItemModal(false);
                  }}
                >
                  <Ionicons 
                    name={selectedItem.isCompleted ? 'close' : 'checkmark'} 
                    size={20} 
                    color="white" 
                  />
                  <Text style={styles.modalButtonText}>
                    {selectedItem.isCompleted ? 'Mark Incomplete' : 'Mark Complete'}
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
}); 