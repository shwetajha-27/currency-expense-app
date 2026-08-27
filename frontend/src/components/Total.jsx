function formatMoney(value, currency) {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

export default function Total({ expenses, homeCurrency, rates }) {
  let total = 0;
  let pendingCount = 0;
  let failedCount = 0;

  for (const expense of expenses) {
    if (expense.currency === homeCurrency) {
      total += expense.amount;
      continue;
    }
    const rateEntry = rates[`${expense.currency}-${homeCurrency}`];
    if (!rateEntry || rateEntry.status === 'loading') {
      pendingCount += 1;
    } else if (rateEntry.status === 'error') {
      failedCount += 1;
    } else {
      total += expense.amount * rateEntry.result;
    }
  }

  return (
    <div className="total-card">
      <span className="total-label">Total in {homeCurrency}</span>
      <span className="total-value">{formatMoney(total, homeCurrency)}</span>
      {pendingCount > 0 && <span className="muted"> (still converting {pendingCount} item{pendingCount > 1 ? 's' : ''}…)</span>}
      {failedCount > 0 && <span className="error-text"> ({failedCount} item{failedCount > 1 ? 's' : ''} could not be converted)</span>}
    </div>
  );
}
