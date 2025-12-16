/**
 * @fileoverview Onboarding Checklist Screen - Standard Header Design
 * 
 * Production-ready Onboarding Checklist with standard header and compact design.
 * 
 * Features:
 * - Standard header with back button, title, and settings icon
 * - Compact progress display below header
 * - Auto-show after signup for new users
 * - Personalized tasks based on user location and role
 * - Deep links to app features
 * - Milestone celebrations (25%, 50%, 75%, 100%)
 * - Smart task ordering by urgency and dependencies
 * - Actionable resources with links
 * - Timeline view option
 * - Real-time Firebase sync
 * - Consistent design with app theme
 * 
 * @module OnboardingChecklistScreen
 * @version 2.1.0
 */

import React, { useState, useEffect, useRef, useContext, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  Dimensions,
  TextInput,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp, FadeInDown, Layout, FadeInLeft } from 'react-native-reanimated';
import { NavigationContext } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
// ✅ FIXED: Use direct type import to avoid barrel export
import type { RootStackParamList } from '../types/navigation';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useAuthStore } from '../state/useAuthStore';
import { useTheme } from '../context/ThemeContext';
import TopBar from '../components/TopBar';
import { SuccessAnimation } from '../components/SuccessAnimation';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  getDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { getFirestore } from '../lib/firebase';
import { useFirebaseDocumentListener } from '../utils/useFirebaseListener';
import { markChecklistTaskComplete } from '../utils/onboardingState';

const db = getFirestore();
const { width, height } = Dimensions.get('window');

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface Task {
  id: string;
  title: string;
  description: string;
  category: 'essentials' | 'housing' | 'finance' | 'social' | 'setup';
  priority: 'critical' | 'high' | 'medium' | 'low';
  estimatedTime: string;
  resources: Array<{
    title: string;
    url?: string;
    type: 'link' | 'phone' | 'app_feature';
    appScreen?: keyof RootStackParamList;
  }>;
  dependencies?: string[]; // Task IDs that must be completed first
  isCompleted: boolean;
  completedAt?: Date;
  daysFromStart: number; // When in the timeline this should be done
}

