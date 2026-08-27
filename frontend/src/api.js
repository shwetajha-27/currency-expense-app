import axios from 'axios';

// Every call goes through OUR backend — the frontend never talks to
// frankfurter.app directly. This keeps the external API key/URL (if any)
// server-side and lets the backend cache/rate-limit/fall back as needed.
const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const client = axios.create({ baseURL: BASE_URL });

export const SUPPORTED_CURRENCIES = [
  'USD', 'EUR', 'GBP', 'INR', 'NPR', 'JPY', 'AUD', 'CAD', 'CHF',
  'CNY', 'SGD', 'NZD', 'ZAR', 'SEK', 'NOK', 'DKK', 'THB', 'HKD',
];

export async function getExpenses() {
  const { data } = await client.get('/expenses');
  return data;
}

export async function createExpense({ title, amount, currency, date }) {
  const { data } = await client.post('/expenses', { title, amount, currency, date });
  return data;
}

export async function removeExpense(id) {
  await client.delete(`/expenses/${id}`);
}

// Returns the rate for converting 1 unit of `from` into `to`.
// Callers can multiply by any amount locally, so we only need one
// network call per (from, to) pair no matter how many expenses share it.
export async function getConversionRate(from, to) {
  const { data } = await client.get('/convert', { params: { from, to, amount: 1 } });
  return data; // { from, to, amount, result, source, note? }
}

export default client;
