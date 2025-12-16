/**
 * ✅ CONVERTED: From services/smartSuggestionsService.ts
 * Smart suggestions hook
 */

import { useState, useEffect, useCallback } from 'react';
import { getFirestore } from '../lib/firebase';
import { collection, query, where, orderBy, limit, getDocs, doc, updateDoc, serverTimestamp } from 'firebase/firestore';

const db = getFirestore();

export interface SuggestionContext {
  userId: string;
  currentLocation?: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  timeOfDay?: 'morning' | 'afternoon' | 'evening' | 'night';
  dayOfWeek?: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
  recentExpenses?: any[];
  recentSearches?: string[];
  userPreferences?: any;
  weather?: {
    condition: string;
    temperature: number;
  };
  calendarEvents?: any[];
  spendingPatterns?: any;
  budgetStatus?: any;
  goalProgress?: any;
}

export interface SmartSuggestion {
  id: string;
  type: 'expense' | 'budget' | 'goal' | 'reminder' | 'tip' | 'action' | 'category' | 'location' | 'person' | 'group';
  title: string;
  description: string;
  confidence: number;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category?: string;
  amount?: number;
  person?: string;
  group?: string;
  location?: string;
  action?: string;
  metadata?: any;
  expiresAt?: Date;
  createdAt: Date;
  userId: string;
}

export function useSmartSuggestions(
  userId: string,
  context?: Partial<SuggestionContext>,
  options?: {
    limit?: number;
    types?: string[];
    priority?: string[];
    includeExpired?: boolean;
  }
) {
  const [suggestions, setSuggestions] = useState<SmartSuggestion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    const loadSuggestions = async () => {
      try {
        // Get suggestions from Firestore
        const suggestionsRef = collection(db, 'smartSuggestions');
        let q = query(
          suggestionsRef,
          where('userId', '==', userId),
          orderBy('confidence', 'desc'),
          limit(options?.limit || 10)
        );

        const snapshot = await getDocs(q);
        const suggestionList: SmartSuggestion[] = [];

        snapshot.forEach((doc) => {
          const data = doc.data();
          suggestionList.push({
            id: doc.id,
            ...data,
            expiresAt: data.expiresAt?.toDate(),
            createdAt: data.createdAt?.toDate() || new Date(),
          } as SmartSuggestion);
        });

        // Filter by options
        let filtered = suggestionList;
        if (options?.types && options.types.length > 0) {
          filtered = filtered.filter(s => options.types!.includes(s.type));
        }
        if (options?.priority && options.priority.length > 0) {
          filtered = filtered.filter(s => options.priority!.includes(s.priority));
        }
        if (!options?.includeExpired) {
          filtered = filtered.filter(s => !s.expiresAt || s.expiresAt > new Date());
        }

        setSuggestions(filtered);
      } catch (error) {
        console.error('Failed to load suggestions:', error);
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    };

    loadSuggestions();
  }, [userId, options?.limit, options?.types, options?.priority, options?.includeExpired]);

  // Dismiss suggestion
  const dismissSuggestion = useCallback(async (suggestionId: string) => {
    try {
      // Mark as dismissed in Firestore
      const suggestionRef = doc(db, 'smartSuggestions', suggestionId);
      await updateDoc(suggestionRef, {
        dismissed: true,
        dismissedAt: serverTimestamp(),
      });

      // Remove from local state
      setSuggestions(prev => prev.filter(s => s.id !== suggestionId));
    } catch (error) {
      console.error('Failed to dismiss suggestion:', error);
    }
  }, []);

  return {
    suggestions,
    loading,
    dismissSuggestion,
    highPriority: suggestions.filter(s => s.priority === 'high' || s.priority === 'urgent'),
    byType: (type: SmartSuggestion['type']) => suggestions.filter(s => s.type === type),
  };
}

