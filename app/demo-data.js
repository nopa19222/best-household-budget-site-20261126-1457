// Demo data for a two-adult household, June to November 2026.
// Generated from a fixed seed, so the figures are identical on every
// first load: the same salary, rent and weekly shop every time.

function mulberry32(seed) {
  let a = seed;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const EXPENSE_CATEGORIES = [
  { name: 'Housing', color: '#2f6b4f' },
  { name: 'Groceries', color: '#4d8a5f' },
  { name: 'Utilities', color: '#7a9e7e' },
  { name: 'Transport', color: '#c98a2e' },
  { name: 'Dining', color: '#d97706' },
  { name: 'Entertainment', color: '#8b5cf6' },
  { name: 'Health', color: '#0e7490' },
  { name: 'Shopping', color: '#be5a38' },
];

export const INCOME_CATEGORIES = [
  { name: 'Salary', color: '#2f6b4f' },
  { name: 'Freelance', color: '#4d8a5f' },
  { name: 'Refund', color: '#7a9e7e' },
];

export const DEFAULT_BUDGETS = {
  Housing: 145000,
  Groceries: 65000,
  Utilities: 26000,
  Transport: 18000,
  Dining: 22000,
  Entertainment: 12000,
  Health: 15000,
  Shopping: 20000,
};

export const DEFAULT_GOALS = [
  { id: 'g1', name: 'Emergency fund', targetCents: 600000, savedCents: 425000, color: '#2f6b4f' },
  { id: 'g2', name: 'Summer holiday', targetCents: 240000, savedCents: 118000, color: '#d97706' },
  { id: 'g3', name: 'New sofa', targetCents: 90000, savedCents: 64000, color: '#0e7490' },
];

const GROCERY_SHOPS = [
  'Weekly shop at GreenMart',
  'GreenMart weekly shop',
  'Farmers market',
  'Butcher and bakery run',
  'Weekly shop at GreenMart',
];

const GROCERY_TOPUPS = [
  'GreenMart top-up',
  'Milk, bread and eggs',
  'Top-up at the corner shop',
];

const DINING_OUT = [
  'Pizza night',
  'Lunch at the noodle bar',
  'Dinner at Casa Verde',
  'Takeaway Thai',
  'Coffee and cake with friends',
];

const SHOPPING_TRIPS = [
  'New work shirts',
  'Kitchenware at HomeBase',
  'Books and stationery',
  'Garden supplies',
  'Kids shoes',
];

function buildTransactions(rnd) {
  const list = [];
  let id = 1;
  const add = (date, description, category, type, cents) => {
    list.push({ id: 't' + (id++), date, description, category, type, amountCents: cents });
  };
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const near = (cents, spread) => Math.round(cents * (1 + (rnd() * 2 - 1) * spread));

  const months = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
  for (const month of months) {
    // Income: salary on the 1st and the 15th.
    add(month + '-01', 'Salary — Northwind Studio', 'Salary', 'income', 242500);
    add(month + '-15', 'Salary — Northwind Studio', 'Salary', 'income', 242500);
    if (month === '2026-08') add(month + '-20', 'Freelance — logo design', 'Freelance', 'income', 42000);
    if (month === '2026-10') add(month + '-09', 'Freelance — weekend market stall', 'Freelance', 'income', 18500);
    if (month === '2026-09') add(month + '-18', 'Refund — returned headphones', 'Refund', 'income', 6400);

    // Housing: rent on the 1st.
    add(month + '-01', 'Rent — 14 Maple Court', 'Housing', 'expense', 145000);

    // Utilities.
    add(month + '-05', 'Electric — City Power', 'Utilities', 'expense', near(9800, 0.15));
    add(month + '-07', 'Water — City Water', 'Utilities', 'expense', near(4200, 0.1));
    add(month + '-10', 'Internet — Fiber 300', 'Utilities', 'expense', 6500);
    add(month + '-12', 'Phones — two lines', 'Utilities', 'expense', 9000);

    // Groceries: a weekly shop plus a top-up.
    for (const day of [3, 10, 17, 24]) {
      add(month + '-' + String(day).padStart(2, '0'), pick(GROCERY_SHOPS), 'Groceries', 'expense', near(14200, 0.2));
    }
    add(month + '-21', pick(GROCERY_TOPUPS), 'Groceries', 'expense', near(5400, 0.25));

    // Transport.
    add(month + '-06', 'Fuel — Route 9 station', 'Transport', 'expense', near(4600, 0.15));
    add(month + '-20', 'Fuel — Route 9 station', 'Transport', 'expense', near(4600, 0.15));
    add(month + '-02', 'Transit pass', 'Transport', 'expense', 6000);

    // Dining out, a few times a month.
    for (const day of [8, 14, 22]) {
      add(month + '-' + String(day).padStart(2, '0'), pick(DINING_OUT), 'Dining', 'expense', near(3800, 0.45));
    }

    // Entertainment.
    add(month + '-04', 'Streaming — films and music', 'Entertainment', 'expense', 1549);
    if (rnd() < 0.7) add(month + '-16', 'Cinema — Friday night', 'Entertainment', 'expense', near(2800, 0.2));

    // Health.
    add(month + '-09', 'Gym — monthly', 'Health', 'expense', 3500);
    if (rnd() < 0.6) add(month + '-13', 'Pharmacy', 'Health', 'expense', near(3200, 0.4));

    // Shopping.
    if (rnd() < 0.8) add(month + '-19', pick(SHOPPING_TRIPS), 'Shopping', 'expense', near(7500, 0.5));
  }

  // One-off events that make the months differ.
  add('2026-08-26', 'School supplies and books', 'Shopping', 'expense', 9500);
  add('2026-08-11', 'Dentist — check-up and filling', 'Health', 'expense', 12000);
  add('2026-09-12', 'Car repair — brakes', 'Transport', 'expense', 38500);
  add('2026-10-03', 'Flights — visit family', 'Transport', 'expense', 42000);
  add('2026-10-27', 'Winter coats — two', 'Shopping', 'expense', 16400);
  add('2026-11-15', 'Holiday gifts — early shopping', 'Shopping', 'expense', 18200);
  add('2026-11-23', 'Thanksgiving groceries', 'Groceries', 'expense', 21400);
  add('2026-11-26', 'Thanksgiving dinner with family', 'Dining', 'expense', 8600);

  list.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return a.id < b.id ? -1 : 1;
  });
  return list;
}

export function buildDemoState() {
  const rnd = mulberry32(20261128);
  return {
    transactions: buildTransactions(rnd),
    budgets: { ...DEFAULT_BUDGETS },
    goals: DEFAULT_GOALS.map((g) => ({ ...g })),
  };
}
