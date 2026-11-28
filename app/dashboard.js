// Dashboard: this month at a glance — income, spending, what is left,
// savings rate, the category donut, six months of income versus spending,
// the budgets closest to the edge and the latest transactions.

import { fmtMoney, fmtMoney0, monthLabel, monthShort, dayLabel, clampPct } from './format.js';
import { EXPENSE_CATEGORIES } from './demo-data.js';
import { donutChart, groupBars } from './charts.js';
import { state, allMonths } from './state.js';

export function monthTotals(data, month) {
  let income = 0;
  let expense = 0;
  let incomeCount = 0;
  let expenseCount = 0;
  const byCat = new Map();
  for (const t of data.transactions) {
    if (t.date.slice(0, 7) !== month) continue;
    if (t.type === 'income') {
      income += t.amountCents;
      incomeCount += 1;
    } else {
      expense += t.amountCents;
      expenseCount += 1;
      byCat.set(t.category, (byCat.get(t.category) || 0) + t.amountCents);
    }
  }
  return { income, expense, incomeCount, expenseCount, byCat };
}

function prevMonths(month, count) {
  const out = [];
  let year = Number(month.slice(0, 4));
  let m = Number(month.slice(5, 7));
  for (let i = 0; i < count; i++) {
    out.unshift(year + '-' + String(m).padStart(2, '0'));
    m -= 1;
    if (m === 0) {
      m = 12;
      year -= 1;
    }
  }
  return out;
}

export function renderDashboard(root) {
  const { data, month } = state;
  const { income, expense, incomeCount, expenseCount, byCat } = monthTotals(data, month);
  const left = income - expense;
  const rate = income > 0 ? Math.round(((income - expense) / income) * 100) : 0;

  const segments = EXPENSE_CATEGORIES.map((c) => ({
    label: c.name,
    value: byCat.get(c.name) || 0,
    color: c.color,
  })).filter((s) => s.value > 0);

  const months = prevMonths(month, 6);
  const groups = months.map((m) => {
    const t = monthTotals(data, m);
    return { label: monthShort(m), income: t.income, expense: t.expense };
  });

  const budgetRows = EXPENSE_CATEGORIES.map((c) => {
    const limit = data.budgets[c.name] || 0;
    const spent = byCat.get(c.name) || 0;
    return { name: c.name, limit, spent, pct: limit > 0 ? Math.round((spent / limit) * 100) : 0 };
  })
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 4);

  const recent = [...data.transactions]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, 6);

  const monthList = allMonths();
  const idx = monthList.indexOf(month);
  const hasPrev = idx > 0;
  const hasNext = idx >= 0 && idx < monthList.length - 1;

  root.innerHTML =
    '<div class="page-head">' +
    '<div><h2>Dashboard</h2>' +
    '<p class="lede">' +
    monthLabel(month) +
    ' at a glance — every figure is live from your transactions.</p></div>' +
    '<div class="month-step">' +
    '<button type="button" id="month-prev"' +
    (hasPrev ? '' : ' disabled') +
    '>‹ Prev</button>' +
    '<span>' +
    monthLabel(month) +
    '</span>' +
    '<button type="button" id="month-next"' +
    (hasNext ? '' : ' disabled') +
    '>Next ›</button>' +
    '</div></div>' +
    '<div class="stats">' +
    '<div class="stat"><span class="stat-label">Income</span>' +
    '<strong class="stat-value good">' +
    fmtMoney(income) +
    '</strong><span class="stat-note">' +
    incomeCount +
    ' payments in</span></div>' +
    '<div class="stat"><span class="stat-label">Spending</span>' +
    '<strong class="stat-value">' +
    fmtMoney(expense) +
    '</strong><span class="stat-note">' +
    expenseCount +
    ' transactions</span></div>' +
    '<div class="stat"><span class="stat-label">Left over</span>' +
    '<strong class="stat-value ' +
    (left >= 0 ? 'good' : 'bad') +
    '">' +
    fmtMoney(left) +
    '</strong><span class="stat-note">for savings and goals</span></div>' +
    '<div class="stat"><span class="stat-label">Savings rate</span>' +
    '<strong class="stat-value good">' +
    rate +
    '%</strong><span class="stat-note">of income kept</span></div>' +
    '</div>' +
    '<div class="grid-2">' +
    '<div class="card"><h3>Where the money went</h3>' +
    '<div class="donut-wrap">' +
    donutChart(segments, 220, 'spent', fmtMoney0(expense)) +
    '<ul class="legend">' +
    segments
      .map(
        (s) =>
          '<li><span class="dot" style="background:' +
          s.color +
          '"></span>' +
          s.label +
          ' <strong>' +
          fmtMoney0(s.value) +
          '</strong> <span class="muted">' +
          (expense > 0 ? Math.round((s.value / expense) * 100) : 0) +
          '%</span></li>',
      )
      .join('') +
    '</ul></div></div>' +
    '<div class="card"><h3>Income vs spending — last 6 months</h3>' +
    groupBars(groups, 240) +
    '<p class="legend-line"><span class="swatch green"></span> Income &nbsp; <span class="swatch amber"></span> Spending</p></div>' +
    '</div>' +
    '<div class="grid-2">' +
    '<div class="card"><h3>Budgets closest to the edge</h3>' +
    budgetRows
      .map(
        (b) =>
          '<div class="mini-budget"><div class="mini-budget-top"><span>' +
          b.name +
          '</span><span><strong>' +
          fmtMoney0(b.spent) +
          '</strong> of ' +
          fmtMoney0(b.limit) +
          ' · ' +
          b.pct +
          '%</span></div>' +
          '<div class="bar"><div class="bar-fill ' +
          (b.pct > 100 ? 'over' : b.pct >= 80 ? 'near' : '') +
          '" style="width:' +
          clampPct(b.pct) +
          '%"></div></div></div>',
      )
      .join('') +
    '<p class="card-link"><a href="#/budgets">See all budgets →</a></p></div>' +
    '<div class="card"><h3>Latest transactions</h3>' +
    '<ul class="tx-list">' +
    recent
      .map(
        (t) =>
          '<li><span class="tx-date">' +
          dayLabel(t.date) +
          '</span><span class="tx-desc">' +
          t.description +
          '</span><span class="tx-amt ' +
          t.type +
          '">' +
          (t.type === 'income' ? '+' : '−') +
          fmtMoney(t.amountCents) +
          '</span></li>',
      )
      .join('') +
    '</ul>' +
    '<p class="card-link"><a href="#/transactions">See all transactions →</a></p></div>' +
    '</div>';

  const prevBtn = root.querySelector('#month-prev');
  const nextBtn = root.querySelector('#month-next');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (idx > 0) {
        state.month = monthList[idx - 1];
        renderDashboard(root);
      }
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (idx >= 0 && idx < monthList.length - 1) {
        state.month = monthList[idx + 1];
        renderDashboard(root);
      }
    });
  }
}
