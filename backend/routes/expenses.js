const express = require('express');
const { SUPPORTED_CURRENCIES, listExpenses, addExpense, deleteExpense } = require('../data/store');

const router = express.Router();

function validateExpenseInput(body) {
  const errors = [];
  const { title, amount, currency } = body;

  if (typeof title !== 'string' || title.trim().length === 0) {
    errors.push('title is required and must be a non-empty string');
  }

  if (amount === undefined || amount === null || typeof amount !== 'number' || Number.isNaN(amount)) {
    errors.push('amount is required and must be a number');
  } else if (amount <= 0) {
    errors.push('amount must be greater than 0');
  }

  if (typeof currency !== 'string' || !SUPPORTED_CURRENCIES.includes(currency.toUpperCase())) {
    errors.push(`currency must be one of: ${SUPPORTED_CURRENCIES.join(', ')}`);
  }

  return errors;
}

// GET /expenses - return all expenses
router.get('/', (req, res) => {
  res.json(listExpenses());
});

// POST /expenses - add a new expense
router.post('/', (req, res) => {
  const errors = validateExpenseInput(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  const { title, amount, currency, date } = req.body;

  // Optional date validation: if provided, it must parse to a real date
  if (date !== undefined && Number.isNaN(new Date(date).getTime())) {
    return res.status(400).json({ error: 'Validation failed', details: ['date must be a valid date string'] });
  }

  const expense = addExpense({
    title,
    amount,
    currency: currency.toUpperCase(),
    date,
  });

  res.status(201).json(expense);
});

// DELETE /expenses/:id - delete an expense by id
router.delete('/:id', (req, res) => {
  const deleted = deleteExpense(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: `No expense found with id ${req.params.id}` });
  }
  res.status(204).send();
});

module.exports = router;
