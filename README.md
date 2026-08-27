# Currency & Expense Snapshot

A small full-stack app for logging expenses in different currencies and
viewing them converted into one "home currency," with a running total.

- **Backend:** Node.js + Express (in-memory storage)
- **Frontend:** React (via Vite), plain CSS — no UI component libraries
- **Exchange rates:** [frankfurter.app](https://www.frankfurter.app/) (free, no API key required)

## Project structure

```
currency-expense-app/
├── backend/          # Express API (expenses CRUD + currency conversion)
│   ├── data/store.js
│   ├── routes/expenses.js
│   ├── routes/convert.js
│   └── server.js
└── frontend/         # React app (Vite)
    └── src/
        ├── api.js
        ├── App.jsx
        └── components/
```

## Setup & run

You'll need two terminals — one for the backend, one for the frontend.

### Backend

```bash
cd backend
npm install
npm start
```

Runs on **http://localhost:5000**. No `.env` file or API key is needed —
frankfurter.app is free and keyless. If you ever swap in a provider that
does require a key, add it as `EXCHANGE_API_KEY` in `backend/.env` and
read it via `process.env.EXCHANGE_API_KEY` in `routes/convert.js`.

### Frontend

```bash
cd frontend
npm install
npm start
```

Runs on **http://localhost:5173** and talks to the backend at
`http://localhost:5000` by default. To point it at a different backend
URL, set `VITE_API_BASE_URL` in a `frontend/.env` file.

## API summary

| Method | Route | Description |
|---|---|---|
| GET | `/expenses` | List all expenses (newest first) |
| POST | `/expenses` | Add an expense — `{ title, amount, currency, date? }` |
| DELETE | `/expenses/:id` | Delete an expense by id |
| GET | `/convert?from=USD&to=NPR&amount=100` | Convert an amount between currencies |

Validation on `POST /expenses`: `title` must be non-empty, `amount` must
be a positive number, and `currency` must be one of the supported codes
(see `backend/data/store.js`). Invalid input returns `400` with a list of
specific errors.

## Why conversion is proxied through the backend

The frontend never calls frankfurter.app directly — it only calls our own
`/convert` endpoint, which then calls the external API server-side. This
keeps any API key (for providers that need one) off the client, gives us
one place to add caching/rate-limiting, and lets us degrade gracefully
(see below) without the frontend needing to know anything about the
upstream provider.

## Error handling / graceful degradation

If frankfurter.app is slow, unreachable, or returns something unexpected,
`GET /convert`:
1. Times out the upstream call after 4 seconds rather than hanging.
2. Catches the failure and falls back to a small built-in static rate
   table (approximate, USD-based) instead of erroring out.
3. Returns `source: "fallback"` (and a `note`) so the frontend can show a
   subtle "approx." badge instead of pretending it's a live rate.
4. Only returns an actual error (`502`) if even the fallback table has no
   rate for that currency pair.

On the frontend, each expense row shows "converting…" while its rate is
in flight and "unavailable" if it ultimately fails — the rest of the app
(adding/deleting expenses) keeps working either way.

## Assumptions & design decisions

- **NPR isn't priced by frankfurter.app.** The brief lists NPR as an
  example currency, but frankfurter's free ECB-based feed doesn't
  actually cover it. Rather than drop NPR, conversions involving it
  always use the static fallback table (clearly labeled `"approx."` in
  the UI). This is documented in `backend/data/store.js`.
- **Currency list is a fixed allow-list** (18 common currencies) rather
  than accepting any 3-letter string, so the dropdown and backend
  validation always agree and a typo like "USDD" is rejected as invalid
  rather than silently failing later at the conversion step.
- **Rate caching by currency pair, not per expense.** The frontend asks
  `/convert` for the rate of 1 unit of each *unique* (expense currency →
  home currency) pair, caches it in state, and multiplies locally. Adding
  ten $5 expenses in USD only triggers one network call, not ten.
- **Optimistic delete** — a deleted row disappears immediately and is
  restored if the DELETE request fails, so the UI feels instant without
  hiding real errors.
- **Same-currency conversions never touch the API** — if an expense is
  already in the home currency, the app skips the network call entirely.

## What I'd improve with more time

- Persist expenses (SQLite or a JSON file) so data survives a restart —
  intentionally skipped since the brief specifies in-memory only.
- Editing an existing expense (currently add/delete only, per the spec).
- Debounce/retry logic around the upstream call instead of a single
  attempt + fallback.
- Automated tests (Jest/Supertest for the API, React Testing Library for
  components) — skipped for time given the "don't over-engineer" note in
  the brief, but the validation and conversion logic are the two places
  I'd start.
- Loading skeletons instead of plain "converting…" text.

## Notes

This app runs fully offline against the fallback rate table if there's
no internet access on interview day — see "Error handling" above. To
confirm live rates work on your network beforehand, just watch for
`"source": "frankfurter.app"` instead of `"source": "fallback"` in the
`/convert` response.
