/**
 * Unified Receipt Analysis Service
 * 
 * CONSOLIDATED orchestrator that replaces:
 * - ReceiptAnalysisService.ts (Hybrid Edition) ✅
 * - UniversalReceiptAnalysisService.ts (Universal AI) ✅
 * 
 * Implements the complete pipeline:
 * 1. Image preprocessing & quality check
 * 2. Provider-switchable OCR (on-device → cloud fallback)
 * 3. Layout segmentation
 * 4. LLM semantic parsing (with confidence)
 * 5. Validation & consistency checks
 * 6. Human-in-the-loop review flagging
 * 
 * Cherry-picked features from both legacy services:
 * - Hybrid Edition: Quality checks, quota management, preprocessing
 * - Universal AI: Confidence scoring, user review flags, smart suggestions
 */

import ImagePreprocessingService from './ImagePreprocessingService';
import ImageQualityChecker, { QualityScore } from './ImageQualityChecker';
import { OCROrchestrator } from './ocr/OCROrchestrator';
import { LayoutSegmentationService } from './LayoutSegmentationService';
import { LLMSemanticParser } from './llm/LLMSemanticParser';
import { ValidationEngine } from './ValidationEngine';

export interface ReceiptItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  category: string;
  selected: boolean;
  splitWith: string[];
  confidence?: number;
  isUserEdited?: boolean;
}

export interface ReceiptData {
  // Core fields
  merchant: string;
  date: string; // YYYY-MM-DD
  total: number;
  subtotal: number;
  tax: number;
  tip: number;
  items: ReceiptItem[];
  
  // Distribution settings
  taxDistribution?: 'proportional' | 'exclude' | 'equal';
  tipDistribution?: 'proportional' | 'exclude' | 'equal';
  
  // Confidence & quality (CONSOLIDATED from Universal)
  confidence?: number; // Overall 0-100
  qualityScore?: QualityScore;
  processingTime?: number;
  
  // Provider tracking
  ocrProvider?: string;
  usedOCR?: boolean;
  quotaRemaining?: number;
  
  // Review flags (from Universal)
  needsUserReview?: boolean;
  parsingStrategy?: string;
  validationConfidence?: number;
  validationIssues?: Array<{
    type: string;
    field: string;
    message: string;
  }>;
  
  // Additional metadata
  rawText?: string;
  category?: string;
  paymentMethod?: string;
  
  // For InteractiveReceiptEditor compatibility
  rawData?: any; // UniversalReceiptData format (for legacy editor)
}

export interface AnalysisOptions {
  offline?: boolean; // Force offline mode (on-device OCR only)
  skipLLM?: boolean; // Skip LLM parsing (use pattern matching fallback)
  skipValidation?: boolean; // Skip validation (faster but less accurate)
  userId?: string; // For quota tracking
}

export class UnifiedReceiptAnalysisService {
  private static instance: UnifiedReceiptAnalysisService;
  
  private preprocessor: ImagePreprocessingService;
  private qualityChecker: ImageQualityChecker;
  private ocrOrchestrator: OCROrchestrator;
  private segmentation: LayoutSegmentationService;
  private llmParser: LLMSemanticParser;
  private validator: ValidationEngine;

  private constructor() {
    this.preprocessor = ImagePreprocessingService.getInstance();
    this.qualityChecker = ImageQualityChecker.getInstance();
    this.ocrOrchestrator = OCROrchestrator.getInstance();
    this.segmentation = LayoutSegmentationService.getInstance();
    this.llmParser = LLMSemanticParser.getInstance();
    this.validator = ValidationEngine.getInstance();
  }

  static getInstance(): UnifiedReceiptAnalysisService {
    if (!UnifiedReceiptAnalysisService.instance) {
      UnifiedReceiptAnalysisService.instance = new UnifiedReceiptAnalysisService();
    }
    return UnifiedReceiptAnalysisService.instance;
  }

