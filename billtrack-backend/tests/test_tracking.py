"""
Tests for /api/tracking endpoints.

Endpoints covered
-----------------
GET  /api/tracking/periods
POST /api/tracking/periods
GET  /api/tracking/periods/<id>/entries
PATCH /api/tracking/entries/<id>
POST /api/tracking/periods/<id>/close
"""

import pytest
from tests.conftest import PERIOD_ID, ENTRY_ID, BILL_ID


# ── GET /api/tracking/periods ─────────────────────────────────────────────────

class TestGetPeriods:
    def test_returns_empty_list_when_no_periods(self, client):
        resp = client.get('/api/tracking/periods')
        assert resp.status_code == 200
        assert resp.get_json() == []

    def test_returns_seeded_period(self, seeded_client):
        c, ids = seeded_client
        data = c.get('/api/tracking/periods').get_json()
        assert len(data) == 1
        assert data[0]['id'] == ids['period']

    def test_period_response_shape(self, seeded_client):
        c, _ = seeded_client
        period = c.get('/api/tracking/periods').get_json()[0]
        assert set(period.keys()) == {'id', 'year', 'month', 'status', 'closedAt'}

    def test_open_period_has_null_closed_at(self, seeded_client):
        c, _ = seeded_client
        period = c.get('/api/tracking/periods').get_json()[0]
        assert period['closedAt'] is None

    def test_periods_ordered_by_year_month_desc(self, client):
        import database
        conn = database.get_db()
        conn.execute(
            "INSERT INTO monthly_periods (id, year, month, status) VALUES (?, ?, ?, 'open')",
            ('p-2023-12', 2023, 12)
        )
        conn.execute(
            "INSERT INTO monthly_periods (id, year, month, status) VALUES (?, ?, ?, 'open')",
            ('p-2024-03', 2024, 3)
        )
        conn.commit()
        data = client.get('/api/tracking/periods').get_json()
        # Newest first
        assert data[0]['id'] == 'p-2024-03'
        assert data[1]['id'] == 'p-2023-12'


# ── POST /api/tracking/periods ────────────────────────────────────────────────

class TestCreatePeriod:
    def test_creates_new_period_returns_201(self, client):
        resp = client.post('/api/tracking/periods', json={'year': 2024, 'month': 6})
        assert resp.status_code == 201

    def test_returned_period_shape(self, client):
        data = client.post('/api/tracking/periods', json={'year': 2024, 'month': 6}).get_json()
        assert set(data.keys()) == {'id', 'year', 'month', 'status', 'closedAt'}

    def test_returned_period_has_open_status(self, client):
        data = client.post('/api/tracking/periods', json={'year': 2024, 'month': 6}).get_json()
        assert data['status'] == 'open'

    def test_returned_period_year_month_match_input(self, client):
        data = client.post('/api/tracking/periods', json={'year': 2025, 'month': 3}).get_json()
        assert data['year'] == 2025
        assert data['month'] == 3

    def test_missing_year_returns_400(self, client):
        resp = client.post('/api/tracking/periods', json={'month': 6})
        assert resp.status_code == 400

    def test_missing_month_returns_400(self, client):
        resp = client.post('/api/tracking/periods', json={'year': 2024})
        assert resp.status_code == 400

    def test_missing_both_returns_400(self, client):
        resp = client.post('/api/tracking/periods', json={})
        assert resp.status_code == 400

    def test_idempotent_returns_existing_period_with_200(self, seeded_client):
        """POSTing the same year/month should return the existing period, not a duplicate."""
        c, ids = seeded_client
        resp = c.post('/api/tracking/periods', json={'year': 2024, 'month': 1})
        assert resp.status_code == 200
        assert resp.get_json()['id'] == ids['period']

    def test_idempotent_does_not_duplicate_period(self, seeded_client):
        c, ids = seeded_client
        c.post('/api/tracking/periods', json={'year': 2024, 'month': 1})
        periods = c.get('/api/tracking/periods').get_json()
        jan_periods = [p for p in periods if p['year'] == 2024 and p['month'] == 1]
        assert len(jan_periods) == 1

    def test_seeds_entries_from_current_bills(self, seeded_client):
        """When a new period is created, each existing bill gets a snapshot entry."""
        c, ids = seeded_client
        resp = c.post('/api/tracking/periods', json={'year': 2024, 'month': 7})
        period_id = resp.get_json()['id']
        entries = c.get(f'/api/tracking/periods/{period_id}/entries').get_json()
        assert len(entries) == 1
        assert entries[0]['name'] == 'Electric'
        assert entries[0]['amount'] == 85.0

    def test_creates_entries_with_is_paid_false(self, seeded_client):
        c, ids = seeded_client
        resp = c.post('/api/tracking/periods', json={'year': 2024, 'month': 8})
        period_id = resp.get_json()['id']
        entries = c.get(f'/api/tracking/periods/{period_id}/entries').get_json()
        assert all(e['isPaid'] is False for e in entries)

    def test_no_entries_when_no_bills_exist(self, client):
        resp = client.post('/api/tracking/periods', json={'year': 2024, 'month': 6})
        period_id = resp.get_json()['id']
        entries = client.get(f'/api/tracking/periods/{period_id}/entries').get_json()
        assert entries == []


# ── GET /api/tracking/periods/<id>/entries ────────────────────────────────────

