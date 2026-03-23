"""
Tests for /api/debts endpoints.

Endpoints covered
-----------------
GET    /api/debts
POST   /api/debts
PATCH  /api/debts/<id>
DELETE /api/debts/<id>
POST   /api/debts/<id>/payments
GET    /api/debts/<id>/history
"""

import pytest
from tests.conftest import DEBT_ID


NEW_DEBT = {
    'name': 'Student Loan',
    'type': 'loan',
    'balance': 15000.0,
    'amount': 250.0,
    'dueDate': '2024-03-01',
    'interestRate': 0.05,
}


# ── GET /api/debts ────────────────────────────────────────────────────────────

class TestGetDebts:
    def test_returns_empty_list_when_no_debts(self, client):
        resp = client.get('/api/debts')
        assert resp.status_code == 200
        assert resp.get_json() == []

    def test_returns_seeded_debt(self, seeded_client):
        c, ids = seeded_client
        data = c.get('/api/debts').get_json()
        assert len(data) == 1
        assert data[0]['id'] == ids['debt']

    def test_response_shape(self, seeded_client):
        c, _ = seeded_client
        debt = c.get('/api/debts').get_json()[0]
        assert set(debt.keys()) == {
            'id', 'name', 'type', 'balance', 'amount', 'dueDate', 'interestRate'
        }

    def test_seeded_values_correct(self, seeded_client):
        c, ids = seeded_client
        debt = c.get('/api/debts').get_json()[0]
        assert debt['name'] == 'Visa Card'
        assert debt['type'] == 'credit_card'
        assert debt['balance'] == 3000.0
        assert debt['amount'] == 150.0
        assert debt['dueDate'] == '2024-01-20'
        assert debt['interestRate'] == 0.24

    def test_debts_ordered_by_due_date(self, client):
        import database
        conn = database.get_db()
        conn.execute(
            "INSERT INTO debts (id, name, type, balance, amount, due_date, interest_rate) "
            "VALUES ('d-late', 'Late', 'loan', 100, 10, '2024-03-01', 0.05)"
        )
        conn.execute(
            "INSERT INTO debts (id, name, type, balance, amount, due_date, interest_rate) "
            "VALUES ('d-early', 'Early', 'loan', 100, 10, '2024-01-01', 0.05)"
        )
        conn.commit()
        data = client.get('/api/debts').get_json()
        assert data[0]['id'] == 'd-early'
        assert data[1]['id'] == 'd-late'


# ── POST /api/debts ───────────────────────────────────────────────────────────

class TestCreateDebt:
    def test_creates_debt_returns_201(self, client):
        resp = client.post('/api/debts', json=NEW_DEBT)
        assert resp.status_code == 201

    def test_returned_debt_matches_input(self, client):
        data = client.post('/api/debts', json=NEW_DEBT).get_json()
        assert data['name'] == NEW_DEBT['name']
        assert data['type'] == NEW_DEBT['type']
        assert data['balance'] == NEW_DEBT['balance']
        assert data['amount'] == NEW_DEBT['amount']
        assert data['dueDate'] == NEW_DEBT['dueDate']
        assert data['interestRate'] == NEW_DEBT['interestRate']

    def test_returned_debt_has_generated_id(self, client):
        data = client.post('/api/debts', json=NEW_DEBT).get_json()
        assert 'id' in data and len(data['id']) > 0

    def test_debt_persisted(self, client):
        client.post('/api/debts', json=NEW_DEBT)
        debts = client.get('/api/debts').get_json()
        assert len(debts) == 1

    def test_creates_credit_card_type(self, client):
        payload = {**NEW_DEBT, 'type': 'credit_card'}
        data = client.post('/api/debts', json=payload).get_json()
        assert data['type'] == 'credit_card'


# ── PATCH /api/debts/<id> ─────────────────────────────────────────────────────

