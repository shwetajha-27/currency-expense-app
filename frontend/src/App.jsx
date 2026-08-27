import { useEffect, useState, useCallback } from 'react';
import { getExpenses, createExpense, removeExpense, getConversionRate, SUPPORTED_CURRENCIES } from './api';
import ExpenseForm from './components/ExpenseForm';
import ExpenseList from './components/ExpenseList';
import Total from './components/Total';

export default function App() {
  const [expenses, setExpenses] = useState([]);
  const [homeCurrency, setHomeCurrency] = useState('USD');
  const [rates, setRates] = useState({}); // key: "FROM-TO" -> { status: 'loading'|'ready'|'error', result?, source? }
  const [loadingExpenses, setLoadingExpenses] = useState(true);
  const [listError, setListError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // --- Load expenses on mount ---
  useEffect(() => {
    let cancelled = false;
    setLoadingExpenses(true);
    getExpenses()
      .then((data) => {
        if (!cancelled) setExpenses(data);
      })
      .catch(() => {
        if (!cancelled) setListError('Could not load expenses. Is the backend running?');
      })
      .finally(() => {
        if (!cancelled) setLoadingExpenses(false);
      });
    return () => { cancelled = true; };
  }, []);

  // --- Fetch any missing conversion rates whenever expenses or homeCurrency change ---
  useEffect(() => {
    const neededPairs = new Set();
    for (const expense of expenses) {
      if (expense.currency === homeCurrency) continue;
      neededPairs.add(`${expense.currency}-${homeCurrency}`);
    }

    for (const key of neededPairs) {
      if (rates[key]) continue; // already have it (or already loading/errored)
      const [from, to] = key.split('-');

      setRates((prev) => ({ ...prev, [key]: { status: 'loading' } }));

      getConversionRate(from, to)
        .then((data) => {
          setRates((prev) => ({
            ...prev,
            [key]: { status: 'ready', result: data.result, source: data.source },
          }));
        })
        .catch(() => {
          setRates((prev) => ({ ...prev, [key]: { status: 'error' } }));
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expenses, homeCurrency]);

  const handleAdd = useCallback(async (payload) => {
    setSubmitting(true);
    try {
      const created = await createExpense(payload);
      setExpenses((prev) => [created, ...prev]);
    } catch (err) {
      const message = err.response?.data?.details?.join(', ') || err.response?.data?.error || 'Could not add expense.';
      throw new Error(message);
    } finally {
      setSubmitting(false);
    }
  }, []);

  const handleDelete = useCallback(async (id) => {
    setDeletingId(id);
    const previous = expenses;
    setExpenses((prev) => prev.filter((e) => e.id !== id)); // optimistic update
    try {
      await removeExpense(id);
    } catch {
      setExpenses(previous); // roll back on failure
      setListError('Could not delete that expense. Please try again.');
    } finally {
      setDeletingId(null);
    }
  }, [expenses]);

  return (
    <div className="app">
      <header>
        <h1>Currency & Expense Snapshot</h1>
        <p className="subtitle">Log expenses in any currency, see them all in one place.</p>
      </header>

      <ExpenseForm onAdd={handleAdd} submitting={submitting} />

      <section className="controls-row">
        <label htmlFor="home-currency">Home currency</label>
        <select
          id="home-currency"
          value={homeCurrency}
          onChange={(e) => setHomeCurrency(e.target.value)}
        >
          {SUPPORTED_CURRENCIES.map((code) => (
            <option key={code} value={code}>{code}</option>
          ))}
        </select>
      </section>

      <Total expenses={expenses} homeCurrency={homeCurrency} rates={rates} />

      {loadingExpenses && <p className="muted">Loading expenses…</p>}
      {listError && <p className="error-text">{listError}</p>}

      {!loadingExpenses && (
        <ExpenseList
          expenses={expenses}
          homeCurrency={homeCurrency}
          rates={rates}
          onDelete={handleDelete}
          deletingId={deletingId}
        />
      )}
    </div>
  );
}
