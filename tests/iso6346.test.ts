import { describe, expect, test } from 'bun:test';
import {
  computeIso6346CheckDigit,
  normalizeContainerNumber,
  validateIso6346
} from '../src/lib/utils/iso6346';

describe('ISO 6346 container check-digit validator', () => {
  test('validates all 3 synthetic sandbox containers with exact weighted sums', () => {
    const c1 = validateIso6346('SPDU6153429');
    expect(c1.valid).toBe(true);
    expect(c1.reason).toBe('VALID');
    expect(c1.weightedSum).toBe(3276);
    expect(c1.expectedCheckDigit).toBe(9);
    expect(c1.actualCheckDigit).toBe(9);
    expect(c1.formulaSummary).toBe('3276 mod 11 = 9 ✓');

    const c2 = validateIso6346('SPDU4829108');
    expect(c2.valid).toBe(true);
    expect(c2.reason).toBe('VALID');
    expect(c2.weightedSum).toBe(2252);
    expect(c2.expectedCheckDigit).toBe(8);
    expect(c2.actualCheckDigit).toBe(8);
    expect(c2.formulaSummary).toBe('2252 mod 11 = 8 ✓');

    const c3 = validateIso6346('GHDU3928411');
    expect(c3.valid).toBe(true);
    expect(c3.reason).toBe('VALID');
    expect(c3.weightedSum).toBe(3389);
    expect(c3.expectedCheckDigit).toBe(1);
    expect(c3.actualCheckDigit).toBe(1);
    expect(c3.formulaSummary).toBe('3389 mod 11 = 1 ✓');
  });

  test('flags 1-digit corruption SPDU4829103 immediately as CHECK_DIGIT_MISMATCH', () => {
    const bad = validateIso6346('SPDU4829103');
    expect(bad.valid).toBe(false);
    expect(bad.formatValid).toBe(true);
    expect(bad.reason).toBe('CHECK_DIGIT_MISMATCH');
    expect(bad.weightedSum).toBe(2252);
    expect(bad.expectedCheckDigit).toBe(8);
    expect(bad.actualCheckDigit).toBe(3);
    expect(bad.formulaSummary).toBe('2252 mod 11 = 8 ≠ 3');
  });

  test('handles mod 11 === 10 -> check digit 0 rule correctly', () => {
    // Construct a prefix whose weighted sum mod 11 === 10
    // SPDU482910 -> sum 2252 (mod 11 = 8); changing last digit 0 -> 1 adds 512 (512 mod 11 = 6),
    // changing digit index 4 ('4' -> '6', weight 16) adds 32 (32 mod 11 = 10 -> 8+10=18 mod 11 = 7)
    // Let's find one programmatically and verify via computeIso6346CheckDigit
    let foundPrefix = '';
    for (let d = 0; d <= 99; d++) {
      const candidate = `SPDU4829${String(d).padStart(2, '0')}`;
      const res = computeIso6346CheckDigit(candidate);
      if (res && res.mod11 === 10) {
        foundPrefix = candidate;
        expect(res.checkDigit).toBe(0);
        break;
      }
    }
    expect(foundPrefix.length).toBe(10);
    const validMod10 = validateIso6346(`${foundPrefix}0`);
    expect(validMod10.valid).toBe(true);
    expect(validMod10.mod11).toBe(10);
    expect(validMod10.expectedCheckDigit).toBe(0);
  });

  test('normalizes whitespace/hyphens and rejects invalid length, format, or category', () => {
    expect(normalizeContainerNumber(' spdu 4829-108 ')).toBe('SPDU4829108');
    expect(validateIso6346('spdu-4829 108').valid).toBe(true);

    expect(validateIso6346('SPDU4829').reason).toBe('INVALID_LENGTH');
    expect(validateIso6346('12345678901').reason).toBe('INVALID_FORMAT');
    expect(validateIso6346('SPDX4829108').reason).toBe('INVALID_CATEGORY');
  });
});
