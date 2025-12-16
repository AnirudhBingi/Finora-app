import { useState, useEffect } from 'react';

// ✅ Lazy-loaded: advancedFeaturesService (886 modules) - only loads when financial insights are actually needed
// The entire facade is lazy-loaded to avoid loading 886 modules at startup
type InsightsService = typeof import('../services/facade/advancedFeaturesService').advancedFeaturesService.analytics.insights;

let insightsServiceCache: InsightsService | null = null;

async function getInsightsService(): Promise<InsightsService> {
  if (insightsServiceCache) {
    return insightsServiceCache;
  }
  // Lazy-load the entire facade (triggers lazy loading of insights core internally)
  const { advancedFeaturesService } = await import('../services/facade/advancedFeaturesService');
  // Access insights - this triggers lazy loading of the insights core module
  insightsServiceCache = advancedFeaturesService.analytics.insights;
  return insightsServiceCache;
}

export function useFinancialInsightsService(): InsightsService | null {
  const [insightsService, setInsightsService] = useState<InsightsService | null>(null);

  useEffect(() => {
    let mounted = true;
    getInsightsService().then((service) => {
      if (mounted) {
        setInsightsService(service);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  return insightsService;
}

