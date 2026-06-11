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
    <div style={{ display: "grid", gridTemplateRows: "auto 1fr", gap: 12, height: "100%" }}>

      {/* ── TOP: hero strip ── */}
      <div className="card green" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, padding: "14px 20px" }}>
        <div style={{ flexShrink: 0 }}>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.7)", fontWeight: 600, marginBottom: 2 }}>SMART GREENHOUSE · MELON HIDROPONIK</div>
          <div style={{ color: "#fff", fontSize: 18, fontWeight: 700 }}>Greenhouse Melon Hidroponik</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {[["semua","Semua"],["env","Lingkungan"],["nut","Nutrisi"]].map(([k,l]) => (
            <button key={k} onClick={() => setTab(k)} style={{
              background: tab===k ? "rgba(255,255,255,0.25)" : "rgba(255,255,255,0.1)",
              border: "none", borderRadius: 20, padding: "4px 12px",
              color: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 600
            }}>{l}</button>
          ))}
        </div>
      </div>

      {/* ── BOTTOM: 3-column grid ── */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12, minHeight:0 }}>

        {/* Sensor 2x2 + trend chart */}
        <div className="card solid" style={{ gridColumn:"1 / 3", padding:14, display:"flex", flexDirection:"column", gap:10 }}>
          <div style={{ fontSize:13, fontWeight:700, color:"var(--ink)" }}>Kondisi Real-time <span style={{ fontSize:11, color:"var(--ink-3)", fontWeight:500 }}>· Pembacaan sensor langsung</span></div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
            {SENSOR_LIST.map((s) => {
              const v = current[s.key];
              const st = statusOf(s.key, v);
              return (
                <div key={s.key} style={{
                  background:"var(--surface-2)", borderRadius:12, padding:"10px 14px",
                  border:`1px solid var(--border)`
                }}>
                  <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:6 }}>
                    <div style={{ width:28, height:28, borderRadius:8, background:"var(--ok-bg)", display:"grid", placeItems:"center" }}>
                      <Icon name={s.icon} size={15} />
                    </div>
                    <div style={{ fontSize:11, color:"var(--ink-2)", fontWeight:600 }}>{s.label}<br/><span style={{ color:"var(--ink-3)", fontWeight:400 }}>{s.source}</span></div>
                  </div>
                  <div style={{ fontSize:24, fontWeight:700, color:"var(--ink)", lineHeight:1 }}>{fmt(s.key,v)}<small style={{ fontSize:12, marginLeft:2, color:"var(--ink-3)" }}>{s.unit}</small></div>
                  <div style={{ marginTop:6 }}>
                    <span className={"chip "+st}><span className="d"></span>{STATUS_LABEL[st]}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Trend charts */}
          <div style={{ borderTop:"1px solid var(--border)", paddingTop:10 }}>
            <div style={{ fontSize:12, fontWeight:600, color:"var(--ink-2)", marginBottom:8 }}>Tren 25 Pembacaan Terakhir</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
              {[
                { key:"suhu", color:"#f57c00" },
                { key:"kelembapan", color:"#1976d2" },
                { key:"ph", color:"#7b1fa2" },
                { key:"tds", color:"#388e3c" },
              ].map((t) => {
                const s = SENSORS[t.key];
                const v = current[t.key];
                return (
                  <div key={t.key} style={{ background:"var(--surface-2)", borderRadius:10, padding:"8px 12px", border:"1px solid var(--border)" }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:4 }}>
                      <span style={{ fontSize:11, color:"var(--ink-2)", fontWeight:600 }}>{s.short}</span>
                      <span style={{ fontSize:11, fontWeight:700, color:t.color }}>{fmt(t.key,v)} {s.unit}</span>
                    </div>
                    <AreaChart data={series[t.key].slice(-25)} height={48} color={t.color} fill={t.color+"18"} stroke={1.8} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right column: Aktuator + Koneksi */}
        <div style={{ display:"flex", flexDirection:"column", gap:12, minHeight:0 }}>

          {/* Aktuator */}
          <div className="card solid" style={{ padding:14 }}>
            <div style={{ fontSize:13, fontWeight:700, marginBottom:10 }}>Status Aktuator</div>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {[
                { label:"Kipas", trigger:"Suhu > 30°C", isOn: current.suhu > 30 },
                { label:"Exhaust Fan", trigger:"Kelembapan > 80%", isOn: current.kelembapan > 80 },
              ].map((a) => (
                <div key={a.label} style={{
                  display:"flex", alignItems:"center", justifyContent:"space-between",
                  background: a.isOn ? "var(--ok-bg)" : "var(--surface-2)",
                  border:`1.5px solid ${a.isOn?"var(--ok)":"var(--border)"}`,
                  borderRadius:10, padding:"10px 12px"
                }}>
                  <div>
                    <div style={{ fontWeight:600, fontSize:12 }}>{a.label}</div>
                    <div style={{ fontSize:10, color:"var(--ink-3)" }}>{a.trigger}</div>
                  </div>
                  <span className={"chip "+(a.isOn?"ok":"")} style={{ fontSize:12, fontWeight:700 }}>
                    <span className="d"></span>{a.isOn?"ON":"OFF"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Koneksi */}
          <div className="card dark" style={{ padding:14, flex:1 }}>
            <div style={{ fontSize:13, fontWeight:700, color:"var(--on-dark)", marginBottom:8 }}>Status Koneksi</div>
            <div style={{ fontSize:11, color:"var(--on-dark-2)", marginBottom:10 }}>ESP32-WROOM-32D · MQTT</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:6, marginBottom:10 }}>
              {[
                { k:"RSSI", v:Math.round(conn.rssi)+" dBm" },
                { k:"QoS", v:conn.qos },
                { k:"Latensi", v:Math.round(conn.latency)+" ms" },
              ].map((c) => (
                <div key={c.k} style={{ background:"rgba(255,255,255,0.07)", borderRadius:8, padding:"8px 10px" }}>
                  <div style={{ fontSize:10, color:"var(--on-dark-2)" }}>{c.k}</div>
                  <div style={{ fontSize:14, fontWeight:700, color:"var(--on-dark)" }}>{c.v}</div>
                </div>
              ))}
            </div>
            <div style={{ background:"rgba(255,255,255,0.06)", borderRadius:10, padding:"8px 10px", marginBottom:8 }}>
              <Waveform values={wf} height={36} color="rgba(207,233,160,0.55)" active="#cfe9a0" litRatio={0.62} />
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:6 }}>
              <span style={{ fontSize:11, color:"var(--on-dark-2)" }}>{conn.online?"Online · broker aktif":"Offline"}</span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
window.Dashboard = Dashboard;
