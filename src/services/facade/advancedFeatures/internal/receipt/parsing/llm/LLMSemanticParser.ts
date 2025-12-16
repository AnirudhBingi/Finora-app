/**
 * LLM Semantic Parser for Receipt Text
 * Uses OpenAI to parse OCR text into structured receipt data
 */

import { callOpenAI, isOpenAIConfigured } from '../../../../../../utils/openaiClient';

export interface ParsedReceiptData {
  merchant?: string;
  date?: string;
  total?: number;
  subtotal?: number;
  tax?: number;
  tip?: number;
  items?: Array<{
    name: string;
    quantity?: number;
    price: number;
    category?: string;
  }>;
  paymentMethod?: string;
  confidence?: number;
}

export class LLMSemanticParser {
  async parse(input: string): Promise<ParsedReceiptData> {
    if (!input || input.trim().length === 0) {
      return {
        merchant: 'Unknown',
        total: 0,
        items: [],
        confidence: 0,
      };
    }

    // If OpenAI is not configured, return basic parsing
    if (!isOpenAIConfigured()) {
      return this.fallbackParse(input);
    }

    try {
      const systemPrompt = `You are a receipt parsing expert. Extract structured data from receipt OCR text.

Return ONLY valid JSON in this exact format:
{
  "merchant": "store name",
  "date": "YYYY-MM-DD",
  "total": 123.45,
  "subtotal": 100.00,
  "tax": 10.00,
  "tip": 13.45,
  "items": [
    {"name": "item name", "quantity": 1, "price": 10.00, "category": "food"}
  ],
  "paymentMethod": "Card" or "Cash",
  "confidence": 0.95
}

Rules:
- Extract merchant name from header/top of receipt
- Extract date in YYYY-MM-DD format
- Extract total amount (usually at bottom, largest number)
- Extract items with name, quantity, price
- Categorize items (food, groceries, gas, general, etc.)
- If data is missing, use null or omit field
- Confidence should be 0.0-1.0 based on how clear the receipt is
- Return ONLY the JSON, no other text`;

      const response = await callOpenAI(
        [{ role: 'user', content: `Parse this receipt text:\n\n${input.substring(0, 3000)}` }],
        {
          systemPrompt,
          temperature: 0.1, // Low temperature for structured output
          maxTokens: 1000,
        }
      );

      // Parse JSON response
      try {
        const jsonMatch = response.message.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]) as ParsedReceiptData;
          return {
            ...parsed,
            confidence: parsed.confidence ?? 0.9,
          };
        }
      } catch (parseError) {
        console.warn('Failed to parse LLM JSON response:', parseError);
      }

      // Fallback if JSON parsing fails
      return this.fallbackParse(input);
    } catch (error) {
      console.error('LLM semantic parsing error:', error);
      return this.fallbackParse(input);
    }
  }

  private fallbackParse(input: string): ParsedReceiptData {
    // Basic pattern matching fallback
    const lines = input.split('\n').filter(l => l.trim().length > 0);
    const merchant = lines[0]?.trim() || 'Unknown Merchant';
    
    // Try to find total amount (usually contains $ or is the largest number)
    const totalMatch = input.match(/\$?\s*(\d+\.?\d{0,2})/g);
    const totals = totalMatch?.map(m => parseFloat(m.replace(/[^0-9.]/g, ''))) || [];
    const total = totals.length > 0 ? Math.max(...totals) : 0;

    return {
      merchant,
      total,
      items: [],
      confidence: 0.7,
    };
  }
}

export default LLMSemanticParser;

