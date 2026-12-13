const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const wholeRupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/** ₹ with paise and Indian digit grouping, e.g. 1316051.95 -> "₹13,16,051.95". */
export function formatINR(value) {
  return rupees.format(value);
}

/** ₹ without paise, e.g. 100000000 -> "₹10,00,00,000". */
export function formatINRWhole(value) {
  return wholeRupees.format(value);
}

/** Tenure in words, e.g. 18 -> "1 year 6 months", 240 -> "20 years". */
export function formatMonths(totalMonths) {
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  const parts = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? 'year' : 'years'}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? 'month' : 'months'}`);
  return parts.join(' ');
}
