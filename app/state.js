// In-memory state: the loaded budget plus which month and route are shown.
// Every change saves to localStorage and re-renders the current view.

import { loadState, saveState } from './storage.js';
import { buildDemoState } from './demo-data.js';
import { monthKey } from './format.js';

export const state = {
  data: null,
  month: '2026-11',
  route: 'dashboard',
};

const listeners = [];

export function onChange(fn) {
  listeners.push(fn);
}

function emit() {
  for (const fn of listeners) fn();
}

export function latestMonth() {
  let latest = '2026-06';
  for (const t of state.data.transactions) {
    const key = monthKey(t.date);
    if (key > latest) latest = key;
  }
  return latest;
}

export function allMonths() {
  const keys = new Set();
  for (const t of state.data.transactions) keys.add(monthKey(t.date));
  return [...keys].sort();
}

export function initState() {
  state.data = loadState();
  if (!state.data) {
    state.data = buildDemoState();
    saveState(state.data);
  }
  state.month = latestMonth();
}

export function update(fn) {
  fn(state.data);
  saveState(state.data);
  emit();
}

export function replaceData(next) {
  state.data = next;
  saveState(state.data);
  state.month = latestMonth();
  emit();
}
