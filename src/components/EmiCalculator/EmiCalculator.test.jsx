import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EmiCalculator from './EmiCalculator.jsx';

function setup(initialValues) {
  const user = userEvent.setup();
  render(<EmiCalculator initialValues={initialValues} />);
  return {
    user,
    amount: screen.getByLabelText('Loan amount'),
    rate: screen.getByLabelText('Interest rate (% per year)'),
    tenure: screen.getByLabelText('Loan tenure'),
    unit: screen.getByRole('combobox', { name: 'Tenure unit' }),
    result: () => screen.getByRole('region', { name: 'EMI result' }),
  };
}

describe('EmiCalculator', () => {
  it('shows the EMI for the default loan', () => {
    const { result } = setup();
    expect(within(result()).getByText('₹9,650.22')).toBeInTheDocument();
    expect(within(result()).getByText('₹13,16,051.95')).toBeInTheDocument();
  });

  it('recalculates as the user types', async () => {
    const { user, amount, rate, tenure, unit, result } = setup();
    await user.clear(amount);
    await user.type(amount, '1,00,000');
    await user.clear(rate);
    await user.type(rate, '12');
    await user.selectOptions(unit, 'months');
    await user.clear(tenure);
    await user.type(tenure, '12');

    expect(within(result()).getByText('₹8,884.88')).toBeInTheDocument();
    expect(within(result()).getByText('₹6,618.55')).toBeInTheDocument();
  });

  it('shows an error and hides the result for invalid input', async () => {
    const { user, amount, result } = setup();
    await user.clear(amount);

    expect(screen.getByText('Enter a loan amount.')).toBeInTheDocument();
    expect(amount).toHaveAttribute('aria-invalid', 'true');
    expect(amount).toHaveAccessibleDescription('Enter a loan amount.');
    expect(within(result()).getByText('Fix the highlighted fields to see your EMI.')).toBeInTheDocument();
    expect(within(result()).queryByText('Monthly EMI')).not.toBeInTheDocument();
  });

  it('handles a 0% loan', () => {
    const { result } = setup({ amount: '120000', rate: '0', tenure: '12', tenureUnit: 'months' });
    expect(within(result()).getByText('₹10,000.00')).toBeInTheDocument();
    expect(within(result()).getByText('₹0.00')).toBeInTheDocument();
  });

  it('converts the tenure when the unit changes, keeping the same EMI', async () => {
    const { user, tenure, unit, result } = setup();
    await user.selectOptions(unit, 'months');

    expect(tenure).toHaveValue('240');
    expect(within(result()).getByText('₹9,650.22')).toBeInTheDocument();
  });

  it('shows a year-by-year schedule', () => {
    setup({ amount: '200000', rate: '9', tenure: '18', tenureUnit: 'months' });
    const table = screen.getByRole('table', { hidden: true });
    // header row + 2 years (the second year is partial)
    expect(within(table).getAllByRole('row', { hidden: true })).toHaveLength(3);
  });
});
