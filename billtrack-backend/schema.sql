CREATE TABLE IF NOT EXISTS budgets (
    id       TEXT PRIMARY KEY,
    category TEXT NOT NULL UNIQUE,
    "limit"  REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS bills (
    id       TEXT PRIMARY KEY,
    name     TEXT NOT NULL,
    amount   REAL NOT NULL,
    due_date TEXT NOT NULL,
    category TEXT NOT NULL,
    is_paid  INTEGER NOT NULL DEFAULT 0
);

-- Debt tracking
CREATE TABLE IF NOT EXISTS debts (
    id            TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    type          TEXT NOT NULL CHECK(type IN ('credit_card', 'loan')),
    balance       REAL NOT NULL,
    amount        REAL NOT NULL,
    due_date      TEXT NOT NULL,
    interest_rate REAL NOT NULL
);

-- Monthly bill tracking periods (one row per calendar month)
CREATE TABLE IF NOT EXISTS monthly_periods (
    id         TEXT PRIMARY KEY,
    year       INTEGER NOT NULL,
    month      INTEGER NOT NULL,
    status     TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'closed')),
    closed_at  TEXT,
    UNIQUE(year, month)
);

-- Per-bill snapshots within a period (preserves amounts at time of seeding)
CREATE TABLE IF NOT EXISTS monthly_bill_entries (
    id        TEXT PRIMARY KEY,
    period_id TEXT NOT NULL REFERENCES monthly_periods(id) ON DELETE CASCADE,
    bill_id   TEXT REFERENCES bills(id) ON DELETE SET NULL,
    name      TEXT NOT NULL,
    amount    REAL NOT NULL,
    due_date  TEXT NOT NULL,
    category  TEXT NOT NULL,
    is_paid   INTEGER NOT NULL DEFAULT 0
);

-- Debt payment history (for payment history chart)
CREATE TABLE IF NOT EXISTS debt_payment_history (
    id      TEXT PRIMARY KEY,
    debt_id TEXT NOT NULL REFERENCES debts(id) ON DELETE CASCADE,
    paid_at TEXT NOT NULL,
    amount  REAL NOT NULL
);
