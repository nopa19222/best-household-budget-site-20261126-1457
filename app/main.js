// Marlow Budget — app bootstrap: hash routing, month switching, and all
// form/button wiring. Views render HTML; this file owns the state.

import {
  loadState, saveState, resetDemo, clearAll,
  addTransaction, updateTransaction, deleteTransaction,
  setBudget, addGoal, addToGoal, deleteGoal,
  EXPENSE_CATEGORIES, INCOME_CATEGORIES,
} from './data.js';
import { monthLabel, currentMonth, shiftMonth, todayIso } from './format.js';
import {
  renderDashboard, renderTransactions, renderBudget, renderGoals, renderReports,
} from './views.js';

const viewEl = document.getElementById('view');
const monthLabelEl = document.getElementById('month-label');

let state = loadState();
let month = currentMonth();
let route = '';
let filters = { q: '', type: '', category: '' };
let editingTxId = null;

function setMonth(ym) {
  month = ym;
  monthLabelEl.textContent = monthLabel(ym);
  render();
}

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [name] = raw.split('?');
  route = ['transactions', 'budget', 'goals', 'reports'].includes(name) ? name : '';
}

function render() {
  parseHash();
  document.querySelectorAll('.main-nav a').forEach((a) => {
    a.classList.toggle('active', (a.dataset.route || '') === route);
  });
  monthLabelEl.textContent = monthLabel(month);
  if (route === 'transactions') viewEl.innerHTML = renderTransactions(state, month, filters, editingTxId);
  else if (route === 'budget') viewEl.innerHTML = renderBudget(state, month);
  else if (route === 'goals') viewEl.innerHTML = renderGoals(state);
  else if (route === 'reports') viewEl.innerHTML = renderReports(state, month);
  else viewEl.innerHTML = renderDashboard(state, month);
  window.scrollTo(0, 0);
}

function dollarsToCents(value) {
  const n = Number.parseFloat(String(value).replace(/[$,\s]/g, ''));
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}

function syncCategoryOptions(form) {
  const type = form.querySelector('#tx-type').value;
  const select = form.querySelector('#tx-category');
  const cats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES.map((c) => c.name);
  const current = select.value;
  select.innerHTML = cats.map((c) => `<option value="${c}">${c}</option>`).join('');
  if (cats.includes(current)) select.value = current;
}

window.addEventListener('hashchange', () => {
  editingTxId = null;
  render();
});

document.getElementById('month-prev').addEventListener('click', () => setMonth(shiftMonth(month, -1)));
document.getElementById('month-next').addEventListener('click', () => setMonth(shiftMonth(month, 1)));

document.getElementById('reset-demo').addEventListener('click', () => {
  if (window.confirm('Restore the Marlow family example data? Your current entries will be replaced.')) {
    state = resetDemo();
    month = currentMonth();
    editingTxId = null;
    render();
  }
});

document.getElementById('clear-all').addEventListener('click', () => {
  if (window.confirm('Delete every transaction and goal? This cannot be undone.')) {
    state = clearAll();
    editingTxId = null;
    render();
  }
});

// --- Delegated clicks (edit/delete buttons rendered inside views) ---
viewEl.addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;

  if (action === 'edit-tx') {
    editingTxId = btn.dataset.id;
    render();
    document.getElementById('tx-date')?.focus();
  } else if (action === 'cancel-edit') {
    editingTxId = null;
    render();
  } else if (action === 'delete-tx') {
    const tx = state.transactions.find((t) => t.id === btn.dataset.id);
    if (tx && window.confirm(`Delete "${tx.note || tx.category}" (${tx.type === 'income' ? '+' : '−'}$${(tx.amountCents / 100).toFixed(2)})?`)) {
      deleteTransaction(state, btn.dataset.id);
      if (editingTxId === btn.dataset.id) editingTxId = null;
      render();
    }
  } else if (action === 'clear-filters') {
    filters = { q: '', type: '', category: '' };
    render();
  } else if (action === 'edit-budget') {
    const row = btn.closest('.budget-row');
    row.querySelector('.budget-edit').hidden = false;
    btn.hidden = true;
    row.querySelector('.budget-edit input')?.focus();
  } else if (action === 'cancel-budget') {
    const row = btn.closest('.budget-row');
    row.querySelector('.budget-edit').hidden = true;
    row.querySelector('[data-action="edit-budget"]').hidden = false;
  } else if (action === 'delete-goal') {
    const goal = state.goals.find((g) => g.id === btn.dataset.id);
    if (goal && window.confirm(`Delete the goal "${goal.name}"?`)) {
      deleteGoal(state, btn.dataset.id);
      render();
    }
  }
});

// --- Delegated submits ---
viewEl.addEventListener('submit', (ev) => {
  const form = ev.target;
  ev.preventDefault();

  if (form.id === 'tx-form') {
    const data = new FormData(form);
    const cents = dollarsToCents(data.get('amount'));
    if (cents === null) { window.alert('Enter an amount above $0.00.'); return; }
    const entry = {
      date: String(data.get('date') || todayIso()),
      type: String(data.get('type')),
      category: String(data.get('category')),
      note: String(data.get('note') || ''),
      amountCents: cents,
    };
    const id = form.dataset.editing;
    if (id) {
      updateTransaction(state, id, entry);
      editingTxId = null;
    } else {
      addTransaction(state, entry);
    }
    if (entry.date.slice(0, 7) !== month) month = entry.date.slice(0, 7);
    render();
  } else if (form.id === 'tx-filters') {
    const data = new FormData(form);
    filters = {
      q: String(data.get('q') || '').trim(),
      type: String(data.get('type') || ''),
      category: String(data.get('category') || ''),
    };
    render();
  } else if (form.id === 'goal-form') {
    const data = new FormData(form);
    const cents = dollarsToCents(data.get('target'));
    if (cents === null) { window.alert('Enter a target above $0.00.'); return; }
    addGoal(state, {
      name: String(data.get('name') || ''),
      targetCents: cents,
      deadline: String(data.get('deadline') || ''),
    });
    render();
  } else if (form.dataset.goalAdd) {
    const data = new FormData(form);
    const cents = dollarsToCents(data.get('amount'));
    if (cents === null) { window.alert('Enter an amount above $0.00.'); return; }
    addToGoal(state, form.dataset.goalAdd, cents);
    render();
  } else if (form.dataset.budgetForm) {
    const data = new FormData(form);
    const cents = dollarsToCents(data.get('amount'));
    if (cents === null) { window.alert('Enter a limit of $0 or more.'); return; }
    setBudget(state, form.dataset.budgetForm, cents);
    render();
  }
});

// Keep the category list in step with the income/expense picker.
viewEl.addEventListener('change', (ev) => {
  if (ev.target.id === 'tx-type') syncCategoryOptions(ev.target.closest('form'));
});

saveState(state);
render();