export default function OnboardingChecklistScreenV2() {
  const navigation = useContext(NavigationContext) as NavigationProp | undefined;
  const { colors } = useTheme();
  const { currentUser } = useProfileStore();
  const { currentUser: authUser } = useAuthStore();
  const insets = useSafeAreaInsets();

  const safeNavigate = useCallback(
    (screen: keyof RootStackParamList) => {
      if (navigation && typeof (navigation as any).navigate === 'function') {
        (navigation as any).navigate(screen as never);
        return true;
      }

      console.warn('[OnboardingChecklist] Cannot navigate because navigation context is missing.');
      return false;
    },
    [navigation]
  );

  // State
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedView, setSelectedView] = useState<'list' | 'timeline'>('list');
  const [selectedCategory, setSelectedCategory] = useState<'all' | Task['category']>('all');
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationMessage, setCelebrationMessage] = useState('');
  const [celebrationSubtitle, setCelebrationSubtitle] = useState('');
  const [progress, setProgress] = useState(0);
  const [celebratedMilestones, setCelebratedMilestones] = useState<Set<number>>(new Set());
  const isLocalUpdateRef = useRef(false); // Use ref to avoid stale closure in listener
  const lastProgressRef = useRef(0); // Stable previous progress for milestone checks

  // Load tasks on mount
  useEffect(() => {
    if (currentUser?.id || authUser?.id) {
      loadUserTasks();
      // ✅ PHASE 2: Task listener now handled by useFirebaseDocumentListener hook
    }
  }, [currentUser?.id, authUser?.id]);

  // Initialize personalized tasks
  const loadUserTasks = async () => {
    try {
      const userId = currentUser?.id || authUser?.id;
      if (!userId) return;

      const tasksRef = doc(db, 'onboardingTasks', userId);
      const tasksDoc = await getDoc(tasksRef);

      if (tasksDoc.exists()) {
        const data = tasksDoc.data();
        const tasksData = data.tasks || [];
        setTasks(tasksData);
        updateProgress(tasksData, true); // Mark as initial load
      } else {
        // Create personalized tasks for new user
        const personalizedTasks = await createPersonalizedTasks(userId);
        setTasks(personalizedTasks);
        updateProgress(personalizedTasks, true); // Mark as initial load
        
        // Save to Firebase
        await setDoc(tasksRef, {
          userId,
          tasks: personalizedTasks,
          createdAt: serverTimestamp(),
          lastUpdated: serverTimestamp(),
        });
      }
    } catch (error) {
      console.error('❌ Failed to load tasks:', error);
      // Use default tasks as fallback
      const defaultTasks = getDefaultTasks();
      setTasks(defaultTasks);
      updateProgress(defaultTasks, true); // Mark as initial load
    }
  };

  // ✅ PHASE 2: Migrated to useFirebaseDocumentListener with ListenerManager
  // Track state for preventing reload loops
  const isFirstSnapshotRef = useRef(true);
  const lastTasksHashRef = useRef('');

  useFirebaseDocumentListener(
    () => {
      const userId = currentUser?.id || authUser?.id;
      if (!userId) {
        // Return a dummy doc ref if no user (will be disabled by enabled flag)
        return doc(db, 'onboardingTasks', 'dummy');
      }
      return doc(db, 'onboardingTasks', userId);
    },
    (snapshot) => {
      // Skip if this update came from our own local change (prevent reload loop)
      if (isLocalUpdateRef.current) {
        return; // Skip this snapshot - it's from our own update
      }
      
      if (snapshot.exists()) {
        const data = snapshot.data();
        const tasksData: Task[] = data.tasks || [];
        
        // Create a hash to detect actual changes (prevent unnecessary updates)
        const tasksHash = JSON.stringify(
          tasksData.map((t: Task) => ({ id: t.id, isCompleted: t.isCompleted })),
        );
        
        // Only update if tasks actually changed (prevents duplicate updates)
        if (tasksHash !== lastTasksHashRef.current) {
          lastTasksHashRef.current = tasksHash;
          setTasks(tasksData);
          // First snapshot is treated as initial load, subsequent ones are real-time updates
          updateProgress(tasksData, isFirstSnapshotRef.current);
          isFirstSnapshotRef.current = false;
        }
      }
    },
    {
      key: `onboarding-tasks-${currentUser?.id || authUser?.id || 'unknown'}`,
      debounce: true,
      debounceDelay: 300,
      priority: 'important',
      enabled: !!(currentUser?.id || authUser?.id),
      onError: (error) => {
        console.error('❌ Task listener error:', error);
      }
    }
  );

  // Create personalized tasks based on user data
  const createPersonalizedTasks = async (userId: string): Promise<Task[]> => {
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      const userData = userDoc.data();
      
      const location = userData?.location || 'US';
      const useCase = userData?.useCase || 'personal';
      
      const baseTasks = getDefaultTasks();
      
      // Personalize based on location
      if (location.toLowerCase().includes('india') || location.toLowerCase().includes('international')) {
        baseTasks.push({
          id: 'intl-banking',
          title: 'Set Up International Money Transfer',
          description: 'Connect services like Wise or Remitly for sending money home',
          category: 'finance',
          priority: 'high',
          estimatedTime: '30 minutes',
          resources: [
            { title: 'Wise', url: 'https://wise.com', type: 'link' },
            { title: 'Remitly', url: 'https://remitly.com', type: 'link' },
          ],
          dependencies: ['bank-account'],
          isCompleted: false,
          daysFromStart: 14,
        });
      }

      // Personalize based on use case
      if (useCase === 'roommate' || useCase === 'group') {
        baseTasks.push({
          id: 'group-setup',
          title: 'Create Your Roommate Group',
          description: 'Set up a group to easily split rent and utilities',
          category: 'setup',
          priority: 'high',
          estimatedTime: '10 minutes',
          resources: [
            { title: 'Create Group', type: 'app_feature', appScreen: 'CreateGroup' },
          ],
          isCompleted: false,
          daysFromStart: 3,
        });
      }

      return baseTasks;
    } catch (error) {
      console.error('❌ Failed to create personalized tasks:', error);
      return getDefaultTasks();
    }
  };

  // Default tasks (comprehensive and production-ready)
  const getDefaultTasks = (): Task[] => [
    {
      id: 'complete-profile',
      title: 'Complete Your Profile',
      description: 'Add your profile picture, phone number, and preferred currency',
      category: 'setup',
      priority: 'critical',
      estimatedTime: '5 minutes',
      resources: [
        { title: 'Edit My Space', type: 'app_feature', appScreen: 'MySpace' },
      ],
      isCompleted: false,
      daysFromStart: 1,
    },
    {
      id: 'add-first-friend',
      title: 'Add Your First Friend',
      description: 'Connect with roommates or friends to start splitting expenses',
      category: 'social',
      priority: 'high',
      estimatedTime: '5 minutes',
      resources: [
        { title: 'Add Friend', type: 'app_feature', appScreen: 'AddFriend' },
      ],
      dependencies: ['complete-profile'],
      isCompleted: false,
      daysFromStart: 1,
    },
    {
      id: 'phone-number',
      title: 'Get a US Phone Number',
      description: 'Essential for work, banking, and daily life',
      category: 'essentials',
      priority: 'critical',
      estimatedTime: '1-2 days',
      resources: [
        { title: 'T-Mobile', url: 'https://www.t-mobile.com', type: 'link' },
        { title: 'AT&T', url: 'https://www.att.com', type: 'link' },
        { title: 'Mint Mobile (Cheap)', url: 'https://www.mintmobile.com', type: 'link' },
      ],
      isCompleted: false,
      daysFromStart: 3,
    },
    {
      id: 'bank-account',
      title: 'Open a Bank Account',
      description: 'Choose a bank with good student benefits and low fees',
      category: 'finance',
      priority: 'critical',
      estimatedTime: '1-2 hours',
      resources: [
        { title: 'Chase Student Account', url: 'https://www.chase.com/personal/checking/student-checking', type: 'link' },
        { title: 'Bank of America', url: 'https://www.bankofamerica.com/student-banking/', type: 'link' },
        { title: 'Set Up Budget', type: 'app_feature', appScreen: 'PersonalFinance' },
      ],
      dependencies: ['phone-number'],
      isCompleted: false,
      daysFromStart: 7,
    },
    {
      id: 'ssn-application',
      title: 'Apply for Social Security Number',
      description: 'Required for work authorization and many services',
      category: 'essentials',
      priority: 'critical',
      estimatedTime: '2-4 weeks',
      resources: [
        { title: 'SSA Office Locator', url: 'https://secure.ssa.gov/ICON/main.jsp', type: 'link' },
        { title: 'Required Documents Guide', url: 'https://www.ssa.gov/pubs/EN-05-10096.pdf', type: 'link' },
      ],
      dependencies: ['phone-number'],
      isCompleted: false,
      daysFromStart: 14,
    },
    {
      id: 'housing-setup',
      title: 'Set Up Housing Utilities',
      description: 'Arrange electricity, water, gas, and internet',
      category: 'housing',
      priority: 'high',
      estimatedTime: '1-3 days',
      resources: [
        { title: 'Track Utilities', type: 'app_feature', appScreen: 'PersonalFinance' },
      ],
      dependencies: ['bank-account'],
      isCompleted: false,
      daysFromStart: 10,
    },
    {
      id: 'health-insurance',
      title: 'Enroll in Health Insurance',
      description: 'Get coverage through your school or a private plan',
      category: 'essentials',
      priority: 'high',
      estimatedTime: '1-2 weeks',
      resources: [
        { title: 'Healthcare.gov', url: 'https://www.healthcare.gov', type: 'link' },
      ],
      isCompleted: false,
      daysFromStart: 14,
    },
    {
      id: 'create-first-budget',
      title: 'Create Your First Budget',
      description: 'Track your income and expenses to stay financially healthy',
      category: 'finance',
      priority: 'high',
      estimatedTime: '15 minutes',
      resources: [
        { title: 'Create Budget', type: 'app_feature', appScreen: 'PersonalFinance' },
        { title: 'Budget Guide', type: 'app_feature', appScreen: 'UserGuide' },
      ],
      dependencies: ['bank-account'],
      isCompleted: false,
      daysFromStart: 7,
    },
    {
      id: 'transportation',
      title: 'Arrange Transportation',
      description: 'Get familiar with public transit, bikes, or car options',
      category: 'setup',
      priority: 'medium',
      estimatedTime: '1 week',
      resources: [
        { title: 'Google Maps', url: 'https://maps.google.com', type: 'link' },
        { title: 'Track Rides', type: 'app_feature', appScreen: 'RideLogger' },
      ],
      isCompleted: false,
      daysFromStart: 5,
    },
    {
      id: 'join-community',
      title: 'Join the Community',
      description: 'Connect with other students and find roommates',
      category: 'social',
      priority: 'medium',
      estimatedTime: '10 minutes',
      resources: [
        { title: 'Explore Community', type: 'app_feature', appScreen: 'Community' },
      ],
      dependencies: ['add-first-friend'],
      isCompleted: false,
      daysFromStart: 3,
    },
    {
      id: 'groceries-shopping',
      title: 'Find Local Grocery Stores',
      description: 'Locate affordable groceries and international food stores',
      category: 'setup',
      priority: 'low',
      estimatedTime: '1 day',
      resources: [
        { title: 'Google Maps', url: 'https://maps.google.com', type: 'link' },
        { title: 'Track Grocery Expenses', type: 'app_feature', appScreen: 'PersonalFinance' },
      ],
      isCompleted: false,
      daysFromStart: 5,
    },
    {
      id: 'emergency-contacts',
      title: 'Save Emergency Contacts',
      description: 'Add important contacts: police (911), university security, embassy',
      category: 'essentials',
      priority: 'critical',
      estimatedTime: '10 minutes',
      resources: [
        { title: 'Emergency Services: 911', type: 'phone' },
      ],
      isCompleted: false,
      daysFromStart: 1,
    },
  ];

  // Update progress and check for milestones
  const updateProgress = (taskList: Task[], isInitialLoad: boolean = false) => {
    const completed = taskList.filter(t => t.isCompleted).length;
    const total = taskList.length;
    const newProgress = Math.round((completed / total) * 100);

    const oldProgress = lastProgressRef.current;
    setProgress(newProgress);
    
    // On initial load, mark all milestones up to current progress as already celebrated
    // This prevents showing celebrations for milestones already achieved
    if (isInitialLoad) {
      const milestones = [25, 50, 75, 100];
      const achievedMilestones = milestones.filter(m => newProgress >= m);
      setCelebratedMilestones(new Set(achievedMilestones));
      lastProgressRef.current = newProgress;
      console.log(`📊 Initial load: ${newProgress}% progress, marking milestones ${achievedMilestones.join(', ')}% as already celebrated`);
      return; // Don't celebrate on initial load
    }

    // Check for milestone celebrations (only when progress actually increases)
    // Only celebrate the HIGHEST milestone we just crossed
    if (newProgress > oldProgress) {
      const milestones = [100, 75, 50, 25]; // Check from highest to lowest
      
      // Find the highest milestone we just crossed (only celebrate one at a time)
      for (const milestone of milestones) {
        // Only celebrate if:
        // 1. We just crossed the milestone threshold (new >= milestone AND old < milestone)
        // 2. We haven't celebrated this milestone yet
        const justCrossed = newProgress >= milestone && oldProgress < milestone;
        const notCelebrated = !celebratedMilestones.has(milestone);
        
        if (justCrossed && notCelebrated) {
          console.log(`🎉 Milestone crossed: ${oldProgress}% → ${newProgress}% (crossed ${milestone}%)`);
          celebrateMilestone(milestone);
          setCelebratedMilestones(prev => new Set([...prev, milestone]));
          lastProgressRef.current = newProgress;
          break; // Only celebrate one milestone at a time (the highest one crossed)
        }
      }
      
      // Update ref even if no milestone was crossed
      lastProgressRef.current = newProgress;
    } else if (newProgress !== oldProgress) {
      // Progress changed but didn't increase (e.g., task unchecked) - just update ref
      lastProgressRef.current = newProgress;
    }
  };

  // Celebrate milestones with animated celebration
  const celebrateMilestone = (milestone: number) => {
    const messages = {
      25: {
        title: "🎉 Great Start!",
        subtitle: "You've completed 25% of your onboarding!",
      },
      50: {
        title: "🔥 Halfway There!",
        subtitle: "You're making excellent progress!",
      },
      75: {
        title: "⭐ Almost Done!",
        subtitle: "Just a few more tasks to go!",
      },
      100: {
        title: "🏆 Congratulations!",
        subtitle: "You've completed your onboarding checklist!",
      },
    };

    const milestoneData = messages[milestone as keyof typeof messages];
    setCelebrationMessage(milestoneData.title);
    setCelebrationSubtitle(milestoneData.subtitle);
    setShowCelebration(true);
  };

  // Toggle task completion
  const toggleTask = async (taskId: string) => {
    try {
      const userId = currentUser?.id || authUser?.id;
      if (!userId) return;

      const updatedTasks = tasks.map(task => {
        if (task.id === taskId) {
          const newCompleted = !task.isCompleted;
          // Create task without undefined values - use null for uncompleted tasks
          const updatedTask: Task = {
            id: task.id,
            title: task.title,
            description: task.description,
            category: task.category,
            priority: task.priority,
            estimatedTime: task.estimatedTime,
            resources: task.resources,
            dependencies: task.dependencies,
            isCompleted: newCompleted,
            completedAt: newCompleted ? new Date() : undefined, // Only set if completed
            daysFromStart: task.daysFromStart,
          };
          return updatedTask;
        }
        return task;
      });

      // Optimistically update UI immediately for better UX
      setTasks(updatedTasks);
      // Pass false to indicate this is NOT an initial load - it's a user action
      updateProgress(updatedTasks, false);

      // Set flag to prevent listener from triggering on our own update (prevents reload loop)
      isLocalUpdateRef.current = true;

      // Save to Firebase - remove undefined values from tasks array
      const tasksRef = doc(db, 'onboardingTasks', userId);
      const sanitizedTasks = updatedTasks.map(task => {
        // Create a clean task object without undefined values
        const cleanTask: any = {
          id: task.id,
          title: task.title,
          description: task.description,
          category: task.category,
          priority: task.priority,
          estimatedTime: task.estimatedTime,
          resources: task.resources,
          isCompleted: task.isCompleted,
          daysFromStart: task.daysFromStart,
        };
        // Only include optional fields if they have values
        if (task.dependencies) {
          cleanTask.dependencies = task.dependencies;
        }
        if (task.completedAt) {
          cleanTask.completedAt = task.completedAt;
        }
        return cleanTask;
      });
      
      await updateDoc(tasksRef, {
        tasks: sanitizedTasks,
        lastUpdated: serverTimestamp(),
      });
      
      // Reset flag after update completes to allow future external updates
      // Use a delay to ensure our update is fully processed before allowing listener updates
      setTimeout(() => {
        isLocalUpdateRef.current = false;
      }, 300);

      // Sync with onboarding state service
      const completedTask = updatedTasks.find(t => t.id === taskId);
      if (completedTask?.isCompleted) {
        try {
          await markChecklistTaskComplete(userId, taskId);
        } catch (error) {
          console.warn('⚠️ Failed to sync checklist task:', error);
        }
      }
      
      // No individual task toast - only celebrate milestones
    } catch (error) {
      console.error('❌ Failed to toggle task:', error);
    }
  };

  // Handle resource action
  const handleResourcePress = async (resource: Task['resources'][0]) => {
    try {
      if (resource.type === 'link' && resource.url) {
        const canOpen = await Linking.canOpenURL(resource.url);
        if (canOpen) {
          await Linking.openURL(resource.url);
        } else {
          Alert.alert('Error', 'Cannot open this link. Please try again.');
        }
      } else if (resource.type === 'app_feature' && resource.appScreen) {
        const didNavigate = safeNavigate(resource.appScreen);
        if (!didNavigate) {
          Alert.alert('Navigation unavailable', 'Please open this screen from within the app to access this feature.');
        }
      } else if (resource.type === 'phone') {
        Alert.alert('Emergency Contacts', resource.title);
      }
    } catch (error) {
      console.error('❌ Resource action error:', error);
      Alert.alert('Error', 'Failed to open resource. Please try again.');
    }
  };

  // Filter tasks
  const filteredTasks = selectedCategory === 'all' 
    ? tasks 
    : tasks.filter(t => t.category === selectedCategory);

  // Sort tasks by priority and dependencies
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    const aPriority = priorityOrder[a.priority];
    const bPriority = priorityOrder[b.priority];
    
    if (aPriority !== bPriority) return aPriority - bPriority;
    return a.daysFromStart - b.daysFromStart;
  });

  const completedCount = tasks.filter(t => t.isCompleted).length;
  const totalCount = tasks.length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* TopBar */}
      <TopBar
        variant="screen"
        title="Getting Started"
        subtitle={`${completedCount}/${totalCount} tasks completed • ${progress}% complete`}
      />

      {/* Compact View Toggle and Category Filter */}
      <View style={{
        backgroundColor: colors.surface,
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      }}>
        {/* View Toggle */}
        <View style={{
          flexDirection: 'row',
          backgroundColor: colors.surfaceVariant,
          borderRadius: 10,
          padding: 3,
          marginBottom: 8,
        }}>
          <Pressable
            onPress={() => setSelectedView('list')}
            style={{
              flex: 1,
              paddingVertical: 8,
              borderRadius: 7,
              backgroundColor: selectedView === 'list' ? colors.primary : 'transparent',
              alignItems: 'center',
            }}
          >
            <Text style={{
              fontSize: 13,
              fontWeight: '600',
              color: selectedView === 'list' ? 'white' : colors.textSecondary,
            }}>
              List View
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSelectedView('timeline')}
            style={{
              flex: 1,
              paddingVertical: 8,
              borderRadius: 7,
              backgroundColor: selectedView === 'timeline' ? colors.primary : 'transparent',
              alignItems: 'center',
            }}
          >
            <Text style={{
              fontSize: 13,
              fontWeight: '600',
              color: selectedView === 'timeline' ? 'white' : colors.textSecondary,
            }}>
              Timeline
            </Text>
          </Pressable>
        </View>

        {/* Category Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 6 }}
        >
          {[
            { key: 'all' as const, label: 'All', icon: 'apps', color: '#6B7280' },
            { key: 'essentials' as const, label: 'Essentials', icon: 'star', color: '#EF4444' },
            { key: 'finance' as const, label: 'Finance', icon: 'card', color: '#F59E0B' },
            { key: 'housing' as const, label: 'Housing', icon: 'home', color: '#10B981' },
            { key: 'social' as const, label: 'Social', icon: 'people', color: '#8B5CF6' },
            { key: 'setup' as const, label: 'Setup', icon: 'settings', color: '#3B82F6' },
          ].map(cat => (
            <Pressable
              key={cat.key}
              onPress={() => setSelectedCategory(cat.key)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
                backgroundColor: selectedCategory === cat.key ? cat.color + '20' : colors.surfaceVariant,
                borderWidth: selectedCategory === cat.key ? 1.5 : 1,
                borderColor: selectedCategory === cat.key ? cat.color : colors.border,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Ionicons
                name={cat.icon as any}
                size={14}
                color={selectedCategory === cat.key ? cat.color : colors.textSecondary}
              />
              <Text style={{
                fontSize: 12,
                fontWeight: '600',
                color: selectedCategory === cat.key ? cat.color : colors.textSecondary,
              }}>
                {cat.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Tasks List/Timeline */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: Math.max((insets?.bottom || 0) + 160, 200) }}
      >
        {selectedView === 'list' ? (
          <ListView tasks={sortedTasks} onToggle={toggleTask} onResourcePress={handleResourcePress} />
        ) : (
          <TimelineView tasks={sortedTasks} onToggle={toggleTask} onResourcePress={handleResourcePress} />
        )}
      </ScrollView>

      {/* Animated Celebration Modal - Only shows when crossing NEW milestones (25%, 50%, 75%, 100%) */}
      {showCelebration && (
        <SuccessAnimation
          message={celebrationMessage}
          subtitle={celebrationSubtitle}
          icon="trophy"
          iconColor="#10B981"
          showConfetti={true}
          duration={3500}
          onComplete={() => {
            setShowCelebration(false);
            setCelebrationMessage('');
            setCelebrationSubtitle('');
          }}
        />
      )}

    </View>
  );

  // List View Component
  function ListView({ tasks, onToggle, onResourcePress }: {
    tasks: Task[];
    onToggle: (id: string) => void;
    onResourcePress: (resource: any) => void;
  }) {
    return (
      <View style={{ gap: 12 }}>
        {tasks.map((task, index) => {
          const isLocked = task.dependencies && !task.dependencies.every(depId =>
            tasks.find(t => t.id === depId)?.isCompleted
          );

          return (
            <Animated.View key={task.id} entering={FadeInUp.delay(index * 50)}>
              <View style={{
                backgroundColor: colors.surface,
                borderRadius: 16,
                padding: 20,
                borderWidth: task.isCompleted ? 2 : 1,
                borderColor: task.isCompleted ? '#10B981' : colors.border,
                opacity: isLocked ? 0.5 : 1,
              }}>
                {/* Task Header */}
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 }}>
                  <Pressable
                    onPress={() => !isLocked && onToggle(task.id)}
                    disabled={isLocked}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      borderWidth: 2,
                      borderColor: task.isCompleted ? '#10B981' : colors.border,
                      backgroundColor: task.isCompleted ? '#10B981' : 'transparent',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                      marginTop: 2,
                    }}
                  >
                    {task.isCompleted && (
                      <Ionicons name="checkmark" size={18} color="white" />
                    )}
                    {isLocked && !task.isCompleted && (
                      <Ionicons name="lock-closed" size={14} color={colors.textTertiary} />
                    )}
                  </Pressable>

                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                      <View style={{
                        backgroundColor: 
                          task.priority === 'critical' ? '#EF4444' :
                          task.priority === 'high' ? '#F59E0B' :
                          task.priority === 'medium' ? '#3B82F6' : '#10B981',
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 8,
                        marginRight: 8,
                      }}>
                        <Text style={{
                          fontSize: 10,
                          fontWeight: '700',
                          color: 'white',
                          textTransform: 'uppercase',
                        }}>
                          {task.priority}
                        </Text>
                      </View>
                      
                      <View style={{
                        backgroundColor: colors.surfaceVariant,
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 8,
                      }}>
                        <Text style={{
                          fontSize: 10,
                          fontWeight: '600',
                          color: colors.textSecondary,
                        }}>
                          {task.estimatedTime}
                        </Text>
                      </View>
                    </View>

                    <Text style={{
                      fontSize: 17,
                      fontWeight: '600',
                      color: task.isCompleted ? '#10B981' : colors.textPrimary,
                      marginBottom: 6,
                      textDecorationLine: task.isCompleted ? 'line-through' : 'none',
                    }}>
                      {task.title}
                    </Text>

                    <Text style={{
                      fontSize: 14,
                      color: colors.textSecondary,
                      lineHeight: 20,
                      marginBottom: 12,
                    }}>
                      {task.description}
                    </Text>

                    {/* Resources */}
                    {task.resources.length > 0 && (
                      <View style={{ gap: 8 }}>
                        <Text style={{
                          fontSize: 13,
                          fontWeight: '600',
                          color: colors.textSecondary,
                        }}>
                          Resources:
                        </Text>
                        {task.resources.map((resource, idx) => (
                          <Pressable
                            key={idx}
                            onPress={() => handleResourcePress(resource)}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              backgroundColor: colors.surfaceVariant,
                              paddingHorizontal: 12,
                              paddingVertical: 8,
                              borderRadius: 8,
                            }}
                          >
                            <Ionicons
                              name={
                                resource.type === 'link' ? 'open-outline' :
                                resource.type === 'phone' ? 'call' : 'arrow-forward'
                              }
                              size={16}
                              color={colors.primary}
                            />
                            <Text style={{
                              fontSize: 13,
                              fontWeight: '500',
                              color: colors.primary,
                              marginLeft: 8,
                              flex: 1,
                            }}>
                              {resource.title}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    )}
                  </View>
                </View>
              </View>
            </Animated.View>
          );
        })}

        {filteredTasks.length === 0 && (
          <View style={{
            alignItems: 'center',
            padding: 40,
          }}>
            <Ionicons name="checkmark-done-circle" size={64} color="#10B981" />
            <Text style={{
              fontSize: 20,
              fontWeight: '600',
              color: colors.textPrimary,
              marginTop: 16,
              marginBottom: 8,
            }}>
              All Done!
            </Text>
            <Text style={{
              fontSize: 16,
              color: colors.textSecondary,
              textAlign: 'center',
            }}>
              You've completed all tasks in this category
            </Text>
          </View>
        )}
      </View>
    );
  }

  // Timeline View Component
  function TimelineView({ tasks, onToggle, onResourcePress }: {
    tasks: Task[];
    onToggle: (id: string) => void;
    onResourcePress: (resource: any) => void;
  }) {
    const timelineGroups = {
      'Week 1': tasks.filter(t => t.daysFromStart <= 7),
      'Week 2': tasks.filter(t => t.daysFromStart > 7 && t.daysFromStart <= 14),
      'Month 1': tasks.filter(t => t.daysFromStart > 14 && t.daysFromStart <= 30),
      'Ongoing': tasks.filter(t => t.daysFromStart > 30),
    };

    return (
      <View>
        {Object.entries(timelineGroups).map(([period, periodTasks], groupIndex) => {
          if (periodTasks.length === 0) return null;

          return (
            <Animated.View key={period} entering={FadeInUp.delay(groupIndex * 100)} style={{ marginBottom: 32 }}>
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 16,
              }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: colors.primary + '20',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}>
                  <Ionicons name="calendar" size={20} color={colors.primary} />
                </View>
                <Text style={{
                  fontSize: 20,
                  fontWeight: '700',
                  color: colors.textPrimary,
                }}>
                  {period}
                </Text>
              </View>

              <View style={{ gap: 12, paddingLeft: 26 }}>
                {periodTasks.map((task, index) => {
                  const isLocked = task.dependencies && !task.dependencies.every(depId =>
                    tasks.find(t => t.id === depId)?.isCompleted
                  );

                  return (
                    <View key={task.id} style={{ flexDirection: 'row' }}>
                      {/* Timeline Line */}
                      <View style={{
                        width: 3,
                        backgroundColor: task.isCompleted ? '#10B981' : colors.border,
                        marginRight: 16,
                        marginLeft: 8,
                      }} />

                      {/* Task Card */}
                      <Animated.View
                        entering={FadeInLeft.delay(index * 50)}
                        style={{
                          flex: 1,
                          backgroundColor: colors.surface,
                          borderRadius: 12,
                          padding: 16,
                          borderWidth: task.isCompleted ? 2 : 1,
                          borderColor: task.isCompleted ? '#10B981' : colors.border,
                          marginBottom: 16,
                          opacity: isLocked ? 0.5 : 1,
                        }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                          <Pressable
                            onPress={() => !isLocked && onToggle(task.id)}
                            disabled={isLocked}
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: 12,
                              borderWidth: 2,
                              borderColor: task.isCompleted ? '#10B981' : colors.border,
                              backgroundColor: task.isCompleted ? '#10B981' : 'transparent',
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginRight: 12,
                            }}
                          >
                            {task.isCompleted && (
                              <Ionicons name="checkmark" size={14} color="white" />
                            )}
                            {isLocked && (
                              <Ionicons name="lock-closed" size={12} color={colors.textTertiary} />
                            )}
                          </Pressable>

                          <Text style={{
                            fontSize: 16,
                            fontWeight: '600',
                            color: task.isCompleted ? '#10B981' : colors.textPrimary,
                            flex: 1,
                          }}>
                            {task.title}
                          </Text>

                          <View style={{
                            width: 8,
                            height: 8,
                            borderRadius: 4,
                            backgroundColor:
                              task.priority === 'critical' ? '#EF4444' :
                              task.priority === 'high' ? '#F59E0B' : '#10B981',
                          }} />
                        </View>

                        <Text style={{
                          fontSize: 14,
                          color: colors.textSecondary,
                          marginBottom: 8,
                        }}>
                          {task.description}
                        </Text>

                        {/* Quick Actions */}
                        {task.resources.slice(0, 2).map((resource, idx) => (
                          <Pressable
                            key={idx}
                            onPress={() => onResourcePress(resource)}
                            style={{
                              backgroundColor: colors.primary + '10',
                              paddingHorizontal: 12,
                              paddingVertical: 8,
                              borderRadius: 8,
                              flexDirection: 'row',
                              alignItems: 'center',
                              marginTop: 4,
                            }}
                          >
                            <Ionicons
                              name={resource.type === 'app_feature' ? 'arrow-forward-circle' : 'open-outline'}
                              size={16}
                              color={colors.primary}
                            />
                            <Text style={{
                              fontSize: 13,
                              fontWeight: '600',
                              color: colors.primary,
                              marginLeft: 8,
                            }}>
                              {resource.title}
                            </Text>
                          </Pressable>
                        ))}
                      </Animated.View>
                    </View>
                  );
                })}
              </View>
            </Animated.View>
          );
        })}
      </View>
    );
  }
}