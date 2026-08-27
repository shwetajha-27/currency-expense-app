const crypto = require('crypto');

// Frankfurter.app supports a fixed set of currency codes. We keep an explicit
// allow-list so /expenses validation and the frontend dropdown stay in sync.
// (Extending this list is a one-line change if you swap providers.)
const SUPPORTED_CURRENCIES = [
  'USD', 'EUR', 'GBP', 'INR', 'NPR', 'JPY', 'AUD', 'CAD', 'CHF',
  'CNY', 'SGD', 'NZD', 'ZAR', 'SEK', 'NOK', 'DKK', 'THB', 'HKD',
];

// NOTE: NPR (Nepalese Rupee) is NOT actually supported by frankfurter.app's
// free ECB-based feed. We keep it in the allow-list because the assignment
// brief explicitly lists it as an example currency, but the /convert route
// below documents the fallback behavior for currencies the upstream API
// can't price. See README "Assumptions" section.
const UNPRICED_BY_UPSTREAM = ['NPR'];

let expenses = [];

function listExpenses() {
  // Most recent first
  return [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date));
}

function addExpense({ title, amount, currency, date }) {
  const expense = {
    id: crypto.randomUUID(),
    title: title.trim(),
    amount,
    currency,
    date: date || new Date().toISOString(),
  };
  expenses.push(expense);
  return expense;
}

function deleteExpense(id) {
  const index = expenses.findIndex((e) => e.id === id);
  if (index === -1) return false;
  expenses.splice(index, 1);
  return true;
}

module.exports = {
  SUPPORTED_CURRENCIES,
  UNPRICED_BY_UPSTREAM,
  listExpenses,
  addExpense,
  deleteExpense,
};
