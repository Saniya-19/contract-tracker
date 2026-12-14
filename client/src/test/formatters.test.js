import { describe, expect, test } from 'vitest';
import { formatCurrency, formatDate } from '../utils/formatters';

describe('formatters', () => {
  test('formatCurrency formats INR amounts in en-IN locale', () => {
    expect(formatCurrency(75000)).toBe('₹75,000');
    expect(formatCurrency(1234567)).toBe('₹12,34,567');
    expect(formatCurrency(1500.5)).toBe('₹1,500.50');
    expect(formatCurrency(null)).toBe('₹0');
    expect(formatCurrency(Number.NaN)).toBe('₹0');
  });

  test('formatDate formats valid dates and falls back to em-dash on invalid input', () => {
    const formatted = formatDate('2026-12-15T00:00:00.000Z');
    expect(formatted).toMatch(/15/);
    expect(formatted).toMatch(/Dec/);
    expect(formatted).toMatch(/2026/);

    expect(formatDate(null)).toBe('—');
    expect(formatDate('not-a-date')).toBe('—');
  });
});
