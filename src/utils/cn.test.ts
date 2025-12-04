import { describe, it, expect } from '@jest/globals';
import { cn } from './cn';

describe('cn utility function', () => {
  it('should combine class names correctly', () => {
    expect(cn('class1', 'class2')).toBe('class1 class2');
  });

  it('should handle conditional classes', () => {
    expect(cn('base', true && 'conditional', false && 'hidden')).toBe('base conditional');
  });

  it('should handle undefined and null values', () => {
    expect(cn('base', undefined, null, 'valid')).toBe('base valid');
  });

  it('should handle empty strings', () => {
    expect(cn('base', '', 'valid')).toBe('base valid');
  });

  it('should handle mixed types', () => {
    expect(cn('base', 'class1', true && 'class2', false && 'class3')).toBe('base class1 class2');
  });

  it('should return empty string for no arguments', () => {
    expect(cn()).toBe('');
  });

  it('should handle single class', () => {
    expect(cn('single')).toBe('single');
  });

  it('should filter out falsy values', () => {
    expect(cn('base', 0 as any, false as any, null as any)).toBe('base');
  });
});
