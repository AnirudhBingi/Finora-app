import { useMemo } from 'react';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';

export function useAIService() {
  return useMemo(() => advancedFeaturesService.ai, []);
}

