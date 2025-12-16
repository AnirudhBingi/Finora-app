import { useCallback, useState } from 'react';
import { Expense } from '../types';

export type RideWizardStep = 1 | 2 | 3;

export type RideType = 'give_ride' | 'community_post' | 'split_ride';

export interface RideWizardState {
  currentStep: RideWizardStep;
  completedSteps: Set<RideWizardStep>;

  // Step 1 - Ride Type & Details
  rideType: RideType;
  description: string;
  fromLocation?: string;
  toLocation?: string;
  rideDate?: Date;
  rideTime?: string; // HH:mm format
  costType: 'fixed' | 'per_mile';
  fixedCost: string;
  distance: string;
  perMileRate: string;

  // Step 2 - Passengers & Selection
  // For 'give_ride': selected friends
  selectedFriends: string[];
  // For 'split_ride': selected group or selected members
  selectedGroupId?: string;
  selectedGroupMembers: string[];
  // For 'community_post': post settings
  postToCommunity: boolean;
  communityPostTitle?: string;
  communityPostDescription?: string;
  // Favorite riders (for quick selection)
  favoriteRiders: string[];

  // Step 3 - Review (computed values)
  totalCost: number;
  costPerPerson: number;
  
  // Template features
  saveAsTemplate: boolean;
  templateName: string;
  
  // Reminder features
  enableReminder: boolean;
  reminderDate: Date;
  reminderHoursBefore: number; // Hours before ride to remind (default: 1)
  
  // Recurring features
  isRecurring: boolean;
  recurringPattern: 'daily' | 'weekly' | 'monthly' | null;
  recurringEndDate?: Date; // Optional end date for recurring rides
}

export interface RideWizardActions {
  nextStep: () => boolean;
  previousStep: () => void;
  goToStep: (step: RideWizardStep) => void;
  updateField: <K extends keyof RideWizardState>(key: K, value: RideWizardState[K]) => void;
  updateMany: (patch: Partial<RideWizardState>) => void;
  validateStep: (step: RideWizardStep) => { valid: boolean; errors: string[] };
  reset: () => void;
  loadFromExpense: (expense: Expense) => void;
}

