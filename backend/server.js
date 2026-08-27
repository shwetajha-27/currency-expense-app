const express = require('express');
const cors = require('cors');
const expensesRouter = require('./routes/expenses');
const convertRouter = require('./routes/convert');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Currency & Expense Snapshot API' });
});

app.use('/expenses', expensesRouter);
app.use('/convert', convertRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Centralized error handler — makes sure an unexpected throw never crashes the process
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