class TestUpdateDebt:
    def test_update_name(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/debts/{ids["debt"]}', json={'name': 'MasterCard'})
        assert resp.status_code == 200
        assert resp.get_json()['name'] == 'MasterCard'

    def test_update_balance(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/debts/{ids["debt"]}', json={'balance': 2500.0})
        assert resp.get_json()['balance'] == 2500.0

    def test_update_amount(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/debts/{ids["debt"]}', json={'amount': 200.0})
        assert resp.get_json()['amount'] == 200.0

    def test_update_due_date(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/debts/{ids["debt"]}', json={'dueDate': '2024-02-15'})
        assert resp.get_json()['dueDate'] == '2024-02-15'

    def test_update_interest_rate(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/debts/{ids["debt"]}', json={'interestRate': 0.18})
        assert resp.get_json()['interestRate'] == 0.18

    def test_update_type(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/debts/{ids["debt"]}', json={'type': 'loan'})
        assert resp.get_json()['type'] == 'loan'

    def test_empty_body_returns_400(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/debts/{ids["debt"]}', json={})
        assert resp.status_code == 400

    def test_invalid_fields_returns_400(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/debts/{ids["debt"]}', json={'bogus': 'x'})
        assert resp.status_code == 400

    def test_nonexistent_debt_returns_404(self, client):
        resp = client.patch('/api/debts/does-not-exist', json={'name': 'X'})
        assert resp.status_code == 404

    def test_patch_preserves_unmodified_fields(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/debts/{ids["debt"]}', json={'name': 'New Name'})
        data = resp.get_json()
        assert data['balance'] == 3000.0
        assert data['interestRate'] == 0.24


# ── DELETE /api/debts/<id> ────────────────────────────────────────────────────

class TestDeleteDebt:
    def test_delete_returns_204(self, seeded_client):
        c, ids = seeded_client
        resp = c.delete(f'/api/debts/{ids["debt"]}')
        assert resp.status_code == 204

    def test_delete_removes_debt(self, seeded_client):
        c, ids = seeded_client
        c.delete(f'/api/debts/{ids["debt"]}')
        debts = c.get('/api/debts').get_json()
        assert all(d['id'] != ids['debt'] for d in debts)

    def test_delete_nonexistent_is_idempotent(self, client):
        resp = client.delete('/api/debts/does-not-exist')
        assert resp.status_code == 204

    def test_delete_response_body_is_empty(self, seeded_client):
        c, ids = seeded_client
        resp = c.delete(f'/api/debts/{ids["debt"]}')
        assert resp.data == b''

    def test_delete_debt_removes_it_from_list(self, seeded_client):
        """After deletion the debt no longer appears in GET /api/debts."""
        c, ids = seeded_client
        c.delete(f'/api/debts/{ids["debt"]}')
        debts = c.get('/api/debts').get_json()
        assert all(d['id'] != ids['debt'] for d in debts)


# ── POST /api/debts/<id>/payments ─────────────────────────────────────────────

class TestRecordPayment:
    def test_record_payment_returns_201(self, seeded_client):
        c, ids = seeded_client
        resp = c.post(f'/api/debts/{ids["debt"]}/payments', json={'amount': 150.0})
        assert resp.status_code == 201

    def test_payment_decrements_balance(self, seeded_client):
        c, ids = seeded_client
        data = c.post(
            f'/api/debts/{ids["debt"]}/payments', json={'amount': 500.0}
        ).get_json()
        assert data['balance'] == 2500.0

    def test_payment_floors_balance_at_zero(self, seeded_client):
        """Paying more than the balance should floor the balance at 0."""
        c, ids = seeded_client
        data = c.post(
            f'/api/debts/{ids["debt"]}/payments', json={'amount': 99999.0}
        ).get_json()
        assert data['balance'] == 0.0

    def test_returned_debt_shape_after_payment(self, seeded_client):
        c, ids = seeded_client
        data = c.post(
            f'/api/debts/{ids["debt"]}/payments', json={'amount': 100.0}
        ).get_json()
        assert set(data.keys()) == {
            'id', 'name', 'type', 'balance', 'amount', 'dueDate', 'interestRate'
        }

    def test_zero_amount_returns_400(self, seeded_client):
        c, ids = seeded_client
        resp = c.post(f'/api/debts/{ids["debt"]}/payments', json={'amount': 0})
        assert resp.status_code == 400

    def test_negative_amount_returns_400(self, seeded_client):
        c, ids = seeded_client
        resp = c.post(f'/api/debts/{ids["debt"]}/payments', json={'amount': -50.0})
        assert resp.status_code == 400

    def test_missing_amount_returns_400(self, seeded_client):
        c, ids = seeded_client
        resp = c.post(f'/api/debts/{ids["debt"]}/payments', json={})
        assert resp.status_code == 400

    def test_nonexistent_debt_returns_404(self, client):
        resp = client.post('/api/debts/does-not-exist/payments', json={'amount': 100.0})
        assert resp.status_code == 404

    def test_payment_recorded_in_history(self, seeded_client):
        """After a payment, history endpoint should contain the new entry."""
        c, ids = seeded_client
        c.post(f'/api/debts/{ids["debt"]}/payments', json={'amount': 200.0})
        history = c.get(f'/api/debts/{ids["debt"]}/history').get_json()
        # The seeded fixture already has 1 payment; now there should be 2
        assert len(history) == 2

    def test_custom_paidAt_is_stored(self, seeded_client):
        """Caller can provide a paidAt timestamp that overrides the server default."""
        c, ids = seeded_client
        custom_ts = '2024-06-15T12:00:00+00:00'
        c.post(
            f'/api/debts/{ids["debt"]}/payments',
            json={'amount': 100.0, 'paidAt': custom_ts}
        )
        history = c.get(f'/api/debts/{ids["debt"]}/history').get_json()
        paid_ats = [h['paidAt'] for h in history]
        assert custom_ts in paid_ats

    def test_multiple_payments_accumulate_balance_reduction(self, seeded_client):
        c, ids = seeded_client
        c.post(f'/api/debts/{ids["debt"]}/payments', json={'amount': 500.0})
        data = c.post(
            f'/api/debts/{ids["debt"]}/payments', json={'amount': 500.0}
        ).get_json()
        assert data['balance'] == 2000.0


# ── GET /api/debts/<id>/history ───────────────────────────────────────────────

class TestGetPaymentHistory:
    def test_returns_seeded_payment(self, seeded_client):
        c, ids = seeded_client
        data = c.get(f'/api/debts/{ids["debt"]}/history').get_json()
        assert len(data) == 1

    def test_payment_history_shape(self, seeded_client):
        c, ids = seeded_client
        entry = c.get(f'/api/debts/{ids["debt"]}/history').get_json()[0]
        assert set(entry.keys()) == {'id', 'debtId', 'paidAt', 'amount'}

    def test_payment_values_match_seeded_data(self, seeded_client):
        c, ids = seeded_client
        entry = c.get(f'/api/debts/{ids["debt"]}/history').get_json()[0]
        assert entry['debtId'] == ids['debt']
        assert entry['amount'] == 150.0
        assert entry['paidAt'] == '2024-01-10T00:00:00+00:00'

    def test_returns_empty_list_for_debt_with_no_payments(self, client):
        resp = client.post('/api/debts', json=NEW_DEBT)
        debt_id = resp.get_json()['id']
        data = client.get(f'/api/debts/{debt_id}/history').get_json()
        assert data == []

    def test_history_capped_at_12_entries(self, seeded_client):
        """History endpoint returns at most 12 entries."""
        c, ids = seeded_client
        import database
        conn = database.get_db()
        for i in range(13):
            conn.execute(
                "INSERT INTO debt_payment_history (id, debt_id, paid_at, amount) "
                "VALUES (?, ?, ?, ?)",
                (f'pay-extra-{i:04d}', ids['debt'], f'2024-{(i % 12) + 1:02d}-01T00:00:00+00:00', 10.0)
            )
        conn.commit()
        data = c.get(f'/api/debts/{ids["debt"]}/history').get_json()
        assert len(data) <= 12

    def test_history_ordered_by_paid_at_desc(self, seeded_client):
        """Most recent payments should appear first."""
        c, ids = seeded_client
        c.post(
            f'/api/debts/{ids["debt"]}/payments',
            json={'amount': 50.0, 'paidAt': '2025-01-01T00:00:00+00:00'}
        )
        data = c.get(f'/api/debts/{ids["debt"]}/history').get_json()
        assert data[0]['paidAt'] > data[1]['paidAt']
