/**
 * ISO 6346 Container Identification Number Check-Digit Validator.
 * Pure TypeScript, zero external dependencies.
 *
 * Standard layout: 4 uppercase letters (3-letter owner code + 1 equipment category U/J/Z)
 * + 6 serial digits + 1 check digit = 11 characters.
 */

const ISO_6346_LETTER_VALUES: Record<string, number> = {
  A: 10,
  B: 12,
  C: 13,
  D: 14,
  E: 15,
  F: 16,
  G: 17,
  H: 18,
  I: 19,
  J: 20,
  K: 21,
  L: 23,
  M: 24,
  N: 25,
  O: 26,
  P: 27,
  Q: 28,
  R: 29,
  S: 30,
  T: 31,
  U: 32,
  V: 34,
  W: 35,
  X: 36,
  Y: 37,
  Z: 38
};

export interface Iso6346Term {
  index: number;
  char: string;
  value: number;
  weight: number;
  product: number;
}

export type Iso6346Reason =
  | 'VALID'
  | 'INVALID_LENGTH'
  | 'INVALID_FORMAT'
  | 'INVALID_CATEGORY'
  | 'CHECK_DIGIT_MISMATCH';

export interface Iso6346ValidationResult {
  raw: string;
  normalized: string;
  valid: boolean;
  formatValid: boolean;
  reason: Iso6346Reason;
  ownerCode: string;
  category: string;
  serialNumber: string;
  actualCheckDigit: number | null;
  expectedCheckDigit: number | null;
  weightedSum: number | null;
  mod11: number | null;
  formulaSummary: string;
  terms: Iso6346Term[];
}

export function normalizeContainerNumber(input: string): string {
  return input.replace(/[\s-]+/g, '').toUpperCase();
}

export function computeIso6346CheckDigit(prefix10: string): {
  weightedSum: number;
  mod11: number;
  checkDigit: number;
  terms: Iso6346Term[];
} | null {
  const clean = normalizeContainerNumber(prefix10);
  if (!/^[A-Z]{4}\d{6}$/.test(clean)) {
    return null;
  }

  let weightedSum = 0;
  const terms: Iso6346Term[] = [];

  for (let i = 0; i < 10; i++) {
    const ch = clean[i];
    const value = i < 4 ? ISO_6346_LETTER_VALUES[ch] : ch.charCodeAt(0) - 48;
    const weight = 1 << i; // 2^i: 1, 2, 4, 8, 16, 32, 64, 128, 256, 512
    const product = value * weight;
    weightedSum += product;
    terms.push({ index: i, char: ch, value, weight, product });
  }

  const mod11 = weightedSum % 11;
  const checkDigit = mod11 === 10 ? 0 : mod11;

  return { weightedSum, mod11, checkDigit, terms };
}

export function validateIso6346(raw: string): Iso6346ValidationResult {
  const normalized = normalizeContainerNumber(raw);

  if (normalized.length !== 11) {
    return {
      raw,
      normalized,
      valid: false,
      formatValid: false,
      reason: 'INVALID_LENGTH',
      ownerCode: normalized.slice(0, 3),
      category: normalized.slice(3, 4),
      serialNumber: normalized.slice(4, 10),
      actualCheckDigit: null,
      expectedCheckDigit: null,
      weightedSum: null,
      mod11: null,
      formulaSummary: 'Requires 11 chars (4 letters + 7 digits)',
      terms: []
    };
  }

  if (!/^[A-Z]{4}\d{7}$/.test(normalized)) {
    return {
      raw,
      normalized,
      valid: false,
      formatValid: false,
      reason: 'INVALID_FORMAT',
      ownerCode: normalized.slice(0, 3),
      category: normalized.slice(3, 4),
      serialNumber: normalized.slice(4, 10),
      actualCheckDigit: null,
      expectedCheckDigit: null,
      weightedSum: null,
      mod11: null,
      formulaSummary: 'Format must match AAAU1234567',
      terms: []
    };
  }

  const ownerCode = normalized.slice(0, 3);
  const category = normalized[3];
  const serialNumber = normalized.slice(4, 10);
  const actualCheckDigit = normalized.charCodeAt(10) - 48;

  const computed = computeIso6346CheckDigit(normalized.slice(0, 10));
  if (!computed) {
    return {
      raw,
      normalized,
      valid: false,
      formatValid: false,
      reason: 'INVALID_FORMAT',
      ownerCode,
      category,
      serialNumber,
      actualCheckDigit,
      expectedCheckDigit: null,
      weightedSum: null,
      mod11: null,
      formulaSummary: 'Format must match AAAU1234567',
      terms: []
    };
  }

  const { weightedSum, mod11, checkDigit: expectedCheckDigit, terms } = computed;
  const modLabel =
    mod11 === 10
      ? `${weightedSum} mod 11 = 10 → 0`
      : `${weightedSum} mod 11 = ${expectedCheckDigit}`;

  if (category !== 'U' && category !== 'J' && category !== 'Z') {
    return {
      raw,
      normalized,
      valid: false,
      formatValid: false,
      reason: 'INVALID_CATEGORY',
      ownerCode,
      category,
      serialNumber,
      actualCheckDigit,
      expectedCheckDigit,
      weightedSum,
      mod11,
      formulaSummary: `${modLabel} (category '${category}' not in U/J/Z)`,
      terms
    };
  }

  const valid = actualCheckDigit === expectedCheckDigit;

  return {
    raw,
    normalized,
    valid,
    formatValid: true,
    reason: valid ? 'VALID' : 'CHECK_DIGIT_MISMATCH',
    ownerCode,
    category,
    serialNumber,
    actualCheckDigit,
    expectedCheckDigit,
    weightedSum,
    mod11,
    formulaSummary: valid
      ? `${modLabel} ✓`
      : `${modLabel} ≠ ${actualCheckDigit}`,
    terms
  };
}
