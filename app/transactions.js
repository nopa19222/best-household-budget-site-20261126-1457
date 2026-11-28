// Transactions: the full list with add, edit, delete, filters and search.
// Amounts are typed in dollars and stored as integer cents.

import { fmtMoney, monthLabel, dayLabel } from './format.js';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from './demo-data.js';
import { state, update, allMonths } from './state.js';

const filters = { month: 'all', category: 'all', query: '' };
let editingId = null;

function dollarsToCents(text) {
  const n = Number.parseFloat(String(text).replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderTransactions(root) {
  const { data } = state;
  const months = allMonths().slice().reverse();
  const allCats = [...INCOME_CATEGORIES.map((c) => c.name), ...EXPENSE_CATEGORIES.map((c) => c.name)];

  const q = filters.query.trim().toLowerCase();
  const rows = data.transactions
    .filter((t) => {
      if (filters.month !== 'all' && t.date.slice(0, 7) !== filters.month) return false;
      if (filters.category !== 'all' && t.category !== filters.category) return false;
      if (q && !(t.description.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))) return false;
      return true;
    })
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  let incomeSum = 0;
  let expenseSum = 0;
  for (const t of rows) {
    if (t.type === 'income') incomeSum += t.amountCents;
    else expenseSum += t.amountCents;
  }

  const editing = editingId ? data.transactions.find((t) => t.id === editingId) : null;

  root.innerHTML =
    '<div class="page-head"><div><h2>Transactions</h2>' +
    '<p class="lede">Every dollar in and out, with the figures to prove it.</p></div></div>' +
    '<div class="card form-card"><h3>' +
    (editing ? 'Edit transaction' : 'Add a transaction') +
    '</h3>' +
    '<form id="tx-form" class="tx-form">' +
    '<label>Date<input type="date" id="tx-date" required value="' +
    (editing ? editing.date : state.month + '-15') +
    '"></label>' +
    '<label>Description<input type="text" id="tx-desc" required maxlength="80" placeholder="What was it?" value="' +
    (editing ? escapeHtml(editing.description) : '') +
    '"></label>' +
    '<label>Category<select id="tx-cat">' +
    allCats
      .map(
        (c) =>
          '<option value="' +
          c +
          '"' +
          (editing && editing.category === c ? ' selected' : '') +
          '>' +
          c +
          '</option>',
      )
      .join('') +
    '</select></label>' +
    '<label>Type<select id="tx-type">' +
    '<option value="expense"' +
    (!editing || editing.type === 'expense' ? ' selected' : '') +
    '>Spending</option>' +
    '<option value="income"' +
    (editing && editing.type === 'income' ? ' selected' : '') +
    '>Income</option>' +
    '</select></label>' +
    '<label>Amount ($) <input type="number" id="tx-amount" required min="0.01" step="0.01" placeholder="0.00" value="' +
    (editing ? (editing.amountCents / 100).toFixed(2) : '') +
    '"></label>' +
    '<button type="submit" class="btn primary">' +
    (editing ? 'Save changes' : 'Add transaction') +
    '</button>' +
    (editing ? '<button type="button" class="btn" id="tx-cancel">Cancel edit</button>' : '') +
    '<span class="form-msg" id="tx-msg" role="status"></span>' +
    '</form></div>' +
    '<div class="card"><div class="filters">' +
    '<label>Month <select id="f-month"><option value="all">All months</option>' +
    months
      .map(
        (m) =>
          '<option value="' +
          m +
          '"' +
          (filters.month === m ? ' selected' : '') +
          '>' +
          monthLabel(m) +
          '</option>',
      )
      .join('') +
    '</select></label>' +
    '<label>Category <select id="f-cat"><option value="all">All categories</option>' +
    allCats
      .map(
        (c) =>
          '<option value="' +
          c +
          '"' +
          (filters.category === c ? ' selected' : '') +
          '>' +
          c +
          '</option>',
      )
      .join('') +
    '</select></label>' +
    '<label>Search <input type="search" id="f-query" placeholder="Search description…" value="' +
    escapeHtml(filters.query) +
    '"></label>' +
    '</div>' +
    '<p class="totals-line">Showing <strong>' +
    rows.length +
    '</strong> transactions — income <strong class="good">' +
    fmtMoney(incomeSum) +
    '</strong>, spending <strong>' +
    fmtMoney(expenseSum) +
    '</strong>.</p>' +
    '<div class="table-scroll"><table class="tx-table"><thead><tr>' +
    '<th>Date</th><th>Description</th><th>Category</th><th class="num">Amount</th><th></th>' +
    '</tr></thead><tbody>' +
    (rows.length
      ? rows
          .map(
            (t) =>
              '<tr><td>' +
              dayLabel(t.date) +
              '</td><td>' +
              escapeHtml(t.description) +
              '</td><td>' +
              t.category +
              '</td><td class="num ' +
              t.type +
              '">' +
              (t.type === 'income' ? '+' : '−') +
              fmtMoney(t.amountCents) +
              '</td>' +
              '<td class="row-actions"><button type="button" class="btn small" data-edit="' +
              t.id +
              '">Edit</button> ' +
              '<button type="button" class="btn small danger" data-del="' +
              t.id +
              '">Delete</button></td></tr>',
          )
          .join('')
      : '<tr><td colspan="5" class="empty">No transactions match these filters.</td></tr>') +
    '</tbody></table></div></div>';

  root.querySelector('#f-month').addEventListener('change', (e) => {
    filters.month = e.target.value;
    renderTransactions(root);
  });
  root.querySelector('#f-cat').addEventListener('change', (e) => {
    filters.category = e.target.value;
    renderTransactions(root);
  });
  root.querySelector('#f-query').addEventListener('input', (e) => {
    filters.query = e.target.value;
    renderTransactions(root);
  });

  root.querySelector('#tx-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const cents = dollarsToCents(root.querySelector('#tx-amount').value);
    const msg = root.querySelector('#tx-msg');
    if (cents === null) {
      msg.textContent = 'Enter an amount above $0.00.';
      return;
    }
    const date = root.querySelector('#tx-date').value;
    const description = root.querySelector('#tx-desc').value.trim();
    const category = root.querySelector('#tx-cat').value;
    const type = root.querySelector('#tx-type').value;
    if (!date || !description) {
      msg.textContent = 'Fill in the date and description.';
      return;
    }
    if (editingId) {
      update((d) => {
        const t = d.transactions.find((x) => x.id === editingId);
        if (t) {
          t.date = date;
          t.description = description;
          t.category = category;
          t.type = type;
          t.amountCents = cents;
        }
      });
      editingId = null;
    } else {
      update((d) => {
        const nextId = 't' + (Date.now() % 100000000);
        d.transactions.push({ id: nextId, date, description, category, type, amountCents: cents });
      });
    }
  });

  const cancelBtn = root.querySelector('#tx-cancel');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
      editingId = null;
      renderTransactions(root);
    });
  }

  for (const btn of root.querySelectorAll('[data-edit]')) {
    btn.addEventListener('click', () => {
      editingId = btn.dataset.edit;
      renderTransactions(root);
    });
  }
  for (const btn of root.querySelectorAll('[data-del]')) {
    btn.addEventListener('click', () => {
      const id = btn.dataset.del;
      const t = data.transactions.find((x) => x.id === id);
      if (t && window.confirm('Delete "' + t.description + '" (' + fmtMoney(t.amountCents) + ')?')) {
        if (editingId === id) editingId = null;
        update((d) => {
          d.transactions = d.transactions.filter((x) => x.id !== id);
        });
      }
    });
  }
}
