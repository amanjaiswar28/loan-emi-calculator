import { describe, expect, it } from 'vitest';
import {
  convertTenure,
  readNumber,
  validateAmount,
  validateLoanInputs,
  validateRate,
  validateTenure,
} from './validation.js';

describe('readNumber', () => {
  it.each([
    ['500000', 500000],
    ['5,00,000', 500000],
    ['500,000', 500000],
    ['  1200.5 ', 1200.5],
  ])('reads %j', (text, value) => {
    expect(readNumber(text, 2)).toEqual({ status: 'ok', value });
  });

  it.each([
    ['', 'empty'],
    ['   ', 'empty'],
    [undefined, 'empty'],
    ['-100', 'negative'],
    ['abc', 'invalid'],
    ['1e5', 'invalid'],
    ['10.555', 'invalid'],
    ['.5', 'invalid'],
    ['1.2.3', 'invalid'],
  ])('classifies %j as %s', (text, status) => {
    expect(readNumber(text, 2).status).toBe(status);
  });

  it('rejects decimals when none are allowed', () => {
    expect(readNumber('2.5', 0).status).toBe('invalid');
  });
});

describe('validateAmount', () => {
  it('accepts amounts inside the limits', () => {
    expect(validateAmount('1000')).toEqual({ value: 1000 });
    expect(validateAmount('10,00,00,000')).toEqual({ value: 100_000_000 });
  });

  it.each([
    ['', 'Enter a loan amount.'],
    ['-5000', "Loan amount can't be negative."],
    ['ten lakh', 'Enter a number with up to 2 decimal places, e.g. 500000.'],
    ['999', 'Minimum loan amount is ₹1,000.'],
    ['100000001', 'Maximum loan amount is ₹10,00,00,000.'],
  ])('rejects %j', (text, error) => {
    expect(validateAmount(text)).toEqual({ error });
  });
});

describe('validateRate', () => {
  it('accepts 0% (no-cost EMI) up to 50%', () => {
    expect(validateRate('0')).toEqual({ value: 0 });
    expect(validateRate('10.75')).toEqual({ value: 10.75 });
    expect(validateRate('50')).toEqual({ value: 50 });
  });

  it.each([
    ['', 'Enter an interest rate.'],
    ['-1', "Interest rate can't be negative."],
    ['50.01', "Interest rate can't be more than 50% a year."],
    ['10%', 'Enter a number with up to 2 decimal places, e.g. 10.5.'],
  ])('rejects %j', (text, error) => {
    expect(validateRate(text)).toEqual({ error });
  });
});

describe('validateTenure', () => {
  it('converts years to months', () => {
    expect(validateTenure('20', 'years')).toEqual({ months: 240 });
    expect(validateTenure('360', 'months')).toEqual({ months: 360 });
  });

  it.each([
    ['', 'years', 'Enter the loan tenure.'],
    ['2.5', 'years', 'Enter a whole number of years.'],
    ['0', 'years', 'Tenure must be between 1 and 30 years.'],
    ['31', 'years', 'Tenure must be between 1 and 30 years.'],
    ['361', 'months', 'Tenure must be between 1 and 360 months.'],
  ])('rejects %j %s', (text, unit, error) => {
    expect(validateTenure(text, unit)).toEqual({ error });
  });
});

describe('validateLoanInputs', () => {
  it('returns values only when every field is valid', () => {
    expect(validateLoanInputs({ amount: '5,00,000', rate: '8.5', tenure: '5', tenureUnit: 'years' })).toEqual({
      errors: {},
      values: { principal: 500000, annualRate: 8.5, months: 60 },
    });
  });

  it('reports every invalid field at once', () => {
    const { errors, values } = validateLoanInputs({ amount: '', rate: '99', tenure: '0', tenureUnit: 'months' });
    expect(values).toBeNull();
    expect(Object.keys(errors).sort()).toEqual(['amount', 'rate', 'tenure']);
  });
});

describe('convertTenure', () => {
  it.each([
    ['20', 'years', 'months', '240'],
    ['24', 'months', 'years', '2'],
    ['18', 'months', 'years', '18'], // not a whole number of years: left as typed
    ['', 'years', 'months', ''],
    ['abc', 'years', 'months', 'abc'],
  ])('%j %s -> %s gives %j', (text, from, to, expected) => {
    expect(convertTenure(text, from, to)).toBe(expected);
  });
});
