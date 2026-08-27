function formatMoney(value, currency) {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value);
  } catch {
    // Fallback for a currency Intl doesn't recognize a symbol for
    return `${value.toFixed(2)} ${currency}`;
  }
}

export default function ExpenseList({ expenses, homeCurrency, rates, onDelete, deletingId }) {
  if (expenses.length === 0) {
    return <p className="empty-state">No expenses yet — add your first one above.</p>;
  }

  return (
    <table className="expense-table">
      <thead>
        <tr>
          <th>Title</th>
          <th>Original</th>
          <th>Date</th>
          <th>In {homeCurrency}</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {expenses.map((expense) => {
          const sameCurrency = expense.currency === homeCurrency;
          const rateKey = `${expense.currency}-${homeCurrency}`;
          const rateEntry = sameCurrency ? { status: 'ready', result: 1 } : rates[rateKey];

          let convertedCell;
          if (sameCurrency) {
            convertedCell = formatMoney(expense.amount, homeCurrency);
          } else if (!rateEntry || rateEntry.status === 'loading') {
            convertedCell = <span className="muted">converting…</span>;
          } else if (rateEntry.status === 'error') {
            convertedCell = <span className="error-text">unavailable</span>;
          } else {
            const converted = expense.amount * rateEntry.result;
            convertedCell = (
              <>
                {formatMoney(converted, homeCurrency)}
                {rateEntry.source === 'fallback' && (
                  <span className="badge" title="Live rate unavailable, using an approximate rate">approx.</span>
                )}
              </>
            );
          }

          return (
            <tr key={expense.id}>
              <td>{expense.title}</td>
              <td>{formatMoney(expense.amount, expense.currency)}</td>
              <td>{new Date(expense.date).toLocaleDateString()}</td>
              <td>{convertedCell}</td>
              <td>
                <button
                  className="delete-btn"
                  onClick={() => onDelete(expense.id)}
                  disabled={deletingId === expense.id}
                >
                  {deletingId === expense.id ? 'Deleting…' : 'Delete'}
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
