// Page renderers for Marlow Budget. Each function returns an HTML string for
// one hash route; main.js wires the buttons and forms by data-action.

import {
  EXPENSE_CATEGORIES, INCOME_CATEGORIES, spendingByCategory,
  totalsForMonth, transactionsForMonth, totalBudgeted, monthsWithData,
  spendingPace,
} from './data.js';
import { money, moneyShort, monthLabel, monthShort, dateLabel, lastMonths } from './format.js';
import { donutChart, incomeExpenseBars, share } from './charts.js';

export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function categoryOptions(selected, categories) {
  return categories.map((c) => `<option value="${escapeHtml(c)}" ${c === selected ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('');
}

function txRow(t, editingId) {
  const sign = t.type === 'income' ? '+' : '−';
  const cls = t.type === 'income' ? 'positive' : 'negative';
  const editing = editingId === t.id;
  return `<tr data-tx="${t.id}">
    <td>${dateLabel(t.date)}</td>
    <td>${escapeHtml(t.note) || '<span class="muted">—</span>'}</td>
    <td><span class="tag ${t.type}">${escapeHtml(t.category)}</span></td>
    <td class="num ${cls}">${sign}${money(t.amountCents)}</td>
    <td class="num">
      <button type="button" class="icon-btn" data-action="edit-tx" data-id="${t.id}" ${editing ? 'disabled' : ''}>Edit</button>
      <button type="button" class="icon-btn danger" data-action="delete-tx" data-id="${t.id}">Delete</button>
    </td>
  </tr>`;
}

// --- Dashboard ---

export function renderDashboard(state, month) {
  const totals = totalsForMonth(state, month);
  const byCat = spendingByCategory(state, month);
  const budgeted = totalBudgeted(state);
  const rate = totals.income > 0 ? Math.round(((totals.income - totals.expense) / totals.income) * 100) : 0;
  const top = byCat.slice(0, 5);
  const recent = transactionsForMonth(state, month).slice(0, 6);
  const over = byCat.filter((c) => c.spent > c.budget && c.budget > 0);

  const remainingCls = totals.remaining >= 0 ? 'good' : 'bad';
  const spentPct = budgeted > 0 ? Math.round((totals.expense / budgeted) * 100) : 0;

  // Spending pace: days elapsed in the month vs share of budget spent.
  const pace = spendingPace(state, month);
  const paceBarCls = pace.status === 'over-pace' ? 'bar over' : pace.spentPct >= 85 ? 'bar near' : 'bar';
  const paceTone = pace.status === 'over-pace' ? 'negative' : pace.status === 'on-track' ? 'positive' : 'muted';
  const paceText = pace.status === 'no-budget'
    ? 'No monthly budget set yet — set limits on the Budget page to track your pace.'
    : pace.status === 'on-track'
      ? `On track — ${money(Math.max(0, -pace.deltaCents))} under the pace for this point in the month.`
      : `Over pace — ${money(pace.deltaCents)} ahead of where the budget should be by now.`;

  return `
  <div class="page-head">
    <div>
      <h1>Your money in ${monthLabel(month)}</h1>
      <p class="lede">Income, spending and savings for the Marlow household — all in one glance. Add a transaction any time; the totals update straight away.</p>
    </div>
    <a class="btn" href="#/transactions">+ Add transaction</a>
  </div>

  ${over.length ? `<div class="notice" role="alert"><strong>Over budget:</strong> ${over.map((c) => `${escapeHtml(c.name)} (${money(c.spent - c.budget)} over)`).join(', ')}. See the <a href="#/budget">Budget</a> page to adjust.</div>` : ''}

  <div class="grid cards-4" style="margin-bottom:16px">
    <div class="card stat good"><div class="stat-label">Money in</div><div class="stat-value">${money(totals.income)}</div><div class="stat-note">${transactionsForMonth(state, month).filter((t) => t.type === 'income').length} paydays &amp; income</div></div>
    <div class="card stat"><div class="stat-label">Money out</div><div class="stat-value">${money(totals.expense)}</div><div class="stat-note">${spentPct}% of the ${money(budgeted)} planned</div></div>
    <div class="card stat ${remainingCls}"><div class="stat-label">Left to spend</div><div class="stat-value">${money(totals.remaining)}</div><div class="stat-note">${totals.remaining >= 0 ? 'On track this month' : 'Spending is ahead of income'}</div></div>
    <div class="card stat"><div class="stat-label">Saved this month</div><div class="stat-value">${rate}%</div><div class="stat-note">of income not spent (${money(totals.remaining)})</div></div>
  </div>

  <section class="card" aria-labelledby="pace-h" style="margin-bottom:16px">
    <h2 id="pace-h">Spending pace</h2>
    <div class="progress-row"><span>Day ${pace.elapsed} of ${pace.days} in ${monthLabel(month)}</span><span><b>${pace.timePct}%</b> of the month gone</span></div>
    <div class="bar" role="progressbar" aria-valuenow="${pace.timePct}" aria-valuemin="0" aria-valuemax="100" aria-label="Share of month elapsed"><span style="width:${pace.timePct}%"></span></div>
    <div class="progress-row" style="margin-top:10px"><span>Budget spent so far</span><span><b>${money(pace.expense)}</b> of ${money(pace.budgeted)} · ${pace.spentPct}%</span></div>
    <div class="${paceBarCls}" role="progressbar" aria-valuenow="${Math.min(pace.spentPct, 100)}" aria-valuemin="0" aria-valuemax="100" aria-label="Share of budget spent"><span style="width:${Math.min(pace.spentPct, 100)}%"></span></div>
    <p class="small ${paceTone}" style="margin:10px 0 0">${paceText} Expected spending by today: ${money(pace.expectedCents)}.</p>
  </section>

  <div class="grid two-col">
    <section class="card" aria-labelledby="spending-h">
      <h2 id="spending-h">Where the money went</h2>
      <div class="donut-wrap">
        ${donutChart(byCat)}
        <ul class="legend">
          ${byCat.filter((c) => c.spent > 0).map((c) => `<li><span class="swatch" style="background:${c.color}"></span>${escapeHtml(c.name)}<span class="amt">${money(c.spent)}</span></li>`).join('') || '<li class="muted">No spending recorded this month yet.</li>'}
        </ul>
      </div>
    </section>

    <section class="card" aria-labelledby="budget-h">
      <h2 id="budget-h">Budget check</h2>
      ${top.map((c) => {
        const pct = c.budget > 0 ? Math.round((c.spent / c.budget) * 100) : 0;
        const barCls = c.spent > c.budget ? 'bar over' : pct >= 85 ? 'bar near' : 'bar';
        return `<div class="budget-row">
          <div class="progress-row"><span>${escapeHtml(c.name)}</span><span><b>${money(c.spent)}</b> of ${money(c.budget)} · ${pct}%</span></div>
          <div class="${barCls}" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${escapeHtml(c.name)} budget used"><span style="width:${Math.min(pct, 100)}%"></span></div>
        </div>`;
      }).join('')}
      <p style="margin-top:12px"><a href="#/budget">See all ${EXPENSE_CATEGORIES.length} categories &rarr;</a></p>
    </section>
  </div>

  <div class="grid two-col" style="margin-top:16px">
    <section class="card" aria-labelledby="recent-h">
      <h2 id="recent-h">Latest in ${monthLabel(month)}</h2>
      ${recent.length ? `<table>
        <thead><tr><th>Date</th><th>What</th><th class="num">Amount</th></tr></thead>
        <tbody>${recent.map((t) => `<tr><td>${dateLabel(t.date)}</td><td>${escapeHtml(t.note)} <span class="muted small">· ${escapeHtml(t.category)}</span></td><td class="num ${t.type === 'income' ? 'positive' : 'negative'}">${t.type === 'income' ? '+' : '−'}${money(t.amountCents)}</td></tr>`).join('')}</tbody>
      </table>` : '<p class="empty">Nothing recorded this month yet.</p>'}
      <p><a href="#/transactions">All transactions &rarr;</a></p>
    </section>

    <section class="card" aria-labelledby="goals-h">
      <h2 id="goals-h">Savings goals</h2>
      ${state.goals.map((g) => {
        const pct = Math.round(share(g.savedCents, g.targetCents) * 100);
        return `<div class="budget-row">
          <div class="progress-row"><span><strong>${escapeHtml(g.name)}</strong></span><span><b>${money(g.savedCents)}</b> of ${money(g.targetCents)}</span></div>
          <div class="bar"><span style="width:${pct}%"></span></div>
          <div class="small muted">${pct}% saved${g.deadline ? ` · target date ${g.deadline}` : ''}</div>
        </div>`;
      }).join('') || '<p class="empty">No goals yet — set one on the Goals page.</p>'}
      <p><a href="#/goals">Manage goals &rarr;</a></p>
    </section>
  </div>`;
}

// --- Transactions ---

export function renderTransactions(state, month, filters, editingId) {
  let list = transactionsForMonth(state, month);
  const f = filters || {};
  if (f.type) list = list.filter((t) => t.type === f.type);
  if (f.category) list = list.filter((t) => t.category === f.category);
  if (f.q) {
    const q = f.q.toLowerCase();
    list = list.filter((t) => t.note.toLowerCase().includes(q) || t.category.toLowerCase().includes(q));
  }
  const inc = list.filter((t) => t.type === 'income').reduce((s, t) => s + t.amountCents, 0);
  const exp = list.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amountCents, 0);
  const editing = editingId ? state.transactions.find((t) => t.id === editingId) : null;
  const allCats = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES.map((c) => c.name)];

  return `
  <div class="page-head">
    <div>
      <h1>Transactions — ${monthLabel(month)}</h1>
      <p class="lede">Every dollar in and out. Search, filter, fix a mistake, or add what you spent today.</p>
    </div>
  </div>

  <section class="card" aria-labelledby="add-h" style="margin-bottom:16px">
    <h2 id="add-h">${editing ? `Edit: ${escapeHtml(editing.note)}` : 'Add a transaction'}</h2>
    <form id="tx-form" data-editing="${editing ? editing.id : ''}">
      <div class="form-grid">
        <div class="field"><label for="tx-date">Date</label><input id="tx-date" name="date" type="date" required value="${editing ? editing.date : `${month}-26`}"></div>
        <div class="field"><label for="tx-type">Type</label>
          <select id="tx-type" name="type">
            <option value="expense" ${!editing || editing.type === 'expense' ? 'selected' : ''}>Expense</option>
            <option value="income" ${editing && editing.type === 'income' ? 'selected' : ''}>Income</option>
          </select>
        </div>
        <div class="field"><label for="tx-category">Category</label><select id="tx-category" name="category">${categoryOptions(editing ? editing.category : 'Groceries', allCats)}</select></div>
        <div class="field"><label for="tx-amount">Amount ($)</label><input id="tx-amount" name="amount" type="number" min="0.01" step="0.01" inputmode="decimal" required placeholder="0.00" value="${editing ? (editing.amountCents / 100).toFixed(2) : ''}"></div>
      </div>
      <div class="form-grid" style="margin-top:10px; grid-template-columns: 1fr auto;">
        <div class="field"><label for="tx-note">Note</label><input id="tx-note" name="note" type="text" maxlength="120" placeholder="e.g. Weekly shop at GreenMart" value="${editing ? escapeHtml(editing.note) : ''}"></div>
        <div class="btn-row">
          <button class="btn" type="submit">${editing ? 'Save changes' : 'Add transaction'}</button>
          ${editing ? '<button class="btn secondary" type="button" data-action="cancel-edit">Cancel</button>' : ''}
        </div>
      </div>
    </form>
  </section>

  <section class="card" aria-labelledby="list-h">
    <h2 id="list-h">${list.length} transaction${list.length === 1 ? '' : 's'} <span class="muted small">· in ${money(inc)} · out ${money(exp)}</span></h2>
    <form id="tx-filters" class="toolbar">
      <div class="field"><label for="f-q">Search</label><input id="f-q" name="q" type="search" placeholder="Note or category" value="${escapeHtml(f.q || '')}"></div>
      <div class="field"><label for="f-type">Type</label><select id="f-type" name="type">
        <option value="">All types</option>
        <option value="income" ${f.type === 'income' ? 'selected' : ''}>Income</option>
        <option value="expense" ${f.type === 'expense' ? 'selected' : ''}>Expense</option>
      </select></div>
      <div class="field"><label for="f-cat">Category</label><select id="f-cat" name="category">
        <option value="">All categories</option>${categoryOptions(f.category || '', allCats)}
      </select></div>
      <button class="btn secondary" type="submit">Filter</button>
      ${f.q || f.type || f.category ? '<button class="btn secondary" type="button" data-action="clear-filters">Clear</button>' : ''}
    </form>
    ${list.length ? `<div style="overflow-x:auto"><table>
      <thead><tr><th>Date</th><th>What</th><th>Category</th><th class="num">Amount</th><th class="num">Actions</th></tr></thead>
      <tbody>${list.map((t) => txRow(t, editingId)).join('')}</tbody>
    </table></div>` : '<p class="empty">No transactions match. Try a different filter, or add one above.</p>'}
  </section>`;
}

// --- Budget ---

export function renderBudget(state, month) {
  const byCat = spendingByCategory(state, month);
  const budgeted = totalBudgeted(state);
  const spent = byCat.reduce((s, c) => s + c.spent, 0);

  return `
  <div class="page-head">
    <div>
      <h1>Monthly budget — ${monthLabel(month)}</h1>
      <p class="lede">A spending plan for each category. Set a monthly limit, watch it fill up, and adjust any limit that no longer fits real life.</p>
    </div>
    <div class="card stat" style="padding:12px 18px"><div class="stat-label">Planned vs spent</div><div class="stat-value" style="font-size:1.4rem">${money(spent)} <span class="muted small">of</span> ${money(budgeted)}</div></div>
  </div>

  <div class="grid two-col">
    <section class="card" aria-labelledby="cats-h">
      <h2 id="cats-h">Category limits</h2>
      ${byCat.map((c) => {
        const pct = c.budget > 0 ? Math.round((c.spent / c.budget) * 100) : 0;
        const left = c.budget - c.spent;
        const barCls = c.spent > c.budget ? 'bar over' : pct >= 85 ? 'bar near' : 'bar';
        return `<div class="budget-row" data-cat="${escapeHtml(c.name)}">
          <div class="progress-row">
            <span><span class="swatch" style="display:inline-block;width:11px;height:11px;border-radius:3px;background:${c.color};margin-right:6px"></span><strong>${escapeHtml(c.name)}</strong></span>
            <span><b>${money(c.spent)}</b> of ${money(c.budget)}</span>
          </div>
          <div class="${barCls}" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${escapeHtml(c.name)} budget used"><span style="width:${Math.min(pct, 100)}%"></span></div>
          <div class="progress-row" style="margin-top:4px">
            <span class="muted small">${pct}% used · ${left >= 0 ? `${money(left)} left` : `${money(-left)} over`}</span>
            <span>
              <button type="button" class="icon-btn" data-action="edit-budget" data-cat="${escapeHtml(c.name)}">Edit limit</button>
            </span>
          </div>
          <div class="budget-edit" hidden>
            <form data-budget-form="${escapeHtml(c.name)}" style="display:flex;gap:8px;align-items:center;margin-top:8px">
              <label class="small" for="budget-${escapeHtml(c.name)}">Monthly limit ($)</label>
              <input id="budget-${escapeHtml(c.name)}" name="amount" type="number" min="0" step="1" inputmode="decimal" required value="${(c.budget / 100).toFixed(0)}" style="width:110px;padding:7px 9px;border:1px solid #c9c2ab;border-radius:9px">
              <button class="btn small" type="submit">Save</button>
              <button class="btn secondary small" type="button" data-action="cancel-budget">Cancel</button>
            </form>
          </div>
        </div>`;
      }).join('')}
    </section>

    <section class="card" aria-labelledby="tips-h">
      <h2 id="tips-h">How the Marlow family budgets</h2>
      <div class="kv"><span>Housing (rent)</span><b class="num">${money(state.budgets['Housing'])}</b></div>
      <div class="kv"><span>Groceries — weekly shops</span><b class="num">${money(state.budgets['Groceries'])}</b></div>
      <div class="kv"><span>Everything else, planned</span><b class="num">${money(budgeted - state.budgets['Housing'] - state.budgets['Groceries'])}</b></div>
      <div class="kv"><span>Total planned spending</span><b class="num">${money(budgeted)}</b></div>
      <div class="kv"><span>Typical monthly income</span><b class="num">${money(530000)}</b></div>
      <div class="kv"><span>Planned saving</span><b class="num positive">${money(530000 - budgeted)}</b></div>
      <p class="small muted" style="margin-top:14px">A good rule of thumb: keep housing under a third of income, and pay yourself first — move savings out on payday, before the month's spending starts.</p>
      <p class="small muted">Limits are monthly. Changing a limit here changes it for every month; past spending stays as recorded.</p>
    </section>
  </div>`;
}

// --- Goals ---

export function renderGoals(state) {
  const totalTarget = state.goals.reduce((s, g) => s + g.targetCents, 0);
  const totalSaved = state.goals.reduce((s, g) => s + g.savedCents, 0);

  return `
  <div class="page-head">
    <div>
      <h1>Savings goals</h1>
      <p class="lede">Give every saved dollar a job. Add money as you save it, and watch each goal fill up toward its target date.</p>
    </div>
    <div class="card stat" style="padding:12px 18px"><div class="stat-label">Saved toward goals</div><div class="stat-value" style="font-size:1.4rem">${money(totalSaved)} <span class="muted small">of</span> ${money(totalTarget)}</div></div>
  </div>

  ${state.goals.length ? `<div class="grid three-col" style="margin-bottom:16px">
    ${state.goals.map((g) => {
      const pct = Math.round(share(g.savedCents, g.targetCents) * 100);
      const left = g.targetCents - g.savedCents;
      return `<section class="card" aria-label="${escapeHtml(g.name)}">
        <h2>${escapeHtml(g.name)}</h2>
        <div class="goal-amount">${money(g.savedCents)}</div>
        <div class="goal-meta"><span>of ${money(g.targetCents)}</span><span>${pct}%</span></div>
        <div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${escapeHtml(g.name)} progress"><span style="width:${pct}%"></span></div>
        <p class="small muted">${left > 0 ? `${money(left)} to go${g.deadline ? ` · by ${g.deadline}` : ''}` : 'Goal reached — well done!'}</p>
        <form data-goal-add="${g.id}" style="display:flex;gap:8px;align-items:center">
          <label class="small" for="add-${g.id}">Add $</label>
          <input id="add-${g.id}" name="amount" type="number" min="0.01" step="0.01" inputmode="decimal" required placeholder="0.00" style="width:110px;padding:8px 10px;border:1px solid #c9c2ab;border-radius:9px">
          <button class="btn small" type="submit">Add</button>
        </form>
        <p style="margin-top:10px"><button type="button" class="icon-btn danger" data-action="delete-goal" data-id="${g.id}">Delete goal</button></p>
      </section>`;
    }).join('')}
  </div>` : '<p class="empty card">No goals yet — create your first one below.</p>'}

  <section class="card" aria-labelledby="new-goal-h">
    <h2 id="new-goal-h">Start a new goal</h2>
    <form id="goal-form">
      <div class="form-grid" style="grid-template-columns: 2fr 1fr 1fr auto;">
        <div class="field"><label for="goal-name">Goal name</label><input id="goal-name" name="name" type="text" maxlength="80" required placeholder="e.g. New bikes for the kids"></div>
        <div class="field"><label for="goal-target">Target amount ($)</label><input id="goal-target" name="target" type="number" min="1" step="0.01" inputmode="decimal" required placeholder="0.00"></div>
        <div class="field"><label for="goal-date">Target date</label><input id="goal-date" name="deadline" type="date"></div>
        <button class="btn" type="submit">Create goal</button>
      </div>
    </form>
  </section>`;
}

// --- Reports ---

export function renderReports(state, month) {
  const months = lastMonths(month, 6);
  const series = months.map((ym) => {
    const t = totalsForMonth(state, ym);
    return { label: monthShort(ym), income: t.income, expense: t.expense, remaining: t.remaining };
  });
  const totalInc = series.reduce((s, m) => s + m.income, 0);
  const totalExp = series.reduce((s, m) => s + m.expense, 0);
  const avgSpend = Math.round(totalExp / Math.max(series.length, 1));
  const bestMonth = series.reduce((best, m) => (m.remaining > best.remaining ? m : best), series[0]);

  // Top categories across the six months.
  const catTotals = new Map(EXPENSE_CATEGORIES.map((c) => [c.name, 0]));
  for (const ym of months) {
    for (const t of transactionsForMonth(state, ym)) {
      if (t.type === 'expense') catTotals.set(t.category, (catTotals.get(t.category) || 0) + t.amountCents);
    }
  }
  const topCats = [...catTotals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const biggest = state.transactions
    .filter((t) => t.type === 'expense' && months.some((ym) => t.date.startsWith(ym)))
    .sort((a, b) => b.amountCents - a.amountCents)[0];

  // Month over month: latest month in the window vs the one before it.
  const latest = series[series.length - 1];
  const prev = series[series.length - 2];
  const pctChange = (now, before) => (before > 0 ? Math.round(((now - before) / before) * 100) : null);
  const momIncome = pctChange(latest.income, prev.income);
  const momExpense = pctChange(latest.expense, prev.expense);
  const momKept = latest.remaining - prev.remaining;
  const signed = (n) => (n === null ? '—' : `${n >= 0 ? '+' : ''}${n}%`);

  return `
  <div class="page-head">
    <div>
      <h1>Reports — last 6 months</h1>
      <p class="lede">Income against spending, month by month, and where the money actually goes over half a year.</p>
    </div>
  </div>

  <div class="grid cards-4" style="margin-bottom:16px">
    <div class="card stat"><div class="stat-label">Avg. monthly income</div><div class="stat-value">${money(Math.round(totalInc / 6))}</div></div>
    <div class="card stat"><div class="stat-label">Avg. monthly spending</div><div class="stat-value">${money(avgSpend)}</div></div>
    <div class="card stat good"><div class="stat-label">Avg. saved per month</div><div class="stat-value">${money(Math.round((totalInc - totalExp) / 6))}</div></div>
    <div class="card stat"><div class="stat-label">Best saving month</div><div class="stat-value">${monthLabel(months[series.indexOf(bestMonth)])}</div><div class="stat-note">${money(bestMonth.remaining)} kept</div></div>
  </div>

  <section class="card" aria-labelledby="trend-h" style="margin-bottom:16px">
    <h2 id="trend-h">Income vs spending</h2>
    ${incomeExpenseBars(series)}
    <table style="margin-top:14px">
      <thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spent</th><th class="num">Kept</th><th class="num hide-mobile">Saved</th></tr></thead>
      <tbody>
        ${series.map((m, i) => `<tr><td>${monthLabel(months[i])}</td><td class="num positive">${money(m.income)}</td><td class="num">${money(m.expense)}</td><td class="num ${m.remaining >= 0 ? 'positive' : 'negative'}">${money(m.remaining)}</td><td class="num hide-mobile">${m.income > 0 ? `${Math.round((m.remaining / m.income) * 100)}%` : '—'}</td></tr>`).join('')}
      </tbody>
    </table>
  </section>

  <section class="card" aria-labelledby="mom-h" style="margin-bottom:16px">
    <h2 id="mom-h">Month over month — ${monthLabel(months[months.length - 1])} vs ${monthLabel(months[months.length - 2])}</h2>
    <div class="kv"><span>Income</span><b class="num ${momIncome === null ? '' : momIncome >= 0 ? 'positive' : 'negative'}">${money(latest.income)} (${signed(momIncome)} vs last month)</b></div>
    <div class="kv"><span>Spending</span><b class="num ${momExpense === null ? '' : momExpense <= 0 ? 'positive' : 'negative'}">${money(latest.expense)} (${signed(momExpense)} vs last month)</b></div>
    <div class="kv"><span>Kept</span><b class="num ${momKept >= 0 ? 'positive' : 'negative'}">${money(latest.remaining)} (${momKept >= 0 ? '+' : '−'}${money(Math.abs(momKept))} vs last month)</b></div>
    <p class="small muted" style="margin-top:10px">${momExpense !== null && momExpense < 0 ? `Spending fell ${-momExpense}% from last month — the household kept ${money(momKept)} more than in ${monthShort(months[months.length - 2])}.` : momExpense !== null ? `Spending rose ${momExpense}% from last month. Check the categories above to see what drove it.` : 'No previous month to compare with yet.'}</p>
  </section>

  <div class="grid two-col">
    <section class="card" aria-labelledby="topcats-h">
      <h2 id="topcats-h">Biggest categories (6 months)</h2>
      ${topCats.map(([name, spent]) => {
        const pct = totalExp > 0 ? Math.round((spent / totalExp) * 100) : 0;
        const color = (EXPENSE_CATEGORIES.find((c) => c.name === name) || {}).color || '#64748b';
        return `<div class="budget-row">
          <div class="progress-row"><span><span style="display:inline-block;width:11px;height:11px;border-radius:3px;background:${color};margin-right:6px"></span>${escapeHtml(name)}</span><span><b>${money(spent)}</b> · ${pct}% of spending</span></div>
          <div class="bar"><span style="width:${pct}%"></span></div>
        </div>`;
      }).join('')}
    </section>
    <section class="card" aria-labelledby="notes-h">
      <h2 id="notes-h">What the numbers say</h2>
      <div class="kv"><span>Housing share of spending</span><b class="num">${totalExp > 0 ? `${Math.round(((catTotals.get('Housing') || 0) / totalExp) * 100)}%` : '—'}</b></div>
      <div class="kv"><span>Groceries share of spending</span><b class="num">${totalExp > 0 ? `${Math.round(((catTotals.get('Groceries') || 0) / totalExp) * 100)}%` : '—'}</b></div>
      <div class="kv"><span>Biggest single expense</span><b class="num">${biggest ? `${escapeHtml(biggest.note)} — ${money(biggest.amountCents)}` : '—'}</b></div>
      <div class="kv"><span>Months with records</span><b class="num">${monthsWithData(state).length}</b></div>
      <p class="small muted" style="margin-top:14px">Housing is the fixed cost here — about a third of spending. The flexible money is groceries, dining out and shopping: trimming those by a tenth would free roughly ${money(Math.round(((catTotals.get('Groceries') || 0) + (catTotals.get('Dining out') || 0) + (catTotals.get('Shopping') || 0)) * 0.1 / 6))} a month for savings.</p>
    </section>
  </div>`;
}
