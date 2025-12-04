/**
 * Enhanced Receipt Parser
 * 
 * Intelligently parses OCR text into structured receipt data
 * Uses multiple strategies for maximum accuracy:
 * 1. Template matching (fast, accurate for known merchants)
 * 2. Pattern recognition (regex-based)
 * 3. Contextual understanding (ML-ready)
 * 4. Fuzzy matching (handles OCR errors)
 * 
 * Handles:
 * - Various receipt formats (retail, restaurant, gas station)
 * - OCR errors and typos
 * - Missing or garbled text
 * - Multiple currencies
 * - Tax, tip, discounts
 * - Item-level extraction
 */

import { format, parse, isValid } from 'date-fns';

export interface ParsedReceipt {
  merchant: string;
  merchantConfidence: number;
  date: Date;
  dateConfidence: number;
  items: ParsedItem[];
  subtotal: number;
  tax: number;
  tip: number;
  total: number;
  totalConfidence: number;
  currency: string;
  category: string;
  paymentMethod?: string;
  rawText: string;
  overallConfidence: number;
  parsingStrategy: string;
}

export interface ParsedItem {
  name: string;
  price: number;
  quantity: number;
  confidence: number;
  lineNumber: number;
}

export class EnhancedReceiptParser {
  private static instance: EnhancedReceiptParser;

  // Known merchant patterns (expand this as you see more receipts)
  private readonly MERCHANT_PATTERNS = [
    { pattern: /walmart/i, name: 'Walmart', category: 'groceries' },
    { pattern: /target/i, name: 'Target', category: 'shopping' },
    { pattern: /kroger/i, name: 'Kroger', category: 'groceries' },
    { pattern: /safeway/i, name: 'Safeway', category: 'groceries' },
    { pattern: /costco/i, name: 'Costco', category: 'groceries' },
    { pattern: /whole\s*foods/i, name: 'Whole Foods', category: 'groceries' },
    { pattern: /trader\s*joe/i, name: "Trader Joe's", category: 'groceries' },
    { pattern: /cvs/i, name: 'CVS', category: 'healthcare' },
    { pattern: /walgreens/i, name: 'Walgreens', category: 'healthcare' },
    { pattern: /home\s*depot/i, name: 'Home Depot', category: 'shopping' },
    { pattern: /lowes/i, name: "Lowe's", category: 'shopping' },
    { pattern: /best\s*buy/i, name: 'Best Buy', category: 'electronics' },
    { pattern: /amazon/i, name: 'Amazon', category: 'shopping' },
    { pattern: /starbucks/i, name: 'Starbucks', category: 'food' },
    { pattern: /mcdonald/i, name: "McDonald's", category: 'food' },
    { pattern: /subway/i, name: 'Subway', category: 'food' },
    { pattern: /chipotle/i, name: 'Chipotle', category: 'food' },
    { pattern: /shell/i, name: 'Shell', category: 'transportation' },
    { pattern: /exxon/i, name: 'Exxon', category: 'transportation' },
    { pattern: /chevron/i, name: 'Chevron', category: 'transportation' },
    { pattern: /7\s*eleven/i, name: '7-Eleven', category: 'convenience' },
    { pattern: /7\s*11/i, name: '7-Eleven', category: 'convenience' },
  ];

  // Common receipt keywords for context
  private readonly STOP_WORDS = new Set([
    'total', 'subtotal', 'tax', 'tip', 'gratuity', 'cash', 'change', 'balance',
    'payment', 'card', 'visa', 'mastercard', 'amex', 'credit', 'debit',
    'thank', 'you', 'visit', 'again', 'store', 'manager', 'cashier',
    'phone', 'address', 'street', 'city', 'state', 'zip',
  ]);

  static getInstance(): EnhancedReceiptParser {
    if (!EnhancedReceiptParser.instance) {
      EnhancedReceiptParser.instance = new EnhancedReceiptParser();
    }
    return EnhancedReceiptParser.instance;
  }

