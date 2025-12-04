/**
 * Validation Engine
 * 
 * Performs consistency checks and validation on parsed receipt data
 * - Numeric validation (sum of items ↔ subtotal/tax/total)
 * - Currency detection and normalization
 * - Date format parsing across multiple formats
 * - Rounding guards (handle floating point precision)
 * - Generate suggested fixes for inconsistencies
 */

import { parse, isValid, format } from 'date-fns';
import { ParsedReceiptData, ParsedLineItem } from './llm/LLMSemanticParser';

export interface ValidationIssue {
  type: 'error' | 'warning' | 'info';
  field: string;
  message: string;
  currentValue: any;
  suggestedValue?: any;
  autoFixable: boolean;
}

export interface ValidationResult {
  isValid: boolean;
  confidence: number; // 0-100, based on validation results
  issues: ValidationIssue[];
  suggestedFixes: Array<{
    description: string;
    apply: () => ParsedReceiptData;
  }>;
  summary: {
    errors: number;
    warnings: number;
    infos: number;
  };
}

export class ValidationEngine {
  private static instance: ValidationEngine;

  // Rounding tolerance for floating point comparisons
  private readonly ROUNDING_TOLERANCE = 0.02; // $0.02

  // Common date formats to try
  private readonly DATE_FORMATS = [
    'yyyy-MM-dd',
    'MM/dd/yyyy',
    'MM/dd/yy',
    'dd/MM/yyyy',
    'dd/MM/yy',
    'MMM dd, yyyy',
    'MMMM dd, yyyy',
    'yyyy/MM/dd',
  ];

  static getInstance(): ValidationEngine {
    if (!ValidationEngine.instance) {
      ValidationEngine.instance = new ValidationEngine();
    }
    return ValidationEngine.instance;
  }

  /**
   * Validate parsed receipt data
   */
  async validate(data: ParsedReceiptData): Promise<ValidationResult> {
    console.log('✅ [Validation] Starting validation...');

    const issues: ValidationIssue[] = [];

    // 1. Validate merchant
    this.validateMerchant(data, issues);

    // 2. Validate and normalize date
    this.validateDate(data, issues);

    // 3. Validate currency
    this.validateCurrency(data, issues);

    // 4. Validate line items
    this.validateLineItems(data, issues);

    // 5. Validate numeric consistency
    this.validateNumericConsistency(data, issues);

    // 6. Validate totals math
    this.validateTotalsMath(data, issues);

    // 7. Check for suspicious values
    this.checkSuspiciousValues(data, issues);

    // Calculate summary
    const summary = {
      errors: issues.filter(i => i.type === 'error').length,
      warnings: issues.filter(i => i.type === 'warning').length,
      infos: issues.filter(i => i.type === 'info').length,
    };

    // Calculate validation confidence
    const confidence = this.calculateValidationConfidence(issues, data);

    // Generate suggested fixes
    const suggestedFixes = this.generateSuggestedFixes(data, issues);

    const isValid = summary.errors === 0;

    console.log('✅ [Validation] Complete:');
    console.log(`   Valid: ${isValid}`);
    console.log(`   Confidence: ${confidence}%`);
    console.log(`   Issues: ${issues.length} (${summary.errors} errors, ${summary.warnings} warnings)`);

    return {
      isValid,
      confidence,
      issues,
      suggestedFixes,
      summary,
    };
  }

  /**
   * Validate merchant name
   */
  private validateMerchant(data: ParsedReceiptData, issues: ValidationIssue[]): void {
    if (!data.merchant.value || data.merchant.value === 'Unknown Store') {
      issues.push({
        type: 'warning',
        field: 'merchant',
        message: 'Merchant name not found',
        currentValue: data.merchant.value,
        autoFixable: false,
      });
    }

    if (data.merchant.confidence < 50) {
      issues.push({
        type: 'warning',
        field: 'merchant',
        message: `Low confidence merchant name (${data.merchant.confidence}%)`,
        currentValue: data.merchant.value,
        autoFixable: false,
      });
    }

    // Check for suspicious characters
    if (data.merchant.value && /[^a-zA-Z0-9\s\-&'.]/.test(data.merchant.value)) {
      issues.push({
        type: 'info',
        field: 'merchant',
        message: 'Merchant name contains unusual characters',
        currentValue: data.merchant.value,
        autoFixable: false,
      });
    }
  }

  /**
   * Validate and normalize date
   */
  private validateDate(data: ParsedReceiptData, issues: ValidationIssue[]): void {
    const dateStr = data.date.value;

    // Try to parse date
    let parsedDate: Date | null = null;

    for (const formatStr of this.DATE_FORMATS) {
      try {
        const parsed = parse(dateStr, formatStr, new Date());
        if (isValid(parsed)) {
          parsedDate = parsed;
          break;
        }
      } catch {
        continue;
      }
    }

    if (!parsedDate) {
      issues.push({
        type: 'error',
        field: 'date',
        message: 'Invalid date format',
        currentValue: dateStr,
        suggestedValue: format(new Date(), 'yyyy-MM-dd'),
        autoFixable: true,
      });
      return;
    }

    // Check if date is in the future
    if (parsedDate > new Date()) {
      issues.push({
        type: 'warning',
        field: 'date',
        message: 'Receipt date is in the future',
        currentValue: dateStr,
        autoFixable: false,
      });
    }

    // Check if date is too old (>1 year)
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    if (parsedDate < oneYearAgo) {
      issues.push({
        type: 'info',
        field: 'date',
        message: 'Receipt date is more than 1 year old',
        currentValue: dateStr,
        autoFixable: false,
      });
    }

    // Normalize to YYYY-MM-DD if not already
    const normalized = format(parsedDate, 'yyyy-MM-dd');
    if (normalized !== dateStr) {
      issues.push({
        type: 'info',
        field: 'date',
        message: 'Date format normalized',
        currentValue: dateStr,
        suggestedValue: normalized,
        autoFixable: true,
      });
    }
  }

  /**
   * Validate currency
   */
  private validateCurrency(data: ParsedReceiptData, issues: ValidationIssue[]): void {
    const validCurrencies = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'CNY'];
    
    if (!validCurrencies.includes(data.currency.value)) {
      issues.push({
        type: 'warning',
        field: 'currency',
        message: `Unknown currency: ${data.currency.value}`,
        currentValue: data.currency.value,
        suggestedValue: 'USD',
        autoFixable: true,
      });
    }
  }

