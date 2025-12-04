/**
 * Receipt Core - Internal implementation for OCR/Receipt services
 * Wraps UnifiedReceiptAnalysisService and related receipt functionality
 */

import type { ReceiptData, AnalysisOptions } from './receipt/receiptTypes';
import ImagePreprocessingService from './receipt/imagePreprocessingCore';
import ImageQualityChecker, { QualityScore } from './receipt/imageQualityCore';

