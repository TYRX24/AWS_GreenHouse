/* ============================================================
   charts.jsx — hand-rolled responsive SVG charts
   AreaChart, Waveform, Ring, Sparkline, BarTrack
   ============================================================ */

// smooth path through points (Catmull-Rom -> bezier)
function smoothPath(pts) {
  if (pts.length < 2) return "";
  let d = `M ${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x},${c1y} ${c2x},${c2y} ${p2[0]},${p2[1]}`;
  }
  return d;
}

function buildPoints(data, w, h, pad, minV, maxV) {
  const n = data.length;
  const span = (maxV - minV) || 1;
  return data.map((v, i) => {
    const x = pad + (i / (n - 1)) * (w - pad * 2);
    const y = h - pad - ((v - minV) / span) * (h - pad * 2);
    return [x, y];
  });
}

/* ---- Area / line chart ---- */
function AreaChart({ data, height = 150, color = "#6fa82e", fill = "rgba(140,198,63,0.22)",
                     stroke = 2.4, pad = 8, min, max, grid = false, gridColor = "rgba(0,0,0,0.06)",
                     showDot = true, baseline }) {
  const w = 600;
  const minV = min != null ? min : Math.min(...data);
  const maxV = max != null ? max : Math.max(...data);
  const range = maxV - minV || 1;
  const lo = minV - range * 0.12, hi = maxV + range * 0.12;
  const pts = buildPoints(data, w, height, pad, lo, hi);
  const line = smoothPath(pts);
  const area = `${line} L ${pts[pts.length-1][0]},${height-pad} L ${pts[0][0]},${height-pad} Z`;
  const gid = "g" + color.replace(/[^a-z0-9]/gi, "");
  const last = pts[pts.length - 1];
  const gridLines = grid ? [0.25, 0.5, 0.75] : [];
  return React.createElement("svg", { viewBox: `0 0 ${w} ${height}`, width: "100%", height,
      preserveAspectRatio: "none", style: { display: "block", overflow: "visible" } },
    React.createElement("defs", null,
      React.createElement("linearGradient", { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 },
        React.createElement("stop", { offset: "0%", stopColor: fill }),
        React.createElement("stop", { offset: "100%", stopColor: fill, stopOpacity: 0 }))),
    gridLines.map((g, i) => React.createElement("line", { key: i, x1: pad, x2: w - pad,
      y1: pad + g * (height - pad * 2), y2: pad + g * (height - pad * 2),
      stroke: gridColor, strokeWidth: 1, strokeDasharray: "3 5" })),
    React.createElement("path", { d: area, fill: `url(#${gid})` }),
    React.createElement("path", { d: line, fill: "none", stroke: color, strokeWidth: stroke,
      strokeLinecap: "round", vectorEffect: "non-scaling-stroke" }),
    showDot && React.createElement("circle", { cx: last[0], cy: last[1], r: 4.5,
      fill: "#fff", stroke: color, strokeWidth: 2.5 }));
}

/* ---- Waveform of vertical bars (connection signal / activity) ---- */
function Waveform({ values, height = 64, color = "#cfe9a0", active = "#fff", barW = 3, gap = 3,
                    rounded = true, litRatio = 0.55 }) {
  const n = values.length;
  const w = n * (barW + gap);
  const litCount = Math.floor(n * litRatio);
  return React.createElement("svg", { viewBox: `0 0 ${w} ${height}`, width: "100%", height,
      preserveAspectRatio: "none", style: { display: "block" } },
    values.map((v, i) => {
      const bh = Math.max(3, v * (height - 6));
      const x = i * (barW + gap);
      const y = (height - bh) / 2;
      return React.createElement("rect", { key: i, x, y, width: barW, height: bh,
        rx: rounded ? barW / 2 : 0,
        fill: i < litCount ? color : active, opacity: i < litCount ? 0.85 : 0.95 });
    }));
}

/* ---- Circular ring gauge ---- */
function Ring({ value, min = 0, max = 100, size = 120, thickness = 11, color = "#6fa82e",
                track = "rgba(0,0,0,0.08)", children }) {
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return React.createElement("div", { style: { position: "relative", width: size, height: size } },
    React.createElement("svg", { width: size, height: size,
        style: { transform: "rotate(-90deg)" } },
      React.createElement("circle", { cx: size/2, cy: size/2, r, fill: "none",
        stroke: track, strokeWidth: thickness }),
      React.createElement("circle", { cx: size/2, cy: size/2, r, fill: "none",
        stroke: color, strokeWidth: thickness, strokeLinecap: "round",
        strokeDasharray: c, strokeDashoffset: c * (1 - pct),
        style: { transition: "stroke-dashoffset .6s cubic-bezier(.22,.61,.36,1)" } })),
    React.createElement("div", { style: { position: "absolute", inset: 0,
      display: "grid", placeItems: "center", textAlign: "center" } }, children));
}

/* ---- Mini sparkline ---- */
function Sparkline({ data, width = 92, height = 34, color = "#6fa82e", stroke = 2 }) {
  const minV = Math.min(...data), maxV = Math.max(...data);
  const pts = buildPoints(data, width, height, 3, minV, maxV);
  return React.createElement("svg", { width, height, style: { display: "block", overflow: "visible" } },
    React.createElement("path", { d: smoothPath(pts), fill: "none", stroke: color,
      strokeWidth: stroke, strokeLinecap: "round" }),
    React.createElement("circle", { cx: pts[pts.length-1][0], cy: pts[pts.length-1][1], r: 2.6, fill: color }));
}

/* ---- Horizontal band track (like reference temperature bars) ---- */
function BarTrack({ value, min, max, color = "#8cc63f", ticks = 40 }) {
  const pct = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return React.createElement("div", { style: { position: "relative", height: 34 } },
    React.createElement("div", { style: { position: "absolute", inset: 0, display: "flex",
      gap: 2, alignItems: "center", opacity: 0.5 } },
      Array.from({ length: ticks }).map((_, i) =>
        React.createElement("div", { key: i, style: { flex: 1, height: i % 5 === 0 ? 14 : 8,
          background: "rgba(0,0,0,0.14)", borderRadius: 2 } }))),
    React.createElement("div", { style: { position: "absolute", left: 0, top: "50%",
      transform: "translateY(-50%)", height: 8, width: `${pct*100}%`, borderRadius: 6,
      background: `linear-gradient(90deg, ${color}cc, ${color})`,
      transition: "width .6s cubic-bezier(.22,.61,.36,1)" } }),
    React.createElement("div", { style: { position: "absolute", left: `calc(${pct*100}% - 7px)`,
      top: "50%", transform: "translateY(-50%)", width: 14, height: 14, borderRadius: "50%",
      background: "#fff", boxShadow: "0 2px 6px rgba(0,0,0,0.25)", border: `3px solid ${color}`,
      transition: "left .6s cubic-bezier(.22,.61,.36,1)" } }));
}

Object.assign(window, { AreaChart, Waveform, Ring, Sparkline, BarTrack, smoothPath, buildPoints });
