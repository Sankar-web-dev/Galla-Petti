import { DEFAULT_CURRENCY_SYMBOL } from '@/constants/defaults';

export interface FormatCurrencyOptions {
  hidden?: boolean;
  showSign?: boolean;
  alwaysShowDecimals?: boolean;
  compact?: boolean;
}

const MAX_SAFE_PAISE = 99_999_999_999; // ~₹100 crore

/**
 * Safely parses a rupee amount string or number into integer paise without
 * floating-point rounding drift. Returns null if invalid, zero, or negative.
 */
export function parseAmountToPaise(
  input: string | number,
  options?: { allowZero?: boolean },
): number | null {
  const allowZero = options?.allowZero ?? false;

  const raw =
    typeof input === 'number'
      ? Number.isFinite(input)
        ? input.toString()
        : ''
      : input;

  const cleaned = raw.trim().replace(/,/g, '').replace(/^₹/, '').trim();
  if (!cleaned) return null;

  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }

  const [wholePart, fracPart = ''] = cleaned.split('.');
  const whole = Number(wholePart);
  const paiseFraction = Number(fracPart.padEnd(2, '0'));
  const totalPaise = whole * 100 + paiseFraction;

  if (!Number.isSafeInteger(totalPaise) || totalPaise > MAX_SAFE_PAISE) {
    return null;
  }

  if (!allowZero && totalPaise <= 0) {
    return null;
  }

  return totalPaise;
}

/**
 * Converts integer paise back to an editable decimal rupee string (e.g., 25050 -> "250.50").
 */
export function paiseToInputString(paise: number): string {
  if (!Number.isFinite(paise) || paise <= 0) return '';
  const abs = Math.round(Math.abs(paise));
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;
  if (frac === 0) return String(whole);
  return `${whole}.${String(frac).padStart(2, '0')}`;
}

/**
 * Formats integer paise into Indian numbering currency string (e.g., ₹1,25,000.50).
 */
export function formatCurrency(
  paise: number,
  symbol: string = DEFAULT_CURRENCY_SYMBOL,
  options?: FormatCurrencyOptions,
): string {
  if (options?.hidden) {
    return `${symbol}••••`;
  }

  const safePaise = Number.isFinite(paise) ? Math.round(paise) : 0;
  const isNegative = safePaise < 0;
  const absPaise = Math.abs(safePaise);

  if (options?.compact && absPaise >= 100_000) {
    const rupees = absPaise / 100;
    let compactStr: string;
    if (rupees >= 10_000_000) {
      compactStr = `${(rupees / 10_000_000).toFixed(1).replace(/\.0$/, '')}Cr`;
    } else if (rupees >= 100_000) {
      compactStr = `${(rupees / 100_000).toFixed(1).replace(/\.0$/, '')}L`;
    } else if (rupees >= 1_000) {
      compactStr = `${(rupees / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
    } else {
      compactStr = `${Math.round(rupees)}`;
    }
    const sign = isNegative ? '-' : options?.showSign && safePaise > 0 ? '+' : '';
    return `${sign}${symbol}${compactStr}`;
  }

  const rupees = absPaise / 100;
  const hasFraction = absPaise % 100 !== 0;
  const fractionDigits = options?.alwaysShowDecimals || hasFraction ? 2 : 0;

  const formatted = rupees.toLocaleString('en-IN', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });

  const sign = isNegative ? '-' : options?.showSign && safePaise > 0 ? '+' : '';
  return `${sign}${symbol}${formatted}`;
}
