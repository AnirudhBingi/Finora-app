/**
 * Centralized Input Validation Utility
 * 
 * Provides comprehensive input validation and sanitization for security.
 * Prevents injection attacks, XSS, and invalid data.
 * 
 * @module utils/inputValidation
 */

/**
 * Validation result
 */
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  sanitized?: any;
}

/**
 * Sanitize string input to prevent XSS
 */
export function sanitizeString(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  
  // Remove potentially dangerous characters
  return input
    .replace(/[<>]/g, '') // Remove < and >
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers (onclick=, onerror=, etc.)
    .trim();
}

/**
 * Sanitize HTML content (for user-generated content that needs HTML)
 */
export function sanitizeHTML(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  
  // Basic HTML sanitization - remove script tags and dangerous attributes
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove script tags
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '') // Remove event handlers
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .trim();
}

/**
 * Validate email format
 */
export function validateEmail(email: string): boolean {
  if (!email || typeof email !== 'string') {
    return false;
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

/**
 * Validate URL format
 */
export function validateURL(url: string): boolean {
  if (!url || typeof url !== 'string') {
    return false;
  }
  
  try {
    const parsed = new URL(url);
    // Only allow http and https protocols
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Validate and sanitize string input
 */
export function validateString(
  input: any,
  options: {
    required?: boolean;
    minLength?: number;
    maxLength?: number;
    pattern?: RegExp;
    sanitize?: boolean;
  } = {}
): ValidationResult {
  const errors: string[] = [];
  const {
    required = false,
    minLength,
    maxLength,
    pattern,
    sanitize: shouldSanitize = true,
  } = options;

  // Check if required
  if (required && (!input || (typeof input === 'string' && input.trim().length === 0))) {
    errors.push('This field is required');
    return { isValid: false, errors };
  }

  // If not required and empty, return valid
  if (!input || (typeof input === 'string' && input.trim().length === 0)) {
    return { isValid: true, errors: [], sanitized: '' };
  }

  // Type check
  if (typeof input !== 'string') {
    errors.push('Input must be a string');
    return { isValid: false, errors };
  }

  // Sanitize
  let sanitized = shouldSanitize ? sanitizeString(input) : input.trim();

  // Length validation
  if (minLength !== undefined && sanitized.length < minLength) {
    errors.push(`Must be at least ${minLength} characters`);
  }
  if (maxLength !== undefined && sanitized.length > maxLength) {
    errors.push(`Must be no more than ${maxLength} characters`);
  }

  // Pattern validation
  if (pattern && !pattern.test(sanitized)) {
    errors.push('Invalid format');
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitized: errors.length === 0 ? sanitized : undefined,
  };
}

/**
 * Validate and sanitize number input
 */
export function validateNumber(
  input: any,
  options: {
    required?: boolean;
    min?: number;
    max?: number;
    integer?: boolean;
  } = {}
): ValidationResult {
  const errors: string[] = [];
  const { required = false, min, max, integer = false } = options;

  // Check if required
  if (required && (input === null || input === undefined || input === '')) {
    errors.push('This field is required');
    return { isValid: false, errors };
  }

  // If not required and empty, return valid
  if (input === null || input === undefined || input === '') {
    return { isValid: true, errors: [], sanitized: undefined };
  }

  // Convert to number
  const num = typeof input === 'string' ? parseFloat(input) : Number(input);

  // Check if valid number
  if (isNaN(num) || !isFinite(num)) {
    errors.push('Must be a valid number');
    return { isValid: false, errors };
  }

  // Integer check
  if (integer && !Number.isInteger(num)) {
    errors.push('Must be an integer');
  }

  // Range validation
  if (min !== undefined && num < min) {
    errors.push(`Must be at least ${min}`);
  }
  if (max !== undefined && num > max) {
    errors.push(`Must be no more than ${max}`);
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitized: errors.length === 0 ? (integer ? Math.floor(num) : num) : undefined,
  };
}

/**
 * Validate and sanitize array input
 */
export function validateArray<T>(
  input: any,
  options: {
    required?: boolean;
    minLength?: number;
    maxLength?: number;
    itemValidator?: (item: any) => ValidationResult;
  } = {}
): ValidationResult {
  const errors: string[] = [];
  const { required = false, minLength, maxLength, itemValidator } = options;

  // Check if required
  if (required && (!Array.isArray(input) || input.length === 0)) {
    errors.push('This field is required');
    return { isValid: false, errors };
  }

  // If not required and empty, return valid
  if (!Array.isArray(input) || input.length === 0) {
    return { isValid: true, errors: [], sanitized: [] };
  }

  // Length validation
  if (minLength !== undefined && input.length < minLength) {
    errors.push(`Must have at least ${minLength} items`);
  }
  if (maxLength !== undefined && input.length > maxLength) {
    errors.push(`Must have no more than ${maxLength} items`);
  }

  // Item validation
  let sanitized: T[] = [];
  if (itemValidator) {
    for (let i = 0; i < input.length; i++) {
      const itemResult = itemValidator(input[i]);
      if (!itemResult.isValid) {
        errors.push(`Item ${i + 1}: ${itemResult.errors.join(', ')}`);
      } else if (itemResult.sanitized !== undefined) {
        sanitized.push(itemResult.sanitized);
      } else {
        sanitized.push(input[i]);
      }
    }
  } else {
    sanitized = input;
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitized: errors.length === 0 ? sanitized : undefined,
  };
}

/**
 * Validate expense input
 */
export function validateExpenseInput(data: {
  title?: any;
  amount?: any;
  paidBy?: any;
  splitBetween?: any;
}): ValidationResult {
  const errors: string[] = [];

  // Title validation
  const titleResult = validateString(data.title, {
    required: true,
    minLength: 1,
    maxLength: 200,
  });
  if (!titleResult.isValid) {
    errors.push(`Title: ${titleResult.errors.join(', ')}`);
  }

  // Amount validation
  const amountResult = validateNumber(data.amount, {
    required: true,
    min: 0.01,
    max: 1000000,
  });
  if (!amountResult.isValid) {
    errors.push(`Amount: ${amountResult.errors.join(', ')}`);
  }

  // PaidBy validation
  const paidByResult = validateString(data.paidBy, {
    required: true,
    minLength: 1,
  });
  if (!paidByResult.isValid) {
    errors.push(`Paid By: ${paidByResult.errors.join(', ')}`);
  }

  // SplitBetween validation
  const splitBetweenResult = validateArray(data.splitBetween, {
    required: true,
    minLength: 1,
    itemValidator: (item) => validateString(item, { required: true, minLength: 1 }),
  });
  if (!splitBetweenResult.isValid) {
    errors.push(`Split Between: ${splitBetweenResult.errors.join(', ')}`);
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitized: errors.length === 0
      ? {
          title: titleResult.sanitized,
          amount: amountResult.sanitized,
          paidBy: paidByResult.sanitized,
          splitBetween: splitBetweenResult.sanitized,
        }
      : undefined,
  };
}

/**
 * Validate user input (for profile updates, etc.)
 */
export function validateUserInput(data: {
  name?: any;
  email?: any;
  bio?: any;
}): ValidationResult {
  const errors: string[] = [];

  // Name validation
  if (data.name !== undefined) {
    const nameResult = validateString(data.name, {
      minLength: 1,
      maxLength: 100,
    });
    if (!nameResult.isValid) {
      errors.push(`Name: ${nameResult.errors.join(', ')}`);
    }
  }

  // Email validation
  if (data.email !== undefined) {
    if (!validateEmail(data.email)) {
      errors.push('Email: Invalid email format');
    }
  }

  // Bio validation
  if (data.bio !== undefined) {
    const bioResult = validateString(data.bio, {
      maxLength: 1000,
      sanitize: true,
    });
    if (!bioResult.isValid) {
      errors.push(`Bio: ${bioResult.errors.join(', ')}`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Sanitize object recursively (for nested objects)
 */
export function sanitizeObject<T extends Record<string, any>>(obj: T): T {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return obj;
  }

  const sanitized = {} as T;
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key as keyof T] = sanitizeString(value) as T[keyof T];
    } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      sanitized[key as keyof T] = sanitizeObject(value) as T[keyof T];
    } else {
      sanitized[key as keyof T] = value;
    }
  }
  return sanitized;
}

