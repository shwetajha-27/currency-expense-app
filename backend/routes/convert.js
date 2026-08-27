const express = require('express');
const { SUPPORTED_CURRENCIES, UNPRICED_BY_UPSTREAM } = require('../data/store');

const router = express.Router();

const FRANKFURTER_BASE = 'https://api.frankfurter.app';
const UPSTREAM_TIMEOUT_MS = 4000;

// Static fallback rates (approximate, base = USD) used ONLY when:
//   a) the upstream API is unreachable/slow/erroring, or
//   b) one of the currencies (e.g. NPR) isn't priced by frankfurter.app at all.
// These are illustrative, not live-accurate — see README "Assumptions".
const FALLBACK_RATES_USD_BASE = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  INR: 83.5,
  NPR: 133.5,
  JPY: 149,
  AUD: 1.52,
  CAD: 1.36,
  CHF: 0.88,
  CNY: 7.24,
  SGD: 1.34,
  NZD: 1.64,
  ZAR: 18.7,
  SEK: 10.4,
  NOK: 10.6,
  DKK: 6.86,
  THB: 35.8,
  HKD: 7.82,
};

function fallbackConvert(from, to, amount) {
  const fromRate = FALLBACK_RATES_USD_BASE[from];
  const toRate = FALLBACK_RATES_USD_BASE[to];
  if (!fromRate || !toRate) return null;
  const usdAmount = amount / fromRate;
  const converted = usdAmount * toRate;
  return Math.round(converted * 10000) / 10000;
}

async function fetchWithTimeout(url, ms) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ms);
  try {
    const response = await fetch(url, { signal: controller.signal });
    return response;
  } finally {
    clearTimeout(timeout);
  }
}

// GET /convert?from=USD&to=NPR&amount=100
router.get('/', async (req, res) => {
  const { from, to, amount } = req.query;
  const numericAmount = Number(amount);

  const errors = [];
  if (typeof from !== 'string' || !SUPPORTED_CURRENCIES.includes(from.toUpperCase())) {
    errors.push('from must be a supported currency code');
  }
  if (typeof to !== 'string' || !SUPPORTED_CURRENCIES.includes(to.toUpperCase())) {
    errors.push('to must be a supported currency code');
  }
  if (amount === undefined || Number.isNaN(numericAmount)) {
    errors.push('amount must be a number');
  }
  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  const fromCode = from.toUpperCase();
  const toCode = to.toUpperCase();

  // Same-currency shortcut: no need to call anything.
  if (fromCode === toCode) {
    return res.json({ from: fromCode, to: toCode, amount: numericAmount, result: numericAmount, source: 'identity' });
  }

  const needsFallback = UNPRICED_BY_UPSTREAM.includes(fromCode) || UNPRICED_BY_UPSTREAM.includes(toCode);

  if (!needsFallback) {
    try {
      const url = `${FRANKFURTER_BASE}/latest?amount=${numericAmount}&from=${fromCode}&to=${toCode}`;
      const response = await fetchWithTimeout(url, UPSTREAM_TIMEOUT_MS);

      if (!response.ok) {
        throw new Error(`Upstream responded with status ${response.status}`);
      }

      const data = await response.json();
      const result = data?.rates?.[toCode];

      if (typeof result !== 'number') {
        throw new Error('Upstream response missing expected rate');
      }

      return res.json({ from: fromCode, to: toCode, amount: numericAmount, result, source: 'frankfurter.app' });
    } catch (err) {
      // Upstream is slow, down, or malformed — degrade gracefully instead of crashing.
      console.error('Conversion upstream error, falling back:', err.message);
    }
  }

  // Fallback path (either upstream failed, or currency isn't priced upstream at all)
  const fallbackResult = fallbackConvert(fromCode, toCode, numericAmount);
  if (fallbackResult === null) {
    return res.status(502).json({ error: 'Currency conversion is temporarily unavailable for this pair' });
  }

  return res.json({
    from: fromCode,
    to: toCode,
    amount: numericAmount,
    result: fallbackResult,
    source: 'fallback',
    note: 'Live rate unavailable — using an approximate static rate',
  });
});

module.exports = router;
