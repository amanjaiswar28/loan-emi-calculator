# Loan EMI Calculator

A small React component that works out the monthly EMI and total interest on a loan as you type.

**Live demo:** https://amanjaiswar28.github.io/loan-emi-calculator/

![Loan EMI Calculator showing ₹10,00,000 at 10% for 20 years: EMI ₹9,650.22](docs/screenshot.png)

## Features

- Inputs for loan amount (₹), interest rate (% per year) and tenure (years or months).
- Validation with a clear message under each field. The result is hidden until every input is valid.
- Monthly EMI, total interest and total payable, updated as you type.
- Principal vs interest split, plus a year-by-year repayment table.
- Indian number formatting (₹13,16,051.95). Amounts can be typed as `500000` or `5,00,000`.
- Handles 0% loans (no-cost EMI) without dividing by zero.
- Accessible: every input has a label, errors are linked to their field with `aria-describedby`, and the result is announced with `aria-live`.

## Run it

Needs Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev      # start at http://localhost:5173
npm test         # unit and component tests (Vitest + Testing Library)
npm run build    # production build in dist/
```

## How the EMI is calculated

This is the standard reducing-balance formula that Indian banks use:

```
EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)
```

- `P` = loan amount, `r` = annual rate ÷ 12 ÷ 100 (the monthly rate), `n` = tenure in months.
- At 0% the formula divides by zero, so the EMI is `P ÷ n`.
- Total payable = `EMI × n`. Total interest = total payable − `P`.
- Values keep full precision and are rounded to paise only for display. Lenders usually round the EMI to the rupee and adjust the last instalment, so a bank's figures can differ by a few rupees.

Example: ₹10,00,000 at 10% for 20 years gives an EMI of ₹9,650.22 and total interest of ₹13,16,051.95.

## Validation rules

| Field | Rule |
|---|---|
| Loan amount | Required. ₹1,000 to ₹10,00,00,000. Up to 2 decimal places. Commas allowed. |
| Interest rate | Required. 0% to 50% a year. Up to 2 decimal places. |
| Tenure | Required. Whole number: 1 to 30 years, or 1 to 360 months. |

Changing the tenure unit converts the value when it converts exactly (20 years → 240 months, 24 months → 2 years). Otherwise the number stays as typed, and the hint under the field shows the tenure it now means.

All limits are in one `LIMITS` object in `src/lib/validation.js`.

## Project structure

```
src/
  components/EmiCalculator/
    EmiCalculator.jsx        the component (inputs, result, schedule)
    EmiCalculator.css
    EmiCalculator.test.jsx   component tests
  lib/
    emi.js                   EMI maths and yearly schedule (no React)
    validation.js            parsing and validating what the user types
    format.js                ₹ and tenure formatting
    *.test.js                unit tests
  App.jsx, main.jsx          page that hosts the component
```

## Design decisions

- **Maths and validation are plain functions, kept apart from the UI.** They're easy to unit-test, and the same code could run in a Node.js backend unchanged.
- **Text inputs with `inputMode` instead of `type="number"`.** Number inputs accept `1e5`, quietly return an empty value for text they can't parse, and in some browsers change value when you scroll the mouse wheel over them. Text inputs let the app say exactly what is wrong, and `inputMode` still opens the numeric keyboard on phones.
- **Live calculation instead of a Calculate button.** There's nothing extra to click, and invalid input simply hides the result.
- **Validation returns messages, not booleans.** Every rule produces the text the user sees, and tests check those messages directly.

## Tests

61 tests:

- **EMI maths:** checked against reference values, plus the 0% case, a 1-month loan, rejected inputs, and checks that the yearly schedule adds up to the principal and interest.
- **Validation:** every rule and error message.
- **Component:** the default result, recalculating as you type, error display and accessibility attributes, a 0% loan, unit conversion, and the schedule table.

## With more time

- Part-payment and prepayment simulation, showing the interest saved.
- A month-by-month schedule with CSV export.
- Packaging it as a framework-agnostic Web Component (custom element), so it can drop into non-React pages.
- A backend API (for example `POST /api/emi`) that reuses `src/lib` for server-side validation.
