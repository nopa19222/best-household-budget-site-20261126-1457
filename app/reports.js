// Reports: income versus spending across months, and per-category
// monthly totals, so the household can see the trend, not just one month.

import { fmtMoney, fmtMoney0, monthLabel, monthShort } from './format.js';
import { EXPENSE_CATEGORIES } from './demo-data.js';
import { groupBars } from './charts.js';
import { state } from './state.js';

function monthTotals(data, month) {
  let income = 0;
  let expense = 0;
  const byCat = new Map();
  for (const t of data.transactions) {
    if (t.date.slice(0, 7) !== month) continue;
    if (t.type === 'income') income += t.amountCents;
    else {
      expense += t.amountCents;
      byCat.set(t.category, (byCat.get(t.category) || 0) + t.amountCents);
    }
  }
  return { income, expense, byCat };
}

export function renderReports(root) {
  const { data } = state;
  const months = [...new Set(data.transactions.map((t) => t.date.slice(0, 7)))].sort();

  const groups = months.map((m) => {
    const t = monthTotals(data, m);
    return { label: monthShort(m), income: t.income, expense: t.expense };
  });

  const perMonth = months.map((m) => ({ month: m, ...monthTotals(data, m) }));

  root.innerHTML =
    '<div class="page-head"><div><h2>Reports</h2>' +
    '<p class="lede">Six months of income and spending, side by side.</p></div></div>' +
    '<div class="card"><h3>Income vs spending by month</h3>' +
    groupBars(groups, 260) +
    '<p class="legend-line"><span class="swatch green"></span> Income &nbsp; <span class="swatch amber"></span> Spending</p></div>' +
    '<div class="card"><h3>Savings rate by month</h3>' +
    '<div class="table-scroll"><table class="report-table"><thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spending</th><th class="num">Left over</th><th class="num">Savings rate</th></tr></thead><tbody>' +
    perMonth
      .map((p) => {
        const left = p.income - p.expense;
        const rate = p.income > 0 ? Math.round(((p.income - p.expense) / p.income) * 100) : 0;
        return (
          '<tr><td>' +
          monthLabel(p.month) +
          '</td><td class="num good">' +
          fmtMoney(p.income) +
          '</td><td class="num">' +
          fmtMoney(p.expense) +
          '</td><td class="num ' +
          (left >= 0 ? 'good' : 'bad') +
          '">' +
          fmtMoney(left) +
          '</td><td class="num"><strong>' +
          rate +
          '%</strong></td></tr>'
        );
      })
      .join('') +
    '</tbody></table></div></div>' +
    '<div class="card"><h3>Spending by category, by month</h3>' +
    '<div class="table-scroll"><table class="report-table"><thead><tr><th>Category</th>' +
    months.map((m) => '<th class="num">' + monthShort(m) + '</th>').join('') +
    '<th class="num">Total</th></tr></thead><tbody>' +
    EXPENSE_CATEGORIES.map((c) => {
      let total = 0;
      const cells = months
        .map((m) => {
          const p = perMonth.find((x) => x.month === m);
          const v = p ? p.byCat.get(c.name) || 0 : 0;
          total += v;
          return '<td class="num">' + (v > 0 ? fmtMoney0(v) : '—') + '</td>';
        })
        .join('');
      return '<tr><td><span class="dot" style="background:' + c.color + '"></span> ' + c.name + '</td>' + cells + '<td class="num"><strong>' + fmtMoney0(total) + '</strong></td></tr>';
    }).join('') +
    '</tbody></table></div>' +
    '<p class="muted">Dashes mean nothing was spent in that category that month.</p></div>';
}