  /**
   * Main analysis pipeline - processes receipt image end-to-end
   */
  async analyzeReceipt(imageUri: string, options: AnalysisOptions = {}): Promise<ReceiptData> {
    const overallStartTime = Date.now();
    console.log('🎯 [UnifiedAnalysis] Starting receipt analysis pipeline...');
    console.log(`   Image: ${imageUri.substring(0, 50)}...`);
    console.log(`   Options:`, options);

    try {
      // STEP 1: Check image quality
      console.log('\n📊 STEP 1: Quality Check...');
      const qualityScore = await this.qualityChecker.checkQuality(imageUri);
      console.log(`   Quality: ${qualityScore.overall}/100 (${qualityScore.isPassing ? 'PASS' : 'FAIL'})`);

      if (qualityScore.overall < 40) {
        console.warn('⚠️ Image quality too poor - returning template');
        return this.getFallbackTemplate(options.userId, qualityScore, 'quality_too_low');
      }

      // STEP 2: Preprocess image
      console.log('\n🎨 STEP 2: Preprocessing...');
      const preprocessResult = await this.preprocessor.preprocessImage(imageUri, {
        enhanceContrast: true,
        adjustBrightness: true,
        sharpen: true,
        resize: true,
        targetWidth: 1600,
      });
      console.log(`   Time: ${preprocessResult.processingTime}ms`);
      console.log(`   Using: ${preprocessResult.uri === imageUri ? 'original' : 'enhanced'} image`);

      // STEP 3: OCR with provider-switchable fallback
      console.log('\n📖 STEP 3: OCR Extraction...');
      const ocrResult = await this.ocrOrchestrator.extractText(preprocessResult.uri, options.offline || false);

      if (!ocrResult.success || ocrResult.text.trim().length === 0) {
        console.error('❌ OCR failed or returned empty text');
        return this.getFallbackTemplate(options.userId, qualityScore, 'ocr_failed');
      }

      console.log(`   Provider: ${ocrResult.provider}`);
      console.log(`   Confidence: ${ocrResult.confidence}%`);
      console.log(`   Text length: ${ocrResult.text.length} chars`);
      console.log(`   Blocks: ${ocrResult.blocks.length}`);

      // STEP 4: Layout Segmentation
      console.log('\n🔍 STEP 4: Layout Segmentation...');
      const segmentationResult = await this.segmentation.segment(ocrResult.blocks, ocrResult.text);
      console.log(`   Regions: ${segmentationResult.regions.length}`);
      console.log(`   Header: ${segmentationResult.header ? '✓' : '✗'}`);
      console.log(`   Items: ${segmentationResult.items ? '✓' : '✗'}`);
      console.log(`   Totals: ${segmentationResult.totals ? '✓' : '✗'}`);

      // STEP 5: LLM Semantic Parsing (or fallback to pattern matching)
      console.log('\n🤖 STEP 5: Semantic Parsing...');
      let parsedData;
      
      if (options.skipLLM) {
        console.log('   Skipping LLM - using pattern matching fallback');
        parsedData = await this.fallbackPatternParsing(ocrResult.text);
      } else {
        try {
          parsedData = await this.llmParser.parse(ocrResult.text, {
            header: segmentationResult.header,
            items: segmentationResult.items,
            totals: segmentationResult.totals,
          });
          console.log(`   Strategy: ${parsedData.parsingStrategy}`);
          console.log(`   Merchant: "${parsedData.merchant.value}"`);
          console.log(`   Total: $${parsedData.total.value}`);
          console.log(`   Items: ${parsedData.lineItems.length}`);
          console.log(`   Confidence: ${parsedData.overallConfidence}%`);
        } catch (error) {
          console.error('❌ LLM parsing failed, falling back:', error);
          parsedData = await this.fallbackPatternParsing(ocrResult.text);
        }
      }

      // STEP 6: Validation
      console.log('\n✅ STEP 6: Validation...');
      let validationResult;
      
      if (options.skipValidation) {
        console.log('   Skipping validation');
        validationResult = { isValid: true, confidence: parsedData.overallConfidence, issues: [], summary: { errors: 0, warnings: 0, infos: 0 }, suggestedFixes: [] };
      } else {
        validationResult = await this.validator.validate(parsedData);
        console.log(`   Valid: ${validationResult.isValid}`);
        console.log(`   Issues: ${validationResult.issues.length}`);
        console.log(`   Confidence: ${validationResult.confidence}%`);
      }

      // STEP 7: Convert to unified format
      console.log('\n🔄 STEP 7: Converting to unified format...');
      const receiptData = this.convertToReceiptData(
        parsedData,
        ocrResult,
        qualityScore,
        segmentationResult,
        validationResult,
        overallStartTime
      );

      // Get quota info for display
      const telemetry = this.ocrOrchestrator.getTelemetry();
      const lastTelemetry = telemetry[telemetry.length - 1];
      receiptData.ocrProvider = lastTelemetry?.successfulProvider || ocrResult.provider;
      receiptData.usedOCR = ocrResult.success;

      const totalTime = Date.now() - overallStartTime;
      console.log(`\n🎉 [UnifiedAnalysis] Complete in ${totalTime}ms`);
      console.log(`   Confidence: ${receiptData.confidence}%`);
      console.log(`   Needs Review: ${receiptData.needsUserReview ? 'Yes' : 'No'}`);
      console.log(`   Validation: ${validationResult.confidence}%`);

      return receiptData;

    } catch (error) {
      console.error('❌ [UnifiedAnalysis] Pipeline failed:', error);
      const qualityScore = await this.qualityChecker.checkQuality(imageUri).catch(() => undefined);
      return this.getFallbackTemplate(options.userId, qualityScore, 'error');
    }
  }