class TestGetEntries:
    def test_returns_entries_for_period(self, seeded_client):
        c, ids = seeded_client
        resp = c.get(f'/api/tracking/periods/{ids["period"]}/entries')
        assert resp.status_code == 200
        data = resp.get_json()
        assert len(data) == 1
        assert data[0]['id'] == ids['entry']

    def test_entry_response_shape(self, seeded_client):
        c, ids = seeded_client
        entry = c.get(f'/api/tracking/periods/{ids["period"]}/entries').get_json()[0]
        assert set(entry.keys()) == {
            'id', 'periodId', 'billId', 'name', 'amount', 'dueDate', 'category', 'isPaid'
        }

    def test_entry_isPaid_is_boolean(self, seeded_client):
        c, ids = seeded_client
        entry = c.get(f'/api/tracking/periods/{ids["period"]}/entries').get_json()[0]
        assert isinstance(entry['isPaid'], bool)

    def test_entry_values_match_seeded_data(self, seeded_client):
        c, ids = seeded_client
        entry = c.get(f'/api/tracking/periods/{ids["period"]}/entries').get_json()[0]
        assert entry['name'] == 'Electric'
        assert entry['amount'] == 85.0
        assert entry['category'] == 'Utilities'
        assert entry['billId'] == ids['bill']
        assert entry['periodId'] == ids['period']

    def test_nonexistent_period_returns_404(self, client):
        resp = client.get('/api/tracking/periods/does-not-exist/entries')
        assert resp.status_code == 404


# ── PATCH /api/tracking/entries/<id> ─────────────────────────────────────────

class TestUpdateEntry:
    def test_mark_entry_as_paid(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/tracking/entries/{ids["entry"]}', json={'isPaid': True})
        assert resp.status_code == 200
        assert resp.get_json()['isPaid'] is True

    def test_mark_entry_as_unpaid(self, seeded_client):
        c, ids = seeded_client
        c.patch(f'/api/tracking/entries/{ids["entry"]}', json={'isPaid': True})
        resp = c.patch(f'/api/tracking/entries/{ids["entry"]}', json={'isPaid': False})
        assert resp.get_json()['isPaid'] is False

    def test_returned_entry_shape(self, seeded_client):
        c, ids = seeded_client
        entry = c.patch(
            f'/api/tracking/entries/{ids["entry"]}', json={'isPaid': True}
        ).get_json()
        assert set(entry.keys()) == {
            'id', 'periodId', 'billId', 'name', 'amount', 'dueDate', 'category', 'isPaid'
        }

    def test_missing_isPaid_field_returns_400(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(f'/api/tracking/entries/{ids["entry"]}', json={})
        assert resp.status_code == 400

    def test_null_body_returns_400(self, seeded_client):
        c, ids = seeded_client
        resp = c.patch(
            f'/api/tracking/entries/{ids["entry"]}',
            data='not json',
            content_type='application/json'
        )
        assert resp.status_code == 400

    def test_nonexistent_entry_returns_404(self, client):
        resp = client.patch('/api/tracking/entries/does-not-exist', json={'isPaid': True})
        assert resp.status_code == 404

    def test_cannot_update_entry_in_closed_period(self, seeded_client):
        """Modifying an entry whose parent period is closed should yield 409."""
        c, ids = seeded_client
        # Close the period first
        c.post(f'/api/tracking/periods/{ids["period"]}/close')
        resp = c.patch(f'/api/tracking/entries/{ids["entry"]}', json={'isPaid': True})
        assert resp.status_code == 409

    def test_closed_period_error_message(self, seeded_client):
        c, ids = seeded_client
        c.post(f'/api/tracking/periods/{ids["period"]}/close')
        data = c.patch(
            f'/api/tracking/entries/{ids["entry"]}', json={'isPaid': True}
        ).get_json()
        assert 'error' in data


# ── POST /api/tracking/periods/<id>/close ────────────────────────────────────

class TestClosePeriod:
    def test_close_open_period_returns_200(self, seeded_client):
        c, ids = seeded_client
        resp = c.post(f'/api/tracking/periods/{ids["period"]}/close')
        assert resp.status_code == 200

    def test_closed_period_status_is_closed(self, seeded_client):
        c, ids = seeded_client
        data = c.post(f'/api/tracking/periods/{ids["period"]}/close').get_json()
        assert data['status'] == 'closed'

    def test_closed_period_has_closed_at_timestamp(self, seeded_client):
        c, ids = seeded_client
        data = c.post(f'/api/tracking/periods/{ids["period"]}/close').get_json()
        assert data['closedAt'] is not None
        assert len(data['closedAt']) > 0

    def test_close_nonexistent_period_returns_404(self, client):
        resp = client.post('/api/tracking/periods/does-not-exist/close')
        assert resp.status_code == 404

    def test_close_already_closed_period_is_idempotent(self, seeded_client):
        """Closing an already-closed period should return 200 and not error."""
        c, ids = seeded_client
        c.post(f'/api/tracking/periods/{ids["period"]}/close')
        resp = c.post(f'/api/tracking/periods/{ids["period"]}/close')
        assert resp.status_code == 200
        assert resp.get_json()['status'] == 'closed'

    def test_closed_at_timestamp_not_updated_on_second_close(self, seeded_client):
        """The closedAt timestamp should not change when closing again."""
        c, ids = seeded_client
        first = c.post(f'/api/tracking/periods/{ids["period"]}/close').get_json()
        second = c.post(f'/api/tracking/periods/{ids["period"]}/close').get_json()
        assert first['closedAt'] == second['closedAt']

    def test_response_shape(self, seeded_client):
        c, ids = seeded_client
        data = c.post(f'/api/tracking/periods/{ids["period"]}/close').get_json()
        assert set(data.keys()) == {'id', 'year', 'month', 'status', 'closedAt'}
