/* ============================================================
   dashboard.jsx — main monitoring view (matches reference #2)
   ============================================================ */
function Dashboard({ gh }) {
  const { useState } = React;
  const [tab, setTab] = useState("semua");
  const [range, setRange] = useState("24J");

  const { current, series, conn, now } = gh;

  const pins = [
    { key: "suhu", cls: "tl", group: "env" },
    { key: "kelembapan", cls: "tr", group: "env" },
    { key: "ph", cls: "bl", group: "nut" },
    { key: "tds", cls: "br", group: "nut" },
  ].filter((p) => tab === "semua" || (tab === "env" ? p.group === "env" : p.group === "nut"));

  const statusColor = { ok: "var(--ok)", warn: "var(--warn)", crit: "var(--crit)" };

  // trend % from suhu series window
  const suhu = series.suhu;
  const first = suhu[Math.max(0, suhu.length - 24)];
  const lastV = suhu[suhu.length - 1];
  const pct = (((lastV - first) / first) * 100).toFixed(1);

  // waveform values from kelembapan series (normalized)
  const wf = series.kelembapan.slice(-44).map((v) => {
    const n = (v - 55) / 35;
    return Math.max(0.12, Math.min(1, n)) * (0.6 + Math.random() * 0.4);
  });

  const secAgo = Math.floor((Date.now() - now) / 1000);

  return (
    <div className="dash view">
      {/* ---------------- HERO ---------------- */}
      <div className="hero">
        <div className="hero-head">
          <div className="hero-tabs">
            {[["semua", "Semua"], ["env", "Lingkungan"], ["nut", "Nutrisi"]].map(([k, l]) => (
              <button key={k} className={tab === k ? "active" : ""} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>
          <h1>Greenhouse <span className="thin">Melon</span><br />Hidroponik</h1>
          <p className="lede">Pemantauan mikroklimat & nutrisi secara real-time — sensor terhubung melalui ESP32 &amp; MQTT.</p>
        </div>

        <div className="stage">
          <div className="halo"></div>
          <image-slot
            id="melon-hero"
            shape="rounded"
            radius="28"
            fit="contain"
            placeholder="Letakkan foto tanaman melon di sini"
            style={{ width: "min(360px,70%)", height: "min(420px,58vh)", zIndex: 2 }}
          ></image-slot>

          {pins.map((p) => {
            const s = SENSORS[p.key];
            const v = current[p.key];
            const st = statusOf(p.key, v);
            return (
              <div className={"pin " + p.cls} key={p.key}>
                <span className="knob"></span>
                <div className="label">
                  <div className="k">{s.short}</div>
                  <div className="v">
                    {fmt(p.key, v)}<small>{s.unit ? " " + s.unit : ""}</small>
                    <span className="stat-dot" style={{ background: statusColor[st], display: "inline-block", marginLeft: 6 }}></span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ---------------- RIGHT COLUMN ---------------- */}
      <div className="right-col stagger">
        {/* trend / growth */}
        <div className="card green trend-card" style={{ position: "relative" }}>
          <div className="card-head">
            <div>
              <h3>Analisis Pertumbuhan</h3>
              <div className="sub" style={{ color: "var(--green-ink)" }}>Tren suhu udara · {range}</div>
            </div>
            <div className="range-tabs">
              {["24J", "7H", "30H"].map((r) => (
                <button key={r} className={range === r ? "active" : ""} onClick={() => setRange(r)}>{r}</button>
              ))}
            </div>
          </div>
          <div style={{ position: "relative", marginTop: 4 }}>
            <div className="trend-badge" style={{ top: -6, left: "42%" }}>
              <span className="d"></span>{pct >= 0 ? "+" : ""}{pct}%
            </div>
            <AreaChart data={suhu.slice(-40)} height={120} color="#ffffff"
              fill="rgba(255,255,255,0.45)" stroke={2.6} showDot={true} />
          </div>
          <div className="legend" style={{ justifyContent: "space-between", paddingTop: 6 }}>
            {["18.00", "21.00", "00.00", "03.00", "06.00", "Now"].map((t, i) => (
              <span key={i} style={{ fontWeight: t === "Now" ? 700 : 500 }}>{t}</span>
            ))}
          </div>
        </div>

        {/* real-time conditions */}
        <div className="card solid">
          <div className="card-head">
            <div>
              <h3>Kondisi Real-time</h3>
              <div className="sub">Pembacaan sensor langsung</div>
            </div>
            <button className="round-btn"><Icon name="arrow" size={15} /></button>
          </div>
          <div className="rt-grid">
            {SENSOR_LIST.map((s) => {
              const v = current[s.key];
              const st = statusOf(s.key, v);
              return (
                <div className="rt-cell" key={s.key}>
                  <div className="top">
                    <div className="ico"><Icon name={s.icon} size={17} /></div>
                    <div className="ttl">{s.label}<br /><span style={{ fontSize: 10.5, color: "var(--ink-3)" }}>{s.source}</span></div>
                  </div>
                  <div className="val">{fmt(s.key, v)}<small>{s.unit}</small></div>
                  <div className="foot">
                    <span className={"chip " + st}><span className="d"></span>{STATUS_LABEL[st]}</span>
                    <Sparkline data={series[s.key].slice(-20)} width={56} height={22}
                      color={st === "ok" ? "#6fa82e" : st === "warn" ? "#d8920f" : "#d8493b"} stroke={1.8} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* connection / device status */}
        <div className="card dark">
          <div className="card-head">
            <div>
              <h3>Status Koneksi</h3>
              <div className="sub">ESP32-WROOM-32D · MQTT</div>
            </div>
            <button className="round-btn"><Icon name="wifi" size={15} /></button>
          </div>
          <div className="conn-stats">
            <div className="cs"><div className="k">Sinyal (RSSI)</div><div className="v">{Math.round(conn.rssi)} dBm</div></div>
            <div className="cs"><div className="k">MQTT QoS</div><div className="v">{conn.qos}</div></div>
            <div className="cs"><div className="k">Latensi</div><div className="v">{Math.round(conn.latency)} ms</div></div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 14, padding: "10px 12px" }}>
            <Waveform values={wf} height={48} color="rgba(207,233,160,0.55)" active="#cfe9a0" litRatio={0.62} />
          </div>
          <div className="conn-foot">
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span className="live-dot"></span> Online · broker aktif
            </span>
            <span>update {secAgo <= 1 ? "baru saja" : secAgo + "s lalu"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
window.Dashboard = Dashboard;
