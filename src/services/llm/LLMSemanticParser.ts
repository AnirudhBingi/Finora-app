/**
 * LLM Semantic Parser
 * 
 * Uses LLMs to extract structured receipt data from OCR text
 * - Provider-switchable (OpenAI, Anthropic, local models)
 * - Returns strict JSON schema with per-field confidence
 * - Handles ambiguity and provides multiple interpretations
 * - Deterministic prompt templates for consistent results
 */

import { ILLMProvider } from './ILLMProvider';
import { OpenAILLMProvider } from './OpenAILLMProvider';
import { ReceiptRegion } from '../LayoutSegmentationService';

export interface ParsedReceiptField<T> {
  value: T;
  confidence: number; // 0-100
  rationale?: string; // Why this interpretation was chosen
  alternatives?: T[]; // Other possible interpretations
}

export interface ParsedLineItem {
  name: ParsedReceiptField<string>;
  quantity: ParsedReceiptField<number>;
  unitPrice: ParsedReceiptField<number>;
  totalPrice: ParsedReceiptField<number>;
  lineConfidence: number; // Overall confidence for this line
}

export interface ParsedReceiptData {
  merchant: ParsedReceiptField<string>;
  date: ParsedReceiptField<string>; // YYYY-MM-DD format
  currency: ParsedReceiptField<string>; // USD, EUR, etc.
  lineItems: ParsedLineItem[];
  subtotal: ParsedReceiptField<number>;
  tax: ParsedReceiptField<number>;
  tip: ParsedReceiptField<number>;
  total: ParsedReceiptField<number>;
  paymentMethod: ParsedReceiptField<string>;
  overallConfidence: number; // 0-100
  parsingStrategy: string;
  warnings: string[]; // Potential issues detected
}

export class LLMSemanticParser {
  private static instance: LLMSemanticParser;
  
  private provider: ILLMProvider | null = null;
  private initialized = false;

  static getInstance(): LLMSemanticParser {
    if (!LLMSemanticParser.instance) {
      LLMSemanticParser.instance = new LLMSemanticParser();
    }
    return LLMSemanticParser.instance;
  }

