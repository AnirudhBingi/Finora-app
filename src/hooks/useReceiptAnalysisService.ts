import { useMemo } from 'react';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';

export function useReceiptAnalysisService() {
  return useMemo(() => advancedFeaturesService.receipt, []);
}

