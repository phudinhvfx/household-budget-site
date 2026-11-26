// Small SVG chart builders for HomeLedger — no libraries, no network.
// Both functions return SVG markup strings the pages insert into the DOM.

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Donut chart: segments are { label, value, color }.
// Drawn as one stroked circle per segment, rotated so the first starts at top.
export function donutChart(segments, size = 220, thickness = 34) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;
  let offset = 0;
  const rings = segments
    .map((seg) => {
      const frac = total > 0 ? seg.value / total : 0;
      const len = Math.max(frac * circumference - 1.5, 0);
      const ring =
        `<circle cx="${center}" cy="${center}" r="${radius}" fill="none" ` +
        `stroke="${seg.color}" stroke-width="${thickness}" ` +
        `stroke-dasharray="${len.toFixed(2)} ${circumference.toFixed(2)}" ` +
        `stroke-dashoffset="${(-offset).toFixed(2)}" />`;
      offset += frac * circumference;
      return ring;
    })
    .join('');
  const pct = total > 0 ? Math.round((segments[0].value / total) * 100) : 0;
  void pct;
  return (
    `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" ` +
    `aria-label="Donut chart of spending by category">` +
    `<g transform="rotate(-90 ${center} ${center})">${rings}</g>` +
    `<text x="${center}" y="${center - 4}" text-anchor="middle" class="donut-big">${total.toFixed(1)}M ₫</text>` +
    `<text x="${center}" y="${center + 18}" text-anchor="middle" class="donut-small">spent in November</text>` +
    `</svg>`
  );
}

// Vertical bar chart: bars are { label, value }; an optional "marker" value
// draws a dashed line across the chart (used for monthly income).
export function barChart(bars, { width = 640, height = 260, marker = null, markerLabel = '' } = {}) {
  const padL = 46, padB = 30, padT = 14, padR = 10;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const maxV = Math.max(...bars.map((b) => b.value), marker ?? 0) * 1.1;
  const slot = innerW / bars.length;
  const barW = Math.min(44, slot * 0.6);
  const y = (v) => padT + innerH - (v / maxV) * innerH;
  const grid = [0, 0.5, 1].map((f) => {
    const gv = maxV * f;
    const gy = y(gv);
    return `<line x1="${padL}" y1="${gy}" x2="${width - padR}" y2="${gy}" class="grid-line" />` +
      `<text x="${padL - 6}" y="${gy + 4}" text-anchor="end" class="axis-label">${gv.toFixed(0)}</text>`;
  }).join('');
  const rects = bars.map((b, i) => {
    const x = padL + slot * i + (slot - barW) / 2;
    return `<rect x="${x.toFixed(1)}" y="${y(b.value).toFixed(1)}" width="${barW}" height="${(innerH - (y(b.value) - padT)).toFixed(1)}" rx="4" fill="#0f766e" />` +
      `<text x="${(x + barW / 2).toFixed(1)}" y="${(y(b.value) - 6).toFixed(1)}" text-anchor="middle" class="bar-value">${b.value.toFixed(1)}</text>` +
      `<text x="${(x + barW / 2).toFixed(1)}" y="${height - 8}" text-anchor="middle" class="axis-label">${escapeHtml(b.label)}</text>`;
  }).join('');
  const markerLine = marker === null ? '' :
    `<line x1="${padL}" y1="${y(marker)}" x2="${width - padR}" y2="${y(marker)}" class="marker-line" />` +
    `<text x="${width - padR}" y="${y(marker) - 6}" text-anchor="end" class="marker-label">${escapeHtml(markerLabel)} ${marker.toFixed(1)}</text>`;
  return (
    `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Bar chart of monthly spending">` +
    `${grid}${rects}${markerLine}</svg>`
  );
}
