# BillTrack — Development Roadmap

---

## Phase 0 — Shared Foundation *(do first — everything depends on this)*

- [x] **0.1** Extend DB schema: add 4 new tables to `schema.sql`
  - `debts` (id, name, type, balance, amount, due_date, interest_rate)
  - `monthly_periods` (id, year, month, status, closed_at) — UNIQUE(year, month)
  - `monthly_bill_entries` (id, period_id, bill_id, name, amount, due_date, category, is_paid)
  - `debt_payment_history` (id, debt_id, paid_at, amount)
- [x] **0.2** Extend TypeScript types: add `Debt`, `MonthlyPeriod`, `MonthlyBillEntry`, `DebtPaymentHistory` interfaces to `types.ts`
- [x] **0.3** Extract `API_BASE` into `src/api.ts` to avoid duplication across components

---

## Phase 1 — Bill Tracking

- [x] **1.1** Backend: create `routes/tracking.py` with period + entry endpoints, register in `app.py`
  - `GET /api/tracking/periods` — list all periods
  - `POST /api/tracking/periods` — create period for `{year, month}`, auto-seed entries from current bills (snapshot)
  - `GET /api/tracking/periods/<id>/entries` — list entries for a period
  - `PATCH /api/tracking/entries/<id>` — toggle `is_paid` (returns 409 if period is closed)
  - `POST /api/tracking/periods/<id>/close` — close out a month
- [x] **1.2** Frontend: add "Bills" / "Tracking" sub-tab navigation inside the Billing section (`App.tsx`)
- [x] **1.3** Frontend: create `BillingTracker.tsx`
  - Month/year selector with prev/next arrows
  - "Open Month" button seeds entries from current bill list
  - Entry rows: name, category badge, amount, due date, paid checkbox
  - Summary footer: total / paid / remaining
  - Closed months: checkboxes disabled, "Close Month" button hidden

---

## Phase 2 — Bill Detail View

- [x] **2.1** Backend: add `GET /bills/<id>/history` endpoint to `routes/bills.py` (last 12 months from `monthly_bill_entries`)
- [x] **2.2** Extend `AddBillModal.tsx` to support edit mode via optional `initialValues` and `onEdit` props
- [x] **2.3** Frontend: create `BillDetailPanel.tsx`
  - Slide-in panel (motion/react animation)
  - Bill info grid: amount, due date, category, paid status
  - Edit button (opens modal in edit mode) + Delete button (with confirm step)
  - 12-month historical amount BarChart (Recharts)
- [x] **2.4** Wire `BillDetailPanel` into `BillList.tsx` (clickable rows) and `App.tsx` (selectedBill state, edit/delete handlers)
- [x] **2.5** Add delete bill support: confirm step in `BillDetailPanel`, `DELETE /bills/<id>` handler in `App.tsx`, remove bill from state and close panel on success

---

## Phase 3 — Debt Section

- [ ] **3.1** Backend: create `routes/debts.py` with full CRUD + payment + history endpoints, register in `app.py`
  - `GET /api/debts`
  - `POST /api/debts`
  - `PATCH /api/debts/<id>`
  - `DELETE /api/debts/<id>`
  - `GET /api/debts/<id>/history`
  - `POST /api/debts/<id>/payments` — record payment, decrements `balance`
- [ ] **3.2** `App.tsx`: add `'debt'` tab, debt state + fetch/handlers, Debt `SidebarLink` + `MobileNavLink`
- [ ] **3.3** Frontend: create `AddDebtModal.tsx` (name, type, balance, monthly payment, due date, interest rate; includes edit mode)
- [ ] **3.4** Frontend: create `DebtSection.tsx` (total debt banner, stat cards by type, renders `DebtList`)
- [ ] **3.5** Frontend: create `DebtList.tsx` (name, type badge, balance, payment, interest rate, due date — clickable rows)
- [ ] **3.6** Frontend: create `DebtDetailPanel.tsx`
  - Key metrics: balance, interest rate, monthly payment, due date
  - Record Payment: inline input + button → `POST /debts/:id/payments`
  - Amortization schedule table (computed client-side via `calculateAmortization()` in `utils.ts`)
  - Payment history BarChart (Recharts)
- [ ] **3.7** Wire `DebtDetailPanel` into `App.tsx` (`selectedDebt` state, passed through `DebtSection` → `DebtList`)

---

## Phase 4 — Dashboard Redesign *(after Phase 3.2)*

- [ ] **4.1** Replace BillList with a 4-card summary strip across the top: Total Bills This Month `$X` · Paid `$X` · Remaining `$X` · Total Debt `$X`
- [ ] **4.2** Add "Bills Due Soon" pane — next 5 unpaid bills sorted by due date with urgency color coding (🔴 ≤3 days, 🟡 ≤7 days, 🟢 further out)
- [ ] **4.3** Add "This Month's Snapshot" pane — progress bar (X of Y bills paid), paid/remaining/total amounts, next due bill, "Go to Tracking →" link. Empty state if no period opened yet.
- [ ] **4.4** Add "Total Debt Banner" pane — prominent total balance with credit card vs loan breakdown
- [ ] **4.5** Simplify budget section on Dashboard to progress bars only; move pie chart exclusively to the Budgets tab

---

## Phase 5 — Statement Import *(deferred / lowest priority)*

- [ ] **5.1** Backend: create `routes/import_csv.py` — `POST /import/csv` multipart upload, match transactions to bills by name, upsert `monthly_bill_entries`
- [ ] **5.2** Frontend: create `ImportModal.tsx` — file input, month/year picker, preview matched/unmatched rows before committing. Add "Import Statement" button to Tracking sub-tab header.
