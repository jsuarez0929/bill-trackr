# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Frontend (`billtrack-frontend/`)
```bash
npm run dev          # Vite dev server on port 3000
npm run build        # Production build
npm run lint         # TypeScript type-check (tsc --noEmit)
```

### Backend (`billtrack-backend/`)
```bash
python3 app.py       # Flask server on port 5001
python3 seed.py      # Seed initial bills + budget categories
```

### Testing
```bash
# Backend (from billtrack-backend/)
pytest                       # Run all backend tests
pytest tests/test_bills.py   # Run a single test file
pytest -k test_create_bill   # Run a specific test by name

# Frontend (from billtrack-frontend/)
npm test                     # Run all frontend tests (vitest)
```

### Docker (full stack)
```bash
docker-compose up --build   # Backend on 5001, frontend on 3000
```

## Architecture

**Full-stack personal finance app** — React/TypeScript frontend + Python Flask/SQLite backend.

### Backend
- **Flask** with blueprints under `routes/` (bills, budgets, tracking, debts), all registered at `/api` prefix
- **SQLite** via `database.py` — `get_db()` uses Flask `g` context; `init_db()` runs `schema.sql` on startup
- **Conventions**: each route file has a `serialize_*()` function (snake_case DB → camelCase JSON) and a `FIELD_MAP` dict for PATCH operations. IDs are UUIDs generated server-side via `uuid.uuid4().hex`

### Frontend
- **React 19 + Vite + Tailwind CSS v4** — no router, tab-based navigation managed in `App.tsx` via `activeTab` state
- **State management**: all state lives in `App.tsx` (bills, budgets, debts arrays + selected items + modal flags), passed down as props. No Redux/Context.
- **Styling**: Soft UI design system defined in `index.css` — custom classes: `soft-card`, `soft-button`, `soft-badge`, `soft-icon-box`. Category colors via `bg-cat-*` classes. Dark mode via `.dark` class on root + localStorage.
- **API calls**: `fetch()` against `API_BASE` from `src/api.ts` (`http://[hostname]:5001/api`)
- **Animations**: `motion/react` (Framer Motion) for tab transitions and slide-in detail panels
- **Charts**: Recharts for bar charts (bill history, payment history)

### Key Patterns
- **Slide-in detail panels**: `BillDetailPanel` and `DebtDetailPanel` use `motion.div` with `x: '100%' → 0` spring animation, wrapped in `AnimatePresence`
- **Modal reuse**: `AddBillModal` and `AddDebtModal` support both create and edit modes via optional `initialValues` + `onEdit` props
- **Historical isolation**: `monthly_bill_entries` snapshots bill data when a period is opened — editing/deleting bills never mutates past tracking records. `bill_id` uses `ON DELETE SET NULL`.
- **Shared utilities** in `src/utils.ts`: `cn()` (class merge), `getCategoryStyles()`, `formatDueDate()`, `calculateAmortization()`
- **Billing sub-tabs**: The "bills" tab has two sub-tabs (Bills master list / Tracking) controlled by `billingSubTab` state

### Database Tables
Six tables: `bills`, `budgets`, `debts`, `monthly_periods`, `monthly_bill_entries`, `debt_payment_history`. Schema in `billtrack-backend/schema.sql`.

## Coding Conventions

### TypeScript / React
- Components are named exports (`export const MyComponent: React.FC<Props>`) in PascalCase files
- Interfaces defined at top of component file or in `types.ts` for shared types
- Props drilled from `App.tsx` — no Context or state libraries
- Use `useCallback` for functions passed to child components that trigger re-fetches
- Prefer `useMemo` for derived/filtered/sorted data (see `BillList` filtering, `Dashboard` stats)

### Tailwind CSS & Styling
- **Tailwind CSS v4** with `@tailwindcss/vite` plugin — no `tailwind.config.js`, theme defined via `@theme` block in `index.css`
- Use `cn()` from `utils.ts` (clsx + tailwind-merge) for conditional/merged class names
- Reuse the Soft UI primitives: `soft-card`, `soft-button`, `soft-badge`, `soft-icon-box` — don't reinvent card/button styles
- Category badges: apply `getCategoryStyles(category)` which returns `bg-cat-*` classes
- Dark mode: colors swap via CSS custom properties in `.dark` — both light and dark variants must exist for any new `bg-cat-*` class
- Typography scale: `text-2xl font-bold text-soft-dark` for headings, `text-xs font-bold uppercase text-soft-text` for labels, `text-[10px]` / `text-[9px]` for fine print
- Gradients: use theme tokens (`from-primary-gradient-from to-primary-gradient-to`, etc.) — not hardcoded hex in class names
- Icons: Lucide React (`lucide-react`), typically size 11–20 depending on context

### Backend
- Route files: Blueprint + `serialize_*()` + `FIELD_MAP` pattern — follow `routes/bills.py` as the reference
- All API responses use camelCase keys; DB columns use snake_case
- PATCH endpoints iterate `FIELD_MAP` to build dynamic SET clauses
- Return 201 for creates, 200 for updates/reads, 409 for conflicts (e.g. closed period)

## Testing Requirements

**All code changes must include passing tests.** Before completing any feature or bug fix:

1. Run `pytest` in `billtrack-backend/` — all backend tests must pass
2. Run `npm test` in `billtrack-frontend/` — all frontend tests must pass
3. New backend endpoints require corresponding tests in `billtrack-backend/tests/`
4. New utility functions in `utils.ts` require corresponding tests in `src/utils.test.ts`

Backend tests use pytest with an in-memory SQLite fixture (see `tests/conftest.py`). Frontend tests use Vitest.

## Development Roadmap
Active development tracked in `TODO.md` at repo root — organized in phases 0–5.