  /**
   * Convert parsed data to unified ReceiptData format
   */
  private convertToReceiptData(
    parsedData: any,
    ocrResult: any,
    qualityScore: QualityScore,
    segmentationResult: any,
    validationResult: any,
    startTime: number
  ): ReceiptData {
    const items: ReceiptItem[] = parsedData.lineItems.map((item: any, index: number) => ({
      id: `item_${Date.now()}_${index + 1}`,
      name: item.name.value,
      price: item.totalPrice.value,
      quantity: item.quantity.value,
      category: this.categorizeItem(item.name.value),
      selected: true,
      splitWith: [],
      confidence: item.lineConfidence,
      isUserEdited: false,
    }));

    // Determine if user review is needed
    const needsUserReview = 
      parsedData.overallConfidence < 70 ||
      validationResult.confidence < 70 ||
      validationResult.summary.errors > 0 ||
      validationResult.summary.warnings > 2;

    return {
      merchant: parsedData.merchant.value,
      date: parsedData.date.value,
      total: parsedData.total.value,
      subtotal: parsedData.subtotal.value,
      tax: parsedData.tax.value,
      tip: parsedData.tip.value,
      items,
      taxDistribution: 'proportional',
      tipDistribution: 'proportional',
      confidence: Math.round((parsedData.overallConfidence + validationResult.confidence) / 2),
      qualityScore,
      processingTime: Date.now() - startTime,
      needsUserReview,
      parsingStrategy: parsedData.parsingStrategy,
      validationConfidence: validationResult.confidence,
      validationIssues: validationResult.issues.map(issue => ({
        type: issue.type,
        field: issue.field,
        message: issue.message,
      })),
      rawText: ocrResult.text,
      category: this.detectCategory(parsedData.merchant.value),
      paymentMethod: parsedData.paymentMethod.value,
      
      // For InteractiveReceiptEditor compatibility (legacy support)
      rawData: parsedData, // Full LLM parsed data for advanced editing
    };
  }

