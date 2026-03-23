"""
Shared pytest fixtures for billtrack-backend tests.

Design — patching strategy
--------------------------
The route modules (bills, budgets, tracking, debts) all do:

    from database import get_db

This binds the *original* get_db function directly into each route module's
namespace. Patching `database.get_db` alone has no effect on these cached
references.

Flask also registers the original `close_db` function in teardown_appcontext
via `app.teardown_appcontext(close_db)`, capturing a direct reference that
likewise cannot be overridden via the database module.

Our solution:
1. Create one in-memory SQLite connection for the test's lifetime.
2. Patch `database.get_db` AND the `get_db` name in every route module with
   a lambda that returns the in-memory connection directly — bypassing Flask's
   `g` entirely.
3. Because nothing is stored in `g.db`, Flask's original close_db calls
   `g.pop('db', None)` which returns None, and `.close()` is never called.
   The in-memory connection therefore remains alive across all requests within
   a single test.
4. Each test gets a brand-new connection (function-scoped fixture), so tests
   are fully isolated.
"""

import sqlite3
import os
import sys
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

SCHEMA_PATH = os.path.join(os.path.dirname(__file__), '..', 'schema.sql')

# All route sub-modules that import get_db directly
_ROUTE_MODULES = [
    'routes.bills',
    'routes.budgets',
    'routes.tracking',
    'routes.debts',
]


def _make_connection() -> sqlite3.Connection:
    """Return a fresh, schema-initialised in-memory SQLite connection."""
    conn = sqlite3.connect(':memory:', check_same_thread=False)
    conn.row_factory = sqlite3.Row
    with open(SCHEMA_PATH) as f:
        conn.executescript(f.read())
    return conn


@pytest.fixture()
def app(monkeypatch):
    """
    Flask app wired to an isolated in-memory database.

    Patches `get_db` in the `database` module AND in every route module so
    that all callers see the same in-memory connection. Flask's close_db
    teardown finds nothing in `g` and therefore never closes the connection.
    """
    import importlib
    import database

    # Pre-import all route modules so monkeypatch has targets to set on
    for mod_name in _ROUTE_MODULES:
        importlib.import_module(mod_name)

    conn = _make_connection()
    getter = lambda: conn  # noqa: E731

    monkeypatch.setattr(database, 'get_db', getter)

    import routes.bills
    import routes.budgets
    import routes.tracking
    import routes.debts

    monkeypatch.setattr(routes.bills,    'get_db', getter)
    monkeypatch.setattr(routes.budgets,  'get_db', getter)
    monkeypatch.setattr(routes.tracking, 'get_db', getter)
    monkeypatch.setattr(routes.debts,    'get_db', getter)

    from app import create_app
    flask_app = create_app()
    flask_app.config['TESTING'] = True

    yield flask_app

    conn.close()


@pytest.fixture()
def client(app):
    """Plain test client backed by an empty in-memory database."""
    return app.test_client()


# ── Fixed IDs used by the seeded fixture ────────────────────────────────────

BILL_ID    = 'bill-1111-1111-1111-111111111111'
BUDGET_ID  = 'budget-2222-2222-2222-222222222222'
DEBT_ID    = 'debt-3333-3333-3333-333333333333'
PERIOD_ID  = 'period-4444-4444-4444-444444444444'
ENTRY_ID   = 'entry-5555-5555-5555-555555555555'
PAYMENT_ID = 'payment-6666-6666-6666-666666666666'


@pytest.fixture()
def seeded_client(app):
    """
    Test client whose database is pre-populated with one row per table.

    Yields (test_client, ids_dict) where ids_dict maps short names to the
    fixed UUIDs so individual tests can reference them without repeating the
    constants.

    The database connection is obtained directly from the patched database
    module — no Flask request context is needed.
    """
    import database
    conn = database.get_db()

    conn.execute(
        'INSERT INTO budgets (id, category, "limit") VALUES (?, ?, ?)',
        (BUDGET_ID, 'Utilities', 200.0)
    )
    conn.execute(
        'INSERT INTO bills (id, name, amount, due_date, category, is_paid) '
        'VALUES (?, ?, ?, ?, ?, ?)',
        (BILL_ID, 'Electric', 85.0, '2024-01-15', 'Utilities', 0)
    )
    conn.execute(
        'INSERT INTO debts (id, name, type, balance, amount, due_date, interest_rate) '
        'VALUES (?, ?, ?, ?, ?, ?, ?)',
        (DEBT_ID, 'Visa Card', 'credit_card', 3000.0, 150.0, '2024-01-20', 0.24)
    )
    conn.execute(
        "INSERT INTO monthly_periods (id, year, month, status, closed_at) "
        "VALUES (?, ?, ?, 'open', NULL)",
        (PERIOD_ID, 2024, 1)
    )
    conn.execute(
        'INSERT INTO monthly_bill_entries '
        '(id, period_id, bill_id, name, amount, due_date, category, is_paid) '
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        (ENTRY_ID, PERIOD_ID, BILL_ID, 'Electric', 85.0, '2024-01-15', 'Utilities', 0)
    )
    conn.execute(
        'INSERT INTO debt_payment_history (id, debt_id, paid_at, amount) '
        'VALUES (?, ?, ?, ?)',
        (PAYMENT_ID, DEBT_ID, '2024-01-10T00:00:00+00:00', 150.0)
    )
    conn.commit()

    ids = {
        'bill':    BILL_ID,
        'budget':  BUDGET_ID,
        'debt':    DEBT_ID,
        'period':  PERIOD_ID,
        'entry':   ENTRY_ID,
        'payment': PAYMENT_ID,
    }

    yield app.test_client(), ids
