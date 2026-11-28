// Budgets: a monthly limit per category, with spent and remaining bars.
// Limits are editable and saved at once.

import { fmtMoney, fmtMoney0, monthLabel, clampPct } from './format.js';
import { EXPENSE_CATEGORIES } from './demo-data.js';
import { state, update } from './state.js';

export function renderBudgets(root) {
  const { data, month } = state;
  const spentByCat = new Map();
  for (const t of data.transactions) {
    if (t.date.slice(0, 7) !== month || t.type !== 'expense') continue;
    spentByCat.set(t.category, (spentByCat.get(t.category) || 0) + t.amountCents);
  }

  const cards = EXPENSE_CATEGORIES.map((c) => {
    const limit = data.budgets[c.name] || 0;
    const spent = spentByCat.get(c.name) || 0;
    const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
    return { name: c.name, color: c.color, limit, spent, pct, left: limit - spent };
  });
  const totalLimit = cards.reduce((s, c) => s + c.limit, 0);
  const totalSpent = cards.reduce((s, c) => s + c.spent, 0);
  const totalPct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;

  root.innerHTML =
    '<div class="page-head"><div><h2>Budgets</h2>' +
    '<p class="lede">Monthly limits for ' +
    monthLabel(month) +
    ' — change a limit and it saves right away.</p></div></div>' +
    '<div class="card summary-card"><div class="summary-row"><span>Total budget</span><strong>' +
    fmtMoney(totalLimit) +
    '</strong></div>' +
    '<div class="summary-row"><span>Spent so far</span><strong>' +
    fmtMoney(totalSpent) +
    '</strong></div>' +
    '<div class="summary-row"><span>Remaining</span><strong class="' +
    (totalLimit - totalSpent >= 0 ? 'good' : 'bad') +
    '">' +
    fmtMoney(totalLimit - totalSpent) +
    '</strong></div>' +
    '<div class="bar big"><div class="bar-fill ' +
    (totalPct > 100 ? 'over' : totalPct >= 80 ? 'near' : '') +
    '" style="width:' +
    clampPct(totalPct) +
    '%"></div></div>' +
    '<p class="muted">' +
    totalPct +
    '% of the month\u2019s budget used.</p></div>' +
    '<div class="budget-grid">' +
    cards
      .map(
        (c) =>
          '<div class="card budget-card"><div class="budget-top">' +
          '<span class="dot" style="background:' +
          c.color +
          '"></span><h3>' +
          c.name +
          '</h3>' +
          '<span class="budget-pct ' +
          (c.pct > 100 ? 'bad' : c.pct >= 80 ? 'warn' : 'good') +
          '">' +
          c.pct +
          '%</span></div>' +
          '<p class="budget-figures"><strong>' +
          fmtMoney0(c.spent) +
          '</strong> spent of ' +
          fmtMoney0(c.limit) +
          '</p>' +
          '<div class="bar"><div class="bar-fill ' +
          (c.pct > 100 ? 'over' : c.pct >= 80 ? 'near' : '') +
          '" style="width:' +
          clampPct(c.pct) +
          '%"></div></div>' +
          '<p class="' +
          (c.left >= 0 ? 'good' : 'bad') +
          '">' +
          (c.left >= 0 ? fmtMoney(c.left) + ' left' : fmtMoney(-c.left) + ' over budget') +
          '</p>' +
          '<form class="limit-form" data-cat="' +
          c.name +
          '"><label>Monthly limit ($) ' +
          '<input type="number" min="0" step="1" value="' +
          Math.round(c.limit / 100) +
          '" required></label>' +
          '<button type="submit" class="btn small">Save limit</button></form>' +
          '</div>',
      )
      .join('') +
    '</div>';

  for (const form of root.querySelectorAll('.limit-form')) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = form.querySelector('input');
      const dollars = Number.parseFloat(input.value);
      if (!Number.isFinite(dollars) || dollars < 0) return;
      const cat = form.dataset.cat;
      update((d) => {
        d.budgets[cat] = Math.round(dollars * 100);
      });
    });
  }
}
