// Savings goals: progress bars, add funds, and new goals.

import { fmtMoney, fmtMoney0, clampPct } from './format.js';
import { state, update } from './state.js';

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderGoals(root) {
  const { data } = state;
  const totalSaved = data.goals.reduce((s, g) => s + g.savedCents, 0);
  const totalTarget = data.goals.reduce((s, g) => s + g.targetCents, 0);

  root.innerHTML =
    '<div class="page-head"><div><h2>Savings goals</h2>' +
    '<p class="lede">What the household is saving toward — every dollar is tracked.</p></div></div>' +
    '<div class="card summary-card"><div class="summary-row"><span>Saved across all goals</span><strong>' +
    fmtMoney(totalSaved) +
    '</strong></div>' +
    '<div class="summary-row"><span>Target across all goals</span><strong>' +
    fmtMoney(totalTarget) +
    '</strong></div>' +
    '<div class="summary-row"><span>Overall progress</span><strong>' +
    (totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0) +
    '%</strong></div></div>' +
    '<div class="goal-grid">' +
    data.goals
      .map((g) => {
        const pct = g.targetCents > 0 ? Math.round((g.savedCents / g.targetCents) * 100) : 0;
        return (
          '<div class="card goal-card"><div class="goal-top">' +
          '<span class="dot" style="background:' +
          g.color +
          '"></span><h3>' +
          escapeHtml(g.name) +
          '</h3>' +
          '<span class="goal-pct">' +
          pct +
          '%</span></div>' +
          '<p class="goal-figures"><strong>' +
          fmtMoney0(g.savedCents) +
          '</strong> of ' +
          fmtMoney0(g.targetCents) +
          ' · ' +
          fmtMoney(Math.max(g.targetCents - g.savedCents, 0)) +
          ' to go</p>' +
          '<div class="bar"><div class="bar-fill" style="width:' +
          clampPct(pct) +
          '%; background:' +
          g.color +
          '"></div></div>' +
          '<form class="fund-form" data-goal="' +
          g.id +
          '"><label>Add funds ($) ' +
          '<input type="number" min="0.01" step="0.01" placeholder="0.00" required></label>' +
          '<button type="submit" class="btn small primary">Add funds</button></form>' +
          '</div>'
        );
      })
      .join('') +
    '</div>' +
    '<div class="card form-card"><h3>Start a new goal</h3>' +
    '<form id="goal-form" class="goal-form">' +
    '<label>Goal name<input type="text" id="goal-name" required maxlength="60" placeholder="e.g. New washing machine"></label>' +
    '<label>Target ($) <input type="number" id="goal-target" required min="1" step="1" placeholder="1000"></label>' +
    '<label>Already saved ($) <input type="number" id="goal-saved" min="0" step="1" value="0"></label>' +
    '<button type="submit" class="btn primary">Create goal</button>' +
    '<span class="form-msg" id="goal-msg" role="status"></span>' +
    '</form></div>';

  for (const form of root.querySelectorAll('.fund-form')) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = form.querySelector('input');
      const dollars = Number.parseFloat(input.value);
      if (!Number.isFinite(dollars) || dollars <= 0) return;
      const id = form.dataset.goal;
      update((d) => {
        const g = d.goals.find((x) => x.id === id);
        if (g) g.savedCents += Math.round(dollars * 100);
      });
    });
  }

  root.querySelector('#goal-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = root.querySelector('#goal-name').value.trim();
    const target = Number.parseFloat(root.querySelector('#goal-target').value);
    const saved = Number.parseFloat(root.querySelector('#goal-saved').value || '0');
    const msg = root.querySelector('#goal-msg');
    if (!name || !Number.isFinite(target) || target <= 0) {
      msg.textContent = 'Give the goal a name and a target above $0.';
      return;
    }
    const colors = ['#2f6b4f', '#d97706', '#0e7490', '#8b5cf6', '#be5a38'];
    update((d) => {
      d.goals.push({
        id: 'g' + (Date.now() % 100000000),
        name,
        targetCents: Math.round(target * 100),
        savedCents: Number.isFinite(saved) && saved > 0 ? Math.round(saved * 100) : 0,
        color: colors[d.goals.length % colors.length],
      });
    });
  });
}
