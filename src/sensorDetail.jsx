/* ============================================================
   sensorDetail.jsx — Detail per-sensor + grafik mendalam
   ============================================================ */
function DetailSensor({ gh }) {
  const { useState } = React;
  const [sensor, setSensor] = useState("ph");
  const { current, series, now } = gh;

  const s = SENSORS[sensor];
  const v = current[sensor];
  const st = statusOf(sensor, v);
  const data = series[sensor];

  const stColor = { ok: "#5aa12b", warn: "#d8920f", crit: "#d8493b" };
  const color = stColor[st];

  const [okLo, okHi] = s.bands.ok;
  const [wLo, wHi] = s.bands.warn;

  // optimal zone band as fraction of chart range (for shaded overlay)
  const win = data.slice(-50);
  const dmin = Math.min(...win), dmax = Math.max(...win);
  const range = (dmax - dmin) || 1;
  const lo = dmin - range * 0.12, hi = dmax + range * 0.12;
  const yFor = (val) => 100 - ((val - lo) / (hi - lo)) * 100; // % from top in 0..100
  const zoneTop = Math.max(0, Math.min(100, yFor(okHi)));
  const zoneBot = Math.max(0, Math.min(100, yFor(okLo)));

  const thresholds = [
    { key: "ok", lab: "Normal", color: "#5aa12b", rng: `${fmt(sensor, okLo)} – ${fmt(sensor, okHi)} ${s.unit}` },
    { key: "warn", lab: "Waspada", color: "#d8920f", rng: `${fmt(sensor, wLo)}–${fmt(sensor, okLo)} & ${fmt(sensor, okHi)}–${fmt(sensor, wHi)}` },
    { key: "crit", lab: "Kritis", color: "#d8493b", rng: `< ${fmt(sensor, wLo)} atau > ${fmt(sensor, wHi)} ${s.unit}` },
  ];

  return (
    <div className="view">
      <div className="page-head">
        <div className="eyebrow"><Icon name="gauge" size={15} /> Analisis Mendalam</div>
        <h2>Detail Sensor</h2>
        <p>Pantau satu parameter secara mendetail beserta ambang batas optimal, zona aman, dan tren historis.</p>
      </div>

      {/* sensor picker */}
      <div className="picker">
        {SENSOR_LIST.map((sn) => {
          const cv = current[sn.key];
          const cst = statusOf(sn.key, cv);
          return (
            <button key={sn.key} className={"pick" + (sensor === sn.key ? " on" : "")} onClick={() => setSensor(sn.key)}>
              <div className="ph">
                <div className="pi"><Icon name={sn.icon} size={17} /></div>
                <div><b>{sn.short}</b><span>{sn.source}</span></div>
              </div>
              <div className="pv">
                <div className="n">{fmt(sn.key, cv)}<small> {sn.unit}</small></div>
                <Sparkline data={series[sn.key].slice(-18)} width={70} height={28}
                  color={stColor[cst]} stroke={2} />
              </div>
            </button>
          );
        })}
      </div>

      <div className="detail-grid">
        {/* gauge + thresholds */}
        <div className="card solid gauge-card">
          <div className="card-head" style={{ width: "100%" }}>
            <div><h3>{s.label}</h3><div className="sub">{s.source}</div></div>
            <span className={"chip " + st}><span className="d"></span>{STATUS_LABEL[st]}</span>
          </div>
          <div style={{ margin: "10px 0 4px" }}>
            <Ring value={v} min={s.min} max={s.max} size={188} thickness={16} color={color}>
              <div>
                <div className="gv" style={{ color }}>{fmt(sensor, v)}<small>{s.unit}</small></div>
                <div className="gu">dari {s.min}–{s.max} {s.unit}</div>
              </div>
            </Ring>
          </div>

          <div className="thr-list">
            {thresholds.map((t) => (
              <div className={"thr-row" + (t.key === st ? " cur" : "")} key={t.key}>
                <span className="d" style={{ background: t.color }}></span>
                <span className="lab">{t.lab}</span>
                <span className="rng">{t.rng}</span>
              </div>
            ))}
          </div>

          <div className="meta-row">
            <div className="m"><div className="k">Sumber</div><div className="v">{s.source}</div></div>
            <div className="m"><div className="k">Protokol</div><div className="v">MQTT QoS 1</div></div>
            <div className="m"><div className="k">Update</div><div className="v">{fmtClock(now)}</div></div>
          </div>
        </div>

        {/* deep chart */}
        <div className="card solid">
          <div className="card-head">
            <div><h3>Grafik Real-time</h3><div className="sub">Zona hijau = rentang optimal {fmt(sensor, okLo)}–{fmt(sensor, okHi)} {s.unit}</div></div>
            <button className="round-btn"><Icon name="more" size={15} /></button>
          </div>
          <div style={{ position: "relative" }}>
            {/* optimal zone shaded band */}
            <div style={{
              position: "absolute", left: 0, right: 0,
              top: zoneTop + "%", height: Math.max(0, zoneBot - zoneTop) + "%",
              background: "rgba(140,198,63,0.16)", borderTop: "1px dashed rgba(90,161,43,0.5)",
              borderBottom: "1px dashed rgba(90,161,43,0.5)", borderRadius: 4, pointerEvents: "none", zIndex: 1,
            }}></div>
            <div style={{ position: "relative", zIndex: 2 }}>
              <AreaChart data={win} height={300} color={color} fill={color + "20"} grid={true} stroke={2.8} />
            </div>
          </div>
          <div className="zone-legend">
            <span className="z"><span className="b" style={{ background: "rgba(140,198,63,0.4)" }}></span> Zona optimal</span>
            <span className="z"><span className="b" style={{ background: color }}></span> Pembacaan aktual</span>
            <span className="z" style={{ marginLeft: "auto", fontVariantNumeric: "tabular-nums" }}>
              Terakhir: <b style={{ color }}>{fmt(sensor, v)} {s.unit}</b>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
window.DetailSensor = DetailSensor;
