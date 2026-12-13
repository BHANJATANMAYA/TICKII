import { describe, expect, it } from 'vitest';
import { calculateTotalPrice, formatCurrency } from './money';

describe('Decimal-safe money helpers', () => {
  it('multiplies decimal price strings by integer ticket counts without float error', () => {
    expect(calculateTotalPrice('0.10', 3)).toBe('0.30');
    expect(calculateTotalPrice('19.99', 3)).toBe('59.97');
    expect(calculateTotalPrice('149.50', 2)).toBe('299.00');
  });

  it('formats decimal price strings consistently as USD', () => {
    expect(formatCurrency('49.90')).toBe('$49.90');
    expect(formatCurrency('0.00')).toBe('$0.00');
  });
});
