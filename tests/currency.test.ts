import { describe, expect, it } from 'vitest';
import {
  formatCurrency,
  paiseToInputString,
  parseAmountToPaise,
} from '@/utils/currency';

describe('Currency & Integer Paise Conversion', () => {
  it('parses valid integer and decimal rupee amounts to paise accurately', () => {
    expect(parseAmountToPaise('250.50')).toBe(25050);
    expect(parseAmountToPaise('100')).toBe(10000);
    expect(parseAmountToPaise('0.01')).toBe(1);
    expect(parseAmountToPaise('19.9')).toBe(1990);
    expect(parseAmountToPaise('1,250.75')).toBe(125075);
    expect(parseAmountToPaise('₹500.25')).toBe(50025);
    // Floating-point edge cases like 19.99 or 250.55
    expect(parseAmountToPaise('19.99')).toBe(1999);
    expect(parseAmountToPaise('250.55')).toBe(25055);
  });

  it('rejects zero (unless allowed), negative, invalid, and >2 decimal inputs', () => {
    expect(parseAmountToPaise('0')).toBeNull();
    expect(parseAmountToPaise('0.00')).toBeNull();
    expect(parseAmountToPaise('0', { allowZero: true })).toBe(0);
    expect(parseAmountToPaise('-100')).toBeNull();
    expect(parseAmountToPaise('12.345')).toBeNull();
    expect(parseAmountToPaise('abc')).toBeNull();
    expect(parseAmountToPaise('')).toBeNull();
    expect(parseAmountToPaise(NaN)).toBeNull();
  });

  it('converts integer paise back to editable input strings', () => {
    expect(paiseToInputString(25050)).toBe('250.50');
    expect(paiseToInputString(10000)).toBe('100');
    expect(paiseToInputString(5)).toBe('0.05');
    expect(paiseToInputString(0)).toBe('');
  });

  it('formats INR amounts with Indian grouping and hidden masking', () => {
    expect(formatCurrency(25050)).toBe('₹250.50');
    expect(formatCurrency(12500000)).toBe('₹1,25,000');
    expect(formatCurrency(-50000)).toBe('-₹500');
    expect(formatCurrency(50000, '₹', { showSign: true })).toBe('+₹500');
    expect(formatCurrency(50000, '₹', { hidden: true })).toBe('₹••••');
  });
});