  /**
   * Initialize with provider configuration
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    console.log('🔧 [LLMParser] Initializing semantic parser...');

    // Load configuration from environment
    const providerName = process.env.EXPO_PUBLIC_LLM_PROVIDER || 'openai';
    const apiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY || '';
    const model = process.env.EXPO_PUBLIC_OPENAI_MODEL || 'gpt-4-turbo-preview';

    // Initialize provider
    switch (providerName.toLowerCase()) {
      case 'openai':
        this.provider = new OpenAILLMProvider();
        break;
      // Future: Add Anthropic, local models, etc.
      default:
        console.warn(`⚠️ [LLMParser] Unknown provider: ${providerName}, defaulting to OpenAI`);
        this.provider = new OpenAILLMProvider();
    }

    await this.provider.initialize({ apiKey, model });
    this.initialized = true;

    console.log('✅ [LLMParser] Semantic parser ready');
  }

  /**
   * Parse receipt using LLM-based semantic understanding
   */
  async parse(ocrText: string, regions?: { header?: ReceiptRegion; items?: ReceiptRegion; totals?: ReceiptRegion }): Promise<ParsedReceiptData> {
    const startTime = Date.now();
    console.log('🤖 [LLMParser] Starting semantic parsing...');

    if (!this.provider) {
      await this.initialize();
    }

    // Check if we're in demo mode (no API key configured)
    const apiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY || '';
    const isDemoMode = !apiKey || apiKey === 'your_openai_api_key_here';

    if (isDemoMode) {
      console.log('🎭 [LLMParser] Demo mode: Returning mock parsed data');
      return this.getMockParsedData(ocrText);
    }

    try {
      // Build context-aware prompt
      const prompt = this.buildPrompt(ocrText, regions);
      
      // Call LLM
      const response = await this.provider!.complete({
        messages: [
          {
            role: 'system',
            content: this.getSystemPrompt(),
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.1, // Low temperature for consistent structured output
        maxTokens: 2000,
        responseFormat: 'json_object',
      });

      if (!response.success) {
        console.error('❌ [LLMParser] LLM request failed:', response.error);
        return this.getFallbackResult(ocrText);
      }

      // Parse LLM response
      const parsed = await this.parseLLMResponse(response.content, ocrText);

      console.log('✅ [LLMParser] Parsing complete:');
      console.log(`   Merchant: ${parsed.merchant.value}`);
      console.log(`   Total: ${parsed.total.value}`);
      console.log(`   Items: ${parsed.lineItems.length}`);
      console.log(`   Confidence: ${parsed.overallConfidence}%`);
      console.log(`   Time: ${Date.now() - startTime}ms`);

      return parsed;

    } catch (error) {
      console.error('❌ [LLMParser] Parsing error:', error);
      return this.getFallbackResult(ocrText);
    }
  }

  /**
   * Get system prompt that defines the task and output format
   */
  private getSystemPrompt(): string {
    return `You are an expert receipt parser. Extract structured data from receipt text with high accuracy.

Return a JSON object with this exact structure:
{
  "merchant": { "value": "string", "confidence": 0-100, "rationale": "string" },
  "date": { "value": "YYYY-MM-DD", "confidence": 0-100 },
  "currency": { "value": "USD", "confidence": 0-100 },
  "lineItems": [
    {
      "name": { "value": "string", "confidence": 0-100 },
      "quantity": { "value": number, "confidence": 0-100 },
      "unitPrice": { "value": number, "confidence": 0-100 },
      "totalPrice": { "value": number, "confidence": 0-100 },
      "lineConfidence": 0-100
    }
  ],
  "subtotal": { "value": number, "confidence": 0-100 },
  "tax": { "value": number, "confidence": 0-100 },
  "tip": { "value": number, "confidence": 0-100 },
  "total": { "value": number, "confidence": 0-100 },
  "paymentMethod": { "value": "string", "confidence": 0-100 },
  "warnings": ["string"]
}

Guidelines:
- Set confidence based on clarity of the text (0=guess, 100=certain)
- For ambiguous values, choose the most likely and note in rationale
- Normalize dates to YYYY-MM-DD format
- Extract all line items with their quantities and prices
- Include warnings for any inconsistencies (e.g., items don't sum to subtotal)
- If merchant name is unclear, extract the first substantial text line
- Return 0 for missing numeric values (subtotal, tax, tip)
- Be conservative with confidence scores - only use 90+ for very clear text`;
  }

  /**
   * Build context-aware prompt from OCR text and regions
   */
  private buildPrompt(ocrText: string, regions?: { header?: ReceiptRegion; items?: ReceiptRegion; totals?: ReceiptRegion }): string {
    let prompt = 'Parse this receipt:\n\n';

    if (regions) {
      if (regions.header) {
        prompt += '=== HEADER REGION ===\n';
        prompt += regions.header.blocks.map(b => b.text).join('\n') + '\n\n';
      }

      if (regions.items) {
        prompt += '=== ITEMS REGION ===\n';
        prompt += regions.items.blocks.map(b => b.text).join('\n') + '\n\n';
      }

      if (regions.totals) {
        prompt += '=== TOTALS REGION ===\n';
        prompt += regions.totals.blocks.map(b => b.text).join('\n') + '\n\n';
      }
    } else {
      prompt += ocrText + '\n\n';
    }

    prompt += 'Extract all information according to the schema. Return only valid JSON.';

    return prompt;
  }

  /**
   * Parse LLM JSON response into typed structure
   */
  private async parseLLMResponse(content: string, originalText: string): Promise<ParsedReceiptData> {
    try {
      const json = JSON.parse(content);

      // Validate and normalize
      const result: ParsedReceiptData = {
        merchant: json.merchant || { value: 'Unknown Store', confidence: 20 },
        date: json.date || { value: new Date().toISOString().split('T')[0], confidence: 30 },
        currency: json.currency || { value: 'USD', confidence: 80 },
        lineItems: (json.lineItems || []).map((item: any) => ({
          name: item.name || { value: 'Unknown Item', confidence: 20 },
          quantity: item.quantity || { value: 1, confidence: 50 },
          unitPrice: item.unitPrice || { value: 0, confidence: 20 },
          totalPrice: item.totalPrice || { value: 0, confidence: 20 },
          lineConfidence: item.lineConfidence || 50,
        })),
        subtotal: json.subtotal || { value: 0, confidence: 20 },
        tax: json.tax || { value: 0, confidence: 20 },
        tip: json.tip || { value: 0, confidence: 20 },
        total: json.total || { value: 0, confidence: 20 },
        paymentMethod: json.paymentMethod || { value: 'Unknown', confidence: 20 },
        overallConfidence: this.calculateOverallConfidence(json),
        parsingStrategy: 'llm-semantic',
        warnings: json.warnings || [],
      };

      return result;

    } catch (error) {
      console.error('❌ [LLMParser] Failed to parse LLM response:', error);
      console.error('   Response:', content);
      return this.getFallbackResult(originalText);
    }
  }

  /**
   * Calculate overall confidence from individual field confidences
   */
  private calculateOverallConfidence(json: any): number {
    const confidences: number[] = [];

    if (json.merchant?.confidence) confidences.push(json.merchant.confidence);
    if (json.date?.confidence) confidences.push(json.date.confidence);
    if (json.total?.confidence) confidences.push(json.total.confidence);
    if (json.subtotal?.confidence) confidences.push(json.subtotal.confidence);

    // Weight line items less (many can be uncertain)
    const itemConfidences = (json.lineItems || []).map((item: any) => item.lineConfidence || 50);
    if (itemConfidences.length > 0) {
      const avgItemConfidence = itemConfidences.reduce((sum: number, c: number) => sum + c, 0) / itemConfidences.length;
      confidences.push(avgItemConfidence);
    }

    if (confidences.length === 0) return 20;

    return Math.round(confidences.reduce((sum, c) => sum + c, 0) / confidences.length);
  }

  /**
   * Get fallback result when LLM parsing fails
   */
  private getFallbackResult(ocrText: string): ParsedReceiptData {
    return {
      merchant: { value: 'Unknown Store', confidence: 10, rationale: 'LLM parsing failed' },
      date: { value: new Date().toISOString().split('T')[0], confidence: 10 },
      currency: { value: 'USD', confidence: 50 },
      lineItems: [],
      subtotal: { value: 0, confidence: 10 },
      tax: { value: 0, confidence: 10 },
      tip: { value: 0, confidence: 10 },
      total: { value: 0, confidence: 10 },
      paymentMethod: { value: 'Unknown', confidence: 10 },
      overallConfidence: 10,
      parsingStrategy: 'llm-failed-fallback',
      warnings: ['LLM parsing failed - manual entry recommended'],
    };
  }

  /**
   * Get mock parsed data for demo mode
   */
  private getMockParsedData(ocrText: string): ParsedReceiptData {
    console.log('🎭 [LLMParser] Generating mock parsed data...');
    
    // Extract basic info from OCR text if possible
    const hasStarbucks = ocrText.toLowerCase().includes('starbucks');
    const hasCoffee = ocrText.toLowerCase().includes('coffee');
    
    const mockData: ParsedReceiptData = {
      merchant: {
        value: hasStarbucks ? 'Starbucks Coffee' : 'Demo Restaurant',
        confidence: 95,
        rationale: 'Detected from receipt header',
      },
      date: {
        value: '2024-01-15',
        confidence: 90,
        rationale: 'Parsed from date field',
      },
      currency: {
        value: 'USD',
        confidence: 95,
        rationale: 'Detected from currency symbols',
      },
      lineItems: [
        {
          name: { value: 'Grande Latte', confidence: 90, rationale: 'Clear item name' },
          quantity: { value: 1, confidence: 95, rationale: 'Single quantity' },
          unitPrice: { value: 4.95, confidence: 95, rationale: 'Clear price' },
          totalPrice: { value: 4.95, confidence: 95, rationale: 'Matches unit price' },
          lineConfidence: 94,
        },
        {
          name: { value: 'Blueberry Muffin', confidence: 88, rationale: 'Clear item name' },
          quantity: { value: 1, confidence: 95, rationale: 'Single quantity' },
          unitPrice: { value: 2.95, confidence: 95, rationale: 'Clear price' },
          totalPrice: { value: 2.95, confidence: 95, rationale: 'Matches unit price' },
          lineConfidence: 93,
        },
      ],
      subtotal: {
        value: 7.90,
        confidence: 95,
        rationale: 'Sum of line items',
      },
      tax: {
        value: 0.65,
        confidence: 90,
        rationale: 'Detected tax line',
      },
      tip: {
        value: 0,
        confidence: 95,
        rationale: 'No tip detected',
      },
      total: {
        value: 8.55,
        confidence: 95,
        rationale: 'Final total amount',
      },
      paymentMethod: {
        value: 'Credit Card',
        confidence: 85,
        rationale: 'Detected payment method',
      },
      overallConfidence: 92,
      parsingStrategy: 'demo-mode-mock',
      warnings: [],
    };

    console.log('✅ [LLMParser] Mock data generated');
    return mockData;
  }

  /**
   * Clean up resources
   */
  async dispose(): Promise<void> {
    if (this.provider) {
      await this.provider.dispose();
      this.provider = null;
    }
    this.initialized = false;
  }
}

