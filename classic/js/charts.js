/* Tiny, dependency-free SVG charts for the dashboard.
 * Following the dataviz rules: one series per sparkline (no legend; the tile
 * title names it), 2px line, recessive baseline, hover crosshair + tooltip,
 * a meter whose fill colour carries status AND an icon + text label. */
(function (SG) {
  'use strict';
  const C = SG.Charts = {};

  /** Sparkline SVG string. values: [{x: label, y: number}] */
  C.sparkline = function (values, opts) {
    const o = Object.assign({ w: 220, h: 48, color: 'var(--series-1)', fmt: SG.fmtMoney, label: '' }, opts || {});
    const pts = values.slice(-24);
    if (pts.length < 2) return `<svg class="spark" width="100%" height="${o.h}" viewBox="0 0 ${o.w} ${o.h}" role="img" aria-label="${o.label}: not enough history yet"><line x1="0" y1="${o.h - 1}" x2="${o.w}" y2="${o.h - 1}" class="spark-base"/></svg>`;
    const ys = pts.map((p) => p.y);
    let min = Math.min(0, ...ys), max = Math.max(...ys);
    if (max === min) max = min + 1;
    const pad = 4;
    const X = (i) => pad + (i * (o.w - pad * 2)) / (pts.length - 1);
    const Y = (v) => o.h - pad - ((v - min) * (o.h - pad * 2)) / (max - min);
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
    const zeroY = Y(0).toFixed(1);
    const last = pts[pts.length - 1];
    const data = encodeURIComponent(JSON.stringify(pts.map((p, i) => [X(i), Y(p.y), p.x, o.fmt(p.y)])));
    return `<svg class="spark" width="100%" height="${o.h}" viewBox="0 0 ${o.w} ${o.h}" preserveAspectRatio="none" role="img"
      aria-label="${o.label}: ${pts.length} months, latest ${o.fmt(last.y)}" data-points="${data}" data-w="${o.w}">
      <line x1="0" y1="${zeroY}" x2="${o.w}" y2="${zeroY}" class="spark-base"/>
      <path d="${d}" fill="none" stroke="${o.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
      <circle cx="${X(pts.length - 1)}" cy="${Y(last.y)}" r="3" fill="${o.color}" stroke="var(--surface-1)" stroke-width="2" vector-effect="non-scaling-stroke"/>
      <line class="spark-cross" x1="0" y1="0" x2="0" y2="${o.h}" visibility="hidden"/>
    </svg>`;
  };

  /** Wire up hover tooltips for every sparkline inside root. */
  C.bindHover = function (root, tooltip) {
    root.querySelectorAll('svg.spark[data-points]').forEach((svg) => {
      const pts = JSON.parse(decodeURIComponent(svg.dataset.points));
      const w = Number(svg.dataset.w);
      const cross = svg.querySelector('.spark-cross');
      const show = (clientX) => {
        const r = svg.getBoundingClientRect();
        const vx = ((clientX - r.left) / r.width) * w;
        let best = 0;
        pts.forEach((p, i) => { if (Math.abs(p[0] - vx) < Math.abs(pts[best][0] - vx)) best = i; });
        const p = pts[best];
        cross.setAttribute('x1', p[0]); cross.setAttribute('x2', p[0]); cross.setAttribute('visibility', 'visible');
        tooltip.innerHTML = `<b>${p[3]}</b><span>${p[2]}</span>`;
        tooltip.hidden = false;
        const px = r.left + (p[0] / w) * r.width;
        tooltip.style.left = Math.min(window.innerWidth - 150, Math.max(8, px - 60)) + 'px';
        tooltip.style.top = (r.top + window.scrollY - 44) + 'px';
      };
      svg.addEventListener('mousemove', (e) => show(e.clientX));
      svg.addEventListener('touchstart', (e) => show(e.touches[0].clientX), { passive: true });
      svg.addEventListener('mouseleave', () => { cross.setAttribute('visibility', 'hidden'); tooltip.hidden = true; });
    });
  };

  /** Meter: value 0..max, with status thresholds. Status shown by colour + icon + text. */
  C.meter = function (value, max, status, label) {
    const pct = Math.max(0, Math.min(100, (value / max) * 100));
    const icon = { good: '●', warning: '▲', critical: '■', neutral: '●' }[status] || '●';
    return `<div class="meter meter-${status}" role="meter" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${Math.round(value)}" aria-label="${label || ''}">
      <div class="meter-fill" style="width:${pct}%"></div></div><div class="meter-label meter-${status}-text"><span aria-hidden="true">${icon}</span> ${label || ''}</div>`;
  };

  /** Thin segmented bar (no text on bar; the table beside it carries figures). */
  C.segments = function (parts) {
    const total = parts.reduce((t, p) => t + Math.max(0, p.value), 0) || 1;
    return `<div class="segbar" role="img" aria-label="${parts.map((p) => `${p.name} ${p.value.toFixed(1)}%`).join(', ')}">${parts.filter((p) => p.value > 0.05).map((p) =>
      `<div class="seg" style="width:${(p.value / total) * 100}%;background:${p.color}" title="${p.name}: ${p.value.toFixed(1)}%"></div>`).join('')}</div>`;
  };
})(globalThis.SG = globalThis.SG || {});