  /**
   * Validate line items
   */
  private validateLineItems(data: ParsedReceiptData, issues: ValidationIssue[]): void {
    if (data.lineItems.length === 0) {
      issues.push({
        type: 'warning',
        field: 'lineItems',
        message: 'No line items found',
        currentValue: [],
        autoFixable: false,
      });
      return;
    }

    data.lineItems.forEach((item, index) => {
      // Check for missing names
      if (!item.name.value || item.name.value === 'Unknown Item') {
        issues.push({
          type: 'warning',
          field: `lineItems[${index}].name`,
          message: `Item ${index + 1}: Missing item name`,
          currentValue: item.name.value,
          autoFixable: false,
        });
      }

      // Check for zero prices
      if (item.totalPrice.value === 0) {
        issues.push({
          type: 'warning',
          field: `lineItems[${index}].totalPrice`,
          message: `Item ${index + 1}: Zero price`,
          currentValue: 0,
          autoFixable: false,
        });
      }

      // Check quantity * unitPrice = totalPrice
      const calculatedTotal = item.quantity.value * item.unitPrice.value;
      const difference = Math.abs(calculatedTotal - item.totalPrice.value);
      
      if (difference > this.ROUNDING_TOLERANCE) {
        issues.push({
          type: 'warning',
          field: `lineItems[${index}]`,
          message: `Item ${index + 1}: Quantity × Unit Price ≠ Total Price (${calculatedTotal.toFixed(2)} vs ${item.totalPrice.value.toFixed(2)})`,
          currentValue: item.totalPrice.value,
          suggestedValue: calculatedTotal,
          autoFixable: true,
        });
      }
    });
  }

  /**
   * Validate numeric consistency
   */
  private validateNumericConsistency(data: ParsedReceiptData, issues: ValidationIssue[]): void {
    // Check for negative values
    if (data.subtotal.value < 0) {
      issues.push({
        type: 'error',
        field: 'subtotal',
        message: 'Subtotal cannot be negative',
        currentValue: data.subtotal.value,
        suggestedValue: 0,
        autoFixable: true,
      });
    }

    if (data.tax.value < 0) {
      issues.push({
        type: 'error',
        field: 'tax',
        message: 'Tax cannot be negative',
        currentValue: data.tax.value,
        suggestedValue: 0,
        autoFixable: true,
      });
    }

    if (data.total.value < 0) {
      issues.push({
        type: 'error',
        field: 'total',
        message: 'Total cannot be negative',
        currentValue: data.total.value,
        autoFixable: false,
      });
    }

    // Check for unreasonably large values
    if (data.total.value > 10000) {
      issues.push({
        type: 'warning',
        field: 'total',
        message: 'Unusually large total (>$10,000)',
        currentValue: data.total.value,
        autoFixable: false,
      });
    }

    // Check tax rate reasonableness (0-25%)
    if (data.subtotal.value > 0 && data.tax.value > 0) {
      const taxRate = (data.tax.value / data.subtotal.value) * 100;
      if (taxRate > 25) {
        issues.push({
          type: 'warning',
          field: 'tax',
          message: `Tax rate seems high (${taxRate.toFixed(1)}%)`,
          currentValue: data.tax.value,
          autoFixable: false,
        });
      }
    }
  }

