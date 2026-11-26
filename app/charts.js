// Small SVG chart builders for Marlow Budget. Pure functions returning SVG
// strings — no library, no canvas, no network.

import { money, moneyShort } from './format.js';

/**
 * Donut chart of spending by category.
 * items: [{ name, color, spent }] — only items with spent > 0 are drawn.
 * Returns an SVG string plus a legend-ready total.
 */
export function donutChart(items, size = 190) {
  const shown = items.filter((i) => i.spent > 0);
  const total = shown.reduce((s, i) => s + i.spent, 0);
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 14;
  const circ = 2 * Math.PI * r;

  if (total <= 0) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="No spending recorded yet">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#e3ddcb" stroke-width="22"/>
      <text x="${cx}" y="${cy}" text-anchor="middle" font-size="15" fill="#5b6b58">No spending yet</text>
    </svg>`;
  }

  let offset = 0;
  const rings = shown.map((item) => {
    const frac = item.spent / total;
    const len = Math.max(frac * circ - 2, 0.5);
    const dash = `${len.toFixed(1)} ${(circ - len).toFixed(1)}`;
    const el = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${item.color}" stroke-width="22" stroke-dasharray="${dash}" stroke-dashoffset="${(-offset).toFixed(1)}" />`;
    offset += frac * circ;
    return el;
  }).join('\n      ');

  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Spending by category, total ${money(total)}">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#ece7d8" stroke-width="22"/>
      ${rings}
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="21" font-weight="800" fill="#22301f">${moneyShort(total)}</text>
      <text x="${cx}" y="${cy + 18}" text-anchor="middle" font-size="12" fill="#5b6b58">spent this month</text>
    </svg>`;
}

/**
 * Grouped vertical bar chart: one pair of bars (income, expense) per month.
 * series: [{ label, income, expense }] — amounts in cents.
 * Rendered as plain HTML divs so the values stay readable text.
 */
export function incomeExpenseBars(series) {
  const max = Math.max(1, ...series.flatMap((s) => [s.income, s.expense]));
  const cols = series.map((s) => {
    const inH = Math.max((s.income / max) * 170, 2);
    const outH = Math.max((s.expense / max) * 170, 2);
    return `<div class="chart-col">
      <div class="pair">
        <div class="col-bar in" style="height:${inH.toFixed(0)}px" title="Income ${money(s.income)}"></div>
        <div class="col-bar out" style="height:${outH.toFixed(0)}px" title="Spent ${money(s.expense)}"></div>
      </div>
      <span class="lbl">${s.label}</span>
    </div>`;
  }).join('\n      ');
  return `<div class="chart-bars" role="img" aria-label="Income versus spending for the last six months">${cols}</div>
  <div class="chart-key"><span><i style="background:#1e6b41"></i>Income</span><span><i style="background:#d97706"></i>Spent</span></div>`;
}

/** Share of a part within a whole, clamped to 0..1. */
export function share(part, whole) {
  if (!whole || whole <= 0) return 0;
  return Math.min(1, Math.max(0, part / whole));
}