export function useRideWizard(initial?: Partial<RideWizardState>): [RideWizardState, RideWizardActions] {
  const [state, setState] = useState<RideWizardState>({
    currentStep: 1,
    completedSteps: new Set(),
    rideType: 'give_ride',
    description: '',
    fromLocation: undefined,
    toLocation: undefined,
    rideDate: undefined,
    rideTime: undefined,
    costType: 'per_mile',
    fixedCost: '',
    distance: '',
    perMileRate: '0.50',
    selectedFriends: [],
    selectedGroupId: undefined,
    selectedGroupMembers: [],
    postToCommunity: false,
    communityPostTitle: undefined,
    communityPostDescription: undefined,
    favoriteRiders: [],
    totalCost: 0,
    costPerPerson: 0,
    saveAsTemplate: false,
    templateName: '',
    enableReminder: false,
    reminderDate: (() => {
      const date = new Date();
      date.setHours(date.getHours() + 1); // Default: 1 hour from now
      return date;
    })(),
    reminderHoursBefore: 1,
    isRecurring: false,
    recurringPattern: null,
    recurringEndDate: undefined,
    ...initial,
  });

  const validateStep = useCallback((step: RideWizardStep) => {
    const errors: string[] = [];
    
    if (step === 1) {
      if (!state.description.trim()) {
        errors.push('Enter a ride description');
      }
      if (state.costType === 'fixed') {
        const cost = parseFloat(state.fixedCost);
        if (!state.fixedCost || isNaN(cost) || cost <= 0) {
          errors.push('Enter a valid fixed cost');
        }
      } else {
        const dist = parseFloat(state.distance);
        const rate = parseFloat(state.perMileRate);
        if (!state.distance || isNaN(dist) || dist <= 0) {
          errors.push('Enter a valid distance');
        }
        if (!state.perMileRate || isNaN(rate) || rate <= 0) {
          errors.push('Enter a valid rate per mile');
        }
      }
    }
    
    if (step === 2) {
      if (state.rideType === 'give_ride') {
        if (state.selectedFriends.length === 0 && state.favoriteRiders.length === 0) {
          errors.push('Select at least one passenger');
        }
      } else if (state.rideType === 'split_ride') {
        if (!state.selectedGroupId) {
          errors.push('Select a group');
        } else if (state.selectedGroupMembers.length === 0) {
          errors.push('Select at least one group member');
        }
      } else if (state.rideType === 'community_post') {
        if (state.postToCommunity) {
          if (!state.communityPostTitle?.trim()) {
            errors.push('Enter a post title');
          }
          if (!state.communityPostDescription?.trim()) {
            errors.push('Enter a post description');
          }
        }
      }
    }
    
    return { valid: errors.length === 0, errors };
  }, [state]);

  const calculateCosts = useCallback((currentState: RideWizardState) => {
    let total = 0;
    if (currentState.costType === 'fixed') {
      total = parseFloat(currentState.fixedCost || '0');
    } else {
      const dist = parseFloat(currentState.distance || '0');
      const rate = parseFloat(currentState.perMileRate || '0');
      total = dist * rate;
    }

    let costPerPerson = 0;
    if (currentState.rideType === 'split_ride') {
      // Split equally among all participants (driver + passengers)
      const participantCount = currentState.selectedGroupMembers.length + 1; // +1 for driver
      costPerPerson = participantCount > 0 ? total / participantCount : total;
    } else {
      // For 'give_ride' and 'community_post': each passenger owes the full amount
      const passengerCount = currentState.rideType === 'give_ride' 
        ? (currentState.selectedFriends.length + currentState.favoriteRiders.length)
        : 1; // For community posts, assume 1 passenger initially
      costPerPerson = total; // Each passenger owes the full amount
    }

    return { total, costPerPerson };
  }, []);

  const incrementStep = (step: RideWizardStep): RideWizardStep =>
    step === 3 ? 3 : ((step + 1) as RideWizardStep);

  const decrementStep = (step: RideWizardStep): RideWizardStep =>
    step === 1 ? 1 : ((step - 1) as RideWizardStep);

  const nextStep = useCallback(() => {
    const { valid } = validateStep(state.currentStep);
    if (!valid) return false;
    
    // Calculate costs before moving to step 3
    if (state.currentStep === 2) {
      const { total, costPerPerson } = calculateCosts(state);
      setState(prev => ({
        ...prev,
        totalCost: total,
        costPerPerson,
        completedSteps: new Set([...prev.completedSteps, prev.currentStep]),
        currentStep: incrementStep(prev.currentStep),
      }));
    } else {
      setState(prev => ({
        ...prev,
        completedSteps: new Set([...prev.completedSteps, prev.currentStep]),
        currentStep: incrementStep(prev.currentStep),
      }));
    }
    return true;
  }, [state.currentStep, validateStep, calculateCosts]);

  const previousStep = useCallback(() => {
    setState(prev => ({
      ...prev,
      currentStep: decrementStep(prev.currentStep),
    }));
  }, []);

  const goToStep = useCallback((step: RideWizardStep) => {
    setState(prev => ({
      ...prev,
      currentStep: step,
    }));
  }, []);

  const updateField = useCallback(<K extends keyof RideWizardState>(
    key: K,
    value: RideWizardState[K]
  ) => {
    setState(prev => {
      const updated = { ...prev, [key]: value };
      // Recalculate costs when relevant fields change
      if (['costType', 'fixedCost', 'distance', 'perMileRate', 'rideType', 'selectedGroupMembers', 'selectedFriends', 'favoriteRiders'].includes(key)) {
        const { total, costPerPerson } = calculateCosts(updated);
        updated.totalCost = total;
        updated.costPerPerson = costPerPerson;
      }
      return updated;
    });
  }, [calculateCosts]);

  const updateMany = useCallback((patch: Partial<RideWizardState>) => {
    setState(prev => {
      const updated = { ...prev, ...patch };
      // Recalculate costs
      const { total, costPerPerson } = calculateCosts(updated);
      updated.totalCost = total;
      updated.costPerPerson = costPerPerson;
      return updated;
    });
  }, [calculateCosts]);

  const reset = useCallback(() => {
    setState({
      currentStep: 1,
      completedSteps: new Set(),
      rideType: 'give_ride',
      description: '',
      fromLocation: undefined,
      toLocation: undefined,
      rideDate: undefined,
      rideTime: undefined,
      costType: 'per_mile',
      fixedCost: '',
      distance: '',
      perMileRate: '0.50',
      selectedFriends: [],
      selectedGroupId: undefined,
      selectedGroupMembers: [],
      postToCommunity: false,
      communityPostTitle: undefined,
      communityPostDescription: undefined,
      favoriteRiders: [],
      totalCost: 0,
      costPerPerson: 0,
      saveAsTemplate: false,
      templateName: '',
      enableReminder: false,
      reminderDate: (() => {
        const date = new Date();
        date.setHours(date.getHours() + 1); // Default: 1 hour from now
        return date;
      })(),
      reminderHoursBefore: 1,
      isRecurring: false,
      recurringPattern: null,
      recurringEndDate: undefined,
      ...initial,
    });
  }, [initial]);

  const loadFromExpense = useCallback((expense: Expense) => {
    const rideDetails = expense.rideDetails;
    const rideType = rideDetails?.rideType || 'give_ride';
    
    // Extract description (remove emoji prefix if present)
    const description = expense.title.replace(/^🚗\s*/, '').trim() || expense.description || '';
    
    // Determine cost type and values
    const costType = rideDetails?.type || (expense.description?.includes('miles') ? 'per_mile' : 'fixed');
    const isPerMile = costType === 'per_mile';
    
    // Parse cost values
    let fixedCost = '';
    let distance = '';
    let perMileRate = '0.50';
    
    if (isPerMile) {
      distance = rideDetails?.distance?.toString() || '';
      perMileRate = rideDetails?.rate?.toString() || '0.50';
    } else {
      fixedCost = expense.amount.toString();
    }
    
    // Parse date and time
    const rideDate = rideDetails?.rideDate || expense.date;
    let rideTime: string | undefined;
    if (expense.date instanceof Date) {
      const hours = expense.date.getHours().toString().padStart(2, '0');
      const minutes = expense.date.getMinutes().toString().padStart(2, '0');
      rideTime = `${hours}:${minutes}`;
    }
    
    // Determine passengers based on ride type
    let selectedFriends: string[] = [];
    let selectedGroupId: string | undefined;
    let selectedGroupMembers: string[] = [];
    let favoriteRiders: string[] = [];
    
    if (rideType === 'split_ride') {
      selectedGroupId = expense.groupId;
      selectedGroupMembers = expense.splitBetween;
    } else {
      // For give_ride, splitBetween contains the passengers
      selectedFriends = expense.splitBetween;
    }
    
    // Check if community post exists
    const postToCommunity = !!rideDetails?.communityPostId;
    const communityPostTitle = expense.title.replace(/^🚗\s*/, '').trim();
    const communityPostDescription = expense.description || '';
    
    // Update state with all fields
    setState(prev => {
      const updatedState: RideWizardState = {
        ...prev,
        rideType,
        description,
        fromLocation: rideDetails?.fromLocation,
        toLocation: rideDetails?.toLocation,
        rideDate: rideDate instanceof Date ? rideDate : (rideDate ? new Date(rideDate) : undefined),
        rideTime,
        costType,
        fixedCost,
        distance,
        perMileRate,
        selectedFriends,
        selectedGroupId,
        selectedGroupMembers,
        postToCommunity,
        communityPostTitle: postToCommunity ? communityPostTitle : undefined,
        communityPostDescription: postToCommunity ? communityPostDescription : undefined,
        favoriteRiders,
        // Mark all steps as completed when editing
        completedSteps: new Set([1, 2, 3]),
        // Costs will be calculated below
        totalCost: 0,
        costPerPerson: 0,
      };
      
      // Calculate costs after state is updated
      const { total, costPerPerson } = calculateCosts(updatedState);
      updatedState.totalCost = total;
      updatedState.costPerPerson = costPerPerson;
      
      return updatedState;
    });
  }, [calculateCosts]);

  return [
    state,
    {
      nextStep,
      previousStep,
      goToStep,
      updateField,
      updateMany,
      validateStep,
      reset,
      loadFromExpense,
    },
  ];
}

