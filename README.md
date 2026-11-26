[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/nopa19222/best-household-budget-site-20261126-1457/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/nopa19222/best-household-budget-site-20261126-1457/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

# Marlow Budget — Household Budget Planner

A household budget planner for the Marlow family: track income and expenses, see where the money goes by category, set monthly budgets, save toward goals, and review six months of reports — all in one static site with no network requests and no build step.

## What it does

- **Dashboard** — this month at a glance: income, spending, what's left, savings rate, and a category donut plus an income-vs-expense bar chart.
- **Transactions** — add, edit, delete, filter by category and month, and search. Amounts are stored as integer cents, so the totals never drift.
- **Budget** — monthly limit per category with a spent/remaining bar; limits are editable.
- **Goals** — savings goals with progress bars; add funds, create new goals, or delete finished ones.
- **Reports** — six-month income vs expense chart and per-category monthly totals.
- **Demo data** — 189 realistic transactions for June–November 2026 that you can edit or clear (Reset demo / Clear all). Everything persists in localStorage.

## Running it

The site is static files under `app/` — no build step, no network:

```sh
cd app && python3 -m http.server 8080
```

Open http://localhost:8080. `main.ts` hands the entry in: it copies `app/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
