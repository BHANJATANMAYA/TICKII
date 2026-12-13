import { Prisma } from '@prisma/client';

const DECIMAL_PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;
const MAX_DECIMAL_PRICE = new Prisma.Decimal('99999999.99');

/**
 * Parse a non-negative monetary amount into Prisma.Decimal with up to 2 decimal places,
 * avoiding JavaScript floating-point arithmetic.
 */
export function parseDecimalPrice(value: unknown, fieldName = 'ticketPrice'): Prisma.Decimal {
  let raw: string;
  if (typeof value === 'string') {
    raw = value.trim();
  } else if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error(`${fieldName} must be a valid finite number`);
    }
    raw = String(value);
  } else {
    throw new Error(`${fieldName} must be a non-negative decimal`);
  }

  if (!DECIMAL_PRICE_PATTERN.test(raw)) {
    throw new Error(`${fieldName} must be a non-negative amount with up to 2 decimal places`);
  }

  const decimal = new Prisma.Decimal(raw);
  if (decimal.isNegative() || decimal.greaterThan(MAX_DECIMAL_PRICE)) {
    throw new Error(`${fieldName} is out of allowed range`);
  }
  return decimal;
}
