import uuid
from flask import Blueprint, request, jsonify
from database import get_db

budgets_bp = Blueprint('budgets', __name__)

FIELD_MAP = {
    'category': 'category',
    'limit': '"limit"',
}


def serialize_budget(row):
    return {
        'id': row['id'],
        'category': row['category'],
        'limit': row['limit'],
        'spent': row['spent'],
    }


@budgets_bp.get('/budgets')
def get_budgets():
    db = get_db()
    rows = db.execute(
        '''SELECT b.id, b.category, b."limit",
                  COALESCE(SUM(bi.amount), 0) AS spent
           FROM budgets b
           LEFT JOIN bills bi ON bi.category = b.category
           GROUP BY b.id'''
    ).fetchall()
    return jsonify([serialize_budget(r) for r in rows])


@budgets_bp.post('/budgets')
def create_budget():
    data = request.get_json()
    budget_id = str(uuid.uuid4())
    db = get_db()
    try:
        db.execute(
            'INSERT INTO budgets (id, category, "limit") VALUES (?, ?, ?)',
            (budget_id, data['category'], data['limit'])
        )
        db.commit()
    except Exception:
        return jsonify({'error': 'Category already exists'}), 409

    row = db.execute(
        '''SELECT b.id, b.category, b."limit",
                  COALESCE(SUM(bi.amount), 0) AS spent
           FROM budgets b
           LEFT JOIN bills bi ON bi.category = b.category
           WHERE b.id = ?
           GROUP BY b.id''',
        (budget_id,)
    ).fetchone()
    return jsonify(serialize_budget(row)), 201


@budgets_bp.patch('/budgets/<budget_id>')
def update_budget(budget_id):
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

    values.append(budget_id)
    db = get_db()
    db.execute(f"UPDATE budgets SET {', '.join(set_clauses)} WHERE id = ?", values)
    db.commit()

    row = db.execute(
        '''SELECT b.id, b.category, b."limit",
                  COALESCE(SUM(bi.amount), 0) AS spent
           FROM budgets b
           LEFT JOIN bills bi ON bi.category = b.category
           WHERE b.id = ?
           GROUP BY b.id''',
        (budget_id,)
    ).fetchone()
    if row is None:
        return jsonify({'error': 'Not found'}), 404
    return jsonify(serialize_budget(row))


@budgets_bp.delete('/budgets/<budget_id>')
def delete_budget(budget_id):
    db = get_db()
    db.execute("DELETE FROM budgets WHERE id = ?", (budget_id,))
    db.commit()
    return '', 204