  /**
   * Main parsing function - tries multiple strategies
   */
  async parseReceipt(text: string): Promise<ParsedReceipt> {
    console.log('🔍 [Parser] Starting receipt analysis...');
    console.log(`   Text length: ${text.length} characters`);

    const lines = this.preprocessText(text);
    console.log(`   Lines: ${lines.length}`);

    // Strategy 1: Template matching (if merchant recognized)
    const merchant = this.extractMerchant(lines);
    console.log(`   Merchant: "${merchant.name}" (${merchant.confidence}%)`);

    // Strategy 2: Extract financial data
    const financial = this.extractFinancialData(lines);
    console.log(`   Total: $${financial.total} (${financial.confidence}%)`);

    // Strategy 3: Extract date
    const date = this.extractDate(lines);
    console.log(`   Date: ${format(date.value, 'yyyy-MM-dd')} (${date.confidence}%)`);

    // Strategy 4: Extract items
    const items = this.extractItems(lines, financial.total);
    console.log(`   Items: ${items.length} found`);

    // Strategy 5: Detect category
    const category = this.detectCategory(merchant.name, items);
    console.log(`   Category: ${category}`);

    // Strategy 6: Extract payment method
    const paymentMethod = this.extractPaymentMethod(lines);
    if (paymentMethod) {
      console.log(`   Payment: ${paymentMethod}`);
    }

    // Calculate overall confidence
    const overallConfidence = Math.round(
      (merchant.confidence * 0.3) +
      (financial.confidence * 0.4) +
      (date.confidence * 0.1) +
      (items.length > 0 ? 80 : 40) * 0.2
    );

    const result: ParsedReceipt = {
      merchant: merchant.name,
      merchantConfidence: merchant.confidence,
      date: date.value,
      dateConfidence: date.confidence,
      items,
      subtotal: financial.subtotal,
      tax: financial.tax,
      tip: financial.tip,
      total: financial.total,
      totalConfidence: financial.confidence,
      currency: 'USD', // TODO: Multi-currency detection
      category,
      paymentMethod,
      rawText: text,
      overallConfidence,
      parsingStrategy: merchant.confidence > 80 ? 'template' : 'pattern',
    };

    console.log(`✅ [Parser] Complete - ${overallConfidence}% confidence`);
    return result;
  }

  /**
   * Preprocess text - clean and normalize
   */
  private preprocessText(text: string): string[] {
    return text
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      // Remove excessive spaces
      .map(line => line.replace(/\s+/g, ' '))
      // Fix common OCR errors
      .map(line => this.fixCommonOCRErrors(line));
  }

  /**
   * Fix common OCR errors
   */
  private fixCommonOCRErrors(text: string): string {
    return text
      // Fix dollar sign detection
      .replace(/\$\s+/g, '$')
      .replace(/[sS]\s+/g, '$')
      // Fix decimal points
      .replace(/(\d)\s*[.]\s*(\d{2})/g, '$1.$2')
      // Fix common letter/number confusion
      .replace(/[oO](?=\d)/g, '0')
      .replace(/[lI\|](?=\d)/g, '1')
      .replace(/[S](?=\d)/g, '5')
      // Fix TOTAL variations
      .replace(/T[O0]TAL/gi, 'TOTAL')
      .replace(/T[O0]T[A4]L/gi, 'TOTAL')
      // Fix TAX variations
      .replace(/T[A4]X/gi, 'TAX')
      .replace(/T[A4]X\d+/gi, 'TAX');
  }

  /**
   * Extract merchant name
   */
  private extractMerchant(lines: string[]): { name: string; confidence: number } {
    // Try known patterns first
    for (const line of lines.slice(0, 10)) { // Check first 10 lines
      for (const pattern of this.MERCHANT_PATTERNS) {
        if (pattern.pattern.test(line)) {
          return {
            name: pattern.name,
            confidence: 95,
          };
        }
      }
    }

    // Fallback: Use first substantial line
    for (const line of lines.slice(0, 5)) {
      if (line.length >= 3 && line.length <= 50 && !this.containsPrice(line)) {
        return {
          name: this.capitalizeWords(line),
          confidence: 60,
        };
      }
    }

    return {
      name: 'Unknown Store',
      confidence: 20,
    };
  }

