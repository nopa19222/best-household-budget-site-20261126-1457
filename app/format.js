// Money and date formatting. Every amount in the app is integer cents,
// so totals are exact and never drift by a floating-point rounding error.

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function fmtMoney(cents) {
  const sign = cents < 0 ? '\u2212' : '';
  const abs = Math.abs(Math.round(cents));
  const dollars = Math.floor(abs / 100);
  const rest = abs % 100;
  return sign + '$' + dollars.toLocaleString('en-US') + '.' + String(rest).padStart(2, '0');
}

export function fmtMoney0(cents) {
  const sign = cents < 0 ? '\u2212' : '';
  const abs = Math.abs(Math.round(cents));
  return sign + '$' + Math.round(abs / 100).toLocaleString('en-US');
}

export function monthKey(dateStr) {
  return dateStr.slice(0, 7);
}

export function monthLabel(key) {
  const parts = key.split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  return MONTH_NAMES[month - 1] + ' ' + year;
}

export function monthShort(key) {
  const parts = key.split('-');
  return MONTH_NAMES[Number(parts[1]) - 1].slice(0, 3);
}

export function dayLabel(dateStr) {
  const parts = dateStr.split('-');
  return MONTH_NAMES[Number(parts[1]) - 1].slice(0, 3) + ' ' + Number(parts[2]);
}

export function clampPct(value) {
  if (value < 0) return 0;
  if (value > 100) return 100;
  return value;
}
