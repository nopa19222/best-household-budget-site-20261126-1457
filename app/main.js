// Entry point: hash routing between the five sections, plus the footer
// actions that restore the demo data or clear everything.

import { initState, state, onChange, replaceData } from './state.js';
import { buildDemoState } from './demo-data.js';
import { clearState } from './storage.js';
import { renderDashboard } from './dashboard.js';
import { renderTransactions } from './transactions.js';
import { renderBudgets } from './budgets.js';
import { renderGoals } from './goals.js';
import { renderReports } from './reports.js';

const VIEWS = {
  dashboard: ['view-dashboard', renderDashboard],
  transactions: ['view-transactions', renderTransactions],
  budgets: ['view-budgets', renderBudgets],
  goals: ['view-goals', renderGoals],
  reports: ['view-reports', renderReports],
};

function currentRoute() {
  const hash = window.location.hash.replace(/^#\/?/, '');
  return VIEWS[hash] ? hash : 'dashboard';
}

function showRoute() {
  const route = currentRoute();
  state.route = route;
  for (const [name, [id]] of Object.entries(VIEWS)) {
    document.getElementById(id).hidden = name !== route;
  }
  for (const link of document.querySelectorAll('.mainnav a')) {
    link.classList.toggle('active', link.dataset.route === route);
  }
  const [id, render] = VIEWS[route];
  render(document.getElementById(id));
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', showRoute);
onChange(showRoute);

document.getElementById('reset-demo').addEventListener('click', () => {
  replaceData(buildDemoState());
});

document.getElementById('clear-all').addEventListener('click', () => {
  if (window.confirm('Clear every transaction, budget and goal?')) {
    clearState();
    replaceData({ transactions: [], budgets: {}, goals: [] });
  }
});

initState();
showRoute();
