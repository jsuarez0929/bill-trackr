import uuid
from flask import Blueprint, request, jsonify
from database import get_db

debts_bp = Blueprint('debts', __name__)

FIELD_MAP = {
    'name':         'name',
    'type':         'type',
    'balance':      'balance',
    'amount':       'amount',
    'dueDate':      'due_date',
    'interestRate': 'interest_rate',
}


def serialize_debt(row):
    return {
        'id':           row['id'],
        'name':         row['name'],
        'type':         row['type'],
        'balance':      row['balance'],
        'amount':       row['amount'],
        'dueDate':      row['due_date'],
        'interestRate': row['interest_rate'],
    }


def serialize_payment(row):
    return {
        'id':     row['id'],
        'debtId': row['debt_id'],
        'paidAt': row['paid_at'],
        'amount': row['amount'],
    }


# ── CRUD ──────────────────────────────────────────────────────────────────────

@debts_bp.get('/debts')
def get_debts():
    db = get_db()
    rows = db.execute(
        "SELECT * FROM debts ORDER BY due_date"
    ).fetchall()
    return jsonify([serialize_debt(r) for r in rows])


@debts_bp.post('/debts')
def create_debt():
    data = request.get_json()
    debt_id = str(uuid.uuid4())
    db = get_db()
    db.execute(
        """INSERT INTO debts (id, name, type, balance, amount, due_date, interest_rate)
           VALUES (?, ?, ?, ?, ?, ?, ?)""",
        (
            debt_id,
            data['name'],
            data['type'],
            data['balance'],
            data['amount'],
            data['dueDate'],
            data['interestRate'],
        )
    )
    db.commit()
    row = db.execute("SELECT * FROM debts WHERE id = ?", (debt_id,)).fetchone()
    return jsonify(serialize_debt(row)), 201


@debts_bp.patch('/debts/<debt_id>')
def update_debt(debt_id):
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    set_clauses = []
    values = []
    for key, val in data.items():
        col = FIELD_MAP.get(key)
        if col:
            set_clauses.append(f"{col} = ?")
            values.append(val)

    if not set_clauses:
        return jsonify({'error': 'No valid fields'}), 400

    values.append(debt_id)
    db = get_db()
    db.execute(f"UPDATE debts SET {', '.join(set_clauses)} WHERE id = ?", values)
    db.commit()
    row = db.execute("SELECT * FROM debts WHERE id = ?", (debt_id,)).fetchone()
    if row is None:
        return jsonify({'error': 'Not found'}), 404
    return jsonify(serialize_debt(row))


@debts_bp.delete('/debts/<debt_id>')
def delete_debt(debt_id):
    db = get_db()
    db.execute("DELETE FROM debts WHERE id = ?", (debt_id,))
    db.commit()
    return '', 204


# ── Payments ──────────────────────────────────────────────────────────────────

@debts_bp.post('/debts/<debt_id>/payments')
def record_payment(debt_id):
    """Record a payment and decrement the debt balance."""
    data = request.get_json()
    amount = data.get('amount')
    if not amount or amount <= 0:
        return jsonify({'error': 'amount must be a positive number'}), 400

    db = get_db()
    debt = db.execute("SELECT * FROM debts WHERE id = ?", (debt_id,)).fetchone()
    if debt is None:
        return jsonify({'error': 'Debt not found'}), 404

    payment_id = str(uuid.uuid4())
    paid_at = data.get('paidAt', __import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat())

    db.execute(
        "INSERT INTO debt_payment_history (id, debt_id, paid_at, amount) VALUES (?, ?, ?, ?)",
        (payment_id, debt_id, paid_at, amount)
    )

    # Decrement balance, floor at 0
    new_balance = max(0.0, debt['balance'] - amount)
    db.execute("UPDATE debts SET balance = ? WHERE id = ?", (new_balance, debt_id))
    db.commit()

    row = db.execute("SELECT * FROM debts WHERE id = ?", (debt_id,)).fetchone()
    return jsonify(serialize_debt(row)), 201


@debts_bp.get('/debts/<debt_id>/history')
def get_payment_history(debt_id):
    """Return the last 12 payment history entries for a debt."""
    db = get_db()
    rows = db.execute(
        """SELECT * FROM debt_payment_history
           WHERE debt_id = ?
           ORDER BY paid_at DESC
           LIMIT 12""",
        (debt_id,)
    ).fetchall()
    return jsonify([serialize_payment(r) for r in rows])