  /**
   * Extract financial data (total, subtotal, tax, tip)
   */
  private extractFinancialData(lines: string[]): {
    subtotal: number;
    tax: number;
    tip: number;
    total: number;
    confidence: number;
  } {
    let subtotal = 0;
    let tax = 0;
    let tip = 0;
    let total = 0;
    let foundTotal = false;

    // Look for financial keywords
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].toLowerCase();
      const nextLine = i + 1 < lines.length ? lines[i + 1] : '';

      // Extract TOTAL
      if (line.match(/^total\s*due\s*$/i) || line.match(/^total\s*due\s*:/i) ||
          line.match(/^total\s*$/i) || line.match(/^total\s*:/i)) {
        const amount = this.extractAmount(line + ' ' + nextLine);
        if (amount > 0) {
          total = amount;
          foundTotal = true;
        }
      }

      // Extract SUBTOTAL
      if (line.match(/^subtotal/i)) {
        const amount = this.extractAmount(line + ' ' + nextLine);
        if (amount > 0) subtotal = amount;
      }

      // Extract TAX
      if (line.match(/^tax/i)) {
        const amount = this.extractAmount(line + ' ' + nextLine);
        if (amount > 0) tax = amount;
      }

      // Extract TIP
      if (line.match(/^tip/i) || line.match(/^gratuity/i)) {
        const amount = this.extractAmount(line + ' ' + nextLine);
        if (amount > 0) tip = amount;
      }
    }

    // Calculate missing values
    if (subtotal === 0 && total > 0) {
      subtotal = total - tax - tip;
    }
    if (total === 0 && subtotal > 0) {
      total = subtotal + tax + tip;
    }

    const confidence = foundTotal ? 85 : (subtotal > 0 ? 65 : 40);

    return { subtotal, tax, tip, total, confidence };
  }

  /**
   * Extract amount from text
   */
  private extractAmount(text: string): number {
    // Look for dollar amounts: $12.34, 12.34, $12,34, etc.
    const patterns = [
      /\$\s*(\d+[.,]\d{2})/,
      /(\d+[.,]\d{2})\s*$/,
      /^(\d+[.,]\d{2})/,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        const amount = match[1].replace(',', '.');
        return parseFloat(amount);
      }
    }

    return 0;
  }

  /**
   * Extract date from text
   */
  private extractDate(lines: string[]): { value: Date; confidence: number } {
    const patterns = [
      // MM/DD/YY with time (Walmart format: "10/03/25 17:23:49")
      /(\d{1,2}\/\d{1,2}\/\d{2})\s+\d{1,2}:\d{2}:\d{2}/,
      // MM/DD/YY or MM/DD/YYYY with time
      /(\d{1,2}\/\d{1,2}\/\d{2,4})\s+\d{1,2}:\d{2}/,
      // MM/DD/YY or MM/DD/YYYY
      /(\d{1,2}\/\d{1,2}\/\d{2,4})/,
      // YYYY-MM-DD
      /(\d{4}-\d{1,2}-\d{1,2})/,
      // Month DD, YYYY
      /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},?\s+\d{4}/i,
    ];

    for (const line of lines) {
      for (const pattern of patterns) {
        const match = line.match(pattern);
        if (match) {
          try {
            let dateStr = match[1];
            
            // Handle MM/DD/YY format (Walmart uses 2-digit years)
            if (dateStr.includes('/')) {
              const [month, day, year] = dateStr.split('/');
              const fullYear = year.length === 2 ? `20${year}` : year;
              const date = parse(`${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`, 'yyyy-MM-dd', new Date());
              
              if (isValid(date)) {
                return { value: date, confidence: 95 };
              }
            }
            
            // Try parsing directly
            const date = new Date(dateStr);
            if (isValid(date)) {
              return { value: date, confidence: 85 };
            }
          } catch (error) {
            // Continue trying other patterns
          }
        }
      }
    }

    // Default to today
    return {
      value: new Date(),
      confidence: 30,
    };
  }

  /**
   * Extract individual items
   */
  private extractItems(lines: string[], total: number): ParsedItem[] {
    const items: ParsedItem[] = [];
    let inItemsSection = false;
    let itemCount = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].toLowerCase();
      const originalLine = lines[i];

      // Detect start of items section - Walmart specific patterns
      if (line.includes('items') || line.includes('qty') || line.includes('quantity') || 
          line.includes('# items sold') || line.includes('itemized') ||
          // Look for product codes (Walmart uses long numeric codes)
          /^\d{12,15}\s+[A-Z]/.test(originalLine) ||
          // 7-Eleven patterns: "1 Item Name: $X.XX"
          /^\d+\s+[A-Z].*:\s*\$?\d+\.\d{2}/.test(originalLine)) {
        inItemsSection = true;
        continue;
      }

      // Detect end of items section
      if (line.match(/^(subtotal|total|tax|tip|cash|change|thank|you|visit)/i)) {
        inItemsSection = false;
        break;
      }

      // Skip non-item lines
      if (line.length < 3 || this.isStopWord(line)) {
        continue;
      }

      // Walmart-specific item patterns:
      // 1. "BROC CROWNS" with price "1.28 R"
      // 2. "MUSHROOMS" with price "1.97 R" 
      // 3. "TOMATO ROMA" with price "1.47 R"
      
      // Look for items with prices ending in "R" (Walmart format)
      const walmartItemMatch = originalLine.match(/^([A-Z\s]+?)\s+(\d+\.\d{2})\s*R?\s*$/i);
      if (walmartItemMatch) {
        const name = walmartItemMatch[1].trim();
        const price = parseFloat(walmartItemMatch[2]);
        
        if (price > 0 && price < total * 0.8 && name.length >= 2) {
          items.push({
            name: this.capitalizeWords(name),
            price,
            quantity: 1,
            confidence: 85,
            lineNumber: i,
          });
          itemCount++;
          continue;
        }
      }

      // 7-Eleven specific item patterns:
      // 1. "1 Crsnt Bcn Egg Chs: $4.49"
      // 2. "1 Kinder Bueno Std 1.5z: $2.49"
      // 3. "1 LY$1 Kn B&KChSS: -$1.49" (discount)
      // 4. "2 7-S Water 1L: $4.18"
      // 5. "1 PROMO 7S 1L 2 X: -$1.68" (promotion)
      
      // Look for 7-Eleven format: "1 Item Name: $X.XX"
      const sevenElevenItemMatch = originalLine.match(/^(\d+)\s+([A-Z\s\&\-\.]+?)\s*:\s*\$?(-?\d+\.\d{2})\s*$/i);
      if (sevenElevenItemMatch) {
        const quantity = parseInt(sevenElevenItemMatch[1]);
        const name = sevenElevenItemMatch[2].trim();
        const price = parseFloat(sevenElevenItemMatch[3]);
        
        if (name.length >= 2 && Math.abs(price) < total * 0.8) {
          items.push({
            name: this.capitalizeWords(name),
            price: Math.abs(price), // Store absolute value for discounts
            quantity,
            confidence: 90,
            lineNumber: i,
          });
          itemCount++;
          continue;
        }
      }

      // Look for items with weight/quantity patterns
      // "0.700 lb. @ 1 lb. /1.83" or "1.600 lb. @ 1 lb. /0.92"
      const weightMatch = originalLine.match(/^([A-Z\s]+?)\s+(\d+\.\d{3})\s+lb\.\s+@\s+\d+\s+lb\.\s+\/\d+\.\d{2}\s+(\d+\.\d{2})\s*R?\s*$/i);
      if (weightMatch) {
        const name = weightMatch[1].trim();
        const price = parseFloat(weightMatch[3]);
        
        if (price > 0 && price < total * 0.8 && name.length >= 2) {
          items.push({
            name: this.capitalizeWords(name),
            price,
            quantity: 1,
            confidence: 90,
            lineNumber: i,
          });
          itemCount++;
          continue;
        }
      }

      // Generic item extraction (fallback)
      const price = this.extractAmount(lines[i]);
      if (price > 0 && price < total * 0.8) {
        // Extract item name (everything before the price)
        const name = lines[i]
          .replace(/\$?\d+[.,]\d{2}\s*[A-Z]?\s*$/i, '')
          .replace(/\d+\s*x\s*/i, '')
          .replace(/\d+\.\d{3}\s+lb\.\s+@\s+\d+\s+lb\.\s+\/\d+\.\d{2}/i, '') // Remove weight info
          .trim();

        if (name.length >= 2 && !this.isStopWord(name)) {
          items.push({
            name: this.capitalizeWords(name),
            price,
            quantity: 1,
            confidence: 75,
            lineNumber: i,
          });
          itemCount++;
        }
      }
    }

    console.log(`   Found ${itemCount} items`);
    return items;
  }

  /**
   * Detect category from merchant or items
   */
  private detectCategory(merchant: string, items: ParsedItem[]): string {
    // Check merchant patterns
    for (const pattern of this.MERCHANT_PATTERNS) {
      if (pattern.pattern.test(merchant)) {
        return pattern.category;
      }
    }

    // Check item names
    const itemText = items.map(i => i.name.toLowerCase()).join(' ');
    
    if (itemText.match(/organic|produce|vegetable|fruit|milk|bread|eggs/)) {
      return 'groceries';
    }
    if (itemText.match(/burger|pizza|sandwich|fries|drink|soda/)) {
      return 'food';
    }
    if (itemText.match(/gas|fuel|diesel/)) {
      return 'transportation';
    }
    if (itemText.match(/medicine|vitamin|pharmacy/)) {
      return 'healthcare';
    }

    return 'other';
  }

  /**
   * Extract payment method
   */
  private extractPaymentMethod(lines: string[]): string | undefined {
    for (const line of lines) {
      const lower = line.toLowerCase();
      
      if (lower.match(/visa.*\d{4}/i)) return 'Visa';
      if (lower.match(/mastercard.*\d{4}/i)) return 'Mastercard';
      if (lower.match(/amex.*\d{4}/i)) return 'American Express';
      if (lower.match(/discover.*\d{4}/i)) return 'Discover';
      if (lower.includes('cash')) return 'Cash';
    }
    
    return undefined;
  }

  /**
   * Helper: Check if line contains a price
   */
  private containsPrice(text: string): boolean {
    return /\$?\d+[.,]\d{2}/.test(text);
  }

  /**
   * Helper: Check if word is a stop word
   */
  private isStopWord(text: string): boolean {
    const lower = text.toLowerCase();
    return Array.from(this.STOP_WORDS).some(word => lower.includes(word));
  }

  /**
   * Helper: Capitalize words properly
   */
  private capitalizeWords(text: string): string {
    return text
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  /**
   * Validate parsed data
   */
  validateParsedData(data: ParsedReceipt): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!data.merchant || data.merchant === 'Unknown Store') {
      errors.push('Merchant name not found');
    }

    if (data.total <= 0) {
      errors.push('Total amount not found or invalid');
    }

    if (data.overallConfidence < 50) {
      errors.push('Low confidence in parsed data');
    }

    // Validate math
    const calculatedTotal = data.subtotal + data.tax + data.tip;
    if (Math.abs(calculatedTotal - data.total) > 0.5 && data.total > 0) {
      errors.push(`Math doesn't add up (${calculatedTotal.toFixed(2)} vs ${data.total.toFixed(2)})`);
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}

export default EnhancedReceiptParser;

