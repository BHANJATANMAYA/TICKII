const DECIMAL_PATTERN = /^(\d+)(?:\.(\d{1,2}))?$/;

/** Parse a non-negative decimal price string into integer cents without float arithmetic. */
export function parsePriceToCents(price: string): number {
  const trimmed = price.trim();
  const match = DECIMAL_PATTERN.exec(trimmed);
  if (!match) {
    throw new Error(`Invalid decimal price: ${price}`);
  }
  const whole = Number.parseInt(match[1]!, 10);
  const frac = (match[2] ?? '').padEnd(2, '0');
  return whole * 100 + Number.parseInt(frac, 10);
}

/** Convert integer cents back into a fixed 2-decimal string. */
export function centsToDecimalString(cents: number): string {
  const safe = Math.max(0, Math.trunc(cents));
  const whole = Math.floor(safe / 100);
  const remainder = String(safe % 100).padStart(2, '0');
  return `${whole}.${remainder}`;
}

/** Multiply a decimal price string by an integer ticket count safely using integer cents. */
export function calculateTotalPrice(unitPrice: string, ticketCount: number): string {
  if (!Number.isInteger(ticketCount) || ticketCount < 0) {
    return '0.00';
  }
  const unitCents = parsePriceToCents(unitPrice);
  return centsToDecimalString(unitCents * ticketCount);
}

export function formatCurrency(price: string): string {
  return `$${centsToDecimalString(parsePriceToCents(price))}`;
}
