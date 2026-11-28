// Persistence: the whole household budget lives in this browser's
// localStorage under one key. Nothing ever leaves the device.

const STORAGE_KEY = 'hearth-ledger-v1';

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.transactions)) return null;
    if (!parsed.budgets || typeof parsed.budgets !== 'object') return null;
    if (!Array.isArray(parsed.goals)) return null;
    return parsed;
  } catch (err) {
    return null;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    // Storage full or unavailable: the in-memory state still works.
  }
}

export function clearState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    // Nothing to clear.
  }
}
