import { describe, expect, it } from 'vitest';
import { calculateEmi, monthlyRate, yearlySchedule } from './emi.js';

describe('calculateEmi', () => {
  // Reference values checked independently with the standard reducing-balance formula.
  it.each([
    // principal, annual %, months, EMI, total interest
    [1_000_000, 10, 240, 9650.22, 1_316_051.95],
    [100_000, 12, 12, 8884.88, 6618.55],
    [500_000, 8.5, 60, 10258.27, 115_495.94],
  ])('₹%d at %d%% for %d months', (principal, rate, months, emi, interest) => {
    const result = calculateEmi(principal, rate, months);
    expect(result.emi).toBeCloseTo(emi, 2);
    expect(result.totalInterest).toBeCloseTo(interest, 2);
    expect(result.totalPayment).toBeCloseTo(principal + interest, 2);
  });

  it('splits the principal evenly when the rate is 0% (no divide by zero)', () => {
    expect(calculateEmi(120_000, 0, 12)).toEqual({ emi: 10_000, totalInterest: 0, totalPayment: 120_000 });
  });

  it('never reports negative interest for a 0% loan that does not divide evenly', () => {
    const { totalInterest } = calculateEmi(100_000, 0, 7);
    expect(totalInterest).toBeGreaterThanOrEqual(0);
    expect(totalInterest).toBeCloseTo(0, 6);
  });

  it('charges exactly one month of interest on a 1-month loan', () => {
    const { totalInterest } = calculateEmi(100_000, 12, 1);
    expect(totalInterest).toBeCloseTo(1000, 6);
  });

  it.each([
    [0, 10, 12],
    [-5, 10, 12],
    [Number.NaN, 10, 12],
    [100_000, -1, 12],
    [100_000, 10, 0],
    [100_000, 10, 12.5],
  ])('rejects invalid input (%s, %s, %s)', (principal, rate, months) => {
    expect(() => calculateEmi(principal, rate, months)).toThrow(RangeError);
  });
});

describe('monthlyRate', () => {
  it('turns an annual percentage into a monthly fraction', () => {
    expect(monthlyRate(12)).toBeCloseTo(0.01, 10);
  });
});

describe('yearlySchedule', () => {
  it('has one row per year and pays the loan off exactly', () => {
    const rows = yearlySchedule(1_000_000, 10, 240);
    expect(rows).toHaveLength(20);
    expect(rows.at(-1).closingBalance).toBe(0);
  });

  it('adds up to the principal and the total interest', () => {
    const principal = 500_000;
    const rows = yearlySchedule(principal, 8.5, 60);
    const { totalInterest } = calculateEmi(principal, 8.5, 60);

    const principalPaid = rows.reduce((sum, row) => sum + row.principalPaid, 0);
    const interestPaid = rows.reduce((sum, row) => sum + row.interestPaid, 0);
    expect(principalPaid).toBeCloseTo(principal, 2);
    expect(interestPaid).toBeCloseTo(totalInterest, 2);
  });

  it('keeps a partial final year', () => {
    const rows = yearlySchedule(200_000, 9, 18);
    expect(rows.map((row) => row.year)).toEqual([1, 2]);
    expect(rows[0].closingBalance).toBeGreaterThan(0);
    expect(rows[1].closingBalance).toBe(0);
  });

  it('pays more interest in early years than later ones', () => {
    const rows = yearlySchedule(1_000_000, 10, 240);
    expect(rows[0].interestPaid).toBeGreaterThan(rows[19].interestPaid);
    expect(rows[0].principalPaid).toBeLessThan(rows[19].principalPaid);
  });
});