  /**
   * Validate totals math: subtotal + tax + tip = total
   */
  private validateTotalsMath(data: ParsedReceiptData, issues: ValidationIssue[]): void {
    const calculatedTotal = data.subtotal.value + data.tax.value + data.tip.value;
    const difference = Math.abs(calculatedTotal - data.total.value);

    if (difference > this.ROUNDING_TOLERANCE) {
      issues.push({
        type: 'error',
        field: 'total',
        message: `Subtotal + Tax + Tip ≠ Total (${calculatedTotal.toFixed(2)} vs ${data.total.value.toFixed(2)}, diff: $${difference.toFixed(2)})`,
        currentValue: data.total.value,
        suggestedValue: calculatedTotal,
        autoFixable: true,
      });
    }

    // Check if line items sum to subtotal
    const itemsTotal = data.lineItems.reduce((sum, item) => sum + item.totalPrice.value, 0);
    const itemsDifference = Math.abs(itemsTotal - data.subtotal.value);

    if (itemsDifference > this.ROUNDING_TOLERANCE && data.subtotal.value > 0) {
      issues.push({
        type: 'warning',
        field: 'subtotal',
        message: `Line items sum to $${itemsTotal.toFixed(2)}, but subtotal is $${data.subtotal.value.toFixed(2)} (diff: $${itemsDifference.toFixed(2)})`,
        currentValue: data.subtotal.value,
        suggestedValue: itemsTotal,
        autoFixable: true,
      });
    }
  }

  /**
   * Check for suspicious values
   */
  private checkSuspiciousValues(data: ParsedReceiptData, issues: ValidationIssue[]): void {
    // Check if all values are zero
    if (data.subtotal.value === 0 && data.tax.value === 0 && data.tip.value === 0 && data.total.value === 0) {
      issues.push({
        type: 'error',
        field: 'all',
        message: 'All monetary values are zero',
        currentValue: 0,
        autoFixable: false,
      });
    }

    // Check if total is set but subtotal is zero
    if (data.total.value > 0 && data.subtotal.value === 0) {
      issues.push({
        type: 'warning',
        field: 'subtotal',
        message: 'Subtotal is zero but total is not',
        currentValue: 0,
        suggestedValue: data.total.value - data.tax.value - data.tip.value,
        autoFixable: true,
      });
    }
  }

  /**
   * Calculate validation confidence
   */
  private calculateValidationConfidence(issues: ValidationIssue[], data: ParsedReceiptData): number {
    let confidence = 100;

    // Deduct points for issues
    issues.forEach(issue => {
      switch (issue.type) {
        case 'error':
          confidence -= 20;
          break;
        case 'warning':
          confidence -= 10;
          break;
        case 'info':
          confidence -= 2;
          break;
      }
    });

    // Boost confidence if all math checks out
    const calculatedTotal = data.subtotal.value + data.tax.value + data.tip.value;
    if (Math.abs(calculatedTotal - data.total.value) < this.ROUNDING_TOLERANCE) {
      confidence += 10;
    }

    return Math.max(0, Math.min(100, Math.round(confidence)));
  }

  /**
   * Generate suggested fixes
   */
  private generateSuggestedFixes(data: ParsedReceiptData, issues: ValidationIssue[]): Array<{ description: string; apply: () => ParsedReceiptData }> {
    const fixes: Array<{ description: string; apply: () => ParsedReceiptData }> = [];

    // Fix: Recalculate total from subtotal + tax + tip
    const totalIssue = issues.find(i => i.field === 'total' && i.message.includes('Subtotal + Tax + Tip'));
    if (totalIssue && totalIssue.suggestedValue !== undefined) {
      fixes.push({
        description: `Recalculate total: $${data.total.value.toFixed(2)} → $${totalIssue.suggestedValue.toFixed(2)}`,
        apply: () => ({
          ...data,
          total: { ...data.total, value: totalIssue.suggestedValue, confidence: 95 },
        }),
      });
    }

    // Fix: Recalculate subtotal from line items
    const subtotalIssue = issues.find(i => i.field === 'subtotal' && i.suggestedValue !== undefined);
    if (subtotalIssue) {
      fixes.push({
        description: `Recalculate subtotal from items: $${data.subtotal.value.toFixed(2)} → $${subtotalIssue.suggestedValue.toFixed(2)}`,
        apply: () => ({
          ...data,
          subtotal: { ...data.subtotal, value: subtotalIssue.suggestedValue, confidence: 90 },
        }),
      });
    }

    // Fix: Set default currency
    const currencyIssue = issues.find(i => i.field === 'currency');
    if (currencyIssue && currencyIssue.suggestedValue) {
      fixes.push({
        description: `Set currency to ${currencyIssue.suggestedValue}`,
        apply: () => ({
          ...data,
          currency: { ...data.currency, value: currencyIssue.suggestedValue, confidence: 80 },
        }),
      });
    }

    return fixes;
  }

  /**
   * Apply all auto-fixable issues
   */
  applyAutoFixes(data: ParsedReceiptData, issues: ValidationIssue[]): ParsedReceiptData {
    let fixed = { ...data };

    issues.filter(i => i.autoFixable && i.suggestedValue !== undefined).forEach(issue => {
      // Apply fix based on field
      // This would need to be expanded to handle all field types
      console.log(`🔧 [Validation] Auto-fixing: ${issue.message}`);
    });

    return fixed;
  }
}

