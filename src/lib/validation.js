import { formatINRWhole } from './format.js';

// All limits in one place, so they are easy to change.
export const LIMITS = Object.freeze({
  amount: { min: 1_000, max: 100_000_000 }, // ₹1,000 to ₹10 crore
  rate: { min: 0, max: 50 }, // % a year; 0% allows no-cost EMI loans
  years: { min: 1, max: 30 },
  months: { min: 1, max: 360 },
});

/**
 * Reads a non-negative number typed by a person. Commas are allowed as digit
 * grouping, so "5,00,000" and "500,000" both read as 500000.
 * Returns { status: 'empty' | 'negative' | 'invalid' } or { status: 'ok', value }.
 */
export function readNumber(text, maxDecimals) {
  const cleaned = String(text ?? '').trim().replace(/,/g, '');
  if (cleaned === '') return { status: 'empty' };
  if (cleaned.startsWith('-')) return { status: 'negative' };

  const pattern = maxDecimals === 0 ? /^\d+$/ : new RegExp(`^\\d+(\\.\\d{1,${maxDecimals}})?$`);
  if (!pattern.test(cleaned)) return { status: 'invalid' };
  return { status: 'ok', value: Number(cleaned) };
}

export function validateAmount(text) {
  const read = readNumber(text, 2);
  if (read.status === 'empty') return { error: 'Enter a loan amount.' };
  if (read.status === 'negative') return { error: "Loan amount can't be negative." };
  if (read.status === 'invalid') return { error: 'Enter a number with up to 2 decimal places, e.g. 500000.' };

  const { min, max } = LIMITS.amount;
  if (read.value < min) return { error: `Minimum loan amount is ${formatINRWhole(min)}.` };
  if (read.value > max) return { error: `Maximum loan amount is ${formatINRWhole(max)}.` };
  return { value: read.value };
}

export function validateRate(text) {
  const read = readNumber(text, 2);
  if (read.status === 'empty') return { error: 'Enter an interest rate.' };
  if (read.status === 'negative') return { error: "Interest rate can't be negative." };
  if (read.status === 'invalid') return { error: 'Enter a number with up to 2 decimal places, e.g. 10.5.' };

  if (read.value > LIMITS.rate.max) return { error: `Interest rate can't be more than ${LIMITS.rate.max}% a year.` };
  return { value: read.value };
}

/** unit is 'years' or 'months'. Returns { months } when valid. */
export function validateTenure(text, unit) {
  const read = readNumber(text, 0);
  if (read.status === 'empty') return { error: 'Enter the loan tenure.' };
  if (read.status === 'negative') return { error: "Tenure can't be negative." };
  if (read.status === 'invalid') return { error: `Enter a whole number of ${unit}.` };

  const { min, max } = LIMITS[unit];
  if (read.value < min || read.value > max) {
    return { error: `Tenure must be between ${min} and ${max} ${unit}.` };
  }
  return { months: unit === 'years' ? read.value * 12 : read.value };
}

/**
 * Validates the whole form. values is null unless every field is valid.
 * Returns { errors: { amount?, rate?, tenure? }, values: { principal, annualRate, months } | null }.
 */
export function validateLoanInputs({ amount, rate, tenure, tenureUnit }) {
  const amountCheck = validateAmount(amount);
  const rateCheck = validateRate(rate);
  const tenureCheck = validateTenure(tenure, tenureUnit);

  const errors = {};
  if (amountCheck.error) errors.amount = amountCheck.error;
  if (rateCheck.error) errors.rate = rateCheck.error;
  if (tenureCheck.error) errors.tenure = tenureCheck.error;

  const values =
    Object.keys(errors).length === 0
      ? { principal: amountCheck.value, annualRate: rateCheck.value, months: tenureCheck.months }
      : null;
  return { errors, values };
}

/**
 * Converts the tenure text when the unit changes, if it converts exactly:
 * 20 years -> 240 months, 24 months -> 2 years. Anything else (18 months,
 * empty or invalid text) is left as typed.
 */
export function convertTenure(text, fromUnit, toUnit) {
  const read = readNumber(text, 0);
  if (read.status !== 'ok' || fromUnit === toUnit) return text;
  if (fromUnit === 'years' && toUnit === 'months') return String(read.value * 12);
  if (fromUnit === 'months' && toUnit === 'years' && read.value % 12 === 0) return String(read.value / 12);
  return text;
}
