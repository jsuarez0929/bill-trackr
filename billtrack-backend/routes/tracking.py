import uuid
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from database import get_db

tracking_bp = Blueprint('tracking', __name__)


def serialize_period(row):
    return {
        'id': row['id'],
        'year': row['year'],
        'month': row['month'],
        'status': row['status'],
        'closedAt': row['closed_at'],
    }


def serialize_entry(row):
    return {
        'id': row['id'],
        'periodId': row['period_id'],
        'billId': row['bill_id'],
        'name': row['name'],
        'amount': row['amount'],
        'dueDate': row['due_date'],
        'category': row['category'],
        'isPaid': bool(row['is_paid']),
    }


# ── Periods ──────────────────────────────────────────────────────────────────

@tracking_bp.get('/tracking/periods')
def get_periods():
    db = get_db()
    rows = db.execute(
        "SELECT * FROM monthly_periods ORDER BY year DESC, month DESC"
    ).fetchall()
    return jsonify([serialize_period(r) for r in rows])


@tracking_bp.post('/tracking/periods')
def create_period():
    """
    Create (or return existing) a period for {year, month}.
    On creation, seeds monthly_bill_entries from the current bills table.
    Idempotent — safe to call if a period for that month already exists.
    """
    data = request.get_json()
    year = data.get('year')
    month = data.get('month')

    if year is None or month is None:
        return jsonify({'error': 'year and month are required'}), 400

    db = get_db()

    # Return existing period if one already exists for this year/month
    existing = db.execute(
        "SELECT * FROM monthly_periods WHERE year = ? AND month = ?",
        (year, month)
    ).fetchone()

    if existing:
        return jsonify(serialize_period(existing)), 200

    # Create new period
    period_id = str(uuid.uuid4())
    db.execute(
        "INSERT INTO monthly_periods (id, year, month, status, closed_at) VALUES (?, ?, ?, 'open', NULL)",
        (period_id, year, month)
    )

    # Seed entries from current bills (snapshot)
    bills = db.execute("SELECT * FROM bills").fetchall()
    for bill in bills:
        entry_id = str(uuid.uuid4())
        db.execute(
            """INSERT INTO monthly_bill_entries
               (id, period_id, bill_id, name, amount, due_date, category, is_paid)
               VALUES (?, ?, ?, ?, ?, ?, ?, 0)""",
            (entry_id, period_id, bill['id'], bill['name'], bill['amount'],
             bill['due_date'], bill['category'])
        )

    db.commit()

    row = db.execute(
        "SELECT * FROM monthly_periods WHERE id = ?", (period_id,)
    ).fetchone()
    return jsonify(serialize_period(row)), 201


# ── Entries ───────────────────────────────────────────────────────────────────

@tracking_bp.get('/tracking/periods/<period_id>/entries')
def get_entries(period_id):
    db = get_db()
    period = db.execute(
        "SELECT * FROM monthly_periods WHERE id = ?", (period_id,)
    ).fetchone()
    if period is None:
        return jsonify({'error': 'Period not found'}), 404

    rows = db.execute(
        "SELECT * FROM monthly_bill_entries WHERE period_id = ? ORDER BY due_date",
        (period_id,)
    ).fetchall()
    return jsonify([serialize_entry(r) for r in rows])


@tracking_bp.patch('/tracking/entries/<entry_id>')
def update_entry(entry_id):
    """Toggle is_paid on an entry. Returns 409 if the parent period is closed."""
    db = get_db()

    entry = db.execute(
        "SELECT * FROM monthly_bill_entries WHERE id = ?", (entry_id,)
    ).fetchone()
    if entry is None:
        return jsonify({'error': 'Entry not found'}), 404

    period = db.execute(
        "SELECT * FROM monthly_periods WHERE id = ?", (entry['period_id'],)
    ).fetchone()
    if period and period['status'] == 'closed':
        return jsonify({'error': 'Cannot modify entries in a closed period'}), 409

    data = request.get_json()
    if data is None or 'isPaid' not in data:
        return jsonify({'error': 'isPaid is required'}), 400

    is_paid = 1 if data['isPaid'] else 0
    db.execute(
        "UPDATE monthly_bill_entries SET is_paid = ? WHERE id = ?",
        (is_paid, entry_id)
    )
    db.commit()

    row = db.execute(
        "SELECT * FROM monthly_bill_entries WHERE id = ?", (entry_id,)
    ).fetchone()
    return jsonify(serialize_entry(row))


# ── Close Period ──────────────────────────────────────────────────────────────

@tracking_bp.post('/tracking/periods/<period_id>/close')
def close_period(period_id):
    """Close out a month. Idempotent — closing an already-closed period is a no-op."""
    db = get_db()

    period = db.execute(
        "SELECT * FROM monthly_periods WHERE id = ?", (period_id,)
    ).fetchone()
    if period is None:
        return jsonify({'error': 'Period not found'}), 404

    if period['status'] == 'closed':
        return jsonify(serialize_period(period)), 200

    closed_at = datetime.now(timezone.utc).isoformat()
    db.execute(
        "UPDATE monthly_periods SET status = 'closed', closed_at = ? WHERE id = ?",
        (closed_at, period_id)
    )
    db.commit()

    row = db.execute(
        "SELECT * FROM monthly_periods WHERE id = ?", (period_id,)
    ).fetchone()
    return jsonify(serialize_period(row))
