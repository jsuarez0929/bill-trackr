"""
Tests for /api/budgets endpoints.

Endpoints covered
-----------------
GET    /api/budgets
POST   /api/budgets
PATCH  /api/budgets/<id>
DELETE /api/budgets/<id>

Note: the route file also implements PATCH and DELETE even though the
prompt-level spec only calls out GET and POST — we test all four because
the code is there.
"""

import pytest
from tests.conftest import BUDGET_ID, BILL_ID


NEW_BUDGET = {'category': 'Subscriptions', 'limit': 50.0}


# ── GET /api/budgets ──────────────────────────────────────────────────────────

class TestGetBudgets:
    def test_returns_empty_list_when_no_budgets(self, client):
        resp = client.get('/api/budgets')
        assert resp.status_code == 200
        assert resp.get_json() == []

    def test_returns_all_budgets(self, seeded_client):
        c, _ = seeded_client
        data = c.get('/api/budgets').get_json()
        assert len(data) == 1
        assert data[0]['id'] == BUDGET_ID

    def test_response_shape(self, seeded_client):
        c, _ = seeded_client
        budget = c.get('/api/budgets').get_json()[0]
        assert set(budget.keys()) == {'id', 'category', 'limit', 'spent'}

    def test_spent_aggregates_bills_in_same_category(self, seeded_client):
        """The seeded bill (85.0) belongs to 'Utilities' — same category as the budget."""
        c, _ = seeded_client
        budget = c.get('/api/budgets').get_json()[0]
        assert budget['category'] == 'Utilities'
        assert budget['spent'] == 85.0

    def test_spent_is_zero_when_no_matching_bills(self, client):
        import database
        conn = database.get_db()
        conn.execute(
            "INSERT INTO budgets (id, category, \"limit\") VALUES (?, ?, ?)",
            ('b-1', 'Car', 300.0)
        )
        conn.commit()
        budget = client.get('/api/budgets').get_json()[0]
        assert budget['spent'] == 0.0

    def test_spent_sums_multiple_bills(self, client):
        import database
        conn = database.get_db()
        conn.execute("INSERT INTO budgets (id, category, \"limit\") VALUES ('b-1', 'Home', 500.0)")
        conn.execute(
            "INSERT INTO bills (id, name, amount, due_date, category, is_paid) "
            "VALUES ('bill-a', 'Rent', 1200.0, '2024-01-01', 'Home', 0)"
        )
        conn.execute(
            "INSERT INTO bills (id, name, amount, due_date, category, is_paid) "
            "VALUES ('bill-b', 'Insurance', 80.0, '2024-01-15', 'Home', 0)"
        )
        conn.commit()
        budget = client.get('/api/budgets').get_json()[0]
        assert budget['spent'] == 1280.0


# ── POST /api/budgets ─────────────────────────────────────────────────────────

class TestCreateBudget:
    def test_creates_budget_returns_201(self, client):
        resp = client.post('/api/budgets', json=NEW_BUDGET)
        assert resp.status_code == 201

    def test_returned_budget_matches_input(self, client):
        data = client.post('/api/budgets', json=NEW_BUDGET).get_json()
        assert data['category'] == NEW_BUDGET['category']
        assert data['limit'] == NEW_BUDGET['limit']

    def test_returned_budget_has_id(self, client):
        data = client.post('/api/budgets', json=NEW_BUDGET).get_json()
        assert 'id' in data and len(data['id']) > 0

    def test_new_budget_spent_is_zero(self, client):
        data = client.post('/api/budgets', json=NEW_BUDGET).get_json()
        assert data['spent'] == 0.0

    def test_budget_persisted(self, client):
        client.post('/api/budgets', json=NEW_BUDGET)
        budgets = client.get('/api/budgets').get_json()
        assert len(budgets) == 1

    def test_duplicate_category_returns_409(self, seeded_client):
        c, _ = seeded_client
        resp = c.post('/api/budgets', json={'category': 'Utilities', 'limit': 100.0})
        assert resp.status_code == 409

    def test_duplicate_error_body_contains_message(self, seeded_client):
        c, _ = seeded_client
        data = c.post('/api/budgets', json={'category': 'Utilities', 'limit': 100.0}).get_json()
        assert 'error' in data


# ── PATCH /api/budgets/<id> ───────────────────────────────────────────────────

class TestUpdateBudget:
    def test_update_limit(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/budgets/{ids["budget"]}', json={'limit': 999.0})
        assert resp.status_code == 200
        assert resp.get_json()['limit'] == 999.0

    def test_update_category(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/budgets/{ids["budget"]}', json={'category': 'Home'})
        assert resp.get_json()['category'] == 'Home'

    def test_empty_body_returns_400(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/budgets/{ids["budget"]}', json={})
        assert resp.status_code == 400

    def test_invalid_fields_returns_400(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/budgets/{ids["budget"]}', json={'bogus': 'x'})
        assert resp.status_code == 400

    def test_nonexistent_budget_returns_404(self, client):
        resp = client.patch('/api/budgets/does-not-exist', json={'limit': 100.0})
        assert resp.status_code == 404

    def test_spent_is_recalculated_after_category_change(self, seeded_client):
        """After changing category, spent should reflect the new category's bills."""
        c, ids = seeded_client
        # The 'Utilities' budget has spent=85.0 from the seeded bill.
        # Changing category to 'Car' (no bills) should make spent=0.
        resp = c.patch(f'/api/budgets/{ids["budget"]}', json={'category': 'Car'})
        assert resp.get_json()['spent'] == 0.0


# ── DELETE /api/budgets/<id> ──────────────────────────────────────────────────

class TestDeleteBudget:
    def test_delete_returns_204(self, seeded_client):
        c, ids = seeded_client
        resp = c.delete(f'/api/budgets/{ids["budget"]}')
        assert resp.status_code == 204

    def test_delete_removes_budget(self, seeded_client):
        c, ids = seeded_client
        c.delete(f'/api/budgets/{ids["budget"]}')
        budgets = c.get('/api/budgets').get_json()
        assert all(b['id'] != ids['budget'] for b in budgets)

    def test_delete_nonexistent_is_idempotent(self, client):
        resp = client.delete('/api/budgets/does-not-exist')
        assert resp.status_code == 204
