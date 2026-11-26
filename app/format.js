// Money and date formatting for Marlow Budget.
// Amounts are stored as whole cents (integers) so the math never drifts.

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

/** Format an integer number of cents as $1,234.56 (negative shows -$12.34). */
export function money(cents) {
  return usd.format(cents / 100);
}

/** Format cents compactly for chart labels, e.g. $1.2k. */
export function moneyShort(cents) {
  const dollars = Math.abs(cents) / 100;
  const sign = cents < 0 ? '-' : '';
  if (dollars >= 1000) return `${sign}$${(dollars / 1000).toFixed(1)}k`;
  return `${sign}$${dollars.toFixed(0)}`;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** "2026-11" -> "November 2026". */
export function monthLabel(ym) {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** "2026-11" -> "Nov 26" for chart axis labels. */
export function monthShort(ym) {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[m - 1].slice(0, 3)} ${String(y).slice(2)}`;
}

/** "2026-11-14" -> "Fri, Nov 14". */
export function dateLabel(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return `${days[dt.getUTCDay()]}, ${MONTHS[m - 1].slice(0, 3)} ${d}`;
}

/** Shift a "YYYY-MM" key by n months, e.g. shiftMonth("2026-11", -1) -> "2026-10". */
export function shiftMonth(ym, n) {
  const [y, m] = ym.split('-').map(Number);
  const total = (y * 12 + (m - 1)) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return `${ny}-${String(nm).padStart(2, '0')}`;
}

/** List the last n month keys ending at ym, oldest first. */
export function lastMonths(ym, n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) out.push(shiftMonth(ym, -i));
  return out;
}

/** Today's date as "YYYY-MM-DD" in local time. */
export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Current month as "YYYY-MM" in local time. */
export function currentMonth() {
  return todayIso().slice(0, 7);
}