  /**
   * Fallback pattern-based parsing (when LLM unavailable)
   */
  private async fallbackPatternParsing(text: string): Promise<any> {
    console.log('🔄 [UnifiedAnalysis] Using pattern-based fallback parsing...');
    
    // Import EnhancedReceiptParser for pattern fallback
    const { default: EnhancedReceiptParser } = await import('./EnhancedReceiptParser');
    const parser = EnhancedReceiptParser.getInstance();
    const parsed = await parser.parseReceipt(text);

    // Convert to LLM format
    return {
      merchant: { value: parsed.merchant, confidence: parsed.merchantConfidence },
      date: { value: parsed.date.toISOString().split('T')[0], confidence: parsed.dateConfidence },
      currency: { value: 'USD', confidence: 80 },
      lineItems: parsed.items.map(item => ({
        name: { value: item.name, confidence: item.confidence },
        quantity: { value: item.quantity, confidence: 85 },
        unitPrice: { value: item.price / item.quantity, confidence: item.confidence },
        totalPrice: { value: item.price, confidence: item.confidence },
        lineConfidence: item.confidence,
      })),
      subtotal: { value: parsed.subtotal, confidence: 75 },
      tax: { value: parsed.tax, confidence: 70 },
      tip: { value: parsed.tip, confidence: 60 },
      total: { value: parsed.total, confidence: parsed.totalConfidence },
      paymentMethod: { value: parsed.paymentMethod || 'Unknown', confidence: 60 },
      overallConfidence: parsed.overallConfidence,
      parsingStrategy: 'pattern-matching-fallback',
      warnings: [],
    };
  }

  /**
   * Get fallback template when analysis fails
   */
  private getFallbackTemplate(
    userId?: string,
    qualityScore?: QualityScore,
    reason: string = 'unknown'
  ): ReceiptData {
    console.log(`📋 [UnifiedAnalysis] Returning template (reason: ${reason})`);

    return {
      merchant: 'Tap to edit merchant',
      date: new Date().toISOString().split('T')[0],
      total: 0,
      subtotal: 0,
      tax: 0,
      tip: 0,
      items: [{
        id: `item_${Date.now()}_1`,
        name: 'Tap to add item',
        price: 0,
        quantity: 1,
        category: 'other',
        selected: true,
        splitWith: [],
        confidence: 0,
        isUserEdited: false,
      }],
      taxDistribution: 'proportional',
      tipDistribution: 'proportional',
      confidence: 0,
      qualityScore,
      usedOCR: false,
      needsUserReview: true,
      parsingStrategy: `fallback-template-${reason}`,
      category: 'other',
    };
  }

  /**
   * Categorize item by name
   */
  private categorizeItem(name: string): string {
    const lower = name.toLowerCase();
    
    if (lower.match(/bread|milk|egg|cheese|butter|yogurt|produce|vegetable|fruit|meat|chicken|beef|fish/)) {
      return 'groceries';
    }
    if (lower.match(/burger|pizza|sandwich|coffee|latte|soda|juice|meal|combo/)) {
      return 'food';
    }
    if (lower.match(/gas|fuel|diesel|gasoline/)) {
      return 'transportation';
    }
    if (lower.match(/medicine|vitamin|pharmacy|prescription|drug/)) {
      return 'healthcare';
    }
    
    return 'other';
  }

  /**
   * Detect category from merchant name
   */
  private detectCategory(merchant: string): string {
    const lower = merchant.toLowerCase();
    
    if (lower.match(/walmart|target|kroger|safeway|costco|whole foods|trader joe/)) return 'groceries';
    if (lower.match(/starbucks|mcdonald|subway|chipotle|restaurant|cafe|pizza|burger/)) return 'food';
    if (lower.match(/shell|exxon|chevron|gas|fuel/)) return 'transportation';
    if (lower.match(/cvs|walgreens|pharmacy/)) return 'healthcare';
    
    return 'other';
  }

  /**
   * Get usage statistics
   */
  async getUsageStats() {
    return this.ocrOrchestrator.getTelemetryMetrics();
  }

  /**
   * Validate receipt data
   */
  validateReceiptData(data: ReceiptData): boolean {
    return !!(data.merchant && data.merchant.length > 0 && data.total >= 0);
  }
}

export default UnifiedReceiptAnalysisService;

