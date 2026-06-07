/* ============================================================
   shell.jsx — Brand, TopBar, Rail (left nav)
   ============================================================ */
const { useState: useStateShell } = React;

const PAGES = [
  { key: "dashboard", label: "Dashboard", icon: "dashboard" },
  { key: "arsitektur", label: "Arsitektur", icon: "layers" },
  { key: "histori", label: "Histori", icon: "history" },
  { key: "detail", label: "Detail Sensor", icon: "gauge" },
];

function BrandMark() {
  return React.createElement("div", { className: "brand" },
    React.createElement("div", { className: "mark" },
      React.createElement("svg", { viewBox: "0 0 32 32", fill: "none" },
        React.createElement("defs", null,
          React.createElement("linearGradient", { id: "lf", x1: 0, y1: 0, x2: 1, y2: 1 },
            React.createElement("stop", { offset: "0%", stopColor: "#b6df72" }),
            React.createElement("stop", { offset: "100%", stopColor: "#527f20" }))),
        React.createElement("path", { d: "M26 5C12 5 6 11 6 20a8 8 0 0 0 8 8c9 0 14-9 14-23Z", fill: "url(#lf)" }),
        React.createElement("path", { d: "M9 25c3-6 8-10 15-12", stroke: "#fff", strokeWidth: 2,
          strokeLinecap: "round", opacity: 0.85 }))),
    React.createElement("div", { className: "wordmark" },
      React.createElement("b", null, "MeloVerde"),
      React.createElement("span", null, "Smart Greenhouse")));
}

function TopBar({ page, setPage, lastUpdate }) {
  return React.createElement("div", { className: "topbar" },
    React.createElement(BrandMark, null),
    React.createElement("div", { className: "nav-pills" },
      PAGES.map((p) =>
        React.createElement("button", {
          key: p.key,
          className: "nav-pill" + (page === p.key ? " active" : ""),
          onClick: () => setPage(p.key),
        },
          page === p.key
            ? React.createElement("span", { className: "dot" })
            : React.createElement(Icon, { name: p.icon, size: 16 }),
          p.label))),
    React.createElement("div", { className: "spacer" }),
    React.createElement("div", { className: "search" },
      React.createElement("input", { placeholder: "Cari sensor, perangkat, kejadian…" }),
      React.createElement("div", { className: "go" }, React.createElement(Icon, { name: "search", size: 17 }))),
    React.createElement("button", { className: "icon-btn", title: "Notifikasi" },
      React.createElement(Icon, { name: "bell", size: 19 }),
      React.createElement("span", { className: "ping" })),
    React.createElement("div", { className: "avatar" }, "G6"));
}

function Rail({ page, setPage }) {
  return React.createElement("div", { className: "rail" },
    PAGES.map((p) =>
      React.createElement("button", {
        key: p.key,
        className: "rail-btn" + (page === p.key ? " active" : ""),
        title: p.label,
        onClick: () => setPage(p.key),
      }, React.createElement(Icon, { name: p.icon, size: 21 }))),
    React.createElement("div", { className: "rail-sep" }),
    React.createElement("button", { className: "rail-btn", title: "Keluar" },
      React.createElement(Icon, { name: "logout", size: 20 })));
}

Object.assign(window, { BrandMark, TopBar, Rail, PAGES });
