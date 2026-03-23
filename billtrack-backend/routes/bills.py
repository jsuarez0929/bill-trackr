import uuid
from flask import Blueprint, request, jsonify
from database import get_db

bills_bp = Blueprint('bills', __name__)

FIELD_MAP = {
    'isPaid': 'is_paid',
    'dueDate': 'due_date',
    'name': 'name',
    'amount': 'amount',
    'category': 'category',
}


def serialize_bill(row):
    return {
        'id': row['id'],
        'name': row['name'],
        'amount': row['amount'],
        'dueDate': row['due_date'],
        'category': row['category'],
        'isPaid': bool(row['is_paid']),
    }


@bills_bp.get('/bills')
def get_bills():
    db = get_db()
    rows = db.execute(
        "SELECT * FROM bills ORDER BY CASE WHEN due_date = 'n/a' THEN 1 ELSE 0 END, due_date"
    ).fetchall()
    return jsonify([serialize_bill(r) for r in rows])


@bills_bp.post('/bills')
def create_bill():
    data = request.get_json()
    bill_id = str(uuid.uuid4())
    db = get_db()
    db.execute(
        "INSERT INTO bills (id, name, amount, due_date, category, is_paid) VALUES (?, ?, ?, ?, ?, ?)",
        (bill_id, data['name'], data['amount'], data['dueDate'], data['category'], 0)
    )
    db.commit()
    row = db.execute("SELECT * FROM bills WHERE id = ?", (bill_id,)).fetchone()
    return jsonify(serialize_bill(row)), 201


@bills_bp.patch('/bills/<bill_id>')
def update_bill(bill_id):
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    set_clauses = []
    values = []
    for key, val in data.items():
        col = FIELD_MAP.get(key)
        if col:
            if col == 'is_paid':
                val = 1 if val else 0
            set_clauses.append(f"{col} = ?")
            values.append(val)

    if not set_clauses:
        return jsonify({'error': 'No valid fields'}), 400

    values.append(bill_id)
    db = get_db()
    db.execute(f"UPDATE bills SET {', '.join(set_clauses)} WHERE id = ?", values)
    db.commit()
    row = db.execute("SELECT * FROM bills WHERE id = ?", (bill_id,)).fetchone()
    if row is None:
        return jsonify({'error': 'Not found'}), 404
    return jsonify(serialize_bill(row))


@bills_bp.delete('/bills/<bill_id>')
def delete_bill(bill_id):
    db = get_db()
    db.execute("DELETE FROM bills WHERE id = ?", (bill_id,))
    db.commit()
    return '', 204


@bills_bp.get('/bills/<bill_id>/history')
def get_bill_history(bill_id):
    """Return the last 12 months of tracking entries for a bill."""
    db = get_db()
    rows = db.execute(
        """
        SELECT p.year, p.month, e.amount, e.is_paid
        FROM monthly_bill_entries e
        JOIN monthly_periods p ON p.id = e.period_id
        WHERE e.bill_id = ?
        ORDER BY p.year DESC, p.month DESC
        LIMIT 12
        """,
        (bill_id,)
    ).fetchall()
    return jsonify([
        {
            'year': r['year'],
            'month': r['month'],
            'amount': r['amount'],
            'isPaid': bool(r['is_paid']),
        }
        for r in rows
    ])
