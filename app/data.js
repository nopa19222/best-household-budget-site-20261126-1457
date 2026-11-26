// Data layer for Marlow Budget: seed data, localStorage persistence, CRUD,
// and the monthly aggregates the views render. No DOM access here, so the
// math can be tested on its own. Amounts are whole cents (integers).

export const STORAGE_KEY = 'marlow-budget-v1';

export const EXPENSE_CATEGORIES = [
  { name: 'Housing', color: '#14532d' },
  { name: 'Groceries', color: '#2f7d4f' },
  { name: 'Utilities', color: '#d97706' },
  { name: 'Transport', color: '#1d4ed8' },
  { name: 'Dining out', color: '#be185d' },
  { name: 'Entertainment', color: '#7c3aed' },
  { name: 'Health', color: '#0e7490' },
  { name: 'Kids & school', color: '#b45309' },
  { name: 'Shopping', color: '#64748b' },
  { name: 'Subscriptions', color: '#4d7c0f' },
];

export const INCOME_CATEGORIES = ['Paycheck', 'Side income', 'Refund', 'Other income'];

export const DEFAULT_BUDGETS = {
  'Housing': 185000,
  'Groceries': 75000,
  'Utilities': 34000,
  'Transport': 32000,
  'Dining out': 30000,
  'Entertainment': 16000,
  'Health': 15000,
  'Kids & school': 22000,
  'Shopping': 20000,
  'Subscriptions': 4500,
};

/** Tiny deterministic PRNG so the example data is identical on every load. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rnd, arr) {
  return arr[Math.floor(rnd() * arr.length)];
}

function jitter(rnd, base, spread) {
  return Math.round(base + (rnd() * 2 - 1) * spread);
}

/** Build the example household's transactions, June through November 2026. */
export function buildSeedTransactions() {
  const rnd = mulberry32(20261126);
  const out = [];
  let n = 0;
  const add = (date, type, category, note, amountCents) => {
    n += 1;
    out.push({ id: `seed-${String(n).padStart(3, '0')}`, date, type, category, note, amountCents });
  };

  const months = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
  const grocers = ['GreenMart', 'Corner Market', 'Fresh Foods', 'Bulk Barn'];
  const restaurants = ['Pizza night', 'Taco truck', 'Sushi with friends', 'Burger joint', 'Thai takeaway', 'Sunday brunch'];
  const shops = ['Target run', 'Kids shoes', 'New bedsheets', 'Hardware store', 'Bookshop', 'Winter coats'];

  for (const ym of months) {
    // Income: two paychecks each, plus occasional side income.
    add(`${ym}-01`, 'income', 'Paycheck', 'Maya — salary', 145000);
    add(`${ym}-07`, 'income', 'Paycheck', 'Tom — salary', 120000);
    add(`${ym}-15`, 'income', 'Paycheck', 'Maya — salary', 145000);
    add(`${ym}-21`, 'income', 'Paycheck', 'Tom — salary', 120000);
    if (rnd() < 0.6) add(`${ym}-${10 + Math.floor(rnd() * 15)}`, 'income', 'Side income', 'Weekend freelance design', jitter(rnd, 22000, 9000));

    // Housing and fixed bills.
    add(`${ym}-01`, 'expense', 'Housing', 'Monthly rent', 185000);
    add(`${ym}-05`, 'expense', 'Utilities', 'Electric bill', jitter(rnd, 11800, 2200));
    add(`${ym}-09`, 'expense', 'Utilities', 'Water bill', jitter(rnd, 5400, 700));
    add(`${ym}-12`, 'expense', 'Utilities', 'Internet', 7000);
    add(`${ym}-18`, 'expense', 'Utilities', 'Phone plan (2 lines)', 9000);
    add(`${ym}-03`, 'expense', 'Transport', 'Car insurance', 14000);
    add(`${ym}-08`, 'expense', 'Subscriptions', 'Streaming bundle', 1600);
    add(`${ym}-11`, 'expense', 'Subscriptions', 'Cloud storage', 1200);
    add(`${ym}-20`, 'expense', 'Subscriptions', 'Music streaming', 1100);

    // Groceries: one big weekly shop.
    for (const day of [2, 9, 16, 23, 30]) {
      if (day > 28 && ym === '2026-11') continue; // November is still in progress
      add(`${ym}-${String(day).padStart(2, '0')}`, 'expense', 'Groceries', pick(rnd, grocers), jitter(rnd, 16800, 3200));
    }
    // Transport: fuel top-ups.
    for (const day of [4, 13, 22]) {
      add(`${ym}-${String(day).padStart(2, '0')}`, 'expense', 'Transport', 'Fuel', jitter(rnd, 5800, 1200));
    }
    // Dining out, a few times a month.
    const dinners = 4 + Math.floor(rnd() * 3);
    for (let i = 0; i < dinners; i++) {
      add(`${ym}-${String(3 + Math.floor(rnd() * 25)).padStart(2, '0')}`, 'expense', 'Dining out', pick(rnd, restaurants), jitter(rnd, 4200, 1800));
    }
    // Entertainment, health, kids, shopping — a couple of items each.
    add(`${ym}-${String(6 + Math.floor(rnd() * 20)).padStart(2, '0')}`, 'expense', 'Entertainment', 'Movie night', jitter(rnd, 3800, 1200));
    if (rnd() < 0.7) add(`${ym}-${String(5 + Math.floor(rnd() * 20)).padStart(2, '0')}`, 'expense', 'Entertainment', 'Board game cafe', jitter(rnd, 2400, 800));
    add(`${ym}-${String(7 + Math.floor(rnd() * 18)).padStart(2, '0')}`, 'expense', 'Health', 'Pharmacy', jitter(rnd, 3600, 1500));
    if (rnd() < 0.5) add(`${ym}-${String(10 + Math.floor(rnd() * 15)).padStart(2, '0')}`, 'expense', 'Health', 'Gym membership', 4500);
    add(`${ym}-14`, 'expense', 'Kids & school', 'School lunches', 8000);
    if (rnd() < 0.6) add(`${ym}-${String(12 + Math.floor(rnd() * 14)).padStart(2, '0')}`, 'expense', 'Kids & school', 'After-school club', jitter(rnd, 9000, 2500));
    add(`${ym}-${String(9 + Math.floor(rnd() * 18)).padStart(2, '0')}`, 'expense', 'Shopping', pick(rnd, shops), jitter(rnd, 6500, 3500));
    if (rnd() < 0.45) add(`${ym}-${String(15 + Math.floor(rnd() * 12)).padStart(2, '0')}`, 'expense', 'Shopping', pick(rnd, shops), jitter(rnd, 4200, 2200));
  }

  // November is only part-way through: drop anything dated after the 26th.
  const kept = out.filter((t) => t.date <= '2026-11-26');
  kept.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return kept;
}

