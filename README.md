# BillTrack

A personal finance app for tracking bills, managing debt, and monitoring budgets. Built with React and Flask.

## Features

- **Bill Management** — Add, edit, and delete bills with category tagging, due date tracking, and amount history
- **Monthly Bill Tracking** — Open a month to snapshot current bills, mark them paid throughout the month, then close it. Historical records are preserved regardless of future edits
- **Debt Tracking** — Track credit cards and loans with balance, interest rate, and monthly payment. View amortization schedules and record payments over time
- **Budget Monitoring** — Set category budgets and track spending with visual progress bars and pie chart breakdowns
- **Dashboard** — At-a-glance summary cards, bills due soon with urgency indicators, monthly snapshot progress, and total debt overview

## Tech Stack

| Layer    | Tech |
|----------|------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4 |
| Backend  | Python, Flask, SQLite |
| Charts   | Recharts |
| Animation | Motion (Framer Motion) |
| Icons    | Lucide React |

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.10+

### Run Locally

**Backend:**

```bash
cd billtrack-backend
pip install -r requirements.txt
python3 seed.py      # populate sample bills + budget categories
python3 app.py       # starts on http://localhost:5001
```

**Frontend:**

```bash
cd billtrack-frontend
npm install
npm run dev          # starts on http://localhost:3000
```

### Run with Docker

```bash
docker-compose up --build
```

This starts the backend on port 5001 and frontend on port 3000. SQLite data persists in a Docker volume.

## Project Structure

```
budget-app/
├── billtrack-backend/
│   ├── app.py              # Flask app factory + blueprint registration
│   ├── database.py         # SQLite connection management
│   ├── schema.sql          # Database schema (6 tables)
│   ├── seed.py             # Sample data seeder
│   └── routes/
│       ├── bills.py        # Bills CRUD + history
│       ├── budgets.py      # Budget categories
│       ├── tracking.py     # Monthly periods + bill entries
│       └── debts.py        # Debts CRUD + payments
├── billtrack-frontend/
│   └── src/
│       ├── App.tsx         # Root component, all state + tab navigation
│       ├── types.ts        # Shared TypeScript interfaces
│       ├── api.ts          # API base URL
│       ├── utils.ts        # Shared utilities (cn, formatting, amortization)
│       └── components/     # UI components
├── docker-compose.yml
├── TODO.md                 # Development roadmap
└── CLAUDE.md               # AI assistant guidance
```

## API

All endpoints are prefixed with `/api`. The backend returns camelCase JSON.

### Architecture

```mermaid
flowchart LR
    subgraph Frontend["React Frontend :3000"]
        App["App.tsx\n(state + routing)"]
        Dash[Dashboard]
        BL[BillList]
        BT[BillingTracker]
        DS[DebtSection]
        BO[BudgetOverview]
    end

    subgraph Backend["Flask Backend :5001"]
        BP["/api/bills"]
        BUP["/api/budgets"]
        TP["/api/tracking"]
        DP["/api/debts"]
    end

    subgraph DB["SQLite"]
        bills[(bills)]
        budgets[(budgets)]
        periods[(monthly_periods)]
        entries[(monthly_bill_entries)]
        debts[(debts)]
        payments[(debt_payment_history)]
    end

    App --> Dash & BL & BT & DS & BO
    Dash & BL --> BP
    BO --> BUP
    BT --> TP
    DS --> DP
    BP --> bills
    BUP --> budgets
    TP --> periods & entries
    DP --> debts & payments
```

### Monthly Tracking Lifecycle

```mermaid
sequenceDiagram
    actor User
    participant FE as Frontend
    participant API as Flask API
    participant DB as SQLite

    User->>FE: Open month (March 2026)
    FE->>API: POST /api/tracking/periods {year, month}
    API->>DB: INSERT monthly_periods
    API->>DB: SELECT * FROM bills
    API->>DB: INSERT monthly_bill_entries (snapshot)
    API-->>FE: 201 period + entries

    loop During the month
        User->>FE: Mark bill as paid
        FE->>API: PATCH /api/tracking/entries/:id {isPaid: true}
        API->>DB: UPDATE monthly_bill_entries
        API-->>FE: 200 updated entry
    end

    User->>FE: Close month
    FE->>API: POST /api/tracking/periods/:id/close
    API->>DB: UPDATE monthly_periods SET status='closed'
    API-->>FE: 200 closed period

    Note over DB: Snapshot is frozen — editing<br/>bills never changes past entries
```

### Debt Payment Flow

```mermaid
sequenceDiagram
    actor User
    participant FE as Frontend
    participant API as Flask API
    participant DB as SQLite

    User->>FE: Record payment ($500)
    FE->>API: POST /api/debts/:id/payments {amount}
    API->>DB: INSERT debt_payment_history
    API->>DB: UPDATE debts SET balance = balance - 500
    API-->>FE: 201 {debt, payment}
    FE->>FE: Update debt list + detail panel
```

### Bill CRUD Flow

```mermaid
sequenceDiagram
    actor User
    participant FE as Frontend
    participant API as Flask API
    participant DB as SQLite

    User->>FE: Add new bill
    FE->>API: POST /api/bills {name, amount, dueDate, category}
    API->>DB: INSERT bills
    API-->>FE: 201 bill

    User->>FE: Click bill → detail panel
    FE->>API: GET /api/bills/:id/history
    API->>DB: SELECT from monthly_bill_entries JOIN monthly_periods
    API-->>FE: 200 last 12 months

    User->>FE: Edit bill
    FE->>API: PATCH /api/bills/:id {amount: 150}
    API->>DB: UPDATE bills
    API-->>FE: 200 updated bill

    User->>FE: Delete bill
    FE->>API: DELETE /api/bills/:id
    API->>DB: DELETE FROM bills
    Note over DB: monthly_bill_entries.bill_id → SET NULL<br/>(history preserved)
    API-->>FE: 204
```

### Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/bills` | List all bills |
| POST | `/api/bills` | Create a bill |
| PATCH | `/api/bills/:id` | Update a bill |
| DELETE | `/api/bills/:id` | Delete a bill |
| GET | `/api/bills/:id/history` | Last 12 months of tracked amounts |
| GET | `/api/budgets` | List budgets |
| POST | `/api/budgets` | Create a budget category |
| GET | `/api/tracking/periods` | List all monthly periods |
| POST | `/api/tracking/periods` | Open a month (snapshots current bills) |
| GET | `/api/tracking/periods/:id/entries` | Get entries for a period |
| PATCH | `/api/tracking/entries/:id` | Toggle entry paid status |
| POST | `/api/tracking/periods/:id/close` | Close a month |
| GET | `/api/debts` | List all debts |
| POST | `/api/debts` | Create a debt |
| PATCH | `/api/debts/:id` | Update a debt |
| DELETE | `/api/debts/:id` | Delete a debt |
| POST | `/api/debts/:id/payments` | Record a payment |
| GET | `/api/debts/:id/history` | Last 12 payment records |
