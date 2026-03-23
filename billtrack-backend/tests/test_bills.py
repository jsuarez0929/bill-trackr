"""
Tests for /api/bills endpoints.

Endpoints covered
-----------------
GET    /api/bills
POST   /api/bills
PATCH  /api/bills/<id>
DELETE /api/bills/<id>
GET    /api/bills/<id>/history
"""

import json
import pytest
from tests.conftest import BILL_ID, PERIOD_ID, ENTRY_ID


# ── Helpers ──────────────────────────────────────────────────────────────────

NEW_BILL = {
    'name': 'Internet',
    'amount': 60.0,
    'dueDate': '2024-02-05',
    'category': 'Utilities',
}


# ── GET /api/bills ────────────────────────────────────────────────────────────

class TestGetBills:
    def test_returns_empty_list_when_no_bills(self, client):
        resp = client.get('/api/bills')
        assert resp.status_code == 200
        assert resp.get_json() == []

    def test_returns_all_bills(self, seeded_client):
        c, _ = seeded_client
        resp = c.get('/api/bills')
        data = resp.get_json()
        assert resp.status_code == 200
        assert len(data) == 1
        assert data[0]['id'] == BILL_ID

    def test_response_shape_matches_serializer(self, seeded_client):
        c, _ = seeded_client
        bill = c.get('/api/bills').get_json()[0]
        assert set(bill.keys()) == {'id', 'name', 'amount', 'dueDate', 'category', 'isPaid'}

    def test_isPaid_is_boolean(self, seeded_client):
        c, _ = seeded_client
        bill = c.get('/api/bills').get_json()[0]
        assert isinstance(bill['isPaid'], bool)
        assert bill['isPaid'] is False

    def test_bills_ordered_na_due_date_last(self, client):
        """Bills with dueDate 'n/a' should sort after dated bills."""
        import database
        conn = database.get_db()
        conn.execute(
            "INSERT INTO bills (id, name, amount, due_date, category, is_paid) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            ('id-na', 'Misc', 10.0, 'n/a', 'Misc', 0)
        )
        conn.execute(
            "INSERT INTO bills (id, name, amount, due_date, category, is_paid) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            ('id-dated', 'Dated', 20.0, '2024-01-05', 'Misc', 0)
        )
        conn.commit()
        data = client.get('/api/bills').get_json()
        ids = [b['id'] for b in data]
        assert ids.index('id-dated') < ids.index('id-na')


# ── POST /api/bills ───────────────────────────────────────────────────────────

class TestCreateBill:
    def test_creates_bill_and_returns_201(self, client):
        resp = client.post('/api/bills', json=NEW_BILL)
        assert resp.status_code == 201

    def test_returned_bill_matches_input(self, client):
        data = client.post('/api/bills', json=NEW_BILL).get_json()
        assert data['name'] == NEW_BILL['name']
        assert data['amount'] == NEW_BILL['amount']
        assert data['dueDate'] == NEW_BILL['dueDate']
        assert data['category'] == NEW_BILL['category']
        assert data['isPaid'] is False

    def test_returned_bill_has_generated_id(self, client):
        data = client.post('/api/bills', json=NEW_BILL).get_json()
        assert 'id' in data
        assert len(data['id']) > 0

    def test_bill_persisted_in_db(self, client):
        client.post('/api/bills', json=NEW_BILL)
        bills = client.get('/api/bills').get_json()
        assert len(bills) == 1
        assert bills[0]['name'] == 'Internet'

    def test_multiple_bills_each_get_unique_id(self, client):
        r1 = client.post('/api/bills', json=NEW_BILL).get_json()
        r2 = client.post('/api/bills', json={**NEW_BILL, 'name': 'Water'}).get_json()
        assert r1['id'] != r2['id']


# ── PATCH /api/bills/<id> ─────────────────────────────────────────────────────

