/**
 * Advanced Features Service - Root Facade
 * 
 * This is a lightweight wrapper that re-exports focused service modules.
 * Maintains backward compatibility with existing imports.
 * 
 * Structure:
 * - AI: aiService (chat, confirmations, coaching, bill split)
 * - Receipt: receiptService (OCR, validation, monitoring)
 * - Analytics: analyticsService (insights, financial health, cache)
 * - Reliability: reliabilityService (scores, trust)
 * - Notifications: notificationsService (push, achievements)
 * - Utilities: utilitiesService (validation, media, reporting)
 * - AnalyticsHUD: small telemetry wrapper
 */

import { asyncVoid } from './advancedFeatures/utils';
import { createTelemetry } from './advancedFeatures/utils';
import { aiService } from './advancedFeatures/modules/aiService';
import { receiptService } from './advancedFeatures/modules/receiptService';
import { analyticsService } from './advancedFeatures/modules/analyticsService';
import { reliabilityService } from './advancedFeatures/modules/reliabilityService';
import { notificationsService } from './advancedFeatures/modules/notificationsService';
import { utilitiesService } from './advancedFeatures/modules/utilitiesService';

// Re-export all types for backward compatibility
export type {
  AIConfirmationRequest,
  BudgetUsage,
  GoalProgress,
  FinancialOverview,
  EnhancedAIAction,
  EnhancedAIResponse,
  EnhancedAIChatOptions,
  ConversationMessage,
  ReceiptItem,
  ReceiptData,
  UniversalReceiptField,
  UniversalReceiptItem,
  UniversalReceiptData,
  AnalysisOptions,
  ValidationResult,
  Unsubscribe,
  TelemetrySnapshot,
} from './advancedFeatures/types';

// Root service facade - re-exports modules in same structure
export const advancedFeaturesService = {
  preloadFeature: asyncVoid,
  ai: aiService,
  receipt: receiptService,
  analytics: analyticsService,
  reliability: reliabilityService,
  notifications: notificationsService,
  utilities: utilitiesService,
  analyticsHUD: {
    ai: createTelemetry(),
    receipt: createTelemetry()
  },
};

export default advancedFeaturesService;
