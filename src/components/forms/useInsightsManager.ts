import { useState, useMemo, useCallback } from 'react';
import { useInsightsStore } from '../../state/stores/useInsightsStore';

interface UseInsightsManagerProps {
  userId: string;
  isHomeCountry: boolean;
  spendingInsights: any[];
}

export const useInsightsManager = ({ userId, isHomeCountry, spendingInsights }: UseInsightsManagerProps) => {
  const { markInsightAsRead } = useInsightsStore();

  // Filtered insights with uniqueness
  const userInsights = useMemo(() => {
    const filtered = spendingInsights.filter(
      (i) => i && !i.isRead && i.userId === userId && i.isHomeCountry === isHomeCountry,
    );
    
    // Ensure uniqueness by id to prevent duplicate keys
    return filtered.filter((insight, index, self) => 
      index === self.findIndex(i => i.id === insight.id)
    );
  }, [spendingInsights, userId, isHomeCountry]);

  // Mark insight as read
  const handleMarkAsRead = useCallback((insightId: string) => {
    markInsightAsRead(insightId);
  }, [markInsightAsRead]);

  // Mark all insights as read
  const markAllAsRead = useCallback(() => {
    userInsights.forEach(insight => {
      markInsightAsRead(insight.id);
    });
  }, [userInsights, markInsightAsRead]);

  return {
    userInsights,
    handleMarkAsRead,
    markAllAsRead,
  };
};