class TestUpdateBill:
    def test_update_name(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/bills/{ids["bill"]}', json={'name': 'Gas'})
        assert resp.status_code == 200
        assert resp.get_json()['name'] == 'Gas'

    def test_update_amount(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/bills/{ids["bill"]}', json={'amount': 99.99})
        assert resp.get_json()['amount'] == 99.99

    def test_update_due_date(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/bills/{ids["bill"]}', json={'dueDate': '2024-02-01'})
        assert resp.get_json()['dueDate'] == '2024-02-01'

    def test_update_category(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/bills/{ids["bill"]}', json={'category': 'Home'})
        assert resp.get_json()['category'] == 'Home'

    def test_toggle_is_paid_true(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/bills/{ids["bill"]}', json={'isPaid': True})
        assert resp.get_json()['isPaid'] is True

    def test_toggle_is_paid_false(self, seeded_client):
        c, ids = seeded_client
        c.patch(f'/api/bills/{ids["bill"]}', json={'isPaid': True})
        resp = c.patch(f'/api/bills/{ids["bill"]}', json={'isPaid': False})
        assert resp.get_json()['isPaid'] is False

    def test_empty_body_returns_400(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/bills/{ids["bill"]}', json={})
        assert resp.status_code == 400

    def test_no_valid_fields_returns_400(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/bills/{ids["bill"]}', json={'bogusField': 'x'})
        assert resp.status_code == 400

    def test_nonexistent_bill_returns_404(self, client):
        resp = client.patch('/api/bills/does-not-exist', json={'name': 'X'})
        assert resp.status_code == 404

    def test_patch_does_not_affect_other_fields(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/bills/{ids["bill"]}', json={'name': 'Updated'})
        data = resp.get_json()
        assert data['amount'] == 85.0
        assert data['category'] == 'Utilities'


# ── DELETE /api/bills/<id> ────────────────────────────────────────────────────

class TestDeleteBill:
    def test_delete_returns_204(self, seeded_client):
        c, ids = seeded_client
        resp = c.delete(f'/api/bills/{ids["bill"]}')
        assert resp.status_code == 204

    def test_delete_removes_bill_from_db(self, seeded_client):
        c, ids = seeded_client
        c.delete(f'/api/bills/{ids["bill"]}')
        bills = c.get('/api/bills').get_json()
        assert all(b['id'] != ids['bill'] for b in bills)

    def test_delete_nonexistent_is_idempotent(self, client):
        resp = client.delete('/api/bills/does-not-exist')
        assert resp.status_code == 204

    def test_delete_response_body_is_empty(self, seeded_client):
        c, ids = seeded_client
        resp = c.delete(f'/api/bills/{ids["bill"]}')
        assert resp.data == b''


# ── GET /api/bills/<id>/history ───────────────────────────────────────────────

class TestBillHistory:
    def test_returns_empty_list_when_no_history(self, seeded_client):
        c, ids = seeded_client
        # Insert a fresh bill with no tracking entries
        c.post('/api/bills', json=NEW_BILL)
        bills = c.get('/api/bills').get_json()
        new_id = next(b['id'] for b in bills if b['name'] == 'Internet')
        resp = c.get(f'/api/bills/{new_id}/history')
        assert resp.status_code == 200
        assert resp.get_json() == []

    def test_returns_history_for_bill(self, seeded_client):
        c, ids = seeded_client
        resp = c.get(f'/api/bills/{ids["bill"]}/history')
        assert resp.status_code == 200
        data = resp.get_json()
        assert len(data) == 1

    def test_history_entry_shape(self, seeded_client):
        c, ids = seeded_client
        entry = c.get(f'/api/bills/{ids["bill"]}/history').get_json()[0]
        assert set(entry.keys()) == {'year', 'month', 'amount', 'isPaid'}

    def test_history_isPaid_is_boolean(self, seeded_client):
        c, ids = seeded_client
        entry = c.get(f'/api/bills/{ids["bill"]}/history').get_json()[0]
        assert isinstance(entry['isPaid'], bool)

    def test_history_values_match_seeded_data(self, seeded_client):
        c, ids = seeded_client
        entry = c.get(f'/api/bills/{ids["bill"]}/history').get_json()[0]
        assert entry['year'] == 2024
        assert entry['month'] == 1
        assert entry['amount'] == 85.0
        assert entry['isPaid'] is False

    def test_history_capped_at_12_entries(self, seeded_client):
        """History endpoint returns at most 12 rows regardless of how many exist."""
        c, ids = seeded_client
        import database
        conn = database.get_db()
        # Seed 13 extra periods/entries for the same bill
        for i in range(2, 16):
            year = 2024 + (i // 12)
            month = i % 12 or 12
            pid = f'period-extra-{i:04d}'
            eid = f'entry-extra-{i:04d}'
            conn.execute(
                "INSERT OR IGNORE INTO monthly_periods (id, year, month, status) "
                "VALUES (?, ?, ?, 'closed')",
                (pid, year, month)
            )
            conn.execute(
                "INSERT INTO monthly_bill_entries "
                "(id, period_id, bill_id, name, amount, due_date, category, is_paid) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (eid, pid, ids['bill'], 'Electric', 85.0, '2024-01-15', 'Utilities', 1)
            )
        conn.commit()
        data = c.get(f'/api/bills/{ids["bill"]}/history').get_json()
        assert len(data) <= 12
