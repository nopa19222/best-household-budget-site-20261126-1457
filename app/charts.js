// Small SVG charts, drawn by hand. No chart library, no network.

export function donutChart(segments, size, centerLabel, centerValue) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const radius = 62;
  const circ = 2 * Math.PI * radius;
  let offset = 0;
  const rings = segments
    .filter((s) => s.value > 0)
    .map((s) => {
      const frac = total > 0 ? s.value / total : 0;
      const len = frac * circ;
      const ring =
        '<circle cx="100" cy="100" r="' +
        radius +
        '" fill="none" stroke="' +
        s.color +
        '" stroke-width="26" stroke-dasharray="' +
        len.toFixed(2) +
        ' ' +
        Math.max(circ - len, 0).toFixed(2) +
        '" stroke-dashoffset="' +
        (-offset).toFixed(2) +
        '" />';
      offset += len;
      return ring;
    })
    .join('');
  return (
    '<svg viewBox="0 0 200 200" width="' +
    size +
    '" height="' +
    size +
    '" role="img" aria-label="Spending by category">' +
    '<circle cx="100" cy="100" r="' +
    radius +
    '" fill="none" stroke="#eee7d6" stroke-width="26" />' +
    rings +
    '<text x="100" y="96" text-anchor="middle" class="donut-value">' +
    centerValue +
    '</text>' +
    '<text x="100" y="118" text-anchor="middle" class="donut-label">' +
    centerLabel +
    '</text></svg>'
  );
}

export function groupBars(groups, height) {
  if (!groups.length) return '<p class="empty">No data yet — add a transaction to see the chart.</p>';
  const width = 640;
  const max = Math.max(1, ...groups.flatMap((g) => [g.income, g.expense]));
  const padTop = 26;
  const padBottom = 30;
  const padLeft = 8;
  const padRight = 8;
  const chartH = height - padTop - padBottom;
  const slot = (width - padLeft - padRight) / groups.length;
  const barW = Math.min(26, Math.max(10, (slot - 18) / 2));
  let rects = '';
  groups.forEach((g, i) => {
    const x0 = padLeft + i * slot + (slot - barW * 2 - 8) / 2;
    const ih = (g.income / max) * chartH;
    const eh = (g.expense / max) * chartH;
    rects +=
      '<rect x="' +
      x0.toFixed(1) +
      '" y="' +
      (padTop + chartH - ih).toFixed(1) +
      '" width="' +
      barW +
      '" height="' +
      Math.max(ih, 1).toFixed(1) +
      '" rx="3" fill="#2f6b4f"><title>Income ' +
      g.label +
      '</title></rect>';
    rects +=
      '<rect x="' +
      (x0 + barW + 8).toFixed(1) +
      '" y="' +
      (padTop + chartH - eh).toFixed(1) +
      '" width="' +
      barW +
      '" height="' +
      Math.max(eh, 1).toFixed(1) +
      '" rx="3" fill="#d97706"><title>Spending ' +
      g.label +
      '</title></rect>';
    rects +=
      '<text x="' +
      (x0 + barW + 4).toFixed(1) +
      '" y="' +
      (height - 10) +
      '" text-anchor="middle" class="chart-axis">' +
      g.label +
      '</text>';
  });
  return (
    '<svg viewBox="0 0 ' +
    width +
    ' ' +
    height +
    '" class="chart-svg" role="img" aria-label="Income versus spending by month">' +
    rects +
    '</svg>'
  );
}
