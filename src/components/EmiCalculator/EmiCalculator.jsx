import { useId, useMemo, useState } from 'react';
import { calculateEmi, yearlySchedule } from '../../lib/emi.js';
import { LIMITS, convertTenure, validateLoanInputs } from '../../lib/validation.js';
import { formatINR, formatINRWhole, formatMonths } from '../../lib/format.js';
import './EmiCalculator.css';

const DEFAULT_VALUES = { amount: '1000000', rate: '10', tenure: '20', tenureUnit: 'years' };

/**
 * Loan EMI calculator. Recalculates as you type; the result is shown only
 * when every input is valid.
 */
export default function EmiCalculator({ initialValues = {} }) {
  const [form, setForm] = useState({ ...DEFAULT_VALUES, ...initialValues });
  const id = useId();

  const { errors, values } = useMemo(() => validateLoanInputs(form), [form]);
  const result = useMemo(
    () => values && calculateEmi(values.principal, values.annualRate, values.months),
    [values],
  );
  const schedule = useMemo(
    () => values && yearlySchedule(values.principal, values.annualRate, values.months),
    [values],
  );

  const handleChange = (field) => (event) => {
    const { value } = event.target;
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleUnitChange = (event) => {
    const nextUnit = event.target.value;
    setForm((current) => ({
      ...current,
      tenureUnit: nextUnit,
      tenure: convertTenure(current.tenure, current.tenureUnit, nextUnit),
    }));
  };

  const tenureHint = values
    ? `= ${formatMonths(values.months)}${form.tenureUnit === 'years' ? ` (${values.months} months)` : ''}`
    : `${LIMITS[form.tenureUnit].min} to ${LIMITS[form.tenureUnit].max} ${form.tenureUnit}`;

  return (
    <section className="emi" aria-label="Loan EMI calculator">
      <div className="emi__grid">
        <form className="emi__form" noValidate onSubmit={(event) => event.preventDefault()}>
          <Field
            id={`${id}-amount`}
            label="Loan amount"
            prefix="₹"
            inputMode="decimal"
            value={form.amount}
            onChange={handleChange('amount')}
            error={errors.amount}
            hint={`${formatINRWhole(LIMITS.amount.min)} to ${formatINRWhole(LIMITS.amount.max)}`}
          />
          <Field
            id={`${id}-rate`}
            label="Interest rate (% per year)"
            suffix="%"
            inputMode="decimal"
            value={form.rate}
            onChange={handleChange('rate')}
            error={errors.rate}
            hint={`${LIMITS.rate.min}% to ${LIMITS.rate.max}%`}
          />
          <Field
            id={`${id}-tenure`}
            label="Loan tenure"
            inputMode="numeric"
            value={form.tenure}
            onChange={handleChange('tenure')}
            error={errors.tenure}
            hint={tenureHint}
          >
            <select
              className="field__unit"
              aria-label="Tenure unit"
              value={form.tenureUnit}
              onChange={handleUnitChange}
            >
              <option value="years">Years</option>
              <option value="months">Months</option>
            </select>
          </Field>
        </form>

        <section className="emi__result" aria-label="EMI result" aria-live="polite">
          {result ? (
            <Result principal={values.principal} result={result} />
          ) : (
            <p className="emi__placeholder">Fix the highlighted fields to see your EMI.</p>
          )}
        </section>
      </div>

      {schedule && <Schedule rows={schedule} />}
    </section>
  );
}

function Field({ id, label, value, onChange, error, hint, prefix, suffix, inputMode, children }) {
  const messageId = `${id}-message`;
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <div className={`field__control${error ? ' field__control--invalid' : ''}`}>
        {prefix && (
          <span className="field__affix" aria-hidden="true">
            {prefix}
          </span>
        )}
        <input
          id={id}
          className="field__input"
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          value={value}
          onChange={onChange}
          aria-invalid={Boolean(error)}
          aria-describedby={messageId}
        />
        {suffix && (
          <span className="field__affix" aria-hidden="true">
            {suffix}
          </span>
        )}
        {children}
      </div>
      <p id={messageId} className={error ? 'field__error' : 'field__hint'}>
        {error || hint}
      </p>
    </div>
  );
}

function Result({ principal, result }) {
  const principalShare = Math.round((principal / result.totalPayment) * 100);
  const interestShare = 100 - principalShare;

  return (
    <>
      <p className="result__label">Monthly EMI</p>
      <p className="result__emi">{formatINR(result.emi)}</p>

      <dl className="result__breakdown">
        <div>
          <dt>Principal</dt>
          <dd>{formatINR(principal)}</dd>
        </div>
        <div>
          <dt>Total interest</dt>
          <dd>{formatINR(result.totalInterest)}</dd>
        </div>
        <div className="result__total">
          <dt>Total payable</dt>
          <dd>{formatINR(result.totalPayment)}</dd>
        </div>
      </dl>

      <div
        className="split"
        role="img"
        aria-label={`Principal ${principalShare}% and interest ${interestShare}% of the total payable`}
      >
        <span className="split__principal" style={{ width: `${principalShare}%` }} />
        <span className="split__interest" style={{ width: `${interestShare}%` }} />
      </div>
      <p className="split__legend" aria-hidden="true">
        <span className="dot dot--principal" /> Principal {principalShare}%
        <span className="dot dot--interest" /> Interest {interestShare}%
      </p>
    </>
  );
}

function Schedule({ rows }) {
  return (
    <details className="schedule">
      <summary>Year-by-year repayment</summary>
      <div className="schedule__scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Year</th>
              <th scope="col">Principal paid</th>
              <th scope="col">Interest paid</th>
              <th scope="col">Balance at year end</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.year}>
                <th scope="row">{row.year}</th>
                <td>{formatINR(row.principalPaid)}</td>
                <td>{formatINR(row.interestPaid)}</td>
                <td>{formatINR(row.closingBalance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
