/* ============================================================
   history.jsx — Histori / Riwayat data sensor
   ============================================================ */
function Histori({ gh }) {
  const { useState } = React;
  const [sensor, setSensor] = useState("suhu");
  const [range, setRange] = useState("1J");
  const { series, now, packets } = gh;

  const s = SENSORS[sensor];
  const data = series[sensor];

  // stats
  const arr = data.slice(-60);
  const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
  const min = Math.min(...arr);
  const max = Math.max(...arr);

  const swColor = { suhu: "#d8920f", kelembapan: "#3b9fd8", ph: "#8c5fd8", tds: "#6fa82e" };

  // build table rows from last N readings (newest first)
  const stepSec = 30;
  const rows = [];
  const len = series.suhu.length;
  for (let i = 0; i < 12; i++) {
    const idx = len - 1 - i;
    const ts = new Date(now - i * stepSec * 1000);
    const vals = {
      suhu: series.suhu[idx], kelembapan: series.kelembapan[idx],
      ph: series.ph[idx], tds: series.tds[idx],
    };
    // worst status across sensors
    let worst = "ok";
    SENSOR_LIST.forEach((sn) => {
      const st = statusOf(sn.key, vals[sn.key]);
      if (st === "crit") worst = "crit";
      else if (st === "warn" && worst !== "crit") worst = "warn";
    });
    rows.push({ ts, vals, worst });
  }

  const statHue = swColor[sensor];

  return (
    <div className="view">
      <div className="page-head">
        <div className="eyebrow"><Icon name="history" size={15} /> Riwayat Telemetri</div>
        <h2>Histori Data Sensor</h2>
        <p>Rekam jejak pembacaan sensor greenhouse yang tersimpan di database MySQL melalui Processing Layer.</p>
      </div>

      <div className="toolbar">
        <div className="seg">
          {SENSOR_LIST.map((sn) => (
            <button key={sn.key} className={sensor === sn.key ? "active" : ""} onClick={() => setSensor(sn.key)}>
              <span className="sw" style={{ background: swColor[sn.key] }}></span>{sn.short}
            </button>
          ))}
        </div>
        <div className="seg">
          {["1J", "6J", "24J", "7H"].map((r) => (
            <button key={r} className={range === r ? "active" : ""} onClick={() => setRange(r)}>{r}</button>
          ))}
        </div>
        <div className="grow"></div>
        <button className="btn-ghost" onClick={() => {
          fetch("http://13.216.83.228:8080/api/sensor/history")
            .then(r => r.json())
            .then(rows => {
              const header = "id,device_id,temperature,humidity,ph,tds,recorded_at";
              const csv = [header, ...rows.map(r =>
                `${r.id},${r.device_id},${r.temperature},${r.humidity},${r.ph},${r.tds},${r.recorded_at}`
              )].join("\n");
              const blob = new Blob([csv], { type: "text/csv" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `greenhouse_data_${new Date().toISOString().slice(0,10)}.csv`;
              a.click();
              URL.revokeObjectURL(url);
            });
        }}><Icon name="download" size={15} /> Ekspor CSV</button>
      </div>

      <div className="stat-row">
        <div className="stat-card">
          <div className="k"><span className="si"><Icon name={s.icon} size={14} /></span>Rata-rata</div>
          <div className="v">{fmt(sensor, avg)}<small> {s.unit}</small></div>
        </div>
        <div className="stat-card">
          <div className="k"><span className="si"><Icon name="trending" size={14} /></span>Maksimum</div>
          <div className="v">{fmt(sensor, max)}<small> {s.unit}</small></div>
        </div>
        <div className="stat-card">
          <div className="k"><span className="si"><Icon name="activity" size={14} /></span>Minimum</div>
          <div className="v">{fmt(sensor, min)}<small> {s.unit}</small></div>
        </div>
        <div className="stat-card">
          <div className="k"><span className="si"><Icon name="database" size={14} /></span>Total Paket</div>
          <div className="v">{packets.toLocaleString("id-ID")}</div>
        </div>
      </div>

      <div className="hist-grid">
        {/* trend chart */}
        <div className="card solid">
          <div className="card-head">
            <div>
              <h3>Tren {s.label}</h3>
              <div className="sub">Rentang {range} · pembacaan tiap {stepSec}s</div>
            </div>
            <span className="chip ok"><span className="d"></span>Live</span>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", fontSize: 11, color: "var(--ink-3)", paddingBottom: 22, fontVariantNumeric: "tabular-nums" }}>
              <span>{fmt(sensor, max)}</span>
              <span>{fmt(sensor, (max + min) / 2)}</span>
              <span>{fmt(sensor, min)}</span>
            </div>
            <div style={{ flex: 1 }}>
              <AreaChart data={data.slice(-50)} height={380} color={statHue}
                fill={statHue + "26"} grid={true} stroke={2.6} />
              <div className="chart-axis">
                {["−25m", "−20m", "−15m", "−10m", "−5m", "Now"].map((t, i) => <span key={i}>{t}</span>)}
              </div>
            </div>
          </div>
        </div>

        {/* log table */}
        <div className="card solid table-wrap">
          <div className="card-head">
            <div>
              <h3>Log Terbaru</h3>
              <div className="sub">12 pembacaan terakhir</div>
            </div>
            <button className="round-btn"><Icon name="refresh" size={15} /></button>
          </div>
          <table className="log">
            <thead>
              <tr>
                <th>Waktu</th><th>Suhu</th><th>Lembap</th><th>pH</th><th>TDS</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td className="t">{fmtClock(r.ts)}</td>
                  <td className="num">{fmt("suhu", r.vals.suhu)}</td>
                  <td className="num">{fmt("kelembapan", r.vals.kelembapan)}</td>
                  <td className="num">{fmt("ph", r.vals.ph)}</td>
                  <td className="num">{fmt("tds", r.vals.tds)}</td>
                  <td>
                    <span className={"chip " + r.worst}><span className="d"></span>{STATUS_LABEL[r.worst]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
window.Histori = Histori;