export function buildSeedState() {
  return {
    version: 1,
    transactions: buildSeedTransactions(),
    budgets: { ...DEFAULT_BUDGETS },
    goals: [
      { id: 'goal-1', name: 'Emergency fund', targetCents: 600000, savedCents: 415000, deadline: '2027-03-31' },
      { id: 'goal-2', name: 'Summer holiday', targetCents: 240000, savedCents: 89000, deadline: '2027-06-01' },
      { id: 'goal-3', name: 'New washing machine', targetCents: 85000, savedCents: 62000, deadline: '2026-12-20' },
    ],
    nextTx: 1000,
    nextGoal: 4,
  };
}

export function emptyState() {
  return { version: 1, transactions: [], budgets: { ...DEFAULT_BUDGETS }, goals: [], nextTx: 1, nextGoal: 1 };
}

/** Load state from localStorage; seed the example household on first run. */
export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = buildSeedState();
      saveState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.transactions)) return buildSeedState();
    return parsed;
  } catch {
    return buildSeedState();
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetDemo() {
  const seed = buildSeedState();
  saveState(seed);
  return seed;
}

export function clearAll() {
  const blank = emptyState();
  saveState(blank);
  return blank;
}

// --- Transactions ---

export function addTransaction(state, { date, type, category, note, amountCents }) {
  const tx = {
    id: `tx-${state.nextTx}`,
    date, type, category,
    note: (note || '').trim(),
    amountCents: Math.round(amountCents),
  };
  state.nextTx += 1;
  state.transactions.unshift(tx);
  saveState(state);
  return tx;
}

export function updateTransaction(state, id, patch) {
  const tx = state.transactions.find((t) => t.id === id);
  if (!tx) return null;
  Object.assign(tx, patch);
  if (typeof tx.amountCents === 'number') tx.amountCents = Math.round(tx.amountCents);
  saveState(state);
  return tx;
}

export function deleteTransaction(state, id) {
  state.transactions = state.transactions.filter((t) => t.id !== id);
  saveState(state);
}

// --- Budgets ---

export function setBudget(state, category, cents) {
  state.budgets[category] = Math.max(0, Math.round(cents));
  saveState(state);
}

// --- Goals ---

export function addGoal(state, { name, targetCents, deadline }) {
  const goal = {
    id: `goal-${state.nextGoal}`,
    name: (name || 'New goal').trim(),
    targetCents: Math.max(1, Math.round(targetCents)),
    savedCents: 0,
    deadline: deadline || '',
  };
  state.nextGoal += 1;
  state.goals.push(goal);
  saveState(state);
  return goal;
}

export function addToGoal(state, id, cents) {
  const goal = state.goals.find((g) => g.id === id);
  if (!goal) return null;
  goal.savedCents = Math.max(0, goal.savedCents + Math.round(cents));
  saveState(state);
  return goal;
}

export function deleteGoal(state, id) {
  state.goals = state.goals.filter((g) => g.id !== id);
  saveState(state);
}

// --- Aggregates ---

export function transactionsForMonth(state, ym) {
  return state.transactions.filter((t) => t.date.startsWith(ym));
}

export function totalsForMonth(state, ym) {
  let income = 0;
  let expense = 0;
  for (const t of transactionsForMonth(state, ym)) {
    if (t.type === 'income') income += t.amountCents;
    else expense += t.amountCents;
  }
  return { income, expense, remaining: income - expense };
}

export function spendingByCategory(state, ym) {
  const spent = new Map(EXPENSE_CATEGORIES.map((c) => [c.name, 0]));
  for (const t of transactionsForMonth(state, ym)) {
    if (t.type !== 'expense') continue;
    spent.set(t.category, (spent.get(t.category) || 0) + t.amountCents);
  }
  return EXPENSE_CATEGORIES.map((c) => ({
    ...c,
    spent: spent.get(c.name) || 0,
    budget: state.budgets[c.name] ?? 0,
  })).sort((a, b) => b.spent - a.spent);
}

export function totalBudgeted(state) {
  return Object.values(state.budgets).reduce((s, v) => s + v, 0);
}

/** Days in a "YYYY-MM" month (Gregorian calendar). */
export function daysInMonth(ym) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/**
 * Spending pace for a month: how far through the month we are versus how
 * much of the planned budget is already spent. All money is integer cents,
 * so the comparison never drifts. `today` is an optional "YYYY-MM-DD"
 * override (defaults to the real today, so tests can pin it). For a finished
 * month the pace is 100% (the whole month has elapsed); for a future month
 * it is 0%. `deltaCents` is spent minus expected: negative means under pace.
 */
export function spendingPace(state, ym, today) {
  const days = daysInMonth(ym);
  const now = today || (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();
  const currentYm = now.slice(0, 7);
  const elapsed = ym < currentYm ? days : ym > currentYm ? 0 : Math.min(Number(now.slice(8, 10)), days);
  const budgeted = totalBudgeted(state);
  const { expense } = totalsForMonth(state, ym);
  const timePct = Math.round((elapsed / days) * 100);
  const spentPct = budgeted > 0 ? Math.round((expense / budgeted) * 100) : 0;
  const expectedCents = budgeted > 0 ? Math.round((budgeted * elapsed) / days) : 0;
  const deltaCents = expense - expectedCents;
  const status = budgeted <= 0 ? 'no-budget' : deltaCents <= 0 ? 'on-track' : 'over-pace';
  return { days, elapsed, timePct, spentPct, budgeted, expense, expectedCents, deltaCents, status };
}

export function monthsWithData(state) {
  const set = new Set(state.transactions.map((t) => t.date.slice(0, 7)));
  return [...set].sort();
}
