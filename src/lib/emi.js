// EMI maths for a reducing-balance loan. No React in here, so it is easy to test
// and could be reused on a server unchanged.

function assertLoan(principal, annualRatePercent, months) {
  if (!Number.isFinite(principal) || principal <= 0) {
    throw new RangeError('principal must be a number greater than 0');
  }
  if (!Number.isFinite(annualRatePercent) || annualRatePercent < 0) {
    throw new RangeError('annual rate must be a number of 0 or more');
  }
  if (!Number.isInteger(months) || months < 1) {
    throw new RangeError('months must be a whole number of at least 1');
  }
}

/** Monthly interest rate as a fraction, e.g. 12 (% a year) -> 0.01. */
export function monthlyRate(annualRatePercent) {
  return annualRatePercent / 12 / 100;
}

/**
 * EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)
 * where P = principal, r = monthly rate, n = number of monthly instalments.
 * At 0% the formula divides by zero, so the EMI is simply P / n.
 *
 * Values are not rounded here; round only when displaying them.
 */
export function calculateEmi(principal, annualRatePercent, months) {
  assertLoan(principal, annualRatePercent, months);

  const r = monthlyRate(annualRatePercent);
  let emi;
  if (r === 0) {
    emi = principal / months;
  } else {
    const growth = (1 + r) ** months;
    emi = (principal * r * growth) / (growth - 1);
  }

  const totalPayment = emi * months;
  // Math.max guards against -0.000001 from floating-point error on 0% loans.
  const totalInterest = Math.max(0, totalPayment - principal);
  return { emi, totalInterest, totalPayment };
}

/**
 * Year-by-year repayment summary. Each month, interest is charged on the
 * outstanding balance and the rest of the EMI reduces the balance.
 * Returns [{ year, principalPaid, interestPaid, closingBalance }].
 */
export function yearlySchedule(principal, annualRatePercent, months) {
  const { emi } = calculateEmi(principal, annualRatePercent, months);
  const r = monthlyRate(annualRatePercent);

  const rows = [];
  let balance = principal;
  for (let month = 1; month <= months; month += 1) {
    const interest = balance * r;
    // The last instalment clears whatever is left, so rounding drift never
    // leaves a few paise outstanding.
    const principalPart = month === months ? balance : emi - interest;
    balance -= principalPart;

    const yearIndex = Math.ceil(month / 12) - 1;
    if (!rows[yearIndex]) {
      rows[yearIndex] = { year: yearIndex + 1, principalPaid: 0, interestPaid: 0, closingBalance: 0 };
    }
    rows[yearIndex].principalPaid += principalPart;
    rows[yearIndex].interestPaid += interest;
    rows[yearIndex].closingBalance = Math.max(0, balance);
  }
  return rows;
}
